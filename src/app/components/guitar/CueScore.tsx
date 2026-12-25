import { cn } from "@/lib/cn";
import type { ChordId } from "@/lib/guitar/fretboard";
import type { Cue } from "@/lib/guitar/lessons";
import type { CueRound } from "@/lib/guitar/timing";
import { ON_TIME_MS } from "@/lib/rhythm/evaluate";

type Props = {
  cues: Cue[];
  beats: number;
  /** Chord of each bar, in a song. */
  bars?: ChordId[];
  /** Beat that is sounding; negative during the count-in. */
  beat: number | null;
  result: CueRound | null;
  chordName: (chord: ChordId) => string;
};

const words: Record<string, string> = { down: "abajo", up: "arriba" };

function outcome(cue: Cue, result: CueRound["cues"][number]) {
  if (result.offsetMs === null) return { mark: "✕", text: "faltó", tone: "text-rose-200" };
  if (result.played !== cue.kind) return { mark: "≠", text: "era otro", tone: "text-rose-200" };
  if (result.offsetMs < -ON_TIME_MS) return { mark: "‹", text: "antes", tone: "text-amber-200" };
  if (result.offsetMs > ON_TIME_MS) return { mark: "›", text: "después", tone: "text-amber-200" };
  return { mark: "✓", text: "a tiempo", tone: "text-emerald-300" };
}

/** Strokes placed over the pulse, bar by bar. */
export function CueScore({ cues, beats, bars, beat, result, chordName }: Props) {
  const step = bars ? 1 : 0.5;
  const label = Array.from({ length: beats / 4 }, (_, bar) => {
    const inBar = cues.map((cue, i) => ({ cue, i })).filter(({ cue }) => Math.floor(cue.beat / 4) === bar);
    const items = inBar.map(({ cue, i }) => {
      const at = cue.beat % 4;
      return `${bars ? "" : `${words[cue.kind]} en `}${Math.floor(at) + 1}${at % 1 ? " y medio" : ""}${result ? `, ${outcome(cue, result.cues[i]).text}` : ""}`;
    });
    return `Compás ${bar + 1}${bars ? `, ${chordName(bars[bar])}, rasgueos en ` : ": "}${items.join("; ")}`;
  }).join(". ");

  return (
    <div role="img" aria-label={label} className={cn("grid gap-2", bars ? "grid-cols-2 sm:grid-cols-4" : "sm:grid-cols-2")}>
      {Array.from({ length: beats / 4 }, (_, bar) => {
        const active = beat !== null && beat >= 0 && Math.floor(beat / 4) === bar;
        const newChord = bars && bar > 0 && bars[bar] !== bars[bar - 1];
        return (
          <div key={bar} className={cn("rounded-xl border p-2", active ? "border-cyan-300 bg-cyan-300/10" : "border-white/15 bg-white/5")}>
            {bars && <p className={cn("mb-1 px-1 font-medium", newChord && "text-amber-100")}>{chordName(bars[bar])}</p>}
            <div className="flex">
              {Array.from({ length: 4 / step }, (_, slot) => {
                const at = bar * 4 + slot * step;
                const index = cues.findIndex((cue) => cue.beat === at);
                const cue = cues[index];
                const shown = cue && result ? outcome(cue, result.cues[index]) : null;
                return (
                  <div key={slot} className={cn("min-w-0 flex-1 rounded-md py-1 text-center", active && Math.floor(at) === beat && "bg-cyan-300/20")}>
                    <span className={cn("block h-8 text-2xl leading-8", cue ? "font-semibold" : "text-white/25")}>{!cue ? "·" : cue.kind === "down" ? "↓" : cue.kind === "up" ? "↑" : "/"}</span>
                    <span className="block text-xs text-white/65">{at % 1 ? "y" : (at % 4) + 1}</span>
                    {result && <span className={cn("block h-5 text-sm font-bold leading-5", shown?.tone)}>{shown?.mark}</span>}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
