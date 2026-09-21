import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { AuthLayout } from '../components/auth/AuthLayout'
import { FormAlert } from '../components/auth/FormAlert'
import { FormField } from '../components/auth/FormField'
import { PasswordField } from '../components/auth/PasswordField'
import { SubmitButton } from '../components/auth/SubmitButton'
import type { FieldErrors } from '../types/auth'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function LoginPage() {
  const { login, isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const returnState = location.state as { from?: { pathname?: string; search?: string; hash?: string } } | null

  if (!isLoading && isAuthenticated) return <Navigate to="/dashboard" replace />

  function updateEmail(value: string) {
    setEmail(value)
    if (errors.email) setErrors((current) => ({ ...current, email: [] }))
  }

  function updatePassword(value: string) {
    setPassword(value)
    if (errors.password) setErrors((current) => ({ ...current, password: [] }))
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setErrors({})

    const localErrors: FieldErrors = {}
    const normalizedEmail = email.trim()
    if (!normalizedEmail) localErrors.email = ['Email is required.']
    else if (!emailPattern.test(normalizedEmail)) localErrors.email = ['Enter a valid email address.']
    if (!password) localErrors.password = ['Password is required.']
    if (Object.keys(localErrors).length) {
      setErrors(localErrors)
      return
    }

    setSubmitting(true)
    try {
      await login({ email: normalizedEmail, password })
      const from = returnState?.from
      const destination = from?.pathname ? `${from.pathname}${from.search ?? ''}${from.hash ?? ''}` : '/dashboard'
      navigate(destination, { replace: true })
    } catch (caught) {
      if (caught instanceof ApiError) {
        setError(caught.message)
        setErrors(caught.errors)
      } else {
        setError('Something went wrong. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="Secure workspace"
      title="Welcome back"
      description="Sign in to manage your workspace and AI workforce."
      footer={<>New to Multi-Agent Workforce? <Link className="auth-link" to="/register" state={returnState}>Create an account</Link></>}
    >
      <form className="auth-form" onSubmit={submit} noValidate>
        <FormAlert message={(location.state as { message?: string } | null)?.message} success />
        <FormAlert message={error} />
        <FormField
          id="email"
          name="email"
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          onChange={(event) => updateEmail(event.target.value)}
          error={errors.email?.[0]}
          disabled={submitting}
          autoFocus
        />
        <PasswordField
          id="password"
          name="password"
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(event) => updatePassword(event.target.value)}
          error={errors.password?.[0]}
          disabled={submitting}
        />
        <div className="auth-form__meta">
          <span className="auth-form__helper">Protected by secure session cookies</span>
          <Link className="auth-link" to="/forgot-password">Forgot password?</Link>
        </div>
        <SubmitButton loading={submitting} loadingLabel="Signing in…">Sign in</SubmitButton>
      </form>
    </AuthLayout>
  )
}
