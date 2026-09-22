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
  label: string;
  type: 'orchestrator' | 'agent' | 'output';
  status: NodeStatus;
  subtitle?: string;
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
  label: string;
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
  title: string;
  body: string;
  time: string;           // relative time string, e.g. "2m ago"
  read: boolean;
}

// ─── Recent Tasks ────────────────────────────────────────────────
export type TaskStatus = 'completed' | 'running' | 'failed' | 'pending' | 'queued';

export interface RecentTask {
  id: string;
  name: string;
  agent: string;
  status: TaskStatus;
  duration: string;       // e.g. "1m 23s"
  startedAt: string;      // relative time string
}

// ─── KPI Summary ─────────────────────────────────────────────────
export interface DashboardKpis {
  activeAgents: KpiItem;
  workflows: KpiItem;
  tasks: KpiItem;
  teamMembers: KpiItem;   // value injected from real API
}
