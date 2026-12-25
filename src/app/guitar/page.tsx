"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { VoiceStateBadge } from "@/app/components/voice/VoiceStateBadge";
import { guitarLessons } from "@/lib/guitar/lessons";
import { guitarProgress } from "@/lib/guitar/progress";
import { roundLessonState, type RoundProgress } from "@/lib/roundProgress";

export default function GuitarPathPage() {
  const [progress, setProgress] = useState<RoundProgress | null>(null);
  useEffect(() => setProgress(guitarProgress.read()), []);

  const completed = progress ? guitarLessons.filter((lesson) => roundLessonState(progress, lesson) === "completed").length : 0;
  const next = progress && guitarLessons.find((lesson) => roundLessonState(progress, lesson) !== "completed");
  const started = progress && Object.keys(progress).length > 0;

  return (
    <main className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-5xl px-4 pb-24 pt-10 text-white">
      <header className="rounded-[28px] border border-white/10 bg-white/5 p-6">
        <h1 className="text-3xl font-semibold">Ruta de guitarra</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-white/70">
          Seis lecciones cortas para afinar, leer tablatura y acompañar una canción con dos acordes. Es una ruta de prueba: puede cambiar mientras la ajustamos.
        </p>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-white/70">
          Puedes practicar en la pantalla o con tu guitarra. Sólo la afinación necesita una guitarra y un micrófono para completarse. El avance se guarda sólo en este dispositivo, aunque tengas cuenta.
        </p>
        {progress && (
          <div className="mt-5 flex flex-wrap items-center gap-4">
            {next && <Link href={`/guitar/${next.id}`} className="rounded-2xl bg-cyan-300 px-5 py-3 text-sm font-medium text-slate-950">{started ? "Continuar" : "Empezar"}: {next.title}</Link>}
            <p className="text-sm text-cyan-50/90">Lecciones completadas: {completed} de {guitarLessons.length}</p>
          </div>
        )}
      </header>

      <ol className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {guitarLessons.map((lesson, i) => (
          <li key={lesson.id}>
            <Link href={`/guitar/${lesson.id}`} className="block h-full rounded-[24px] border border-white/10 bg-white/5 p-5 transition hover:bg-white/10">
              {progress && <VoiceStateBadge state={roundLessonState(progress, lesson)} />}
              <h2 className="mt-2 text-xl font-medium">{i + 1}. {lesson.title}</h2>
              <p className="mt-2 text-sm leading-6 text-white/65">{lesson.summary}</p>
            </Link>
          </li>
        ))}
      </ol>

      <p className="mt-6 text-sm leading-6 text-white/65">
        Para el rasgueo ayuda haber practicado <Link href="/rhythm" className="text-cyan-200 underline underline-offset-4 hover:text-cyan-100">Toca el ritmo</Link>, pero puedes empezar sin ello.
      </p>
    </main>
  );
}
