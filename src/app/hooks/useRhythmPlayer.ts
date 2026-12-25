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

type PlayOptions = {
  tempo: number;
  beats: number;
  /** Notes to sound over the clicks, in beats. */
  notes?: number[];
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

  const play = useCallback(async ({ tempo, beats, notes = [], onEnd }: PlayOptions) => {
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
        sound(origin + i * secondsPerBeat, i % 4 === 0 ? 1600 : 1100, 0.05, notes.length ? 0.25 : 0.5);
      }
      notes.forEach((note) => sound(origin + note * secondsPerBeat, 440, 0.22, 0.6));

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

  /** `time` is the event's own timestamp, which is not affected by a busy page. */
  const tap = useCallback((time: number) => {
    session.current?.taps.push(time);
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
