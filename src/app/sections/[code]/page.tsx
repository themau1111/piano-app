"use client";

import Link from "next/link";
import { use } from "react";
import { useQuery } from "@tanstack/react-query";
import { TopicStateBadge } from "@/app/components/TopicStateBadge";
import { PageMessage } from "@/app/components/PageMessage";
import { usePageTitle } from "@/app/hooks/usePageTitle";
import { useExerciseProgress } from "@/app/hooks/useExerciseProgress";
import { fetchSections, fetchTopicsBySectionCode } from "@/lib/api/api";
import { groupTopicsByStage, MAIN_ROUTE_CODE } from "@/lib/catalog";
import { topicState } from "@/lib/learning-state";

export default function SectionPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const { data: sections } = useQuery({
    queryKey: ["sections"],
    queryFn: fetchSections,
  });
  const { data: topics, isLoading, error } = useQuery({
    queryKey: ["topics", code],
    queryFn: () => fetchTopicsBySectionCode(code),
  });
  const { data: progress, error: progressError } = useExerciseProgress();

  const section = sections?.find((item) => item.code === code);
  usePageTitle(section?.title);

  if (sections && !section) return <PageMessage back={{ href: `/sections/${MAIN_ROUTE_CODE}`, label: "Ver la ruta principal" }}>No encontramos esta ruta.</PageMessage>;

  const states = new Map(
    (topics ?? []).map((topic) => [topic.id, progress ? topicState(topic, progress) : null]),
  );
  const evaluable = [...states.values()].filter((state) => state !== null);
  const mastered = evaluable.filter((state) => state === "mastered").length;

  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-10 text-white">
      <div className="rounded-[28px] border border-white/10 bg-white/5 p-6">
        <p className="text-xs uppercase tracking-[0.22em] text-cyan-300/70">
          {code === MAIN_ROUTE_CODE ? "Ruta principal" : "Ruta"}
        </p>
        <h1 className="mt-2 text-3xl font-semibold">{section?.title ?? "Cargando ruta…"}</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-white/70">
          {section?.description ?? "Explora los temas y empieza a practicar."}
        </p>
        {evaluable.length > 0 && (
          <p className="mt-4 text-sm text-cyan-50/90">
            Temas dominados: {mastered} de {evaluable.length}. Puedes abrir cualquiera, en el orden que quieras.
          </p>
        )}
        {progressError && <p className="mt-4 text-sm text-amber-100">No pudimos cargar tu avance. Los temas siguen disponibles.</p>}
      </div>

      {isLoading && <p className="mt-6 text-white/70">Cargando temas…</p>}
      {error && <p className="mt-6 text-white/70">No pudimos cargar los temas. Inténtalo de nuevo.</p>}
      {groupTopicsByStage(code, topics ?? []).map(({ stage, topics: stageTopics }) => (
        <section key={stage?.title ?? code} className="mt-8" aria-label={stage?.title}>
          {stage && (
            <header className="mb-4">
              <h2 className="text-xl font-semibold">{stage.title}</h2>
              <p className="mt-1 text-sm leading-6 text-white/65">{stage.description}</p>
              {stage.extra && <Link href={stage.extra.href} className="mt-1 inline-block text-sm text-cyan-200 underline underline-offset-4 hover:text-cyan-100">{stage.extra.label}</Link>}
            </header>
          )}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {stageTopics.map((topic) => {
              const state = states.get(topic.id);
              const Title = stage ? "h3" : "h2";
              return (
                <Link
                  key={topic.id}
                  href={`/sections/${code}/${topic.code}`}
                  className="rounded-[24px] border border-white/10 bg-white/5 p-5 transition hover:bg-white/10"
                >
                  {state && <TopicStateBadge state={state} />}
                  <Title className="mt-2 text-xl font-medium">{topic.title}</Title>
                  <p className="mt-2 text-sm leading-6 text-white/65">{topic.description}</p>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </main>
  );
}
