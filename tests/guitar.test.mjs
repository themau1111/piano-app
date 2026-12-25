import assert from "node:assert/strict";
import { test } from "node:test";
import { FRETS, chordShapes, openString, positionMidi, shapeNotes, strumNotes } from "../src/lib/guitar/fretboard.ts";
import { guitarLessons } from "../src/lib/guitar/lessons.ts";
import { NoteListener, STRING_HOLD_MS, centsFromString, createStringHold, describeTuning } from "../src/lib/guitar/listen.ts";
import { describeSequence, describeShapeError, initialSequence, reduceSequence } from "../src/lib/guitar/sequence.ts";
import { pluckedString } from "../src/lib/guitar/sound.ts";
import { cuesLookUncalibrated, describeCues, evaluateCues } from "../src/lib/guitar/timing.ts";
import { PitchDetector } from "../src/lib/tuner/pitchDetector.ts";
import { VoiceTracker, midiToFrequency } from "../src/lib/tuner/voiceTracker.ts";
import { pluck } from "./guitar-synth.mjs";
import { RATE } from "./voice-synth.mjs";

const rounds = guitarLessons.flatMap((lesson) => lesson.rounds.map((round) => ({ ...round, lesson: lesson.id })));
const press = (string, fret) => ({ type: "press", position: { string, fret } });
const run = (notes, actions) => actions.reduce((state, action) => reduceSequence(notes, state, action), initialSequence);
const name = String;

function listen(signal, onReading) {
  const detector = new PitchDetector(RATE);
  const tracker = new VoiceTracker();
  for (let start = 0; start + detector.size <= signal.length; start += RATE / 40) {
    const { frequency } = detector.analyze(signal.subarray(start, start + detector.size), tracker.lastFrequency);
    onReading((start / RATE) * 1000, tracker.push((start / RATE) * 1000, frequency));
  }
}

function join(...parts) {
  const out = new Float64Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
}

test("standard tuning is E A D G B E and the chords have the right notes", () => {
  assert.deepEqual([6, 5, 4, 3, 2, 1].map(openString), [40, 45, 50, 55, 59, 64]);
  assert.deepEqual([...new Set(shapeNotes(chordShapes.Em.frets).map((midi) => midi % 12))].sort((a, b) => a - b), [4, 7, 11]);
  assert.deepEqual([...new Set(shapeNotes(chordShapes.Am.frets).map((midi) => midi % 12))].sort((a, b) => a - b), [0, 4, 9]);
  assert.equal(shapeNotes(chordShapes.Am.frets)[0], 45);
  assert.deepEqual(strumNotes("Em", "up"), [64, 59, 55, 52]);
});

test("every written note fits the fretboard, can be played and never repeats in a row", () => {
  for (const { lesson, title, notes, kind } of rounds.filter((round) => round.notes)) {
    const state = run(notes, notes.map(({ string, fret }) => press(string, fret)));
    assert.ok(state.done && !state.helped, `${lesson}: ${title}`);
    assert.match(describeSequence(kind, notes, state, name), /sin errores/);
    notes.forEach((note, i) => {
      assert.ok(FRETS.includes(note.fret) && note.string >= 1 && note.string <= 6);
      // The microphone only reports a note when it changes.
      if (i) assert.notEqual(positionMidi(note), positionMidi(notes[i - 1]), `${lesson}: ${title}`);
    });
  }
});

test("melodies and songs fill their bars", () => {
  for (const { notes } of rounds.filter((round) => round.lesson === "melodia")) {
    const beats = notes.reduce((sum, note) => sum + note.beats, 0);
    assert.equal(beats % 8, 0);
  }
  for (const { cues, beats, bars, melody } of rounds.filter((round) => round.cues)) {
    assert.ok(cues.every((cue, i) => cue.beat < beats && (!i || cue.beat > cues[i - 1].beat)));
    if (!bars) continue;
    assert.equal(bars.length * 4, beats);
    assert.equal(melody.reduce((sum, note) => sum + note.beats, 0), beats);
    assert.ok(cues.every((cue) => cue.kind === bars[Math.floor(cue.beat / 4)]));
  }
});

test("a wrong place explains the mistake and the second one shows the answer", () => {
  const notes = [{ string: 2, fret: 1 }, { string: 1, fret: 0 }];
  let state = run(notes, [press(2, 3)]);
  assert.match(describeSequence("tab", notes, state, name), /cuerda correcta, pero tocaste el traste 3/);
  state = reduceSequence(notes, state, press(5, 1));
  assert.ok(state.shown && state.helped && state.index === 0);
  assert.match(describeSequence("tab", notes, state, name), /Tocaste la cuerda 5.*Te mostramos/);
  state = [press(2, 1), press(1, 0)].reduce((current, action) => reduceSequence(notes, current, action), state);
  assert.match(describeSequence("tab", notes, state, name), /Repasa: cuerda 2, traste 1\. Para lograrla/);
});

test("a wrong note from the microphone is reported but does not count", () => {
  const notes = [{ string: 2, fret: 1 }];
  const state = run(notes, [{ type: "hear", midi: 62 }, { type: "hear", midi: 62 }, { type: "hear", midi: 62 }]);
  assert.ok(!state.helped && state.last.result === "heard");
  assert.ok(reduceSequence(notes, state, { type: "hear", midi: 60 }).done);
});

test("the fingers of a chord are checked string by string", () => {
  const { frets } = chordShapes.Am;
  assert.equal(describeShapeError(frets, [0, 1, 2, 2, 0, null]), null);
  assert.match(describeShapeError(frets, [0, 1, 2, 2, 0, 0]), /^La cuerda 6 no se toca/);
  assert.match(describeShapeError(frets, [0, 0, 2, 0, 0, null]), /^Revisa las cuerdas 2 y 4/);
  assert.match(describeShapeError(frets, [3, 1, 2, 2, 0, null]), /^La cuerda 1 va al aire/);
});

test("strokes are judged by time and by direction", () => {
  const { cues, beats } = rounds.find((round) => round.title === "Con un hueco");
  const play = (change = (tap) => tap) => evaluateCues(cues, cues.map((cue, i) => change({ time: cue.beat * 1000, kind: cue.kind }, i)), 60, beats);
  const describe = (round) => describeCues(cues, round, (kind) => (kind === "down" ? "abajo" : "arriba"));
  assert.ok(play().success);
  assert.ok(play((tap) => ({ ...tap, time: tap.time + 60 })).success);
  assert.match(describe(play((tap, i) => (i === 3 ? { ...tap, kind: "down" } : tap))), /segunda mitad del pulso 3 del compás 1 iba arriba, no abajo/);
  assert.match(describe(play((tap) => ({ ...tap, time: tap.time + 150 }))), /atrasado/);
  assert.ok(cuesLookUncalibrated(play((tap) => ({ ...tap, time: tap.time + 150 }))));
  const extra = evaluateCues(cues, [...cues.map((cue) => ({ time: cue.beat * 1000, kind: cue.kind })), { time: 2000, kind: "down" }], 60, beats);
  assert.ok(!extra.success);
  assert.match(describe(extra), /de más, hacia el pulso 3 del compás 1\./);
  assert.match(describe(evaluateCues(cues, [], 60, beats)), /ningún toque/);
});

test("each string is tuned in its own octave", () => {
  assert.equal(centsFromString(52, 6), 1200);
  assert.match(describeTuning(6, 1200), /mucho más aguda/);
  assert.match(describeTuning(6, 500), /como la cuerda 5/);
  assert.match(describeTuning(1, -40), /aprieta un poco\./);
  assert.match(describeTuning(1, 15), /afloja un poquito/);
});

test("the tuner accepts a tuned string and rejects one 20 cents away", () => {
  for (const string of [1, 2, 3, 4, 5, 6]) {
    for (const [detune, expected] of [[0, true], [20, false], [-20, false]]) {
      const hold = createStringHold();
      let held = 0;
      listen(pluck(2, midiToFrequency(openString(string) + detune / 100), { seed: string }), (time, reading) => {
        held = Math.max(held, hold.push(time, reading && centsFromString(reading.pitch, string)));
      });
      assert.equal(held >= STRING_HOLD_MS, expected, `string ${string}, ${detune} cents: ${held} ms`);
    }
  }
});

test("a melody on a real string is heard note by note", () => {
  const { notes } = rounds.find((round) => round.title === "Melodía completa");
  const expected = notes.map(positionMidi);
  const listener = new NoteListener();
  const heard = [];
  listen(join(...expected.map((midi, i) => pluck(0.7, midiToFrequency(midi), { seed: i + 1 }))), (time, reading) => {
    const midi = listener.push(time, reading);
    if (midi !== null) heard.push(midi);
  });
  assert.deepEqual(heard, expected);
});

test("the app's own strings sound in tune", () => {
  for (let midi = 40; midi <= 69; midi++) {
    const samples = pluckedString(midi, RATE);
    assert.ok(samples.every((value) => Math.abs(value) <= 1));
    const { frequency } = new PitchDetector(RATE).analyze(samples.subarray(RATE * 0.3));
    assert.ok(frequency && Math.abs(1200 * Math.log2(frequency / midiToFrequency(midi))) < 6, `${midi}: ${frequency}`);
  }
});
