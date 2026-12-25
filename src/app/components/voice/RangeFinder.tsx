"use client";

import { useCallback, useRef, useState } from "react";
import { MicrophonePanel, microphoneHint } from "@/app/components/voice/MicrophonePanel";
import { RangePresets } from "@/app/components/voice/RangePresets";
import { useVoiceTuner } from "@/app/hooks/useVoiceTuner";
import type { VoiceReading } from "@/lib/tuner/voiceTracker";
import { ExtremeNoteFinder, MIN_RANGE_SEMITONES, type VoiceRange } from "@/lib/voice/sequence";

type Props = {
  range: VoiceRange | null;
  noteName: (midi: number) => string;
  onSave: (range: VoiceRange, sung: boolean) => void;
};

export function RangeFinder({ range, noteName, onSave }: Props) {
  const [side, setSide] = useState<"low" | "high">("low");
  const [low, setLow] = useState<number | null>(null);
  const [best, setBest] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const finder = useRef(new ExtremeNoteFinder("low"));

  const onFrame = useCallback((time: number, reading: VoiceReading | null) => {
    setBest(finder.current.push(time, reading?.pitch ?? null));
  }, []);
  const tuner = useVoiceTuner(null, onFrame);
  const { snapshot, status } = tuner;

  function search(next: "low" | "high") {
    finder.current = new ExtremeNoteFinder(next);
    setSide(next);
    setBest(null);
    setSaved(false);
  }

  const tooNarrow = side === "high" && low !== null && best !== null && best - low < MIN_RANGE_SEMITONES;

  function confirm() {
    if (best === null) return;
    if (side === "low") {
      setLow(best);
      search("high");
      return;
    }
    if (low === null || tooNarrow) return;
    onSave({ low, high: best }, true);
    setSaved(true);
    tuner.stop();
  }

  const task = side === "low"
    ? "Canta «aaa» y baja despacio, nota por nota, mientras te quede cómodo. Detente un segundo en la más grave."
    : "Ahora sube despacio, nota por nota, sin apretar la garganta. Detente un segundo en la más aguda.";

  return (
    <div>
      {range && (saved || status === "idle") && (
        <p role="status" className="mb-5 rounded-xl border border-emerald-300/30 bg-emerald-300/10 px-4 py-3 text-sm text-emerald-50">
          Tu rango guardado va de {noteName(range.low)} a {noteName(range.high)}. Puedes medirlo otra vez cuando quieras.
        </p>
      )}

      {status === "idle" ? (
        <p className="mb-4 leading-7 text-white/80">Activa el micrófono: primero buscaremos tu nota grave y después la aguda.</p>
      ) : (
        <div className="mb-5">
          <h3 className="font-medium">{side === "low" ? "1. Tu nota grave" : "2. Tu nota aguda"}</h3>
          <p className="mt-2 leading-7 text-white/80">{microphoneHint(tuner) ?? task}</p>
          <dl className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-white/5 p-4">
              <dt className="text-sm text-white/65">Cantas ahora</dt>
              <dd className="mt-1 text-3xl font-semibold">{snapshot.reading ? noteName(snapshot.reading.midi) : "…"}</dd>
            </div>
            <div className="rounded-xl bg-white/5 p-4">
              <dt className="text-sm text-white/65">{side === "low" ? "La más grave" : "La más aguda"}</dt>
              <dd className="mt-1 text-3xl font-semibold text-cyan-200" aria-live="polite">{best === null ? "…" : noteName(best)}</dd>
            </div>
          </dl>
          {tooNarrow && low !== null && (
            <p className="mt-3 text-sm leading-6 text-amber-100">
              Desde {noteName(low)} todavía hay poco espacio para las melodías. Sube un poco más, al menos hasta {noteName(low + MIN_RANGE_SEMITONES)}, o busca de nuevo tu nota grave.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={confirm} disabled={best === null || tooNarrow} className="rounded-2xl bg-cyan-300 px-4 py-2.5 text-sm font-medium text-slate-950 disabled:opacity-50">
              {side === "low" ? "Usar como mi nota grave" : "Guardar mi rango"}
            </button>
            <button type="button" onClick={() => search(side)} disabled={best === null} className="rounded-2xl border border-white/20 px-4 py-2.5 text-sm hover:bg-white/10 disabled:opacity-50">Buscar otra vez</button>
            {side === "high" && <button type="button" onClick={() => search("low")} className="rounded-2xl px-3 py-2.5 text-sm text-white/75 hover:bg-white/10">Volver a la nota grave</button>}
          </div>
        </div>
      )}

      <MicrophonePanel {...tuner} start={async () => { search("low"); await tuner.start(); }} />

      <div className="mt-6 border-t border-white/10 pt-5">
        <h3 className="font-medium">¿Sin micrófono?</h3>
        <p className="mt-1 text-sm leading-6 text-white/65">Elige la altura que más se parezca a tu voz. Podrás cambiarla después.</p>
        <RangePresets noteName={noteName} onChoose={(preset) => { tuner.stop(); onSave(preset, false); setSaved(true); }} />
      </div>
    </div>
  );
}
