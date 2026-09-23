// ─────────────────────────────────────────────────────────────────
// Skeleton — Reusable loading placeholders
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

import { useLanguage } from '../../i18n/LanguageContext';

interface SkeletonProps {
  className?: string;
  'aria-label'?: string;
}

/**
 * Base skeleton pulse block.
 */
export function Skeleton({ className = '', 'aria-label': ariaLabel }: SkeletonProps) {
  const { t } = useLanguage();
  return (
    <div
      className={`animate-pulse rounded-lg ui-skeleton ${className}`}
      role="status"
      aria-label={ariaLabel ?? t('common.loading')}
    />
  );
}

/**
 * Skeleton for a single KPI stat card.
 */
export function StatCardSkeleton() {
  const { t } = useLanguage();
  return (
    <div className="card p-5 flex flex-col gap-3" role="status" aria-label={t('common.loadingKpi')}>
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-8 w-8 rounded-lg" />
      </div>
      <Skeleton className="h-8 w-20" />
      <Skeleton className="h-3 w-16" />
    </div>
  );
}

/**
 * Skeleton for a single table row (members / invitations).
 */
export function TableRowSkeleton({ cols = 3 }: { cols?: number }) {
  const { t } = useLanguage();
  return (
    <div className="flex items-center gap-4 px-4 py-3" role="status" aria-label={t('common.loadingRow')}>
      <Skeleton className="h-8 w-8 rounded-full flex-shrink-0" />
      {Array.from({ length: cols - 1 }).map((_, i) => (
        <Skeleton key={i} className="h-3 flex-1" />
      ))}
    </div>
  );
}

/**
 * Skeleton for the team members card list.
 */
export function TeamMembersSkeleton({ rows = 4 }: { rows?: number }) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col ui-divider divide-y" role="status" aria-busy="true" aria-label={t('common.loadingTeam')}>
      {Array.from({ length: rows }).map((_, i) => (
        <TableRowSkeleton key={i} cols={3} />
      ))}
    </div>
  );
}

/**
 * Skeleton for the pending invitations table.
 */
export function InvitationsSkeleton({ rows = 3 }: { rows?: number }) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col ui-divider divide-y" role="status" aria-busy="true" aria-label={t('common.loadingInvitations')}>
      {Array.from({ length: rows }).map((_, i) => (
        <TableRowSkeleton key={i} cols={4} />
      ))}
    </div>
  );
}

/**
 * Skeleton for notification list items.
 */
export function NotificationSkeleton({ rows = 3 }: { rows?: number }) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col gap-3 p-4" aria-busy="true" aria-label={t('common.loadingNotifications')}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-3">
          <Skeleton className="h-8 w-8 rounded-lg flex-shrink-0" />
          <div className="flex flex-col gap-2 flex-1">
            <Skeleton className="h-3 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}
