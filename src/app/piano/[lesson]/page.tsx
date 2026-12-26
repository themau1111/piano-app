"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { Note } from "tonal";
import { PianoPractice } from "@/app/components/piano/PianoPractice";
import { VoiceStateBadge } from "@/app/components/voice/VoiceStateBadge";
import { useNotationLocale } from "@/app/hooks/useNotationLocale";
import { usePageTitle } from "@/app/hooks/usePageTitle";
import { formatChord, formatNote } from "@/lib/notation";
import { pianoLessons } from "@/lib/piano/lessons";
import { pianoLessonState, readPianoProgress, savePianoRound, type PianoProgress } from "@/lib/piano/progress";

export default function PianoLessonPage({ params }: { params: Promise<{ lesson: string }> }) {
  const { lesson: id } = use(params);
  const { locale } = useNotationLocale();
  const [progress, setProgress] = useState<PianoProgress | null>(null);
  useEffect(() => setProgress(readPianoProgress()), []);
  const noteName = useCallback((midi: number) => formatNote(Note.fromMidiSharps(midi), locale), [locale]);
  const chordName = useCallback((symbol: string) => formatChord(symbol, locale), [locale]);

  const position = pianoLessons.findIndex((item) => item.id === id);
  const lesson = pianoLessons[position];
  usePageTitle(lesson?.title);
  if (!lesson) {
    return (
      <main className="p-8 text-white/70">
        Lección no encontrada. <Link href="/piano" className="text-cyan-200 underline underline-offset-4">Ver la ruta de piano</Link>
      </main>
    );
  }
  const next = pianoLessons[position + 1];

  return (
    <main className="mx-auto max-w-3xl px-4 pb-24 pt-10 text-white">
      <Link href="/piano" className="inline-flex min-h-6 items-center text-sm text-cyan-200 hover:text-cyan-100">← Volver a la ruta de piano</Link>
      <header className="mt-5 rounded-[28px] border border-white/10 bg-white/5 p-6">
        {progress && <VoiceStateBadge state={pianoLessonState(progress, lesson)} />}
        <h1 className="mt-2 text-3xl font-semibold">{lesson.title}</h1>
        <p className="mt-4 rounded-xl bg-cyan-300/10 p-3 text-sm text-cyan-50">Objetivo: {lesson.objective}</p>
        {lesson.explanation.map((paragraph) => <p key={paragraph} className="mt-4 leading-7 text-white/75">{paragraph}</p>)}
        <p className="mt-4 leading-7 text-white/75"><strong className="font-medium text-white">Consejo:</strong> {lesson.tip}</p>
      </header>

      <section aria-labelledby="practice-title" className="mt-6 rounded-[24px] border border-white/10 bg-[#0a1424] p-4 sm:p-7">
        <h2 id="practice-title" className="mb-4 text-xl font-medium">Practica</h2>
        {progress ? (
          <PianoPractice
            key={lesson.id}
            lesson={lesson}
            achieved={progress[lesson.id]?.rounds ?? []}
            noteName={noteName}
            chordName={chordName}
            onRoundDone={(round, achieved) => setProgress(savePianoRound(lesson.id, round, achieved))}
          />
        ) : <p className="text-white/70">Cargando práctica…</p>}
      </section>

      {next && (
        <Link href={`/piano/${next.id}`} className="mt-6 inline-flex rounded-2xl border border-white/15 px-4 py-2.5 text-sm font-medium text-white/85 hover:bg-white/5">
          Siguiente lección: {next.title}
        </Link>
      )}
    </main>
  );
}
