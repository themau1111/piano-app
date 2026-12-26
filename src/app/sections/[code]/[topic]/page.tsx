"use client";

import Link from "next/link";
import { use, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { TopicStateBadge } from "@/app/components/TopicStateBadge";
import { PageMessage } from "@/app/components/PageMessage";
import { usePageTitle } from "@/app/hooks/usePageTitle";
import { useExerciseProgress } from "@/app/hooks/useExerciseProgress";
import { fetchExercisesByTopicId, fetchLessonsByTopicId, fetchTopicsBySectionCode } from "@/lib/api/api";
import { topicState } from "@/lib/learning-state";

export default function TopicPage({ params }: { params: Promise<{ code: string; topic: string }> }) {
  const { code, topic: topicCode } = use(params);

  const { data: topics, isLoading: topicsLoading, error: topicsError } = useQuery({
    queryKey: ["topics", code],
    queryFn: () => fetchTopicsBySectionCode(code),
  });

  const topic = useMemo(() => topics?.find((item) => item.code === topicCode), [topics, topicCode]);

  usePageTitle(topic?.title);

  const { data: progress } = useExerciseProgress();
  const state = topic && progress ? topicState(topic, progress) : null;

  const { data: exercises, isLoading } = useQuery({
    enabled: !!topic,
    queryKey: ["topicExercises", topic?.id],
    queryFn: () => fetchExercisesByTopicId(topic!.id),
  });
  const { data: lessons, isLoading: lessonsLoading } = useQuery({
    enabled: !!topic,
    queryKey: ["topicLessons", topic?.id],
    queryFn: () => fetchLessonsByTopicId(topic!.id),
  });

  if (topicsLoading) return <PageMessage>Cargando tema…</PageMessage>;
  if (topicsError) return <PageMessage back={{ href: `/sections/${code}`, label: "Volver a la ruta" }}>No pudimos cargar este tema. Inténtalo de nuevo.</PageMessage>;
  if (!topic) return <PageMessage back={{ href: `/sections/${code}`, label: "Volver a la ruta" }}>No encontramos este tema.</PageMessage>;

  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-10 text-white">
      <div className="rounded-[28px] border border-white/10 bg-white/5 p-6">
        <Link href={`/sections/${code}`} className="inline-flex min-h-6 items-center text-sm text-cyan-200 hover:text-cyan-100">← Volver a la ruta</Link>
        <h1 className="mt-3 text-3xl font-semibold">{topic.title}</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-white/70">{topic.description}</p>
        {state && <div className="mt-4"><TopicStateBadge state={state} /></div>}
      </div>

      {!!lessons?.length && (
        <section className="mt-6 space-y-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-cyan-300/70">Lecciones</p>
            <h2 className="mt-1 text-xl font-semibold">Aprende antes de practicar</h2>
          </div>
          {lessons.map((lesson) => (
            <article key={lesson.id} className="rounded-[24px] border border-cyan-300/20 bg-cyan-300/5 p-5">
              <h3 className="text-xl font-medium">{lesson.title}</h3>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-white/70">{lesson.summary}</p>
              <p className="mt-3 text-sm text-cyan-50/90">Objetivo: {lesson.objective}</p>
              <Link
                href={`/sections/${code}/${topicCode}/lesson/${lesson.id}`}
                className="mt-4 inline-flex rounded-2xl bg-cyan-300 px-4 py-2 text-sm font-medium text-slate-950"
              >
                Abrir lección
              </Link>
            </article>
          ))}
        </section>
      )}

      <section className="mt-6 grid gap-4">
        {lessonsLoading && <div className="text-white/70">Cargando lecciones…</div>}
        {isLoading && <div className="text-white/70">Cargando ejercicios…</div>}
        {(exercises ?? []).map((exercise) => (
          <article key={exercise.id} className="rounded-[24px] border border-white/10 bg-white/5 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-cyan-300/70">Reto guiado</p>
                <h2 className="mt-2 text-xl font-medium">{exercise.title}</h2>
                {exercise.description && <p className="mt-2 text-sm text-white/65">{exercise.description}</p>}
              </div>
              <Link
                href={`/sections/${code}/${topicCode}/exercise/${exercise.id}`}
                className="rounded-2xl bg-cyan-300 px-4 py-2 text-sm font-medium text-slate-950"
              >
                Iniciar
              </Link>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
