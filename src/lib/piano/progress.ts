import { createRoundProgress, roundLessonState, type RoundProgress } from "@/lib/roundProgress";

export type PianoProgress = RoundProgress;

const { read, saveRound } = createRoundProgress("musicaula:piano-path");

export const readPianoProgress = read;
export const savePianoRound = saveRound;
export const pianoLessonState = roundLessonState;
