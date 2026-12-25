"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { scheduleStrings, useGuitarSound } from "@/app/hooks/useGuitarSound";
import { useRhythmPlayer } from "@/app/hooks/useRhythmPlayer";
import { cn } from "@/lib/cn";
import { strumNotes, type ChordId } from "@/lib/guitar/fretboard";
import type { Cue, GuitarRound } from "@/lib/guitar/lessons";
import { cuesLookUncalibrated, describeCues, evaluateCues, type CueRound } from "@/lib/guitar/timing";
import { TEMPOS, readRhythmProgress } from "@/lib/rhythm/progress";
import { CueScore } from "./CueScore";
import type { RoundProps } from "./GuitarPractice";
import { listenButton, primaryButton, secondaryButton } from "./styles";

type Pad = { kind: Cue["kind"]; key: string; symbol: string; hint: string };

const strumPads: Pad[] = [
  { kind: "down", key: "ArrowDown", symbol: "↓", hint: "tecla ↓" },
  { kind: "up", key: "ArrowUp", symbol: "↑", hint: "tecla ↑" },
];
const songPads: Pad[] = [
  { kind: "Em", key: "ArrowLeft", symbol: "", hint: "tecla ←" },
  { kind: "Am", key: "ArrowRight", symbol: "", hint: "tecla →" },
];

const soundOf = (kind: Cue["kind"]) => (kind === "down" || kind === "up" ? strumNotes("Em", kind) : strumNotes(kind));

/** Strokes or chords played in time, over a pulse. */
export function CuePractice({ round, chordName, onDone, nextButton }: RoundProps<Extract<GuitarRound, { kind: "strum" | "song" }>>) {
  const { cues, beats } = round;
  const song = round.kind === "song" ? round : null;
  const pads = song ? songPads : strumPads;
  const [tempo, setTempo] = useState(TEMPOS[0].bpm);
  const [example, setExample] = useState(false);
  const [result, setResult] = useState<CueRound | null>(null);
  const { beat, error, play, stop, tap } = useRhythmPlayer();
  const { pluck } = useGuitarSound();
  const kinds = useRef<Cue["kind"][]>([]);

  const running = beat !== null;
  const tapping = running && !example;
  const kindName = (kind: Cue["kind"]) => (kind === "down" ? "hacia abajo" : kind === "up" ? "hacia arriba" : chordName(kind as ChordId));

  const strum = useCallback((kind: Cue["kind"], time: number) => {
    if (!tap(time)) return;
    kinds.current.push(kind);
    pluck(soundOf(kind));
  }, [tap, pluck]);

  useEffect(() => {
    if (!running) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") return stop();
      const pad = tapping && pads.find(({ key }) => key === event.key);
      if (!pad) return;
      event.preventDefault();
      if (!event.repeat) strum(pad.kind, event.timeStamp);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [running, tapping, pads, strum, stop]);

  // The buttons change when a round starts and ends, so the focus would be lost.
  const padRef = useRef<HTMLButtonElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const wasRunning = useRef(false);
  useEffect(() => {
    if (running === wasRunning.current) return;
    wasRunning.current = running;
    (padRef.current ?? statusRef.current)?.focus({ preventScroll: true });
  }, [running]);

  function start(isExample: boolean) {
    setExample(isExample);
    setResult(null);
    kinds.current = [];
    void play({
      tempo,
      beats,
      schedule: (context, output, timeOf) => {
        song?.melody.forEach((note) => scheduleStrings(context, output, [note.midi], timeOf(note.beat), { until: timeOf(note.beat + note.beats), volume: 0.45 }));
        if (!isExample) return;
        cues.forEach((cue, i) => scheduleStrings(context, output, soundOf(cue.kind), timeOf(cue.beat), { until: timeOf(cues[i + 1]?.beat ?? beats), volume: song ? 0.4 : 0.6 }));
      },
      onEnd: (times) => {
        if (isExample) return;
        const delay = readRhythmProgress().delayMs ?? 0;
        const evaluated = evaluateCues(cues, times.map((time, i) => ({ time: time - delay, kind: kinds.current[i] })), tempo, beats);
        setResult(evaluated);
        onDone(evaluated.success);
      },
    });
  }

  let status = song ? "Mira los acordes y pulsa «Empezar». Oirás cuatro clics antes de entrar." : "Lee las flechas y pulsa «Empezar». Oirás cuatro clics antes de entrar.";
  if (running && beat < 0) status = `Prepárate: ${beat + 5}`;
  else if (running && example) status = song ? "Escucha cuándo cambia el acorde." : "Escucha dónde cae cada rasgueo.";
  else if (running) status = "¡Toca!";
  else if (result) status = describeCues(cues, result, kindName);

  return (
    <div>
      <CueScore cues={cues} beats={beats} bars={song?.bars} beat={beat} result={result} chordName={chordName} />
      {result && <p className="mt-2 text-xs leading-5 text-white/65">✓ a tiempo · ‹ antes · › después · ≠ era {song ? "otro acorde" : "en la otra dirección"} · ✕ faltó</p>}

      <p ref={statusRef} tabIndex={-1} role="status" className="mb-3 mt-4 min-h-14 text-lg leading-7 outline-none">{status}</p>
      {result && cuesLookUncalibrated(result) && (
        <p className="mb-4 rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-sm leading-6 text-amber-100">
          Tus toques fueron parejos, pero todos llegaron corridos por igual. Puede ser el retraso del dispositivo: <Link href="/rhythm" className="underline underline-offset-4">ajústalo en «Toca el ritmo»</Link> y vuelve.
        </p>
      )}

      {tapping && (
        <div className="mb-4 grid grid-cols-2 gap-3">
          {pads.map(({ kind, symbol, hint }, i) => (
            <button
              key={kind}
              ref={i === 0 ? padRef : undefined}
              type="button"
              aria-label={`${song ? kindName(kind) : `Rasgueo ${kindName(kind)}`}, ${hint}`}
              onPointerDown={(event) => { event.preventDefault(); strum(kind, event.timeStamp); }}
              onKeyDown={(event) => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                if (!event.repeat) strum(kind, event.timeStamp);
              }}
              onContextMenu={(event) => event.preventDefault()}
              className="h-32 touch-none select-none rounded-[24px] border-2 border-cyan-300/60 bg-cyan-300/15 px-2 text-lg font-medium outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 active:bg-cyan-300/40"
            >
              {symbol && <span className="block text-4xl leading-none">{symbol}</span>}
              {song ? kindName(kind) : kind === "down" ? "Abajo" : "Arriba"}
              <span className="mt-1 hidden text-sm font-normal text-white/70 md:block">{hint}</span>
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {running ? <button type="button" onClick={stop} className={secondaryButton}>Detener</button> : (
          <>
            {result?.success && nextButton}
            <button type="button" onClick={() => start(false)} className={result?.success && nextButton ? secondaryButton : primaryButton}>{result ? "Repetir la ronda" : "Empezar"}</button>
            <button type="button" onClick={() => start(true)} className={listenButton}>Escuchar el ejemplo</button>
          </>
        )}
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-rose-100">{error}</p>}

      <h3 id="guitar-tempo" className="mt-6 font-medium">Velocidad</h3>
      <div role="group" aria-labelledby="guitar-tempo" className="mt-2 flex flex-wrap gap-2">
        {TEMPOS.map(({ bpm, label }) => (
          <button key={bpm} type="button" disabled={running} aria-pressed={tempo === bpm} onClick={() => { setTempo(bpm); setResult(null); }}
            className={cn("min-h-11 rounded-xl border px-3 py-2 text-sm disabled:opacity-50", tempo === bpm ? "border-cyan-200/60 bg-cyan-300/20 text-cyan-50" : "border-white/15 text-white/75 hover:bg-white/10")}>{label} · {bpm}</button>
        ))}
      </div>
      <p className="mt-5 text-sm leading-6 text-white/65">Aquí medimos cuándo tocas los botones, no tu guitarra. Para practicar con ella, pulsa «Escuchar el ejemplo» y toca encima.</p>
    </div>
  );
}
