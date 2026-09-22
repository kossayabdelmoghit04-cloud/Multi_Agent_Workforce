// ─────────────────────────────────────────────────────────────────
// DashboardHeader — Greeting, date, and context line
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

import { useMemo } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../auth/AuthContext';
import { useOrganizations } from '../../organizations/OrganizationContext';
import { SparklesIcon } from '../common/Icons';

function getGreetingKey(): 'dashboard.greeting.morning' | 'dashboard.greeting.afternoon' | 'dashboard.greeting.evening' {
  const hour = new Date().getHours();
  if (hour < 12) return 'dashboard.greeting.morning';
  if (hour < 18) return 'dashboard.greeting.afternoon';
  return 'dashboard.greeting.evening';
}

function formatDate(lang: string): string {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA' : lang === 'fr' ? 'fr-FR' : 'en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());
}

export function DashboardHeader() {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const { currentOrganization } = useOrganizations();

  const greetingKey = useMemo(() => getGreetingKey(), []);
  const dateStr = useMemo(() => formatDate(language), [language]);
  const firstName = user?.name?.split(' ')[0] ?? '';

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between mb-6 animate-slide-up">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <SparklesIcon size={16} className="text-blue-400" />
          <span className="text-xs font-semibold uppercase tracking-widest text-blue-400">
            {currentOrganization?.name ?? 'Dashboard'}
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight leading-tight">
          {t(greetingKey)}{firstName ? `, ${firstName}` : ''} 👋
        </h1>
        <p className="mt-1 text-sm text-slate-400">{t('dashboard.subtitle')}</p>
      </div>
      <div className="flex-shrink-0 text-sm text-slate-500 sm:text-end mt-1">
        {dateStr}
      </div>
    </div>
  );
}
