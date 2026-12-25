/** Notes pressed together. `beats` are only written on the staff: the tempo is not checked. */
export type PianoStep = {
  right?: number[];
  left?: number[];
  beats?: number;
  leftBeats?: number;
  /** Name of the chord, when the step is one. */
  chord?: string;
};

export type PianoRound = { title: string; steps: PianoStep[] };

export type PianoLesson = {
  id: string;
  title: string;
  summary: string;
  objective: string;
  explanation: string[];
  tip: string;
  instruction: string;
  /** The next key is always lit, so it does not count as help. */
  guided?: boolean;
  /** Names stay hidden: the note has to be read on the staff. */
  reading?: boolean;
  /** Draws bar lines every four beats. */
  barred?: boolean;
  /** Each one has to be played once to complete the lesson. */
  rounds: PianoRound[];
};

const right = (...notes: number[]): PianoStep[] => notes.map((midi) => ({ right: [midi] }));
const left = (...notes: number[]): PianoStep[] => notes.map((midi) => ({ left: [midi] }));

const C_CHORD: PianoStep = { left: [48, 52, 55], chord: "C" };
const F_CHORD: PianoStep = { left: [53, 57, 60], chord: "F" };
const G_CHORD: PianoStep = { left: [55, 59, 62], chord: "G" };

/** Do Mi Sol | Fa Mi Fa | Sol Fa Re | Mi Re Do, over Do, Fa, Sol and Do. */
const melody: PianoStep[] = [60, 64, 67, 65, 64, 65, 67, 65, 62, 64, 62, 60].map((midi, i) => ({
  right: [midi],
  beats: i % 3 === 2 ? 2 : 1,
}));
const bass = [48, 53, 55, 48];

export const pianoLessons: PianoLesson[] = [
  {
    id: "dedos",
    title: "Manos y dedos",
    summary: "Coloca las manos y conoce el número de cada dedo.",
    objective: "Tocar cinco teclas vecinas con un dedo para cada una.",
    explanation: [
      "Siéntate con los codos a la altura del teclado y los hombros sueltos. Curva los dedos como si sostuvieras una pelota pequeña y apoya las yemas.",
      "En piano los dedos se numeran del 1 al 5, y el pulgar es siempre el 1. Por eso las manos quedan como en un espejo: con la derecha subes 1, 2, 3, 4, 5; con la izquierda subes 5, 4, 3, 2, 1.",
    ],
    tip: "El teclado reconoce las teclas, no los dedos. Mira tu mano y comprueba que cada dedo toca la suya.",
    instruction: "Toca la tecla iluminada con el dedo indicado.",
    guided: true,
    rounds: [
      { title: "Mano derecha", steps: right(60, 62, 64, 65, 67) },
      { title: "Mano izquierda", steps: left(48, 50, 52, 53, 55) },
      { title: "Dedos 1, 3 y 5", steps: right(60, 64, 67, 64, 60) },
    ],
  },
  {
    id: "derecha",
    title: "Cinco notas con la derecha",
    summary: "Toca frases cortas de Do a Sol sin mover la mano.",
    objective: "Encontrar Do, Re, Mi, Fa y Sol con la mano derecha.",
    explanation: [
      "El pulgar se queda en el Do central y cada dedo cuida una tecla: Do, Re, Mi, Fa y Sol. A esto se le llama posición de cinco dedos.",
      "Para ubicar Do, busca un grupo de dos teclas negras: es la blanca que está justo a su izquierda.",
    ],
    tip: "Intenta mirar las notas escritas y no la mano. Tus dedos ya están en su lugar.",
    instruction: "Toca las notas en orden, a tu ritmo.",
    rounds: [
      { title: "Notas vecinas", steps: right(60, 62, 64, 62, 60) },
      { title: "Ida y vuelta", steps: right(60, 62, 64, 65, 67, 65, 64) },
      { title: "Con saltos", steps: right(64, 67, 65, 62, 64, 60) },
    ],
  },
  {
    id: "izquierda",
    title: "Cinco notas con la izquierda",
    summary: "Repite la posición una octava más abajo.",
    objective: "Encontrar Do, Re, Mi, Fa y Sol con la mano izquierda.",
    explanation: [
      "Ahora el meñique, dedo 5, va en el Do que está una octava debajo del Do central. El pulgar queda en Sol.",
      "Las notas se llaman igual que con la derecha, pero el orden de los dedos se invierte. Es normal que al principio esta mano responda más lento.",
    ],
    tip: "El meñique tiende a estirarse. Mantenlo curvo y toca con la punta.",
    instruction: "Toca las notas en orden con la mano izquierda.",
    rounds: [
      { title: "Notas vecinas", steps: left(48, 50, 52, 50, 48) },
      { title: "De Sol a Do", steps: left(55, 53, 52, 50, 48) },
      { title: "Con saltos", steps: left(48, 52, 50, 53, 55, 48) },
    ],
  },
  {
    id: "clave-de-fa",
    title: "Clave de fa",
    summary: "Lee las notas graves que toca la izquierda.",
    objective: "Leer cinco notas en clave de fa y encontrarlas en el teclado.",
    explanation: [
      "Las notas graves se escriben con otra clave para no llenar el pentagrama de líneas adicionales. Los dos puntos de la clave de fa rodean la cuarta línea, contando desde abajo: ahí se escribe Fa.",
      "Usa ese Fa como referencia. La nota del espacio de arriba es Sol; la del espacio de abajo es Mi; la tercera línea es Re y el segundo espacio es Do.",
    ],
    tip: "No cuentes siempre desde Do. Parte de la línea de Fa y mira cuántos pasos subes o bajas.",
    instruction: "Lee cada nota y tócala. Los nombres están ocultos.",
    reading: true,
    rounds: [
      { title: "Cerca de Fa", steps: left(53, 55, 53, 52, 53) },
      { title: "Por pasos", steps: left(48, 50, 52, 53, 55) },
      { title: "Con saltos", steps: left(53, 48, 55, 52, 50) },
    ],
  },
  {
    id: "acordes",
    title: "Tres acordes",
    summary: "Toca Do, Fa y Sol mayor con la izquierda.",
    objective: "Tocar tres acordes mayores bajando sus notas juntas.",
    explanation: [
      "Un acorde son varias notas que suenan a la vez. Do mayor usa Do, Mi y Sol: toma una tecla blanca, salta una, toma otra, salta una y toma la última.",
      "Con los dedos 5, 3 y 1 de la izquierda conserva esa misma forma y muévela: desde Fa obtienes Fa mayor y desde Sol, Sol mayor.",
    ],
    tip: "Prepara los tres dedos sobre las teclas antes de bajar la mano. Con ratón puedes tocar las notas una por una.",
    instruction: "Toca juntas las tres notas de cada acorde.",
    rounds: [
      { title: "Do y Fa", steps: [C_CHORD, F_CHORD, C_CHORD] },
      { title: "Do y Sol", steps: [C_CHORD, G_CHORD, C_CHORD] },
      { title: "Los tres", steps: [C_CHORD, F_CHORD, G_CHORD, C_CHORD] },
    ],
  },
  {
    id: "dos-manos",
    title: "Pieza a dos manos",
    summary: "Une una melodía y un bajo en cuatro compases.",
    objective: "Tocar una pieza de cuatro compases con las dos manos.",
    explanation: [
      "La derecha toca la melodía, escrita arriba en clave de sol. La izquierda toca una nota larga al empezar cada compás, escrita abajo en clave de fa: Do, Fa, Sol y Do, las primeras notas de los tres acordes que ya conoces.",
      "Practica cada mano por separado antes de unirlas. Cuando dos notas están una encima de la otra, se tocan al mismo tiempo.",
    ],
    tip: "Ve tan lento como necesites. Mantén abajo la nota de la izquierda mientras la derecha sigue.",
    instruction: "Toca la pieza en orden, a tu ritmo.",
    barred: true,
    rounds: [
      { title: "Sólo derecha", steps: melody },
      { title: "Sólo izquierda", steps: bass.map((midi) => ({ left: [midi], beats: 4 })) },
      { title: "Dos manos", steps: melody.map((step, i) => (i % 3 === 0 ? { ...step, left: [bass[i / 3]], leftBeats: 4 } : step)) },
    ],
  },
];
