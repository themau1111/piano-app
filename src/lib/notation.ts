export type NotationLocale = "es" | "en";

const solfegeNames: Record<string, string> = { C: "Do", D: "Re", E: "Mi", F: "Fa", G: "Sol", A: "La", B: "Si" };
const chordQualities: Record<string, string> = {
  "": "mayor",
  m: "menor",
  dim: "disminuido",
  aug: "aumentado",
  "7": "séptima",
  maj7: "séptima mayor",
  m7: "menor séptima",
  m7b5: "semidisminuido",
};

/** Converts a letter label ("C#4", "Bb") to the notation the student uses. */
export function formatNote(label: string, locale: NotationLocale) {
  const match = label.match(/^([A-G])([#b]?)(-?\d+)?$/);
  if (!match || locale === "en") return label;
  const [, letter, accidental, octave = ""] = match;
  return `${solfegeNames[letter]}${accidental === "#" ? "♯" : accidental === "b" ? "♭" : ""}${octave}`;
}

/** The symbol is kept when the student has to type it as part of the answer. */
export function formatChord(symbol: string, locale: NotationLocale, keepSymbol = false) {
  const match = symbol.match(/^([A-G][#b]?)(.*)$/);
  if (!match || locale === "en" || !(match[2] in chordQualities)) return symbol;
  const name = `${formatNote(match[1], locale)} ${chordQualities[match[2]]}`;
  return keepSymbol ? `${name} (${symbol})` : name;
}

/** The API writes prompts with letter names; adapt only the note or chord in them. */
export function formatPromptText(text: string, locale: NotationLocale, keepSymbol = false) {
  if (locale === "en") return text;
  return text
    .replace(/(la nota |la escala de )([A-G][#b]?-?\d*)(?![A-Za-z])/, (_, lead: string, note: string) => `${lead}${formatNote(note, locale)}`)
    .replace(/(el acorde )([A-G][#b]?[a-z0-9]*)(?=\.|$)/, (_, lead: string, chord: string) => `${lead}de ${formatChord(chord, locale, keepSymbol)}`);
}
