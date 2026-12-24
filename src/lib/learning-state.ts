import type { ProgressResponse, Topic } from "@/lib/exercises/contracts";
import type { LocalStats } from "@/lib/progress-local";

export type ExerciseProgress = {
  attempts: number;
  correct: number;
  mastered: boolean;
  lastPracticedAt: string | null;
};

export type ProgressByExercise = Map<number, ExerciseProgress>;

export type TopicState = "not_started" | "in_progress" | "mastered";

export const topicStateLabels: Record<TopicState, string> = {
  not_started: "Sin empezar",
  in_progress: "En práctica",
  mastered: "Dominado",
};

const REVIEW_ACCURACY = 0.75;
const REVIEW_AFTER_MS = 3 * 24 * 60 * 60 * 1000;

export function progressFromAccount(response: ProgressResponse): ProgressByExercise {
  return new Map(
    response.items.flatMap(({ exerciseId, stats }) =>
      stats
        ? [[exerciseId, {
            attempts: stats.attempts,
            correct: stats.correct,
            // A later mistake schedules a review, but does not undo mastery.
            mastered: Boolean(stats.mastered || stats.masteredAt),
            lastPracticedAt: stats.lastResult?.at ?? null,
          }] as const]
        : [],
    ),
  );
}

export function progressFromDevice(stats: Map<number, LocalStats>): ProgressByExercise {
  return new Map(
    [...stats].map(([exerciseId, item]) => [exerciseId, {
      attempts: item.total,
      correct: item.correct,
      mastered: Boolean(item.masteredAt),
      lastPracticedAt: item.lastPlayedAt,
    }]),
  );
}

/** Null when the topic has nothing to practice, so no state can be claimed. */
export function topicState(topic: Topic, progress: ProgressByExercise): TopicState | null {
  const exercises = topic.exercises ?? [];
  if (!exercises.length) return null;
  if (exercises.every((exercise) => progress.get(exercise.id)?.mastered)) return "mastered";
  return exercises.some((exercise) => progress.get(exercise.id)?.attempts) ? "in_progress" : "not_started";
}

export type TodayItem = {
  exerciseId: number;
  title: string;
  topicTitle: string;
  href: string;
  explanation: string;
  review: boolean;
};

const MAX_REVIEWS = 3;
const MAX_ROUTE_ITEMS = 2;

/** A short session: a few reviews first, then the next step of the route. */
export function shortSession(items: TodayItem[]) {
  return [
    ...items.filter((item) => item.review).slice(0, MAX_REVIEWS),
    ...items.filter((item) => !item.review).slice(0, MAX_ROUTE_ITEMS),
  ];
}

/** Topics never tried open on the topic page, where the lesson comes first. */
export function practiceHref(sectionCode: string, topicCode: string, exerciseId: number, attempts: number) {
  const topicHref = `/sections/${sectionCode}/${topicCode}`;
  return attempts > 0 ? `${topicHref}/exercise/${exerciseId}` : topicHref;
}

/** Guest counterpart of the API's practice queue, limited to one route. */
export function guestPracticeItems(
  sectionCode: string,
  topics: Topic[],
  progress: ProgressByExercise,
  now = Date.now(),
): TodayItem[] {
  const currentTopic = topics.find((topic) => {
    const state = topicState(topic, progress);
    return state !== null && state !== "mastered";
  });

  return topics.flatMap((topic) =>
    (topic.exercises ?? []).flatMap((exercise): TodayItem[] => {
      const stats = progress.get(exercise.id);
      const attempts = stats?.attempts ?? 0;
      const weak = attempts > 0 && !stats?.mastered && stats!.correct / attempts < REVIEW_ACCURACY;
      const stale = attempts > 0 && now - Date.parse(stats?.lastPracticedAt ?? "") >= REVIEW_AFTER_MS;
      const current = topic.id === currentTopic?.id && !stats?.mastered;
      if (!weak && !stale && !current) return [];
      return [{
        exerciseId: exercise.id,
        title: exercise.title,
        topicTitle: topic.title,
        href: practiceHref(sectionCode, topic.code, exercise.id, attempts),
        review: weak || stale,
        explanation: weak
          ? "Fallaste varias veces en esta práctica y conviene repasarla."
          : stale
            ? "Hace tres días o más que no la practicas."
            : attempts > 0
              ? "Ya la empezaste y todavía no la dominas."
              : "Es el siguiente paso de tu ruta.",
      }];
    }),
  );
}
