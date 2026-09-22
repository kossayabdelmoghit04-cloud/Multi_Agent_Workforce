// ─────────────────────────────────────────────────────────────────
// AgentOrchestration — Live Workflow Topology Visualization
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

import { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { mockOrchestrationFlow } from '../../mocks/dashboard';
import type { OrchestrationNode, NodeStatus } from '../../types/dashboard';
import { RobotIcon, WorkflowIcon, CheckCircleIcon } from '../common/Icons';

export function AgentOrchestration() {
  const { t } = useLanguage();
  const [selectedNode, setSelectedNode] = useState<string | null>(null);

  const activeCount = mockOrchestrationFlow.nodes.filter(
    (n) => n.status === 'active'
  ).length;

  function getStatusLabel(status: NodeStatus): string {
    switch (status) {
      case 'active':
        return t('orchestration.status.active');
      case 'idle':
        return t('orchestration.status.idle');
      case 'error':
        return t('orchestration.status.error');
      case 'queued':
        return t('orchestration.status.queued');
      default:
        return status;
    }
  }

  function getNodeIcon(type: OrchestrationNode['type']) {
    switch (type) {
      case 'orchestrator':
        return <WorkflowIcon size={16} className="text-blue-400" />;
      case 'agent':
        return <RobotIcon size={16} className="text-violet-400" />;
      case 'output':
        return <CheckCircleIcon size={16} className="text-emerald-400" />;
    }
  }

  return (
    <div className="card p-5 animate-slide-up flex flex-col justify-between">
      {/* Card Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-white tracking-tight">
              {t('orchestration.title')}
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20">
              <span className="node-pulse node-pulse--active" />
              {activeCount} {t('orchestration.status.active')}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            {t('orchestration.subtitle')}
          </p>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            {t('orchestration.status.active')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-slate-500" />
            {t('orchestration.status.idle')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            {t('orchestration.status.queued')}
          </span>
        </div>
      </div>

      {/* SVG Canvas Topology */}
      <div className="relative w-full overflow-x-auto rounded-xl bg-slate-950/40 border border-slate-800/60 p-2">
        <svg
          viewBox="0 0 720 250"
          className="w-full h-auto min-w-[580px] select-none"
          aria-label="Agent Orchestration Topology Diagram"
        >
          <defs>
            <linearGradient id="edgeActiveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.8" />
            </linearGradient>
            <linearGradient id="edgeIdleGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#475569" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#475569" stopOpacity="0.4" />
            </linearGradient>
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Connectors (Edges) */}
          <g className="edges" fill="none" strokeWidth="2">
            {/* Orchestrator -> Research (Active) */}
            <path
              d="M 175 125 C 225 125, 225 45, 275 45"
              stroke="url(#edgeActiveGrad)"
              strokeDasharray="6 4"
              className="animate-pulse"
            />
            {/* Orchestrator -> Writer (Active) */}
            <path
              d="M 175 125 L 275 125"
              stroke="url(#edgeActiveGrad)"
              strokeDasharray="6 4"
              className="animate-pulse"
            />
            {/* Orchestrator -> Reviewer (Idle) */}
            <path
              d="M 175 125 C 225 125, 225 205, 275 205"
              stroke="url(#edgeIdleGrad)"
            />

            {/* Research -> Output */}
            <path
              d="M 445 45 C 495 45, 495 125, 545 125"
              stroke="url(#edgeIdleGrad)"
            />
            {/* Writer -> Output */}
            <path
              d="M 445 125 L 545 125"
              stroke="url(#edgeIdleGrad)"
            />
            {/* Reviewer -> Output */}
            <path
              d="M 445 205 C 495 205, 495 125, 545 125"
              stroke="url(#edgeIdleGrad)"
            />
          </g>

          {/* Node 1: Orchestrator */}
          <g
            transform="translate(25, 85)"
            className="cursor-pointer transition-transform hover:scale-[1.02]"
            onClick={() => setSelectedNode('orchestrator')}
          >
            <rect
              width="150"
              height="80"
              rx="12"
              fill="#0f172a"
              stroke={selectedNode === 'orchestrator' ? '#60a5fa' : '#334155'}
              strokeWidth={selectedNode === 'orchestrator' ? '2' : '1'}
              className="transition-colors"
            />
            <foreignObject width="150" height="80">
              <div className="w-full h-full p-3 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <div className="p-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20">
                    <WorkflowIcon size={16} className="text-blue-400" />
                  </div>
                  <span className="node-pulse node-pulse--active" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-white truncate">Orchestrator</div>
                  <div className="text-[10px] text-slate-400 truncate">Main controller</div>
                </div>
              </div>
            </foreignObject>
          </g>

          {/* Node 2: Research Agent */}
          <g
            transform="translate(275, 15)"
            className="cursor-pointer transition-transform hover:scale-[1.02]"
            onClick={() => setSelectedNode('research')}
          >
            <rect
              width="170"
              height="60"
              rx="10"
              fill="#0f172a"
              stroke={selectedNode === 'research' ? '#a78bfa' : '#334155'}
              strokeWidth={selectedNode === 'research' ? '2' : '1'}
              className="transition-colors"
            />
            <foreignObject width="170" height="60">
              <div className="w-full h-full px-3 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 truncate">
                  <div className="p-1.5 rounded-lg bg-violet-500/10 border border-violet-500/20 flex-shrink-0">
                    <RobotIcon size={14} className="text-violet-400" />
                  </div>
                  <div className="truncate">
                    <div className="text-xs font-semibold text-white truncate">Research Agent</div>
                    <div className="text-[10px] text-slate-400 truncate">Web scraping & data</div>
                  </div>
                </div>
                <span className="node-pulse node-pulse--active" />
              </div>
            </foreignObject>
          </g>

          {/* Node 3: Writer Agent */}
          <g
            transform="translate(275, 95)"
            className="cursor-pointer transition-transform hover:scale-[1.02]"
            onClick={() => setSelectedNode('writer')}
          >
            <rect
              width="170"
              height="60"
              rx="10"
              fill="#0f172a"
              stroke={selectedNode === 'writer' ? '#a78bfa' : '#334155'}
              strokeWidth={selectedNode === 'writer' ? '2' : '1'}
              className="transition-colors"
            />
            <foreignObject width="170" height="60">
              <div className="w-full h-full px-3 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 truncate">
                  <div className="p-1.5 rounded-lg bg-violet-500/10 border border-violet-500/20 flex-shrink-0">
                    <RobotIcon size={14} className="text-violet-400" />
                  </div>
                  <div className="truncate">
                    <div className="text-xs font-semibold text-white truncate">Writer Agent</div>
                    <div className="text-[10px] text-slate-400 truncate">Content generation</div>
                  </div>
                </div>
                <span className="node-pulse node-pulse--active" />
              </div>
            </foreignObject>
          </g>

          {/* Node 4: Reviewer Agent */}
          <g
            transform="translate(275, 175)"
            className="cursor-pointer transition-transform hover:scale-[1.02]"
            onClick={() => setSelectedNode('reviewer')}
          >
            <rect
              width="170"
              height="60"
              rx="10"
              fill="#0f172a"
              stroke={selectedNode === 'reviewer' ? '#94a3b8' : '#334155'}
              strokeWidth={selectedNode === 'reviewer' ? '2' : '1'}
              className="transition-colors"
            />
            <foreignObject width="170" height="60">
              <div className="w-full h-full px-3 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 truncate">
                  <div className="p-1.5 rounded-lg bg-slate-700/20 border border-slate-700 flex-shrink-0">
                    <RobotIcon size={14} className="text-slate-400" />
                  </div>
                  <div className="truncate">
                    <div className="text-xs font-semibold text-white truncate">Review Agent</div>
                    <div className="text-[10px] text-slate-400 truncate">QA validation</div>
                  </div>
                </div>
                <span className="node-pulse node-pulse--idle" />
              </div>
            </foreignObject>
          </g>

          {/* Node 5: Output */}
          <g
            transform="translate(545, 85)"
            className="cursor-pointer transition-transform hover:scale-[1.02]"
            onClick={() => setSelectedNode('output')}
          >
            <rect
              width="150"
              height="80"
              rx="12"
              fill="#0f172a"
              stroke={selectedNode === 'output' ? '#34d399' : '#334155'}
              strokeWidth={selectedNode === 'output' ? '2' : '1'}
              className="transition-colors"
            />
            <foreignObject width="150" height="80">
              <div className="w-full h-full p-3 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                    <CheckCircleIcon size={16} className="text-emerald-400" />
                  </div>
                  <span className="node-pulse node-pulse--queued" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-white truncate">Final Output</div>
                  <div className="text-[10px] text-slate-400 truncate">Final delivery</div>
                </div>
              </div>
            </foreignObject>
          </g>
        </svg>
      </div>

      {/* Selected Node Details Ribbon */}
      {selectedNode && (
        <div className="mt-3 px-3 py-2 rounded-lg bg-slate-800/40 border border-slate-700/50 flex items-center justify-between text-xs animate-fade-in">
          {(() => {
            const node = mockOrchestrationFlow.nodes.find((n) => n.id === selectedNode);
            if (!node) return null;
            return (
              <>
                <div className="flex items-center gap-2">
                  {getNodeIcon(node.type)}
                  <span className="font-semibold text-white">{node.label}</span>
                  <span className="text-slate-400">— {node.subtitle}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`node-pulse node-pulse--${node.status}`} />
                  <span className="font-medium text-slate-300">
                    {getStatusLabel(node.status)}
                  </span>
                </div>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}
