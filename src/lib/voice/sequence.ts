import { HoldCounter, centsToTarget } from "../tuner/voiceTracker.ts";

export type VoiceRange = { low: number; high: number };

/** Every pattern of the path spans a fifth or less, plus room for a natural root. */
export const MIN_RANGE_SEMITONES = 8;

const NATURAL = new Set([0, 2, 4, 5, 7, 9, 11]);
/** Major patterns up to the fifth have no accidentals from these roots. */
const PLAIN_ROOTS = new Set([0, 5, 7]);

/** Notes to sing in a round: the pattern moved to a root that fits the voice. */
export function roundTargets(pattern: number[], range: VoiceRange, round: number) {
  const lowest = range.low - Math.min(...pattern);
  const highest = range.high - Math.max(...pattern);
  const roots: number[] = [];
  for (let midi = lowest; midi <= highest; midi++) if (NATURAL.has(midi % 12)) roots.push(midi);
  const plain = roots.filter((midi) => PLAIN_ROOTS.has(midi % 12));
  const options = pattern.length > 1 && plain.length ? plain : roots;
  if (!options.length) throw new RangeError("The voice range is too narrow for this pattern");
  const root = options[(Math.floor(options.length / 2) + round) % options.length];
  return pattern.map((offset) => root + offset);
}

const ENTRY_MS = 250;
const ENTRY_SPREAD = 0.5;

export type SequenceView = {
  /** Note being asked for; equals the number of notes when done. */
  index: number;
  done: boolean;
  heldMs: number;
  /** Distance to the current note, or null while no voice is heard. */
  cents: number | null;
  /** Octaves the student moved the pattern, in semitones. */
  shift: number;
};

/**
 * Follows a sung sequence. The first note is accepted in any octave and fixes
 * the octave of the rest, so the direction of every step still matters.
 */
export class SequenceTracker {
  /** Cents off when each note was first settled on; null if never measured. */
  readonly entries: (number | null)[];
  private targets: number[];
  private tolerance: number;
  private holdMs: number;
  private hold: HoldCounter;
  private index = 0;
  private shift: number | null = null;
  private settling: { time: number; pitch: number } | null = null;

  constructor(targets: number[], { tolerance, holdMs }: { tolerance: number; holdMs: number }) {
    this.targets = targets;
    this.tolerance = tolerance;
    this.holdMs = holdMs;
    this.hold = new HoldCounter(tolerance);
    this.entries = targets.map(() => null);
  }

  push(time: number, pitch: number | null): SequenceView {
    if (this.index >= this.targets.length) return this.view(0, null);
    const target = this.targets[this.index];
    let cents: number | null = null;
    if (pitch !== null) {
      cents = this.shift === null ? centsToTarget(pitch, target) : (pitch - target - this.shift) * 100;
      this.recordEntry(time, pitch, cents);
    } else {
      this.settling = null;
    }

    const heldMs = this.hold.push(time, cents);
    if (heldMs < this.holdMs || pitch === null) return this.view(heldMs, cents);

    this.entries[this.index] ??= cents;
    this.shift ??= 12 * Math.round((pitch - target) / 12);
    this.index += 1;
    this.hold.reset();
    this.settling = null;
    return this.view(0, null);
  }

  private recordEntry(time: number, pitch: number, cents: number) {
    if (this.entries[this.index] !== null) return;
    // Still holding the previous note is not a wrong entry.
    const previous = this.index > 0 ? this.targets[this.index - 1] + (this.shift ?? 0) : null;
    if (previous !== null && Math.abs(pitch - previous) * 100 <= this.tolerance) {
      this.settling = null;
      return;
    }
    if (!this.settling || Math.abs(pitch - this.settling.pitch) > ENTRY_SPREAD) this.settling = { time, pitch };
    if (time - this.settling.time >= ENTRY_MS) this.entries[this.index] = cents;
  }

  private view(heldMs: number, cents: number | null): SequenceView {
    return { index: this.index, done: this.index >= this.targets.length, heldMs, cents, shift: this.shift ?? 0 };
  }
}

const EXTREME_HOLD_MS = 700;

/** Lowest or highest note the student has held, while exploring freely. */
export class ExtremeNoteFinder {
  private side: "low" | "high";
  private anchor: { time: number; pitch: number } | null = null;
  private lastTime = 0;
  best: number | null = null;

  constructor(side: "low" | "high") {
    this.side = side;
  }

  push(time: number, pitch: number | null) {
    if (pitch === null || time - this.lastTime > 250) this.anchor = null;
    this.lastTime = time;
    if (pitch === null) return this.best;
    if (!this.anchor || Math.abs(pitch - this.anchor.pitch) > ENTRY_SPREAD) this.anchor = { time, pitch };
    if (time - this.anchor.time < EXTREME_HOLD_MS) return this.best;
    const midi = Math.round(pitch);
    if (this.best === null || (this.side === "low" ? midi < this.best : midi > this.best)) this.best = midi;
    return this.best;
  }
}
