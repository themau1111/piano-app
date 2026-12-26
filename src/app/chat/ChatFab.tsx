"use client";
import { useState } from "react";
import { ChatPanel } from "./ChatPanel";

export function ChatFab() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-40 inline-flex h-12 min-w-12 items-center justify-center gap-1 rounded-full sm:bottom-6 sm:right-6 border border-cyan-100/40 bg-[linear-gradient(135deg,#67e8f9,#38bdf8)] px-3 text-slate-950 sm:px-4 shadow-[0_12px_28px_rgba(14,165,233,0.3)] transition hover:-translate-y-0.5 hover:from-cyan-200 hover:to-sky-300 focus:outline-none focus:ring-2 focus:ring-cyan-200 focus:ring-offset-2 focus:ring-offset-[#07101f]"
        aria-label="Abrir chat"
      >
        <span aria-hidden="true">✨</span><span className="hidden sm:inline">Chat</span>
      </button>
      <ChatPanel open={open} onClose={() => setOpen(false)} />
    </>
  );
}
