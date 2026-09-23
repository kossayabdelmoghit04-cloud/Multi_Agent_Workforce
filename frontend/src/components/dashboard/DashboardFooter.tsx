// ─────────────────────────────────────────────────────────────────
// DashboardFooter — Footer with copyright, version & status
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

import { useLanguage } from '../../i18n/LanguageContext';

export function DashboardFooter() {
  const { t } = useLanguage();

  return (
    <footer className="mt-8 pt-6 pb-2 border-t ui-border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs ui-text-muted">
      <div className="flex items-center gap-2">
        <span>{t('footer.copyright', { year: new Date().getFullYear() })}</span>
      </div>

      <div className="flex items-center gap-4">
        <span className="inline-flex items-center gap-1.5 ui-text-secondary">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          {t('footer.systemsOperational')}
        </span>
        <span className="ui-text-muted">•</span>
        <span className="font-mono ui-text-secondary">
          {t('footer.version')} 2.4.0
        </span>
      </div>
    </footer>
  );
}
