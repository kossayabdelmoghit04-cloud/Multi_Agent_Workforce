// ─────────────────────────────────────────────────────────────────
// LanguageSwitcher — EN / FR / AR with RTL support
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

import { useRef, useState, useEffect } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { Language } from '../../i18n/translations';
import { GlobeIcon, ChevronDownIcon } from '../common/Icons';

const LANGUAGES: { code: Language; label: string; nativeLabel: string }[] = [
  { code: 'en', label: 'English', nativeLabel: 'EN' },
  { code: 'fr', label: 'Français', nativeLabel: 'FR' },
  { code: 'ar', label: 'العربية', nativeLabel: 'AR' },
];

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handler(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open]);

  const currentLang = LANGUAGES.find((l) => l.code === language) ?? LANGUAGES[0];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        id="lang-switcher-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t('language.current', { language: t(`lang.${language}`) })}
        onClick={() => setOpen((v) => !v)}
        className="topbar-control flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border ui-border ui-surface-soft ui-hover transition-all text-sm font-medium ui-text-secondary"
      >
        <GlobeIcon size={14} className="ui-text-muted" />
        <span className="text-xs font-semibold">{currentLang.nativeLabel}</span>
        <ChevronDownIcon
          size={12}
          className={`topbar-language-chevron ui-text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t('language.select')}
          className="absolute end-0 top-full mt-2 w-40 z-50 rounded-xl border ui-dropdown shadow-2xl overflow-hidden animate-fade-in"
        >
          <div className="px-3 py-2 border-b ui-border">
            <p className="text-xs font-semibold uppercase tracking-widest ui-text-muted">
              {t('language.label')}
            </p>
          </div>
          <ul className="py-1">
            {LANGUAGES.map((lang) => {
              const isSelected = lang.code === language;
              return (
                <li key={lang.code}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      setLanguage(lang.code);
                      setOpen(false);
                    }}
                    className={`w-full min-h-11 flex items-center justify-between gap-3 px-3 py-2.5 text-sm transition-colors
                      ${isSelected
                        ? 'bg-blue-500/15 text-blue-300'
                        : 'ui-text-secondary ui-hover'
                      }`}
                  >
                    <span>{t(`lang.${lang.code}`)}</span>
                    <span className={`text-xs font-bold ${isSelected ? 'text-blue-500' : 'ui-text-muted'}`}>
                      {lang.nativeLabel}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
