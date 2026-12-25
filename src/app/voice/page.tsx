"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { VoiceStateBadge } from "@/app/components/voice/VoiceStateBadge";
import { voiceLessons } from "@/lib/voice/lessons";
import { readVoiceProgress, voiceLessonState, type VoiceProgress } from "@/lib/voice/progress";

export default function VoicePathPage() {
  const [progress, setProgress] = useState<VoiceProgress | null>(null);
  useEffect(() => setProgress(readVoiceProgress()), []);

  const completed = progress ? voiceLessons.filter((lesson) => voiceLessonState(progress, lesson.id) === "completed").length : 0;
  const next = progress && voiceLessons.find((lesson) => voiceLessonState(progress, lesson.id) !== "completed");

  return (
    <main className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-5xl px-4 pb-24 pt-10 text-white">
      <header className="rounded-[28px] border border-white/10 bg-white/5 p-6">
        <h1 className="text-3xl font-semibold">Ruta de voz</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-white/70">
          Seis lecciones cortas para igualar notas, sostenerlas y cantar tu primera frase. Es una ruta de prueba: puede cambiar mientras la ajustamos.
        </p>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-white/70">
          Tu voz se analiza en este dispositivo, no se graba ni se envía. El avance también se guarda sólo aquí, aunque tengas cuenta.
        </p>
        {progress && (
          <div className="mt-5 flex flex-wrap items-center gap-4">
            {next && <Link href={`/voice/${next.id}`} className="rounded-2xl bg-cyan-300 px-5 py-3 text-sm font-medium text-slate-950">{completed ? "Continuar" : "Empezar"}: {next.title}</Link>}
            <p className="text-sm text-cyan-50/90">Lecciones completadas: {completed} de {voiceLessons.length}</p>
          </div>
        )}
      </header>

      <ol className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {voiceLessons.map((lesson, i) => (
          <li key={lesson.id}>
            <Link href={`/voice/${lesson.id}`} className="block h-full rounded-[24px] border border-white/10 bg-white/5 p-5 transition hover:bg-white/10">
              {progress && <VoiceStateBadge state={voiceLessonState(progress, lesson.id)} />}
              <h2 className="mt-2 text-xl font-medium">{i + 1}. {lesson.title}</h2>
              <p className="mt-2 text-sm leading-6 text-white/65">{lesson.summary}</p>
            </Link>
          </li>
        ))}
      </ol>

      <p className="mt-6 text-sm leading-6 text-white/65">
        Ayuda conocer los <Link href="/sections/solfege-foundations/natural-notes" className="text-cyan-200 underline underline-offset-4 hover:text-cyan-100">nombres de las notas</Link>.
        {" "}Para cantar libremente, usa el <Link href="/tuner" className="text-cyan-200 underline underline-offset-4 hover:text-cyan-100">afinador</Link>.
      </p>
    </main>
  );
}
