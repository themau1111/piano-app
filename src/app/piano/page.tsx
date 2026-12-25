"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { VoiceStateBadge } from "@/app/components/voice/VoiceStateBadge";
import { pianoLessons } from "@/lib/piano/lessons";
import { pianoLessonState, readPianoProgress, type PianoProgress } from "@/lib/piano/progress";

export default function PianoPathPage() {
  const [progress, setProgress] = useState<PianoProgress | null>(null);
  useEffect(() => setProgress(readPianoProgress()), []);

  const completed = progress ? pianoLessons.filter((lesson) => pianoLessonState(progress, lesson) === "completed").length : 0;
  const next = progress && pianoLessons.find((lesson) => pianoLessonState(progress, lesson) !== "completed");
  const started = progress && Object.keys(progress).length > 0;

  return (
    <main className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-5xl px-4 pb-24 pt-10 text-white">
      <header className="rounded-[28px] border border-white/10 bg-white/5 p-6">
        <h1 className="text-3xl font-semibold">Ruta de piano</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-white/70">
          Seis lecciones cortas para colocar las manos, leer clave de fa y tocar una pieza con las dos. Es una ruta de prueba: puede cambiar mientras la ajustamos.
        </p>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-white/70">
          Puedes tocar en la pantalla, con el teclado de la computadora o con un piano MIDI. El avance se guarda sólo en este dispositivo, aunque tengas cuenta.
        </p>
        {progress && (
          <div className="mt-5 flex flex-wrap items-center gap-4">
            {next && <Link href={`/piano/${next.id}`} className="rounded-2xl bg-cyan-300 px-5 py-3 text-sm font-medium text-slate-950">{started ? "Continuar" : "Empezar"}: {next.title}</Link>}
            <p className="text-sm text-cyan-50/90">Lecciones completadas: {completed} de {pianoLessons.length}</p>
          </div>
        )}
      </header>

      <ol className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {pianoLessons.map((lesson, i) => (
          <li key={lesson.id}>
            <Link href={`/piano/${lesson.id}`} className="block h-full rounded-[24px] border border-white/10 bg-white/5 p-5 transition hover:bg-white/10">
              {progress && <VoiceStateBadge state={pianoLessonState(progress, lesson)} />}
              <h2 className="mt-2 text-xl font-medium">{i + 1}. {lesson.title}</h2>
              <p className="mt-2 text-sm leading-6 text-white/65">{lesson.summary}</p>
            </Link>
          </li>
        ))}
      </ol>

      <p className="mt-6 text-sm leading-6 text-white/65">
        Ayuda conocer la <Link href="/sections/solfege-foundations/first-treble-reading" className="text-cyan-200 underline underline-offset-4 hover:text-cyan-100">lectura en clave de sol</Link>, pero puedes empezar sin ella.
      </p>
    </main>
  );
}
