"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseMidiMessage } from "@/lib/piano/sequence";

export type MidiStatus = "idle" | "unsupported" | "requesting" | "denied" | "ready";

/** Listens to every connected MIDI keyboard once the student asks for it. */
export function useMidiKeyboard(onKey: (type: "press" | "release", midi: number) => void) {
  const [status, setStatus] = useState<MidiStatus>("idle");
  const [devices, setDevices] = useState<string[]>([]);
  const handler = useRef(onKey);
  useEffect(() => { handler.current = onKey; });
  const access = useRef<MIDIAccess | null>(null);
  const mounted = useRef(true);

  const detach = useCallback(() => {
    if (!access.current) return;
    access.current.onstatechange = null;
    access.current.inputs.forEach((input) => { input.onmidimessage = null; });
    access.current = null;
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; detach(); };
  }, [detach]);

  const connect = useCallback(async () => {
    if (!navigator.requestMIDIAccess) return setStatus("unsupported");
    setStatus("requesting");
    try {
      const granted = await navigator.requestMIDIAccess();
      if (!mounted.current) return;
      detach();
      access.current = granted;
      const refresh = () => {
        const names: string[] = [];
        granted.inputs.forEach((input) => {
          if (input.state !== "connected") return;
          names.push(input.name ?? "Teclado MIDI");
          input.onmidimessage = (event) => {
            const key = parseMidiMessage(event.data);
            if (key) handler.current(key.type, key.midi);
          };
        });
        setDevices(names);
      };
      granted.onstatechange = refresh;
      refresh();
      setStatus("ready");
    } catch {
      if (mounted.current) setStatus("denied");
    }
  }, [detach]);

  return { status, devices, connect };
}
