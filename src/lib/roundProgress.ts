/** Per lesson: whether it was tried and which rounds were achieved. */
export type RoundProgress = Record<string, { tried: boolean; rounds: number[] }>;

/** Progress of a path whose lessons are completed round by round, kept on this device. */
export function createRoundProgress(storageKey: string) {
  function read(): RoundProgress {
    if (typeof window === "undefined") return {};
    try {
      const value = JSON.parse(localStorage.getItem(storageKey) ?? "null") as RoundProgress | null;
      return value && typeof value === "object" ? value : {};
    } catch {
      return {};
    }
  }

  function saveRound(id: string, round: number, achieved: boolean) {
    const progress = read();
    const rounds = progress[id]?.rounds ?? [];
    const next = { ...progress, [id]: { tried: true, rounds: achieved && !rounds.includes(round) ? [...rounds, round] : rounds } };
    localStorage.setItem(storageKey, JSON.stringify(next));
    return next;
  }

  return { read, saveRound };
}

export function roundLessonState(progress: RoundProgress, lesson: { id: string; rounds: unknown[] }) {
  const saved = progress[lesson.id];
  if (!saved?.tried) return "not_started" as const;
  return lesson.rounds.every((_, round) => saved.rounds?.includes(round)) ? ("completed" as const) : ("in_progress" as const);
}
