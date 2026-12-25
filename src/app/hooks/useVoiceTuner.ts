"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PitchDetector, windowSizeFor } from "@/lib/tuner/pitchDetector";
import { HOLD_GOAL_MS, HoldCounter, VoiceTracker, centsToTarget, midiToFrequency, type VoiceReading } from "@/lib/tuner/voiceTracker";

const FRAME_MS = 25;
const RENDER_MS = 50;
const WARM_UP_MS = 400;
const CALIBRATION_MS = 1200;
export const TRACE_MS = 6000;
const REFERENCE_SECONDS = 1.6;
/** Each note when the reference is a sequence. */
const REFERENCE_STEP_SECONDS = 0.8;
/** Room echo after the reference note stops. */
const REFERENCE_TAIL_MS = 300;

export type TunerStatus = "idle" | "requesting" | "calibrating" | "listening";
export type TracePoint = { time: number; pitch: number };

type Snapshot = {
  time: number;
  reading: VoiceReading | null;
  trace: TracePoint[];
  rms: number;
  heldMs: number;
  /** Sound is present but no single note stands out. */
  unclearMs: number;
};

const EMPTY: Snapshot = { time: 0, reading: null, trace: [], rms: 0, heldMs: 0, unclearMs: 0 };

type Session = { stream: MediaStream; context: AudioContext; timer: number };

function describeError(error: unknown) {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "El navegador no tiene permiso para usar el micrófono. Actívalo en los ajustes de este sitio y vuelve a intentarlo.";
  if (name === "NotFoundError") return "No encontré ningún micrófono. Conecta uno y vuelve a intentarlo.";
  if (name === "NotReadableError") return "Otra aplicación está usando el micrófono. Ciérrala y vuelve a intentarlo.";
  return "No se pudo abrir el micrófono. Vuelve a intentarlo.";
}

/**
 * Listens to one voice. Audio is analysed in memory and never stored or sent.
 * `targetMidi` is the note being practised, or null in free mode.
 * `onFrame` receives every analysed frame, except while the reference plays.
 */
export function useVoiceTuner(targetMidi: number | null, onFrame?: (time: number, reading: VoiceReading | null) => void) {
  const [status, setStatus] = useState<TunerStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [heardNoteInSilence, setHeardNoteInSilence] = useState(false);
  const [achieved, setAchieved] = useState(false);
  const [snapshot, setSnapshot] = useState<Snapshot>(EMPTY);

  const session = useRef<Session | null>(null);
  const attempt = useRef(0);
  const recalibrate = useRef<() => void>(() => {});
  const target = useRef(targetMidi);
  const frameListener = useRef(onFrame);
  const hold = useRef(new HoldCounter());
  const mutedUntil = useRef(0);
  const referenceContext = useRef<AudioContext | null>(null);
  const stopReference = useRef<() => void>(() => {});

  useEffect(() => {
    frameListener.current = onFrame;
  }, [onFrame]);

  useEffect(() => {
    target.current = targetMidi;
    hold.current.reset();
    setAchieved(false);
  }, [targetMidi]);

  const stop = useCallback(() => {
    attempt.current += 1;
    const current = session.current;
    session.current = null;
    if (current) {
      window.clearInterval(current.timer);
      current.stream.getTracks().forEach((track) => track.stop());
      void current.context.close();
    }
    hold.current.reset();
    setSnapshot(EMPTY);
    setStatus("idle");
  }, []);

  const start = useCallback(async () => {
    stop();
    const currentAttempt = attempt.current;
    setError(null);
    setAchieved(false);
    setHeardNoteInSilence(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Este navegador no permite usar el micrófono aquí. Abre la página con https en un navegador reciente.");
      return;
    }
    setStatus("requesting");

    let stream: MediaStream | null = null;
    try {
      // Call-oriented filters treat a held note as noise and fade it out, so
      // they are turned off and the noise is removed in PitchDetector.
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
      });
      if (attempt.current !== currentAttempt) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      const context = new AudioContext();
      void context.resume();
      const size = windowSizeFor(context.sampleRate);
      const highpass = new BiquadFilterNode(context, { type: "highpass", frequency: 65 });
      const analyser = new AnalyserNode(context, { fftSize: size });
      const silent = new GainNode(context, { gain: 0 });
      // Some browsers only run nodes that reach the output, hence the mute.
      context.createMediaStreamSource(stream).connect(highpass).connect(analyser).connect(silent).connect(context.destination);

      const detector = new PitchDetector(context.sampleRate, size);
      const tracker = new VoiceTracker();
      const samples = new Float32Array(size);
      let phaseStart = performance.now();
      let calibrating = true;
      let silence: Float32Array[] = [];
      let trace: TracePoint[] = [];
      let lastRender = 0;
      let lastFrame = 0;
      let unclearSince: number | null = null;

      recalibrate.current = () => {
        // The room is already settled, so skip only the click on the button.
        phaseStart = performance.now() - WARM_UP_MS / 2;
        calibrating = true;
        silence = [];
        trace = [];
        tracker.reset();
        hold.current.reset();
        setHeardNoteInSilence(false);
        setSnapshot(EMPTY);
        setStatus("calibrating");
      };

      const finishCalibration = () => {
        detector.clearNoise();
        const voiced = silence.filter((frame) => {
          const { frequency, clarity, rms } = detector.analyze(frame);
          return frequency !== null && clarity > 0.85 && rms > 0.01;
        }).length;
        // Learning a sung note as noise would make that note inaudible.
        const heardNote = voiced > silence.length / 3;
        if (!heardNote) detector.learnNoise(silence);
        setHeardNoteInSilence(heardNote);
        silence = [];
        calibrating = false;
        setStatus("listening");
      };

      const tick = () => {
        const now = performance.now();
        if (context.state !== "running") {
          // Phones suspend audio during calls; resume when they allow it.
          void context.resume();
          phaseStart += now - (lastFrame || now);
          lastFrame = now;
          return;
        }
        const elapsed = now - (lastFrame || now);
        lastFrame = now;
        if (now < mutedUntil.current) {
          phaseStart += elapsed;
          tracker.reset();
          return;
        }
        analyser.getFloatTimeDomainData(samples);

        if (calibrating) {
          if (now - phaseStart < WARM_UP_MS) return;
          silence.push(samples.slice());
          if (now - phaseStart >= WARM_UP_MS + CALIBRATION_MS) finishCalibration();
          return;
        }

        const frame = detector.analyze(samples, tracker.lastFrequency);
        const reading = tracker.push(now, frame.frequency);
        frameListener.current?.(now, reading);
        trace = trace.filter((point) => now - point.time <= TRACE_MS);
        if (reading) trace.push({ time: now, pitch: reading.pitch });
        if (reading || !frame.aboveNoise) unclearSince = null;
        else unclearSince ??= now;

        const targetNote = target.current;
        const heldMs = targetNote === null ? 0 : hold.current.push(now, reading && centsToTarget(reading.pitch, targetNote));
        if (heldMs >= HOLD_GOAL_MS) setAchieved(true);

        if (now - lastRender < RENDER_MS) return;
        lastRender = now;
        setSnapshot({ time: now, reading, trace, rms: frame.rms, heldMs, unclearMs: unclearSince === null ? 0 : now - unclearSince });
      };

      stream.getAudioTracks()[0].addEventListener("ended", () => {
        if (attempt.current !== currentAttempt) return;
        stop();
        setError("El micrófono se desconectó. Vuelve a iniciar el afinador.");
      });
      session.current = { stream, context, timer: window.setInterval(tick, FRAME_MS) };
      setStatus("calibrating");
    } catch (cause) {
      stream?.getTracks().forEach((track) => track.stop());
      if (attempt.current !== currentAttempt) return;
      setStatus("idle");
      setError(describeError(cause));
    }
  }, [stop]);

  /** Plays one note, or several in a row. Returns how long the microphone is ignored, in ms. */
  const playReference = useCallback((notes: number | number[]) => {
    stopReference.current();
    const context = (referenceContext.current ??= new AudioContext());
    void context.resume();
    const midis = Array.isArray(notes) ? notes : [notes];
    const seconds = midis.length > 1 ? REFERENCE_STEP_SECONDS : REFERENCE_SECONDS;
    const mutedMs = midis.length * seconds * 1000 + REFERENCE_TAIL_MS;
    // The microphone would hear the reference and mark it as the student's.
    mutedUntil.current = performance.now() + mutedMs;
    setSnapshot((current) => ({ ...current, reading: null, heldMs: 0, unclearMs: 0 }));

    const output = new GainNode(context);
    output.connect(context.destination);
    // A few harmonics keep low notes audible on phone speakers.
    const wave = context.createPeriodicWave(new Float32Array(5), new Float32Array([0, 1, 0.45, 0.25, 0.12]));
    const first = context.currentTime + 0.03;
    midis.forEach((midi, i) => {
      const begin = first + i * seconds;
      const end = begin + seconds;
      const gain = new GainNode(context, { gain: 0 });
      gain.gain.setValueAtTime(0, begin);
      gain.gain.linearRampToValueAtTime(0.3, begin + 0.03);
      gain.gain.setValueAtTime(0.3, end - Math.min(0.25, seconds / 4));
      gain.gain.linearRampToValueAtTime(0, end);
      gain.connect(output);
      const oscillator = new OscillatorNode(context, { type: "custom", periodicWave: wave, frequency: midiToFrequency(midi) });
      oscillator.connect(gain);
      oscillator.start(begin);
      oscillator.stop(end);
    });
    stopReference.current = () => output.disconnect();
    return mutedMs;
  }, []);

  useEffect(() => {
    // Never keep the microphone open on a page the person cannot see.
    const onVisibility = () => {
      if (document.hidden && session.current) stop();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      stop();
      void referenceContext.current?.close();
      referenceContext.current = null;
    };
  }, [stop]);

  return {
    status, error, heardNoteInSilence, achieved, snapshot, start, stop, playReference,
    measureNoise: useCallback(() => recalibrate.current(), []),
    /** For sounds that the page plays by other means. */
    ignoreFor: useCallback((ms: number) => { mutedUntil.current = performance.now() + ms; }, []),
  };
}
