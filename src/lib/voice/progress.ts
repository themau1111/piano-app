import { ROUNDS_TO_COMPLETE } from "./lessons";
import { MIN_RANGE_SEMITONES, type VoiceRange } from "./sequence";

export type VoiceLessonState = "not_started" | "in_progress" | "completed";

export type VoiceProgress = {
  range: VoiceRange | null;
  /** `rounds` are sung and checked; `byEar` is practice without a microphone. */
  lessons: Record<string, { rounds: number; byEar: boolean; completed: boolean }>;
};

const storageKey = "musicaula:voice-path";
const empty: VoiceProgress = { range: null, lessons: {} };

export function readVoiceProgress(): VoiceProgress {
  if (typeof window === "undefined") return empty;
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? "null") as Partial<VoiceProgress> | null;
    const range = value?.range;
    const valid = range && Number.isInteger(range.low) && Number.isInteger(range.high) && range.high - range.low >= MIN_RANGE_SEMITONES;
    return { range: valid ? range : null, lessons: value?.lessons ?? {} };
  } catch {
    return empty;
  }
}

function save(progress: VoiceProgress) {
  localStorage.setItem(storageKey, JSON.stringify(progress));
  return progress;
}

function withLesson(progress: VoiceProgress, id: string, change: Partial<VoiceProgress["lessons"][string]>): VoiceProgress {
  const current = progress.lessons[id] ?? { rounds: 0, byEar: false, completed: false };
  return { ...progress, lessons: { ...progress.lessons, [id]: { ...current, ...change } } };
}

export function saveRange(range: VoiceRange, sung: boolean) {
  const progress = { ...readVoiceProgress(), range };
  return save(withLesson(progress, "rango", sung ? { completed: true } : { byEar: true }));
}

export function saveRound(id: string) {
  const progress = readVoiceProgress();
  const rounds = (progress.lessons[id]?.rounds ?? 0) + 1;
  return save(withLesson(progress, id, rounds >= ROUNDS_TO_COMPLETE ? { rounds, completed: true } : { rounds }));
}

export function savePracticeByEar(id: string) {
  return save(withLesson(readVoiceProgress(), id, { byEar: true }));
}

export function voiceLessonState(progress: VoiceProgress, id: string): VoiceLessonState {
  const lesson = progress.lessons[id];
  if (lesson?.completed) return "completed";
  return lesson?.rounds || lesson?.byEar ? "in_progress" : "not_started";
}
