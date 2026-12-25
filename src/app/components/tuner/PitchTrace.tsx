import { TRACE_MS, type TracePoint } from "@/app/hooks/useVoiceTuner";
import { IN_TUNE_CENTS } from "@/lib/tuner/voiceTracker";

const SEMITONES = 3;
const ROWS = SEMITONES * 2 + 1;
const GAP_MS = 150;

/** Recent pitch as a line over semitone rows, centred on `centre`. */
export function PitchTrace({ trace, time, centre, label, tolerance = IN_TUNE_CENTS }: { trace: TracePoint[]; time: number; centre: number; label: (midi: number) => string; tolerance?: number }) {
  // The drawing stretches to its box, in percentages; labels stay readable HTML.
  const y = (pitch: number) => 50 - ((pitch - centre) * 100) / ROWS;
  const x = (at: number) => 100 - ((time - at) / TRACE_MS) * 100;
  const rows = Array.from({ length: ROWS }, (_, i) => centre - SEMITONES + i);

  let path = "";
  trace.forEach((point, i) => {
    const continues = i > 0 && point.time - trace[i - 1].time <= GAP_MS;
    path += `${continues ? "L" : "M"}${x(point.time).toFixed(2)} ${y(point.pitch).toFixed(2)}`;
  });

  return (
    <div className="flex h-44 gap-2" aria-hidden="true">
      <div className="relative w-10 shrink-0 text-right text-xs">
        {rows.map((midi) => <span key={midi} className={`absolute right-0 -translate-y-1/2 ${midi === centre ? "text-white" : "text-white/60"}`} style={{ top: `${y(midi)}%` }}>{label(midi)}</span>)}
      </div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full min-w-0 flex-1">
        <rect x={0} width={100} y={y(centre + tolerance / 100)} height={(tolerance * 2) / ROWS} className="fill-emerald-300/20" />
        {rows.map((midi) => <line key={midi} x1={0} x2={100} y1={y(midi)} y2={y(midi)} vectorEffect="non-scaling-stroke" className={midi === centre ? "stroke-emerald-200/50" : "stroke-white/10"} />)}
        <path d={path} fill="none" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="stroke-cyan-300" />
      </svg>
    </div>
  );
}
