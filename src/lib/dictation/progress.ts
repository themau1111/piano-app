export const ROUNDS_TO_COMPLETE = 3;
export const TEMPOS = [{ bpm: 60, label: "Lento" }, { bpm: 75, label: "Medio" }, { bpm: 90, label: "Rápido" }];

export type DictationProgress = {
  tempo: number;
  levels: Record<string, { attempts: number; rounds: number }>;
};

const storageKey = "musicaula:dictation";
const empty: DictationProgress = { tempo: 60, levels: {} };

export function readDictationProgress(): DictationProgress {
  if (typeof window === "undefined") return empty;
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? "null") as Partial<DictationProgress> | null;
    return {
      tempo: TEMPOS.some(({ bpm }) => bpm === value?.tempo) ? value!.tempo! : empty.tempo,
      levels: value?.levels ?? {},
    };
  } catch {
    return empty;
  }
}

function save(change: Partial<DictationProgress>) {
  const next = { ...readDictationProgress(), ...change };
  localStorage.setItem(storageKey, JSON.stringify(next));
  return next;
}

export const saveDictationTempo = (tempo: number) => save({ tempo });

export function saveDictationRound(levelId: string, success: boolean) {
  const { levels } = readDictationProgress();
  const level = levels[levelId] ?? { attempts: 0, rounds: 0 };
  return save({ levels: { ...levels, [levelId]: { attempts: level.attempts + 1, rounds: level.rounds + (success ? 1 : 0) } } });
}

export function dictationLevelState(progress: DictationProgress, levelId: string) {
  const level = progress.levels[levelId];
  if (!level?.attempts) return "not_started" as const;
  return level.rounds >= ROUNDS_TO_COMPLETE ? ("completed" as const) : ("in_progress" as const);
}
