/** Sung range covered: about C2 to C6. */
export const MIN_HZ = 65;
export const MAX_HZ = 1100;

const BAND_LOW_HZ = 60;
const BAND_HIGH_HZ = 3500;
/** Subtract more than the average noise, because noise fluctuates around it. */
const OVERSUBTRACTION = 2;
const MIN_CLARITY = 0.6;
/** Energy left after subtraction, relative to the learnt noise. */
const MIN_SIGNAL_TO_NOISE = 0.5;
const SILENCE_RMS = 0.0006;
/** Prefers the higher octave: every multiple of a period also looks periodic. */
const OCTAVE_COST = 0.08;
/** Kept below OCTAVE_COST so a wrong octave cannot lock itself in. */
const JUMP_COST = 0.05;

/** In-place radix-2 FFT. `re` and `im` must share a power-of-two length. */
function createFft(size: number) {
  const cos = new Float64Array(size / 2);
  const sin = new Float64Array(size / 2);
  for (let i = 0; i < size / 2; i++) {
    cos[i] = Math.cos((2 * Math.PI * i) / size);
    sin[i] = Math.sin((2 * Math.PI * i) / size);
  }

  return function transform(re: Float64Array, im: Float64Array) {
    for (let i = 1, j = 0; i < size; i++) {
      let bit = size >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        [re[i], re[j]] = [re[j], re[i]];
        [im[i], im[j]] = [im[j], im[i]];
      }
    }
    for (let length = 2; length <= size; length <<= 1) {
      const half = length >> 1;
      const step = size / length;
      for (let start = 0; start < size; start += length) {
        for (let k = 0; k < half; k++) {
          const c = cos[k * step];
          const s = -sin[k * step];
          const a = start + k;
          const b = a + half;
          const tre = re[b] * c - im[b] * s;
          const tim = re[b] * s + im[b] * c;
          re[b] = re[a] - tre;
          im[b] = im[a] - tim;
          re[a] += tre;
          im[a] += tim;
        }
      }
    }
  };
}

export type PitchFrame = {
  /** Null when no voice stands out from the noise. */
  frequency: number | null;
  /** How periodic the cleaned sound is, 0 to 1. */
  clarity: number;
  rms: number;
  /** Whether the sound rises above the learnt noise, pitched or not. */
  aboveNoise: boolean;
};

/** Smallest FFT-friendly window that holds several periods of a low voice. */
export function windowSizeFor(sampleRate: number) {
  return 2 ** Math.ceil(Math.log2(sampleRate * 0.07));
}

/**
 * Finds the pitch of one voice after removing steady background noise.
 *
 * The autocorrelation is the inverse transform of the power spectrum, so the
 * learnt noise spectrum is subtracted right before that step. The result is
 * divided by the autocorrelation of the window (Boersma, 1993).
 */
export class PitchDetector {
  readonly size: number;
  private readonly sampleRate: number;
  private readonly fftSize: number;
  private readonly fft: ReturnType<typeof createFft>;
  private readonly window: Float64Array;
  private readonly windowCorrelation: Float64Array;
  private readonly power: Float64Array;
  private readonly noise: Float64Array;
  private readonly re: Float64Array;
  private readonly im: Float64Array;
  private readonly lowBin: number;
  private readonly highBin: number;

  constructor(sampleRate: number, size = windowSizeFor(sampleRate)) {
    this.sampleRate = sampleRate;
    this.size = size;
    this.fftSize = size * 2;
    this.fft = createFft(this.fftSize);
    this.re = new Float64Array(this.fftSize);
    this.im = new Float64Array(this.fftSize);
    this.power = new Float64Array(size + 1);
    this.noise = new Float64Array(size + 1);
    this.lowBin = Math.ceil((BAND_LOW_HZ * this.fftSize) / sampleRate);
    this.highBin = Math.min(size, Math.floor((BAND_HIGH_HZ * this.fftSize) / sampleRate));

    this.window = new Float64Array(size);
    for (let i = 0; i < size; i++) this.window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / size);
    this.re.set(this.window);
    this.fft(this.re, this.im);
    for (let i = 0; i < this.fftSize; i++) {
      this.re[i] = this.re[i] ** 2 + this.im[i] ** 2;
      this.im[i] = 0;
    }
    this.fft(this.re, this.im);
    this.windowCorrelation = this.re.slice(0, size);
  }

  /** Replaces the noise profile with the average of these silent frames. */
  learnNoise(frames: ArrayLike<number>[]) {
    this.noise.fill(0);
    for (const frame of frames) {
      this.computePower(frame);
      for (let k = 0; k < this.noise.length; k++) this.noise[k] += this.power[k] / frames.length;
    }
  }

  clearNoise() {
    this.noise.fill(0);
  }

  /** `previousHz` favours continuity between frames. */
  analyze(samples: ArrayLike<number>, previousHz: number | null = null): PitchFrame {
    const rms = this.computePower(samples);
    if (rms < SILENCE_RMS) return { frequency: null, clarity: 0, rms, aboveNoise: false };

    const { re, im, power, noise, fftSize } = this;
    re.fill(0);
    im.fill(0);
    let signalEnergy = 0;
    let noiseEnergy = 0;
    for (let k = this.lowBin; k <= this.highBin; k++) {
      const clean = Math.max(0, power[k] - OVERSUBTRACTION * noise[k]);
      signalEnergy += clean;
      noiseEnergy += noise[k];
      re[k] = clean;
      re[fftSize - k] = clean;
    }
    if (signalEnergy <= noiseEnergy * MIN_SIGNAL_TO_NOISE) {
      this.followNoise();
      return { frequency: null, clarity: 0, rms, aboveNoise: false };
    }
    this.fft(re, im);

    const best = this.bestPeriod(previousHz);
    if (!best || best.clarity < MIN_CLARITY) {
      this.followNoise();
      return { frequency: null, clarity: best?.clarity ?? 0, rms, aboveNoise: true };
    }
    return { frequency: this.sampleRate / best.lag, clarity: Math.min(1, best.clarity), rms, aboveNoise: true };
  }

  private computePower(samples: ArrayLike<number>) {
    const { re, im, size } = this;
    let mean = 0;
    for (let i = 0; i < size; i++) mean += samples[i] / size;
    let energy = 0;
    re.fill(0);
    im.fill(0);
    for (let i = 0; i < size; i++) {
      const value = samples[i] - mean;
      energy += value * value;
      re[i] = value * this.window[i];
    }
    this.fft(re, im);
    for (let k = 0; k <= size; k++) this.power[k] = re[k] ** 2 + im[k] ** 2;
    return Math.sqrt(energy / size);
  }

  /** Expects the cleaned autocorrelation in `re`. */
  private bestPeriod(previousHz: number | null) {
    const { re, windowCorrelation } = this;
    const minLag = Math.floor(this.sampleRate / MAX_HZ);
    const maxLag = Math.min(this.size / 2, Math.ceil(this.sampleRate / MIN_HZ));
    const at = (lag: number) => (re[lag] / re[0]) * (windowCorrelation[0] / windowCorrelation[lag]);

    let best: { lag: number; clarity: number } | null = null;
    let bestScore = -Infinity;
    let left = at(minLag - 1);
    let centre = at(minLag);
    for (let lag = minLag; lag <= maxLag; lag++) {
      const right = at(lag + 1);
      if (centre > left && centre >= right && centre > 0.3) {
        const offset = (0.5 * (left - right)) / (left - 2 * centre + right);
        const exactLag = lag + offset;
        const clarity = centre - 0.25 * (left - right) * offset;
        let score = clarity - OCTAVE_COST * Math.log2(exactLag / minLag);
        if (previousHz) {
          score -= JUMP_COST * Math.min(1, Math.abs(Math.log2(this.sampleRate / exactLag / previousHz)));
        }
        if (score > bestScore) {
          bestScore = score;
          best = { lag: exactLag, clarity };
        }
      }
      left = centre;
      centre = right;
    }
    return best;
  }

  /** Slowly adapts to a room that changes; a single loud frame barely counts. */
  private followNoise() {
    for (let k = 0; k < this.noise.length; k++) {
      this.noise[k] += 0.02 * (Math.min(this.power[k], this.noise[k] * 2) - this.noise[k]);
    }
  }
}
