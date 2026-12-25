import assert from "node:assert/strict";
import { test } from "node:test";
import { melodyHint, melodyMisses, melodyTones, nextEmptyBeat, placeSymbol, rhythmHint, rhythmMisses, rhythmTones } from "../src/lib/dictation/evaluate.ts";
import { MELODY_NOTES, dictationLevels, randomMelody } from "../src/lib/dictation/levels.ts";
import { describePattern, randomPattern, symbolInfo } from "../src/lib/rhythm/patterns.ts";

const rhythms = dictationLevels.filter(({ kind }) => kind === "rhythm");
const melodies = dictationLevels.filter(({ kind }) => kind === "melody");

test("rhythm dictations fill their bars and include what the level is about", () => {
  for (const level of rhythms) for (const random of [...Array(200).fill(Math.random), () => 0, () => 0.999]) {
    const beats = level.bars * 4;
    const pattern = randomPattern(level, random, beats);
    assert.equal(pattern.reduce((sum, item) => sum + symbolInfo[item.symbol].beats, 0), beats, level.id);
    assert.ok(pattern.some(({ symbol }) => symbol === level.focus), level.id);
    assert.equal(nextEmptyBeat(pattern, beats), null);
    assert.equal(describePattern(pattern, level.bars).split("Compás").length - 1, level.bars);
  }
});

test("melodies stay between Do and Sol and respect the size of the leaps", () => {
  for (const level of melodies) for (const random of [...Array(300).fill(Math.random), () => 0, () => 0.999]) {
    const melody = randomMelody(level, random);
    const moves = melody.slice(1).map((midi, i) => Math.abs(MELODY_NOTES.indexOf(midi) - MELODY_NOTES.indexOf(melody[i])));
    assert.equal(melody.length, level.length);
    assert.ok(melody.every((midi) => MELODY_NOTES.includes(midi)) && level.starts.includes(melody[0]));
    assert.ok(moves.every((move) => move <= level.maxMove), melody.join());
    if (level.maxMove > 1) assert.ok(moves.some((move) => move > 1), melody.join());
  }
});

test("writing a symbol replaces what it overlaps", () => {
  let answer = placeSymbol([], 0, "quarter");
  answer = placeSymbol(answer, 1, "eighths");
  assert.equal(nextEmptyBeat(answer, 4, 1), 2);
  answer = placeSymbol(answer, 0, "half");
  assert.deepEqual(answer, [{ symbol: "half", beat: 0 }]);
  answer = placeSymbol(answer, 1, "quarter");
  assert.deepEqual(answer, [{ symbol: "quarter", beat: 1 }]);
  assert.equal(nextEmptyBeat(answer, 4, 1), 2);
  assert.equal(nextEmptyBeat(placeSymbol(answer, 2, "half"), 4, 2), 0);
});

test("a half note is not the same as a quarter and a rest", () => {
  const target = [{ symbol: "half", beat: 0 }, { symbol: "quarter", beat: 2 }, { symbol: "quarter", beat: 3 }];
  const answer = [{ symbol: "quarter", beat: 0 }, { symbol: "quarter-rest", beat: 1 }, ...target.slice(1)];
  assert.deepEqual(rhythmMisses(target, target), []);
  const misses = rhythmMisses(target, answer);
  assert.deepEqual(misses, [target[0]]);
  assert.match(rhythmHint(misses), /un lugar distinto.*pulso 1 del compás 1.*sigue sonando/);
  assert.ok(rhythmTones(target)[0].beats > 1.5 && rhythmTones(answer)[0].beats < 1);
});

test("the melody hint says which note and in which direction", () => {
  const target = [60, 62, 64, 62, 60];
  assert.deepEqual(melodyMisses(target, [...target]), []);
  const answer = [60, 62, 62, 64, 60];
  assert.deepEqual(melodyMisses(target, answer), [2, 3]);
  assert.match(melodyHint(target, answer, [2, 3]), /2 lugares distintos.*nota 3: suena más aguda/);
  assert.match(melodyHint(target, answer, [3]), /nota 4: suena más grave/);
});

test("tones never overlap", () => {
  for (const level of rhythms) {
    const tones = rhythmTones(randomPattern(level, Math.random, level.bars * 4));
    tones.slice(1).forEach((tone, i) => assert.ok(tones[i].beat + tones[i].beats <= tone.beat));
  }
  assert.equal(melodyTones([60, null, 64]).length, 2);
});
