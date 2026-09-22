import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { organizationsApi } from '../../api/organizations'
import { ApiError } from '../../api/client'
import { useAuth } from '../../auth/AuthContext'
import { FormAlert } from '../../components/auth/FormAlert'
import { PageLoader } from '../../components/auth/PageLoader'
import { OrganizationForm } from '../../components/organizations/OrganizationForm'
import { OrganizationLayout } from '../../components/organizations/OrganizationLayout'
import { OrganizationInvitations } from '../../components/organizations/OrganizationInvitations'
import { OrganizationMembers } from '../../components/organizations/OrganizationMembers'
import { hasOrganizationPermission, organizationPermissions } from '../../permissions/organizationPermissions'
import { useOrganizations } from '../../organizations/OrganizationContext'
import type { Organization } from '../../types/organization'

export function OrganizationDetailsPage() {
  const { organizationId } = useParams()
  const id = Number(organizationId)
  const [organization, setOrganization] = useState<Organization | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState((useLocation().state as { message?: string } | null)?.message ?? '')
  const navigate = useNavigate()
  const { user } = useAuth()
  const { activateOrganization } = useOrganizations()

  const load = useCallback(async () => {
    if (!Number.isInteger(id) || id < 1) { setNotFound(true); setLoading(false); return }
    setLoading(true); setError(''); setNotFound(false)
    try {
      const loaded = await organizationsApi.get(id)
      setOrganization(loaded)
      activateOrganization(loaded)
    }
    catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) { navigate('/login', { replace: true }); return }
      if (caught instanceof ApiError && caught.status === 404) setNotFound(true)
      else setError(caught instanceof ApiError ? caught.message : 'Unable to load this organization. Please try again.')
    } finally { setLoading(false) }
  }, [activateOrganization, id, navigate])

  // Loading the route resource is the effect's intended synchronization.
  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => { void load() }, [load])
  if (loading) return <PageLoader />
  if (notFound) return <OrganizationLayout title="Organization not found" description="This organization does not exist or is not available to your account."><Link to="/organizations" className="font-semibold text-cyan-400 hover:text-cyan-300">Return to organizations</Link></OrganizationLayout>
  if (error || !organization) return <OrganizationLayout title="Unable to load organization"><div role="alert" className="rounded-2xl border border-rose-900 bg-rose-950/50 p-6 text-rose-200"><p>{error || 'Something went wrong. Please try again.'}</p><button type="button" onClick={() => void load()} className="mt-4 rounded-lg border border-rose-700 px-4 py-2 font-semibold">Retry</button></div></OrganizationLayout>

  const canRename = hasOrganizationPermission(organization, organizationPermissions.update)

  return <OrganizationLayout title={organization.name} description="View organization details and members.">
    <div className="grid gap-6 md:grid-cols-2">
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6"><h2 className="text-lg font-bold">Organization details</h2><dl className="mt-5 space-y-4"><div><dt className="text-sm font-medium text-[var(--color-text-muted)]">Name</dt><dd className="mt-1 text-lg">{organization.name}</dd></div><div><dt className="text-sm font-medium text-[var(--color-text-muted)]">Slug (read only)</dt><dd className="mt-1 break-all font-mono text-[var(--color-primary)]">{organization.slug}</dd></div></dl></section>
      {canRename ? <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6"><h2 className="text-lg font-bold">Rename organization</h2><div className="mt-5 space-y-5"><FormAlert message={message} success /><OrganizationForm key={organization.name} initialName={organization.name} submitLabel="Save name" submittingLabel="Saving..." onSubmit={async (name) => {
        try { const updated = await organizationsApi.update(organization.id, { name }); setOrganization(updated); activateOrganization(updated); setMessage('Organization name updated.') }
        catch (caught) {
          if (caught instanceof ApiError && caught.status === 401) { navigate('/login', { replace: true }); return }
          if (caught instanceof ApiError && caught.status === 404) { setNotFound(true); return }
          throw caught
        }
      }} /></div></section> : <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6"><h2 className="text-lg font-bold">Read-only access</h2><p className="mt-3 text-[var(--color-text-muted)]">Your {organization.current_user_role} role can view this organization and its members, but cannot rename it.</p></section>}
    </div>
    <div className="mt-6"><OrganizationMembers organization={organization} currentUserId={user?.id ?? 0} /></div>
    <div className="mt-6"><OrganizationInvitations organization={organization} /></div>
  </OrganizationLayout>
}
