import type { ChordId, Position } from "./fretboard";

/** `beats` are only written on the tablature: the tempo is not checked. */
export type TabNote = Position & { beats?: number };

export type StrokeKind = "down" | "up";
/** Something to play at a given beat: a stroke, or a chord in the song. */
export type Cue = { beat: number; kind: StrokeKind | ChordId };

export type MelodyNote = { beat: number; beats: number; midi: number };

export type GuitarRound = { title: string } & (
  | { kind: "strings"; notes: Position[] }
  | { kind: "tuning" }
  | { kind: "tab"; notes: TabNote[] }
  | { kind: "chords"; chords: ChordId[]; /** Played from memory when false. */ diagram: boolean }
  | { kind: "strum"; beats: number; cues: Cue[] }
  | { kind: "song"; beats: number; cues: Cue[]; bars: ChordId[]; melody: MelodyNote[] }
);

export type GuitarLesson = {
  id: string;
  title: string;
  summary: string;
  objective: string;
  explanation: string[];
  tip: string;
  /** Each one has to be achieved once to complete the lesson. */
  rounds: GuitarRound[];
};

const open = (...strings: number[]): Position[] => strings.map((string) => ({ string, fret: 0 }));

/** Reads "2:1 1:0*2" as string 2 fret 1, then string 1 open for two beats. */
function tab(text: string): TabNote[] {
  return text.split(" ").map((item) => {
    const [place, beats] = item.split("*");
    const [string, fret] = place.split(":").map(Number);
    return beats ? { string, fret, beats: Number(beats) } : { string, fret };
  });
}

const strokes = (pattern: [number, StrokeKind][], bars = 2): Cue[] =>
  Array.from({ length: bars }, (_, bar) => pattern.map(([beat, kind]) => ({ beat: bar * 4 + beat, kind }))).flat();

const firstHalf = tab("1:0*1 2:1*1 2:3*1 1:0*1 1:3*1 1:1*1 2:3*2");
const secondHalf = tab("1:0*1 2:3*1 2:0*1 2:3*1 2:1*4");

const songBars: ChordId[] = ["Em", "Em", "Am", "Am", "Em", "Am", "Em", "Em"];
const songMelody: [number, number][] = [
  [59, 1], [64, 1], [67, 2],
  [66, 1], [64, 1], [59, 2],
  [60, 1], [64, 1], [69, 2],
  [67, 1], [64, 1], [60, 2],
  [59, 1], [64, 1], [67, 2],
  [69, 1], [67, 1], [64, 2],
  [67, 1], [66, 1], [64, 1], [62, 1],
  [64, 4],
];

function song(title: string, barCount: number, strums: number[]): GuitarRound {
  const bars = songBars.slice(0, barCount);
  const beats = barCount * 4;
  let beat = 0;
  const melody = songMelody.map(([midi, length]) => {
    beat += length;
    return { beat: beat - length, beats: length, midi };
  }).filter((note) => note.beat < beats);
  return { kind: "song", title, beats, bars, melody, cues: bars.flatMap((kind, bar) => strums.map((at) => ({ beat: bar * 4 + at, kind }))) };
}

export const guitarLessons: GuitarLesson[] = [
  {
    id: "afinacion",
    title: "Partes y afinación",
    summary: "Conoce la guitarra, numera sus cuerdas y afínalas.",
    objective: "Nombrar las seis cuerdas al aire y afinarlas.",
    explanation: [
      "Las cuerdas se cuentan desde la más delgada, que es la 1, hasta la más gruesa, que es la 6. Al aire, es decir, sin pisar ningún traste, suenan así de la 6 a la 1: Mi, La, Re, Sol, Si, Mi.",
      "Para afinar, toca una cuerda y gira su clavija poco a poco. Al apretar sube el sonido y al aflojar baja.",
    ],
    tip: "Si la cuerda quedó arriba de su nota, bájala un poco de más y vuelve a subir hasta llegar. Así se mantiene mejor.",
    rounds: [
      { kind: "strings", title: "De gruesa a delgada", notes: open(6, 5, 4, 3, 2, 1) },
      { kind: "strings", title: "Salteadas", notes: open(3, 6, 1, 4, 2, 5) },
      { kind: "tuning", title: "Afina tu guitarra" },
    ],
  },
  {
    id: "tablatura",
    title: "Leer tablatura",
    summary: "Seis líneas y un número: qué cuerda y qué traste.",
    objective: "Leer una tablatura y encontrar cada nota en el diapasón.",
    explanation: [
      "La tablatura dibuja las seis cuerdas. La línea de arriba es la cuerda 1, la más delgada, y la de abajo es la 6. Parece al revés, pero es lo que ves si inclinas la guitarra hacia ti.",
      "El número dice qué traste pisar: 0 es la cuerda al aire, 1 el primer traste, y así. Pisa justo detrás de la barrita metálica, sin ponerte encima.",
    ],
    tip: "Usa un dedo por traste: el índice para el 1, el medio para el 2 y el anular para el 3.",
    rounds: [
      { kind: "tab", title: "Una cuerda", notes: tab("1:0 1:1 1:3 1:1 1:0") },
      { kind: "tab", title: "Dos cuerdas", notes: tab("2:0 2:1 2:3 1:0 1:1 1:3") },
      { kind: "tab", title: "Tres cuerdas", notes: tab("3:0 3:2 2:0 2:1 3:2 3:0") },
    ],
  },
  {
    id: "melodia",
    title: "Primera melodía",
    summary: "Toca cuatro compases en las dos cuerdas delgadas.",
    objective: "Tocar de principio a fin una melodía escrita en tablatura.",
    explanation: [
      "La melodía usa sólo las cuerdas 1 y 2. Los números debajo de la tablatura cuentan los pulsos: si después de una nota hay un hueco, déjala sonar.",
      "Escúchala primero. Después apréndela por partes y al final únelas.",
    ],
    tip: "No levantes un dedo antes de que haga falta. Entre más cerca se queden de la cuerda, más fácil es la nota siguiente.",
    rounds: [
      { kind: "tab", title: "Compases 1 y 2", notes: firstHalf },
      { kind: "tab", title: "Compases 3 y 4", notes: secondHalf },
      { kind: "tab", title: "Melodía completa", notes: [...firstHalf, ...secondHalf] },
    ],
  },
  {
    id: "acordes",
    title: "Mi menor y La menor",
    summary: "Lee dos diagramas y coloca los dedos.",
    objective: "Formar dos acordes en el diapasón y recordarlos sin ayuda.",
    explanation: [
      "Un diagrama de acorde muestra la guitarra de frente, con la cuerda 6 a la izquierda. Los puntos dicen dónde pisar y su número, con qué dedo: 1 índice, 2 medio, 3 anular, 4 meñique.",
      "Arriba, un círculo indica que la cuerda se toca al aire y una equis, que no se toca. Mi menor usa las seis cuerdas; La menor deja fuera la 6.",
    ],
    tip: "En tu guitarra, toca las cuerdas una por una. Si alguna suena apagada, acerca el dedo a la barrita o cúrvalo más.",
    rounds: [
      { kind: "chords", title: "Mi menor", chords: ["Em"], diagram: true },
      { kind: "chords", title: "La menor", chords: ["Am"], diagram: true },
      { kind: "chords", title: "De memoria", chords: ["Am", "Em"], diagram: false },
    ],
  },
  {
    id: "rasgueo",
    title: "Rasgueo",
    summary: "Mueve la mano con el pulso: abajo y arriba.",
    objective: "Rasguear a tiempo combinando golpes hacia abajo y hacia arriba.",
    explanation: [
      "Rasguear es pasar la mano por varias cuerdas de un solo movimiento. Hacia abajo va de la cuerda gruesa a la delgada, casi siempre en el pulso; hacia arriba regresa, a la mitad entre dos pulsos.",
      "La mano nunca se detiene: baja y sube como un péndulo. Cuando el patrón deja un hueco, haces el movimiento sin tocar las cuerdas.",
    ],
    tip: "Con tu guitarra, pon Mi menor y rasguea junto con el ejemplo antes de marcarlo aquí.",
    rounds: [
      { kind: "strum", title: "Hacia abajo", beats: 8, cues: strokes([[0, "down"], [1, "down"], [2, "down"], [3, "down"]]) },
      { kind: "strum", title: "Abajo y arriba", beats: 8, cues: strokes([[0, "down"], [1, "down"], [1.5, "up"], [2, "down"], [3, "down"], [3.5, "up"]]) },
      { kind: "strum", title: "Con un hueco", beats: 8, cues: strokes([[0, "down"], [1, "down"], [1.5, "up"], [2.5, "up"], [3, "down"], [3.5, "up"]]) },
    ],
  },
  {
    id: "cancion",
    title: "Canción de dos acordes",
    summary: "Acompaña una melodía cambiando de acorde a tiempo.",
    objective: "Acompañar ocho compases con Mi menor y La menor.",
    explanation: [
      "Acompañar es sostener el pulso y cambiar de acorde junto con la canción. Aquí la melodía suena sola y tú marcas los acordes.",
      "Mira siempre el compás que viene. El cambio se prepara antes: en cuanto das el último rasgueo, los dedos ya van en camino.",
    ],
    tip: "De Mi menor a La menor, los dedos 2 y 3 bajan juntos una cuerda hacia las delgadas. Practica sólo ese movimiento, sin rasguear.",
    rounds: [
      song("Uno por compás", 4, [0]),
      song("Cuatro por compás", 4, [0, 1, 2, 3]),
      song("Canción completa", 8, [0, 1, 2, 3]),
    ],
  },
];
