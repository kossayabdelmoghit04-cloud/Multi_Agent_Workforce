// ─────────────────────────────────────────────────────────────────
// ThemeSwitcher — Dark / Light toggle with localStorage persistence
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

import { useEffect, useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { getInitialTheme, persistTheme, type Theme } from '../../theme';
import { SunIcon, MoonIcon } from '../common/Icons';

export function ThemeSwitcher() {
  const { t } = useLanguage();
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    persistTheme(theme);
  }, [theme]);

  const toggle = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      id="theme-toggle-btn"
      aria-label={isDark ? t('theme.switchToLight') : t('theme.switchToDark')}
      aria-pressed={isDark}
      onClick={toggle}
      className="icon-btn"
      title={isDark ? t('theme.light') : t('theme.dark')}
    >
      {isDark ? <SunIcon size={16} /> : <MoonIcon size={16} />}
    </button>
  );
}
