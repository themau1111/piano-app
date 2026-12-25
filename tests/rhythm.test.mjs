import assert from "node:assert/strict";
import { test } from "node:test";
import { CALIBRATION_BEATS, describeRound, evaluateRound, looksUncalibrated, measureDelay } from "../src/lib/rhythm/evaluate.ts";
import { PATTERN_BEATS, patternOnsets, randomPattern, rhythmLevels, symbolInfo } from "../src/lib/rhythm/patterns.ts";
import { random } from "./voice-synth.mjs";

const TEMPO = 60;
/** quarter, rest, half | eighths, quarter, offbeat, quarter */
const PATTERN = [
  { symbol: "quarter", beat: 0 }, { symbol: "quarter-rest", beat: 1 }, { symbol: "half", beat: 2 },
  { symbol: "eighths", beat: 4 }, { symbol: "quarter", beat: 5 }, { symbol: "offbeat", beat: 6 }, { symbol: "quarter", beat: 7 },
];
const exact = patternOnsets(PATTERN).map((beat) => beat * 1000);

test("patterns fill two bars, start on a note and include the level's focus", () => {
  const rand = random(5);
  for (const level of rhythmLevels) {
    for (let i = 0; i < 200; i++) {
      const pattern = randomPattern(level, rand);
      assert.equal(pattern.reduce((sum, item) => sum + symbolInfo[item.symbol].beats, 0), PATTERN_BEATS);
      assert.equal(patternOnsets(pattern)[0], 0);
      assert.ok(pattern.some((item) => item.symbol === level.focus), level.id);
      for (const item of pattern) {
        assert.ok(level.symbols.includes(item.symbol));
        if (item.symbol === "half") assert.ok(item.beat % 4 === 0 || item.beat % 4 === 2);
      }
    }
    // Even a generator stuck on one value has to finish.
    for (const stuck of [0, 0.999]) assert.ok(randomPattern(level, () => stuck).some((item) => item.symbol === level.focus));
  }
});

test("accepts taps on time, at every tempo", () => {
  for (const tempo of [60, 75, 90]) {
    const taps = patternOnsets(PATTERN).map((beat, i) => (beat * 60_000) / tempo + (i % 2 ? 60 : -60));
    const result = evaluateRound(PATTERN, taps, tempo);
    assert.equal(result.success, true, `${tempo} bpm`);
    assert.match(describeRound(PATTERN, result), /logrado/);
  }
});

test("taps during the count-in are ignored", () => {
  assert.equal(evaluateRound(PATTERN, [-3000, -2000, -1000, ...exact], TEMPO).success, true);
});

test("explains missing notes, silences and halves", () => {
  const explain = (taps) => {
    const result = evaluateRound(PATTERN, taps, TEMPO);
    assert.equal(result.success, false);
    return describeRound(PATTERN, result);
  };
  assert.match(explain([]), /ningún toque/);
  assert.match(explain(exact.filter((time) => time !== 5000)), /pulso 2 del compás 2/);
  assert.match(explain([...exact, 1000]), /silencio/);
  assert.match(explain([...exact, 6000]), /silencio/);
  assert.match(explain([...exact, 3000]), /blanca/);
  assert.match(explain([...exact, 5030]), /una sola vez/);
});

test("tells early from late", () => {
  const shifted = (ms) => evaluateRound(PATTERN, exact.map((time) => time + ms), TEMPO);
  assert.match(describeRound(PATTERN, shifted(-150)), /adelantado/);
  assert.match(describeRound(PATTERN, shifted(150)), /atrasado/);
  assert.equal(shifted(150).success, false);
  assert.equal(looksUncalibrated(shifted(150)), true);
  assert.equal(looksUncalibrated(shifted(20)), false);
});

test("each tap counts for one note only", () => {
  const result = evaluateRound([{ symbol: "eighths", beat: 0 }], [250], TEMPO);
  assert.equal(result.notes.filter((note) => note.offsetMs !== null).length, 1);
});

test("measures the device delay from even taps only", () => {
  const beatMs = 800;
  const taps = (offset) => Array.from({ length: CALIBRATION_BEATS }, (_, i) => i * beatMs + offset(i));
  assert.equal(measureDelay(taps(() => 180), 75), 180);
  assert.ok(Math.abs(measureDelay(taps((i) => 120 + (i % 2 ? 20 : -20)), 75) - 120) <= 20);
  assert.equal(measureDelay(taps((i) => (i % 2 ? 150 : -150)), 75), null);
  assert.equal(measureDelay(taps(() => 0).slice(0, 4), 75), null);
  // One stray tap does not spoil it.
  assert.equal(measureDelay([...taps(() => 90), 1300], 75), 90);
});
