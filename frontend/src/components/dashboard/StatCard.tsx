// ─────────────────────────────────────────────────────────────────
// StatCard — KPI Metric Card Component
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

import type { ComponentType } from 'react';
import type { KpiItem } from '../../types/dashboard';
import {
  RobotIcon,
  WorkflowIcon,
  TaskIcon,
  TeamIcon,
  SparklesIcon,
  TrendUpIcon,
  TrendDownIcon,
} from '../common/Icons';
import { useLanguage } from '../../i18n/LanguageContext';
import { formatNumber, formatPercent } from '../../i18n/format';
import { PreviewBadge } from './PreviewBadge';

interface StatCardProps {
  kpi: KpiItem;
  preview?: boolean;
  errorLabel?: string;
  onRetry?: () => void;
}

function renderIcon(iconKey: string, colorClass: string) {
  const props = { size: 20 };
  let IconComponent: ComponentType<{ size?: number; className?: string }>;

  switch (iconKey) {
    case 'robot':
      IconComponent = RobotIcon;
      break;
    case 'workflow':
      IconComponent = WorkflowIcon;
      break;
    case 'task':
      IconComponent = TaskIcon;
      break;
    case 'team':
      IconComponent = TeamIcon;
      break;
    default:
      IconComponent = SparklesIcon;
  }

  return (
    <div className={`kpi-icon kpi-icon--${colorClass}`} aria-hidden="true">
      <IconComponent {...props} />
    </div>
  );
}

export function StatCard({ kpi, preview = false, errorLabel, onRetry }: StatCardProps) {
  const { t, language } = useLanguage();
  const isPositive = kpi.trend !== undefined && (kpi.trendDirection === 'up' || kpi.trend > 0);
  const isNegative = kpi.trend !== undefined && (kpi.trendDirection === 'down' || kpi.trend < 0);

  return (
    <div className="card p-5 flex flex-col justify-between gap-4 animate-slide-up transition-all duration-200">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium ui-text-secondary">
            {kpi.label}
          </span>
          {preview && <PreviewBadge />}
        </div>
        {renderIcon(kpi.icon, kpi.color)}
      </div>

      <div className="flex items-baseline justify-between gap-2 mt-1">
        <div className="flex items-baseline gap-1">
          <span className="text-3xl font-bold tracking-tight ui-text-primary">
            {typeof kpi.value === 'number' ? formatNumber(kpi.value, language) : kpi.value}
          </span>
          {kpi.unit && (
            <span className="text-xs font-medium ui-text-muted">{kpi.unit}</span>
          )}
        </div>

        {kpi.trend !== undefined && (
          <span
            className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${
              isPositive
                ? 'trend-positive'
                : isNegative
                ? 'trend-negative'
                : 'trend-neutral'
            }`}
          >
            {isPositive && <TrendUpIcon size={12} strokeWidth={2.5} />}
            {isNegative && <TrendDownIcon size={12} strokeWidth={2.5} />}
            {isPositive ? `+${formatPercent(Math.abs(kpi.trend), language)}` : formatPercent(kpi.trend, language)}
          </span>
        )}
      </div>
      {errorLabel && (
        <div className="flex items-center justify-between gap-2" role="alert">
          <span className="text-xs ui-text-muted">{errorLabel}</span>
          {onRetry && (
            <button type="button" onClick={onRetry} className="text-xs font-semibold text-blue-500 rounded px-2 py-1">
              {t('common.retry')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
