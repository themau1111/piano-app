import assert from "node:assert/strict";
import { test } from "node:test";
import { PitchDetector } from "../src/lib/tuner/pitchDetector.ts";
import { VoiceTracker, midiToFrequency } from "../src/lib/tuner/voiceTracker.ts";
import { ExtremeNoteFinder, MIN_RANGE_SEMITONES, SequenceTracker, roundTargets } from "../src/lib/voice/sequence.ts";
import { RATE, noise, voice } from "./voice-synth.mjs";

const RULE = { tolerance: 50, holdMs: 500 };
const HOP = RATE / 40;

/** Sings `notes` (fractional MIDI) back to back and returns the last view. */
function sing(tracker, notes, seconds = 1) {
  const signal = voice(notes.length * seconds, (t) => midiToFrequency(notes[Math.min(notes.length - 1, Math.floor(t / seconds))]), { vibratoCents: 20 });
  return listen(tracker, signal);
}

function listen(tracker, signal) {
  const detector = new PitchDetector(RATE);
  const voiceTracker = new VoiceTracker();
  let view;
  for (let i = 0, t = 1000; i + detector.size <= signal.length; i += HOP, t += 25) {
    const reading = voiceTracker.push(t, detector.analyze(signal.subarray(i, i + detector.size), voiceTracker.lastFrequency).frequency);
    view = tracker.push(t, reading?.pitch ?? null);
  }
  return view;
}

test("accepts a sequence sung in order, in any octave", () => {
  for (const octave of [-12, 0, 12]) {
    const targets = [60, 62, 64, 67, 64, 62, 60];
    const tracker = new SequenceTracker(targets, RULE);
    const view = sing(tracker, targets.map((midi) => midi + octave));
    assert.equal(view.done, true, `octave ${octave}`);
    for (const cents of tracker.entries) assert.ok(Math.abs(cents) < 50, `entry ${cents}`);
  }
});

test("a wrong or missing note stops the sequence there", () => {
  assert.equal(sing(new SequenceTracker([60, 64, 60], RULE), [60, 62, 60]).index, 1);
  assert.equal(sing(new SequenceTracker([60, 62, 64], RULE), [60, 64, 64]).index, 1);
});

test("after the first note, the octave can no longer change", () => {
  assert.equal(sing(new SequenceTracker([60, 62], RULE), [60, 74]).index, 1);
});

test("a flat entry is remembered after correcting it", () => {
  const tracker = new SequenceTracker([60, 64], RULE);
  assert.equal(sing(tracker, [60, 63.2, 64]).done, true);
  assert.ok(Math.abs(tracker.entries[0]) < 20);
  assert.ok(Math.abs(tracker.entries[1] + 80) < 25, `entry ${tracker.entries[1]}`);
});

test("noise and silence never complete a note", () => {
  for (const signal of [noise("fan", 3), noise("white", 3), noise("knocks", 3), new Float64Array(RATE * 3)]) {
    assert.equal(listen(new SequenceTracker([47], RULE), signal).index, 0);
  }
});

test("every usable range gives targets inside it", () => {
  const patterns = [[0], [0, 2, 4, 2, 0], [0, 4, 0], [0, 2, 4, 7, 4, 2, 0]];
  for (let low = 36; low < 72; low++) {
    for (const width of [MIN_RANGE_SEMITONES, 12, 24]) {
      for (const pattern of patterns) {
        for (let round = 0; round < 5; round++) {
          const targets = roundTargets(pattern, { low, high: low + width }, round);
          assert.ok(Math.min(...targets) >= low && Math.max(...targets) <= low + width);
        }
      }
    }
  }
});

test("rounds change the note", () => {
  const roots = [0, 1, 2].map((round) => roundTargets([0], { low: 48, high: 60 }, round)[0]);
  assert.equal(new Set(roots).size, 3);
});

test("the range keeps the most extreme note that was held", () => {
  const low = new ExtremeNoteFinder("low");
  sing(low, [55, 50, 47, 52]);
  assert.equal(low.best, 47);
  const high = new ExtremeNoteFinder("high");
  sing(high, [55, 64, 60]);
  assert.equal(high.best, 64);
  // A note only touched in passing does not count.
  const brief = new ExtremeNoteFinder("low");
  sing(brief, [55, 55, 55, 47, 55, 55, 55], 0.4);
  assert.equal(brief.best, 55);
});
