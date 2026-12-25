"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const COUNT_IN_BEATS = 4;
const LEAD_SECONDS = 0.15;
/** Time after the last beat for a late tap to arrive. */
const TAIL_SECONDS = 0.35;

type Session = {
  context: AudioContext;
  output: GainNode;
  /** Audio time of the first beat after the count-in. */
  origin: number;
  /** Page clock minus audio clock, in ms. */
  clockGap: number;
  taps: number[];
  frame: number;
};

/** A held note; its length matters, so it does not fade like the clicks. */
export type HeldTone = { beat: number; beats: number; midi: number };

type PlayOptions = {
  tempo: number;
  beats: number;
  /** Notes to sound over the clicks, in beats. */
  notes?: number[];
  tones?: HeldTone[];
  /** Adds other sounds; `timeOf` turns a beat into audio time. */
  schedule?: (context: AudioContext, output: AudioNode, timeOf: (beat: number) => number) => void;
  /** Receives the taps in ms from the first beat, unless it was stopped. */
  onEnd?: (tapsMs: number[]) => void;
};

/** Plays a pulse with a four-beat count-in and times the student's taps against it. */
export function useRhythmPlayer() {
  /** Negative during the count-in; null while stopped. */
  const [beat, setBeat] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const session = useRef<Session | null>(null);
  const request = useRef(0);

  const stop = useCallback(() => {
    request.current += 1;
    const current = session.current;
    session.current = null;
    if (current) {
      cancelAnimationFrame(current.frame);
      current.output.disconnect();
    }
    setBeat(null);
  }, []);

  const play = useCallback(async ({ tempo, beats, notes = [], tones = [], schedule, onEnd }: PlayOptions) => {
    stop();
    const currentRequest = request.current;
    setError(null);
    try {
      const context = (audio.current ??= new AudioContext({ latencyHint: "interactive" }));
      await context.resume();
      if (request.current !== currentRequest) return;

      const secondsPerBeat = 60 / tempo;
      const output = new GainNode(context);
      output.connect(context.destination);
      const sound = (at: number, frequency: number, seconds: number, volume: number) => {
        const gain = new GainNode(context, { gain: 0 });
        gain.gain.setValueAtTime(volume, at);
        gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
        const oscillator = new OscillatorNode(context, { type: "triangle", frequency });
        oscillator.connect(gain).connect(output);
        oscillator.start(at);
        oscillator.stop(at + seconds);
      };
      const start = context.currentTime + LEAD_SECONDS;
      const origin = start + COUNT_IN_BEATS * secondsPerBeat;
      for (let i = -COUNT_IN_BEATS; i < beats; i++) {
        sound(origin + i * secondsPerBeat, i % 4 === 0 ? 1600 : 1100, 0.05, notes.length || tones.length || schedule ? 0.2 : 0.5);
      }
      notes.forEach((note) => sound(origin + note * secondsPerBeat, 440, 0.22, 0.6));
      // A few harmonics keep the notes audible on phone speakers.
      const wave = tones.length ? context.createPeriodicWave(new Float32Array(5), new Float32Array([0, 1, 0.45, 0.25, 0.12])) : undefined;
      tones.forEach((tone) => {
        const begin = origin + tone.beat * secondsPerBeat;
        const finish = begin + tone.beats * secondsPerBeat;
        const gain = new GainNode(context, { gain: 0 });
        gain.gain.setValueAtTime(0, begin);
        gain.gain.linearRampToValueAtTime(0.35, begin + 0.02);
        gain.gain.setValueAtTime(0.25, finish - 0.06);
        gain.gain.linearRampToValueAtTime(0, finish);
        const oscillator = new OscillatorNode(context, { type: "custom", periodicWave: wave, frequency: 440 * 2 ** ((tone.midi - 69) / 12) });
        oscillator.connect(gain).connect(output);
        oscillator.start(begin);
        oscillator.stop(finish);
      });

      schedule?.(context, output, (at) => origin + at * secondsPerBeat);

      const current: Session = { context, output, origin, clockGap: Infinity, taps: [], frame: 0 };
      session.current = current;
      const end = origin + beats * secondsPerBeat + TAIL_SECONDS;
      const tick = () => {
        // The audio clock moves in steps, so the smallest gap is the exact one.
        current.clockGap = Math.min(current.clockGap, performance.now() - context.currentTime * 1000);
        const now = context.currentTime;
        if (now >= end) {
          const latency = (context.outputLatency || context.baseLatency || 0) * 1000;
          const first = origin * 1000 + current.clockGap + latency;
          const taps = current.taps.map((time) => time - first);
          stop();
          onEnd?.(taps);
          return;
        }
        setBeat(Math.max(-COUNT_IN_BEATS, Math.min(beats - 1, Math.floor((now - origin) / secondsPerBeat))));
        current.frame = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      if (request.current !== currentRequest) return;
      stop();
      setError("No se pudo iniciar el sonido. Vuelve a intentarlo.");
    }
  }, [stop]);

  /** `time` is the event's own timestamp, which is not affected by a busy page. Returns whether it was counted. */
  const tap = useCallback((time: number) => {
    if (!session.current) return false;
    session.current.taps.push(time);
    return true;
  }, []);

  useEffect(() => {
    // Hidden pages stop drawing, so the round could not end on time.
    const onVisibility = () => {
      if (document.hidden && session.current) stop();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      stop();
      void audio.current?.close();
      audio.current = null;
    };
  }, [stop]);

  return { beat, error, play, stop, tap };
}
