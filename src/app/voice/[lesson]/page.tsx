"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import { Note } from "tonal";
import { RangeFinder } from "@/app/components/voice/RangeFinder";
import { RangePresets } from "@/app/components/voice/RangePresets";
import { SingingPractice } from "@/app/components/voice/SingingPractice";
import { VoiceStateBadge } from "@/app/components/voice/VoiceStateBadge";
import { useNotationLocale } from "@/app/hooks/useNotationLocale";
import { usePageTitle } from "@/app/hooks/usePageTitle";
import { formatNote } from "@/lib/notation";
import { voiceLessons } from "@/lib/voice/lessons";
import { readVoiceProgress, savePracticeByEar, saveRange, saveRound, voiceLessonState, type VoiceProgress } from "@/lib/voice/progress";

export default function VoiceLessonPage({ params }: { params: Promise<{ lesson: string }> }) {
  const { lesson: id } = use(params);
  const { locale } = useNotationLocale();
  const [progress, setProgress] = useState<VoiceProgress | null>(null);
  useEffect(() => setProgress(readVoiceProgress()), []);
  const noteName = useCallback((midi: number) => formatNote(Note.fromMidiSharps(midi), locale), [locale]);

  const position = voiceLessons.findIndex((item) => item.id === id);
  const lesson = voiceLessons[position];
  usePageTitle(lesson?.title);
  if (!lesson) {
    return (
      <main className="p-8 text-white/70">
        Lección no encontrada. <Link href="/voice" className="text-cyan-200 underline underline-offset-4">Ver la ruta de voz</Link>
      </main>
    );
  }
  const next = voiceLessons[position + 1];

  return (
    <main className="mx-auto max-w-3xl px-4 pb-24 pt-10 text-white">
      <Link href="/voice" className="inline-flex min-h-6 items-center text-sm text-cyan-200 hover:text-cyan-100">← Volver a la ruta de voz</Link>
      <header className="mt-5 rounded-[28px] border border-white/10 bg-white/5 p-6">
        {progress && <VoiceStateBadge state={voiceLessonState(progress, lesson.id)} />}
        <h1 className="mt-2 text-3xl font-semibold">{lesson.title}</h1>
        <p className="mt-4 rounded-xl bg-cyan-300/10 p-3 text-sm text-cyan-50">Objetivo: {lesson.objective}</p>
        {lesson.explanation.map((paragraph) => <p key={paragraph} className="mt-4 leading-7 text-white/75">{paragraph}</p>)}
        <p className="mt-4 leading-7 text-white/75"><strong className="font-medium text-white">Consejo:</strong> {lesson.tip}</p>
      </header>

      <section aria-labelledby="practice-title" className="mt-6 rounded-[24px] border border-white/10 bg-[#0a1424] p-5 sm:p-7">
        <h2 id="practice-title" className="mb-4 text-xl font-medium">Practica</h2>
        {!progress && <p className="text-white/70">Cargando práctica…</p>}
        {progress && lesson.activity === "range" && (
          <RangeFinder range={progress.range} noteName={noteName} onSave={(range, sung) => setProgress(saveRange(range, sung))} />
        )}
        {progress && lesson.activity === "sing" && (progress.range ? (
          <SingingPractice
            key={lesson.id}
            lesson={lesson}
            range={progress.range}
            completedRounds={progress.lessons[lesson.id]?.rounds ?? 0}
            noteName={noteName}
            onRoundDone={() => setProgress(saveRound(lesson.id))}
            onPracticedByEar={() => setProgress(savePracticeByEar(lesson.id))}
          />
        ) : (
          <div>
            <p className="leading-7 text-white/80">
              Para pedirte notas cómodas necesito saber tu rango. <Link href="/voice/rango" className="text-cyan-200 underline underline-offset-4 hover:text-cyan-100">Mídelo en la primera lección</Link> o elige la altura que más se parezca a tu voz.
            </p>
            <RangePresets noteName={noteName} onChoose={(range) => setProgress(saveRange(range, false))} />
          </div>
        ))}
      </section>

      {next && (
        <Link href={`/voice/${next.id}`} className="mt-6 inline-flex rounded-2xl border border-white/15 px-4 py-2.5 text-sm font-medium text-white/85 hover:bg-white/5">
          Siguiente lección: {next.title}
        </Link>
      )}
    </main>
  );
}
