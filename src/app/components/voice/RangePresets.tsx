import type { VoiceRange } from "@/lib/voice/sequence";

const presets: Array<{ label: string; range: VoiceRange }> = [
  { label: "Grave", range: { low: 45, high: 57 } },
  { label: "Media", range: { low: 52, high: 64 } },
  { label: "Aguda", range: { low: 57, high: 69 } },
];

/** Approximate ranges, for people who have not measured theirs. */
export function RangePresets({ noteName, onChoose }: { noteName: (midi: number) => string; onChoose: (range: VoiceRange) => void }) {
  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-3">
      {presets.map(({ label, range }) => (
        <button key={label} type="button" onClick={() => onChoose(range)} className="min-h-11 rounded-xl border border-white/15 px-3 py-2 text-left text-sm hover:bg-white/10">
          <span className="block font-medium">{label}</span>
          <span className="block text-white/65">De {noteName(range.low)} a {noteName(range.high)}</span>
        </button>
      ))}
    </div>
  );
}
