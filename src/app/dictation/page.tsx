"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Note } from "tonal";
import { MelodyEditor } from "@/app/components/dictation/MelodyEditor";
import { RhythmEditor } from "@/app/components/dictation/RhythmEditor";
import { VoiceStateBadge } from "@/app/components/voice/VoiceStateBadge";
import { useNotationLocale } from "@/app/hooks/useNotationLocale";
import { useRhythmPlayer } from "@/app/hooks/useRhythmPlayer";
import { cn } from "@/lib/cn";
import { ATTEMPTS, melodyHint, melodyMisses, melodyTones, nextEmptyBeat, rhythmHint, rhythmMisses, rhythmTones } from "@/lib/dictation/evaluate";
import { dictationLevels, randomMelody, type DictationLevel, type MelodyDictation, type RhythmDictation } from "@/lib/dictation/levels";
import { ROUNDS_TO_COMPLETE, TEMPOS, dictationLevelState, readDictationProgress, saveDictationRound, saveDictationTempo, type DictationProgress } from "@/lib/dictation/progress";
import { formatNote } from "@/lib/notation";
import { BEATS_PER_BAR, randomPattern, type PlacedSymbol } from "@/lib/rhythm/patterns";

type Round = { cursor: number; checks: number; finished: boolean; solved: boolean; message: string | null } & (
  | { kind: "rhythm"; level: RhythmDictation; target: PlacedSymbol[]; answer: PlacedSymbol[] }
  | { kind: "melody"; level: MelodyDictation; target: number[]; answer: Array<number | null> }
);

const start = { checks: 0, finished: false, solved: false, message: null };

function newRound(level: DictationLevel): Round {
  if (level.kind === "rhythm") {
    return { ...start, kind: "rhythm", level, cursor: 0, target: randomPattern(level, Math.random, level.bars * BEATS_PER_BAR), answer: [] };
  }
  const target = randomMelody(level);
  return { ...start, kind: "melody", level, cursor: 1, target, answer: target.map((midi, i) => (i ? null : midi)) };
}

const beatsOf = (round: Round) => (round.kind === "rhythm" ? round.level.bars * BEATS_PER_BAR : round.level.length);
const isComplete = (round: Round) => (round.kind === "rhythm" ? nextEmptyBeat(round.answer, beatsOf(round)) === null : !round.answer.includes(null));

const secondary = "rounded-2xl border border-white/20 px-4 py-2.5 text-sm font-medium hover:bg-white/10 disabled:opacity-50";

export default function DictationPage() {
  const { locale } = useNotationLocale();
  const [progress, setProgress] = useState<DictationProgress | null>(null);
  const [round, setRound] = useState<Round | null>(null);
  const [heard, setHeard] = useState(false);
  const [playing, setPlaying] = useState<"target" | "answer">("target");
  const { beat, error, play, stop } = useRhythmPlayer();
  const statusRef = useRef<HTMLParagraphElement>(null);
  const noteName = useCallback((midi: number) => formatNote(Note.fromMidiSharps(midi), locale).replace(/-?\d+$/, ""), [locale]);

  // Dictations are random and progress is local, so both wait for the browser.
  useEffect(() => {
    const saved = readDictationProgress();
    const pending = dictationLevels.find((level) => dictationLevelState(saved, level.id) !== "completed");
    setProgress(saved);
    setRound(newRound(pending ?? dictationLevels[0]));
  }, []);

  if (!progress || !round) return <main className="p-8 text-white/70">Cargando dictado…</main>;
  const { level, finished, solved } = round;
  const index = dictationLevels.findIndex((item) => item.id === level.id);
  const next = dictationLevels[index + 1];
  const rounds = progress.levels[level.id]?.rounds ?? 0;
  const running = beat !== null;
  const complete = isComplete(round);

  function choose(item: DictationLevel) {
    stop();
    setHeard(false);
    setRound(newRound(item));
  }

  function listen(source: "target" | "answer") {
    if (!round || !progress) return;
    setPlaying(source);
    if (source === "target") setHeard(true);
    const tones = round.kind === "rhythm" ? rhythmTones(round[source]) : melodyTones(round[source]);
    void play({ tempo: progress.tempo, beats: beatsOf(round), tones });
  }

  function finish(success: boolean, checks: number, message: string) {
    if (!round) return;
    stop();
    setRound({ ...round, checks, finished: true, solved: success, message });
    setProgress(saveDictationRound(level.id, success));
    // The button that was pressed disappears.
    statusRef.current?.focus({ preventScroll: true });
  }

  function check() {
    if (!round) return;
    const checks = round.checks + 1;
    const misses = round.kind === "rhythm" ? rhythmMisses(round.target, round.answer) : melodyMisses(round.target, round.answer);
    if (!misses.length) return finish(true, checks, checks === 1 ? "¡Correcto! Escribiste exactamente lo que sonó." : "¡Correcto! Volver a escuchar ese lugar funcionó.");
    if (checks >= ATTEMPTS) return finish(false, checks, "Todavía no coincide. Compara las dos versiones y escúchalas: fíjate dónde se separan.");
    const message = round.kind === "rhythm"
      ? rhythmHint(misses as PlacedSymbol[])
      : melodyHint(round.target, round.answer, misses as number[]);
    setRound({ ...round, checks, message });
  }

  let status = round.message ?? (complete ? "Escucha tu versión si quieres compararla y pulsa «Comprobar»." : heard ? "Escribe lo que recuerdes. Puedes repetir el audio cuantas veces quieras." : "Pulsa «Escuchar». Oirás cuatro clics y después el dictado.");
  if (running) status = beat < 0 ? `Prepárate: ${beat + 5}` : playing === "answer" ? "Esto es lo que escribiste." : "Escucha…";

  return (
    <main className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-4xl px-4 pb-24 pt-8 text-white sm:pt-10">
      <h1 className="text-3xl font-semibold">Dictado</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">Escucha un ritmo o una melodía corta y escríbelo. Puedes oírlo las veces que necesites y comparar tu versión antes de comprobar. El avance se guarda en este dispositivo.</p>

      <div role="group" aria-label="Nivel" className="mt-6 flex flex-wrap gap-2">
        {dictationLevels.map((item, i) => (
          <button key={item.id} type="button" aria-pressed={i === index} onClick={() => choose(item)} className={cn("min-h-11 rounded-xl border px-3 py-2 text-sm", i === index ? "border-cyan-200/60 bg-cyan-300/20 text-cyan-50" : "border-white/15 text-white/75 hover:bg-white/10")}>
            {dictationLevelState(progress, item.id) === "completed" && <><span aria-hidden>✓ </span><span className="sr-only">Completado: </span></>}{i + 1}. {item.title}
          </button>
        ))}
      </div>

      <section aria-labelledby="level-title" className="mt-5 rounded-[24px] border border-white/10 bg-[#0a1424] p-4 sm:p-7">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="level-title" className="text-xl font-medium">{level.title}</h2>
          <VoiceStateBadge state={dictationLevelState(progress, level.id)} />
        </div>
        <p className="mt-2 text-sm text-cyan-50/90">Objetivo: {level.objective}</p>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">{level.explanation}</p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {running
            ? <button type="button" onClick={stop} className={secondary}>Detener</button>
            : <button type="button" onClick={() => listen("target")} className={finished || complete ? secondary : "rounded-2xl bg-cyan-300 px-5 py-3 text-sm font-medium text-slate-950"}>{heard ? "Escuchar otra vez" : "Escuchar"}</button>}
          {complete && !solved && !running && <button type="button" onClick={() => listen("answer")} className={secondary}>Escuchar mi versión</button>}
        </div>

        <p ref={statusRef} tabIndex={-1} role="status" className="mb-3 mt-4 min-h-14 text-lg leading-7 outline-none">{status}</p>
        {error && <p role="alert" className="mb-4 text-sm text-rose-100">{error}</p>}

        {round.kind === "rhythm" ? (
          <RhythmEditor level={round.level} target={round.target} answer={round.answer} cursor={round.cursor} finished={finished} solved={solved} beat={beat} tempo={progress.tempo}
            onChange={(answer, cursor) => setRound({ ...round, answer, cursor, message: null })} />
        ) : (
          <MelodyEditor target={round.target} answer={round.answer} cursor={round.cursor} finished={finished} solved={solved} beat={beat} noteName={noteName}
            onChange={(answer, cursor) => setRound({ ...round, answer, cursor, message: null })} />
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {finished ? (
            <button type="button" onClick={() => choose(level)} className="rounded-2xl bg-cyan-300 px-5 py-3 text-sm font-medium text-slate-950">Otro dictado</button>
          ) : (
            <>
              <button type="button" disabled={!complete || !heard} onClick={check} className="rounded-2xl bg-cyan-300 px-5 py-3 text-sm font-medium text-slate-950 disabled:opacity-40">Comprobar</button>
              {heard && <button type="button" onClick={() => finish(false, round.checks, "Esta es la respuesta. Escúchala mientras la sigues con la vista y prueba con otro dictado.")} className={secondary}>Ver la respuesta</button>}
              <span className="text-sm text-white/65">Intentos: {ATTEMPTS - round.checks}</span>
            </>
          )}
        </div>

        <p className="mt-5 text-sm text-white/65">
          {rounds >= ROUNDS_TO_COMPLETE ? "Nivel completado. Puedes seguir practicando." : `Dictados logrados: ${rounds} de ${ROUNDS_TO_COMPLETE}`}
        </p>
        {next && rounds >= ROUNDS_TO_COMPLETE && (
          <button type="button" onClick={() => choose(next)} className="mt-3 text-sm text-cyan-200 underline underline-offset-4 hover:text-cyan-100">Siguiente nivel: {next.title}</button>
        )}
      </section>

      <section className="mt-5 rounded-[24px] border border-white/10 bg-white/5 p-5">
        <h2 id="tempo-title" className="font-medium">Velocidad</h2>
        <div role="group" aria-labelledby="tempo-title" className="mt-3 flex flex-wrap gap-2">
          {TEMPOS.map(({ bpm, label }) => (
            <button key={bpm} type="button" disabled={running} aria-pressed={progress.tempo === bpm} onClick={() => setProgress(saveDictationTempo(bpm))} className={cn("min-h-11 rounded-xl border px-3 py-2 text-sm disabled:opacity-50", progress.tempo === bpm ? "border-cyan-200/60 bg-cyan-300/20 text-cyan-50" : "border-white/15 text-white/75 hover:bg-white/10")}>{label} · {bpm}</button>
          ))}
        </div>
      </section>
    </main>
  );
}
