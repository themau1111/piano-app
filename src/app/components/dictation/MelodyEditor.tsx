"use client";

import { useMemo } from "react";
import { StaffPrompt } from "@/app/components/exercise/StaffPrompt";
import { cn } from "@/lib/cn";
import { MELODY_NOTES } from "@/lib/dictation/levels";

type Props = {
  target: number[];
  /** The first note is given; null is still to be written. */
  answer: Array<number | null>;
  cursor: number;
  finished: boolean;
  solved: boolean;
  beat: number | null;
  noteName: (midi: number) => string;
  onChange: (answer: Array<number | null>, cursor: number) => void;
};

export function MelodyEditor({ target, answer, cursor, finished, solved, beat, noteName, onChange }: Props) {
  const written = useMemo(() => answer.flatMap((midi, i) => (midi === null ? [] : [{ midi, ...(finished ? { result: midi === target[i] ? "correct" as const : "incorrect" as const } : {}) }])), [answer, finished, target]);
  const correct = useMemo(() => target.map((midi) => ({ midi })), [target]);
  const names = (notes: Array<number | null>) => notes.map((midi) => (midi === null ? "vacía" : noteName(midi))).join(", ");

  return (
    <div>
      {finished && !solved && <h3 className="mb-2 text-sm font-medium text-white/80">Lo que escribiste: {names(answer)}</h3>}
      <div aria-hidden="true"><StaffPrompt notes={written} separateNotes /></div>

      {finished ? !solved && (
        <>
          <h3 className="mb-2 mt-4 text-sm font-medium text-emerald-100">Lo que sonó: {names(target)}</h3>
          <div aria-hidden="true"><StaffPrompt notes={correct} separateNotes /></div>
        </>
      ) : (
        <>
          <div role="group" aria-label="Notas de la melodía" className="mt-3 grid max-w-md grid-cols-5 gap-2">
            {answer.map((midi, i) => (
              <button key={i} type="button" disabled={i === 0} aria-pressed={cursor === i} onClick={() => onChange(answer, i)}
                aria-label={`Nota ${i + 1}: ${midi === null ? "vacía" : noteName(midi)}${i === 0 ? ", dada" : ""}`}
                className={cn("min-h-12 rounded-xl border px-1 text-sm", beat === i && "ring-2 ring-cyan-200", i === 0 ? "border-emerald-300/40 bg-emerald-300/10 text-emerald-100" : cursor === i ? "border-cyan-300 bg-cyan-300/15 text-cyan-50" : midi === null ? "border-dashed border-white/25 text-white/65" : "border-white/25 text-white/85 hover:bg-white/10")}>
                {midi === null ? i + 1 : noteName(midi)}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Elige la nota" className="mt-4 flex flex-wrap gap-2">
            {MELODY_NOTES.map((midi) => (
              <button key={midi} type="button"
                onClick={() => {
                  const next = answer.map((note, i) => (i === cursor ? midi : note));
                  const empty = next.findIndex((note, i) => i > cursor && note === null);
                  const pending = empty >= 0 ? empty : next.indexOf(null);
                  onChange(next, pending >= 0 ? pending : cursor);
                }}
                className="min-h-11 min-w-12 rounded-xl border border-cyan-200/40 bg-cyan-300/10 px-3 py-2 text-sm font-medium text-cyan-50 hover:bg-cyan-300/20">
                {noteName(midi)}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
