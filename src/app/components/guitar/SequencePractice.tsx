"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { MicrophonePanel, microphoneHint } from "@/app/components/voice/MicrophonePanel";
import { RING_MS, useGuitarSound } from "@/app/hooks/useGuitarSound";
import { useVoiceTuner } from "@/app/hooks/useVoiceTuner";
import { cn } from "@/lib/cn";
import { positionMidi, samePosition } from "@/lib/guitar/fretboard";
import type { GuitarRound } from "@/lib/guitar/lessons";
import { NoteListener } from "@/lib/guitar/listen";
import { describeSequence, initialSequence, reduceSequence, type SequenceAction, type SequenceState } from "@/lib/guitar/sequence";
import { Fretboard } from "./Fretboard";
import { TabStaff } from "./TabStaff";
import type { RoundProps } from "./GuitarPractice";
import { listenButton, quietButton, secondaryButton } from "./styles";

const SECONDS_PER_BEAT = 0.65;

/** Notes played one by one, on the screen or on a real guitar. */
export function SequencePractice({ round, noteName, onDone, nextButton }: RoundProps<Extract<GuitarRound, { kind: "strings" | "tab" }>>) {
  const { notes, kind } = round;
  const reducer = useCallback((state: SequenceState, action: SequenceAction) => reduceSequence(notes, state, action), [notes]);
  const [state, dispatch] = useReducer(reducer, initialSequence);
  const { pluck, playSequence } = useGuitarSound();
  const [playing, setPlaying] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const listener = useRef(new NoteListener());
  const tuner = useVoiceTuner(null, (time, reading) => {
    const midi = listener.current.push(time, reading);
    if (midi !== null) dispatch({ type: "hear", midi });
  });

  const report = useRef(onDone);
  useEffect(() => { report.current = onDone; });
  useEffect(() => {
    if (state.done) report.current(!state.helped);
  }, [state.done, state.helped]);

  function listen() {
    const length = playSequence(notes.map((note) => ({ midi: positionMidi(note), beats: "beats" in note && note.beats ? note.beats : 1 })), SECONDS_PER_BEAT);
    tuner.ignoreFor(length + 300);
    setPlaying(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPlaying(false), length);
  }

  const target = state.done ? null : notes[state.index];
  const { last } = state;
  const hint = microphoneHint(tuner);

  return (
    <div>
      {kind === "tab" ? <TabStaff notes={notes} current={state.index} /> : (
        <ol aria-label="Cuerdas de la ronda" className="grid max-w-md grid-cols-6 gap-2">
          {notes.map((note, i) => (
            <li key={note.string} aria-current={i === state.index ? "step" : undefined}
              className={cn("rounded-xl border px-1 py-1.5 text-center", i < state.index ? "border-emerald-300/50 bg-emerald-300/15 text-emerald-100" : i === state.index ? "border-cyan-300 bg-cyan-300/10 text-cyan-50" : "border-white/15 text-white/70")}>
              <span className="block font-medium">{note.string}</span>
              <span className="block text-xs">{noteName(positionMidi(note))}</span>
              {i < state.index && <span className="sr-only">tocada</span>}
            </li>
          ))}
        </ol>
      )}

      <p role="status" className="mb-3 mt-4 min-h-14 text-lg leading-7">{describeSequence(kind, notes, state, noteName)}</p>

      <Fretboard
        onPress={(position) => {
          pluck([positionMidi(position)]);
          tuner.ignoreFor(RING_MS);
          dispatch({ type: "press", position });
        }}
        mark={(position) => {
          if (last && last.result !== "heard" && samePosition(last.position, position)) {
            return { text: String(position.fret), tone: last.result === "correct" ? "right" : "wrong", label: last.result === "correct" ? "correcta" : "incorrecta" };
          }
          if (state.shown && target && samePosition(target, position)) return { text: String(position.fret), tone: "lit", label: "es aquí" };
          return null;
        }}
      />

      <div className="mt-5 flex flex-wrap gap-3">
        {state.done && nextButton}
        <button type="button" onClick={listen} disabled={playing} className={listenButton}>{playing ? "Escucha…" : "Escuchar la ronda"}</button>
        {!state.done && <button type="button" onClick={() => dispatch({ type: "help" })} disabled={state.shown} className={secondaryButton}>Muéstrame el lugar</button>}
        {(state.index > 0 || state.done) && <button type="button" onClick={() => dispatch({ type: "restart" })} className={quietButton}>Repetir la ronda</button>}
      </div>

      <div className="mt-6 border-t border-white/10 pt-5">
        <h3 className="font-medium">¿Tienes una guitarra a la mano?</h3>
        <p className="mb-3 mt-1 text-sm leading-6 text-white/65">Afínala, activa el micrófono y toca ahí las notas, una por una. Reconocemos el sonido, no en qué cuerda lo tocas. El audio se analiza en tu dispositivo: no se graba ni se envía.</p>
        <MicrophonePanel {...tuner} />
        {tuner.status !== "idle" && <p role="status" className="mt-3 text-sm text-cyan-50">{hint ?? "Te escucho. Toca la nota señalada."}</p>}
      </div>
    </div>
  );
}
