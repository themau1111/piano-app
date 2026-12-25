"use client";

import { useEffect, useRef, useState } from "react";
import { MicrophonePanel, microphoneHint } from "@/app/components/voice/MicrophonePanel";
import { RING_MS, useGuitarSound } from "@/app/hooks/useGuitarSound";
import { useVoiceTuner } from "@/app/hooks/useVoiceTuner";
import { cn } from "@/lib/cn";
import { STRINGS, openString } from "@/lib/guitar/fretboard";
import type { GuitarRound } from "@/lib/guitar/lessons";
import { STRING_HOLD_MS, STRING_TUNED_CENTS, centsFromString, createStringHold, describeTuning } from "@/lib/guitar/listen";
import type { RoundProps } from "./GuitarPractice";
import { listenButton, secondaryButton } from "./styles";

const ORDER = [...STRINGS].reverse();
const GAUGE_CENTS = 50;

export function TuningPractice({ noteName, onDone, nextButton }: RoundProps<Extract<GuitarRound, { kind: "tuning" }>>) {
  const [string, setString] = useState(ORDER[0]);
  const [tuned, setTuned] = useState<number[]>([]);
  const [byEar, setByEar] = useState(false);
  const { pluck } = useGuitarSound();
  const hold = useRef(createStringHold());
  const done = tuned.length === STRINGS.length;

  const tuner = useVoiceTuner(null, (time, reading) => {
    if (done) return;
    const held = hold.current.push(time, reading && centsFromString(reading.pitch, string));
    if (held < STRING_HOLD_MS) return;
    hold.current.reset();
    const next = tuned.includes(string) ? tuned : [...tuned, string];
    setTuned(next);
    if (next.length === STRINGS.length) onDone(true);
    else setString(ORDER.find((item) => !next.includes(item))!);
  });
  useEffect(() => hold.current.reset(), [string]);

  const { reading } = tuner.snapshot;
  const last = tuned[tuned.length - 1];
  // The string that was just tuned keeps ringing for a while.
  const ringing = reading && last && last !== string && Math.abs(centsFromString(reading.pitch, last)) < 60;
  const cents = reading && !ringing && !done ? centsFromString(reading.pitch, string) : null;

  let message = `Toca la cuerda ${string} al aire y déjala sonar.`;
  if (done) message = "¡Guitarra afinada! Las seis cuerdas están en su nota.";
  else if (tuner.status === "idle") message = "Activa el micrófono y toca las cuerdas de la 6 a la 1, una a la vez.";
  else if (cents !== null) message = describeTuning(string, cents);
  else message = microphoneHint(tuner) ?? (last && last !== string ? `Cuerda ${last} afinada. Ahora toca la ${string}.` : message);

  return (
    <div>
      <div role="group" aria-label="Cuerda que vas a afinar" className="grid grid-cols-6 gap-2">
        {ORDER.map((item) => (
          <button key={item} type="button" aria-pressed={item === string} onClick={() => setString(item)}
            className={cn("min-h-14 rounded-xl border px-1 py-1.5 text-center", item === string && !done ? "border-cyan-300 bg-cyan-300/10 text-cyan-50" : tuned.includes(item) ? "border-emerald-300/50 bg-emerald-300/15 text-emerald-100" : "border-white/15 text-white/70 hover:bg-white/5")}>
            <span className="block font-medium"><span className="sr-only">Cuerda </span>{item}{tuned.includes(item) && <><span aria-hidden="true"> ✓</span><span className="sr-only">, afinada,</span></>}</span>
            <span className="block text-xs">{noteName(openString(item))}</span>
          </button>
        ))}
      </div>

      <p role="status" className="mb-3 mt-5 min-h-14 text-lg leading-7">{message}</p>

      <div aria-hidden="true" className="mb-6">
        <div className="relative h-12 rounded-xl bg-white/5">
          <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 bg-emerald-300/25" style={{ width: `${(STRING_TUNED_CENTS / GAUGE_CENTS) * 100}%` }} />
          <div className="absolute inset-y-0 left-1/2 w-px bg-emerald-200" />
          {cents !== null && (
            <div className={cn("absolute inset-y-1 w-1.5 -translate-x-1/2 rounded-full transition-[left] duration-100", Math.abs(cents) <= STRING_TUNED_CENTS ? "bg-emerald-300" : "bg-amber-300")}
              style={{ left: `${50 + (Math.max(-GAUGE_CENTS, Math.min(GAUGE_CENTS, cents)) / GAUGE_CENTS) * 48}%` }} />
          )}
        </div>
        <div className="mt-1 flex justify-between text-xs text-white/65"><span>Baja: aprieta</span><span>Alta: afloja</span></div>
      </div>

      <MicrophonePanel {...tuner} />
      <div className="mt-4 flex flex-wrap gap-3">
        {done && nextButton}
        <button type="button" onClick={() => { pluck([openString(string)]); tuner.ignoreFor(RING_MS); }} className={listenButton}>Escuchar la cuerda {string}</button>
      </div>
      <p className="mt-4 text-sm leading-6 text-white/65">El audio se analiza en tu dispositivo: no se graba ni se envía.</p>

      {!done && (
        <div className="mt-6 border-t border-white/10 pt-5">
          <h3 className="font-medium">¿Sin guitarra o sin micrófono?</h3>
          <p className="mt-1 text-sm leading-6 text-white/65">Escucha cada cuerda e iguálala de oído, o sigue con las otras lecciones: ninguna está bloqueada. Como no podemos comprobar la afinación, ésta queda «En práctica».</p>
          {byEar
            ? <p role="status" className="mt-3 text-sm text-emerald-100">Anotado. Puedes volver a afinar cuando quieras.</p>
            : <button type="button" onClick={() => { setByEar(true); onDone(false); }} className={cn(secondaryButton, "mt-3")}>Ya la afiné de oído</button>}
        </div>
      )}
    </div>
  );
}
