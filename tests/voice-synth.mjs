/** Deterministic voice and noise signals used to test the tuner. */
export const RATE = 48000;

export function random(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

const VOWELS = {
  a: [[800, 90], [1200, 110], [2800, 160]],
  i: [[300, 60], [2300, 120], [3000, 160]],
  u: [[330, 60], [800, 90], [2500, 160]],
};

/** Harmonics shaped by vowel formants, with optional vibrato, drift and breath. */
export function voice(seconds, hzAt, { vowel = "a", vibratoCents = 0, breath = 0.02, seed = 1 } = {}) {
  const rand = random(seed);
  const out = new Float64Array(Math.round(seconds * RATE));
  let phase = 0;
  let drift = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    drift = drift * 0.9995 + (rand() - 0.5) * 0.06;
    const cents = vibratoCents * Math.sin(2 * Math.PI * 5.5 * t) + drift;
    const hz = hzAt(t) * 2 ** (cents / 1200);
    phase += (2 * Math.PI * hz) / RATE;
    let sample = 0;
    for (let h = 1; h * hz < 4500; h++) {
      let gain = 0;
      for (const [centre, width] of VOWELS[vowel]) gain += 1 / (1 + ((h * hz - centre) / width) ** 2);
      sample += (Math.sin(h * phase) * (gain + 0.05)) / h;
    }
    out[i] = sample + (rand() - 0.5) * breath;
  }
  return withLevel(out, 0.1);
}

export function noise(kind, seconds, seed = 7) {
  const rand = random(seed);
  const out = new Float64Array(Math.round(seconds * RATE));
  let low = 0;
  for (let i = 0; i < out.length; i++) {
    const white = rand() - 0.5;
    low = low * 0.98 + white * 0.2;
    const t = i / RATE;
    if (kind === "white") out[i] = white;
    if (kind === "fan") {
      out[i] = low + white * 0.1;
      for (const h of [1, 2, 3, 4]) out[i] += (0.25 / h) * Math.sin(2 * Math.PI * 120 * h * t + h);
    }
    if (kind === "knocks") out[i] = white * Math.exp(-((t % 0.6) * 60));
  }
  return withLevel(out, 0.1);
}

/** One person talking: gliding pitch broken into syllables. */
export function speech(seconds, seed = 3) {
  const out = voice(seconds, (t) => 150 * 2 ** (0.35 * Math.sin(2 * Math.PI * 2.1 * t) + 0.12 * Math.sin(2 * Math.PI * 3.7 * t)), { seed, breath: 0.2 });
  for (let i = 0; i < out.length; i++) out[i] *= Math.max(0, Math.sin(2 * Math.PI * 2.3 * (i / RATE)));
  return withLevel(out, 0.1);
}

export function withLevel(signal, rms) {
  let energy = 0;
  for (const value of signal) energy += value * value;
  const scale = rms / Math.sqrt(energy / signal.length);
  return signal.map((value) => value * scale);
}

/** Adds `other` so that `signal` is `snrDb` louder than it. */
export function mix(signal, other, snrDb) {
  const scale = 10 ** (-snrDb / 20);
  return signal.map((value, i) => value + other[i] * scale);
}
