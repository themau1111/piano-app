import { RATE, random, withLevel } from "./voice-synth.mjs";

/** A plucked string: slightly inharmonic partials, the high ones fading sooner, plus the pick noise. */
export function pluck(seconds, hz, { seed = 1, position = 0.18, decay = 2.2 } = {}) {
  const rand = random(seed);
  const out = new Float64Array(Math.round(seconds * RATE));
  for (let h = 1; h * hz < 5000; h++) {
    const partial = h * hz * Math.sqrt(1 + 0.00005 * h * h);
    const gain = Math.sin(Math.PI * h * position) / h;
    const phase = rand() * 2 * Math.PI;
    for (let i = 0; i < out.length; i++) {
      const t = i / RATE;
      out[i] += gain * Math.exp((-t * (1 + 0.25 * h)) / decay) * Math.sin(2 * Math.PI * partial * t + phase);
    }
  }
  for (let i = 0; i < RATE * 0.02; i++) out[i] += (rand() - 0.5) * 0.5 * (1 - i / (RATE * 0.02));
  return withLevel(out, 0.08);
}
