// ─────────────────────────────────────────────────────────────────
// ExecutionOverview — Execution Metrics (Line Chart + Donut Chart)
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

import { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { mockExecutionMetrics } from '../../mocks/dashboard';
import { TrendUpIcon } from '../common/Icons';
import { formatNumber, formatPercent, formatWeekday } from '../../i18n/format';
import { PreviewBadge } from './PreviewBadge';

export function ExecutionOverview() {
  const { t, language } = useLanguage();
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const { splineData, donutSegments, successRate, totalExecutions } = mockExecutionMetrics;

  // Donut chart math
  const radius = 44;
  const circumference = 2 * Math.PI * radius; // ~276.46
  const segmentsWithOffsets = donutSegments.map((segment, index) => {
    const priorPercent = donutSegments
      .slice(0, index)
      .reduce((sum, s) => sum + s.value, 0);
    const strokeDasharray = `${(segment.value / 100) * circumference} ${circumference}`;
    const strokeDashoffset = -((priorPercent / 100) * circumference);
    return {
      ...segment,
      strokeDasharray,
      strokeDashoffset,
    };
  });

  // Spline chart coordinates
  const svgWidth = 400;
  const svgHeight = 140;
  const padX = 24;
  const padBottom = 26;
  const padTop = 16;
  const plotWidth = svgWidth - padX * 2;
  const plotHeight = svgHeight - padBottom - padTop;
  const maxVal = 100;

  const points = splineData.map((d, i) => {
    const x = padX + (i * plotWidth) / (splineData.length - 1);
    const y = padTop + plotHeight - (d.value / maxVal) * plotHeight;
    return { ...d, label: formatWeekday(d.date, language), x, y };
  });

  // Build smooth bezier curve
  const pathD = points.reduce((acc, pt, i, arr) => {
    if (i === 0) return `M ${pt.x},${pt.y}`;
    const prev = arr[i - 1];
    const cx1 = prev.x + (pt.x - prev.x) / 2;
    const cy1 = prev.y;
    const cx2 = prev.x + (pt.x - prev.x) / 2;
    const cy2 = pt.y;
    return `${acc} C ${cx1},${cy1} ${cx2},${cy2} ${pt.x},${pt.y}`;
  }, '');

  const areaD = `${pathD} L ${points[points.length - 1].x},${svgHeight - padBottom} L ${points[0].x},${svgHeight - padBottom} Z`;

  function getDonutLabel(label: string): string {
    if (label.toLowerCase().includes('completed')) return t('execution.completed');
    if (label.toLowerCase().includes('failed')) return t('execution.failed');
    if (label.toLowerCase().includes('pending')) return t('execution.pending');
    return label;
  }

  return (
    <div className="card p-5 animate-slide-up flex flex-col justify-between">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold ui-text-primary tracking-tight">
              {t('execution.title')}
            </h2>
            <PreviewBadge />
          </div>
          <p className="text-xs ui-text-secondary mt-0.5">
            {t('execution.subtitle')}
          </p>
        </div>

        {/* Highlight Stats Pill */}
        <div className="flex items-center gap-2">
          <div className="px-2.5 py-1 rounded-lg bg-blue-500/10 border border-blue-500/20 text-xs">
            <span className="ui-text-secondary me-1.5">{t('execution.totalExecutions')}:</span>
            <span className="font-bold text-blue-500">{formatNumber(totalExecutions, language)}</span>
          </div>
          <div className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs flex items-center gap-1 text-emerald-400">
            <TrendUpIcon size={12} strokeWidth={2.5} />
            <span className="font-bold">{formatPercent(successRate, language)}</span>
          </div>
        </div>
      </div>

      {/* Charts Grid: Left Spline + Right Donut */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-center min-w-0">
        {/* Spline Activity Chart (2 cols) */}
        <div className="md:col-span-2 flex flex-col justify-center">
          <div className="relative w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full h-auto overflow-visible select-none"
              role="group"
              aria-label={t('execution.trendLabel')}
            >
              <defs>
                <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="strokeGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#60a5fa" />
                  <stop offset="100%" stopColor="#a855f7" />
                </linearGradient>
              </defs>

              {/* Horizontal grid guide lines */}
              <line
                x1={padX}
                y1={padTop}
                x2={svgWidth - padX}
                y2={padTop}
                className="chart-grid-line"
                strokeDasharray="3 3"
                strokeOpacity="0.4"
              />
              <line
                x1={padX}
                y1={padTop + plotHeight / 2}
                x2={svgWidth - padX}
                y2={padTop + plotHeight / 2}
                className="chart-grid-line"
                strokeDasharray="3 3"
                strokeOpacity="0.4"
              />
              <line
                x1={padX}
                y1={svgHeight - padBottom}
                x2={svgWidth - padX}
                y2={svgHeight - padBottom}
                className="chart-grid-line"
                strokeOpacity="0.6"
              />

              {/* Area fill */}
              <path d={areaD} fill="url(#areaGradient)" />

              {/* Line stroke */}
              <path
                d={pathD}
                fill="none"
                stroke="url(#strokeGradient)"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Data points + labels */}
              {points.map((pt, i) => (
                <g key={pt.label} className="transition-all duration-150">
                  {/* Point circle */}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hoveredDay === i ? 5 : 3.5}
                    className="chart-point focus-ring cursor-pointer"
                    stroke="#60a5fa"
                    strokeWidth={hoveredDay === i ? 3 : 2}
                    onMouseEnter={() => setHoveredDay(i)}
                    onMouseLeave={() => setHoveredDay(null)}
                    onFocus={() => setHoveredDay(i)}
                    onBlur={() => setHoveredDay(null)}
                    tabIndex={0}
                    role="img"
                    aria-label={t('execution.dayValue', { day: pt.label, count: formatNumber(pt.value, language) })}
                  />

                  {/* Day Label */}
                  <text
                    x={pt.x}
                    y={svgHeight - 8}
                    textAnchor="middle"
                    fill={hoveredDay === i ? 'var(--color-text)' : 'var(--color-text-muted)'}
                    fontSize="12"
                    fontWeight={hoveredDay === i ? '600' : '400'}
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>

            {/* Hover Tooltip Floating Pill */}
            {hoveredDay !== null && (
              <div
                className="absolute -top-1 pointer-events-none px-2 py-0.5 rounded chart-tooltip border text-xs font-semibold shadow-lg animate-fade-in"
                style={{
                  left: `${(points[hoveredDay].x / svgWidth) * 100}%`,
                  transform: 'translateX(-50%)',
                }}
              >
                {t('execution.taskCount', { count: formatNumber(points[hoveredDay].value, language) })}
              </div>
            )}
          </div>
        </div>

        {/* Donut Chart (1 col) */}
        <div className="flex flex-col items-center justify-center">
          <div className="relative w-32 h-32 flex items-center justify-center">
            <svg
              className="w-full h-full -rotate-90 transform"
              viewBox="0 0 110 110"
              role="img"
              aria-label={t('execution.donutLabel')}
            >
              <circle
                cx="55"
                cy="55"
                r={radius}
                fill="transparent"
                className="chart-track"
                strokeWidth="11"
              />
              {segmentsWithOffsets.map((segment) => (
                <circle
                  key={segment.label}
                  cx="55"
                  cy="55"
                  r={radius}
                  fill="transparent"
                  stroke={segment.color}
                  strokeWidth="11"
                  strokeDasharray={segment.strokeDasharray}
                  strokeDashoffset={segment.strokeDashoffset}
                  strokeLinecap="round"
                  className="donut-segment"
                />
              ))}
            </svg>

            {/* Center Label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xl font-extrabold ui-text-primary tracking-tight">
                {formatPercent(successRate, language)}
              </span>
              <span className="text-xs ui-text-secondary font-medium">
                {t('execution.successRate')}
              </span>
            </div>
          </div>

          {/* Donut Legend */}
          <div className="flex flex-wrap items-center justify-center gap-3 mt-4 text-xs">
            {donutSegments.map((seg) => (
              <div key={seg.label} className="flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="ui-text-secondary">{getDonutLabel(seg.label)}</span>
                <span className="font-semibold ui-text-primary">{formatPercent(seg.value, language)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
