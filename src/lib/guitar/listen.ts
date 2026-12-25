import { HoldCounter, type VoiceReading } from "../tuner/voiceTracker.ts";
import { STRINGS, openString } from "./fretboard.ts";

/** Stricter than for voices: a chord sounds sour with less. */
export const STRING_TUNED_CENTS = 10;
export const STRING_HOLD_MS = 700;
/** Farther than this, the string is probably another one. */
const OTHER_STRING_CENTS = 250;

export const createStringHold = () => new HoldCounter(STRING_TUNED_CENTS);

/** Unlike a voice, a string has only one right octave. */
export const centsFromString = (pitch: number, string: number) => (pitch - openString(string)) * 100;

export function describeTuning(string: number, cents: number) {
  if (Math.abs(cents) <= STRING_TUNED_CENTS) return "Afinada. Déjala sonar un momento.";
  if (Math.abs(cents) > OTHER_STRING_CENTS) {
    const pitch = openString(string) + cents / 100;
    const other = STRINGS.find((item) => item !== string && Math.abs(openString(item) - pitch) < 0.6);
    if (other) return `Suena como la cuerda ${other}. Comprueba que estás tocando la ${string}.`;
    return cents > 0
      ? `Está mucho más aguda que su nota. Comprueba que tocas la cuerda ${string} y afloja despacio.`
      : `Está mucho más grave que su nota. Comprueba que tocas la cuerda ${string} y aprieta despacio, sin forzarla.`;
  }
  const amount = Math.abs(cents) <= 25 ? "un poquito" : "un poco";
  return cents > 0 ? `Está alta: afloja ${amount}.` : `Está baja: aprieta ${amount}.`;
}

const NOTE_MS = 80;
const SILENCE_MS = 200;
/** An out-of-tune string should not count as the neighbouring fret. */
const NOTE_CENTS = 40;

/** Turns the readings of the microphone into notes, each one reported once. */
export class NoteListener {
  private candidate: { midi: number; since: number } | null = null;
  private reported: number | null = null;
  private lastSound = 0;

  push(time: number, reading: VoiceReading | null) {
    if (!reading) {
      if (time - this.lastSound > SILENCE_MS) this.reported = null;
      this.candidate = null;
      return null;
    }
    this.lastSound = time;
    const midi = Math.round(reading.pitch);
    if (Math.abs(reading.pitch - midi) * 100 > NOTE_CENTS) {
      this.candidate = null;
      return null;
    }
    if (this.candidate?.midi !== midi) this.candidate = { midi, since: time };
    if (midi === this.reported || time - this.candidate.since < NOTE_MS) return null;
    this.reported = midi;
    return midi;
  }
}
