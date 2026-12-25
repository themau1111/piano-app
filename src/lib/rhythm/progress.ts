export const ROUNDS_TO_COMPLETE = 3;
export const TEMPOS = [{ bpm: 60, label: "Lento" }, { bpm: 75, label: "Medio" }, { bpm: 90, label: "Rápido" }];

export type RhythmProgress = {
  /** Delay of this device, in ms; null until it is measured. */
  delayMs: number | null;
  tempo: number;
  levels: Record<string, { attempts: number; rounds: number }>;
};

const storageKey = "musicaula:rhythm";
const empty: RhythmProgress = { delayMs: null, tempo: 60, levels: {} };

export function readRhythmProgress(): RhythmProgress {
  if (typeof window === "undefined") return empty;
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? "null") as Partial<RhythmProgress> | null;
    return {
      delayMs: Number.isFinite(value?.delayMs) ? value!.delayMs! : null,
      tempo: TEMPOS.some(({ bpm }) => bpm === value?.tempo) ? value!.tempo! : empty.tempo,
      levels: value?.levels ?? {},
    };
  } catch {
    return empty;
  }
}

function save(change: Partial<RhythmProgress>) {
  const next = { ...readRhythmProgress(), ...change };
  localStorage.setItem(storageKey, JSON.stringify(next));
  return next;
}

export const saveDelay = (delayMs: number | null) => save({ delayMs });
export const saveTempo = (tempo: number) => save({ tempo });

export function saveRhythmRound(levelId: string, success: boolean) {
  const { levels } = readRhythmProgress();
  const level = levels[levelId] ?? { attempts: 0, rounds: 0 };
  return save({ levels: { ...levels, [levelId]: { attempts: level.attempts + 1, rounds: level.rounds + (success ? 1 : 0) } } });
}

export function rhythmLevelState(progress: RhythmProgress, levelId: string) {
  const level = progress.levels[levelId];
  if (!level?.attempts) return "not_started" as const;
  return level.rounds >= ROUNDS_TO_COMPLETE ? ("completed" as const) : ("in_progress" as const);
}
