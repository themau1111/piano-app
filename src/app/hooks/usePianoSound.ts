"use client";

import { useCallback, useEffect, useRef } from "react";
import * as Tone from "tone";
import type { PianoStep } from "@/lib/piano/lessons";

const SECONDS_PER_BEAT = 0.7;
const noteName = (midi: number) => Tone.Frequency(midi, "midi").toNote();

export function usePianoSound() {
  const sampler = useRef<Tone.Sampler | null>(null);

  useEffect(() => {
    const instance = new Tone.Sampler({
      urls: { C3: "C3.mp3", "F#3": "Fs3.mp3", C4: "C4.mp3", "F#4": "Fs4.mp3", C5: "C5.mp3" },
      release: 0.65,
      baseUrl: "https://tonejs.github.io/audio/salamander/",
    }).toDestination();
    sampler.current = instance;
    return () => { sampler.current = null; instance.dispose(); };
  }, []);

  const press = useCallback((midi: number) => {
    void Tone.start();
    // Without the samples the lesson still works, in silence.
    if (sampler.current?.loaded) sampler.current.triggerAttack(noteName(midi));
  }, []);

  const release = useCallback((midi: number) => {
    if (sampler.current?.loaded) sampler.current.triggerRelease(noteName(midi));
  }, []);

  /** Plays the round and returns how long it lasts in ms, or null if there is no sound yet. */
  const play = useCallback((steps: PianoStep[]) => {
    void Tone.start();
    const instance = sampler.current;
    if (!instance?.loaded) return null;
    instance.releaseAll();
    let time = Tone.now() + 0.1;
    const start = time;
    for (const step of steps) {
      const beats = step.beats ?? 1;
      const length = beats * SECONDS_PER_BEAT;
      if (step.right) instance.triggerAttackRelease(step.right.map(noteName), length * 0.95, time);
      if (step.left) instance.triggerAttackRelease(step.left.map(noteName), (step.leftBeats ?? beats) * SECONDS_PER_BEAT * 0.95, time);
      time += length;
    }
    return (time - start) * 1000 + 300;
  }, []);

  return { press, release, play };
}
