/** Time a pitch has to last before it counts as a sung note. */
const ONSET_MS = 120;
const MIN_FRAMES = 4;
/** Wider than a normal vibrato; speech and knocks usually exceed it. */
const MAX_SPREAD_SEMITONES = 1.6;
const AVERAGE_MS = 400;
/** Hysteresis: a note close to the border must not flicker. */
const NOTE_SWITCH_SEMITONES = 0.6;

export type VoiceReading = {
  /** Fractional MIDI number, averaged so vibrato does not move the needle. */
  pitch: number;
  /** Nearest note. */
  midi: number;
  /** Distance from `midi`, in cents. */
  cents: number;
  frequency: number;
};

export function frequencyToMidi(frequency: number) {
  return 69 + 12 * Math.log2(frequency / 440);
}

export function midiToFrequency(midi: number) {
  return 440 * 2 ** ((midi - 69) / 12);
}

/**
 * Distance in cents from a sung pitch to a target note in whichever octave is
 * closest, so every voice can practise the same note.
 */
export function centsToTarget(pitch: number, targetMidi: number) {
  const difference = pitch - targetMidi;
  return (difference - 12 * Math.round(difference / 12)) * 100;
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/** Turns raw pitch frames into stable notes and drops short or gliding sounds. */
export class VoiceTracker {
  private recent: { time: number; pitch: number }[] = [];
  private note: number | null = null;

  /** Pitch to favour in the next frame, in Hz. */
  get lastFrequency() {
    if (this.recent.length < MIN_FRAMES) return null;
    return midiToFrequency(median(this.recent.slice(-5).map((frame) => frame.pitch)));
  }

  reset() {
    this.recent = [];
    this.note = null;
  }

  push(time: number, frequency: number | null): VoiceReading | null {
    const last = this.recent[this.recent.length - 1];
    if (last && time - last.time > ONSET_MS) this.reset();
    if (frequency === null) return null;

    this.recent.push({ time, pitch: frequencyToMidi(frequency) });
    this.recent = this.recent.filter((frame) => time - frame.time <= AVERAGE_MS);

    const onset = this.recent.filter((frame) => time - frame.time <= ONSET_MS + 40);
    if (onset.length < MIN_FRAMES || time - onset[0].time < ONSET_MS) return null;
    const pitches = onset.map((frame) => frame.pitch).sort((a, b) => a - b);
    // Ignore one outlier on each side when there are enough frames.
    const trim = pitches.length >= 6 ? 1 : 0;
    if (pitches[pitches.length - 1 - trim] - pitches[trim] > MAX_SPREAD_SEMITONES) return null;

    // Average only what belongs to the current note, not the previous one.
    const centre = median(pitches);
    const held = this.recent.filter((frame) => Math.abs(frame.pitch - centre) <= MAX_SPREAD_SEMITONES / 2);
    const pitch = held.reduce((sum, frame) => sum + frame.pitch, 0) / held.length;

    if (this.note === null || Math.abs(pitch - this.note) > NOTE_SWITCH_SEMITONES) this.note = Math.round(pitch);
    return { pitch, midi: this.note, cents: (pitch - this.note) * 100, frequency: midiToFrequency(pitch) };
  }
}

/** A sung note this close to the target counts as in tune. */
export const IN_TUNE_CENTS = 25;
export const HOLD_GOAL_MS = 2000;
/** A short slip or dropout does not restart the hold. */
const HOLD_GRACE_MS = 250;

/** Measures how long a target note is held in tune. */
export class HoldCounter {
  private startedAt: number | null = null;
  private lastInTuneAt = 0;
  private tolerance: number;

  constructor(tolerance = IN_TUNE_CENTS) {
    this.tolerance = tolerance;
  }

  reset() {
    this.startedAt = null;
  }

  /** `cents` is null while no voice is heard. Returns the held milliseconds. */
  push(time: number, cents: number | null) {
    if (time - this.lastInTuneAt > HOLD_GRACE_MS) this.startedAt = null;
    if (cents !== null && Math.abs(cents) <= this.tolerance) {
      this.startedAt ??= time;
      this.lastInTuneAt = time;
    }
    return this.startedAt === null ? 0 : this.lastInTuneAt - this.startedAt;
  }
}
