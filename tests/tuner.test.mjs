import assert from "node:assert/strict";
import { test } from "node:test";
import { PitchDetector } from "../src/lib/tuner/pitchDetector.ts";
import { HoldCounter, VoiceTracker, centsToTarget, frequencyToMidi } from "../src/lib/tuner/voiceTracker.ts";
import { RATE, mix, noise, speech, voice } from "./voice-synth.mjs";

const HOP = RATE / 40;

function frames(signal, size) {
  const out = [];
  for (let i = 0; i + size <= signal.length; i += HOP) out.push(signal.subarray(i, i + size));
  return out;
}

function listen(signal, silence) {
  const detector = new PitchDetector(RATE);
  const tracker = new VoiceTracker();
  if (silence) detector.learnNoise(frames(silence, detector.size));
  return frames(signal, detector.size).map((frame, i) => tracker.push(i * 25, detector.analyze(frame, tracker.lastFrequency).frequency));
}

function assertSings(readings, hz, { shown = 0.85, tolerance = 25 } = {}) {
  const heard = readings.filter(Boolean);
  assert.ok(heard.length >= readings.length * shown, `${hz} Hz shown in ${heard.length}/${readings.length} frames`);
  for (const reading of heard) {
    const error = (reading.pitch - frequencyToMidi(hz)) * 100;
    assert.ok(Math.abs(error) <= tolerance, `${hz} Hz read as ${reading.frequency.toFixed(1)} Hz`);
  }
}

test("reads low to high voices on several vowels", () => {
  for (const hz of [82.4, 98, 165, 247, 392, 784, 1047]) {
    for (const vowel of ["a", "i", "u"]) assertSings(listen(voice(1, () => hz, { vowel })), hz, { tolerance: 3 });
  }
});

test("vibrato does not move the note", () => {
  assertSings(listen(voice(2, () => 330, { vibratoCents: 50 })), 330, { tolerance: 15 });
});

test("keeps the note over steady noise as loud as the voice", () => {
  // Equal loudness causes brief dropouts; a wrong note is never acceptable.
  for (const kind of ["fan", "white"]) {
    for (const hz of [98, 220, 440]) {
      assertSings(listen(mix(voice(1.5, () => hz), noise(kind, 1.5), 0), noise(kind, 1, 99)), hz, { shown: 0.75 });
    }
  }
});

test("keeps the note while someone talks more quietly", () => {
  for (const hz of [196, 392, 784]) assertSings(listen(mix(voice(2, () => hz), speech(2), 10)), hz);
});

test("does not invent notes from noise, knocks or silence", () => {
  for (const kind of ["fan", "white", "knocks"]) {
    assert.equal(listen(noise(kind, 2), noise(kind, 1, 99)).filter(Boolean).length, 0, kind);
  }
  assert.equal(listen(new Float64Array(RATE)).filter(Boolean).length, 0);
});

test("reports flat and sharp notes with their sign", () => {
  const readCents = (offset) => listen(voice(1, () => 440 * 2 ** (offset / 1200))).filter(Boolean).at(-1);
  assert.equal(readCents(-35).midi, 69);
  assert.ok(Math.abs(readCents(-35).cents + 35) < 3);
  assert.ok(Math.abs(readCents(35).cents - 35) < 3);
});

test("a target counts in any octave", () => {
  assert.ok(Math.abs(centsToTarget(48.1, 60) - 10) < 1e-6);
  assert.ok(Math.abs(centsToTarget(71.9, 60) + 10) < 1e-6);
  assert.ok(Math.abs(centsToTarget(62, 60) - 200) < 1e-6);
});

test("the hold survives a short slip and restarts after a long one", () => {
  const hold = new HoldCounter();
  for (let t = 1000; t <= 2000; t += 50) hold.push(t, 5);
  assert.equal(hold.push(2150, null), 1000);
  assert.equal(hold.push(2200, 0), 1200);
  assert.equal(hold.push(2600, 80), 0);
  // Nothing is measured while the reference note plays.
  hold.push(3000, 0);
  assert.equal(hold.push(5000, 0), 0);
});

test("learnt noise alone does not count as an unclear voice", () => {
  const detector = new PitchDetector(RATE);
  detector.learnNoise(frames(noise("fan", 1, 99), detector.size));
  const heard = frames(noise("fan", 2), detector.size).filter((frame) => detector.analyze(frame).aboveNoise);
  assert.ok(heard.length <= 2, `${heard.length} frames`);
  assert.ok(detector.analyze(mix(voice(1, () => 220), noise("fan", 1), 0).subarray(RATE / 2)).aboveNoise);
});
