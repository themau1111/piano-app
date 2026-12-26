"use client";

import Link from "next/link";
import { HomeHeroPiano } from "./components/home/HomeHeroPiano";
import { IntervalBranchMap } from "./components/home/IntervalBranchMap";
import { useEffect, useRef, useState } from "react";
import * as Tone from "tone";
import { MAIN_ROUTE_CODE } from "@/lib/catalog";
import { readLastLesson, type LastLesson } from "@/lib/last-lesson";

const inlineLink = "text-cyan-200 underline underline-offset-4 hover:text-cyan-100";

export default function HomePage() {
  const [activeHeroNotes, setActiveHeroNotes] = useState<Set<number>>(new Set());
  const [lastPlayedNotes, setLastPlayedNotes] = useState<string[]>([]);
  const [lastLesson, setLastLesson] = useState<LastLesson | null>(null);
  const previousHeroNoteCount = useRef(0);

  useEffect(() => setLastLesson(readLastLesson()), []);

  useEffect(() => {
    const isAddingNotes = activeHeroNotes.size > previousHeroNoteCount.current;
    previousHeroNoteCount.current = activeHeroNotes.size;
    if (activeHeroNotes.size < 2 || !isAddingNotes) return;
    setLastPlayedNotes(
      Array.from(activeHeroNotes)
        .sort((left, right) => left - right)
        .map((midi) => Tone.Frequency(midi, "midi").toNote()),
    );
  }, [activeHeroNotes]);

  return (
    <main className="min-h-[calc(100vh-3.5rem)] overflow-hidden bg-[radial-gradient(circle_at_72%_20%,#1b4f7c_0%,#102544_26%,#070c18_68%)] px-4 py-6 text-white sm:py-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <section className="grid items-center gap-7 lg:grid-cols-[0.7fr_1.3fr]">
          <div className="relative z-10 py-3 lg:py-8">
            <p className="text-xs uppercase tracking-[0.32em] text-cyan-200/70">Solfeo, ritmo e instrumentos</p>
            <h1 className="mt-4 max-w-xl text-4xl font-semibold leading-[1.02] tracking-tight text-white sm:text-5xl">
              Entiende la música <span className="text-cyan-200">leyendo, escuchando y tocando.</span>
            </h1>
            <p className="mt-5 max-w-md text-sm leading-6 text-white/70 sm:text-base">
              Empieza sin cuenta y practica a tu ritmo. Crea un perfil sólo cuando quieras guardar tu avance.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={lastLesson?.href ?? `/sections/${MAIN_ROUTE_CODE}`} className="rounded-2xl bg-cyan-300 px-5 py-3 text-sm font-medium text-slate-950">{lastLesson ? "Continuar ruta" : "Empezar la ruta"}</Link>
              <Link href="/today" className="rounded-2xl border border-white/15 px-5 py-3 text-sm font-medium text-white/80 hover:bg-white/5">
                Practica hoy
              </Link>
              <Link href="/practice" className="rounded-2xl border border-white/15 px-5 py-3 text-sm font-medium text-white/80 hover:bg-white/5">
                Ejercicios
              </Link>
            </div>
            <p className="mt-4 text-sm leading-6 text-white/70">
              También hay rutas de{" "}
              <Link href="/voice" className={inlineLink}>voz</Link>,{" "}
              <Link href="/piano" className={inlineLink}>piano</Link> y{" "}
              <Link href="/guitar" className={inlineLink}>guitarra</Link>.
            </p>
            {lastLesson && (
              <p className="mt-3 text-sm text-white/65">
                Sigues en «{lastLesson.title}».{" "}
                <Link href={`/sections/${MAIN_ROUTE_CODE}`} className={inlineLink}>Ver toda la ruta</Link>
              </p>
            )}
          </div>
          <HomeHeroPiano
            active={activeHeroNotes}
            setActive={setActiveHeroNotes}
            onClearCombination={() => setLastPlayedNotes([])}
            intervalMap={lastPlayedNotes.length >= 2 ? <IntervalBranchMap notes={lastPlayedNotes} /> : undefined}
          />
        </section>

        {lastPlayedNotes.length >= 2 && <IntervalBranchMap notes={lastPlayedNotes} />}
      </div>
    </main>
  );
}
