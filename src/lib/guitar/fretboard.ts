/** Strings are numbered as guitarists do: 1 is the thinnest, 6 the thickest. */
export type Position = { string: number; fret: number };

export const STRINGS = [1, 2, 3, 4, 5, 6];
/** Every lesson fits in the open position. */
export const FRETS = [0, 1, 2, 3];

/** Standard tuning, from string 1 to string 6. */
const OPEN_STRINGS = [64, 59, 55, 50, 45, 40];

export const openString = (string: number) => OPEN_STRINGS[string - 1];
export const positionMidi = ({ string, fret }: Position) => openString(string) + fret;
export const samePosition = (a: Position, b: Position) => a.string === b.string && a.fret === b.fret;

export type ChordId = "Em" | "Am";

/** `frets` goes from string 1 to string 6; null is a string that is not played. */
export type ChordShape = { frets: (number | null)[]; fingers: (number | null)[] };

export const chordShapes: Record<ChordId, ChordShape> = {
  Em: { frets: [0, 0, 0, 2, 2, 0], fingers: [null, null, null, 3, 2, null] },
  Am: { frets: [0, 1, 2, 2, 0, null], fingers: [null, 1, 3, 2, null, null] },
};

/** From the thickest string to the thinnest, as a downstroke sounds them. */
export function shapeNotes(frets: ChordShape["frets"]) {
  return frets.flatMap((fret, i) => (fret === null ? [] : [openString(i + 1) + fret])).reverse();
}

/** Short strokes upwards usually catch only the thin strings. */
export function strumNotes(chord: ChordId, direction: "down" | "up" = "down") {
  const notes = shapeNotes(chordShapes[chord].frets);
  return direction === "down" ? notes : notes.slice(-4).reverse();
}
