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
  t: (key: TranslationKey) => string;
  isRtl: boolean;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function applyDirection(lang: Language): void {
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.dir = dir;
  document.documentElement.lang = lang;
}

function resolveLanguage(): Language {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === 'en' || stored === 'fr' || stored === 'ar') return stored;
  return DEFAULT_LANG;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(resolveLanguage);

  const setLanguage = useCallback((lang: Language) => {
    localStorage.setItem(STORAGE_KEY, lang);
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
    (key: TranslationKey): string => {
      const value =
        translations[language]?.[key] ?? translations[DEFAULT_LANG][key] ?? key;
      return value;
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
