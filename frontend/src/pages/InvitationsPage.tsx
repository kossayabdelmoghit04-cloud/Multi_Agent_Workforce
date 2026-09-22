import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { organizationInvitationsApi } from '../api/organizationInvitations'
import { FormAlert } from '../components/auth/FormAlert'
import { OrganizationLayout } from '../components/organizations/OrganizationLayout'
import { useOptionalOrganizations } from '../organizations/OrganizationContext'
import type { OrganizationInvitation } from '../types/organization'

function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

export function InvitationsPage() {
  const navigate = useNavigate()
  const organizationContext = useOptionalOrganizations()
  const [invitations, setInvitations] = useState<OrganizationInvitation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [pendingId, setPendingId] = useState<number | null>(null)

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { setInvitations(await organizationInvitationsApi.received()) }
    catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) { navigate('/login', { replace: true }); return }
      setError(caught instanceof ApiError ? caught.message : 'Unable to load your invitations. Please try again.')
    } finally { setLoading(false) }
  }, [navigate])

  // Loading the authenticated user's invitations is the effect's intended synchronization.
  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => { void load() }, [load])

  async function process(invitation: OrganizationInvitation, action: 'accept' | 'decline') {
    if (pendingId !== null) return
    setError(''); setSuccess(''); setPendingId(invitation.id)
    try {
      const updated = await organizationInvitationsApi[action](invitation.id)
      setInvitations((current) => current.map((item) => item.id === updated.id ? updated : item))
      if (action === 'accept') await organizationContext?.refreshOrganizations().catch(() => undefined)
      setSuccess(action === 'accept'
        ? `You joined ${updated.organization.name}.`
        : `Invitation from ${updated.organization.name} declined.`)
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) { navigate('/login', { replace: true }); return }
      setError(caught instanceof ApiError ? caught.message : 'Unable to process this invitation. Please try again.')
    } finally { setPendingId(null) }
  }

  return <OrganizationLayout title="Your invitations" description="Review invitations sent to your account email.">
    <div className="space-y-4"><FormAlert message={error} /><FormAlert message={success} success /></div>
    {loading ? <p role="status" className="mt-6 text-[var(--color-text-muted)]">Loading invitations...</p>
      : error && invitations.length === 0 ? <button type="button" onClick={() => void load()} className="mt-4 rounded-lg border border-[var(--color-border)] px-4 py-2 font-semibold">Retry</button>
        : invitations.length === 0 ? <p className="mt-6 rounded-2xl border border-dashed border-[var(--color-border)] p-8 text-center text-[var(--color-text-muted)]">You have no invitations.</p>
          : <ul className="mt-6 grid gap-4">{invitations.map((invitation) => {
            const actionable = invitation.status === 'pending' && !invitation.is_expired
            return <li key={invitation.id} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-lg font-bold">{invitation.organization.name}</h2><p className="mt-1 text-sm text-[var(--color-text-muted)]">Role: {invitation.role} · {invitation.is_expired && invitation.status === 'pending' ? 'expired' : invitation.status}</p><p className="mt-1 text-sm text-[var(--color-text-muted)]">Expires {formatDate(invitation.expires_at)}</p></div>{actionable ? <div className="flex gap-2"><button type="button" onClick={() => void process(invitation, 'accept')} disabled={pendingId !== null} className="rounded-lg bg-[var(--color-primary)] px-4 py-2 font-bold text-[var(--color-primary-text)] disabled:opacity-60">{pendingId === invitation.id ? 'Processing...' : 'Accept'}</button><button type="button" onClick={() => void process(invitation, 'decline')} disabled={pendingId !== null} className="rounded-lg border border-[var(--color-border)] px-4 py-2 font-semibold disabled:opacity-60">Decline</button></div> : invitation.status === 'accepted' ? <Link to={`/organizations/${invitation.organization.id}`} className="font-semibold text-[var(--color-primary)]">Open organization</Link> : null}</div></li>
          })}</ul>}
  </OrganizationLayout>
}
