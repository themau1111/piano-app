import { PATTERN_BEATS, describeBeat, patternOnsets, symbolInfo, type PlacedSymbol } from "./patterns.ts";

/** A tap this close to its note counts as on time. */
export const ON_TIME_MS = 100;
/** Farther than this, a tap belongs to no note. */
const MAX_WINDOW_MS = 250;

export type NoteResult = { beat: number; /** Negative when early; null when missing. */ offsetMs: number | null };

export type RoundResult = {
  notes: NoteResult[];
  /** Taps that match no note, in beats. */
  extras: number[];
  success: boolean;
};

export function matchTaps(expectedMs: number[], tapsMs: number[], windowMs: number) {
  const pairs = expectedMs
    .flatMap((expected, note) => tapsMs.map((tap, index) => ({ note, index, offset: tap - expected })))
    .filter((pair) => Math.abs(pair.offset) <= windowMs)
    .sort((a, b) => Math.abs(a.offset) - Math.abs(b.offset));
  const offsets: (number | null)[] = expectedMs.map(() => null);
  const used = new Set<number>();
  for (const { note, index, offset } of pairs) {
    if (offsets[note] !== null || used.has(index)) continue;
    offsets[note] = offset;
    used.add(index);
  }
  return { offsets, extras: tapsMs.filter((_, index) => !used.has(index)) };
}

/** `tapsMs` are measured from the first beat of the pattern. */
export function evaluateRound(pattern: PlacedSymbol[], tapsMs: number[], tempo: number): RoundResult {
  const beatMs = 60_000 / tempo;
  const onsets = patternOnsets(pattern);
  const gaps = onsets.slice(1).map((onset, i) => (onset - onsets[i]) * beatMs);
  const windowMs = Math.min(MAX_WINDOW_MS, ...gaps.map((gap) => gap / 2));
  // Tapping along with the count-in is fine.
  const taps = tapsMs.filter((tap) => tap >= -windowMs && tap < PATTERN_BEATS * beatMs + windowMs);
  const { offsets, extras } = matchTaps(onsets.map((onset) => onset * beatMs), taps, windowMs);
  const offTime = offsets.filter((offset) => offset === null || Math.abs(offset) > ON_TIME_MS).length;
  return {
    notes: onsets.map((beat, i) => ({ beat, offsetMs: offsets[i] })),
    extras: extras.map((tap) => tap / beatMs),
    success: !extras.length && !offsets.includes(null) && offTime <= Math.floor(onsets.length / 5),
  };
}

export function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

const measured = (result: RoundResult) => result.notes.flatMap((note) => (note.offsetMs === null ? [] : [note.offsetMs]));

/** Even taps that are all shifted the same way point to the device, not to the student. */
export function looksUncalibrated(result: RoundResult) {
  const offsets = measured(result);
  if (offsets.length < 4) return false;
  const centre = median(offsets);
  return Math.abs(centre) >= 70 && median(offsets.map((offset) => Math.abs(offset - centre))) <= 30;
}

/** One or two sentences: what happened and what to try next. */
export function describeRound(pattern: PlacedSymbol[], result: RoundResult) {
  const offsets = measured(result);
  if (!offsets.length && !result.extras.length) return "No registré ningún toque. Usa el botón grande, la barra espaciadora o Enter.";

  const missed = result.notes.filter((note) => note.offsetMs === null);
  if (missed.length > result.notes.length / 2) return "Faltaron varias notas. Escucha el patrón, cuéntalo en voz alta y prueba más lento.";
  if (missed.length) return `Faltó la nota en ${describeBeat(missed[0].beat)}. Cuenta en voz alta hasta llegar a ella.`;

  if (result.extras.length) {
    const beat = Math.max(0, result.extras[0]);
    const place = [...pattern].reverse().find((item) => item.beat <= beat);
    if (place?.symbol === "half") return "Tocaste de más dentro de una blanca. Se toca una vez y se deja pasar el segundo pulso.";
    if (place && !symbolInfo[place.symbol].onsets.includes(0)) return "Tocaste durante un silencio. Cuéntalo por dentro, sin tocar.";
    return "Hubo un toque de más. Toca una sola vez por nota.";
  }

  const centre = median(offsets);
  if (!result.success) {
    if (centre <= -50) return "Vas adelantado. Espera el clic en vez de anticiparlo.";
    if (centre >= 50) return "Vas atrasado. Prepara el toque antes de que suene el clic.";
    const worst = result.notes.reduce((a, b) => (Math.abs(b.offsetMs ?? 0) > Math.abs(a.offsetMs ?? 0) ? b : a));
    return `La nota en ${describeBeat(worst.beat)} llegó ${(worst.offsetMs ?? 0) < 0 ? "antes" : "después"} de tiempo. Escucha el patrón y fíjate en ese lugar.`;
  }
  if (centre <= -40) return "¡Patrón logrado! Tiendes a adelantarte un poco.";
  if (centre >= 40) return "¡Patrón logrado! Tiendes a atrasarte un poco.";
  return "¡Patrón logrado! Todas las notas en su lugar.";
}

export const CALIBRATION_BEATS = 10;
/** The first taps are spent finding the pulse. */
const CALIBRATION_SKIPPED = 2;

/** Usual delay between hearing a click and its tap being registered; null if the taps are too uneven. */
export function measureDelay(tapsMs: number[], tempo: number) {
  const beatMs = 60_000 / tempo;
  const expected = Array.from({ length: CALIBRATION_BEATS }, (_, i) => i * beatMs);
  const offsets = matchTaps(expected, tapsMs, beatMs / 2).offsets.slice(CALIBRATION_SKIPPED).filter((offset) => offset !== null);
  if (offsets.length < CALIBRATION_BEATS - CALIBRATION_SKIPPED - 2) return null;
  const centre = median(offsets);
  if (median(offsets.map((offset) => Math.abs(offset - centre))) > 40) return null;
  return Math.round(centre);
}
