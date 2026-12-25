import { positionMidi, samePosition, type Position } from "./fretboard.ts";

/** Wrong places on the same note before the right one is lit. */
export const MISSES_BEFORE_HELP = 2;

export type SequenceState = {
  index: number;
  done: boolean;
  misses: number;
  /** The place of the current note is lit. */
  shown: boolean;
  /** Some place had to be lit during the round. */
  helped: boolean;
  /** Notes with at least one wrong place. */
  missedNotes: number[];
  last: { result: "correct" | "wrong"; position: Position } | { result: "heard"; midi: number } | null;
};

export type SequenceAction =
  | { type: "press"; position: Position }
  /** A note from a real guitar: its pitch is known, but not where it was played. */
  | { type: "hear"; midi: number }
  | { type: "help" }
  | { type: "restart" };

export const initialSequence: SequenceState = { index: 0, done: false, misses: 0, shown: false, helped: false, missedNotes: [], last: null };

export function reduceSequence(notes: Position[], state: SequenceState, action: SequenceAction): SequenceState {
  if (action.type === "restart") return initialSequence;
  if (state.done) return state;
  if (action.type === "help") return { ...state, shown: true, helped: true };

  const target = notes[state.index];
  if (action.type === "hear" ? action.midi === positionMidi(target) : samePosition(action.position, target)) {
    const index = state.index + 1;
    return { ...state, index, done: index === notes.length, misses: 0, shown: false, last: { result: "correct", position: target } };
  }
  // The microphone can catch a string that was still ringing, so it is only reported.
  if (action.type === "hear") return { ...state, last: { result: "heard", midi: action.midi } };

  const misses = state.misses + 1;
  const help = misses >= MISSES_BEFORE_HELP;
  return {
    ...state,
    misses,
    shown: state.shown || help,
    helped: state.helped || help,
    missedNotes: state.missedNotes.includes(state.index) ? state.missedNotes : [...state.missedNotes, state.index],
    last: { result: "wrong", position: action.position },
  };
}

const placeName = ({ string, fret }: Position) => (fret === 0 ? `cuerda ${string} al aire` : `cuerda ${string}, traste ${fret}`);

const list = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`);

export function describeSequence(kind: "strings" | "tab", notes: Position[], state: SequenceState, noteName: (midi: number) => string) {
  if (state.done) {
    const missed = [...new Set(state.missedNotes.map((index) => placeName(notes[index])))];
    const result = missed.length ? `Terminaste la ronda. Repasa: ${missed.join("; ")}.` : "Ronda completa, sin errores.";
    return state.helped ? `${result} Para lograrla, repítela sin que te mostremos el lugar.` : result;
  }

  const target = notes[state.index];
  const ask = `Toca la cuerda ${target.string}, ${noteName(positionMidi(target))}.`;
  const { last } = state;
  if (!last) return kind === "strings" ? ask : "Lee cada número y toca ese lugar en el diapasón, a tu ritmo.";
  if (last.result === "correct") {
    return kind === "strings" ? `Bien. ${ask}` : `Bien, sonó ${noteName(positionMidi(last.position))}. Sigue la siguiente.`;
  }
  if (last.result === "heard") return `Escuché ${noteName(last.midi)} y la nota escrita es ${noteName(positionMidi(target))}. Revisa la cuerda y el traste, o si la guitarra está afinada.`;

  const { position } = last;
  const lit = state.shown ? " Te mostramos el lugar." : "";
  if (kind === "strings") {
    if (position.string === target.string) return `Es la cuerda correcta, pero ahora va al aire, sin pisar trastes.${lit}`;
    const thinner = target.string < position.string;
    return `Ésa es la cuerda ${position.string}. La ${target.string} es más ${thinner ? "delgada" : "gruesa"}: está más ${thinner ? "arriba" : "abajo"} en el dibujo.${lit}`;
  }
  if (position.string === target.string) {
    return `Es la cuerda correcta, pero ${position.fret ? `tocaste el traste ${position.fret}` : "la tocaste al aire"}. Fíjate en el número.${lit}`;
  }
  return `Tocaste la cuerda ${position.string}. Cuenta las líneas desde arriba: la primera es la cuerda 1.${lit}`;
}

/** Checks the fingers of a chord, string by string; null when it is right. */
export function describeShapeError(expected: (number | null)[], placed: (number | null)[]) {
  const wrong = expected.flatMap((fret, i) => (fret === placed[i] ? [] : [{ string: i + 1, fret, placed: placed[i] }]));
  if (!wrong.length) return null;
  const extra = wrong.filter(({ fret, placed }) => fret === 0 && placed !== 0);
  const mute = wrong.find(({ fret }) => fret === null);
  const fretted = wrong.filter(({ fret }) => fret);
  const parts: string[] = [];
  if (fretted.length) parts.push(`Revisa ${fretted.length > 1 ? "las cuerdas" : "la cuerda"} ${list(fretted.map(({ string }) => String(string)))}: ${fretted.length > 1 ? "no están" : "no está"} en su traste.`);
  if (extra.length) parts.push(`${extra.length > 1 ? "Las cuerdas" : "La cuerda"} ${list(extra.map(({ string }) => String(string)))} ${extra.length > 1 ? "van" : "va"} al aire.`);
  if (mute) parts.push(`La cuerda ${mute.string} no se toca en este acorde: márcala con ✕.`);
  return parts.join(" ");
}
