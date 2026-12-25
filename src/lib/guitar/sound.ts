import { midiToFrequency } from "../tuner/voiceTracker.ts";

const SECONDS = 2.6;

/**
 * A plucked string made from a burst of noise that goes round a filtered delay
 * (Karplus and Strong, 1983). It needs no downloads, so it also sounds offline.
 */
export function pluckedString(midi: number, sampleRate: number) {
  const period = sampleRate / midiToFrequency(midi);
  // The average of two samples delays half a sample; an all-pass adds the rest.
  const length = Math.floor(period - 0.6);
  const fraction = period - 0.5 - length;
  const allpass = (1 - fraction) / (1 + fraction);
  const loss = 0.001 ** (period / sampleRate / 4);

  const line = new Float64Array(length);
  let seed = midi * 7919 + 1;
  let smooth = 0;
  for (let i = 0; i < length; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    smooth += 0.45 * (seed / 2 ** 31 - 1 - smooth);
    line[i] = smooth;
  }
  // Plucking near the bridge cancels some harmonics, which sounds less metallic.
  const pick = Math.floor(length * 0.18);
  const burst = line.map((value, i) => value - line[(i + length - pick) % length]);
  const mean = burst.reduce((sum, value) => sum + value, 0) / length;
  for (let i = 0; i < length; i++) line[i] = burst[i] - mean;

  const samples = new Float32Array(Math.round(SECONDS * sampleRate));
  let previous = 0;
  let input = 0;
  let output = 0;
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const at = i % length;
    const value = line[at];
    samples[i] = value;
    peak = Math.max(peak, Math.abs(value));
    const filtered = loss * 0.5 * (value + previous);
    previous = value;
    output = allpass * (filtered - output) + input;
    input = filtered;
    line[at] = output;
  }
  const fade = Math.round(sampleRate * 0.3);
  for (let i = 0; i < samples.length; i++) samples[i] *= Math.min(1, (samples.length - i) / fade) / peak;
  return samples;
}
