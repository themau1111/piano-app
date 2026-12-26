"use client";

import { useEffect, useRef, useState } from "react";
import { Note } from "tonal";
import { PitchTrace } from "@/app/components/tuner/PitchTrace";
import { useNotationLocale } from "@/app/hooks/useNotationLocale";
import { useVoiceTuner } from "@/app/hooks/useVoiceTuner";
import { cn } from "@/lib/cn";
import { formatNote } from "@/lib/notation";
import { HOLD_GOAL_MS, IN_TUNE_CENTS, centsToTarget, type VoiceReading } from "@/lib/tuner/voiceTracker";

const PITCH_CLASSES = Array.from({ length: 12 }, (_, i) => i);
const REGISTERS = [{ octave: 3, label: "Grave" }, { octave: 4, label: "Media" }, { octave: 5, label: "Aguda" }];
const LAST_READING_MS = 1500;

const choice = "rounded-xl border px-3 py-2 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300";
const chosen = "border-cyan-200/60 bg-cyan-300/20 text-cyan-50";
const unchosen = "border-white/15 text-white/75 hover:bg-white/10";

function describeFree(cents: number) {
  if (Math.abs(cents) <= IN_TUNE_CENTS) return "Afinada";
  return cents < 0 ? "Un poco baja: súbela apenas" : "Un poco alta: bájala apenas";
}

function describeTarget(cents: number) {
  if (Math.abs(cents) <= IN_TUNE_CENTS) return "Afinada: sostenla";
  const action = cents < 0 ? "sube" : "baja";
  if (Math.abs(cents) < 75) return cents < 0 ? "Un poco baja: súbela apenas" : "Un poco alta: bájala apenas";
  const semitones = Math.round(Math.abs(cents) / 100);
  return `Estás en otra nota: ${action} ${semitones} ${semitones === 1 ? "semitono" : "semitonos"}`;
}

export default function TunerPage() {
  const { locale } = useNotationLocale();
  const [targetClass, setTargetClass] = useState<number | null>(null);
  const lastTargetClass = useRef(0);
  const [octave, setOctave] = useState(4);
  const targetMidi = targetClass === null ? null : (octave + 1) * 12 + targetClass;
  const { status, error, heardNoteInSilence, achieved, snapshot, start, stop, playReference, measureNoise } = useVoiceTuner(targetMidi);

  function practise(pitchClass: number) {
    lastTargetClass.current = pitchClass;
    setTargetClass(pitchClass);
  }

  const noteName = (midi: number) => formatNote(Note.fromMidiSharps(midi), locale);
  const className = (midi: number) => noteName(midi).replace(/-?\d+$/, "");

  // Keep the last note on screen, dimmed, while the person breathes.
  const last = useRef<{ time: number; reading: VoiceReading } | null>(null);
  if (snapshot.reading) last.current = { time: snapshot.time, reading: snapshot.reading };
  else if (!last.current || snapshot.time - last.current.time > LAST_READING_MS || snapshot.time === 0) last.current = null;
  const reading = snapshot.reading ?? last.current?.reading ?? null;
  const isLive = snapshot.reading !== null;

  const cents = reading ? (targetMidi === null ? reading.cents : centsToTarget(reading.pitch, targetMidi)) : null;
  const inTune = cents !== null && Math.abs(cents) <= IN_TUNE_CENTS;
  const verdict = cents === null ? null : targetMidi === null ? describeFree(cents) : describeTarget(cents);
  const isOn = status === "calibrating" || status === "listening";

  const traceCentre = useRef(60);
  if (reading) traceCentre.current = targetMidi === null ? reading.midi : targetMidi + 12 * Math.round((reading.pitch - targetMidi) / 12);
  else if (targetMidi !== null && !snapshot.trace.length) traceCentre.current = targetMidi;

  // Announce a settled result, not every movement of the needle.
  const [announcement, setAnnouncement] = useState("");
  const spoken = isLive && reading ? `${noteName(reading.midi)}. ${verdict}` : "";
  useEffect(() => {
    if (!spoken) return;
    const timer = window.setTimeout(() => setAnnouncement(spoken), 700);
    return () => window.clearTimeout(timer);
  }, [spoken]);

  let hint = targetMidi === null ? "Canta lo que quieras: aquí verás la nota que das." : `Canta ${className(targetMidi)} y sostenla.`;
  if (status === "idle") hint = targetMidi === null ? "Pulsa «Iniciar afinador» y canta lo que quieras." : `Pulsa «Iniciar afinador» y canta ${className(targetMidi)}.`;
  if (status === "requesting") hint = "Permite el uso del micrófono en tu navegador.";
  if (status === "calibrating") hint = "Guarda silencio un momento: estoy midiendo el ruido de fondo.";
  if (status === "listening" && snapshot.unclearMs > 3000) hint = "Oigo sonido, pero ninguna nota clara. Acércate al micrófono o vuelve a medir el ruido.";

  return (
    <main className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-6xl px-4 pb-24 pt-6 text-white sm:pt-10">
      <h1 className="text-3xl font-semibold">Afinador de voz</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">Canta y mira qué nota estás dando. El sonido se analiza en tu dispositivo: no se graba ni se envía.</p>

      <div role="group" aria-label="Modo del afinador" className="mt-4 grid max-w-sm grid-cols-2 gap-2">
        <button type="button" aria-pressed={targetClass === null} onClick={() => setTargetClass(null)} className={cn(choice, "min-h-11", targetClass === null ? chosen : unchosen)}>Libre</button>
        <button type="button" aria-pressed={targetClass !== null} onClick={() => practise(targetClass ?? lastTargetClass.current)} className={cn(choice, "min-h-11", targetClass !== null ? chosen : unchosen)}>Practicar una nota</button>
      </div>

      {/* On a phone the reading sticks to the top, so it stays visible while choosing and holding a note. */}
      <div className="mt-5 flex flex-col gap-4 lg:mt-6 lg:grid lg:grid-cols-[1.5fr_1fr] lg:items-start lg:gap-5">
        <div className="contents lg:block lg:space-y-5">
        <section aria-label="Lectura" className={cn("z-20 rounded-[24px] border border-white/10 bg-[#0a1424] p-4 sm:p-7", isOn && "shadow-xl shadow-black/40 [@media(min-height:500px)]:sticky [@media(min-height:500px)]:top-16 lg:!static lg:shadow-none")}>
          <div className="flex min-h-[4.5rem] flex-col justify-center sm:min-h-[10.5rem] sm:items-center sm:text-center">
            {reading ? (
              <div className={cn("flex items-center gap-4 transition-opacity sm:block", !isLive && "opacity-50")}>
                <p className={cn("shrink-0 text-5xl font-semibold tracking-tight sm:text-8xl", inTune ? "text-emerald-300" : "text-white")}>{noteName(reading.midi)}</p>
                <div>
                  <p className="leading-snug sm:mt-3 sm:text-lg">{verdict}</p>
                  <p className="text-sm tabular-nums text-white/60 sm:mt-1">{reading.frequency.toFixed(1)} Hz</p>
                </div>
              </div>
            ) : <p className="max-w-sm leading-6 sm:text-lg sm:leading-7 text-white/80">{hint}</p>}
          </div>

          <div className="mt-3 sm:mt-4" aria-hidden="true">
            <div className="relative h-7 sm:h-10 rounded-xl bg-white/5">
              <div className="absolute inset-y-0 rounded-md bg-emerald-300/20" style={{ left: `${50 - IN_TUNE_CENTS}%`, width: `${IN_TUNE_CENTS * 2}%` }} />
              <div className="absolute inset-y-0 left-1/2 w-px bg-white/40" />
              {cents !== null && <div className={cn("absolute inset-y-1 w-1.5 -translate-x-1/2 rounded-full transition-[left] duration-75", inTune ? "bg-emerald-300" : "bg-amber-300", !isLive && "opacity-40")} style={{ left: `${Math.min(99, Math.max(1, 50 + cents))}%` }} />}
            </div>
            <div className="mt-1.5 flex justify-between text-xs text-white/60"><span>Baja</span><span>Afinada</span><span>Alta</span></div>
          </div>

          <p className="sr-only" aria-live="polite">{status === "listening" ? announcement : status === "idle" ? "" : hint}</p>

          <div className="mt-3 flex flex-wrap items-center gap-2 sm:mt-5 sm:gap-3">
            {isOn
              ? <button type="button" onClick={stop} className="rounded-2xl border border-white/20 px-4 py-3 sm:px-5 text-sm font-medium hover:bg-white/10">Detener</button>
              : <button type="button" onClick={() => void start()} disabled={status === "requesting"} className="rounded-2xl bg-cyan-300 px-5 py-3 text-sm font-medium text-slate-950 disabled:opacity-60">Iniciar afinador</button>}
            {isOn && <button type="button" onClick={measureNoise} disabled={status === "calibrating"} className="rounded-2xl px-1 py-3 text-sm text-white/75 sm:px-3 hover:bg-white/10 disabled:opacity-50">Volver a medir el ruido</button>}
            {isOn && (
              <div className="hidden items-center gap-2 text-xs text-white/60 sm:flex" aria-hidden="true">
                Micrófono
                <span className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10"><span className="block h-full bg-cyan-300" style={{ width: `${Math.min(100, Math.max(0, (20 * Math.log10(snapshot.rms + 1e-6) + 60) * 2))}%` }} /></span>
              </div>
            )}
          </div>
          {error && <p role="alert" className="mt-4 rounded-xl border border-rose-300/30 bg-rose-300/10 px-4 py-3 text-sm text-rose-100">{error}</p>}
          {heardNoteInSilence && isOn && <p role="status" className="mt-4 rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">Escuché una nota mientras medía el silencio, así que no estoy filtrando el ruido. Pulsa «Volver a medir el ruido» sin cantar.</p>}
        </section>
        <section aria-label="Trazo de la voz" className="order-last rounded-[24px] border border-white/10 bg-[#0a1424] p-4 sm:p-7">
          <h2 className="mb-4 text-sm font-medium text-white/80">Tu voz en los últimos segundos</h2>
          <PitchTrace trace={snapshot.trace} time={snapshot.time} centre={traceCentre.current} label={noteName} />
        </section>
        </div>

        <section aria-label={targetMidi === null ? "Consejos" : "Práctica"} className="rounded-[24px] border border-white/10 bg-white/5 p-5">
          {targetMidi !== null && <>
            <h2 className="text-lg font-medium">Elige la nota</h2>
            <p className="mt-1 text-sm leading-6 text-white/65">Escúchala y cántala dos segundos. Vale en la octava que te quede cómoda.</p>
            <div className="mt-4 grid grid-cols-4 gap-2">
            {PITCH_CLASSES.map((pitchClass) => (
              <button key={pitchClass} type="button" aria-pressed={targetClass === pitchClass} onClick={() => practise(pitchClass)} className={cn(choice, "min-h-11 px-1", targetClass === pitchClass ? chosen : unchosen)}>{className(60 + pitchClass)}</button>
            ))}
            </div>

            <div className="mt-5 space-y-4">
              <div role="group" aria-label="Altura de la nota de referencia" className="grid grid-cols-3 gap-2">
                {REGISTERS.map((register) => <button key={register.octave} type="button" aria-pressed={octave === register.octave} onClick={() => setOctave(register.octave)} className={cn(choice, "min-h-11", octave === register.octave ? chosen : unchosen)}>{register.label}</button>)}
              </div>
              <button type="button" onClick={() => playReference(targetMidi)} className="w-full rounded-2xl border border-cyan-200/40 px-4 py-3 text-sm font-medium text-cyan-100 hover:bg-cyan-300/10">Escuchar {noteName(targetMidi)}</button>
              {status === "listening" ? (
                <div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Tiempo sostenido" aria-valuemin={0} aria-valuemax={100} aria-valuenow={achieved ? 100 : Math.round(Math.min(1, snapshot.heldMs / HOLD_GOAL_MS) * 100)}>
                    <div className="h-full bg-emerald-300" style={{ width: `${achieved ? 100 : Math.min(100, (snapshot.heldMs / HOLD_GOAL_MS) * 100)}%` }} />
                  </div>
                  <p role="status" className="mt-2 text-sm text-white/75">{achieved ? `Lograste sostener ${className(targetMidi)}. Prueba con otra nota.` : "Sostenla afinada hasta llenar la barra."}</p>
                </div>
              ) : <p className="text-sm leading-6 text-white/65">Sin micrófono también puedes escuchar la nota e imitarla de oído.</p>}
            </div>
          </>}

          <h2 className={cn("text-sm font-medium", targetMidi !== null && "mt-6")}>Para una lectura más limpia</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-white/65">
            <li>Canta a un palmo del micrófono.</li>
            <li>Un ventilador se filtra bien; la música u otra persona cantando cerca pueden confundirlo.</li>
            <li>Si cambias de lugar, vuelve a medir el ruido.</li>
          </ul>
        </section>
      </div>
    </main>
  );
}
