/* oxlint-disable react/set-state-in-effect */
// ─────────────────────────────────────────────────────────────────
// TeamMembersCard — Real Organization Team Members List
// Multi-Agent Workforce Dashboard
// Option A: Strictly NO fake presence indicators.
// ─────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../i18n/LanguageContext';
import { useOrganizations } from '../../organizations/OrganizationContext';
import { organizationMembersApi } from '../../api/organizationMembers';
import type { OrganizationMember, OrganizationRole } from '../../types/organization';
import { TeamMembersSkeleton } from '../common/Skeleton';
import { TeamIcon, RefreshIcon } from '../common/Icons';

function getInitials(name: string): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function getAvatarColor(name: string): string {
  const colors = [
    'bg-blue-600/30 text-blue-300 border-blue-500/30',
    'bg-violet-600/30 text-violet-300 border-violet-500/30',
    'bg-emerald-600/30 text-emerald-300 border-emerald-500/30',
    'bg-amber-600/30 text-amber-300 border-amber-500/30',
    'bg-rose-600/30 text-rose-300 border-rose-500/30',
    'bg-cyan-600/30 text-cyan-300 border-cyan-500/30',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export function TeamMembersCard() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { currentOrganization } = useOrganizations();

  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMembers = useCallback(async () => {
    if (!currentOrganization?.id) {
      setMembers([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await organizationMembersApi.list(currentOrganization.id);
      setMembers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load team members:', err);
      setError(t('team.error'));
    } finally {
      setLoading(false);
    }
  }, [currentOrganization, t]);

  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => {
    void fetchMembers();
  }, [fetchMembers]);

  function getRoleBadge(role: OrganizationRole, isOwner: boolean) {
    if (isOwner || role === 'owner') {
      return (
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">
          {t('team.role.owner')}
        </span>
      );
    }
    switch (role) {
      case 'admin':
        return (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20">
            {t('team.role.admin')}
          </span>
        );
      case 'manager':
        return (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            {t('team.role.manager')}
          </span>
        );
      case 'employee':
      default:
        return (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700">
            {t('team.role.employee')}
          </span>
        );
    }
  }

  return (
    <div className="card p-5 animate-slide-up flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-3">
        <div className="flex items-center gap-2">
          <TeamIcon size={18} className="text-slate-400" />
          <h2 className="text-base font-bold text-white tracking-tight">
            {t('team.title')}
          </h2>
          {!loading && members.length > 0 && (
            <span className="text-xs text-slate-500 font-medium">
              ({members.length})
            </span>
          )}
        </div>

        {currentOrganization && (
          <button
            type="button"
            onClick={() => navigate(`/organizations/${currentOrganization.id}`)}
            className="text-xs font-medium text-slate-400 hover:text-slate-300 transition-colors"
          >
            {t('team.viewAll')}
          </button>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <TeamMembersSkeleton rows={3} />
      ) : error ? (
        <div className="py-6 text-center">
          <p className="text-xs text-rose-400 mb-3">{error}</p>
          <button
            type="button"
            onClick={fetchMembers}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors"
          >
            <RefreshIcon size={14} />
            Retry
          </button>
        </div>
      ) : members.length === 0 ? (
        <div className="py-6 text-center text-xs text-slate-500">
          {t('team.empty')}
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-slate-800/60 max-h-[300px] overflow-y-auto">
          {members.map((member) => (
            <div
              key={member.id}
              className="flex items-center justify-between py-2.5 px-1 hover:bg-slate-800/30 rounded-lg transition-colors"
            >
              {/* Avatar + Info */}
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-full border flex items-center justify-center font-bold text-xs flex-shrink-0 ${getAvatarColor(
                    member.name
                  )}`}
                  aria-hidden="true"
                >
                  {getInitials(member.name)}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">
                    {member.name}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {member.email}
                  </div>
                </div>
              </div>

              {/* Role Badge (NO fake presence dot!) */}
              <div className="flex-shrink-0 ms-2">
                {getRoleBadge(member.role, member.is_owner)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
