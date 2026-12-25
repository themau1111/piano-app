import { cn } from "@/lib/cn";
import { ON_TIME_MS, type RoundResult } from "@/lib/rhythm/evaluate";
import { BARS, BEATS_PER_BAR, describePattern, type PlacedSymbol, type RhythmSymbol } from "@/lib/rhythm/patterns";

const BEAT = 60;
const PAD = 16;
const LINE_Y = 62;
const WIDTH = PAD * 2 + BEAT * BEATS_PER_BAR;
// Outlines from the Bravura font (SIL Open Font License), centred on 0,0. The
// copy in public/fonts is rejected by browsers, so text cannot draw them.
const QUARTER_REST = "M-2.3 1.5C-1.7 2.3 -1.1 3.1 -0.6 3.9C-0.5 4.1 -0.3 4.4 -0.3 4.5C-0.3 4.5 -0.3 4.6 -0.4 4.6C-0.5 4.8 -0.6 4.8 -0.8 4.8C-1 4.8 -1.3 4.7 -1.5 4.7C-1.5 4.7 -1.6 4.7 -1.6 4.7L-1.9 4.6C-4 4.6 -5.4 6.4 -5.4 8.4C-5.4 10.4 -3.7 12.4 -0.7 14.6C-0.4 14.9 -0 15 0.3 15C0.6 15 0.9 14.9 0.9 14.7C0.9 14.6 1 14.5 1 14.5C1 14.1 0.7 13.8 0.3 13.5C-0.4 13.5 -0.9 11.7 -0.9 11C-0.9 9.8 -0.3 8.4 1 8.1C1.2 8.1 1.4 8.1 1.7 8.1C2.8 8.1 4.1 8.5 4.9 8.8C5 8.9 5.1 8.9 5.2 8.9C5.3 8.9 5.4 8.8 5.4 8.7C5.4 8.2 4.3 6.9 3.9 6.4C2.4 4.6 1.1 3.1 1.1 0.9C1.1 0.7 1.2 0.5 1.2 0.3C1.3 -2 2.8 -3.9 3.8 -5.5C3.9 -5.8 4 -5.9 4 -6.1C4 -6.5 3.8 -6.9 3.8 -6.9C3.8 -6.9 -2.1 -13.9 -2.8 -14.6C-3 -14.9 -3.3 -14.9 -3.5 -14.9C-3.9 -14.9 -4.3 -14.7 -4.3 -14.1C-4.3 -13.9 -4.3 -13.8 -4.1 -13.5C-4 -13 -1.7 -11 -1.7 -8.1C-1.7 -6.6 -2.3 -4.9 -4.1 -3C-4.5 -2.6 -4.7 -2.2 -4.7 -1.9C-4.7 -1.3 -4.3 -0.9 -4.3 -0.9Z";
const EIGHTH_REST = "M0.4 -5.9C0.4 -7.3 -0.8 -8.5 -2.2 -8.5C-3.8 -8.5 -5 -7.3 -5 -5.9C-5 -4.7 -3.9 -3.6 -2.8 -3.3C-2.5 -3.2 -2 -3.1 -1.7 -3.1C-1.1 -3.1 -0.6 -3.3 -0.1 -3.4C0.4 -3.6 0.8 -3.7 1.3 -4C1.4 -4.1 1.5 -4.1 1.5 -4.1C1.7 -4.1 1.7 -3.9 1.7 -3.7C1.7 -3.6 1.7 -3.4 1.7 -3.3C1.5 -2.7 -1.4 5.3 -2 7.9C-2 8.4 -1.1 8.5 -0.9 8.5C-0.5 8.5 0.1 8.4 0.5 8.1C0.6 8 4.5 -6.1 4.5 -6.1C4.7 -6.8 4.9 -7.4 5 -7.6C5 -8 4.5 -8.2 4.5 -8.3C4.4 -8.3 4.3 -8.3 4 -8.1C3.8 -7.9 1.8 -5.5 0.4 -5.5Z";

function Note({ x, hollow = false }: { x: number; hollow?: boolean }) {
  return (
    <g>
      <ellipse cx={x} cy={LINE_Y} rx={6.5} ry={4.8} transform={`rotate(-20 ${x} ${LINE_Y})`} fill={hollow ? "none" : "currentColor"} stroke="currentColor" strokeWidth={hollow ? 2 : 0} />
      <line x1={x + 6} x2={x + 6} y1={LINE_Y - 2} y2={LINE_Y - 36} stroke="currentColor" strokeWidth={1.6} />
    </g>
  );
}

function Rest({ x, outline }: { x: number; outline: string }) {
  return <path d={outline} transform={`translate(${x} ${LINE_Y - 5})`} fill="currentColor" />;
}

function Figure({ symbol, x }: { symbol: RhythmSymbol; x: number }) {
  const half = x + BEAT / 2;
  if (symbol === "quarter-rest") return <Rest x={x} outline={QUARTER_REST} />;
  if (symbol === "half") return <Note x={x} hollow />;
  if (symbol === "eighths") {
    return <g><Note x={x} /><Note x={half} /><rect x={x + 5.2} y={LINE_Y - 38} width={BEAT / 2 + 1.6} height={5} fill="currentColor" /></g>;
  }
  if (symbol === "offbeat") {
    return <g><Rest x={x} outline={EIGHTH_REST} /><Note x={half} /><path d={`M${half + 6} ${LINE_Y - 36} q2 9 9 13 q4 4 1 12 q0 -8 -10 -12 z`} fill="currentColor" /></g>;
  }
  return <Note x={x} />;
}

/** One or two bars with every note placed where it sounds, and the taps under them. */
export function RhythmScore({ pattern, beat, result, tempo, bars = BARS }: { pattern: PlacedSymbol[]; beat: number | null; result: RoundResult | null; tempo: number; bars?: number }) {
  const beatMs = 60_000 / tempo;
  return (
    <div role="img" aria-label={describePattern(pattern, bars)} className={cn("grid gap-2", bars > 1 ? "sm:grid-cols-2" : "max-w-md")}>
      {Array.from({ length: bars }, (_, bar) => {
        const first = bar * BEATS_PER_BAR;
        const inBar = (at: number) => at >= first && at < first + BEATS_PER_BAR;
        const x = (at: number) => PAD + 10 + (at - first) * BEAT;
        const active = beat !== null && beat >= 0 && inBar(beat) ? beat : null;
        return (
          <svg key={bar} viewBox={`0 0 ${WIDTH} 116`} className="w-full rounded-xl bg-[#101b33] text-slate-50">
            {active !== null && <rect x={x(active) - 13} y={8} width={BEAT - 4} height={84} rx={8} className="fill-cyan-300/20" />}
            <line x1={6} x2={WIDTH - 6} y1={LINE_Y} y2={LINE_Y} className="stroke-white/35" />
            <line x1={WIDTH - 6} x2={WIDTH - 6} y1={LINE_Y - 20} y2={LINE_Y + 20} className="stroke-white/60" strokeWidth={bar === bars - 1 ? 4 : 1.5} />
            {pattern.filter((item) => inBar(item.beat)).map((item) => <Figure key={item.beat} symbol={item.symbol} x={x(item.beat)} />)}
            {Array.from({ length: BEATS_PER_BAR }, (_, i) => <text key={i} x={x(first + i)} y={88} textAnchor="middle" fontSize={11} className="fill-white/60">{i + 1}</text>)}
            {result?.notes.filter((note) => inBar(note.beat)).map(({ beat: at, offsetMs }) => {
              if (offsetMs === null) return <text key={at} x={x(at)} y={108} textAnchor="middle" fontSize={13} className="fill-rose-300">✕</text>;
              const onTime = Math.abs(offsetMs) <= ON_TIME_MS;
              return (
                <g key={at}>
                  <line x1={x(at)} x2={x(at)} y1={95} y2={111} className="stroke-white/35" />
                  <circle cx={x(at + offsetMs / beatMs)} cy={103} r={4.5} strokeWidth={2} className={cn(onTime ? "fill-emerald-300 stroke-emerald-300" : "fill-none stroke-amber-300")} />
                </g>
              );
            })}
            {result?.extras.filter((at) => inBar(Math.max(0, at))).map((at) => <text key={at} x={x(at)} y={108} textAnchor="middle" fontSize={14} className="fill-rose-300">+</text>)}
          </svg>
        );
      })}
    </div>
  );
}
