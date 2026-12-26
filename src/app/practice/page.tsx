"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { fetchPracticePresets } from "@/lib/api/api";
import type { ExerciseKind, PracticePreset } from "@/lib/exercises/contracts";
import { exerciseTitles } from "@/lib/exercises/display";
import { earTypeTitles } from "@/lib/exercises/sound-types";

const descriptions: Record<ExerciseKind, string> = {
  keyboard_note: "Encuentra en el teclado la nota que se pide.", staff_note: "Relaciona el pentagrama con el teclado.", ear_interval: "Reconoce distancias musicales al escuchar.", melodic_direction: "Distingue si una melodía sube o baja.", rhythm_pulse: "Encuentra el silencio en cuatro pulsos.", rhythm_count: "Suma duraciones y silencios.", melody_match: "Sigue una melodía escrita y decide si suena igual.", scale_construction: "Construye escalas en el teclado.", chord_identification: "Construye acordes en el teclado.",
};

const earDescriptions: Partial<Record<ExerciseKind, string>> = {
  chord_identification: "Escucha un acorde y elige si es mayor, menor u otro tipo.",
  scale_construction: "Escucha una escala y elige si es mayor, menor u otro tipo.",
};

type PracticeCard = { key: string; href: string; title: string; description: string };

const tools: PracticeCard[] = [
  { key: "rhythm", href: "/rhythm", title: "Toca el ritmo", description: "Lee un patrón, tócalo y mira si te adelantas o te atrasas." },
  { key: "dictation", href: "/dictation", title: "Dictado", description: "Escucha un ritmo o una melodía corta y escríbelo." },
  { key: "tuner", href: "/tuner", title: "Afinador de voz", description: "Canta y comprueba qué nota das y si está afinada." },
];

const paths: PracticeCard[] = [
  { key: "voice", href: "/voice", title: "Ruta de voz", description: "Seis lecciones para igualar notas, sostenerlas y cantar una frase." },
  { key: "piano", href: "/piano", title: "Ruta de piano", description: "Seis lecciones para colocar las manos, leer clave de fa y tocar una pieza." },
  { key: "guitar", href: "/guitar", title: "Ruta de guitarra", description: "Seis lecciones para afinar, leer tablatura y acompañar una canción." },
];

function CardGrid({ cards }: { cards: PracticeCard[] }) {
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card) => (
        <Link key={card.key} href={card.href} className="rounded-[24px] border border-white/10 bg-white/5 p-5 transition hover:bg-white/10">
          <h3 className="text-xl font-medium">{card.title}</h3>
          <p className="mt-2 text-sm leading-6 text-white/65">{card.description}</p>
        </Link>
      ))}
    </div>
  );
}

export default function PracticePage() {
  const { data, isLoading, error } = useQuery({ queryKey: ["practicePresets"], queryFn: fetchPracticePresets });
  const byKind = new Map<ExerciseKind, PracticePreset>();
  (data ?? []).forEach((preset) => { if (!byKind.has(preset.kind)) byKind.set(preset.kind, preset); });

  const cards = Array.from(byKind.entries()).flatMap(([kind, preset]) => [
    { key: kind as string, href: `/practice/${preset.exerciseId}`, title: exerciseTitles[kind], description: descriptions[kind] },
    ...(earTypeTitles[kind] ? [{ key: `${kind}-ear`, href: `/practice/${preset.exerciseId}?modo=oido`, title: earTypeTitles[kind], description: earDescriptions[kind] ?? "" }] : []),
  ]);

  return <main className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-6xl px-4 pb-24 pt-10 text-white">
    <section className="rounded-[28px] border border-cyan-200/20 bg-[radial-gradient(circle_at_top_right,rgba(34,211,238,.18),transparent_42%),rgba(255,255,255,.04)] p-6 sm:p-8">
      <p className="text-xs uppercase tracking-[.24em] text-cyan-200/75">Ejercicios</p>
      <h1 className="mt-2 text-3xl font-semibold">Elige una habilidad y hazla tuya.</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-white/70">Practica lo que quieras, en cualquier orden. No cambia qué temas dominas en tu ruta.</p>
    </section>
    <section aria-labelledby="tools-title" className="mt-8">
      <h2 id="tools-title" className="text-xl font-semibold">Ritmo, dictado y voz</h2>
      <CardGrid cards={tools} />
    </section>
    <section aria-labelledby="exercises-title" className="mt-8">
      <h2 id="exercises-title" className="text-xl font-semibold">Ejercicios a tu medida</h2>
      {isLoading && <p className="mt-4 text-white/70">Cargando ejercicios…</p>}
      {error && <p role="alert" className="mt-4 text-amber-100">No pudimos cargar los ejercicios. Recarga la página para intentarlo de nuevo.</p>}
      <CardGrid cards={cards} />
    </section>
    <section aria-labelledby="paths-title" className="mt-8">
      <h2 id="paths-title" className="text-xl font-semibold">Rutas de instrumento</h2>
      <CardGrid cards={paths} />
    </section>
  </main>;
}
