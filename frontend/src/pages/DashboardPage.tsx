// ─────────────────────────────────────────────────────────────────
// DashboardPage — Multi-Agent Workforce Dashboard Main Page
// Pixel-perfect dark premium SaaS UI
// ─────────────────────────────────────────────────────────────────

import { DashboardHeader } from '../components/dashboard/DashboardHeader';
import { DashboardKpis } from '../components/dashboard/DashboardKpis';
import { AgentOrchestration } from '../components/dashboard/AgentOrchestration';
import { ExecutionOverview } from '../components/dashboard/ExecutionOverview';
import { RecentTasks } from '../components/dashboard/RecentTasks';
import { TeamMembersCard } from '../components/dashboard/TeamMembersCard';
import { PendingInvitationsCard } from '../components/dashboard/PendingInvitationsCard';
import { QuickActions } from '../components/dashboard/QuickActions';
import { NotificationsPanel } from '../components/dashboard/NotificationsPanel';
import { DashboardFooter } from '../components/dashboard/DashboardFooter';

export function DashboardPage() {
  return (
    <div className="max-w-[1600px] mx-auto space-y-6">
      {/* 1. Header with greeting, date & organization */}
      <DashboardHeader />

      {/* 2. Top-level Metric Cards (4 KPIs) */}
      <DashboardKpis />

      {/* 3. Main Dashboard Grid (Left Content + Right Sidebar) */}
      <div className="dashboard-main-grid">
        {/* Primary Operational Column */}
        <div className="flex flex-col gap-6 min-w-0">
          {/* Live Agent Topology */}
          <AgentOrchestration />

          {/* Execution Trends & Donut Breakdown */}
          <ExecutionOverview />

          {/* Recent Tasks Activity Table */}
          <RecentTasks />

          {/* Team & Invitations Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <TeamMembersCard />
            <PendingInvitationsCard />
          </div>
        </div>

        {/* Secondary Auxiliary Column (Quick Actions & Notifications) */}
        <div className="flex flex-col gap-6">
          <QuickActions />
          <NotificationsPanel />
        </div>
      </div>

      {/* 4. Dashboard Footer */}
      <DashboardFooter />
    </div>
  );
}
