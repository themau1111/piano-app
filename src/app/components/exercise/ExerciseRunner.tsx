"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as Tone from "tone";
import {
  attemptExerciseRun,
  getExerciseRun,
  replayExerciseRun,
  revealExerciseRun,
  startExercise,
  nextPracticeSessionRun,
  startPracticeSession,
  timeoutExerciseRun,
} from "@/lib/api/api";
import type {
  ExerciseAttemptAnswer,
  ExerciseDetail,
  ExerciseRunSnapshot,
} from "@/lib/exercises/contracts";
import { cn } from "@/lib/cn";
import { Button } from "../ui/Button";
import { SimplePiano } from "../SimplePiano";
import { StaffPrompt } from "./StaffPrompt";
import { writeLocalStats } from "@/lib/progress-local";
import { useAuth } from "@/lib/auth-store";
import { useKeyboardPreferences } from "@/app/hooks/useKeyboardPreferences";
import { KeyboardControls } from "@/app/components/keyboard/KeyboardControls";
import { KeyboardScroller } from "@/app/components/keyboard/KeyboardScroller";
import { displayExerciseTitle } from "@/lib/exercises/display";
import { earTypeTitles, formatProgression, isEarTypeConfig, scaleTypeNames, soundTypeName, typeOptionLabel } from "@/lib/exercises/sound-types";
import { useNotationLocale } from "@/app/hooks/useNotationLocale";
import { formatChord, formatNote, formatPromptText, type NotationLocale } from "@/lib/notation";

const METRONOME_TEMPO_KEY = "musicaula:metronome-tempo";

function midiToLabel(midi: number) {
  return Tone.Frequency(midi, "midi").toNote();
}

function normalizeSelection(selection: Set<number>) {
  return Array.from(selection).sort((left, right) => left - right);
}

const intervalSemitones: Record<string, number> = { m2: 1, M2: 2, m3: 3, M3: 4, P4: 5, TT: 6, P5: 7, m6: 8, M6: 9, m7: 10, M7: 11, P8: 12 };

const intervalNames: Record<string, string> = { m2: "2.ª menor", M2: "2.ª mayor", m3: "3.ª menor", M3: "3.ª mayor", P4: "4.ª justa", TT: "Tritono", P5: "5.ª justa", m6: "6.ª menor", M6: "6.ª mayor", m7: "7.ª menor", M7: "7.ª mayor", P8: "Octava justa" };
const chordQualityNames: Record<string, string> = { maj: "mayores", min: "menores", dim: "disminuidos", aug: "aumentados", "7": "séptima", maj7: "séptima mayor", m7: "séptima menor" };

function practiceConfigurationSummary(kind: ExerciseDetail["kind"], config: Record<string, unknown> | undefined, locale: NotationLocale) {
  const constraints = (config?.constraints ?? {}) as Record<string, unknown>;
  const list = (key: string) => Array.isArray(constraints[key]) ? constraints[key].map(String) : [];
  const direction = constraints.direction === "ascending" ? "Ascendente" : constraints.direction === "descending" ? "Descendente" : "Ascendente y descendente";

  if (isEarTypeConfig(config)) {
    return list(kind === "scale_construction" ? "modes" : "qualities").map((type) => soundTypeName(kind, type)).join(", ");
  }

  switch (kind) {
    case "ear_interval": {
      const intervals = list("intervalSet").map((value) => intervalNames[value] ?? value).join(", ");
      return `${direction}${intervals ? ` · ${intervals}` : ""}`;
    }
    case "melodic_direction":
      return direction;
    case "scale_construction": {
      const roots = list("roots").map((root) => formatNote(root, locale)).join(", ");
      const modes = list("modes").map((value) => scaleTypeNames[value] ?? value);
      return `${modes.join(", ") || "Mayor"}${roots ? ` · ${roots}` : ""}`;
    }
    case "chord_identification": {
      const roots = list("roots").map((root) => formatNote(root, locale)).join(", ");
      const qualities = list("qualities").map((value) => chordQualityNames[value] ?? value).join(", ");
      return [roots, qualities].filter(Boolean).join(" · ") || "Calidades configuradas";
    }
    case "keyboard_note": return "Una nota por vez";
    case "staff_note": return "Lectura en clave de sol";
    case "rhythm_pulse": return "Cuatro pulsos";
    case "rhythm_count": return "Figuras y silencios";
    case "melody_match": return "Lectura y escucha";
  }
}

/** Four beats, one of them empty: the student reads it before answering. */
function PulsePattern({ options, silencePosition }: { options: number[]; silencePosition: number }) {
  return (
    <div role="list" aria-label="Patrón de cuatro pulsos" className="flex gap-3">
      {options.map((position) => {
        const silent = position === silencePosition;
        return (
          <div key={position} role="listitem" className="text-center">
            <span
              role="img"
              aria-label={`Pulso ${position}: ${silent ? "vacío" : "suena"}`}
              className={cn(
                "flex h-14 w-14 items-center justify-center rounded-full border-2 text-2xl",
                silent ? "border-dashed border-white/50" : "border-cyan-200/60 bg-cyan-300/20 text-cyan-50"
              )}
            >
              {silent ? "" : "♩"}
            </span>
            <span aria-hidden="true" className="mt-1 block text-xs text-white/65">{position}</span>
          </div>
        );
      })}
    </div>
  );
}

export function ExerciseRunner({
  exercise,
  practice,
}: {
  exercise: ExerciseDetail;
  practice?: { locale: "es" | "en"; questionLimit?: number; secondsPerQuestion?: number; config?: Record<string, unknown> };
}) {
  const { mode } = useAuth();
  const { locale } = useNotationLocale();
  const sampler = useRef<Tone.Sampler | null>(null);
  const [run, setRun] = useState<ExerciseRunSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [sendError, setSendError] = useState(false);
  const [audioPlayed, setAudioPlayed] = useState(false);
  const [working, setWorking] = useState(false);
  const [active, setActive] = useState<Set<number>>(new Set());
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [intervalChoice, setIntervalChoice] = useState("");
  const [directionChoice, setDirectionChoice] = useState<"ascending" | "descending" | "">("");
  const [typeChoice, setTypeChoice] = useState("");
  const [pulseChoice, setPulseChoice] = useState<number | null>(null);
  const [beatCountChoice, setBeatCountChoice] = useState<number | null>(null);
  const [metronomeRunning, setMetronomeRunning] = useState(false);
  const [metronomeTempo, setMetronomeTempo] = useState(60);
  const [metronomeBeat, setMetronomeBeat] = useState(1);
  const [showRhythmGuide, setShowRhythmGuide] = useState(false);
  const [chordName, setChordName] = useState("");
  const [inversion, setInversion] = useState<string>("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [showKeyboardControls, setShowKeyboardControls] = useState(false);
  const [completedExercises, setCompletedExercises] = useState(0);
  const [correctExercises, setCorrectExercises] = useState(0);
  const completedRunIds = useRef<Set<string>>(new Set());
  const { preferences: keyboardPreferences, update: updateKeyboardPreferences } = useKeyboardPreferences();

  const storageKey = useMemo(() => `exercise-run:${exercise.id}`, [exercise.id]);
  const keyboardRange = useMemo<[number, number]>(() => {
    if (!run) return [48, 84];
    if (run.prompt.kind === "keyboard_note" || run.prompt.kind === "staff_note") return [60, 71];
    return [keyboardPreferences.startMidi, keyboardPreferences.startMidi + keyboardPreferences.visibleOctaves * 12 - 1];
  }, [keyboardPreferences, run]);

  useEffect(() => {
    if (!run?.feedback || run.status === "active" || !practice || completedRunIds.current.has(run.runId)) return;
    completedRunIds.current.add(run.runId);
    setCompletedExercises((value) => value + 1);
    if (run.feedback.correct) setCorrectExercises((value) => value + 1);
  }, [practice, run]);

  useEffect(() => {
    if (!sampler.current) {
      sampler.current = new Tone.Sampler({
        urls: {
          C4: "C4.mp3",
          "D#4": "Ds4.mp3",
          "F#4": "Fs4.mp3",
          A4: "A4.mp3",
        },
        release: 20,
        baseUrl: "https://tonejs.github.io/audio/salamander/",
      }).toDestination();
    }

    return () => {
      sampler.current?.dispose();
      sampler.current = null;
    };
  }, []);

  useEffect(() => {
    const storedTempo = Number(window.localStorage.getItem(METRONOME_TEMPO_KEY));
    if (storedTempo >= 40 && storedTempo <= 120 && storedTempo % 5 === 0) {
      setMetronomeTempo(storedTempo);
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(METRONOME_TEMPO_KEY, String(metronomeTempo));
  }, [metronomeTempo]);

  const playEvents = useCallback(async (events?: Array<{ midi: number; atMs: number; durationMs: number }>) => {
    if (!events?.length || !sampler.current) throw new Error("No hay audio para reproducir");
    await Tone.start();
    await Tone.loaded();
    if (Tone.getContext().state !== "running") throw new Error("El navegador no habilitó el audio");
    const now = Tone.now();
    events.forEach((event) => {
      sampler.current?.triggerAttackRelease(
        midiToLabel(event.midi),
        event.durationMs / 1000,
        now + event.atMs / 1000
      );
    });
    setAudioPlayed(true);
  }, []);

  const autoReplay = useCallback((snapshot: ExerciseRunSnapshot) => {
    // A fresh page may need a user gesture to unlock audio. Never make
    // loading the exercise depend on that gesture or on external samples.
    if (snapshot.presentation.autoReplay && snapshot.presentation.playback?.length) {
      void playEvents(snapshot.presentation.playback).catch(() => {
        setAudioError(true);
        setAudioPlayed(false);
      });
    }
  }, [playEvents]);

  const clearAnswer = useCallback(() => {
    setSelected(new Set());
    setActive(new Set());
    setIntervalChoice("");
    setDirectionChoice("");
    setPulseChoice(null);
    setTypeChoice("");
    setBeatCountChoice(null);
    setShowRhythmGuide(false);
    setChordName("");
    setInversion("");
    setSendError(false);
  }, []);

  const hydrateRun = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    setAudioError(false);
    try {
      const storedRunId = !practice && typeof window !== "undefined" ? localStorage.getItem(storageKey) : null;
      if (storedRunId) {
        // A run kept in this device may no longer exist: start a new one instead.
        const existing = await getExerciseRun(storedRunId).catch(() => null);
        if (existing?.exercise.id === exercise.id) {
          setRun(existing);
          clearAnswer();
          autoReplay(existing);
          return;
        }
      }

      const startedResponse = practice
        ? await startPracticeSession({ exerciseId: exercise.id, locale: practice.locale, questionLimit: practice.questionLimit, secondsPerQuestion: practice.secondsPerQuestion, config: practice.config })
        : null;
      const started = startedResponse?.run ?? await startExercise(exercise.id);
      if (startedResponse) setSessionId(startedResponse.session.id);
      if (!practice && typeof window !== "undefined") {
        localStorage.setItem(storageKey, started.runId);
      }
      setRun(started);
      clearAnswer();
      autoReplay(started);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [exercise.id, autoReplay, clearAnswer, storageKey, practice]);

  useEffect(() => {
    void hydrateRun();
  }, [hydrateRun]);

  useEffect(() => {
    if (!run || practice) return;
    if (typeof window !== "undefined") {
      localStorage.setItem(storageKey, run.runId);
    }
  }, [run, storageKey, practice]);

  useEffect(() => {
    if (!run?.questionExpiresAt) { setSecondsLeft(null); return; }
    const tick = () => setSecondsLeft(Math.max(0, Math.ceil((Date.parse(run.questionExpiresAt!) - Date.now()) / 1000)));
    tick();
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [run?.questionExpiresAt]);

  useEffect(() => {
    if (secondsLeft !== 0 || !run || run.status !== "active") return;
    void timeoutExerciseRun(run.runId).then((result) => setRun(result.run)).catch(() => setLoadError(true));
  }, [run, secondsLeft]);

  const hasRhythmPrompt = run?.prompt.kind === "rhythm_pulse" || run?.prompt.kind === "rhythm_count";

  useEffect(() => {
    if (!metronomeRunning || !hasRhythmPrompt) return;
    const metronome = new Tone.Synth({ volume: -6 }).toDestination();
    void Tone.start().then(() => metronome.triggerAttackRelease("C6", "32n")).catch(() => setAudioError(true));
    const interval = window.setInterval(() => {
      setMetronomeBeat((beat) => {
        metronome.triggerAttackRelease(beat === 1 ? "C6" : "C5", "32n");
        return (beat % 4) + 1;
      });
    }, 60_000 / metronomeTempo);
    return () => { window.clearInterval(interval); metronome.dispose(); };
  }, [hasRhythmPrompt, metronomeRunning, metronomeTempo]);

  useEffect(() => {
    if (!hasRhythmPrompt) setMetronomeRunning(false);
  }, [hasRhythmPrompt]);

  async function submitAnswer(answer: ExerciseAttemptAnswer) {
    if (!run) return;
    setWorking(true);
    setSendError(false);
    try {
      const res = await attemptExerciseRun(run.runId, answer);
      setRun(res.run);
      if (mode === "guest") {
        writeLocalStats(exercise.id, res.run.feedback?.correct ?? res.ok, practice ? undefined : exercise.config.mastery);
      }
    } catch {
      setSendError(true);
    } finally {
      setWorking(false);
    }
  }

  async function handleReplay() {
    if (!run) return;
    setWorking(true);
    setAudioError(false);
    try {
      // Unlock audio directly from the button gesture, before the HTTP call.
      await Tone.start();
      // Playback is already included in the exercise snapshot. Avoid an API
      // round trip here so the first tap on iOS immediately unlocks and plays it.
      const playback = run.presentation.playback?.length
        ? run.presentation.playback
        : (await replayExerciseRun(run.runId)).playback;
      await playEvents(playback);
    } catch {
      setAudioError(true);
    } finally {
      setWorking(false);
    }
  }

  async function handleReveal() {
    if (!run) return;
    setWorking(true);
    setSendError(false);
    try {
      const res = await revealExerciseRun(run.runId);
      setRun(res.run);
      if (res.run.input.mode === "chord-builder" && res.run.feedback?.reveal?.noteLabels?.length) {
        const notes = new Set(res.run.feedback.reveal.noteLabels.map((label) => Tone.Frequency(label).toMidi()));
        setSelected(notes);
        setActive(notes);
      }
    } catch {
      setSendError(true);
    } finally {
      setWorking(false);
    }
  }

  async function handleNext() {
    if (practice && sessionId) {
      setWorking(true);
      try {
        await Tone.start();
        const next = await nextPracticeSessionRun(sessionId);
        setRun(next);
        clearAnswer();
        autoReplay(next);
      } catch {
        setLoadError(true);
      } finally {
        setWorking(false);
      }
      return;
    }
    if (typeof window !== "undefined") {
      localStorage.removeItem(storageKey);
    }
    await hydrateRun();
  }

  function onPianoDown(midi: number) {
    setActive((prev) => new Set(prev).add(midi));
  }

  function onPianoUp(midi: number) {
    const input = run?.input;

    setActive((prev) => {
      const next = new Set(prev);
      next.delete(midi);
      return next;
    });

    setSelected((prev) => {
      const next = new Set(prev);
      if (input?.mode === "single-piano") {
        return new Set([midi]);
      }

      if (next.has(midi)) next.delete(midi);
      else next.add(midi);

      const maxSelections = input?.mode === "multi-piano" || input?.mode === "chord-builder" ? input.maxSelections : 8;
      while (next.size > (maxSelections ?? 8)) {
        next.delete(Array.from(next)[0]);
      }
      return next;
    });
  }

  const canSubmitPiano =
    run &&
    (run.input.mode === "single-piano" || run.input.mode === "multi-piano" || run.input.mode === "chord-builder") &&
    normalizeSelection(selected).length >= ("minSelections" in run.input ? run.input.minSelections : 1);
  const isRunActive = run?.status === "active";

  // Fa mayor and the major scales on a flat are written with flats, not sharps.
  const usesFlats = run?.prompt.kind === "scale_construction" && /escala de (F|[A-G]b) mayor/.test(run.prompt.text);
  const writtenLabel = (midi: number) => (usesFlats ? midiToLabel(midi).replace(/^([A-G])#/, (_, letter: string) => `${letter === "G" ? "A" : String.fromCharCode(letter.charCodeAt(0) + 1)}b`) : midiToLabel(midi));
  const selectedLabels = normalizeSelection(selected).map((midi) => formatNote(writtenLabel(midi), locale));
  const scaleNoteResults = new Map((run?.feedback?.noteResults ?? []).map(({ midi, correct }) => [midi, correct]));
  const selectedStaffNotes = normalizeSelection(selected).map((midi) => ({
    midi,
    ...(usesFlats ? { label: writtenLabel(midi) } : {}),
    ...(run?.prompt.kind === "scale_construction" && scaleNoteResults.has(midi)
      ? { result: scaleNoteResults.get(midi) ? "correct" as const : "incorrect" as const }
      : {}),
  }));
  const isKeyboardNote = run?.prompt.kind === "keyboard_note";
  const keyboardTargetLabel = run?.prompt.kind === "keyboard_note" ? formatNote(run.prompt.targetLabel.replace(/[0-9-]/g, ""), locale) : null;
  const showSelectionOnStaff = run?.prompt.kind === "scale_construction" || run?.prompt.kind === "chord_identification" || isKeyboardNote;
  const displayedStaffNotes = isKeyboardNote && selectedStaffNotes.length ? selectedStaffNotes.slice(-1) : selectedStaffNotes;
  const directionalStaffNotes = (() => {
    if (!run || (run.prompt.kind !== "ear_interval" && run.prompt.kind !== "melodic_direction") || !run.presentation.staffNotes?.length) return null;
    const [first, correctSecond] = run.presentation.staffNotes;
    const selectedDirection = run.prompt.kind === "ear_interval" ? intervalChoice : directionChoice;
    if (!first || !correctSecond || !selectedDirection) return run.feedback ? run.presentation.staffNotes : [first];
    const semitones = run.prompt.kind === "ear_interval"
      ? intervalSemitones[intervalChoice] ?? 0
      : Math.abs(correctSecond.midi - first.midi);
    const direction = correctSecond.midi >= first.midi ? 1 : -1;
    const selectedDirectionSign = selectedDirection === "ascending" ? 1 : -1;
    return [first, { midi: first.midi + (run.prompt.kind === "ear_interval" ? direction * semitones : selectedDirectionSign * semitones) }];
  })();
  const attemptsLabel = (run?.attemptsLeft ?? 0) >= 2_147_483_647 ? "Sin límite" : String(run?.attemptsLeft ?? 0);
  const requiresChordName = run?.prompt.kind === "chord_identification" && run.prompt.requireName;
  const isEarType = run?.input.mode === "type-options";
  const rawRevealLabel = run?.feedback?.reveal?.label;
  const revealLabel = isEarType && run?.prompt.kind === "scale_construction" && rawRevealLabel
    ? rawRevealLabel.replace(/^[A-G][#b]?/, (root) => formatNote(root, locale))
    : run?.prompt.kind === "chord_identification" && rawRevealLabel
    ? rawRevealLabel.includes("-") ? formatProgression(rawRevealLabel, locale) : formatChord(rawRevealLabel, locale, requiresChordName)
    : rawRevealLabel?.split(" - ").map((label) => formatNote(label, locale)).join(" - ");
  // The run carries the chord's notes from the start: draw them only once it is
  // resolved. Until then the staff shows what the student has selected.
  // Here the written melody is the question, so it is visible from the start.
  const isMelody = run?.prompt.kind === "melody_match";
  const isChord = run?.prompt.kind === "chord_identification";
  const chordResolved = run?.status === "solved" || run?.status === "revealed" || (isEarType && run?.status === "exhausted") || Boolean(run?.feedback?.reveal);
  const promptStaffNotes = (isChord || isEarType) && !isMelody && !chordResolved ? undefined : run?.presentation.staffNotes;
  const staffHidden = (practice?.config?.presentation as { showStaff?: boolean } | undefined)?.showStaff === false;
  const nextStep = run?.feedback?.nextStep
    ? `Paso siguiente: ${run.feedback.nextStep}`
    : run?.feedback &&
        !run.feedback.correct &&
        !run.feedback.reveal &&
        run.exercise.kind === "melodic_direction"
      ? "Paso siguiente: reproduce el par y compara sólo la altura del segundo sonido con la del primero."
      : null;

  if (loadError) {
    return (
      <div role="alert" className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-6 text-white/80">
        <p>No se pudo cargar la práctica. Intenta de nuevo.</p>
        <Button onClick={() => void hydrateRun()}>Reintentar</Button>
      </div>
    );
  }

  if (loading || !run) {
    return <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-white/80">Cargando ejercicio…</div>;
  }

  const practiceFinished = Boolean(practice && practice.questionLimit && completedExercises >= practice.questionLimit && run.status !== "active");
  if (practiceFinished) {
    return <section className="mx-auto max-w-2xl rounded-3xl border border-cyan-200/20 bg-[linear-gradient(180deg,rgba(16,27,51,0.95),rgba(7,13,26,0.95))] p-7 text-white"><p className="text-xs uppercase tracking-[.2em] text-cyan-200/70">Sesión terminada</p><h1 className="mt-2 text-3xl font-semibold">Terminaste tus {completedExercises} ejercicios.</h1><p className="mt-3 text-white/70">Respuestas correctas: {correctExercises} de {completedExercises}. Puedes seguir practicando con otra configuración.</p><div className="mt-6 flex flex-wrap gap-3"><Button onClick={() => window.location.assign("/practice")}>Volver a ejercicios</Button><Button variant="outline" onClick={() => window.location.reload()}>Repetir configuración</Button></div></section>;
  }

  return (
    <section className="space-y-5 rounded-3xl border border-white/10 bg-[linear-gradient(180deg,rgba(16,27,51,0.95),rgba(7,13,26,0.95))] p-5 text-white shadow-2xl">
      {audioError && <p role="alert" className="text-sm text-amber-200">No se pudo iniciar el audio. Toca «Reproducir» para volver a intentarlo.</p>}
      <header className={cn("grid gap-3", isKeyboardNote ? "sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center" : "sm:flex sm:items-start sm:justify-between")}>
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-cyan-300/70">{practice ? "Práctica libre" : "Reto guiado"}</p>
          <h1 className="text-2xl font-semibold">{(isEarType && earTypeTitles[run.exercise.kind]) || displayExerciseTitle(run.exercise.kind, run.exercise.title)}</h1>
          {!isKeyboardNote && <p className="mt-2 text-sm text-white/70">{formatPromptText(run.prompt.text, locale, requiresChordName)}</p>}
          <p className="mt-1 text-xs text-white/65">
            {practice ? practiceConfigurationSummary(run.exercise.kind, practice.config, locale) : mode === "guest" ? "Tu avance se guarda en este dispositivo." : "Tu avance se guarda en tu perfil."}
          </p>
        </div>
        {keyboardTargetLabel && <div className="text-center"><p className="text-xs uppercase tracking-[0.16em] text-cyan-100/70">Nota solicitada</p><p className="mt-1 text-5xl font-semibold leading-none text-cyan-50">{keyboardTargetLabel}</p></div>}
        <div className={cn("flex flex-wrap gap-3", isKeyboardNote && "sm:justify-self-end")}>
          {secondsLeft != null && <div className="rounded-2xl border border-amber-200/30 bg-amber-300/10 px-4 py-3 text-sm text-amber-50">{secondsLeft}s por responder</div>}
          {practice?.questionLimit && <div className="space-y-1 rounded-2xl border border-cyan-200/25 bg-cyan-300/10 px-4 py-3 text-sm text-cyan-50"><div>Ejercicio {Math.min(completedExercises + 1, practice.questionLimit)} de {practice.questionLimit}</div><div className="text-xs text-cyan-50/75">Intentos restantes: {attemptsLabel}</div></div>}
        </div>
      </header>

      <div className="space-y-3 rounded-2xl border border-white/10 bg-black/20 p-4">
        <p className="text-sm text-white/80">{run.presentation.instructions}</p>
        {promptStaffNotes?.length ? (
          <StaffPrompt notes={directionalStaffNotes ?? promptStaffNotes} clef={run.presentation.clef ?? "treble"} separateNotes={run.prompt.kind === "ear_interval" || run.prompt.kind === "melodic_direction" || run.prompt.kind === "scale_construction" || isMelody} variant={run.feedback && !isMelody ? (run.feedback.correct || run.status === "revealed" || isChord || isEarType ? "selected" : "incorrect") : "default"} onPlay={(notes) => { void playEvents(notes.map((note, index) => ({ midi: note.midi, atMs: index * 550, durationMs: 500 }))).catch(() => setAudioError(true)); }} />
        ) : showSelectionOnStaff && !staffHidden && displayedStaffNotes.length ? (
          <StaffPrompt notes={displayedStaffNotes} clef="treble" separateNotes={run.prompt.kind === "scale_construction"} variant={run.prompt.kind === "scale_construction" ? "default" : !run.feedback ? "default" : run.feedback && !run.feedback.correct ? "incorrect" : "selected"} onPlay={(notes) => { void playEvents(notes.map((note) => ({ midi: note.midi, atMs: 0, durationMs: 900 }))).catch(() => setAudioError(true)); }} />
        ) : null}
        {run.prompt.kind === "rhythm_pulse" && <PulsePattern options={run.prompt.options} silencePosition={run.prompt.silencePosition} />}
      </div>

      {hasRhythmPrompt && (
        <aside className="space-y-3 rounded-2xl border border-cyan-200/20 bg-cyan-300/5 p-4" aria-label="Metrónomo opcional">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-medium text-cyan-50">Metrónomo opcional</p>
              <p className="text-sm text-white/65">Suena y se ilumina en cada pulso. No evalúa tu tempo ni tu interpretación.</p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setMetronomeBeat(1);
                setMetronomeRunning((running) => !running);
              }}
              aria-pressed={metronomeRunning}
            >
              {metronomeRunning ? "Detener pulso" : "Iniciar pulso"}
            </Button>
          </div>
          <label className="flex items-center gap-3 text-sm text-white/75">
            <span>Tempo: {metronomeTempo} bpm</span>
            <input
              type="range"
              min="40"
              max="120"
              step="5"
              value={metronomeTempo}
              onChange={(event) => setMetronomeTempo(Number(event.target.value))}
              className="accent-cyan-300"
              aria-label="Tempo del metrónomo"
            />
          </label>
          <div className="flex gap-2" role="img" aria-label={`Pulso visual: tiempo ${metronomeBeat} de 4`}>
            {[1, 2, 3, 4].map((beat) => (
              <span
                key={beat}
                className={cn(
                  "h-4 w-4 rounded-full border transition-colors",
                  metronomeRunning && metronomeBeat === beat
                    ? "border-cyan-100 bg-cyan-200 shadow-[0_0_14px_rgba(103,232,249,0.9)]"
                    : "border-cyan-100/30 bg-white/10",
                )}
              />
            ))}
          </div>
        </aside>
      )}

      {run.input.mode === "interval-options" && (
        <div className="grid gap-2 sm:grid-cols-3">
          {run.input.options.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => {
                setIntervalChoice(option);
                void submitAnswer({ interval: option });
              }}
              disabled={working || !isRunActive}
              className={cn(
                "rounded-2xl border px-4 py-3 text-sm transition",
                intervalChoice === option ? "border-cyan-300 bg-cyan-300/10 text-cyan-100" : "border-white/10 bg-white/5 hover:bg-white/10"
              )}
            >
              {locale === "es" ? intervalNames[option] ?? option : option}
            </button>
          ))}
        </div>
      )}

      {run.input.mode === "choice-options" && (
        <div className="grid gap-2 sm:grid-cols-2">
          {run.input.options.map((option) => {
            const label = option === "ascending" ? "Asciende" : "Desciende";
            return (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setDirectionChoice(option);
                  void submitAnswer({ direction: option });
                }}
                disabled={working || !isRunActive}
                className={cn(
                  "rounded-2xl border px-4 py-3 text-sm transition",
                  directionChoice === option
                    ? "border-cyan-300 bg-cyan-300/10 text-cyan-100"
                    : "border-white/10 bg-white/5 hover:bg-white/10"
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {run.input.mode === "type-options" && (
        <div role="group" aria-label="Tipos para elegir" className="grid gap-2 sm:grid-cols-2">
          {run.input.options.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => {
                setTypeChoice(option);
                void submitAnswer({ soundType: option });
              }}
              disabled={working || !isRunActive}
              aria-pressed={typeChoice === option}
              className={cn(
                "rounded-2xl border px-4 py-3 text-sm transition",
                typeChoice === option ? "border-cyan-300 bg-cyan-300/10 text-cyan-100" : "border-white/10 bg-white/5 hover:bg-white/10"
              )}
            >
              {typeOptionLabel(run.exercise.kind, option, locale)}
            </button>
          ))}
        </div>
      )}

      {run.input.mode === "rhythm-options" && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {run.input.options.map((position) => (
              <button key={position} type="button" onClick={() => { setPulseChoice(position); submitAnswer({ pulsePosition: position }); }} disabled={working || !isRunActive} className={cn("rounded-xl border px-3 py-2 text-sm", pulseChoice === position ? "border-cyan-300 bg-cyan-300/10 text-cyan-100" : "border-white/10 bg-white/5 hover:bg-white/10")}>Pulso {position}</button>
            ))}
          </div>
          <p className="text-sm text-white/65">Elige el pulso donde no suena nada. Esta actividad no mide tu tempo.</p>
        </div>
      )}

      {run.input.mode === "rhythm-count-options" && run.prompt.kind === "rhythm_count" && (
        <div className="space-y-3">
          <div role="list" className="flex flex-wrap gap-3" aria-label="Patrón rítmico escrito">
            {run.prompt.symbols.map((symbol, index) => {
              const label = symbol === "half" ? "blanca, dos pulsos" : symbol === "whole" ? "redonda, cuatro pulsos" : symbol === "rest-quarter" ? "silencio de negra, un pulso" : symbol === "eighths" ? "dos corcheas, un pulso" : "negra, un pulso";
              const glyph = symbol === "half" ? "𝅗𝅥" : symbol === "whole" ? "𝅝" : symbol === "rest-quarter" ? "𝄽" : symbol === "eighths" ? "♫" : "♩";
              return <div role="listitem" key={`${symbol}-${index}`} className="flex h-14 min-w-12 items-center justify-center rounded-xl border border-cyan-200/40 bg-cyan-300/10 px-3 text-3xl text-cyan-50"><span role="img" aria-label={label}>{glyph}</span></div>;
            })}
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setShowRhythmGuide((shown) => !shown)}
            aria-expanded={showRhythmGuide}
          >
            {showRhythmGuide ? "Ocultar guía de conteo" : "Ver guía de conteo"}
          </Button>
          {showRhythmGuide && (
            <div className="rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white/75">
              <p>Cuenta una figura a la vez y suma al final:</p>
              <ol className="mt-2 flex flex-wrap gap-2" aria-label="Guía de duración por figura">
                {run.prompt.symbols.map((symbol, index) => {
                  const beats = symbol === "half" ? 2 : symbol === "whole" ? 4 : 1;
                  const name = symbol === "half" ? "Blanca" : symbol === "whole" ? "Redonda" : symbol === "rest-quarter" ? "Silencio de negra" : symbol === "eighths" ? "Dos corcheas" : "Negra";
                  return <li key={`guide-${symbol}-${index}`} className="rounded-lg bg-white/10 px-2 py-1">{name}: {beats} {beats === 1 ? "pulso" : "pulsos"}</li>;
                })}
              </ol>
            </div>
          )}
          <div className="grid grid-cols-3 gap-2">
            {run.input.options.map((count) => <button key={count} type="button" onClick={() => { setBeatCountChoice(count); submitAnswer({ beatCount: count }); }} disabled={working || !isRunActive} className={cn("rounded-xl border px-3 py-2 text-sm", beatCountChoice === count ? "border-cyan-300 bg-cyan-300/10 text-cyan-100" : "border-white/10 bg-white/5 hover:bg-white/10")}>{count} pulsos</button>)}
          </div>
          <p className="text-sm text-white/65">Reconoce la duración escrita. Esta actividad no mide tempo ni cómo la interpretas.</p>
        </div>
      )}

      {(run.input.mode === "single-piano" || run.input.mode === "multi-piano" || run.input.mode === "chord-builder") && (
        <div className="space-y-4 rounded-2xl border border-white/10 bg-black/20 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-white/70">
            {!isKeyboardNote && <span>Selección: {selectedLabels.join(", ") || "ninguna"}</span>}
            <button type="button" onClick={() => setShowKeyboardControls((shown) => !shown)} className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 text-xl hover:bg-white/10" aria-label="Opciones de teclado">⚙</button>
          </div>
          {showKeyboardControls && <KeyboardControls preferences={keyboardPreferences} onChange={updateKeyboardPreferences} />}
          <KeyboardScroller range={keyboardRange} className="h-44 sm:h-52">
            <SimplePiano active={active} selected={selected} onKeyDown={onPianoDown} onKeyUp={onPianoUp} range={keyboardRange} showLabels={isKeyboardNote ? false : keyboardPreferences.showLabels} />
          </KeyboardScroller>
        </div>
      )}

      {run.input.mode === "chord-builder" && (
        <div className="grid gap-3 sm:grid-cols-3">
          {run.input.requireName && (
            <label className="space-y-1 text-sm">
              <span className="text-white/70">Nombre del acorde</span>
              <input
                value={chordName}
                onChange={(event) => setChordName(event.target.value)}
                className="h-11 w-full rounded-2xl border border-white/10 bg-white/5 px-3 outline-none focus:ring-2 focus:ring-cyan-300/40"
                placeholder="Cmaj7, F#m7…"
              />
            </label>
          )}
          {run.input.requireInversion && (
            <label className="space-y-1 text-sm">
              <span className="text-white/70">Inversión</span>
              <select
                value={inversion}
                onChange={(event) => setInversion(event.target.value)}
                className="h-11 w-full rounded-2xl border border-white/10 bg-white/5 px-3 outline-none focus:ring-2 focus:ring-cyan-300/40"
              >
                <option value="">Selecciona…</option>
                <option value="0">Fundamental</option>
                <option value="1">1.ª inversión</option>
                <option value="2">2.ª inversión</option>
                <option value="3">3.ª inversión</option>
              </select>
            </label>
          )}
        </div>
      )}

      {sendError && <p role="alert" className="text-sm text-amber-200">No pudimos enviar tu respuesta. Revisa tu conexión y vuelve a intentarlo.</p>}
      {run.feedback && (
        <div
          role="status"
          className={cn(
            "rounded-2xl border px-4 py-3 text-sm",
            run.feedback.correct ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-100" : "border-amber-400/30 bg-amber-500/10 text-amber-50"
          )}
        >
          <div className="font-medium">{run.feedback.message}</div>
          {revealLabel && <div className="mt-1 text-white/80">Solución: {revealLabel}</div>}
          {nextStep && <p className="mt-2 leading-5 text-white/80">{nextStep}</p>}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {(run.presentation.allowReplay || (run.presentation.autoReplay && !audioPlayed && Boolean(run.presentation.playback?.length))) && (
          <Button variant="outline" onClick={handleReplay} disabled={working}>
            Reproducir
          </Button>
        )}
        {(run.input.mode === "single-piano" || run.input.mode === "multi-piano" || run.input.mode === "chord-builder") && (
          <Button
            onClick={() =>
              submitAnswer({
                selectedMidis: normalizeSelection(selected),
                chordName: chordName || undefined,
                inversion: inversion ? Number(inversion) : undefined,
              })
            }
            disabled={working || !isRunActive || !canSubmitPiano}
          >
            Enviar respuesta
          </Button>
        )}
        <Button variant="ghost" onClick={handleReveal} disabled={working || !isRunActive}>
          Ver solución
        </Button>
        <Button variant="solid" onClick={handleNext} disabled={working || Boolean(practice && run.status === "active")}>
          {practice ? `Siguiente ejercicio${practice.questionLimit ? ` · ${Math.min(completedExercises + 1, practice.questionLimit)}/${practice.questionLimit}` : ""}` : "Siguiente ejercicio"}
        </Button>
      </div>
    </section>
  );
}
