"use client";
import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/lib/auth-store";
import type { ProfileInput } from "@/lib/schemas/profile";
import { PageMessage } from "../components/PageMessage";
import { useProfile } from "../hooks/useProfile";
import { ProfileForm } from "../components/profile/ProfileForm";
import { PreferencesSummary } from "../components/profile/PreferencesSummary";

export default function ProfilePage() {
  const { mode } = useAuth();
  const { data, isLoading, update, updating } = useProfile();
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  if (isLoading || !data) return <PageMessage>Cargando perfil…</PageMessage>;

  async function handleSubmit(values: ProfileInput) {
    setNotice(null);
    try {
      await update(values);
      setNotice({ ok: true, text: "Guardamos los cambios." });
    } catch {
      setNotice({ ok: false, text: "No pudimos guardar los cambios. Inténtalo de nuevo." });
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 pb-24 pt-10 text-white">
      <h1 className="mb-6 text-3xl font-semibold">Tu perfil</h1>
      {mode === "guest" ? (
        <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <h2 className="text-lg font-semibold">Estás practicando sin cuenta</h2>
          <p className="mt-2 text-sm leading-6 text-white/70">Tu avance se guarda sólo en este dispositivo. Con una cuenta se guarda en tu perfil, y empieza de cero: el avance de invitado no se pasa.</p>
          <Link href="/login" className="mt-4 inline-flex rounded-2xl bg-cyan-300 px-4 py-2 text-sm font-medium text-slate-950">Iniciar sesión</Link>
        </section>
      ) : (
        <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
          <h2 className="text-lg font-semibold">Tus datos</h2>
          <p className="mb-5 mt-1 text-sm text-white/70">Entraste con {data.email || "tu cuenta"}.</p>
          <ProfileForm defaultValues={data.profile} onSubmit={handleSubmit} saving={updating} />
          {notice && <p role={notice.ok ? "status" : "alert"} className={`mt-4 text-sm ${notice.ok ? "text-emerald-200" : "text-amber-200"}`}>{notice.text}</p>}
        </section>
      )}
      <PreferencesSummary />
    </main>
  );
}
