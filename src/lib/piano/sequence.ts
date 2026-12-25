import type { PianoStep } from "./lessons";

/** Wrong keys on the same step before the right one is lit. */
export const MISSES_BEFORE_HELP = 2;

export type KeyPress = { midi: number; result: "correct" | "wrong" | "octave" };

export type SequenceState = {
  index: number;
  done: boolean;
  /** Notes of the current step already played. */
  collected: number[];
  held: number[];
  misses: number;
  /** The keys of the current step are lit. */
  shown: boolean;
  /** Some key had to be lit during the round. */
  helped: boolean;
  /** Steps with at least one wrong key. */
  missedSteps: number[];
  /** Some notes that go together were played one by one. */
  apart: boolean;
  last: KeyPress | null;
};

export type SequenceAction = { type: "press" | "release"; midi: number } | { type: "help" } | { type: "restart" };

export const initialSequence: SequenceState = {
  index: 0, done: false, collected: [], held: [], misses: 0, shown: false, helped: false, missedSteps: [], apart: false, last: null,
};

export const stepNotes = (step: PianoStep) => [...(step.left ?? []), ...(step.right ?? [])];

export function reduceSequence(steps: PianoStep[], state: SequenceState, action: SequenceAction): SequenceState {
  if (action.type === "restart") return { ...initialSequence, held: state.held };
  if (action.type === "help") return state.done ? state : { ...state, shown: true, helped: true };
  if (action.type === "release") return { ...state, held: state.held.filter((midi) => midi !== action.midi) };

  const { midi } = action;
  const held = state.held.includes(midi) ? state.held : [...state.held, midi];
  if (state.done) return { ...state, held };

  const notes = stepNotes(steps[state.index]);
  if (!notes.includes(midi)) {
    // The right note in another octave is worth saying, but is not a mistake in the name.
    if (notes.some((note) => (note - midi) % 12 === 0)) return { ...state, held, last: { midi, result: "octave" } };
    const misses = state.misses + 1;
    const help = misses >= MISSES_BEFORE_HELP;
    return {
      ...state,
      held,
      misses,
      shown: state.shown || help,
      helped: state.helped || help,
      missedSteps: state.missedSteps.includes(state.index) ? state.missedSteps : [...state.missedSteps, state.index],
      last: { midi, result: "wrong" },
    };
  }

  const collected = state.collected.includes(midi) ? state.collected : [...state.collected, midi];
  const last: KeyPress = { midi, result: "correct" };
  if (collected.length < notes.length) return { ...state, held, collected, last };

  const index = state.index + 1;
  return {
    ...state,
    held,
    index,
    done: index === steps.length,
    collected: [],
    misses: 0,
    shown: false,
    apart: state.apart || !notes.every((note) => held.includes(note)),
    last,
  };
}

/** Finger for a note: five-finger position, or 5-3-1 for a chord of the left hand. */
export function fingerFor(step: PianoStep, midi: number) {
  if (step.left?.includes(midi)) {
    return step.left.length === 3 ? [5, 3, 1][step.left.indexOf(midi)] : 5 - [48, 50, 52, 53, 55].indexOf(midi);
  }
  return [60, 62, 64, 65, 67].indexOf(midi) + 1;
}

/** Smallest keyboard that holds the round, so that the keys stay wide on a phone. */
export function keyboardRange(steps: PianoStep[]): [number, number] {
  const notes = steps.flatMap(stepNotes);
  if (Math.min(...notes) >= 60) return [60, 72];
  return Math.max(...notes) <= 60 ? [48, 60] : [48, 67];
}

/** Note on or note off of a MIDI message; anything else is ignored. */
export function parseMidiMessage(data: ArrayLike<number> | null | undefined) {
  if (!data || data.length < 3) return null;
  const command = data[0] & 0xf0;
  if (command === 0x90 && data[2] > 0) return { type: "press" as const, midi: data[1] };
  if (command === 0x80 || command === 0x90) return { type: "release" as const, midi: data[1] };
  return null;
}
