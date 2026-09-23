/* oxlint-disable react-refresh/only-export-components */
// ─────────────────────────────────────────────────────────────────
// i18n — Language Context & RTL Management
// Multi-Agent Workforce
// ─────────────────────────────────────────────────────────────────

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { translations, type Language, type TranslationKey } from './translations';

const STORAGE_KEY = 'maw-lang';
const DEFAULT_LANG: Language = 'en';

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: TranslationKey, values?: Record<string, string | number>) => string;
  isRtl: boolean;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function applyDirection(lang: Language): void {
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.dir = dir;
  document.documentElement.lang = lang;
}

function resolveLanguage(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'en' || stored === 'fr' || stored === 'ar') return stored;
  } catch {
    // Storage can be unavailable; English remains the safe default.
  }
  return DEFAULT_LANG;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const initialLanguage = resolveLanguage();
    applyDirection(initialLanguage);
    return initialLanguage;
  });

  const setLanguage = useCallback((lang: Language) => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // The language still applies to the current document.
    }
    setLanguageState(lang);
    applyDirection(lang);
  }, []);

  // Apply direction on mount
  useEffect(() => {
    applyDirection(language);
  }, [language]);

  /**
   * Translation helper — always returns a non-empty string.
   * Falls back to English if key is missing in target locale.
   */
  const t = useCallback(
    (key: TranslationKey, values?: Record<string, string | number>): string => {
      const value = translations[language][key] ?? translations[DEFAULT_LANG][key] ?? key;
      if (!values) return value;
      return Object.entries(values).reduce(
        (result, [name, replacement]) => result.replaceAll(`{${name}}`, String(replacement)),
        value,
      );
    },
    [language],
  );

  const isRtl = language === 'ar';

  const value = useMemo(
    () => ({ language, setLanguage, t, isRtl }),
    [language, setLanguage, t, isRtl],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
