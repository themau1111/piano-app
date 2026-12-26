"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageMessage } from "../components/PageMessage";
import { PreferencesForm } from "../components/preferences/PreferencesForm";
import { usePreferences } from "../hooks/usePreferences";

export default function PreferencesPage() {
  const router = useRouter();
  const { data, setData, loading, saving, save } = usePreferences();
  const [failed, setFailed] = useState(false);

  if (loading) return <PageMessage>Cargando preferencias…</PageMessage>;

  async function handleSave() {
    setFailed(false);
    // Music notation follows the existing global language preference. Keep a
    // small local mirror so guest practice and the first render stay coherent.
    localStorage.setItem("musicaula:notation-locale", data.locale === "en" ? "en" : "es");
    try {
      await save(data);
      router.push("/");
    } catch {
      setFailed(true);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-10 text-white">
      <h1 className="text-3xl font-semibold">Preferencias</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-white/70">
        Los nombres de las notas cambian en toda la plataforma. Lo demás se guarda como referencia: por ahora no cambia tus lecciones.
      </p>
      <div className="mt-6"><PreferencesForm pref={data} setPref={setData} /></div>
      {failed && <p role="alert" className="mt-4 text-sm text-amber-200">No pudimos guardar tus preferencias. Inténtalo de nuevo.</p>}
      <button type="button" onClick={() => void handleSave()} disabled={saving} className="mt-6 rounded-2xl bg-cyan-300 px-5 py-3 text-sm font-medium text-slate-950 disabled:opacity-60">
        {saving ? "Guardando…" : "Guardar preferencias"}
      </button>
    </main>
  );
}
