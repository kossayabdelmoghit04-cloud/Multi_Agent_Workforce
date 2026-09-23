// ─────────────────────────────────────────────────────────────────
// Dashboard TypeScript Types — Multi-Agent Workforce
// ─────────────────────────────────────────────────────────────────

// ─── KPI ─────────────────────────────────────────────────────────
export type TrendDirection = 'up' | 'down' | 'neutral';

export interface KpiItem {
  id: string;
  label: string;
  value: number | string;
  trend?: number;          // percentage, positive = up, negative = down
  trendDirection?: TrendDirection;
  unit?: string;
  icon: string;            // icon key referencing Icons.tsx
  color: 'violet' | 'cyan' | 'emerald' | 'amber';
}

// ─── Agent Orchestration ─────────────────────────────────────────
export type NodeStatus = 'active' | 'idle' | 'error' | 'queued';

export interface OrchestrationNode {
  id: string;
  labelKey: string;
  type: 'orchestrator' | 'agent' | 'output';
  status: NodeStatus;
  subtitleKey?: string;
}

export interface OrchestrationEdge {
  from: string;
  to: string;
  label?: string;
  animated?: boolean;
}

export interface OrchestrationFlow {
  nodes: OrchestrationNode[];
  edges: OrchestrationEdge[];
}

// ─── Execution Metrics ───────────────────────────────────────────
export interface SplineDataPoint {
  date: string;
  value: number;
}

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

export interface ExecutionMetrics {
  splineData: SplineDataPoint[];
  donutSegments: DonutSegment[];
  successRate: number;
  totalExecutions: number;
}

// ─── Notifications ───────────────────────────────────────────────
export type NotificationType = 'success' | 'warning' | 'info' | 'error';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  titleKey: string;
  bodyKey: string;
  minutesAgo: number;
  read: boolean;
}

// ─── Recent Tasks ────────────────────────────────────────────────
export type TaskStatus = 'completed' | 'running' | 'failed' | 'pending' | 'queued';

export interface RecentTask {
  id: string;
  nameKey: string;
  agentKey: string;
  status: TaskStatus;
  durationSeconds: number | null;
  startedMinutesAgo: number | null;
}

// ─── KPI Summary ─────────────────────────────────────────────────
export interface DashboardKpis {
  activeAgents: KpiItem;
  workflows: KpiItem;
  tasks: KpiItem;
  teamMembers: KpiItem;   // value injected from real API
}
