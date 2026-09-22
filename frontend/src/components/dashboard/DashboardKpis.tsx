/* oxlint-disable react/set-state-in-effect */
// ─────────────────────────────────────────────────────────────────
// DashboardKpis — 4-Card KPI Grid (3 Mocks + 1 Real API for Members)
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

import { useState, useEffect } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useOrganizations } from '../../organizations/OrganizationContext';
import { organizationMembersApi } from '../../api/organizationMembers';
import { mockDashboardKpis } from '../../mocks/dashboard';
import { StatCard } from './StatCard';
import { StatCardSkeleton } from '../common/Skeleton';
import type { KpiItem } from '../../types/dashboard';

export function DashboardKpis() {
  const { t } = useLanguage();
  const { currentOrganization } = useOrganizations();

  const [memberCount, setMemberCount] = useState<number | null>(null);
  const [loadingMembers, setLoadingMembers] = useState<boolean>(true);

  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => {
    let isMounted = true;
    if (!currentOrganization?.id) {
      setMemberCount(0);
      setLoadingMembers(false);
      return;
    }

    setLoadingMembers(true);
    organizationMembersApi
      .list(currentOrganization.id)
      .then((members) => {
        if (isMounted) {
          setMemberCount(Array.isArray(members) ? members.length : 0);
          setLoadingMembers(false);
        }
      })
      .catch((err) => {
        console.error('Failed to load team members for KPI:', err);
        if (isMounted) {
          setMemberCount(0);
          setLoadingMembers(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [currentOrganization?.id]);

  const kpis: KpiItem[] = [
    {
      ...mockDashboardKpis.activeAgents,
      label: t('kpi.activeAgents'),
    },
    {
      ...mockDashboardKpis.workflows,
      label: t('kpi.workflows'),
    },
    {
      ...mockDashboardKpis.tasks,
      label: t('kpi.tasks'),
    },
    {
      id: 'team-members',
      label: t('kpi.teamMembers'),
      value: memberCount ?? 0,
      icon: 'team',
      color: 'emerald',
      trend: undefined,
    },
  ];

  return (
    <div className="dashboard-grid mb-6">
      <StatCard kpi={kpis[0]} />
      <StatCard kpi={kpis[1]} />
      <StatCard kpi={kpis[2]} />
      {loadingMembers ? (
        <StatCardSkeleton />
      ) : (
        <StatCard kpi={kpis[3]} />
      )}
    </div>
  );
}
