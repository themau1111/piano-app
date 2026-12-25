import { ON_TIME_MS, matchTaps, median } from "../rhythm/evaluate.ts";
import { describeBeat } from "../rhythm/patterns.ts";
import type { Cue } from "./lessons";

const MAX_WINDOW_MS = 250;

export type CueTap = { time: number; kind: Cue["kind"] };
/** `offsetMs` is negative when early and null when missing; `played` is what the student chose. */
export type CueResult = { offsetMs: number | null; played: Cue["kind"] | null };
export type CueRound = { cues: CueResult[]; extras: number[]; success: boolean };

/** `taps` are measured from the first beat. */
export function evaluateCues(cues: Cue[], taps: CueTap[], tempo: number, beats: number): CueRound {
  const beatMs = 60_000 / tempo;
  const gaps = cues.slice(1).map((cue, i) => (cue.beat - cues[i].beat) * beatMs);
  const windowMs = Math.min(MAX_WINDOW_MS, ...gaps.map((gap) => gap / 2));
  // Playing along with the count-in is fine.
  const counted = taps.filter(({ time }) => time >= -windowMs && time < beats * beatMs + windowMs);
  const { offsets, extras } = matchTaps(cues.map((cue) => cue.beat * beatMs), counted.map(({ time }) => time), windowMs);
  const results = cues.map((cue, i) => {
    const offsetMs = offsets[i];
    if (offsetMs === null) return { offsetMs, played: null };
    const time = cue.beat * beatMs + offsetMs;
    return { offsetMs, played: counted.reduce((a, b) => (Math.abs(b.time - time) < Math.abs(a.time - time) ? b : a)).kind };
  });
  const offTime = results.filter(({ offsetMs }) => offsetMs !== null && Math.abs(offsetMs) > ON_TIME_MS).length;
  return {
    cues: results,
    extras: extras.map((time) => time / beatMs),
    success: !extras.length && results.every(({ played }, i) => played === cues[i].kind) && offTime <= Math.floor(cues.length / 5),
  };
}

const measured = (round: CueRound) => round.cues.flatMap(({ offsetMs }) => (offsetMs === null ? [] : [offsetMs]));

/** Even taps that are all shifted the same way point to the device, not to the student. */
export function cuesLookUncalibrated(round: CueRound) {
  const offsets = measured(round);
  if (offsets.length < 4) return false;
  const centre = median(offsets);
  return Math.abs(centre) >= 70 && median(offsets.map((offset) => Math.abs(offset - centre))) <= 30;
}

/** One or two sentences: what happened and what to try next. */
export function describeCues(cues: Cue[], round: CueRound, kindName: (kind: Cue["kind"]) => string) {
  const offsets = measured(round);
  if (!offsets.length && !round.extras.length) return "No registré ningún toque. Usa los botones grandes o las teclas que indican.";

  const missed = cues.filter((_, i) => round.cues[i].offsetMs === null);
  if (missed.length > cues.length / 2) return "Faltaron varios rasgueos. Escucha el ejemplo, cuéntalo en voz alta y prueba más lento.";
  if (missed.length) return `Faltó el rasgueo en ${describeBeat(missed[0].beat)}. Cuenta en voz alta hasta llegar a él.`;
  if (round.extras.length) return `Hubo un rasgueo de más, hacia ${describeBeat(Math.max(0, Math.round(round.extras[0] * 2) / 2))}. En los huecos la mano se mueve sin tocar.`;

  const swapped = cues.findIndex((cue, i) => round.cues[i].played !== cue.kind);
  if (swapped >= 0) return `En ${describeBeat(cues[swapped].beat)} iba ${kindName(cues[swapped].kind)}, no ${kindName(round.cues[swapped].played!)}. El tiempo estuvo bien: cuida ese cambio.`;

  const centre = median(offsets);
  if (!round.success) {
    if (centre <= -50) return "Vas adelantado. Espera el clic en vez de anticiparlo.";
    if (centre >= 50) return "Vas atrasado. Empieza el movimiento antes de que suene el clic.";
    const worst = round.cues.reduce((best, { offsetMs }, i) => (Math.abs(offsetMs ?? 0) > Math.abs(round.cues[best].offsetMs ?? 0) ? i : best), 0);
    return `El rasgueo en ${describeBeat(cues[worst].beat)} llegó ${(round.cues[worst].offsetMs ?? 0) < 0 ? "antes" : "después"} de tiempo. Escucha el ejemplo y fíjate en ese lugar.`;
  }
  if (centre <= -40) return "¡Ronda lograda! Tiendes a adelantarte un poco.";
  if (centre >= 40) return "¡Ronda lograda! Tiendes a atrasarte un poco.";
  return "¡Ronda lograda! Todo en su lugar.";
}
