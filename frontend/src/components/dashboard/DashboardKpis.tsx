/* oxlint-disable react/set-state-in-effect */
// ─────────────────────────────────────────────────────────────────
// DashboardKpis — 4-Card KPI Grid (3 Mocks + 1 Real API for Members)
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from 'react';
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
  const organizationId = currentOrganization?.id;

  const [memberCount, setMemberCount] = useState<number | null>(null);
  const [loadingMembers, setLoadingMembers] = useState<boolean>(true);
  const [membersError, setMembersError] = useState<boolean>(false);

  const fetchMemberCount = useCallback(() => {
    let isMounted = true;
    if (!organizationId) {
      setMemberCount(null);
      setLoadingMembers(false);
      setMembersError(false);
      return () => { isMounted = false; };
    }

    setLoadingMembers(true);
    setMembersError(false);
    organizationMembersApi
      .list(organizationId)
      .then((members) => {
        if (isMounted) {
          setMemberCount(Array.isArray(members) ? members.length : 0);
          setMembersError(false);
          setLoadingMembers(false);
        }
      })
      .catch((err) => {
        console.error('Failed to load team members for KPI:', err);
        if (isMounted) {
          setMemberCount(null);
          setMembersError(true);
          setLoadingMembers(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [organizationId]);

  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => fetchMemberCount(), [fetchMemberCount]);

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
      value: memberCount ?? '—',
      icon: 'team',
      color: 'emerald',
      trend: undefined,
    },
  ];

  return (
    <div className="dashboard-grid mb-6">
      <StatCard kpi={kpis[0]} preview />
      <StatCard kpi={kpis[1]} preview />
      <StatCard kpi={kpis[2]} preview />
      {loadingMembers ? (
        <StatCardSkeleton />
      ) : (
        <StatCard
          kpi={kpis[3]}
          errorLabel={membersError ? t('kpi.membersUnavailable') : undefined}
          onRetry={membersError ? fetchMemberCount : undefined}
        />
      )}
    </div>
  );
}
