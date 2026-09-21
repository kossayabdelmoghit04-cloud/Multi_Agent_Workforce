import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '../../api/client'
import { organizationInvitationsApi } from '../../api/organizationInvitations'
import { assignableRolesFor, hasOrganizationPermission, organizationPermissions } from '../../permissions/organizationPermissions'
import type { AssignableOrganizationRole, Organization, OrganizationInvitation } from '../../types/organization'
import { FormAlert } from '../auth/FormAlert'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const roleLabels: Record<AssignableOrganizationRole, string> = { admin: 'Administrator', manager: 'Manager', employee: 'Employee' }

function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

export function OrganizationInvitations({ organization }: { organization: Organization }) {
  const navigate = useNavigate()
  const canView = hasOrganizationPermission(organization, organizationPermissions.viewInvitations)
  const canCreate = hasOrganizationPermission(organization, organizationPermissions.createInvitation)
  const canCancel = hasOrganizationPermission(organization, organizationPermissions.cancelInvitation)
  const roles = assignableRolesFor(organization.current_user_role)
  const [invitations, setInvitations] = useState<OrganizationInvitation[]>([])
  const [loading, setLoading] = useState(canView)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [success, setSuccess] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<AssignableOrganizationRole>(roles.at(-1) ?? 'employee')
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const [pendingAction, setPendingAction] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!canView) return
    setLoading(true); setLoadError('')
    try { setInvitations(await organizationInvitationsApi.listForOrganization(organization.id)) }
    catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) { navigate('/login', { replace: true }); return }
      if (caught instanceof ApiError && caught.status === 404) setLoadError('This organization is no longer available to your account.')
      else if (caught instanceof ApiError && caught.status === 403) setLoadError('Your role cannot view organization invitations.')
      else setLoadError(caught instanceof ApiError ? caught.message : 'Unable to load invitations. Please try again.')
    } finally { setLoading(false) }
  }, [canView, navigate, organization.id])

  // Loading this permission-scoped collection is the effect's intended synchronization.
  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => { void load() }, [load])

  if (!canView) return null

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (pendingAction) return
    setErrors({}); setActionError(''); setSuccess('')
    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail) { setErrors({ email: ['Email is required.'] }); return }
    if (!emailPattern.test(normalizedEmail)) { setErrors({ email: ['Enter a valid email address.'] }); return }
    setPendingAction('create')
    try {
      const created = await organizationInvitationsApi.create(organization.id, { email: normalizedEmail, role })
      setInvitations((current) => [created, ...current])
      setEmail('')
      setSuccess(`Invitation sent to ${created.email}.`)
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) { navigate('/login', { replace: true }); return }
      if (caught instanceof ApiError && caught.status === 422) setErrors(caught.errors)
      else if (caught instanceof ApiError && caught.status === 409) setActionError('This person is already a member or already has a pending invitation.')
      else setActionError(caught instanceof ApiError ? caught.message : 'Unable to send this invitation. Please try again.')
    } finally { setPendingAction(null) }
  }

  async function cancel(invitation: OrganizationInvitation) {
    if (pendingAction || !window.confirm(`Cancel the invitation for ${invitation.email}?`)) return
    setActionError(''); setSuccess(''); setPendingAction(`cancel:${invitation.id}`)
    try {
      await organizationInvitationsApi.cancel(organization.id, invitation.id)
      setInvitations((current) => current.map((item) => item.id === invitation.id
        ? { ...item, status: 'cancelled' }
        : item))
      setSuccess(`Invitation for ${invitation.email} was cancelled.`)
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) { navigate('/login', { replace: true }); return }
      setActionError(caught instanceof ApiError ? caught.message : 'Unable to cancel this invitation. Please try again.')
    } finally { setPendingAction(null) }
  }

  return <section aria-labelledby="organization-invitations-title" className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6">
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"><div><h2 id="organization-invitations-title" className="text-lg font-bold">Invitations</h2><p className="mt-1 text-sm text-[var(--color-text-muted)]">Invite people by email and track their response.</p></div></div>

    {canCreate && roles.length > 0 && <form onSubmit={submit} noValidate className="mt-6 grid gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4 sm:grid-cols-[1fr_auto_auto] sm:items-start">
      <div><label htmlFor="invitation-email" className="block text-sm font-semibold">Email address</label><input id="invitation-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} disabled={pendingAction !== null} aria-invalid={Boolean(errors.email?.[0])} aria-describedby={errors.email?.[0] ? 'invitation-email-error' : undefined} className="mt-2 min-h-11 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-[var(--color-text)] outline-none focus:border-[var(--color-focus)] focus:ring-2 focus:ring-[var(--color-focus)]/20 disabled:opacity-60" />{errors.email?.[0] && <p id="invitation-email-error" role="alert" className="mt-2 text-sm text-[var(--color-error)]">{errors.email[0]}</p>}</div>
      <div><label htmlFor="invitation-role" className="block text-sm font-semibold">Role</label><select id="invitation-role" value={role} onChange={(event) => setRole(event.target.value as AssignableOrganizationRole)} disabled={pendingAction !== null} className="mt-2 min-h-11 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-[var(--color-text)] disabled:opacity-60">{roles.map((value) => <option key={value} value={value}>{roleLabels[value]}</option>)}</select>{errors.role?.[0] && <p role="alert" className="mt-2 text-sm text-[var(--color-error)]">{errors.role[0]}</p>}</div>
      <button type="submit" disabled={pendingAction !== null} className="min-h-11 self-end rounded-lg bg-[var(--color-primary)] px-5 font-bold text-[var(--color-primary-text)] disabled:cursor-not-allowed disabled:opacity-60">{pendingAction === 'create' ? 'Sending...' : 'Send invitation'}</button>
    </form>}

    <div className="mt-5 space-y-3"><FormAlert message={actionError} /><FormAlert message={success} success /></div>
    {loading ? <p role="status" className="mt-6 text-sm text-[var(--color-text-muted)]">Loading invitations...</p>
      : loadError ? <div role="alert" className="mt-6 rounded-xl border border-[var(--auth-alert-error-border)] bg-[var(--auth-alert-error-bg)] p-4 text-sm text-[var(--color-error)]"><p>{loadError}</p><button type="button" onClick={() => void load()} className="mt-3 rounded-lg border border-current px-3 py-2 font-semibold">Retry</button></div>
        : invitations.length === 0 ? <p className="mt-6 rounded-xl border border-dashed border-[var(--color-border)] p-5 text-center text-sm text-[var(--color-text-muted)]">No invitations yet.</p>
          : <ul className="mt-6 divide-y divide-[var(--color-border)]">{invitations.map((invitation) => {
            const cancellable = canCancel && invitation.status === 'pending' && !invitation.is_expired && !(organization.current_user_role === 'admin' && invitation.role === 'admin')
            return <li key={invitation.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><p className="break-all font-semibold">{invitation.email}</p><p className="mt-1 text-sm text-[var(--color-text-muted)]">{roleLabels[invitation.role]} · {invitation.is_expired && invitation.status === 'pending' ? 'expired' : invitation.status} · expires {formatDate(invitation.expires_at)}</p></div>{cancellable && <button type="button" onClick={() => void cancel(invitation)} disabled={pendingAction !== null} className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm font-semibold text-[var(--color-error)] disabled:opacity-60">{pendingAction === `cancel:${invitation.id}` ? 'Cancelling...' : `Cancel ${invitation.email}`}</button>}</li>
          })}</ul>}
  </section>
}
