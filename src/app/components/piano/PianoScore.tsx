"use client";

import { useEffect, useRef, useState } from "react";
import { Accidental, Formatter, Renderer, Stave, StaveConnector, StaveNote, Voice } from "vexflow";
import type { PianoStep } from "@/lib/piano/lessons";

const durations: Record<number, string> = { 1: "q", 2: "h", 4: "w" };
const letters = ["c", "c#", "d", "d#", "e", "f", "f#", "g", "g#", "a", "a#", "b"];
const toKey = (midi: number) => `${letters[midi % 12]}/${Math.floor(midi / 12) - 1}`;

type Placed = { step: PianoStep; index: number };

function splitBars(steps: PianoStep[], barred: boolean): Placed[][] {
  const bars: Placed[][] = [[]];
  let beat = 0;
  steps.forEach((step, index) => {
    if (barred && beat === 4) { bars.push([]); beat = 0; }
    bars[bars.length - 1].push({ step, index });
    beat += step.beats ?? 1;
  });
  return bars;
}

export function PianoScore({ steps, barred = false, current }: { steps: PianoStep[]; barred?: boolean; current: number }) {
  const host = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (!host.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(host.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = host.current;
    if (!element || !width) return;
    element.innerHTML = "";

    const clefs = [
      ...(steps.some((step) => step.right) ? ["treble" as const] : []),
      ...(steps.some((step) => step.left) ? ["bass" as const] : []),
    ];
    const bars = splitBars(steps, barred);
    const perSystem = width < 560 ? 2 : 4;
    const systems = Array.from({ length: Math.ceil(bars.length / perSystem) }, (_, i) => bars.slice(i * perSystem, (i + 1) * perSystem));
    const systemHeight = clefs.length * 95 + 25;

    const renderer = new Renderer(element, Renderer.Backends.SVG);
    renderer.resize(width, systems.length * systemHeight);
    const context = renderer.getContext();
    context.setFillStyle("#f8fafc");
    context.setStrokeStyle("#f8fafc");

    systems.forEach((system, row) => {
      const margin = clefs.length > 1 ? 22 : 10;
      const clefWidth = 42;
      const barWidth = (width - margin - 10 - clefWidth) / system.length;
      system.forEach((bar, column) => {
        const x = margin + (column ? clefWidth + column * barWidth : 0);
        const staves = clefs.map((clef, i) => {
          const stave = new Stave(x, row * systemHeight + i * 95, column ? barWidth : barWidth + clefWidth);
          if (!column) stave.addClef(clef);
          return stave.setContext(context);
        });
        const start = Math.max(...staves.map((stave) => stave.getNoteStartX()));
        staves.forEach((stave) => { stave.setNoteStartX(start); stave.draw(); });
        if (staves.length > 1 && !column) {
          for (const type of [StaveConnector.type.BRACE, StaveConnector.type.SINGLE_LEFT]) new StaveConnector(staves[0], staves[1]).setType(type).setContext(context).draw();
        }

        const voices = clefs.flatMap((clef, i) => {
          const hand = clef === "treble" ? "right" : "left";
          const notes = bar.filter(({ step }) => step[hand]).map(({ step, index }) => {
            const beats = hand === "left" ? step.leftBeats ?? step.beats ?? 1 : step.beats ?? 1;
            const keys = step[hand]!.map(toKey);
            const note = new StaveNote({ clef, keys, duration: durations[beats], autoStem: true });
            keys.forEach((key, k) => { if (key.includes("#")) note.addModifier(new Accidental("#"), k); });
            const color = index < current ? "#4ade80" : index === current ? "#67e8f9" : "#f8fafc";
            note.setStyle({ fillStyle: color, strokeStyle: color });
            return note;
          });
          if (!notes.length) return [];
          return [{ stave: staves[i], voice: new Voice({ numBeats: 4, beatValue: 4 }).setStrict(false).addTickables(notes) }];
        });
        const formatter = new Formatter();
        voices.forEach(({ voice }) => formatter.joinVoices([voice]));
        formatter.format(voices.map(({ voice }) => voice), staves[0].getX() + staves[0].getWidth() - start - 25);
        voices.forEach(({ voice, stave }) => voice.draw(context, stave));
      });
    });
  }, [barred, current, steps, width]);

  return <div className="rounded-xl bg-[#101b33] py-2" aria-hidden="true"><div ref={host} className="w-full overflow-hidden" /></div>;
}
