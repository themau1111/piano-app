"use client";

import { useState } from "react";
import { useGuitarSound } from "@/app/hooks/useGuitarSound";
import { STRINGS, chordShapes, shapeNotes } from "@/lib/guitar/fretboard";
import type { GuitarRound } from "@/lib/guitar/lessons";
import { describeShapeError } from "@/lib/guitar/sequence";
import { ChordDiagram } from "./ChordDiagram";
import { Fretboard } from "./Fretboard";
import type { RoundProps } from "./GuitarPractice";
import { listenButton, primaryButton, quietButton, secondaryButton } from "./styles";

const allOpen = (): (number | null)[] => STRINGS.map(() => 0);

export function ChordPractice({ round, chordName, onDone, nextButton }: RoundProps<Extract<GuitarRound, { kind: "chords" }>>) {
  const { chords, diagram } = round;
  const [index, setIndex] = useState(0);
  const [placed, setPlaced] = useState(allOpen);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [correct, setCorrect] = useState(false);
  const [shown, setShown] = useState(false);
  const [helped, setHelped] = useState(false);
  const { pluck } = useGuitarSound();

  const chord = chords[index];
  const name = chordName(chord);
  const finished = correct && index === chords.length - 1;

  function press(string: number, fret: number) {
    setFeedback(null);
    setPlaced((current) => current.map((value, i) => {
      if (i !== string - 1) return value;
      if (fret === 0) return value === 0 ? null : 0;
      return value === fret ? 0 : fret;
    }));
  }

  function check() {
    const error = describeShapeError(chordShapes[chord].frets, placed);
    setFeedback(error);
    if (error) return;
    pluck(shapeNotes(placed));
    setCorrect(true);
    if (index === chords.length - 1) onDone(!helped);
  }

  function load(next: number) {
    setIndex(next);
    setPlaced(allOpen());
    setFeedback(null);
    setCorrect(false);
    setShown(false);
    if (next === 0) setHelped(false);
  }

  let message = diagram ? `Copia el diagrama de ${name} en el diapasón.` : `Forma ${name} de memoria.`;
  if (feedback) message = feedback;
  else if (correct && !finished) message = `¡Así es ${name}!`;
  else if (finished) message = helped ? `¡Así es ${name}! Para lograr la ronda, repítela sin ver el diagrama.` : `¡Así es ${name}! Ronda completa.`;

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        {(diagram || shown || correct) && <ChordDiagram chord={chord} name={name} />}
        <div>
          <p role="status" className="mb-2 min-h-14 text-lg leading-7">{message}</p>
          <p className="text-sm leading-6 text-white/65">Toca un traste para poner o quitar un dedo. En la columna «Al aire», toca para cambiar entre cuerda suelta (○) y cuerda que no suena (✕).</p>
        </div>
      </div>

      <div className="mt-4">
        <Fretboard
          disabled={correct}
          onPress={({ string, fret }) => press(string, fret)}
          isChosen={({ string, fret }) => placed[string - 1] === fret}
          mark={({ string, fret }) => {
            const value = placed[string - 1];
            if (fret === 0) return value === 0 ? { text: "○", tone: "muted", label: "suena al aire" } : value === null ? { text: "✕", tone: "muted", label: "no suena" } : null;
            return value === fret ? { text: "", tone: correct ? "right" : "lit" } : null;
          }}
        />
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        {finished && nextButton}
        {correct && !finished && <button type="button" onClick={() => load(index + 1)} className={primaryButton}>Siguiente acorde: {chordName(chords[index + 1])}</button>}
        {!correct && <button type="button" onClick={check} className={primaryButton}>Comprobar</button>}
        <button type="button" onClick={() => pluck(shapeNotes(placed))} disabled={placed.every((fret) => fret === null)} className={listenButton}>Escuchar lo que puse</button>
        {!diagram && !correct && <button type="button" onClick={() => { setShown(true); setHelped(true); }} disabled={shown} className={secondaryButton}>Mostrar el diagrama</button>}
        {finished && <button type="button" onClick={() => load(0)} className={quietButton}>Repetir la ronda</button>}
      </div>
      <p className="mt-5 text-sm leading-6 text-white/65">El micrófono no comprueba los acordes, porque suenan varias notas a la vez. Compara tu guitarra con el sonido de aquí.</p>
    </div>
  );
}
