export const BEATS_PER_BAR = 4;
export const BARS = 2;
export const PATTERN_BEATS = BEATS_PER_BAR * BARS;

export type RhythmSymbol = "quarter" | "quarter-rest" | "half" | "eighths" | "offbeat";

/** `onsets` are the beats, from the start of the symbol, where a note begins. */
export const symbolInfo: Record<RhythmSymbol, { beats: number; onsets: number[]; label: string }> = {
  quarter: { beats: 1, onsets: [0], label: "negra" },
  "quarter-rest": { beats: 1, onsets: [], label: "silencio de negra" },
  half: { beats: 2, onsets: [0], label: "blanca" },
  eighths: { beats: 1, onsets: [0, 0.5], label: "dos corcheas" },
  offbeat: { beats: 1, onsets: [0.5], label: "silencio de corchea y corchea" },
};

export type PlacedSymbol = { symbol: RhythmSymbol; beat: number };

export type RhythmLevel = {
  id: string;
  title: string;
  objective: string;
  explanation: string;
  /** Symbols to choose from; repeat one to make it more likely. */
  symbols: RhythmSymbol[];
  /** What the level is about: every pattern includes it at least once. */
  focus: RhythmSymbol;
};

export const rhythmLevels: RhythmLevel[] = [
  {
    id: "pulso",
    title: "Sigue el pulso",
    objective: "Tocar una vez en cada pulso.",
    explanation: "El pulso es la marca regular que sientes al caminar o al mover el pie. Aquí cada negra dura un pulso: toca justo cuando suena el clic.",
    symbols: ["quarter"],
    focus: "quarter",
  },
  {
    id: "silencios",
    title: "Respeta el silencio",
    objective: "Contar un silencio sin tocarlo.",
    explanation: "Un silencio de negra también dura un pulso, pero no se toca. Sigue contando por dentro para entrar a tiempo en la nota que viene.",
    symbols: ["quarter", "quarter", "quarter-rest"],
    focus: "quarter-rest",
  },
  {
    id: "blancas",
    title: "Notas de dos pulsos",
    objective: "Tocar blancas y negras en su lugar.",
    explanation: "Una blanca dura dos pulsos. Se toca una sola vez, al principio, y se deja pasar el segundo pulso antes de la nota siguiente.",
    symbols: ["quarter", "quarter", "half"],
    focus: "half",
  },
  {
    id: "corcheas",
    title: "Dos notas por pulso",
    objective: "Dividir el pulso en dos partes iguales.",
    explanation: "Dos corcheas caben en un pulso: una cae en el clic y la otra justo a la mitad. Ayuda contar «un-y, dos-y, tres-y, cua-tro».",
    symbols: ["quarter", "eighths"],
    focus: "eighths",
  },
  {
    id: "mezcla",
    title: "Todo junto",
    objective: "Leer y tocar un patrón con figuras y silencios combinados.",
    explanation: "Aparece una novedad: un silencio de corchea seguido de una corchea. En ese pulso no tocas en el clic, sino a la mitad. Lee los dos compases antes de empezar.",
    symbols: ["quarter", "quarter-rest", "half", "eighths", "offbeat"],
    focus: "offbeat",
  },
];

type PatternRules = Pick<RhythmLevel, "symbols" | "focus">;

export function randomPattern(level: PatternRules, random: () => number = Math.random, beats = PATTERN_BEATS): PlacedSymbol[] {
  // A few tries are enough; the last resort places the focus on the third beat.
  for (let attempt = 0; attempt < 30; attempt++) {
    const pattern = fill(level, random, beats);
    if (pattern.some((item) => item.symbol === level.focus)) return pattern;
  }
  return fill(level, random, beats, level.focus);
}

function fill(level: PatternRules, random: () => number, beats: number, forced?: RhythmSymbol) {
  const pattern: PlacedSymbol[] = [];
  let beat = 0;
  while (beat < beats) {
    const options = level.symbols.filter((symbol) => {
      // The first beat is always sounded, and halves start on beats 1 and 3.
      if (beat === 0 && symbolInfo[symbol].onsets[0] !== 0) return false;
      return symbol !== "half" || beat % 2 === 0;
    });
    const symbol = forced && beat === 2 ? forced : options[Math.floor(random() * options.length)];
    pattern.push({ symbol, beat });
    beat += symbolInfo[symbol].beats;
  }
  return pattern;
}

export function patternOnsets(pattern: PlacedSymbol[]) {
  return pattern.flatMap(({ symbol, beat }) => symbolInfo[symbol].onsets.map((onset) => beat + onset));
}

/** The pattern in words, bar by bar. */
export function describePattern(pattern: PlacedSymbol[], bars = BARS) {
  return Array.from({ length: bars }, (_, bar) => {
    const symbols = pattern.filter((item) => Math.floor(item.beat / BEATS_PER_BAR) === bar);
    return `Compás ${bar + 1}: ${symbols.map((item) => symbolInfo[item.symbol].label).join(", ")}`;
  }).join(". ");
}

/** Where a beat falls, as the student would count it. */
export function describeBeat(beat: number) {
  const inBar = beat % BEATS_PER_BAR;
  const place = `pulso ${Math.floor(inBar) + 1} del compás ${Math.floor(beat / BEATS_PER_BAR) + 1}`;
  return inBar % 1 ? `la segunda mitad del ${place}` : `el ${place}`;
}
