"use client";

import { useCallback, useEffect, useRef } from "react";
import { pluckedString } from "@/lib/guitar/sound";

/** Time between strings when the hand goes across them. */
const STRUM_GAP_SECONDS = 0.014;
const RELEASE_SECONDS = 0.08;
export const RING_MS = 2600;

const buffers = new Map<string, AudioBuffer>();

function stringBuffer(midi: number, sampleRate: number) {
  const key = `${midi}@${sampleRate}`;
  let buffer = buffers.get(key);
  if (!buffer) {
    const samples = pluckedString(midi, sampleRate);
    buffer = new AudioBuffer({ length: samples.length, sampleRate });
    buffer.copyToChannel(samples, 0);
    buffers.set(key, buffer);
  }
  return buffer;
}

/** Plays the notes almost together, in the given order. `until` cuts them, as the next stroke would. */
export function scheduleStrings(context: AudioContext, output: AudioNode, midis: number[], at: number, { until, volume = 0.5 }: { until?: number; volume?: number } = {}) {
  const gain = new GainNode(context, { gain: volume / Math.sqrt(midis.length) });
  gain.connect(output);
  midis.forEach((midi, i) => {
    const source = new AudioBufferSourceNode(context, { buffer: stringBuffer(midi, context.sampleRate) });
    source.connect(gain);
    source.start(at + i * STRUM_GAP_SECONDS);
    if (until !== undefined) source.stop(until + RELEASE_SECONDS);
  });
  if (until !== undefined) gain.gain.setTargetAtTime(0, until, RELEASE_SECONDS / 4);
  return gain;
}

export function useGuitarSound() {
  const audio = useRef<AudioContext | null>(null);
  const ringing = useRef<GainNode[]>([]);

  useEffect(() => () => {
    void audio.current?.close();
    audio.current = null;
  }, []);

  const open = useCallback(() => {
    const context = (audio.current ??= new AudioContext({ latencyHint: "interactive" }));
    void context.resume();
    ringing.current.forEach((gain) => gain.gain.setTargetAtTime(0, context.currentTime, RELEASE_SECONDS / 4));
    ringing.current = [];
    return context;
  }, []);

  /** One note, or several strummed in that order. Cuts what was sounding. */
  const pluck = useCallback((midis: number[]) => {
    const context = open();
    ringing.current = [scheduleStrings(context, context.destination, midis, context.currentTime)];
  }, [open]);

  /** Plays notes one after another and returns how long they last, in ms. */
  const playSequence = useCallback((notes: { midi: number; beats: number }[], secondsPerBeat: number) => {
    const context = open();
    let at = context.currentTime + 0.08;
    const start = at;
    for (const { midi, beats } of notes) {
      const until = at + beats * secondsPerBeat;
      ringing.current.push(scheduleStrings(context, context.destination, [midi], at, { until }));
      at = until;
    }
    return (at - start) * 1000 + 200;
  }, [open]);

  return { pluck, playSequence };
}
