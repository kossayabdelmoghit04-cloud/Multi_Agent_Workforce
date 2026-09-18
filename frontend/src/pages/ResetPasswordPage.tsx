import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi } from '../api/auth'
import { ApiError } from '../api/client'
import { AuthLayout } from '../components/auth/AuthLayout'
import { FormAlert } from '../components/auth/FormAlert'
import { FormField } from '../components/auth/FormField'
import { PasswordField } from '../components/auth/PasswordField'
import { SubmitButton } from '../components/auth/SubmitButton'
import type { FieldErrors } from '../types/auth'

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [email, setEmail] = useState(params.get('email') ?? '')
  const token = params.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(token ? '' : 'This password reset link is invalid or incomplete.')
  const [errors, setErrors] = useState<FieldErrors>({})
  async function submit(event: FormEvent) {
    event.preventDefault(); setError(''); setErrors({})
    if (!token) { setError('This password reset link is invalid or incomplete.'); return }
    if (password.length < 12) { setErrors({ password: ['Use at least 12 characters.'] }); return }
    if (password !== confirmation) { setErrors({ password_confirmation: ['Passwords do not match.'] }); return }
    setSubmitting(true)
    try {
      await authApi.resetPassword({ token, email, password, password_confirmation: confirmation })
      navigate('/login', { replace: true, state: { message: 'Your password has been reset. You can now sign in.' } })
    } catch (caught) {
      if (caught instanceof ApiError) { setError(caught.message); setErrors(caught.errors) }
      else setError('Something went wrong. Please try again.')
    } finally { setSubmitting(false) }
  }
  return <AuthLayout eyebrow="Account recovery" title="Choose a new password" description="Your new password must meet the security requirements." footer={<Link className="auth-link" to="/login">Back to sign in</Link>}>
    <form className="auth-form" onSubmit={submit} noValidate>
      <FormAlert message={error} />
      <FormField id="email" label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email?.[0]} disabled={submitting} />
      <PasswordField id="password" label="New password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password?.[0]} disabled={submitting} />
      <PasswordField id="password-confirmation" label="Confirm new password" autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} error={errors.password_confirmation?.[0]} disabled={submitting} />
      <SubmitButton loading={submitting}>Reset password</SubmitButton>
    </form>
  </AuthLayout>
}
