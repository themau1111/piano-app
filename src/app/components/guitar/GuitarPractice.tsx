"use client";

import { useState, type ReactNode } from "react";
import { RoundPicker } from "@/app/components/RoundPicker";
import type { ChordId } from "@/lib/guitar/fretboard";
import type { GuitarLesson, GuitarRound } from "@/lib/guitar/lessons";
import { ChordPractice } from "./ChordPractice";
import { CuePractice } from "./CuePractice";
import { SequencePractice } from "./SequencePractice";
import { TuningPractice } from "./TuningPractice";
import { primaryButton } from "./styles";

export type RoundProps<Round extends GuitarRound> = {
  round: Round;
  /** Without the octave. */
  noteName: (midi: number) => string;
  chordName: (chord: ChordId) => string;
  onDone: (achieved: boolean) => void;
  /** Leads to a pending round, if there is one. */
  nextButton: ReactNode;
};

type Props = {
  lesson: GuitarLesson;
  achieved: number[];
  noteName: (midi: number) => string;
  chordName: (chord: ChordId) => string;
  onRoundDone: (round: number, achieved: boolean) => void;
};

export function GuitarPractice({ lesson, achieved, noteName, chordName, onRoundDone }: Props) {
  const [index, setIndex] = useState(() => Math.max(0, lesson.rounds.findIndex((_, i) => !achieved.includes(i))));
  const round = lesson.rounds[index];
  const next = lesson.rounds.findIndex((_, i) => i !== index && !achieved.includes(i));
  const props = {
    noteName,
    chordName,
    onDone: (success: boolean) => onRoundDone(index, success),
    nextButton: next >= 0 && <button type="button" onClick={() => setIndex(next)} className={primaryButton}>Ronda {next + 1}: {lesson.rounds[next].title}</button>,
  };

  return (
    <div>
      <RoundPicker rounds={lesson.rounds} current={index} achieved={achieved} onChoose={setIndex} />
      <div key={index} className="mt-5">
        {(round.kind === "strings" || round.kind === "tab") && <SequencePractice {...props} round={round} />}
        {round.kind === "tuning" && <TuningPractice {...props} round={round} />}
        {round.kind === "chords" && <ChordPractice {...props} round={round} />}
        {(round.kind === "strum" || round.kind === "song") && <CuePractice {...props} round={round} />}
      </div>
    </div>
  );
}
