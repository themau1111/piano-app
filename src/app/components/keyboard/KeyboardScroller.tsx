"use client";

import { useRef, type ReactNode } from "react";

const whiteKeyWidth = 38;

/**
 * On a phone two octaves leave keys too narrow for a finger. Keep a usable key
 * width and let the student move along the keyboard with two buttons, because
 * dragging over the keys plays them.
 */
export function KeyboardScroller({ range, className, children }: { range: [number, number]; className: string; children: ReactNode }) {
  const scroller = useRef<HTMLDivElement | null>(null);
  const octaves = (range[1] - range[0] + 1) / 12;
  const move = (direction: 1 | -1) => scroller.current?.scrollBy({ left: direction * whiteKeyWidth * 5, behavior: "smooth" });

  return (
    <div>
      {octaves > 1 && (
        <div className="mb-2 flex justify-between gap-2 sm:hidden">
          <button type="button" onClick={() => move(-1)} className="rounded-xl border border-white/15 px-3 py-2 text-xs text-white/80 hover:bg-white/10">← Más graves</button>
          <button type="button" onClick={() => move(1)} className="rounded-xl border border-white/15 px-3 py-2 text-xs text-white/80 hover:bg-white/10">Más agudas →</button>
        </div>
      )}
      <div ref={scroller} className="overflow-x-auto">
        <div className={`${className} ${octaves > 1 ? "min-w-[var(--keys-width)] sm:min-w-0" : ""}`} style={{ "--keys-width": `${octaves * 7 * whiteKeyWidth}px` } as React.CSSProperties}>
          {children}
        </div>
      </div>
    </div>
  );
}
