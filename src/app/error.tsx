"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);

  return (
    <main className="mx-auto max-w-2xl px-4 py-16 text-white">
      <h1 className="text-3xl font-semibold">Algo falló en esta página</h1>
      <p className="mt-3 leading-7 text-white/70">Tu avance guardado no se borra. Vuelve a intentarlo.</p>
      <button type="button" onClick={reset} className="mt-6 rounded-2xl bg-cyan-300 px-5 py-3 text-sm font-medium text-slate-950">Volver a intentar</button>
    </main>
  );
}
