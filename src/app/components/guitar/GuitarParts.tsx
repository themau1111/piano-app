const parts = [
  { name: "Clavijas", use: "se giran para afinar.", x: 34, y: 20 },
  { name: "Cejuela", use: "la pieza donde empiezan los trastes.", x: 78, y: 32 },
  { name: "Mástil", use: "donde se pisan las cuerdas.", x: 150, y: 32 },
  { name: "Trastes", use: "los espacios entre las barritas metálicas.", x: 116, y: 104 },
  { name: "Boca", use: "por donde sale el sonido.", x: 282, y: 68 },
  { name: "Puente", use: "donde terminan las cuerdas.", x: 352, y: 38 },
];

/** A schematic guitar lying down, with numbered parts. */
export function GuitarParts() {
  return (
    <figure className="mt-5 rounded-2xl bg-white/5 p-4">
      <svg viewBox="0 0 420 136" role="img" aria-label="Dibujo de una guitarra acostada, con el mástil a la izquierda y sus partes numeradas." className="mx-auto w-full max-w-xl">
        <path d="M214 68C214 36 240 22 268 28C286 32 296 32 312 22C350 2 408 20 408 68C408 116 350 134 312 114C296 104 286 104 268 108C240 114 214 100 214 68Z" fill="#9a6a3c" stroke="#e8dcc4" strokeWidth={2} />
        <circle cx={282} cy={68} r={21} fill="#1d1713" stroke="#e8dcc4" strokeWidth={2} />
        <path d="M14 52L78 57V79L14 84Z" fill="#5b3d24" stroke="#e8dcc4" />
        {[24, 42, 60].flatMap((x) => [44, 92].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r={5} fill="#cbd5e1" />))}
        <rect x={78} y={57} width={184} height={22} fill="#1d1713" stroke="#e8dcc4" />
        <rect x={76} y={55} width={5} height={26} fill="#e8dcc4" />
        {[102, 124, 145, 164, 182, 198, 213, 227, 240].map((x) => <line key={x} x1={x} x2={x} y1={57} y2={79} stroke="#94a3b8" strokeWidth={1.5} />)}
        <rect x={346} y={50} width={12} height={36} rx={2} fill="#1d1713" stroke="#e8dcc4" />
        {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={40} x2={352} y1={60 + i * 3.2} y2={60 + i * 3.2} stroke="#e2d3ad" strokeWidth={0.6 + i * 0.15} />)}
        <line x1={116} x2={114} y1={96} y2={81} stroke="#a5f3fc" strokeWidth={1.5} />
        <line x1={150} x2={150} y1={40} y2={57} stroke="#a5f3fc" strokeWidth={1.5} />
        <line x1={78} x2={78} y1={40} y2={55} stroke="#a5f3fc" strokeWidth={1.5} />
        <line x1={34} x2={40} y1={28} y2={40} stroke="#a5f3fc" strokeWidth={1.5} />
        {parts.map(({ name, x, y }, i) => (
          <g key={name}>
            <circle cx={x} cy={y} r={10.5} fill="#a5f3fc" />
            <text x={x} y={y + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill="#0f172a">{i + 1}</text>
          </g>
        ))}
      </svg>
      <figcaption>
        <ol className="mt-3 grid gap-x-6 gap-y-1 text-sm leading-6 text-white/75 sm:grid-cols-2">
          {parts.map(({ name, use }, i) => <li key={name}>{i + 1}. <strong className="font-medium text-white">{name}:</strong> {use}</li>)}
        </ol>
      </figcaption>
    </figure>
  );
}
