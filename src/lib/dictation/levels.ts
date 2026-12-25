import type { RhythmSymbol } from "../rhythm/patterns";

export type DictationLevel = {
  id: string;
  title: string;
  objective: string;
  explanation: string;
} & (
  | { kind: "rhythm"; bars: number; symbols: RhythmSymbol[]; focus: RhythmSymbol }
  | {
      kind: "melody";
      /** Notes in the melody, counting the first one, which is given. */
      length: number;
      /** Steps of the scale between one note and the next. */
      maxMove: number;
      starts: number[];
    }
);

export type RhythmDictation = Extract<DictationLevel, { kind: "rhythm" }>;
export type MelodyDictation = Extract<DictationLevel, { kind: "melody" }>;

/** Do to Sol, the notes used in the melodies. */
export const MELODY_NOTES = [60, 62, 64, 65, 67];

export const dictationLevels: DictationLevel[] = [
  {
    id: "silencios",
    kind: "rhythm",
    title: "Negras y silencios",
    objective: "Escribir un compás de negras y silencios que acabas de escuchar.",
    explanation: "Cuenta los cuatro pulsos mientras escuchas. Si en un pulso empieza una nota, escribe una negra; si sólo suena el clic, escribe un silencio.",
    bars: 1,
    symbols: ["quarter", "quarter", "quarter-rest"],
    focus: "quarter-rest",
  },
  {
    id: "blancas",
    kind: "rhythm",
    title: "Notas largas",
    objective: "Distinguir de oído una negra de una blanca.",
    explanation: "Aquí importa cuánto dura cada nota. La negra termina antes del siguiente clic; la blanca sigue sonando durante el segundo pulso.",
    bars: 1,
    symbols: ["quarter", "half"],
    focus: "half",
  },
  {
    id: "corcheas",
    kind: "rhythm",
    title: "Dos notas por pulso",
    objective: "Reconocer dónde hay dos corcheas en un compás.",
    explanation: "Cuando en un pulso oyes dos notas iguales, una con el clic y otra a la mitad, son dos corcheas. Ayuda repetir el ritmo con la voz antes de escribirlo.",
    bars: 1,
    symbols: ["quarter", "eighths", "eighths", "half"],
    focus: "eighths",
  },
  {
    id: "dos-compases",
    kind: "rhythm",
    title: "Dos compases",
    objective: "Escribir un ritmo de dos compases con figuras y silencios.",
    explanation: "No intentes recordarlo todo de una vez. Escucha primero sólo el primer compás y escríbelo; después repite el audio y atiende al segundo.",
    bars: 2,
    symbols: ["quarter", "quarter-rest", "half", "eighths"],
    focus: "quarter-rest",
  },
  {
    id: "grados",
    kind: "melody",
    title: "Melodía por grados",
    objective: "Escribir cinco notas que se mueven entre vecinas.",
    explanation: "Te damos la primera nota. Para cada una de las demás, pregúntate si sube, baja o se repite. Como sólo hay pasos entre notas vecinas, con eso basta para escribirla.",
    length: 5,
    maxMove: 1,
    starts: [60, 64],
  },
  {
    id: "saltos",
    kind: "melody",
    title: "Melodía con saltos",
    objective: "Escribir cinco notas con saltos entre Do y Sol.",
    explanation: "Ahora la melodía también salta. Canta por dentro las notas que quedan en medio para contar qué tan grande es el salto.",
    length: 5,
    maxMove: 4,
    starts: [60, 67],
  },
];

export function randomMelody(level: MelodyDictation, random: () => number = Math.random): number[] {
  const pick = <T,>(items: T[]) => items[Math.min(items.length - 1, Math.floor(random() * items.length))];
  const top = MELODY_NOTES.length - 1;
  const positions = [MELODY_NOTES.indexOf(pick(level.starts))];
  while (positions.length < level.length) {
    const from = positions[positions.length - 1];
    // Only one repeated note in a row, so that the melody keeps moving.
    const repeated = positions.length > 1 && positions[positions.length - 2] === from;
    const options = MELODY_NOTES.map((_, to) => to).filter((to) => Math.abs(to - from) <= level.maxMove && !(repeated && to === from));
    positions.push(pick(options));
  }
  // A melody with leaps needs at least one.
  if (level.maxMove > 1 && !positions.some((to, i) => i > 0 && Math.abs(to - positions[i - 1]) > 1)) {
    const before = positions[positions.length - 2];
    positions[positions.length - 1] = before >= 2 ? before - 2 : Math.min(top, before + 2);
  }
  return positions.map((position) => MELODY_NOTES[position]);
}
