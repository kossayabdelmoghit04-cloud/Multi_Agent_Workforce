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

interface StatCardProps {
  kpi: KpiItem;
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

export function StatCard({ kpi }: StatCardProps) {
  const isPositive = kpi.trend !== undefined && (kpi.trendDirection === 'up' || kpi.trend > 0);
  const isNegative = kpi.trend !== undefined && (kpi.trendDirection === 'down' || kpi.trend < 0);

  return (
    <div className="card p-5 flex flex-col justify-between gap-4 animate-slide-up hover:border-slate-700/80 transition-all duration-200">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-slate-400 truncate">
          {kpi.label}
        </span>
        {renderIcon(kpi.icon, kpi.color)}
      </div>

      <div className="flex items-baseline justify-between gap-2 mt-1">
        <div className="flex items-baseline gap-1">
          <span className="text-3xl font-bold tracking-tight text-white">
            {typeof kpi.value === 'number' ? kpi.value.toLocaleString() : kpi.value}
          </span>
          {kpi.unit && (
            <span className="text-xs font-medium text-slate-400">{kpi.unit}</span>
          )}
        </div>

        {kpi.trend !== undefined && (
          <span
            className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${
              isPositive
                ? 'text-emerald-400 bg-emerald-500/10 ring-1 ring-emerald-500/20'
                : isNegative
                ? 'text-rose-400 bg-rose-500/10 ring-1 ring-rose-500/20'
                : 'text-slate-400 bg-slate-500/10 ring-1 ring-slate-500/20'
            }`}
          >
            {isPositive && <TrendUpIcon size={12} strokeWidth={2.5} />}
            {isNegative && <TrendDownIcon size={12} strokeWidth={2.5} />}
            {isPositive ? `+${Math.abs(kpi.trend)}%` : `${kpi.trend}%`}
          </span>
        )}
      </div>
    </div>
  );
}
