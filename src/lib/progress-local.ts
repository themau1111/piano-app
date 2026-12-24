import type { MasteryRule } from "@/lib/exercises/contracts";

export type LocalStats = {
  total: number;
  correct: number;
  streak: number;
  lastPlayedAt: string;
  masteredAt?: string | null;
};

const statsKeyPattern = /^ex_(\d+)_stats$/;

export function readLocalStats(exerciseId: number): LocalStats | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(`ex_${exerciseId}_stats`);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as LocalStats;
  } catch {
    return null;
  }
}

/**
 * Pass the mastery rule only for guided exercises: free practice counts as
 * activity, but never completes a topic. The API follows the same rule.
 */
export function writeLocalStats(exerciseId: number, correct: boolean, mastery?: MasteryRule) {
  if (typeof window === "undefined") return null;
  const now = new Date().toISOString();
  const cur = readLocalStats(exerciseId) ?? { total: 0, correct: 0, streak: 0, lastPlayedAt: now };
  const next: LocalStats = {
    total: cur.total + 1,
    correct: cur.correct + (correct ? 1 : 0),
    streak: correct ? cur.streak + 1 : 0,
    lastPlayedAt: now,
    masteredAt: cur.masteredAt ?? null,
  };
  if (
    mastery &&
    next.total >= mastery.minAttempts &&
    next.correct / next.total >= mastery.minAccuracy &&
    next.streak >= mastery.minStreak
  ) {
    next.masteredAt = now;
  }
  localStorage.setItem(`ex_${exerciseId}_stats`, JSON.stringify(next));
  return next;
}

export function readAllLocalStats() {
  const stats = new Map<number, LocalStats>();
  if (typeof window === "undefined") return stats;
  Object.keys(localStorage).forEach((key) => {
    const id = Number(key.match(statsKeyPattern)?.[1]);
    const item = id ? readLocalStats(id) : null;
    if (item) stats.set(id, item);
  });
  return stats;
}
