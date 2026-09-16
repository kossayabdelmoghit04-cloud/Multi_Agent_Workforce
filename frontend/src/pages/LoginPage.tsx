import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { AuthLayout } from '../components/auth/AuthLayout'
import { FormAlert } from '../components/auth/FormAlert'
import { FormField } from '../components/auth/FormField'
import { SubmitButton } from '../components/auth/SubmitButton'
import type { FieldErrors } from '../types/auth'

export function LoginPage() {
  const { login, isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})

  if (!isLoading && isAuthenticated) return <Navigate to="/dashboard" replace />

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(''); setErrors({})
    if (!email || !password) {
      setErrors({ email: !email ? ['Email is required.'] : [], password: !password ? ['Password is required.'] : [] })
      return
    }
    setSubmitting(true)
    try {
      await login({ email, password })
      const destination = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/dashboard'
      navigate(destination, { replace: true })
    } catch (caught) {
      if (caught instanceof ApiError) { setError(caught.message); setErrors(caught.errors) }
      else setError('Something went wrong. Please try again.')
    } finally { setSubmitting(false) }
  }

  return <AuthLayout eyebrow="Multi-Agent Workforce" title="Welcome back" description="Sign in to continue to your workspace." footer={<>New here? <Link className="font-semibold text-cyan-400 hover:text-cyan-300" to="/register">Create an account</Link></>}>
    <form className="space-y-5" onSubmit={submit} noValidate>
      <FormAlert message={(location.state as { message?: string } | null)?.message} success />
      <FormAlert message={error} />
      <FormField id="email" label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email?.[0]} disabled={submitting} />
      <FormField id="password" label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password?.[0]} disabled={submitting} />
      <div className="text-right"><Link className="text-sm font-medium text-cyan-400 hover:text-cyan-300" to="/forgot-password">Forgot password?</Link></div>
      <SubmitButton loading={submitting}>Sign in</SubmitButton>
    </form>
  </AuthLayout>
}
