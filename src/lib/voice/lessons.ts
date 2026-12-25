export type VoiceLesson = {
  id: string;
  title: string;
  summary: string;
  objective: string;
  explanation: string[];
  tip: string;
} & (
  | { activity: "range" }
  | {
      activity: "sing";
      /** Semitones from the first note. */
      pattern: number[];
      /** How far from the note still counts, in cents. */
      tolerance: number;
      holdMs: number;
      instruction: string;
    }
);

/** Rounds that complete a singing lesson. */
export const ROUNDS_TO_COMPLETE = 3;

export const voiceLessons: VoiceLesson[] = [
  {
    id: "rango",
    title: "Encuentra tu rango",
    summary: "Descubre qué notas te quedan cómodas hoy.",
    objective: "Reconocer tu nota grave y tu nota aguda cómodas.",
    explanation: [
      "Tu rango cómodo va de la nota más grave a la más aguda que cantas sin apretar la garganta. Cambia de una persona a otra, y también con el cansancio.",
      "Las demás lecciones usan este rango para pedirte sólo notas que te quedan bien.",
    ],
    tip: "Detente antes de que cueste. Si algo duele o te quedas ronco, descansa: esta lección puede esperar.",
    activity: "range",
  },
  {
    id: "igualar",
    title: "Iguala una nota",
    summary: "Escucha un sonido y cántalo a la misma altura.",
    objective: "Cantar la nota que acabas de escuchar.",
    explanation: [
      "Igualar una nota es hacer que tu voz suene a la misma altura que otro sonido. Primero escucha completo, luego imagina la nota y sólo entonces canta.",
      "Si empiezas en otra altura, desliza la voz poco a poco hasta llegar. Corregir de oído es justo lo que se practica aquí.",
    ],
    tip: "Usa una vocal abierta, como «aaa», y un volumen parecido al de hablar.",
    activity: "sing",
    pattern: [0],
    tolerance: 50,
    holdMs: 1000,
    instruction: "Escucha la nota y cántala durante un segundo.",
  },
  {
    id: "sostener",
    title: "Sostén la nota",
    summary: "Mantén la altura estable durante tres segundos.",
    objective: "Sostener una nota sin que suba ni baje.",
    explanation: [
      "Una nota larga suele bajar cuando se acaba el aire. Toma aire con calma antes de empezar y suéltalo parejo, sin empujar al principio.",
      "Un temblor pequeño y regular en la voz no cuenta como error: miramos el centro de la nota.",
    ],
    tip: "Si la nota baja al final, prueba con menos volumen para que el aire alcance.",
    activity: "sing",
    pattern: [0],
    tolerance: 35,
    holdMs: 3000,
    instruction: "Escucha la nota y sostenla tres segundos.",
  },
  {
    id: "grados",
    title: "Sube y baja por grados",
    summary: "Canta tres notas vecinas, de ida y de vuelta.",
    objective: "Subir y bajar entre notas vecinas de una escala mayor.",
    explanation: [
      "Moverse por grados es pasar de una nota de la escala a la siguiente, sin saltos. Aquí subes dos grados y regresas: primera, segunda, tercera, segunda y primera.",
      "De cada nota a la siguiente hay la misma distancia: un tono, que son dos semitonos.",
    ],
    tip: "Cambia de nota sin cortar el sonido, como si caminaras un escalón a la vez.",
    activity: "sing",
    pattern: [0, 2, 4, 2, 0],
    tolerance: 50,
    holdMs: 500,
    instruction: "Escucha las cinco notas y cántalas en orden, a tu ritmo.",
  },
  {
    id: "tercera",
    title: "Canta una tercera",
    summary: "Salta una nota y vuelve al punto de partida.",
    objective: "Cantar una tercera mayor hacia arriba y hacia abajo.",
    explanation: [
      "Si en la escala cantas la primera nota, te saltas la segunda y llegas a la tercera, cantaste una tercera. En una escala mayor, ese primer salto mide cuatro semitonos y se llama tercera mayor.",
      "Para encontrarla, piensa la nota de en medio en silencio y canta la siguiente.",
    ],
    tip: "Si te quedas corto, canta primero las tres notas seguidas y después quita la de en medio.",
    activity: "sing",
    pattern: [0, 4, 0],
    tolerance: 50,
    holdMs: 600,
    instruction: "Escucha las tres notas y cántalas en orden.",
  },
  {
    id: "frase",
    title: "Tu primera frase",
    summary: "Une grados y saltos en una melodía corta.",
    objective: "Cantar de memoria una frase de siete notas.",
    explanation: [
      "Esta frase junta lo anterior: sube por grados, da un salto hasta la quinta nota de la escala y regresa a casa.",
      "Escúchala entera las veces que quieras. Antes de cantar, repásala en silencio de principio a fin.",
    ],
    tip: "Respira antes de empezar. Si necesitas más aire a la mitad, tómalo y sigue donde ibas.",
    activity: "sing",
    pattern: [0, 2, 4, 7, 4, 2, 0],
    tolerance: 50,
    holdMs: 400,
    instruction: "Escucha la frase completa y cántala a tu ritmo.",
  },
];
