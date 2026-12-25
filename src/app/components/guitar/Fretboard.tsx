"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { FRETS, STRINGS, type Position } from "@/lib/guitar/fretboard";

export type FretMark = { text: string; tone: "lit" | "wrong" | "right" | "muted"; /** For screen readers. */ label?: string };

type Props = {
  onPress: (position: Position) => void;
  mark: (position: Position) => FretMark | null;
  /** Set when the places stay chosen, as in a chord. */
  isChosen?: (position: Position) => boolean;
  disabled?: boolean;
};

const tones = {
  lit: "bg-cyan-200 text-slate-950",
  wrong: "bg-rose-300 text-slate-950",
  right: "bg-emerald-300 text-slate-950",
  muted: "border border-white/50 bg-[#0a1424] text-white",
};

/** The first frets drawn like a tablature: string 1 on top and the nut on the left. */
export function Fretboard({ onPress, mark, isChosen, disabled }: Props) {
  const grid = useRef<HTMLDivElement>(null);
  // One stop for the Tab key; the arrows move inside.
  const [focused, setFocused] = useState<Position>({ string: 1, fret: 0 });

  function move(event: KeyboardEvent, { string, fret }: Position) {
    const next = {
      ArrowUp: { string: string - 1, fret },
      ArrowDown: { string: string + 1, fret },
      ArrowLeft: { string, fret: fret - 1 },
      ArrowRight: { string, fret: fret + 1 },
    }[event.key];
    if (!next) return;
    event.preventDefault();
    grid.current?.querySelector<HTMLButtonElement>(`[data-place="${next.string}:${next.fret}"]`)?.focus();
  }

  return (
    <div className="select-none">
      <div ref={grid} role="group" aria-label="Diapasón. Usa las flechas para moverte entre cuerdas y trastes." className="overflow-hidden rounded-xl border border-white/10 bg-[#1d1713]">
        {STRINGS.map((string) => (
          <div key={string} className="grid grid-cols-[2rem_3.25rem_repeat(3,minmax(0,1fr))]">
            <span aria-hidden="true" className="flex items-center justify-center bg-[#0a1424] text-xs text-white/70">{string}</span>
            {FRETS.map((fret) => {
              const place = { string, fret };
              const current = mark(place);
              return (
                <button
                  key={fret}
                  type="button"
                  data-place={`${string}:${fret}`}
                  disabled={disabled}
                  tabIndex={focused.string === string && focused.fret === fret ? 0 : -1}
                  aria-label={`Cuerda ${string}, ${fret ? `traste ${fret}` : "al aire"}${current?.label ? `, ${current.label}` : ""}`}
                  aria-pressed={isChosen?.(place)}
                  onFocus={() => setFocused(place)}
                  onKeyDown={(event) => move(event, place)}
                  onClick={() => onPress(place)}
                  className={cn(
                    "relative flex h-11 touch-manipulation items-center justify-center hover:bg-white/10 focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-cyan-200 sm:h-12",
                    fret === 0 ? "border-r-[6px] border-r-[#e8dcc4] bg-[#0a1424]" : "border-r-2 border-r-slate-400/70",
                  )}
                >
                  <span aria-hidden="true" className="absolute inset-x-0 top-1/2 -translate-y-1/2 bg-[#cbb994]" style={{ height: `${1 + string * 0.45}px` }} />
                  {current && <span aria-hidden="true" className={cn("relative flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold", tones[current.tone])}>{current.text}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="mt-1 grid grid-cols-[2rem_3.25rem_repeat(3,minmax(0,1fr))] text-center text-xs text-white/65">
        <span /><span>Al aire</span><span>Traste 1</span><span>Traste 2</span><span>Traste 3</span>
      </div>
    </div>
  );
}
