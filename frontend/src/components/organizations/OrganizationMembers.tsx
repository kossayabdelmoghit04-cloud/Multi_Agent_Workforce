import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '../../api/client'
import { organizationMembersApi } from '../../api/organizationMembers'
import type { OrganizationMember } from '../../types/organization'
import { FormAlert } from '../auth/FormAlert'

function actionMessage(error: ApiError, action: 'add' | 'remove'): string {
  if (error.status === 403) return 'Only the organization owner can manage members.'
  if (error.status === 404) return action === 'add'
    ? 'The organization or user could not be found.'
    : 'This member is no longer part of the organization.'
  if (error.status === 409) return action === 'add'
    ? 'This user is already a member of the organization.'
    : 'The organization owner cannot be removed.'
  return error.message
}

export function OrganizationMembers({ organizationId, canManage }: { organizationId: number; canManage: boolean }) {
  const navigate = useNavigate()
  const [members, setMembers] = useState<OrganizationMember[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [success, setSuccess] = useState('')
  const [userId, setUserId] = useState('')
  const [userIdError, setUserIdError] = useState('')
  const [pendingAction, setPendingAction] = useState<'add' | number | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      setMembers(await organizationMembersApi.list(organizationId))
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        navigate('/login', { replace: true })
        return
      }
      if (caught instanceof ApiError && caught.status === 403) setLoadError('You do not have access to this organization’s members.')
      else if (caught instanceof ApiError && caught.status === 404) setLoadError('This organization is no longer available to your account.')
      else setLoadError(caught instanceof ApiError ? caught.message : 'Unable to load organization members. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [navigate, organizationId])

  // Loading the remote member collection is the effect's intended synchronization.
  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => { void load() }, [load])

  async function addMember(event: FormEvent) {
    event.preventDefault()
    setActionError(''); setSuccess(''); setUserIdError('')
    const parsedId = Number(userId)
    if (!/^\d+$/.test(userId) || !Number.isSafeInteger(parsedId) || parsedId < 1) {
      setUserIdError('Enter a valid positive user ID.')
      return
    }

    setPendingAction('add')
    try {
      const member = await organizationMembersApi.add(organizationId, { user_id: parsedId })
      setMembers((current) => [...current, member].sort((first, second) => first.name.localeCompare(second.name) || first.id - second.id))
      setUserId('')
      setSuccess(`${member.name} was added to the organization.`)
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        navigate('/login', { replace: true })
        return
      }
      if (caught instanceof ApiError) {
        if (caught.status === 422) setUserIdError(caught.errors.user_id?.[0] ?? 'Select an existing user.')
        else setActionError(actionMessage(caught, 'add'))
      } else setActionError('Unable to add this member. Please try again.')
    } finally {
      setPendingAction(null)
    }
  }

  async function removeMember(member: OrganizationMember) {
    if (!window.confirm(`Remove ${member.name} from this organization?`)) return
    setActionError(''); setSuccess('')
    setPendingAction(member.id)
    try {
      await organizationMembersApi.remove(organizationId, member.id)
      setMembers((current) => current.filter((item) => item.id !== member.id))
      setSuccess(`${member.name} was removed from the organization.`)
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        navigate('/login', { replace: true })
        return
      }
      setActionError(caught instanceof ApiError ? actionMessage(caught, 'remove') : 'Unable to remove this member. Please try again.')
    } finally {
      setPendingAction(null)
    }
  }

  return <section aria-labelledby="organization-members-title" className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6">
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
      <div><h2 id="organization-members-title" className="text-lg font-bold">Members</h2><p className="mt-1 text-sm text-[var(--color-text-muted)]">People who can access this organization.</p></div>
      {!canManage && <p className="text-sm text-[var(--color-text-muted)]">Only the owner can manage members.</p>}
    </div>

    {canManage && <form onSubmit={addMember} noValidate className="mt-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4">
      <label htmlFor="member-user-id" className="block text-sm font-semibold">Add an existing user</label>
      <p id="member-user-id-hint" className="mt-1 text-sm text-[var(--color-text-muted)]">Enter the numeric ID of an existing account.</p>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        <input id="member-user-id" aria-describedby={`member-user-id-hint${userIdError ? ' member-user-id-error' : ''}`} aria-invalid={Boolean(userIdError)} inputMode="numeric" pattern="[0-9]*" value={userId} onChange={(event) => setUserId(event.target.value.trim())} disabled={pendingAction !== null} className="min-h-11 min-w-0 flex-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-[var(--color-text)] outline-none focus:border-[var(--color-focus)] focus:ring-2 focus:ring-[var(--color-focus)]/20 disabled:cursor-not-allowed disabled:opacity-60" />
        <button type="submit" disabled={pendingAction !== null} className="min-h-11 rounded-lg bg-[var(--color-primary)] px-5 font-bold text-[var(--color-primary-text)] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)] disabled:cursor-not-allowed disabled:opacity-60">{pendingAction === 'add' ? 'Adding…' : 'Add member'}</button>
      </div>
      {userIdError && <p id="member-user-id-error" role="alert" className="mt-2 text-sm text-[var(--color-error)]">{userIdError}</p>}
    </form>}

    <div className="mt-5 space-y-3"><FormAlert message={actionError} /><FormAlert message={success} success /></div>

    {loading ? <p role="status" className="mt-6 text-sm text-[var(--color-text-muted)]">Loading members…</p>
      : loadError ? <div role="alert" className="mt-6 rounded-xl border border-[var(--auth-alert-error-border)] bg-[var(--auth-alert-error-bg)] p-4 text-sm text-[var(--color-error)]"><p>{loadError}</p><button type="button" onClick={() => void load()} className="mt-3 rounded-lg border border-current px-3 py-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]">Retry</button></div>
        : members.length === 0 ? <p className="mt-6 rounded-xl border border-dashed border-[var(--color-border)] p-5 text-center text-sm text-[var(--color-text-muted)]">No members found.</p>
          : <ul className="mt-6 divide-y divide-[var(--color-border)]">{members.map((member) => <li key={member.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{member.name}</p>{member.is_owner && <span className="rounded-full bg-[var(--color-surface-muted)] px-2 py-0.5 text-xs font-bold text-[var(--color-primary)]">Owner</span>}</div><p className="mt-1 break-all text-sm text-[var(--color-text-muted)]">{member.email}</p><p className="mt-1 text-xs text-[var(--color-text-muted)]">User ID: {member.id}</p></div>
            {canManage && !member.is_owner && <button type="button" onClick={() => void removeMember(member)} disabled={pendingAction !== null} aria-label={`Remove ${member.name}`} className="self-start rounded-lg border border-[var(--color-error)] px-3 py-2 text-sm font-semibold text-[var(--color-error)] hover:bg-[var(--auth-alert-error-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto">{pendingAction === member.id ? 'Removing…' : 'Remove'}</button>}
          </li>)}</ul>}
  </section>
}
