// ─────────────────────────────────────────────────────────────────
// DashboardFooter — Footer with copyright, version & status
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

import { useLanguage } from '../../i18n/LanguageContext';

export function DashboardFooter() {
  const { t } = useLanguage();

  return (
    <footer className="mt-8 pt-6 pb-2 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
      <div className="flex items-center gap-2">
        <span>{t('footer.copyright')}</span>
      </div>

      <div className="flex items-center gap-4">
        <span className="inline-flex items-center gap-1.5 text-slate-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          Systems Operational
        </span>
        <span className="text-slate-600">•</span>
        <span className="font-mono text-slate-400">
          {t('footer.version')} 2.4.0
        </span>
      </div>
    </footer>
  );
}
