import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { organizationInvitationsApi } from '../api/organizationInvitations'
import { FormAlert } from '../components/auth/FormAlert'
import { OrganizationLayout } from '../components/organizations/OrganizationLayout'
import type { OrganizationInvitation } from '../types/organization'

export function InvitationLinkPage() {
  const { token = '' } = useParams()
  const navigate = useNavigate()
  const [invitation, setInvitation] = useState<OrganizationInvitation | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { setInvitation(await organizationInvitationsApi.get(token)) }
    catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) { navigate('/login', { replace: true }); return }
      if (caught instanceof ApiError && caught.status === 404) setNotFound(true)
      else setError(caught instanceof ApiError ? caught.message : 'Unable to load this invitation.')
    } finally { setLoading(false) }
  }, [navigate, token])

  // Loading the token-scoped invitation is the effect's intended synchronization.
  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => { void load() }, [load])

  async function process(action: 'accept' | 'decline') {
    if (pending) return
    setPending(true); setError('')
    try { setInvitation(await organizationInvitationsApi[action](token)) }
    catch (caught) { setError(caught instanceof ApiError ? caught.message : 'Unable to process this invitation.') }
    finally { setPending(false) }
  }

  if (loading) return <OrganizationLayout title="Invitation"><p role="status" className="text-[var(--color-text-muted)]">Loading invitation...</p></OrganizationLayout>
  if (notFound) return <OrganizationLayout title="Invitation not found" description="This invitation is invalid or was sent to a different account."><Link to="/invitations" className="font-semibold text-[var(--color-primary)]">View your invitations</Link></OrganizationLayout>
  if (!invitation) return <OrganizationLayout title="Unable to load invitation"><FormAlert message={error || 'Please try again.'} /></OrganizationLayout>
  const actionable = invitation.status === 'pending' && !invitation.is_expired

  return <OrganizationLayout title={`Invitation to ${invitation.organization.name}`} description={`You were invited as ${invitation.role}.`}>
    <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6"><FormAlert message={error} /><p className="text-[var(--color-text-muted)]">Status: {invitation.is_expired && invitation.status === 'pending' ? 'expired' : invitation.status}</p><p className="mt-2 text-sm text-[var(--color-text-muted)]">Expires {new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(invitation.expires_at))}</p>{actionable && <div className="mt-5 flex gap-3"><button type="button" onClick={() => void process('accept')} disabled={pending} className="rounded-lg bg-[var(--color-primary)] px-5 py-2.5 font-bold text-[var(--color-primary-text)] disabled:opacity-60">{pending ? 'Processing...' : 'Accept'}</button><button type="button" onClick={() => void process('decline')} disabled={pending} className="rounded-lg border border-[var(--color-border)] px-5 py-2.5 font-semibold disabled:opacity-60">Decline</button></div>}{invitation.status === 'accepted' && <Link to={`/organizations/${invitation.organization.id}`} className="mt-5 inline-block font-semibold text-[var(--color-primary)]">Open organization</Link>}</section>
  </OrganizationLayout>
}
