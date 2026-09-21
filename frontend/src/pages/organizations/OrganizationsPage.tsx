import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { organizationsApi } from '../../api/organizations'
import { ApiError } from '../../api/client'
import { PageLoader } from '../../components/auth/PageLoader'
import { OrganizationLayout } from '../../components/organizations/OrganizationLayout'
import type { Organization } from '../../types/organization'

export function OrganizationsPage() {
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const location = useLocation()

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { setOrganizations(await organizationsApi.list()) }
    catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) { navigate('/login', { state: { from: location }, replace: true }); return }
      setError(caught instanceof ApiError ? caught.message : 'Unable to load organizations. Please try again.')
    } finally { setLoading(false) }
  }, [location, navigate])

  // Loading the remote collection is the effect's intended synchronization.
  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => { void load() }, [load])
  if (loading) return <PageLoader />

  return <OrganizationLayout title="Your organizations" description="Organizations you own or belong to." action={<Link to="/organizations/new" className="rounded-xl bg-cyan-400 px-5 py-3 text-center font-bold text-slate-950 hover:bg-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">Create organization</Link>}>
    {error ? <div role="alert" className="rounded-2xl border border-rose-900 bg-rose-950/50 p-6 text-rose-200"><p>{error}</p><button type="button" onClick={() => void load()} className="mt-4 rounded-lg border border-rose-700 px-4 py-2 font-semibold hover:border-rose-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300">Retry</button></div>
      : organizations.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/60 p-8 text-center"><h2 className="text-xl font-bold">No organizations yet.</h2><p className="mt-2 text-slate-400">Create your first organization to get started.</p><Link to="/organizations/new" className="mt-6 inline-block rounded-xl border border-cyan-500 px-5 py-3 font-semibold text-cyan-300 hover:bg-cyan-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">Create your first organization</Link></div>
        : <ul className="grid gap-4 sm:grid-cols-2">{organizations.map((organization) => <li key={organization.id} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6"><div className="flex items-start justify-between gap-3"><h2 className="text-xl font-bold">{organization.name}</h2><span className="rounded-full bg-[var(--color-surface-muted)] px-2 py-1 text-xs font-bold capitalize text-[var(--color-primary)]">{organization.current_user_role}</span></div><p className="mt-2 font-mono text-sm text-[var(--color-text-muted)]">{organization.slug}</p><Link to={`/organizations/${organization.id}`} className="mt-5 inline-block font-semibold text-[var(--color-primary)] hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-focus)]">Open organization →</Link></li>)}</ul>}
  </OrganizationLayout>
}
