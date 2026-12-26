import Link from "next/link";

export const metadata = { title: "Página no encontrada" };

export default function NotFound() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 text-white">
      <h1 className="text-3xl font-semibold">No encontramos esta página</h1>
      <p className="mt-3 leading-7 text-white/70">Puede que el enlace haya cambiado o esté incompleto.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/" className="rounded-2xl bg-cyan-300 px-5 py-3 text-sm font-medium text-slate-950">Ir al inicio</Link>
        <Link href="/practice" className="rounded-2xl border border-white/15 px-5 py-3 text-sm font-medium text-white/80 hover:bg-white/5">Ver ejercicios</Link>
      </div>
    </main>
  );
}
