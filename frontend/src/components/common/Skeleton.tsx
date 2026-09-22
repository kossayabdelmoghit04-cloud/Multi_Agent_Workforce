// ─────────────────────────────────────────────────────────────────
// Skeleton — Reusable loading placeholders
// Multi-Agent Workforce Dashboard
// ─────────────────────────────────────────────────────────────────

interface SkeletonProps {
  className?: string;
  'aria-label'?: string;
}

/**
 * Base skeleton pulse block.
 */
export function Skeleton({ className = '', 'aria-label': ariaLabel }: SkeletonProps) {
  return (
    <div
      className={`animate-pulse rounded-lg bg-white/5 ${className}`}
      role="status"
      aria-label={ariaLabel ?? 'Loading…'}
    />
  );
}

/**
 * Skeleton for a single KPI stat card.
 */
export function StatCardSkeleton() {
  return (
    <div className="card p-5 flex flex-col gap-3" role="status" aria-label="Loading KPI">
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
  return (
    <div className="flex items-center gap-4 px-4 py-3" role="status" aria-label="Loading row">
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
  return (
    <div className="flex flex-col divide-y divide-white/5" role="status" aria-busy="true" aria-label="Loading team members">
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
  return (
    <div className="flex flex-col divide-y divide-white/5" role="status" aria-busy="true" aria-label="Loading invitations">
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
  return (
    <div className="flex flex-col gap-3 p-4" aria-busy="true" aria-label="Loading notifications">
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
