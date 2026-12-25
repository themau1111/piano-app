import { describeBeat, symbolInfo, type PlacedSymbol, type RhythmSymbol } from "../rhythm/patterns.ts";

/** Checks allowed before the answer is shown. */
export const ATTEMPTS = 2;

export type HeldNote = { beat: number; beats: number; midi: number };

/** Writes a symbol on a beat and clears whatever it overlaps. */
export function placeSymbol(answer: PlacedSymbol[], beat: number, symbol: RhythmSymbol): PlacedSymbol[] {
  const end = beat + symbolInfo[symbol].beats;
  return [...answer.filter((item) => item.beat >= end || item.beat + symbolInfo[item.symbol].beats <= beat), { symbol, beat }]
    .sort((a, b) => a.beat - b.beat);
}

/** First beat without a symbol, looking from `from` and then from the start; null when it is full. */
export function nextEmptyBeat(answer: PlacedSymbol[], beats: number, from = 0): number | null {
  const covered = new Set(answer.flatMap((item) => Array.from({ length: symbolInfo[item.symbol].beats }, (_, i) => item.beat + i)));
  for (let i = 0; i < beats; i++) {
    const beat = (from + i) % beats;
    if (!covered.has(beat)) return beat;
  }
  return null;
}

/** Notes of the pattern that the answer does not have in the same place. */
export function rhythmMisses(target: PlacedSymbol[], answer: PlacedSymbol[]) {
  return target.filter((item) => !answer.some((written) => written.beat === item.beat && written.symbol === item.symbol));
}

/** Positions of the melody written with another note. */
export function melodyMisses(target: number[], answer: Array<number | null>) {
  return target.flatMap((midi, i) => (answer[i] === midi ? [] : [i]));
}

const whatSounds: Record<RhythmSymbol, string> = {
  quarter: "empieza una sola nota, que termina antes del siguiente clic",
  "quarter-rest": "no empieza ninguna nota",
  half: "empieza una nota que sigue sonando en el pulso siguiente",
  eighths: "se oyen dos notas",
  offbeat: "la nota entra a la mitad",
};

const places = (count: number) => (count === 1 ? "Hay un lugar distinto." : `Hay ${count} lugares distintos.`);

export function rhythmHint(misses: PlacedSymbol[]) {
  return `${places(misses.length)} Escucha otra vez ${describeBeat(misses[0].beat)}: ${whatSounds[misses[0].symbol]}.`;
}

export function melodyHint(target: number[], answer: Array<number | null>, misses: number[]) {
  const first = misses[0];
  return `${places(misses.length)} Escucha otra vez la nota ${first + 1}: suena más ${target[first] > answer[first]! ? "aguda" : "grave"} que la que escribiste.`;
}

/** The pattern on one note. Lengths are shortened a little so that repeated notes separate. */
export function rhythmTones(pattern: PlacedSymbol[], midi = 67): HeldNote[] {
  return pattern.flatMap(({ symbol, beat }) => {
    const { beats, onsets } = symbolInfo[symbol];
    return onsets.map((onset, i) => ({ beat: beat + onset, beats: ((onsets[i + 1] ?? beats) - onset) * 0.85, midi }));
  });
}

export function melodyTones(notes: Array<number | null>): HeldNote[] {
  return notes.flatMap((midi, beat) => (midi === null ? [] : [{ beat, beats: 0.9, midi }]));
}
