import { useLanguage } from '../../i18n/LanguageContext';

export function PreviewBadge() {
  const { t } = useLanguage();

  return (
    <span
      className="inline-flex items-center rounded-full border ui-border ui-surface-soft px-2 py-0.5 text-xs font-semibold ui-text-secondary whitespace-nowrap"
      data-provenance="preview"
    >
      {t('common.preview')}
    </span>
  );
}
