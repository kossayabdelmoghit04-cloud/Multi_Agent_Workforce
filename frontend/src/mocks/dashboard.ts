// ─────────────────────────────────────────────────────────────────
// Mock Data — Multi-Agent Workforce Dashboard
// Isolated typed mocks for features without a backend endpoint.
// Replace with real API calls once backend delivers those endpoints.
// ─────────────────────────────────────────────────────────────────

import type {
  DashboardKpis,
  ExecutionMetrics,
  NotificationItem,
  OrchestrationFlow,
  RecentTask,
} from '../types/dashboard';

// ─── KPI Mocks (non-REAL fields only; teamMembers injected from API) ──
export const mockDashboardKpis: Omit<DashboardKpis, 'teamMembers'> = {
  activeAgents: {
    id: 'active-agents',
    label: 'Active Agents',
    value: 12,
    trend: 20,
    trendDirection: 'up',
    icon: 'robot',
    color: 'violet',
  },
  workflows: {
    id: 'workflows',
    label: 'Workflows',
    value: 47,
    trend: 8,
    trendDirection: 'up',
    icon: 'workflow',
    color: 'cyan',
  },
  tasks: {
    id: 'tasks',
    label: 'Tasks Today',
    value: 284,
    trend: -3,
    trendDirection: 'down',
    icon: 'task',
    color: 'amber',
  },
};

// ─── Orchestration Flow ─────────────────────────────────────────
export const mockOrchestrationFlow: OrchestrationFlow = {
  nodes: [
    {
      id: 'orchestrator',
      labelKey: 'orchestration.node.orchestrator',
      type: 'orchestrator',
      status: 'active',
      subtitleKey: 'orchestration.node.orchestratorSubtitle',
    },
    {
      id: 'research',
      labelKey: 'orchestration.node.research',
      type: 'agent',
      status: 'active',
      subtitleKey: 'orchestration.node.researchSubtitle',
    },
    {
      id: 'writer',
      labelKey: 'orchestration.node.writer',
      type: 'agent',
      status: 'active',
      subtitleKey: 'orchestration.node.writerSubtitle',
    },
    {
      id: 'reviewer',
      labelKey: 'orchestration.node.reviewer',
      type: 'agent',
      status: 'idle',
      subtitleKey: 'orchestration.node.reviewerSubtitle',
    },
    {
      id: 'output',
      labelKey: 'orchestration.node.output',
      type: 'output',
      status: 'queued',
      subtitleKey: 'orchestration.node.outputSubtitle',
    },
  ],
  edges: [
    { from: 'orchestrator', to: 'research', animated: true },
    { from: 'orchestrator', to: 'writer', animated: true },
    { from: 'orchestrator', to: 'reviewer', animated: false },
    { from: 'research', to: 'output', animated: false },
    { from: 'writer', to: 'output', animated: false },
    { from: 'reviewer', to: 'output', animated: false },
  ],
};

// ─── Execution Metrics ──────────────────────────────────────────
export const mockExecutionMetrics: ExecutionMetrics = {
  splineData: [
    { date: '2026-09-21T12:00:00Z', value: 42 },
    { date: '2026-09-22T12:00:00Z', value: 67 },
    { date: '2026-09-23T12:00:00Z', value: 53 },
    { date: '2026-09-24T12:00:00Z', value: 88 },
    { date: '2026-09-25T12:00:00Z', value: 72 },
    { date: '2026-09-26T12:00:00Z', value: 39 },
    { date: '2026-09-27T12:00:00Z', value: 91 },
  ],
  donutSegments: [
    { label: 'Completed', value: 72, color: 'var(--chart-completed)' },
    { label: 'Failed', value: 12, color: 'var(--chart-failed)' },
    { label: 'Pending', value: 16, color: 'var(--chart-pending)' },
  ],
  successRate: 72,
  totalExecutions: 284,
};

// ─── Notifications ──────────────────────────────────────────────
export const mockNotifications: NotificationItem[] = [
  {
    id: 'n1',
    type: 'success',
    titleKey: 'notifications.mock.workflowCompletedTitle',
    bodyKey: 'notifications.mock.workflowCompletedBody',
    minutesAgo: 2,
    read: false,
  },
  {
    id: 'n2',
    type: 'warning',
    titleKey: 'notifications.mock.latencyTitle',
    bodyKey: 'notifications.mock.latencyBody',
    minutesAgo: 14,
    read: false,
  },
  {
    id: 'n3',
    type: 'error',
    titleKey: 'notifications.mock.taskFailedTitle',
    bodyKey: 'notifications.mock.taskFailedBody',
    minutesAgo: 60,
    read: true,
  },
  {
    id: 'n4',
    type: 'info',
    titleKey: 'notifications.mock.agentAvailableTitle',
    bodyKey: 'notifications.mock.agentAvailableBody',
    minutesAgo: 180,
    read: true,
  },
];

// ─── Recent Tasks ────────────────────────────────────────────────
export const mockRecentTasks: RecentTask[] = [
  {
    id: 't1',
    nameKey: 'tasks.mock.seoAudit',
    agentKey: 'tasks.mock.researchAgent',
    status: 'completed',
    durationSeconds: 252,
    startedMinutesAgo: 2,
  },
  {
    id: 't2',
    nameKey: 'tasks.mock.blogPost',
    agentKey: 'tasks.mock.writerAgent',
    status: 'running',
    durationSeconds: 107,
    startedMinutesAgo: 5,
  },
  {
    id: 't3',
    nameKey: 'tasks.mock.competitorAnalysis',
    agentKey: 'tasks.mock.researchAgent',
    status: 'failed',
    durationSeconds: 12,
    startedMinutesAgo: 60,
  },
  {
    id: 't4',
    nameKey: 'tasks.mock.socialCopy',
    agentKey: 'tasks.mock.writerAgent',
    status: 'pending',
    durationSeconds: null,
    startedMinutesAgo: null,
  },
  {
    id: 't5',
    nameKey: 'tasks.mock.qualityReview',
    agentKey: 'tasks.mock.reviewAgent',
    status: 'queued',
    durationSeconds: null,
    startedMinutesAgo: null,
  },
];
