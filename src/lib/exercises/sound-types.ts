import { formatNote, type NotationLocale } from "../notation";
import type { ExerciseKind } from "./contracts";

export const chordTypeNames: Record<string, string> = {
  maj: "Mayor", min: "Menor", dim: "Disminuido", aug: "Aumentado", "7": "Séptima", maj7: "Séptima mayor", m7: "Menor con séptima", m7b5: "Semidisminuido",
};

export const scaleTypeNames: Record<string, string> = {
  major: "Mayor", minor: "Menor", harmonic_minor: "Menor armónica", melodic_minor: "Menor melódica", major_pentatonic: "Pentatónica mayor", minor_pentatonic: "Pentatónica menor", blues: "Blues", dorian: "Dórica", mixolydian: "Mixolidia", lydian: "Lidia", phrygian: "Frigia", locrian: "Locria",
};

// Listed apart: an object would move the numeric key "7" to the front.
export const chordTypes = ["maj", "min", "dim", "aug", "7", "maj7", "m7", "m7b5"];
export const scaleTypes = Object.keys(scaleTypeNames);

export function soundTypeName(kind: ExerciseKind, type: string) {
  return (kind === "scale_construction" ? scaleTypeNames : chordTypeNames)[type] ?? type;
}

const melodyAnswers: Record<string, string> = { same: "Suena igual", pitch: "Cambia una nota", rhythm: "Cambia el ritmo" };

/** "C-F-Am" as the student reads it: Do – Fa – La menor. */
export function formatProgression(progression: string, locale: NotationLocale) {
  return progression.split("-").map((chord) => {
    const minor = chord.endsWith("m");
    if (locale === "en") return chord;
    return `${formatNote(minor ? chord.slice(0, -1) : chord, locale)}${minor ? " menor" : ""}`;
  }).join(" – ");
}

/** Label of an answer in the exercises where one type is chosen by listening. */
export function typeOptionLabel(kind: ExerciseKind, option: string, locale: NotationLocale) {
  if (kind === "melody_match") return melodyAnswers[option] ?? option;
  return kind === "chord_identification" && option.includes("-") ? formatProgression(option, locale) : soundTypeName(kind, option);
}

/** Kinds that can also be practised by listening and choosing the type. */
export const earTypeTitles: Partial<Record<ExerciseKind, string>> = {
  chord_identification: "Acordes de oído",
  scale_construction: "Escalas de oído",
};

export function isEarTypeConfig(config: Record<string, unknown> | undefined) {
  return (config?.constraints as { answerStyle?: string } | undefined)?.answerStyle === "ear-type";
}
