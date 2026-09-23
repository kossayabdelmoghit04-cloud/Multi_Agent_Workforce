/* oxlint-disable react/set-state-in-effect */
// ─────────────────────────────────────────────────────────────────
// PendingInvitationsCard — Real Pending Invitations Table
// Multi-Agent Workforce Dashboard
// Constraint: "Resend All" button disabled with aria-disabled & tooltip.
// ─────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useOrganizations } from '../../organizations/OrganizationContext';
import { organizationInvitationsApi } from '../../api/organizationInvitations';
import type { OrganizationInvitation } from '../../types/organization';
import { InvitationsSkeleton } from '../common/Skeleton';
import { InvitationIcon, RefreshIcon, ClockIcon } from '../common/Icons';
import { formatNumber, formatShortDate } from '../../i18n/format';

export function PendingInvitationsCard() {
  const { t, language } = useLanguage();
  const { currentOrganization } = useOrganizations();

  const [invitations, setInvitations] = useState<OrganizationInvitation[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInvitations = useCallback(async () => {
    if (!currentOrganization?.id) {
      setInvitations([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await organizationInvitationsApi.listForOrganization(currentOrganization.id);
      // Filter pending and not expired
      const pendingList = Array.isArray(data)
        ? data.filter((inv) => inv.status === 'pending' && !inv.is_expired)
        : [];
      setInvitations(pendingList);
    } catch (err) {
      console.error('Failed to load pending invitations:', err);
      setError(t('invitations.error'));
    } finally {
      setLoading(false);
    }
  }, [currentOrganization, t]);

  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => {
    void fetchInvitations();
  }, [fetchInvitations]);

  return (
    <div className="card p-5 animate-slide-up flex flex-col justify-between">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b ui-border mb-4">
        <div className="flex items-center gap-2">
          <InvitationIcon size={18} className="ui-text-muted" />
          <h2 className="text-base font-bold ui-text-primary tracking-tight">
            {t('invitations.title')}
          </h2>
          {!loading && invitations.length > 0 && (
            <span className="text-xs ui-text-muted font-medium">
              ({formatNumber(invitations.length, language)})
            </span>
          )}
        </div>

        {/* Resend All Button — Strictly disabled with tooltip & aria-disabled */}
        <button
          type="button"
          disabled
          aria-disabled="true"
          title={t('invitations.resendAllTooltip')}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border ui-border ui-surface-disabled text-xs font-semibold opacity-70 cursor-not-allowed transition-all"
        >
          <RefreshIcon size={13} />
          {t('invitations.resendAll')}
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <InvitationsSkeleton rows={3} />
      ) : error ? (
        <div className="py-6 text-center">
          <p className="text-xs text-rose-400 mb-3">{error}</p>
          <button
            type="button"
            onClick={fetchInvitations}
            className="inline-flex min-h-11 items-center gap-1.5 px-3 py-1.5 rounded-lg ui-surface-soft text-xs font-medium ui-text-primary ui-hover transition-colors"
          >
            <RefreshIcon size={14} />
            {t('common.retry')}
          </button>
        </div>
      ) : invitations.length === 0 ? (
        <div className="py-6 text-center text-xs ui-text-muted">
          {t('invitations.empty')}
        </div>
      ) : (
        <div className="overflow-x-auto -mx-5 px-5">
          <table className="w-full text-start text-xs border-collapse">
            <thead>
              <tr className="border-b ui-border ui-text-muted font-medium">
                <th className="pb-2.5 text-start font-semibold">
                  {t('invitations.email')}
                </th>
                <th className="pb-2.5 text-start font-semibold">
                  {t('invitations.role')}
                </th>
                <th className="pb-2.5 text-start font-semibold hidden md:table-cell">
                  {t('invitations.sentBy')}
                </th>
                <th className="pb-2.5 text-end font-semibold">
                  {t('invitations.expiresAt')}
                </th>
              </tr>
            </thead>
            <tbody className="ui-divider divide-y">
              {invitations.map((inv) => (
                <tr
                  key={inv.id}
                  className="ui-hover transition-colors group"
                >
                  <td className="py-3 ui-text-primary font-medium transition-colors">
                    {inv.email}
                  </td>
                  <td className="py-3">
                    <span className={`role-badge role-badge--${inv.role}`}>
                      {t(`team.role.${inv.role}`)}
                    </span>
                  </td>
                  <td className="py-3 ui-text-secondary hidden md:table-cell">
                    {inv.invited_by?.name ?? '—'}
                  </td>
                  <td className="py-3 ui-text-secondary text-end">
                    <span className="inline-flex items-center gap-1 justify-end">
                      <ClockIcon size={12} className="ui-text-muted" />
                      {formatShortDate(inv.expires_at, language)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
