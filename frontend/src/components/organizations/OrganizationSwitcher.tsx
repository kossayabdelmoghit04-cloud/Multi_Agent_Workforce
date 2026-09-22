import { Link, useNavigate } from 'react-router-dom'
import { useOptionalOrganizations } from '../../organizations/OrganizationContext'

export function OrganizationSwitcher({ navigateToOrganization = false }: { navigateToOrganization?: boolean }) {
  const context = useOptionalOrganizations()
  const navigate = useNavigate()

  if (!context || context.isLoading || context.error) return null

  const { organizations, currentOrganization, selectOrganization } = context

  if (organizations.length === 0 || currentOrganization === null) {
    return <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4 text-sm">
      <p className="font-semibold">No active organization</p>
      <Link to="/organizations/new" className="mt-1 inline-block text-[var(--color-primary)] hover:brightness-125">Create an organization</Link>
    </div>
  }

  if (organizations.length === 1) {
    return <div aria-label="Active organization" className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-4 py-3">
      <p className="text-xs font-bold uppercase tracking-wide text-[var(--color-text-muted)]">Active organization</p>
      <p className="mt-1 font-semibold">{currentOrganization.name}</p>
      <p className="text-xs capitalize text-[var(--color-primary)]">{currentOrganization.current_user_role}</p>
    </div>
  }

  return <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3">
    <label htmlFor="active-organization" className="block text-xs font-bold uppercase tracking-wide text-[var(--color-text-muted)]">Active organization</label>
    <select
      id="active-organization"
      value={currentOrganization.id}
      onChange={(event) => {
        const organizationId = Number(event.target.value)
        if (!selectOrganization(organizationId)) return
        if (navigateToOrganization) navigate(`/organizations/${organizationId}`)
      }}
      className="mt-2 min-h-10 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-focus)] focus:ring-2 focus:ring-[var(--color-focus)]/20"
    >
      {organizations.map((organization) => <option key={organization.id} value={organization.id}>{organization.name} — {organization.current_user_role}</option>)}
    </select>
  </div>
}
