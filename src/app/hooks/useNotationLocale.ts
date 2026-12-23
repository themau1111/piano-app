"use client";

import { useEffect, useState } from "react";
import type { NotationLocale } from "@/lib/notation";

const KEY = "musicaula:notation-locale";
export type { NotationLocale };

export function useNotationLocale() {
  const [locale, setLocaleState] = useState<NotationLocale>("es");
  useEffect(() => {
    const value = window.localStorage.getItem(KEY);
    if (value === "en" || value === "es") setLocaleState(value);
  }, []);
  const setLocale = (value: NotationLocale) => {
    window.localStorage.setItem(KEY, value);
    setLocaleState(value);
  };
  return { locale, setLocale };
}
