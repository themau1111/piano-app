"use client";
import Link from "next/link";
import { describePrefs } from "@/lib/prefs";
import { usePreferences } from "../../hooks/usePreferences";

export function PreferencesSummary() {
  const { data, loading } = usePreferences();

  return (
    <section className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">Tus preferencias</h2>
        <Link href="/preferences" className="rounded-lg border border-white/15 px-3 py-1.5 text-sm text-white/80 hover:bg-white/10">
          Editar
        </Link>
      </div>
      {loading ? (
        <p className="text-sm text-white/70">Cargando…</p>
      ) : (
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          {describePrefs(data).map(({ name, value }) => (
            <div key={name}>
              <dt className="text-white/65">{name}</dt>
              <dd className="mt-1 text-white/90">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
