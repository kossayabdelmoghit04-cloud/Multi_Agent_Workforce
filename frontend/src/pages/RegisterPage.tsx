import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { AuthLayout } from '../components/auth/AuthLayout'
import { FormAlert } from '../components/auth/FormAlert'
import { FormField } from '../components/auth/FormField'
import { SubmitButton } from '../components/auth/SubmitButton'
import type { FieldErrors, RegisterInput } from '../types/auth'

const initial: RegisterInput = { name: '', email: '', password: '', password_confirmation: '' }

export function RegisterPage() {
  const { register, isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(initial)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  if (!isLoading && isAuthenticated) return <Navigate to="/dashboard" replace />

  function update(field: keyof RegisterInput, value: string) { setForm((current) => ({ ...current, [field]: value })) }
  async function submit(event: FormEvent) {
    event.preventDefault(); setError(''); setErrors({})
    const local: FieldErrors = {}
    if (!form.name.trim()) local.name = ['Name is required.']
    if (!form.email) local.email = ['Email is required.']
    if (form.password.length < 12) local.password = ['Use at least 12 characters.']
    if (form.password !== form.password_confirmation) local.password_confirmation = ['Passwords do not match.']
    if (Object.keys(local).length) { setErrors(local); return }
    setSubmitting(true)
    try { await register(form); navigate('/dashboard', { replace: true }) }
    catch (caught) {
      if (caught instanceof ApiError) { setError(caught.message); setErrors(caught.errors) }
      else setError('Something went wrong. Please try again.')
    } finally { setSubmitting(false) }
  }

  return <AuthLayout eyebrow="Multi-Agent Workforce" title="Create your account" description="Start building your AI workforce securely." footer={<>Already have an account? <Link className="font-semibold text-cyan-400 hover:text-cyan-300" to="/login">Sign in</Link></>}>
    <form className="space-y-5" onSubmit={submit} noValidate>
      <FormAlert message={error} />
      <FormField id="name" label="Name" autoComplete="name" value={form.name} onChange={(e) => update('name', e.target.value)} error={errors.name?.[0]} disabled={submitting} />
      <FormField id="email" label="Email" type="email" autoComplete="email" value={form.email} onChange={(e) => update('email', e.target.value)} error={errors.email?.[0]} disabled={submitting} />
      <FormField id="password" label="Password" type="password" autoComplete="new-password" value={form.password} onChange={(e) => update('password', e.target.value)} error={errors.password?.[0]} disabled={submitting} />
      <p className="-mt-3 text-xs text-slate-500">12+ characters with uppercase, lowercase, number and symbol.</p>
      <FormField id="password-confirmation" label="Confirm password" type="password" autoComplete="new-password" value={form.password_confirmation} onChange={(e) => update('password_confirmation', e.target.value)} error={errors.password_confirmation?.[0]} disabled={submitting} />
      <SubmitButton loading={submitting}>Create account</SubmitButton>
    </form>
  </AuthLayout>
}
