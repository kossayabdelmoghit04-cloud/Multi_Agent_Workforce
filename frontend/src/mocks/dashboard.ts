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
      label: 'Orchestrator',
      type: 'orchestrator',
      status: 'active',
      subtitle: 'Main controller',
    },
    {
      id: 'research',
      label: 'Research Agent',
      type: 'agent',
      status: 'active',
      subtitle: 'Web scraping & data',
    },
    {
      id: 'writer',
      label: 'Writer Agent',
      type: 'agent',
      status: 'active',
      subtitle: 'Content generation',
    },
    {
      id: 'reviewer',
      label: 'Review Agent',
      type: 'agent',
      status: 'idle',
      subtitle: 'QA validation',
    },
    {
      id: 'output',
      label: 'Output',
      type: 'output',
      status: 'queued',
      subtitle: 'Final delivery',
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
    { label: 'Mon', value: 42 },
    { label: 'Tue', value: 67 },
    { label: 'Wed', value: 53 },
    { label: 'Thu', value: 88 },
    { label: 'Fri', value: 72 },
    { label: 'Sat', value: 39 },
    { label: 'Sun', value: 91 },
  ],
  donutSegments: [
    { label: 'Completed', value: 72, color: '#6366f1' },
    { label: 'Failed', value: 12, color: '#ef4444' },
    { label: 'Pending', value: 16, color: '#374151' },
  ],
  successRate: 72,
  totalExecutions: 284,
};

// ─── Notifications ──────────────────────────────────────────────
export const mockNotifications: NotificationItem[] = [
  {
    id: 'n1',
    type: 'success',
    title: 'Workflow completed',
    body: 'Content pipeline ran successfully in 4m 12s.',
    time: '2m ago',
    read: false,
  },
  {
    id: 'n2',
    type: 'warning',
    title: 'Agent latency spike',
    body: 'Research Agent response time exceeded 8s threshold.',
    time: '14m ago',
    read: false,
  },
  {
    id: 'n3',
    type: 'error',
    title: 'Task failed',
    body: 'SEO audit task failed due to API rate limit.',
    time: '1h ago',
    read: true,
  },
  {
    id: 'n4',
    type: 'info',
    title: 'New agent available',
    body: 'Analytics Agent v2.1 is ready for deployment.',
    time: '3h ago',
    read: true,
  },
];

// ─── Recent Tasks ────────────────────────────────────────────────
export const mockRecentTasks: RecentTask[] = [
  {
    id: 't1',
    name: 'SEO Content Audit',
    agent: 'Research Agent',
    status: 'completed',
    duration: '4m 12s',
    startedAt: '2m ago',
  },
  {
    id: 't2',
    name: 'Blog Post Generation',
    agent: 'Writer Agent',
    status: 'running',
    duration: '1m 47s',
    startedAt: '5m ago',
  },
  {
    id: 't3',
    name: 'Competitor Analysis',
    agent: 'Research Agent',
    status: 'failed',
    duration: '0m 12s',
    startedAt: '1h ago',
  },
  {
    id: 't4',
    name: 'Social Media Copy',
    agent: 'Writer Agent',
    status: 'pending',
    duration: '—',
    startedAt: 'Queued',
  },
  {
    id: 't5',
    name: 'Quality Review',
    agent: 'Review Agent',
    status: 'queued',
    duration: '—',
    startedAt: 'Queued',
  },
];
