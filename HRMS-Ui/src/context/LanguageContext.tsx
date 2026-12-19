"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { bn } from "@/locales/bn";

export type Language = "en" | "bn";

const translations: Record<Language, Record<string, string>> = {
  en: {},
  bn,
};

interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (text: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");

  useEffect(() => {
    const saved = localStorage.getItem("hrms_lang");
    const initial: Language = saved === "bn" ? "bn" : "en";
    setLanguageState(initial);
    document.documentElement.lang = initial;
  }, []);

  const setLanguage = (next: Language) => {
    setLanguageState(next);
    localStorage.setItem("hrms_lang", next);
    document.documentElement.lang = next;
  };

  const value = useMemo<LanguageContextValue>(() => ({
    language,
    setLanguage,
    t: (text: string) => language === "bn" ? translations.bn[text] ?? text : text,
  }), [language]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }
  return context;
}
