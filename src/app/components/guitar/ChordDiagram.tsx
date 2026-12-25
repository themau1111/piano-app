import { chordShapes, type ChordId } from "@/lib/guitar/fretboard";

const GAP = 24;
const LEFT = 20;
const TOP = 34;
const FRET = 30;
const ROWS = 3;

const list = (strings: number[]) => (strings.length < 2 ? strings.join("") : `${strings.slice(0, -1).join(", ")} y ${strings[strings.length - 1]}`);

function describe(chord: ChordId) {
  const { frets, fingers } = chordShapes[chord];
  const strings = (match: (fret: number | null) => boolean) => frets.flatMap((fret, i) => (match(fret) ? [i + 1] : []));
  const fretted = strings(Boolean).map((string) => `cuerda ${string} en el traste ${frets[string - 1]} con el dedo ${fingers[string - 1]}`);
  const open = strings((fret) => fret === 0);
  const muted = strings((fret) => fret === null);
  return [
    fretted.join("; "),
    `al aire, ${open.length > 1 ? "cuerdas" : "cuerda"} ${list(open)}`,
    ...(muted.length ? [`no se toca la cuerda ${list(muted)}`] : []),
  ].join("; ");
}

/** The guitar seen from the front: string 6 on the left and the nut on top. */
export function ChordDiagram({ chord, name }: { chord: ChordId; name: string }) {
  const { frets, fingers } = chordShapes[chord];
  const x = (string: number) => LEFT + (6 - string) * GAP;
  const bottom = TOP + ROWS * FRET;
  return (
    <figure className="w-40 shrink-0 rounded-2xl bg-white/5 p-3 text-center">
      <figcaption className="font-medium">{name}</figcaption>
      <svg viewBox={`0 0 160 ${bottom + 26}`} role="img" aria-label={`Diagrama de ${name}: ${describe(chord)}.`} className="mt-1 w-full" fill="currentColor">
        <rect x={x(6) - 1} y={TOP - 4} width={GAP * 5 + 2} height={5} />
        {[1, 2, 3].map((fret) => <line key={fret} x1={x(6)} x2={x(1)} y1={TOP + fret * FRET} y2={TOP + fret * FRET} stroke="currentColor" strokeOpacity={0.5} />)}
        {frets.map((fret, i) => {
          const string = i + 1;
          return (
            <g key={string}>
              <line x1={x(string)} x2={x(string)} y1={TOP} y2={bottom} stroke="currentColor" strokeOpacity={0.6} />
              {fret === 0 && <circle cx={x(string)} cy={16} r={6} fill="none" stroke="currentColor" strokeWidth={1.8} />}
              {fret === null && <path d={`M${x(string) - 5} 11l10 10m0-10l-10 10`} stroke="currentColor" strokeWidth={2} />}
              {fret ? (
                <>
                  <circle cx={x(string)} cy={TOP + (fret - 0.5) * FRET} r={10.5} fill="#a5f3fc" />
                  <text x={x(string)} y={TOP + (fret - 0.5) * FRET + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill="#0f172a">{fingers[i]}</text>
                </>
              ) : null}
              <text x={x(string)} y={bottom + 19} textAnchor="middle" fontSize={12} fillOpacity={0.65}>{string}</text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
