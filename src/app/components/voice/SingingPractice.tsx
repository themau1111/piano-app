"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PitchTrace } from "@/app/components/tuner/PitchTrace";
import { MicrophonePanel, microphoneHint } from "@/app/components/voice/MicrophonePanel";
import { useVoiceTuner } from "@/app/hooks/useVoiceTuner";
import { cn } from "@/lib/cn";
import type { VoiceReading } from "@/lib/tuner/voiceTracker";
import { describeDistance, describeRound } from "@/lib/voice/feedback";
import { ROUNDS_TO_COMPLETE, type VoiceLesson } from "@/lib/voice/lessons";
import { SequenceTracker, roundTargets, type SequenceView, type VoiceRange } from "@/lib/voice/sequence";

type SingLesson = Extract<VoiceLesson, { activity: "sing" }>;

type Props = {
  lesson: SingLesson;
  range: VoiceRange;
  completedRounds: number;
  noteName: (midi: number) => string;
  onRoundDone: () => void;
  onPracticedByEar: () => void;
};

const START: SequenceView = { index: 0, done: false, heldMs: 0, cents: null, shift: 0 };

export function SingingPractice({ lesson, range, completedRounds, noteName, onRoundDone, onPracticedByEar }: Props) {
  // Start on a different note each visit, following the rounds already sung.
  const [round, setRound] = useState(completedRounds);
  // Saving a round returns a new range object; only its limits may restart the round.
  const { low, high } = range;
  const targets = useMemo(() => roundTargets(lesson.pattern, { low, high }, round), [lesson.pattern, low, high, round]);
  const [view, setView] = useState(START);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [practicedByEar, setPracticedByEar] = useState(false);
  const tracker = useRef<SequenceTracker | null>(null);
  const playingTimer = useRef(0);

  const restart = useCallback(() => {
    tracker.current = new SequenceTracker(targets, lesson);
    setView(START);
    setFeedback(null);
  }, [targets, lesson]);
  useEffect(restart, [restart]);
  useEffect(() => () => window.clearTimeout(playingTimer.current), []);

  const names = targets.map((midi) => noteName(midi).replace(/-?\d+$/, ""));

  const onFrame = (time: number, reading: VoiceReading | null) => {
    const current = tracker.current;
    if (!current || feedback) return;
    const next = current.push(time, reading?.pitch ?? null);
    setView(next);
    if (!next.done) return;
    // Drop the tracker so that a finished round is only counted once.
    tracker.current = null;
    setFeedback(describeRound(current.entries, names, lesson.tolerance));
    onRoundDone();
  };
  const tuner = useVoiceTuner(null, onFrame);
  const { status, snapshot, playReference } = tuner;

  function listen() {
    if (!feedback) restart();
    setPlaying(true);
    window.clearTimeout(playingTimer.current);
    playingTimer.current = window.setTimeout(() => setPlaying(false), playReference(targets));
  }

  const current = view.done ? null : targets[view.index];
  const centre = (current ?? targets[targets.length - 1]) + (view.index > 0
    ? view.shift
    : snapshot.reading ? 12 * Math.round((snapshot.reading.pitch - targets[0]) / 12) : 0);
  const held = view.done ? 1 : Math.min(1, view.heldMs / lesson.holdMs);

  let message = lesson.instruction;
  if (playing) message = "Escucha…";
  else if (feedback) message = feedback;
  else if (status !== "idle") {
    message = microphoneHint(tuner)
      ?? (view.cents === null ? `Canta ${names[view.index]}` : `${names[view.index]}: ${describeDistance(view.cents, lesson.tolerance).toLowerCase()}`);
  }

  // Announce a settled message, not every movement of the voice.
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setAnnouncement(message), 700);
    return () => window.clearTimeout(timer);
  }, [message]);

  return (
    <div>
      <p className="text-sm text-white/65">
        {completedRounds >= ROUNDS_TO_COMPLETE ? "Lección completada. Puedes seguir practicando." : `Rondas logradas: ${completedRounds} de ${ROUNDS_TO_COMPLETE}`}
      </p>

      <ol aria-label="Notas de esta ronda" className="mt-4 flex flex-wrap gap-2">
        {names.map((name, i) => {
          const sung = view.done || i < view.index;
          const isCurrent = !view.done && i === view.index;
          return (
            <li key={i} aria-current={isCurrent ? "step" : undefined} className={cn("min-w-12 rounded-xl border px-3 py-2 text-center text-lg font-medium",
              sung ? "border-emerald-300/50 bg-emerald-300/15 text-emerald-100" : isCurrent ? "border-cyan-300 bg-cyan-300/10 text-cyan-50" : "border-white/15 text-white/70")}>
              {name}{sung && <span className="sr-only"> lograda</span>}
            </li>
          );
        })}
      </ol>

      <p className="mt-5 min-h-14 text-lg leading-7">{message}</p>
      <p className="sr-only" aria-live="polite">{announcement}</p>

      {(status === "listening" || view.index > 0) && (
        <div className="mt-2" aria-hidden="true">
          <div className="h-2.5 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-emerald-300" style={{ width: `${held * 100}%` }} /></div>
          <div className="mt-4"><PitchTrace trace={snapshot.trace} time={snapshot.time} centre={centre} label={noteName} tolerance={lesson.tolerance} /></div>
        </div>
      )}

      <div className="my-5 flex flex-wrap gap-3">
        {feedback && <button type="button" onClick={() => setRound(round + 1)} className="rounded-2xl bg-cyan-300 px-4 py-2.5 text-sm font-medium text-slate-950">Otra ronda</button>}
        <button type="button" onClick={listen} disabled={playing} className="rounded-2xl border border-cyan-200/40 px-4 py-2.5 text-sm font-medium text-cyan-100 hover:bg-cyan-300/10 disabled:opacity-60">
          {names.length === 1 ? "Escuchar la nota" : "Escuchar las notas"}
        </button>
        {!feedback && view.index > 0 && <button type="button" onClick={restart} className="rounded-2xl px-3 py-2.5 text-sm text-white/75 hover:bg-white/10">Empezar la ronda de nuevo</button>}
      </div>

      <MicrophonePanel {...tuner} />

      {status === "idle" && (
        <div className="mt-6 border-t border-white/10 pt-5">
          <h3 className="font-medium">¿Sin micrófono?</h3>
          <p className="mt-1 text-sm leading-6 text-white/65">Escucha e imita de oído. No podemos comprobarlo, así que la lección queda «En práctica».</p>
          {practicedByEar
            ? <p role="status" className="mt-3 text-sm text-emerald-100">Anotado. Prueba ahora con otras notas.</p>
            : null}
          <button type="button" onClick={() => { onPracticedByEar(); setPracticedByEar(true); setRound(round + 1); }} className="mt-3 rounded-2xl border border-white/20 px-4 py-2.5 text-sm hover:bg-white/10">Ya la practiqué de oído</button>
        </div>
      )}
    </div>
  );
}
