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
  const { language, setLanguage } = useLanguage();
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
        aria-label={`Language: ${currentLang.label}`}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/8 hover:border-white/20 transition-all text-sm font-medium text-slate-300 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
      >
        <GlobeIcon size={14} className="text-slate-400" />
        <span className="text-xs font-semibold">{currentLang.nativeLabel}</span>
        <ChevronDownIcon
          size={12}
          className={`text-slate-500 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Select language"
          className="absolute end-0 top-full mt-2 w-40 z-50 rounded-xl border border-white/10 bg-[#0f1829] shadow-2xl overflow-hidden animate-fade-in"
        >
          <div className="px-3 py-2 border-b border-white/5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              Language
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
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm transition-colors
                      ${isSelected
                        ? 'bg-blue-500/15 text-blue-300'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                  >
                    <span>{lang.label}</span>
                    <span className={`text-xs font-bold ${isSelected ? 'text-blue-400' : 'text-slate-500'}`}>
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
