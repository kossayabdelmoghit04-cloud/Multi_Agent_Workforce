import { useState, type KeyboardEvent } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { TranslationKey } from '../../i18n/translations';
import { mockOrchestrationFlow } from '../../mocks/dashboard';
import type { OrchestrationNode, NodeStatus } from '../../types/dashboard';
import { RobotIcon, WorkflowIcon, CheckCircleIcon } from '../common/Icons';
import { formatNumber } from '../../i18n/format';
import { PreviewBadge } from './PreviewBadge';

const layout: Record<string, { x: number; y: number; width: number; height: number }> = {
  orchestrator: { x: 25, y: 85, width: 150, height: 80 },
  research: { x: 275, y: 15, width: 170, height: 60 },
  writer: { x: 275, y: 95, width: 170, height: 60 },
  reviewer: { x: 275, y: 175, width: 170, height: 60 },
  output: { x: 545, y: 85, width: 150, height: 80 },
};

const selectionColors: Record<string, string> = {
  orchestrator: '#3b82f6', research: '#8b5cf6', writer: '#8b5cf6', reviewer: '#64748b', output: '#10b981',
};

export function AgentOrchestration() {
  const { t, isRtl, language } = useLanguage();
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const activeCount = mockOrchestrationFlow.nodes.filter((node) => node.status === 'active').length;

  const nodeLabel = (node: OrchestrationNode) => t(node.labelKey as TranslationKey);
  const nodeSubtitle = (node: OrchestrationNode) => node.subtitleKey ? t(node.subtitleKey as TranslationKey) : '';
  const statusLabel = (status: NodeStatus) => t(`orchestration.status.${status}`);

  function getNodeIcon(type: OrchestrationNode['type'], size = 16) {
    if (type === 'orchestrator') return <WorkflowIcon size={size} className="text-blue-500" />;
    if (type === 'output') return <CheckCircleIcon size={size} className="text-emerald-500" />;
    return <RobotIcon size={size} className="text-violet-500" />;
  }

  function selectWithKeyboard(event: KeyboardEvent<SVGGElement>, id: string) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setSelectedNode(id);
    }
  }

  const selected = mockOrchestrationFlow.nodes.find((node) => node.id === selectedNode);

  return (
    <section className="card p-5 animate-slide-up flex flex-col justify-between" aria-labelledby="orchestration-title">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="orchestration-title" className="text-base font-bold ui-text-primary tracking-tight">{t('orchestration.title')}</h2>
            <PreviewBadge />
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-status-success ring-1 ring-emerald-500/20">
              <span className="node-pulse node-pulse--active" aria-hidden="true" />
              {formatNumber(activeCount, language)} {t('orchestration.status.active')}
            </span>
          </div>
          <p className="text-xs ui-text-secondary mt-1">{t('orchestration.subtitle')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs ui-text-secondary">
          {(['active', 'idle', 'queued'] as NodeStatus[]).map((status) => (
            <span key={status} className="inline-flex items-center gap-1.5">
              <span className={`node-pulse node-pulse--${status}`} aria-hidden="true" />{statusLabel(status)}
            </span>
          ))}
        </div>
      </div>

      <div className="orchestration-ltr relative w-full overflow-x-auto rounded-xl visualization-surface border p-2" dir="ltr">
        <svg viewBox="0 0 720 250" className="w-full h-auto min-w-[620px] select-none" role="group" aria-label={t('orchestration.diagramLabel')}>
          <defs>
            <linearGradient id="edgeActiveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.85" />
            </linearGradient>
          </defs>
          <g fill="none" strokeWidth="2">
            <path d="M 175 125 C 225 125, 225 45, 275 45" stroke="url(#edgeActiveGrad)" strokeDasharray="6 4" />
            <path d="M 175 125 L 275 125" stroke="url(#edgeActiveGrad)" strokeDasharray="6 4" />
            <path d="M 175 125 C 225 125, 225 205, 275 205" className="chart-grid-line" />
            <path d="M 445 45 C 495 45, 495 125, 545 125" className="chart-grid-line" />
            <path d="M 445 125 L 545 125" className="chart-grid-line" />
            <path d="M 445 205 C 495 205, 495 125, 545 125" className="chart-grid-line" />
          </g>

          {mockOrchestrationFlow.nodes.map((node) => {
            const box = layout[node.id];
            const large = box.height === 80;
            const label = nodeLabel(node);
            return (
              <g
                key={node.id}
                transform={`translate(${box.x}, ${box.y})`}
                role="button"
                tabIndex={0}
                aria-label={t('orchestration.selectNode', { name: label })}
                className="cursor-pointer focus-ring"
                onClick={() => setSelectedNode(node.id)}
                onKeyDown={(event) => selectWithKeyboard(event, node.id)}
              >
                <rect
                  width={box.width}
                  height={box.height}
                  rx={large ? 12 : 10}
                  className="visualization-node"
                  stroke={selectedNode === node.id ? selectionColors[node.id] : 'var(--color-border)'}
                  strokeWidth={selectedNode === node.id ? 2 : 1}
                />
                <foreignObject width={box.width} height={box.height}>
                  <div
                    dir={isRtl ? 'rtl' : 'ltr'}
                    className={`w-full h-full px-3 ${large ? 'py-3 flex-col justify-between' : 'py-2.5 items-center justify-between'} flex gap-2`}
                  >
                    <div className={`flex ${large ? 'w-full items-center justify-between' : 'items-center gap-2.5 min-w-0'}`}>
                      <div className="p-1.5 rounded-lg ui-surface-soft border ui-border flex-shrink-0">{getNodeIcon(node.type, large ? 16 : 14)}</div>
                      {!large && (
                        <div className="min-w-0">
                          <div className="text-xs font-semibold ui-text-primary truncate">{label}</div>
                          <div className="text-xs ui-text-muted truncate">{nodeSubtitle(node)}</div>
                        </div>
                      )}
                      <span className={`node-pulse node-pulse--${node.status}`} aria-hidden="true" />
                    </div>
                    {large && (
                      <div className="min-w-0">
                        <div className="text-xs font-semibold ui-text-primary truncate">{label}</div>
                        <div className="text-xs ui-text-muted truncate">{nodeSubtitle(node)}</div>
                      </div>
                    )}
                  </div>
                </foreignObject>
              </g>
            );
          })}
        </svg>
      </div>

      {selected && (
        <div className="mt-3 px-3 py-2 rounded-lg ui-surface-soft border ui-border flex flex-wrap items-center justify-between gap-2 text-xs animate-fade-in" role="status">
          <div className="flex items-center gap-2 min-w-0">
            {getNodeIcon(selected.type)}
            <span className="font-semibold ui-text-primary">{nodeLabel(selected)}</span>
            <span className="ui-text-secondary">— {nodeSubtitle(selected)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className={`node-pulse node-pulse--${selected.status}`} aria-hidden="true" />
            <span className="font-medium ui-text-secondary">{statusLabel(selected.status)}</span>
          </div>
        </div>
      )}
    </section>
  );
}
