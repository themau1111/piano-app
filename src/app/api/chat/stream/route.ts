/* eslint-disable @typescript-eslint/no-explicit-any */
export const runtime = "nodejs";

// Tried in order: Google retires models and overloads the newest ones.
const MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash"];
const ATTEMPT_MS = 15_000;

export const maxDuration = 60;

type RawMsg = { role: "system" | "user" | "assistant"; content: string };
type GeminiMsg = { role: "user" | "model"; parts: Array<{ text: string }> };

function normalizeForGemini(raw: RawMsg[]): GeminiMsg[] {
  const sys = raw
    .filter((m) => m.role === "system")
    .map((m) => m.content)
    .join("\n")
    .trim();
  const rest = raw.filter((m) => m.role !== "system");

  const mapped: GeminiMsg[] = [];
  let firstUserInjected = false;

  for (const m of rest) {
    if (!m?.content?.trim()) continue;

    if (m.role === "assistant") {
      mapped.push({ role: "model", parts: [{ text: m.content }] });
    } else {
      // user
      const text = !firstUserInjected && sys ? `${sys}\n\n${m.content}` : m.content;
      mapped.push({ role: "user", parts: [{ text }] });
      firstUserInjected = true;
    }
  }

  if (!firstUserInjected && sys) {
    mapped.unshift({ role: "user", parts: [{ text: sys }] });
    firstUserInjected = true;
  }

  // Reglas de Gemini: debe empezar con "user", alternar (user/model/user/...)
  // Si el primero no es user, anteponemos un user vacío para cumplir.
  if (mapped.length && mapped[0].role !== "user") {
    mapped.unshift({ role: "user", parts: [{ text: "Contexto inicial" }] });
  }

  // Elimina posibles parts vacíos y asegúrate de que cada parts tiene text
  return mapped.map((m) => ({ role: m.role, parts: m.parts.filter((p) => p?.text?.trim()).map((p) => ({ text: p.text })) })).filter((m) => m.parts.length > 0);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const messages: RawMsg[] = body?.messages ?? [];
    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response("Bad request: messages vacío", { status: 400 });
    }
    if (!process.env.GEMINI_API_KEY) {
      return new Response("Server misconfig: GEMINI_API_KEY", { status: 500 });
    }

    const contents = normalizeForGemini(messages);
    if (contents.length === 0) {
      return new Response("Bad request: payload vacío tras normalizar", { status: 400 });
    }

    const systemInstruction = {
      role: "user", // Gemini v1beta usa esta forma
      parts: [
        {
          text: `Eres "Asistente de MusicAula".
                  Responde en español, de forma breve y concreta:
                  - Máximo 120 palabras.
                  - Texto sencillo, sin Markdown: nada de asteriscos, almohadillas ni tablas. Para listas usa "-".
                  - Ejemplos concretos y compactos.
                  - Nada de relleno ni emojis; evita párrafos largos.
                  - Llama a las notas Do, Re, Mi. Si no estás seguro de un dato, dilo.`,
        },
      ],
    };

    // The limit also counts the model's reasoning, so it leaves room for it.
    const generationConfig = { maxOutputTokens: 2048, thinkingConfig: { thinkingLevel: "low" } };

    const ask = (model: string) =>
      fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
        body: JSON.stringify({ contents, systemInstruction, generationConfig }),
        signal: AbortSignal.timeout(ATTEMPT_MS),
      });

    const models = [...new Set([process.env.GEMINI_MODEL, ...MODELS].filter((model): model is string => Boolean(model)))];
    const failures: string[] = [];
    let upstream: Response | null = null;
    for (const model of models) {
      try {
        const response = await ask(model);
        if (response.ok) {
          upstream = response;
          break;
        }
        failures.push(String(response.status));
        console.error("[/api/chat/stream] Gemini", model, response.status, await response.text());
      } catch (error) {
        failures.push("sin respuesta");
        console.error("[/api/chat/stream] Gemini", model, error);
      }
    }
    // Only the status codes leave the server; the details stay in its log.
    if (!upstream) return new Response(`El asistente no está disponible (${failures.join(", ")})`, { status: 502 });

    const j = await upstream.json();
    const parts = j?.candidates?.[0]?.content?.parts ?? [];
    const fullText = parts.map((p: any) => p.text).join("") || "—";

    // Streaming simple (polyfill)
    const stream = new ReadableStream({
      async start(controller) {
        const enc = new TextEncoder();
        try {
          for (let i = 0; i < fullText.length; i += 40) {
            controller.enqueue(enc.encode(fullText.slice(i, i + 40)));
            await new Promise((r) => setTimeout(r, 10));
          }
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store, must-revalidate",
      },
    });
  } catch (err) {
    console.error("[/api/chat/stream] handler error:", err);
    return new Response("Internal error in /api/chat/stream", { status: 500 });
  }
}
