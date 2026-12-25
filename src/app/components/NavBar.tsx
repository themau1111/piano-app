/* eslint-disable @typescript-eslint/no-explicit-any */

"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Button } from "./ui/Button";
import { fetchPracticePresets, fetchSections, fetchTopicsAllBySectionCode } from "../../lib/api/api";
import { useAuth } from "../../lib/auth-store";
import { cn } from "../../lib/cn";
import { useState, useMemo, useEffect, useRef } from "react";
import { ProfilePanel } from "./profile/ProfilePanel";
import { Avatar } from "./ui/Avatar";
import { useCurrentUser } from "../hooks/useCurrentUser";
import { visibleSections } from "@/lib/catalog";

export default function Navbar() {
  const pathname = usePathname();
  const segments = useMemo(() => pathname.split("/").filter(Boolean), [pathname]);
  const currentSection = segments[0] === "sections" ? segments[1] ?? null : null;
  const currentTopic = segments[0] === "sections" ? segments[2] ?? null : null;

  const { data: allSections } = useQuery({ queryKey: ["sections"], queryFn: fetchSections });
  const sections = useMemo(() => visibleSections(allSections ?? []), [allSections]);
  const { data: topicsMap } = useQuery({ queryKey: ["topicsBySection"], queryFn: fetchTopicsAllBySectionCode });
  const { data: practicePresets } = useQuery({ queryKey: ["practicePresets"], queryFn: fetchPracticePresets });

  const { mode, signOut } = useAuth();
  const { data: user } = useCurrentUser();

  // estado: panel perfil
  const [openPanel, setOpenPanel] = useState(false);

  const [navUi, setNavUi] = useState<{
    mobileOpen: boolean;
    mobileOpenSection: string | null;
    openDesktopSection: string | null;
  }>({
    mobileOpen: false,
    mobileOpenSection: null,
    openDesktopSection: null,
  });

  // cerrar dropdown desktop al navegar
  useEffect(() => {
    setNavUi({
      mobileOpen: false,
      mobileOpenSection: null,
      openDesktopSection: null,
    });
  }, [pathname]);

  // click-away para cerrar dropdown abierto
  const headerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!headerRef.current) return;
      if (!headerRef.current.contains(e.target as Node)) {
        setNavUi((prev) => ({ ...prev, openDesktopSection: null, mobileOpen: false, mobileOpenSection: null }));
      }
    }
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  const userLabel = (user?.username ? `@${user.username}` : user?.displayName) ?? (user?.email ? user.email.split("@")[0] : "Perfil");
  const { mobileOpen, mobileOpenSection, openDesktopSection } = navUi;

  return (
    <>
      <header ref={headerRef} className="sticky top-0 z-50 border-b border-white/10 bg-[#0b1325]/80 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 h-14 flex items-center justify-between">
          {/* Brand + burger */}
          <div className="flex items-center gap-3">
            <button
                className="lg:hidden inline-flex items-center justify-center rounded-lg p-2 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-300/60"
                aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
                aria-expanded={mobileOpen}
                aria-controls="mobile-navigation"
                onClick={() =>
                  setNavUi((prev) => ({
                    ...prev,
                    mobileOpen: !prev.mobileOpen,
                    mobileOpenSection: !prev.mobileOpen ? prev.mobileOpenSection : null,
                  }))
                }
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                  <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" />
                </svg>
              </button>
            <Link href="/" className="font-semibold tracking-tight">
              🎹 MusicAula
            </Link>
          </div>

          {/* Sections (desktop) → click para desplegar */}
          <nav className="hidden lg:flex items-center gap-1">
            <div className="relative">
              <button type="button" onClick={() => setNavUi((prev) => ({ ...prev, openDesktopSection: prev.openDesktopSection === "__practice" ? null : "__practice" }))} aria-expanded={openDesktopSection === "__practice"} className={cn("inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/5 hover:text-white", pathname.startsWith("/practice") && "bg-white/10 text-white")}>Ejercicios <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2" /></svg></button>
              {openDesktopSection === "__practice" && <div className="absolute left-0 mt-2 min-w-[240px] rounded-xl border border-white/10 bg-[#0b1325] p-2 shadow-lg"><Link href="/practice" className="block rounded-lg px-3 py-2 text-sm text-cyan-100 hover:bg-white/5">Ver todos los ejercicios</Link><Link href="/rhythm" className="block rounded-lg px-3 py-2 text-sm text-white/75 hover:bg-white/5">Toca el ritmo</Link><Link href="/dictation" className="block rounded-lg px-3 py-2 text-sm text-white/75 hover:bg-white/5">Dictado</Link>{(practicePresets ?? []).map((preset) => <Link key={preset.exerciseId} href={`/practice/${preset.exerciseId}`} className="block rounded-lg px-3 py-2 text-sm text-white/75 hover:bg-white/5">{preset.title}</Link>)}</div>}
            </div>
            <Link href="/today" aria-current={pathname === "/today" ? "page" : undefined} className={cn("rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/5 hover:text-white", pathname === "/today" && "bg-white/10 text-white")}>Practica hoy</Link>
            <Link href="/voice" aria-current={pathname === "/voice" ? "page" : undefined} className={cn("rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/5 hover:text-white", pathname.startsWith("/voice") && "bg-white/10 text-white")}>Voz</Link>
            <Link href="/piano" aria-current={pathname === "/piano" ? "page" : undefined} className={cn("rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/5 hover:text-white", pathname.startsWith("/piano") && "bg-white/10 text-white")}>Piano</Link>
            <Link href="/tuner" aria-current={pathname === "/tuner" ? "page" : undefined} className={cn("rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/5 hover:text-white", pathname === "/tuner" && "bg-white/10 text-white")}>Afinador</Link>
            {(sections ?? []).map((s: any) => {
              const topics = topicsMap?.[s.code] ?? [];
              const isSectionActive = currentSection === s.code;
              const isOpen = openDesktopSection === s.code;

              return (
                <div key={s.id} className="relative">
                  {/* Botón que abre/cierra el dropdown */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setNavUi((prev) => ({
                        ...prev,
                        openDesktopSection: prev.openDesktopSection === s.code ? null : s.code,
                      }));
                    }}
                    aria-expanded={isOpen}
                    aria-controls={`section-dd-${s.code}`}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/5 hover:text-white",
                      isSectionActive && "bg-white/10 text-white"
                    )}
                  >
                    {s.title}
                    <svg className={cn("transition-transform", isOpen ? "rotate-180" : "rotate-0")} width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>

                  {/* Dropdown por click */}
                  {isOpen && (
                    <div id={`section-dd-${s.code}`} className="absolute left-0 mt-2 min-w-[240px] rounded-xl border border-white/10 bg-[#0b1325] shadow-lg p-2">
                      <Link href={`/sections/${s.code}`} className="mb-1 block rounded-lg px-3 py-2 text-xs uppercase tracking-wide text-white/60 hover:bg-white/5">
                        Ver sección
                      </Link>
                      <div className="h-px bg-white/10 my-1" />
                      {topics.length === 0 && <span className="block rounded-lg px-3 py-2 text-sm text-white/50">Sin temas aún</span>}
                      {topics.map((t: any) => {
                        const isTopicActive = isSectionActive && currentTopic === t.code;
                        return (
                          <Link
                            key={t.id}
                            href={`/sections/${s.code}/${t.code}`}
                            aria-current={isTopicActive ? "page" : undefined}
                            className={cn(
                              "block rounded-lg px-3 py-2 text-sm text-white/80 hover:bg白/5 hover:text-white".replace("白", "white"), // evita conf de fuentes
                              isTopicActive && "bg-white/10 text-white"
                            )}
                          >
                            {t.title}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Right zone */}
          <div className="flex items-center gap-2">
            {user?.role === "admin" && (
              <Link href="/admin" className={cn("px-3 py-2 rounded hover:bg-white/10")}>
                Admin
              </Link>
            )}
            {mode === "guest" ? (
              <Link href="/login">
                <Button variant="solid" size="sm">
                  Iniciar sesión
                </Button>
              </Link>
            ) : (
              <button
                onClick={() => setOpenPanel(true)}
                className="group flex items-center gap-2 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-white/40"
                aria-label="Abrir panel de perfil"
                title={userLabel}
              >
                <Avatar src={user?.avatarUrl} alt={user?.displayName ?? "Usuario"} size="sm" />
                <span className="hidden sm:block text-sm text-white/90 max-w-[14ch] truncate">{userLabel}</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile menu (acordeón) */}
        {mobileOpen && (
          <div id="mobile-navigation" className="lg:hidden border-t border-white/10 bg-[#0b1325]">
            <div className="mx-auto max-w-6xl px-4 py-3">
              <Link
                href="/"
                onClick={() => setNavUi((prev) => ({ ...prev, mobileOpen: false, mobileOpenSection: null }))}
                className={cn("mb-2 block rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/5 hover:text-white", pathname === "/" && "bg-white/10 text-white")}
              >
                Inicio
              </Link>
              <Link
                href="/today"
                onClick={() => setNavUi((prev) => ({ ...prev, mobileOpen: false, mobileOpenSection: null }))}
                aria-current={pathname === "/today" ? "page" : undefined}
                className={cn("mb-2 block rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/5 hover:text-white", pathname === "/today" && "bg-white/10 text-white")}
              >
                Practica hoy
              </Link>
              <div className="mb-2 rounded-lg border border-white/10">
                <Link href="/practice" onClick={() => setNavUi((prev) => ({ ...prev, mobileOpen: false, mobileOpenSection: null }))} className={cn("block px-3 py-2 text-sm text-white/80 hover:bg-white/5", pathname.startsWith("/practice") && "bg-white/10 text-white")}>Ejercicios</Link>
                <div className="border-t border-white/10 py-1"><Link href="/rhythm" onClick={() => setNavUi((prev) => ({ ...prev, mobileOpen: false, mobileOpenSection: null }))} className="block px-5 py-2 text-sm text-white/65 hover:bg-white/5">Toca el ritmo</Link><Link href="/dictation" onClick={() => setNavUi((prev) => ({ ...prev, mobileOpen: false, mobileOpenSection: null }))} className="block px-5 py-2 text-sm text-white/65 hover:bg-white/5">Dictado</Link>{(practicePresets ?? []).map((preset) => <Link key={preset.exerciseId} href={`/practice/${preset.exerciseId}`} onClick={() => setNavUi((prev) => ({ ...prev, mobileOpen: false, mobileOpenSection: null }))} className="block px-5 py-2 text-sm text-white/65 hover:bg-white/5">{preset.title}</Link>)}</div>
              </div>
              <Link
                href="/voice"
                onClick={() => setNavUi((prev) => ({ ...prev, mobileOpen: false, mobileOpenSection: null }))}
                aria-current={pathname === "/voice" ? "page" : undefined}
                className={cn("mb-2 block rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/5 hover:text-white", pathname.startsWith("/voice") && "bg-white/10 text-white")}
              >
                Voz
              </Link>
              <Link
                href="/piano"
                onClick={() => setNavUi((prev) => ({ ...prev, mobileOpen: false, mobileOpenSection: null }))}
                aria-current={pathname === "/piano" ? "page" : undefined}
                className={cn("mb-2 block rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/5 hover:text-white", pathname.startsWith("/piano") && "bg-white/10 text-white")}
              >
                Piano
              </Link>
              <Link
                href="/tuner"
                onClick={() => setNavUi((prev) => ({ ...prev, mobileOpen: false, mobileOpenSection: null }))}
                aria-current={pathname === "/tuner" ? "page" : undefined}
                className={cn("mb-2 block rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/5 hover:text-white", pathname === "/tuner" && "bg-white/10 text-white")}
              >
                Afinador
              </Link>
              {!sections?.length && <p className="px-3 py-2 text-sm text-white/50">Cargando rutas de aprendizaje…</p>}
              {(sections ?? []).map((s: any) => {
                const topics = topicsMap?.[s.code] ?? [];
                const open = mobileOpenSection === s.code;
                const isSectionActive = currentSection === s.code;

                return (
                  <div key={s.id} className="mb-2">
                    <div className="flex items-center justify-between">
                      <Link
                        href={`/sections/${s.code}`}
                        onClick={() => setNavUi((prev) => ({ ...prev, mobileOpen: false, mobileOpenSection: null }))}
                        aria-current={isSectionActive ? "page" : undefined}
                        className={cn("rounded-lg px-3 py-2 text-sm text-white/80 hover:bg-white/5 hover:text-white", isSectionActive && "bg-white/10 text-white")}
                      >
                        {s.title}
                      </Link>
                      <button
                        type="button"
                        className="rounded-lg px-2 py-2 text-white/70 hover:bg-white/10"
                        onClick={() =>
                          setNavUi((prev) => ({
                            ...prev,
                            mobileOpenSection: prev.mobileOpenSection === s.code ? null : s.code,
                          }))
                        }
                        aria-label={open ? "Cerrar temas" : "Abrir temas"}
                        aria-expanded={open}
                        aria-controls={`m-acc-${s.code}`}
                      >
                        <svg className={cn("transition-transform", open ? "rotate-180" : "rotate-0")} width="18" height="18" viewBox="0 0 24 24" fill="none">
                          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                    </div>

                    {/* Acordeón topics */}
                    {open && (
                      <div id={`m-acc-${s.code}`} className="pl-2">
                        <Link
                          href={`/sections/${s.code}`}
                          onClick={() => setNavUi((prev) => ({ ...prev, mobileOpen: false, mobileOpenSection: null }))}
                          className="block rounded-lg px-3 py-2 text-xs uppercase tracking-wide text-white/60 hover:bg-white/5"
                        >
                          Ver sección
                        </Link>
                        {topics.map((t: any) => {
                          const isTopicActive = isSectionActive && currentTopic === t.code;
                          return (
                            <Link
                              key={t.id}
                              href={`/sections/${s.code}/${t.code}`}
                              onClick={() => setNavUi((prev) => ({ ...prev, mobileOpen: false, mobileOpenSection: null }))}
                              aria-current={isTopicActive ? "page" : undefined}
                              className={cn("block rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/5 hover:text-white", isTopicActive && "bg-white/10 text-white")}
                            >
                              {t.title}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Drawer de perfil */}
      {mode !== "guest" && (
        <ProfilePanel
          open={openPanel}
          onClose={() => setOpenPanel(false)}
          onSignOut={() => {
            setOpenPanel(false);
            signOut();
          }}
        />
      )}
    </>
  );
}
