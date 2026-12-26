"use client";

import Link from "next/link";
import { use } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchExerciseById } from "@/lib/api/api";
import { PageMessage } from "@/app/components/PageMessage";
import { ExerciseRunner } from "@/app/components/exercise/ExerciseRunner";
import { usePageTitle } from "@/app/hooks/usePageTitle";
import { displayExerciseTitle } from "@/lib/exercises/display";

export default function ExercisePage({
  params,
}: {
  params: Promise<{ code: string; topic: string; id: string }>;
}) {
  const { code, topic, id } = use(params);

  const { data: exercise, isLoading, error } = useQuery({
    queryKey: ["exercise", id],
    queryFn: () => fetchExerciseById(id),
  });
  usePageTitle(exercise && displayExerciseTitle(exercise.kind, exercise.title));

  const topicHref = `/sections/${code}/${topic}`;
  if (isLoading) return <PageMessage>Cargando ejercicio…</PageMessage>;
  if (error || !exercise) return <PageMessage back={{ href: topicHref, label: "Volver al tema" }}>No pudimos cargar el ejercicio.</PageMessage>;

  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-8">
      <Link href={topicHref} className="mb-4 inline-flex min-h-6 items-center text-sm text-cyan-200 hover:text-cyan-100">← Volver al tema</Link>
      <ExerciseRunner exercise={exercise} />
    </main>
  );
}
