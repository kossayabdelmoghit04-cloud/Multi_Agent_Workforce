import { useState, type FormEvent } from 'react'
import { FormAlert } from '../auth/FormAlert'
import { FormField } from '../auth/FormField'

export function OrganizationForm({ initialName = '', submitLabel, submittingLabel, onSubmit }: { initialName?: string; submitLabel: string; submittingLabel: string; onSubmit: (name: string) => Promise<void> }) {
  const [name, setName] = useState(initialName)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [nameError, setNameError] = useState('')

  async function submit(event: FormEvent) {
    event.preventDefault()
    const cleanName = name.trim()
    setError(''); setNameError('')
    if (!cleanName) { setNameError('Organization name is required.'); return }
    if (cleanName.length > 150) { setNameError('Organization name must not exceed 150 characters.'); return }
    setSubmitting(true)
    try {
      await onSubmit(cleanName)
    } catch (caught) {
      const result = caught as { message?: string; errors?: Record<string, string[]> }
      setError(result.message ?? 'Something went wrong. Please try again.')
      setNameError(result.errors?.name?.[0] ?? '')
    } finally { setSubmitting(false) }
  }

  return <form onSubmit={submit} noValidate className="space-y-5">
    <FormAlert message={error} />
    <FormField id="organization-name" label="Organization name" value={name} maxLength={151} onChange={(event) => setName(event.target.value)} error={nameError} disabled={submitting} autoComplete="organization" />
    <button type="submit" disabled={submitting} className="rounded-xl bg-cyan-400 px-5 py-3 font-bold text-slate-950 transition hover:bg-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:cursor-not-allowed disabled:opacity-60">{submitting ? submittingLabel : submitLabel}</button>
  </form>
}
