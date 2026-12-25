"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

const isBlack = (midi: number) => [1, 3, 6, 8, 10].includes(midi % 12);

/** By position on the keyboard: lower row for the left hand, upper row for the right. */
export const computerKeys: Record<string, number> = {
  KeyZ: 48, KeyX: 50, KeyC: 52, KeyV: 53, KeyB: 55, KeyN: 57, KeyM: 59,
  KeyY: 60, KeyU: 62, KeyI: 64, KeyO: 65, KeyP: 67,
};

type Props = {
  range: [number, number];
  held: number[];
  /** Keys lit for the student, with the finger that plays each one. */
  lit: Map<number, number>;
  wrong: number | null;
  noteName: (midi: number) => string;
  showNames: boolean;
  onPress: (midi: number) => void;
  onRelease: (midi: number) => void;
};

export function PianoKeys({ range, held, lit, wrong, noteName, showNames, onPress, onRelease }: Props) {
  // What each finger, mouse or computer key is holding, so that none stays stuck.
  const sources = useRef(new Map<string, number>());
  const callbacks = useRef({ onPress, onRelease });
  useEffect(() => { callbacks.current = { onPress, onRelease }; });

  const down = (source: string, midi: number) => {
    if (sources.current.has(source)) return;
    sources.current.set(source, midi);
    callbacks.current.onPress(midi);
  };
  const up = (source: string) => {
    const midi = sources.current.get(source);
    if (midi === undefined) return;
    sources.current.delete(source);
    callbacks.current.onRelease(midi);
  };

  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if ((event.target as HTMLElement | null)?.closest?.("input, textarea, select, [contenteditable]")) return;
      const midi = computerKeys[event.code];
      if (midi !== undefined) down(event.code, midi);
    };
    const keyUp = (event: KeyboardEvent) => up(event.code);
    const pointerUp = (event: PointerEvent) => up(`pointer-${event.pointerId}`);
    const held = sources.current;
    const releaseAll = () => [...held.keys()].forEach(up);
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("pointerup", pointerUp);
    window.addEventListener("pointercancel", pointerUp);
    window.addEventListener("blur", releaseAll);
    return () => {
      releaseAll();
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("pointerup", pointerUp);
      window.removeEventListener("pointercancel", pointerUp);
      window.removeEventListener("blur", releaseAll);
    };
  }, []);

  const keys = Array.from({ length: range[1] - range[0] + 1 }, (_, i) => range[0] + i);
  const whites = keys.filter((midi) => !isBlack(midi));
  const width = 100 / whites.length;

  const button = (midi: number) => {
    const black = isBlack(midi);
    const finger = lit.get(midi);
    const name = noteName(midi);
    return (
      <button
        key={midi}
        type="button"
        data-midi={midi}
        aria-label={`Tocar ${name}${finger ? `, dedo ${finger}` : ""}`}
        aria-pressed={held.includes(midi)}
        onPointerDown={(event) => {
          if (event.button > 0) return;
          event.currentTarget.releasePointerCapture?.(event.pointerId);
          down(`pointer-${event.pointerId}`, midi);
        }}
        onKeyDown={(event) => {
          if (event.repeat || (event.key !== "Enter" && event.key !== " ")) return;
          event.preventDefault();
          down(event.code, midi);
        }}
        style={black ? { left: `${whites.filter((white) => white < midi).length * width}%`, width: `${width * 0.6}%` } : undefined}
        className={cn(
          "flex flex-col items-center justify-end gap-1 border pb-2 text-slate-900 focus-visible:z-20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-cyan-600",
          black
            ? "absolute top-0 z-10 h-[60%] -translate-x-1/2 rounded-b-md border-slate-950"
            : "relative h-full min-w-0 flex-1 rounded-b-lg border-slate-300",
          wrong === midi ? "bg-rose-300" : held.includes(midi) ? "bg-emerald-300" : finger ? "bg-cyan-200" : black ? "bg-slate-900" : "bg-slate-50",
        )}
      >
        {finger && <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">{finger}</span>}
        {showNames && !black && <span className="text-[11px] font-semibold sm:text-sm">{name.replace(/-?\d+$/, "")}</span>}
      </button>
    );
  };

  return (
    <div
      role="group"
      aria-label="Teclado de piano"
      onContextMenu={(event) => event.preventDefault()}
      className="relative h-44 w-full touch-none select-none [-webkit-touch-callout:none] sm:h-52"
    >
      <div className="flex h-full">{whites.map(button)}</div>
      {keys.filter(isBlack).map(button)}
    </div>
  );
}
