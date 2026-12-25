import type { TabNote } from "@/lib/guitar/lessons";

const LINE = 17;
const COLUMN = 44;
const LEFT = 46;
const TOP = 12;
/** Two bars fit on a phone. */
const BEATS_PER_SYSTEM = 8;

/** `current` is the next note to play; the previous ones are already done. */
export function TabStaff({ notes, current }: { notes: TabNote[]; current: number }) {
  const barred = notes[0].beats !== undefined;
  let column = 0;
  const placed = notes.map((note, index) => {
    const at = column;
    column += note.beats ?? 1;
    return { ...note, index, at };
  });
  const perSystem = barred ? BEATS_PER_SYSTEM : column;
  const systems = Array.from({ length: Math.ceil(column / perSystem) }, (_, i) => placed.filter((note) => Math.floor(note.at / perSystem) === i));
  const width = LEFT + perSystem * COLUMN + 8;
  const bottom = TOP + 5 * LINE;
  const height = bottom + (barred ? 32 : 14);
  const label = `Tablatura: ${notes.map(({ string, fret }) => `cuerda ${string}, ${fret ? `traste ${fret}` : "al aire"}`).join("; ")}.`;

  return (
    <div role="img" aria-label={label} className="space-y-3 rounded-2xl bg-white/5 p-3" style={{ maxWidth: width * 1.45 }}>
      {systems.map((system, row) => (
        <svg key={row} viewBox={`0 0 ${width} ${height}`} className="block w-full" fill="currentColor">
          {[0, 1, 2, 3, 4, 5].map((line) => <line key={line} x1={4} x2={width - 4} y1={TOP + line * LINE} y2={TOP + line * LINE} stroke="currentColor" strokeOpacity={0.45} />)}
          {["T", "A", "B"].map((letter, i) => <text key={letter} x={18} y={TOP + LINE * (1 + i * 1.5) + 6} textAnchor="middle" fontSize={18} fontWeight={700}>{letter}</text>)}
          {(barred ? [4, 8] : [perSystem]).map((beat) => <line key={beat} x1={beat === perSystem ? width - 4 : LEFT + beat * COLUMN} x2={beat === perSystem ? width - 4 : LEFT + beat * COLUMN} y1={TOP} y2={bottom} stroke="currentColor" strokeOpacity={0.7} strokeWidth={1.5} />)}
          {system.map(({ string, fret, index, at }) => {
            const x = LEFT + (at - row * perSystem + 0.5) * COLUMN;
            const y = TOP + (string - 1) * LINE;
            const colour = index < current ? "#6ee7b7" : index === current ? "#67e8f9" : "#ffffff";
            return (
              <g key={index}>
                {index === current && <rect x={x - 17} y={2} width={34} height={bottom + 6} rx={8} fill="#67e8f9" fillOpacity={0.16} />}
                <circle cx={x} cy={y} r={11} fill={index === current ? "#164e63" : "#152033"} />
                <text x={x} y={y + 6.5} textAnchor="middle" fontSize={19} fontWeight={700} fill={colour}>{fret}</text>
              </g>
            );
          })}
          {barred && Array.from({ length: perSystem }, (_, beat) => (
            <text key={beat} x={LEFT + (beat + 0.5) * COLUMN} y={height - 6} textAnchor="middle" fontSize={14} fillOpacity={0.65}>{(beat % 4) + 1}</text>
          ))}
        </svg>
      ))}
    </div>
  );
}
