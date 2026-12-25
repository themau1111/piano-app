"use client";

import { useEffect, useRef } from "react";
import * as Tone from "tone";
import { Accidental, BarNote, Beam, Formatter, Renderer, Stave, StaveNote, Voice } from "vexflow";
import type { StaffRenderNote } from "@/lib/exercises/contracts";

const vexDurations: Record<number, string> = { 0.5: "8", 1: "q", 2: "h", 4: "w" };

function noteToVexKey({ midi, label }: StaffRenderNote) {
  // The label carries the written name (Eb4); without it, use the sounding one.
  const match = (label ?? Tone.Frequency(midi, "midi").toNote()).match(/^([A-G])(#{0,2}|b{1,2})(-?\d)$/);
  if (!match) return { key: "c/4", accidental: null as string | null };
  const [, letter, accidental, octave] = match;
  return {
    key: `${letter.toLowerCase()}${accidental}/${octave}`,
    accidental: accidental || null,
  };
}

export function StaffPrompt({ notes, clef = "treble", variant = "default", onPlay, separateNotes = false }: { notes: StaffRenderNote[]; clef?: "treble"; variant?: "default" | "incorrect" | "selected"; onPlay?: (notes: StaffRenderNote[]) => void; separateNotes?: boolean }) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = ref.current;
    if (!host) return;

    host.innerHTML = "";
    if (!notes.length) return;
    const width = Math.max(host.clientWidth || 420, 240);
    const height = 160;

    const renderer = new Renderer(host, Renderer.Backends.SVG);
    renderer.resize(width, height);

    const context = renderer.getContext();
    context.setFillStyle("#f8fafc");
    context.setStrokeStyle("#f8fafc");

    const stave = new Stave(20, 24, width - 40);
    stave.setContext(context);
    stave.addClef(clef);
    stave.draw();

    // With written durations the notes are a melody: beams and bar lines matter.
    const written = notes.some((note) => note.beats !== undefined);
    const keys = notes.map(noteToVexKey);
    // Without a style of its own, the stem is drawn in black on the dark staff.
    const plain = { fillStyle: "#f8fafc", strokeStyle: "#f8fafc" };
    const staveNotes = separateNotes
      ? keys.map((item, index) => {
          const note = new StaveNote({ clef, keys: [item.key], duration: vexDurations[notes[index]?.beats ?? 1] ?? "q", autoStem: written });
          note.setStyle(plain);
          const result = notes[index]?.result;
          if (result === "incorrect" || (!result && index > 0 && variant === "incorrect")) note.setStyle({ fillStyle: "#fb7185", strokeStyle: "#fb7185" });
          if (result === "correct" || (!result && index > 0 && variant === "selected")) note.setStyle({ fillStyle: "#4ade80", strokeStyle: "#4ade80" });
          if (item.accidental) note.addModifier(new Accidental(item.accidental), 0);
          return note;
        })
      : [(() => {
          const note = new StaveNote({ clef, keys: keys.map((item) => item.key), duration: "q" });
          note.setStyle(plain);
          if (variant === "incorrect") note.setStyle({ fillStyle: "#fb7185", strokeStyle: "#fb7185" });
          if (variant === "selected") note.setStyle({ fillStyle: "#4ade80", strokeStyle: "#4ade80" });
          keys.forEach((item, index) => { if (item.accidental) note.addModifier(new Accidental(item.accidental), index); });
          return note;
        })()];

    const beams: Beam[] = [];
    const tickables: Array<StaveNote | BarNote> = [];
    let beat = 0;
    staveNotes.forEach((note, index) => {
      if (written && beat > 0 && beat % 4 === 0) tickables.push(new BarNote());
      tickables.push(note);
      const beats = notes[index]?.beats ?? 1;
      if (written && beats === 0.5 && beat % 1 === 0 && notes[index + 1]?.beats === 0.5) {
        beams.push(new Beam([note, staveNotes[index + 1]], true));
      }
      beat += beats;
    });

    const voice = new Voice({ numBeats: staveNotes.length, beatValue: 4 });
    if (written) voice.setStrict(false);
    voice.addTickables(tickables);

    new Formatter().joinVoices([voice]).format([voice], width - 110);
    voice.draw(context, stave);
    beams.forEach((beam) => beam.setContext(context).draw());

    if (onPlay) {
      const renderedNotes = Array.from(host.querySelectorAll<SVGGElement>(separateNotes ? ".vf-stavenote" : ".vf-notehead"));
      renderedNotes.forEach((element, index) => {
        const playedNotes = [notes[index]];
        if (!playedNotes[0]) return;
        element.style.cursor = "pointer";
        const playThisNote = () => onPlay(playedNotes);
        element.addEventListener("click", (event) => { event.stopPropagation(); playThisNote(); });
      });
    }
  }, [clef, notes, onPlay, separateNotes, variant]);

  return <div ref={ref} className="w-full overflow-hidden rounded-xl bg-[#101b33]" />;
}
