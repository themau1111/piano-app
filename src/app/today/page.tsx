"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useExerciseProgress } from "@/app/hooks/useExerciseProgress";
import { fetchTopicsBySectionCode, getPracticeQueue } from "@/lib/api/api";
import { useAuth } from "@/lib/auth-store";
import { MAIN_ROUTE_CODE } from "@/lib/catalog";
import { guestPracticeItems, practiceHref, shortSession, type TodayItem } from "@/lib/learning-state";

function useTodayItems() {
  const { mode, userId } = useAuth();
  const isGuest = mode === "guest";
  const queue = useQuery({
    queryKey: ["practiceQueue", userId, MAIN_ROUTE_CODE],
    queryFn: () => getPracticeQueue(MAIN_ROUTE_CODE),
    enabled: !isGuest,
  });
  const topics = useQuery({
    queryKey: ["topics", MAIN_ROUTE_CODE],
    queryFn: () => fetchTopicsBySectionCode(MAIN_ROUTE_CODE),
    enabled: isGuest,
  });
  const progress = useExerciseProgress();

  if (isGuest) {
    return {
      isGuest,
      error: topics.error ?? progress.error,
      items: topics.data && progress.data ? guestPracticeItems(MAIN_ROUTE_CODE, topics.data, progress.data) : null,
    };
  }
  return {
    isGuest,
    error: queue.error,
    items: queue.data?.items.map((item): TodayItem => ({
      exerciseId: item.exerciseId,
      title: item.title,
      topicTitle: item.topicTitle,
      href: practiceHref(item.sectionCode, item.topicCode, item.exerciseId, item.stats?.attempts ?? 0),
      explanation: item.explanation ?? "Te ayuda a avanzar en tu ruta.",
      review: item.reason === "due",
    })) ?? null,
  };
}

export default function TodayPage() {
  const { items, error, isGuest } = useTodayItems();
  const session = items ? shortSession(items) : null;

  return (
    <main className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-3xl px-4 py-10 text-white">
      <header className="rounded-[28px] border border-white/10 bg-white/5 p-6">
        <h1 className="text-3xl font-semibold">Practica hoy</h1>
        <p className="mt-3 text-sm leading-6 text-white/70">
          Una sesión corta: primero lo que conviene repasar y después el siguiente paso de tu ruta.
        </p>
        {isGuest && <p className="mt-2 text-sm leading-6 text-white/60">Usamos lo que has practicado en este dispositivo.</p>}
      </header>

      {!session && !error && <p className="mt-6 text-white/70">Preparando tu práctica…</p>}
      {!session && error && <p className="mt-6 text-white/70">No pudimos preparar tu práctica. Inténtalo de nuevo.</p>}
      {session && session.length > 0 && (
        <ol className="mt-6 grid gap-4">
          {session.map((item) => (
            <li key={item.exerciseId} className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-white/10 bg-white/5 p-5">
              <div className="min-w-0 flex-1 basis-64">
                <p className="text-sm text-cyan-200/80">{item.review ? "Repaso" : "Tu ruta"} · {item.topicTitle}</p>
                <h2 className="mt-1 text-xl font-medium">{item.title}</h2>
                <p className="mt-2 text-sm leading-6 text-white/65">{item.explanation}</p>
              </div>
              <Link href={item.href} aria-label={`Practicar ${item.title}`} className="rounded-2xl bg-cyan-300 px-4 py-2 text-sm font-medium text-slate-950">
                Practicar
              </Link>
            </li>
          ))}
        </ol>
      )}
      {session?.length === 0 && (
        <section className="mt-6 rounded-[24px] border border-white/10 bg-white/5 p-5">
          <h2 className="text-xl font-medium">No tienes nada pendiente hoy</h2>
          <p className="mt-2 text-sm leading-6 text-white/65">Elige un ejercicio libre o vuelve a cualquier tema de la ruta.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/practice" className="rounded-2xl bg-cyan-300 px-4 py-2 text-sm font-medium text-slate-950">Ver ejercicios</Link>
            <Link href={`/sections/${MAIN_ROUTE_CODE}`} className="rounded-2xl border border-white/15 px-4 py-2 text-sm font-medium text-white/80 hover:bg-white/5">Ver la ruta</Link>
          </div>
        </section>
      )}
    </main>
  );
}
