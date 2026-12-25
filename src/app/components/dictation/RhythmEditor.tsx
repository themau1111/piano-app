"use client";

import { RhythmScore } from "@/app/components/rhythm/RhythmScore";
import { cn } from "@/lib/cn";
import { nextEmptyBeat, placeSymbol } from "@/lib/dictation/evaluate";
import type { RhythmDictation } from "@/lib/dictation/levels";
import { BEATS_PER_BAR, symbolInfo, type PlacedSymbol } from "@/lib/rhythm/patterns";

type Props = {
  level: RhythmDictation;
  target: PlacedSymbol[];
  answer: PlacedSymbol[];
  /** Beat where the next symbol is written. */
  cursor: number;
  finished: boolean;
  solved: boolean;
  /** Beat being heard, or null. */
  beat: number | null;
  tempo: number;
  onChange: (answer: PlacedSymbol[], cursor: number) => void;
};

export function RhythmEditor({ level, target, answer, cursor, finished, solved, beat, tempo, onChange }: Props) {
  const beats = level.bars * BEATS_PER_BAR;
  const symbols = [...new Set(level.symbols)];
  const itemAt = (at: number) => answer.find((item) => at >= item.beat && at < item.beat + symbolInfo[item.symbol].beats);

  return (
    <div>
      {finished && !solved && <h3 className="mb-2 text-sm font-medium text-white/80">Lo que escribiste</h3>}
      <RhythmScore pattern={answer} beat={beat} result={null} tempo={tempo} bars={level.bars} />

      {finished ? !solved && (
        <>
          <h3 className="mb-2 mt-4 text-sm font-medium text-emerald-100">Lo que sonó</h3>
          <RhythmScore pattern={target} beat={beat} result={null} tempo={tempo} bars={level.bars} />
        </>
      ) : (
        <>
          <div className={cn("mt-3 grid gap-3", level.bars > 1 ? "sm:grid-cols-2" : "max-w-md")}>
            {Array.from({ length: level.bars }, (_, bar) => (
              <div key={bar} role="group" aria-label={`Compás ${bar + 1}: elige el pulso`} className="grid grid-cols-4 gap-2">
                {level.bars > 1 && <span aria-hidden="true" className="col-span-4 text-xs text-white/65">Compás {bar + 1}</span>}
                {Array.from({ length: BEATS_PER_BAR }, (_, i) => {
                  const at = bar * BEATS_PER_BAR + i;
                  const item = itemAt(at);
                  if (item && item.beat !== at) return null;
                  const wide = item && symbolInfo[item.symbol].beats === 2;
                  return (
                    <button key={at} type="button" aria-pressed={cursor === at} aria-label={`Pulso ${i + 1} del compás ${bar + 1}: ${item ? symbolInfo[item.symbol].label : "vacío"}`}
                      onClick={() => onChange(answer, at)}
                      className={cn("min-h-11 rounded-xl border px-1 text-sm", wide && "col-span-2", cursor === at ? "border-cyan-300 bg-cyan-300/15 text-cyan-50" : item ? "border-white/25 text-white/85 hover:bg-white/10" : "border-dashed border-white/25 text-white/65 hover:bg-white/10")}>
                      {wide ? `${i + 1}-${i + 2}` : i + 1}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <div role="group" aria-label="Figuras" className="mt-4 flex flex-wrap gap-2">
            {symbols.map((symbol) => {
              const { label, beats: length } = symbolInfo[symbol];
              return (
                <button key={symbol} type="button" disabled={length === 2 && cursor % 2 === 1}
                  onClick={() => {
                    const next = placeSymbol(answer, cursor, symbol);
                    onChange(next, nextEmptyBeat(next, beats, cursor) ?? Math.min(beats - 1, cursor));
                  }}
                  className="min-h-11 rounded-xl border border-cyan-200/40 bg-cyan-300/10 px-4 py-2 text-sm font-medium text-cyan-50 first-letter:uppercase hover:bg-cyan-300/20 disabled:opacity-40">
                  {label}
                </button>
              );
            })}
          </div>
          {symbols.includes("half") && <p className="mt-2 text-xs leading-5 text-white/65">En estos niveles la blanca empieza en el pulso 1 o en el 3.</p>}
        </>
      )}
    </div>
  );
}
