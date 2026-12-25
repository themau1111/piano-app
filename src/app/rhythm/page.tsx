"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RhythmScore } from "@/app/components/rhythm/RhythmScore";
import { VoiceStateBadge } from "@/app/components/voice/VoiceStateBadge";
import { useRhythmPlayer } from "@/app/hooks/useRhythmPlayer";
import { cn } from "@/lib/cn";
import { CALIBRATION_BEATS, describeRound, evaluateRound, looksUncalibrated, measureDelay, type RoundResult } from "@/lib/rhythm/evaluate";
import { PATTERN_BEATS, patternOnsets, randomPattern, rhythmLevels, type PlacedSymbol } from "@/lib/rhythm/patterns";
import { ROUNDS_TO_COMPLETE, TEMPOS, readRhythmProgress, rhythmLevelState, saveDelay, saveRhythmRound, saveTempo, type RhythmProgress } from "@/lib/rhythm/progress";

type Activity = "round" | "example" | "calibration";
const CALIBRATION_TEMPO = 75;

const secondary = "rounded-2xl border border-white/20 px-4 py-2.5 text-sm font-medium hover:bg-white/10 disabled:opacity-50";

export default function RhythmPage() {
  const [progress, setProgress] = useState<RhythmProgress | null>(null);
  const [levelIndex, setLevelIndex] = useState(0);
  const [pattern, setPattern] = useState<PlacedSymbol[] | null>(null);
  const [result, setResult] = useState<RoundResult | null>(null);
  const [activity, setActivity] = useState<Activity | null>(null);
  const [calibrationMessage, setCalibrationMessage] = useState<string | null>(null);
  const [tapCount, setTapCount] = useState(0);
  const { beat, error, play, stop, tap } = useRhythmPlayer();

  const level = rhythmLevels[levelIndex];
  const running = beat !== null;
  const tapping = running && activity !== "example";

  // Patterns are random and progress is local, so both wait for the browser.
  useEffect(() => {
    const saved = readRhythmProgress();
    const pending = rhythmLevels.findIndex((item) => rhythmLevelState(saved, item.id) !== "completed");
    const index = Math.max(0, pending);
    setProgress(saved);
    setLevelIndex(index);
    setPattern(randomPattern(rhythmLevels[index]));
  }, []);

  function newPattern(index = levelIndex) {
    stop();
    setLevelIndex(index);
    setPattern(randomPattern(rhythmLevels[index]));
    setResult(null);
  }

  // The buttons change when a round starts and ends. Focus goes to the tap pad
  // and then to the result, so that a late tap does not press anything.
  const padRef = useRef<HTMLButtonElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const wasRunning = useRef(false);
  useEffect(() => {
    if (running === wasRunning.current) return;
    wasRunning.current = running;
    (padRef.current ?? statusRef.current)?.focus({ preventScroll: true });
  }, [running]);

  const registerTap = useCallback((time: number) => {
    tap(time);
    setTapCount((count) => count + 1);
  }, [tap]);

  useEffect(() => {
    if (!tapping) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") return stop();
      if (event.key !== " " && event.key !== "Enter") return;
      // Other controls keep their usual keys while a round is running.
      const control = (event.target as HTMLElement).closest("button, a, input");
      if (control && !control.hasAttribute("data-tap-pad")) return;
      event.preventDefault();
      if (!event.repeat) registerTap(event.timeStamp);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tapping, registerTap, stop]);

  if (!progress || !pattern) return <main className="p-8 text-white/70">Cargando práctica…</main>;
  const { tempo, delayMs } = progress;

  function start(next: Activity) {
    if (!pattern) return;
    setActivity(next);
    setTapCount(0);
    setCalibrationMessage(null);
    if (next === "example") {
      void play({ tempo, beats: PATTERN_BEATS, notes: patternOnsets(pattern) });
      return;
    }
    if (next === "calibration") {
      void play({
        tempo: CALIBRATION_TEMPO,
        beats: CALIBRATION_BEATS,
        onEnd: (taps) => {
          const delay = measureDelay(taps, CALIBRATION_TEMPO);
          if (delay === null) {
            setCalibrationMessage("Los toques salieron muy distintos entre sí o faltaron algunos. Prueba otra vez, uno por clic.");
            return;
          }
          setProgress(saveDelay(delay));
          setResult(null);
          setCalibrationMessage("Listo: ya descontamos el retraso de este dispositivo.");
        },
      });
      return;
    }
    setResult(null);
    void play({
      tempo,
      beats: PATTERN_BEATS,
      onEnd: (taps) => {
        const evaluated = evaluateRound(pattern, taps.map((time) => time - (delayMs ?? 0)), tempo);
        setResult(evaluated);
        setProgress(saveRhythmRound(level.id, evaluated.success));
      },
    });
  }

  const rounds = progress.levels[level.id]?.rounds ?? 0;
  const next = rhythmLevels[levelIndex + 1];
  let status = "Lee el patrón y pulsa «Empezar». Oirás cuatro clics antes de entrar.";
  if (running && beat < 0) status = `Prepárate: ${beat + 5}`;
  else if (running && activity === "example") status = "Escucha dónde cae cada nota.";
  else if (running && activity === "calibration") status = "Toca una vez con cada clic.";
  else if (running) status = "¡Toca!";
  else if (result) status = describeRound(pattern, result);

  return (
    <main className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-4xl px-4 pb-24 pt-8 text-white sm:pt-10">
      <h1 className="text-3xl font-semibold">Toca el ritmo</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">Lee un patrón, tócalo con el dedo o con una tecla y mira qué notas llegaron antes o después. El avance se guarda en este dispositivo.</p>

      <div role="group" aria-label="Nivel" className="mt-6 flex flex-wrap gap-2">
        {rhythmLevels.map((item, i) => (
          <button key={item.id} type="button" aria-pressed={i === levelIndex} onClick={() => newPattern(i)} className={cn("min-h-11 rounded-xl border px-3 py-2 text-sm", i === levelIndex ? "border-cyan-200/60 bg-cyan-300/20 text-cyan-50" : "border-white/15 text-white/75 hover:bg-white/10")}>
            {rhythmLevelState(progress, item.id) === "completed" && <><span aria-hidden>✓ </span><span className="sr-only">Completado: </span></>}{i + 1}. {item.title}
          </button>
        ))}
      </div>

      <section aria-labelledby="level-title" className="mt-5 rounded-[24px] border border-white/10 bg-[#0a1424] p-4 sm:p-7">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="level-title" className="text-xl font-medium">{level.title}</h2>
          <VoiceStateBadge state={rhythmLevelState(progress, level.id)} />
        </div>
        <p className="mt-2 text-sm text-cyan-50/90">Objetivo: {level.objective}</p>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">{level.explanation}</p>

        <div className="mt-5"><RhythmScore pattern={pattern} beat={activity === "calibration" ? null : beat} result={result} tempo={tempo} /></div>
        {result && <p className="mt-2 text-xs leading-5 text-white/65">Cada punto es un toque: a la izquierda de su línea llegó antes y a la derecha, después. ✕ es una nota que faltó y + un toque de más.</p>}

        <p ref={statusRef} tabIndex={-1} role="status" className="mt-4 min-h-14 outline-none text-lg leading-7">{status}</p>
        {result && looksUncalibrated(result) && (
          <p className="mb-4 rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-sm leading-6 text-amber-100">
            Tus toques fueron parejos, pero todos llegaron corridos por igual. Puede ser el retraso del dispositivo: ajústalo abajo, sobre todo si usas audífonos inalámbricos.
          </p>
        )}

        {tapping && (
          <button
            type="button"
            ref={padRef}
            data-tap-pad
            onPointerDown={(event) => { event.preventDefault(); registerTap(event.timeStamp); }}
            onContextMenu={(event) => event.preventDefault()}
            className={cn("mb-4 h-36 w-full touch-none select-none rounded-[24px] outline-none focus-visible:ring-2 focus-visible:ring-cyan-200 border-2 text-xl font-medium transition-colors duration-75", tapCount % 2 ? "border-cyan-200 bg-cyan-300/30" : "border-cyan-300/60 bg-cyan-300/15")}
          >
            Toca aquí
            <span className="mt-1 block text-sm font-normal text-white/70">o usa la barra espaciadora</span>
          </button>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {running ? (
            <button type="button" onClick={stop} className={secondary}>Detener</button>
          ) : (
            <>
              <button type="button" onClick={() => start("round")} className="rounded-2xl bg-cyan-300 px-5 py-3 text-sm font-medium text-slate-950">{result ? "Repetir este patrón" : "Empezar"}</button>
              <button type="button" onClick={() => start("example")} className={secondary}>Escuchar el patrón</button>
              <button type="button" onClick={() => newPattern()} className={secondary}>Otro patrón</button>
            </>
          )}
        </div>
        {error && <p role="alert" className="mt-4 text-sm text-rose-100">{error}</p>}

        <p className="mt-5 text-sm text-white/65">
          {rounds >= ROUNDS_TO_COMPLETE ? "Nivel completado. Puedes seguir practicando." : `Patrones logrados: ${rounds} de ${ROUNDS_TO_COMPLETE}`}
        </p>
        {next && rounds >= ROUNDS_TO_COMPLETE && !running && (
          <button type="button" onClick={() => newPattern(levelIndex + 1)} className="mt-3 text-sm text-cyan-200 underline underline-offset-4 hover:text-cyan-100">Siguiente nivel: {next.title}</button>
        )}
      </section>

      <section className="mt-5 grid gap-5 rounded-[24px] border border-white/10 bg-white/5 p-5 sm:grid-cols-2">
        <div>
          <h2 id="tempo-title" className="font-medium">Velocidad</h2>
          <div role="group" aria-labelledby="tempo-title" className="mt-3 flex flex-wrap gap-2">
            {TEMPOS.map(({ bpm, label }) => (
              <button key={bpm} type="button" disabled={running} aria-pressed={tempo === bpm} onClick={() => { setProgress(saveTempo(bpm)); setResult(null); }} className={cn("min-h-11 rounded-xl border px-3 py-2 text-sm disabled:opacity-50", tempo === bpm ? "border-cyan-200/60 bg-cyan-300/20 text-cyan-50" : "border-white/15 text-white/75 hover:bg-white/10")}>{label} · {bpm}</button>
            ))}
          </div>
        </div>
        <div>
          <h2 className="font-medium">Retraso del dispositivo</h2>
          <p className="mt-1 text-sm leading-6 text-white/65">
            {delayMs === null ? "Cada teléfono y cada audífono tardan distinto en sonar. Toca con diez clics y lo descontamos." : "Ajustado. Repítelo si cambias de audífonos o de bocina."}
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" disabled={running} onClick={() => start("calibration")} className={secondary}>{delayMs === null ? "Ajustar" : "Volver a ajustar"}</button>
            {delayMs !== null && <button type="button" disabled={running} onClick={() => { setProgress(saveDelay(null)); setCalibrationMessage(null); }} className="px-2 text-sm text-white/75 underline underline-offset-4 hover:text-white disabled:opacity-50">Quitar ajuste</button>}
          </div>
          {calibrationMessage && <p role="status" className="mt-3 text-sm leading-6 text-cyan-50">{calibrationMessage}</p>}
        </div>
      </section>
    </main>
  );
}
