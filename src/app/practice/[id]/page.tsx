"use client";

import { use } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchExerciseById } from "@/lib/api/api";
import { PageMessage } from "@/app/components/PageMessage";
import { ExerciseRunner } from "@/app/components/exercise/ExerciseRunner";
import { useNotationLocale } from "@/app/hooks/useNotationLocale";
import { usePageTitle } from "@/app/hooks/usePageTitle";
import { PracticeConfigurator } from "@/app/components/practice/PracticeConfigurator";
import { displayExerciseTitle } from "@/lib/exercises/display";
import { earTypeTitles } from "@/lib/exercises/sound-types";

export default function PracticeDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ modo?: string }> }) {
  const { id } = use(params);
  const { modo } = use(searchParams);
  const { locale } = useNotationLocale();
  const { data: exercise, isLoading } = useQuery({ queryKey: ["exercise", id], queryFn: () => fetchExerciseById(id) });
  usePageTitle(exercise && ((modo === "oido" && earTypeTitles[exercise.kind]) || displayExerciseTitle(exercise.kind, exercise.title)));

  if (isLoading) return <PageMessage>Cargando práctica…</PageMessage>;
  if (!exercise) return <PageMessage back={{ href: "/practice", label: "Volver a ejercicios" }}>No pudimos cargar esta práctica.</PageMessage>;
  return <PracticeConfigurator exercise={exercise} locale={locale} initialByEar={modo === "oido"} renderRunner={(practice) => <ExerciseRunner exercise={exercise} practice={practice} />} />;
}
