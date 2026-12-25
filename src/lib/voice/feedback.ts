/** What to do right now with the note being sung. */
export function describeDistance(cents: number, tolerance: number) {
  const distance = Math.abs(cents);
  if (distance <= tolerance) return "Ahí es, sostenla";
  if (distance < 75) return cents < 0 ? "Un poco baja, súbela apenas" : "Un poco alta, bájala apenas";
  const semitones = Math.round(distance / 100);
  return `${cents < 0 ? "Sube" : "Baja"} ${semitones} ${semitones === 1 ? "semitono" : "semitonos"}`;
}

/** Explains a finished round from how far off each note began. */
export function describeRound(entries: (number | null)[], names: string[], tolerance: number) {
  const off = entries.flatMap((cents, i) => (cents !== null && Math.abs(cents) > tolerance ? [{ name: names[i], cents }] : []));
  if (!off.length) {
    return names.length === 1 ? "Entraste directo a la nota." : "Entraste directo a cada nota.";
  }
  const low = off.filter((note) => note.cents < 0);
  if (names.length === 1) {
    return `Empezaste ${low.length ? "por debajo" : "por arriba"} y lo corregiste. En la siguiente, imagina la nota antes de cantar.`;
  }
  const list = (notes: typeof off) => [...new Set(notes.map((note) => note.name))].join(", ");
  const high = off.filter((note) => note.cents > 0);
  const parts = [low.length && `por debajo en ${list(low)}`, high.length && `por arriba en ${list(high)}`].filter(Boolean).join(" y ");
  return `Entraste ${parts} y lo corregiste. Escucha el ejemplo otra vez antes de la siguiente ronda.`;
}
