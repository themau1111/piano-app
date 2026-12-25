import type { useVoiceTuner } from "@/app/hooks/useVoiceTuner";

type Tuner = Pick<ReturnType<typeof useVoiceTuner>, "status" | "error" | "heardNoteInSilence" | "snapshot" | "start" | "stop" | "measureNoise">;

/** Hint for the moments when the student cannot sing yet, or is not heard. */
export function microphoneHint({ status, snapshot }: Pick<Tuner, "status" | "snapshot">) {
  if (status === "requesting") return "Permite el uso del micrófono en tu navegador.";
  if (status === "calibrating") return "Guarda silencio un momento: estoy midiendo el ruido de fondo.";
  if (status === "listening" && snapshot.unclearMs > 3000) return "Oigo sonido, pero ninguna nota clara. Acércate al micrófono o vuelve a medir el ruido.";
  return null;
}

/** Microphone controls and warnings shared by the voice lessons. */
export function MicrophonePanel({ status, error, heardNoteInSilence, start, stop, measureNoise }: Tuner) {
  const isOn = status === "calibrating" || status === "listening";
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        {isOn ? (
          <>
            <button type="button" onClick={stop} className="rounded-2xl border border-white/20 px-4 py-2.5 text-sm font-medium hover:bg-white/10">Apagar micrófono</button>
            <button type="button" onClick={measureNoise} disabled={status === "calibrating"} className="rounded-2xl px-3 py-2.5 text-sm text-white/75 hover:bg-white/10 disabled:opacity-50">Volver a medir el ruido</button>
          </>
        ) : (
          <button type="button" onClick={() => void start()} disabled={status === "requesting"} className="rounded-2xl bg-cyan-300 px-5 py-3 text-sm font-medium text-slate-950 disabled:opacity-60">Activar micrófono</button>
        )}
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl border border-rose-300/30 bg-rose-300/10 px-4 py-3 text-sm text-rose-100">{error}</p>}
      {heardNoteInSilence && isOn && (
        <p role="status" className="mt-4 rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
          Escuché una nota mientras medía el silencio, así que no estoy filtrando el ruido. Pulsa «Volver a medir el ruido» sin cantar ni tocar.
        </p>
      )}
    </div>
  );
}
