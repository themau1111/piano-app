import { cn } from "@/lib/cn";

type Props = { rounds: { title: string }[]; current: number; achieved: number[]; onChoose: (round: number) => void };

/** Rounds of an instrument lesson; any of them can be opened. */
export function RoundPicker({ rounds, current, achieved, onChoose }: Props) {
  return (
    <div role="group" aria-label="Rondas" className="flex flex-wrap gap-2">
      {rounds.map((item, i) => (
        <button key={item.title} type="button" aria-pressed={i === current} onClick={() => onChoose(i)}
          className={cn("min-h-11 rounded-xl border px-3 py-2 text-sm", i === current ? "border-cyan-300 bg-cyan-300/10 text-cyan-50" : "border-white/15 text-white/70 hover:bg-white/5")}>
          {i + 1}. {item.title}{achieved.includes(i) && <><span aria-hidden="true" className="text-emerald-300"> ✓</span><span className="sr-only">, lograda</span></>}
        </button>
      ))}
    </div>
  );
}
