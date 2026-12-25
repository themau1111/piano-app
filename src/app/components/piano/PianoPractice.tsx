"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { useMidiKeyboard } from "@/app/hooks/useMidiKeyboard";
import { usePianoSound } from "@/app/hooks/usePianoSound";
import { cn } from "@/lib/cn";
import { bassStaffPlace, describeState } from "@/lib/piano/feedback";
import type { PianoLesson, PianoStep } from "@/lib/piano/lessons";
import { fingerFor, initialSequence, keyboardRange, reduceSequence, stepNotes, type SequenceAction, type SequenceState } from "@/lib/piano/sequence";
import { PianoKeys } from "./PianoKeys";
import { PianoScore } from "./PianoScore";

type Props = {
  lesson: PianoLesson;
  achieved: number[];
  noteName: (midi: number) => string;
  chordName: (symbol: string) => string;
  onRoundDone: (round: number, achieved: boolean) => void;
};

export function PianoPractice({ lesson, achieved, noteName, chordName, onRoundDone }: Props) {
  const [round, setRound] = useState(() => Math.max(0, lesson.rounds.findIndex((_, i) => !achieved.includes(i))));
  const { steps } = lesson.rounds[round];
  const reducer = useCallback((state: SequenceState, action: SequenceAction) => reduceSequence(steps, state, action), [steps]);
  const [state, dispatch] = useReducer(reducer, initialSequence);
  const { press, release, play } = usePianoSound();
  const [midiSound, setMidiSound] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [noSound, setNoSound] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const plainName = useCallback((midi: number) => noteName(midi).replace(/-?\d+$/, ""), [noteName]);

  const midi = useMidiKeyboard((type, note) => {
    dispatch({ type, midi: note });
    if (type === "release") release(note);
    else if (midiSound) press(note);
  });

  // Save once, when the round ends.
  const report = useRef(onRoundDone);
  useEffect(() => { report.current = onRoundDone; });
  const counts = !state.helped || Boolean(lesson.guided);
  useEffect(() => {
    if (state.done) report.current(round, counts);
  }, [state.done, round, counts]);

  function choose(next: number) {
    setRound(next);
    dispatch({ type: "restart" });
  }

  function listen() {
    const length = play(steps);
    setNoSound(length === null);
    if (length === null) return;
    setPlaying(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPlaying(false), length);
  }

  const step: PianoStep | undefined = steps[state.index];
  const pending = step ? stepNotes(step).filter((note) => !state.collected.includes(note)) : [];
  const lit = new Map((lesson.guided || state.shown) && step ? pending.map((note) => [note, fingerFor(step, note)]) : []);
  const wrong = state.last?.result === "wrong" && state.held.includes(state.last.midi) ? state.last.midi : null;
  const range = useMemo(() => keyboardRange(steps), [steps]);
  const message = describeState(lesson, steps, state, { note: plainName, chord: chordName });
  const nextRound = lesson.rounds.findIndex((_, i) => i !== round && !achieved.includes(i));

  return (
    <div>
      <div role="group" aria-label="Rondas" className="flex flex-wrap gap-2">
        {lesson.rounds.map((item, i) => (
          <button key={item.title} type="button" aria-pressed={i === round} onClick={() => choose(i)}
            className={cn("rounded-xl border px-3 py-2 text-sm", i === round ? "border-cyan-300 bg-cyan-300/10 text-cyan-50" : "border-white/15 text-white/70 hover:bg-white/5")}>
            {i + 1}. {item.title}{achieved.includes(i) && <><span aria-hidden="true" className="text-emerald-300"> ✓</span><span className="sr-only">, lograda</span></>}
          </button>
        ))}
      </div>

      <div className="mt-5"><PianoScore steps={steps} barred={lesson.barred} current={state.index} /></div>

      {lesson.reading ? (
        <p className="sr-only">
          {step?.left && `Nota ${state.index + 1} de ${steps.length}, escrita en ${bassStaffPlace[step.left[0]]} de la clave de fa.`}
        </p>
      ) : (
        <ol aria-label="Notas de la ronda" className="mt-4 flex flex-wrap gap-2">
          {steps.map((item, i) => {
            const single = !item.chord;
            return (
              <li key={i} aria-current={i === state.index ? "step" : undefined}
                className={cn("min-w-11 rounded-xl border px-2.5 py-1.5 text-center", i < state.index ? "border-emerald-300/50 bg-emerald-300/15 text-emerald-100" : i === state.index ? "border-cyan-300 bg-cyan-300/10 text-cyan-50" : "border-white/15 text-white/70")}>
                <span className="block font-medium">{item.chord ? chordName(item.chord) : stepNotes(item).map(plainName).join(" + ")}</span>
                <span className="block text-xs opacity-80">{single && stepNotes(item).length === 1 ? "dedo " : "dedos "}{stepNotes(item).map((note) => fingerFor(item, note)).join(single ? " y " : "-")}</span>
                {i < state.index && <span className="sr-only">tocada</span>}
              </li>
            );
          })}
        </ol>
      )}

      <p role="status" className="mb-3 mt-4 min-h-14 text-lg leading-7">{message}</p>

      <PianoKeys range={range} held={state.held} lit={lit} wrong={wrong} noteName={noteName} showNames={!lesson.reading}
        onPress={(note) => { press(note); dispatch({ type: "press", midi: note }); }}
        onRelease={(note) => { release(note); dispatch({ type: "release", midi: note }); }} />

      <div className="mt-5 flex flex-wrap gap-3">
        {state.done && nextRound >= 0 && <button type="button" onClick={() => choose(nextRound)} className="rounded-2xl bg-cyan-300 px-4 py-2.5 text-sm font-medium text-slate-950">Ronda {nextRound + 1}: {lesson.rounds[nextRound].title}</button>}
        <button type="button" onClick={listen} disabled={playing} className="rounded-2xl border border-cyan-200/40 px-4 py-2.5 text-sm font-medium text-cyan-100 hover:bg-cyan-300/10 disabled:opacity-60">{playing ? "Escucha…" : "Escuchar la ronda"}</button>
        {!state.done && !lesson.guided && <button type="button" onClick={() => dispatch({ type: "help" })} disabled={state.shown} className="rounded-2xl border border-white/20 px-4 py-2.5 text-sm hover:bg-white/10 disabled:opacity-60">Muéstrame la tecla</button>}
        {(state.index > 0 || state.done) && <button type="button" onClick={() => dispatch({ type: "restart" })} className="rounded-2xl px-3 py-2.5 text-sm text-white/75 hover:bg-white/10">Repetir la ronda</button>}
      </div>
      {noSound && <p role="status" className="mt-3 text-sm text-white/70">El sonido del piano todavía no está listo. Inténtalo de nuevo en unos segundos.</p>}

      <p className="mt-5 hidden text-sm leading-6 text-white/65 md:block">
        Con el teclado de la computadora: la fila de abajo, de Z a M, toca de {noteName(48)} a {noteName(59)}; en la de arriba, de Y a P, van de {noteName(60)} a {noteName(67)}.
      </p>

      <div className="mt-6 border-t border-white/10 pt-5">
        <h3 className="font-medium">¿Tienes un piano o teclado MIDI?</h3>
        {midi.status === "ready" ? (
          <>
            <p role="status" className="mt-1 text-sm leading-6 text-white/75">{midi.devices.length ? `Conectado: ${midi.devices.join(", ")}. Toca ahí las notas.` : "No encontramos ningún teclado. Conéctalo por USB y enciéndelo; aparecerá aquí."}</p>
            <label className="mt-3 flex items-center gap-2 text-sm text-white/75">
              <input type="checkbox" checked={midiSound} onChange={(event) => setMidiSound(event.target.checked)} />
              Sonar también en este dispositivo
            </label>
          </>
        ) : (
          <>
            <p className="mt-1 text-sm leading-6 text-white/65">Es opcional. Conéctalo por USB y toca las lecciones en él; sólo leemos qué teclas bajas.</p>
            {midi.status === "unsupported" && <p role="status" className="mt-2 text-sm text-amber-100">Este navegador no admite teclados MIDI. Prueba con Chrome o Edge en una computadora, o sigue con el teclado en pantalla.</p>}
            {midi.status === "denied" && <p role="status" className="mt-2 text-sm text-amber-100">El navegador no dio acceso al teclado. Puedes permitirlo en los ajustes del sitio e intentarlo de nuevo.</p>}
            <button type="button" onClick={midi.connect} disabled={midi.status === "requesting"} className="mt-3 rounded-2xl border border-white/20 px-4 py-2.5 text-sm hover:bg-white/10 disabled:opacity-60">{midi.status === "requesting" ? "Esperando permiso…" : "Conectar teclado MIDI"}</button>
          </>
        )}
      </div>
    </div>
  );
}
