import assert from "node:assert/strict";
import { test } from "node:test";
import { pianoLessons } from "../src/lib/piano/lessons.ts";
import { fingerFor, initialSequence, keyboardRange, parseMidiMessage, reduceSequence, stepNotes } from "../src/lib/piano/sequence.ts";

const press = (midi) => ({ type: "press", midi });
const release = (midi) => ({ type: "release", midi });
const run = (steps, actions, state = initialSequence) => actions.reduce((current, action) => reduceSequence(steps, current, action), state);
const three = [{ right: [60] }, { right: [62] }, { right: [64] }];
const chord = [{ left: [48, 52, 55], chord: "C" }];

test("every round can be played, with a valid finger and inside its keyboard", () => {
  for (const { id, rounds } of pianoLessons) {
    for (const { title, steps } of rounds) {
      const [low, high] = keyboardRange(steps);
      const state = run(steps, steps.flatMap((step) => [...stepNotes(step).map(press), ...stepNotes(step).map(release)]));
      assert.ok(state.done && !state.apart && !state.helped && !state.missedSteps.length, `${id}: ${title}`);
      for (const step of steps) for (const midi of stepNotes(step)) {
        assert.ok(midi >= low && midi <= high, `${id}: ${midi}`);
        assert.ok(fingerFor(step, midi) >= 1 && fingerFor(step, midi) <= 5, `${id}: finger ${midi}`);
      }
    }
  }
});

test("the bars of the piece have four beats in both hands", () => {
  for (const { steps } of pianoLessons.find(({ id }) => id === "dos-manos").rounds) {
    assert.equal(steps.reduce((sum, step) => sum + (step.beats ?? 1), 0), 16);
    const left = steps.filter((step) => step.left);
    if (left.length) assert.equal(left.reduce((sum, step) => sum + (step.leftBeats ?? step.beats), 0), 16);
  }
});

test("the left hand mirrors the fingers of the right", () => {
  assert.deepEqual([60, 62, 64, 65, 67].map((midi) => fingerFor({ right: [midi] }, midi)), [1, 2, 3, 4, 5]);
  assert.deepEqual([48, 50, 52, 53, 55].map((midi) => fingerFor({ left: [midi] }, midi)), [5, 4, 3, 2, 1]);
  assert.deepEqual([48, 52, 55].map((midi) => fingerFor(chord[0], midi)), [5, 3, 1]);
});

test("a wrong key does not advance, and the second one lights the right key", () => {
  let state = run(three, [press(61)]);
  assert.deepEqual([state.index, state.shown, state.last.result], [0, false, "wrong"]);
  state = run(three, [press(65)], state);
  assert.ok(state.shown && state.helped);
  state = run(three, [press(60)], state);
  assert.deepEqual([state.index, state.shown, state.helped, state.missedSteps], [1, false, true, [0]]);
});

test("another octave is pointed out without counting as a mistake", () => {
  for (const midi of [48, 72]) {
    const state = run(three, [press(midi)]);
    assert.deepEqual([state.index, state.misses, state.last.result], [0, 0, "octave"]);
  }
});

test("a chord accepts any order and tells whether it was played together", () => {
  assert.equal(run(chord, [press(55), press(48), press(52)]).apart, false);
  const oneByOne = run(chord, [48, 52, 55].flatMap((midi) => [press(midi), release(midi)]));
  assert.ok(oneByOne.done && oneByOne.apart);
});

test("a key held from before does not play the next step", () => {
  const steps = [{ right: [60] }, { right: [60] }];
  assert.equal(run(steps, [press(60)]).index, 1);
  assert.ok(run(steps, [press(60), release(60), press(60)]).done);
});

test("help and restart", () => {
  const helped = run(three, [{ type: "help" }]);
  assert.ok(helped.shown && helped.helped);
  assert.deepEqual(run(three, [press(60), release(60), { type: "restart" }], helped), initialSequence);
});

test("reads notes from any MIDI channel and ignores the rest", () => {
  assert.deepEqual(parseMidiMessage([0x90, 60, 100]), { type: "press", midi: 60 });
  assert.deepEqual(parseMidiMessage([0x95, 60, 0]), { type: "release", midi: 60 });
  assert.deepEqual(parseMidiMessage([0x81, 60, 64]), { type: "release", midi: 60 });
  assert.equal(parseMidiMessage([0xb0, 64, 127]), null);
  assert.equal(parseMidiMessage([0xfe]), null);
  assert.equal(parseMidiMessage(null), null);
});
