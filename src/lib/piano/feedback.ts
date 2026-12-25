import type { PianoLesson, PianoStep } from "./lessons";
import { stepNotes, type SequenceState } from "./sequence";

type Names = { note: (midi: number) => string; chord: (symbol: string) => string };

const list = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`);

export function describeState(lesson: PianoLesson, steps: PianoStep[], state: SequenceState, names: Names) {
  if (state.done) return describeRound(lesson, steps, state, names);
  const { last } = state;
  if (!last) return lesson.instruction;

  const pending = stepNotes(steps[state.index]).filter((midi) => !state.collected.includes(midi));
  const played = names.note(last.midi);
  const target = pending.reduce((a, b) => (Math.abs(b - last.midi) < Math.abs(a - last.midi) ? b : a));
  const side = target > last.midi ? "derecha" : "izquierda";

  if (last.result === "octave") {
    const octave = stepNotes(steps[state.index]).find((midi) => (midi - last.midi) % 12 === 0) ?? target;
    return `Es ${played}, pero de otra octava. Búscalo más a la ${octave > last.midi ? "derecha" : "izquierda"}.`;
  }
  if (last.result === "wrong") {
    const lit = state.shown ? " Te mostramos la tecla." : "";
    if (lesson.reading) return `Tocaste ${played}. La nota escrita está más ${target > last.midi ? "arriba" : "abajo"} en el pentagrama.${lit}`;
    const chord = steps[state.index].chord;
    if (chord) return `${played} no está en ${names.chord(chord)}. Busca ${names.note(target)}, a la ${side}.${lit}`;
    return `Tocaste ${played}. Busca ${names.note(target)}, más a la ${side}.${lit}`;
  }
  if (state.collected.length) return `Bien. Falta ${list(pending.map(names.note))}.`;
  if (lesson.reading) return "Bien. Lee la siguiente.";
  const next = steps[state.index];
  return `Bien. Sigue ${next.chord ? names.chord(next.chord) : list(pending.map(names.note))}.`;
}

function describeRound(lesson: PianoLesson, steps: PianoStep[], state: SequenceState, names: Names) {
  const missed = [...new Set(state.missedSteps.map((index) => {
    const step = steps[index];
    return step.chord ? names.chord(step.chord) : list(stepNotes(step).map(names.note));
  }))];
  const result = missed.length ? `Terminaste la ronda. Repasa ${list(missed)}.` : "Ronda completa, sin teclas equivocadas.";
  if (state.helped && !lesson.guided) return `${result} Para lograrla, repítela sin que te mostremos la tecla.`;
  if (state.apart) return `${result} Ahora intenta bajar juntas las notas que van al mismo tiempo.`;
  return result;
}

/** Where a note of the bass staff is written, for people who cannot see it. */
export const bassStaffPlace: Record<number, string> = {
  48: "segundo espacio",
  50: "tercera línea",
  52: "tercer espacio",
  53: "cuarta línea",
  55: "cuarto espacio",
};
