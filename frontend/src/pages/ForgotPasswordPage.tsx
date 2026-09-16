import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { authApi } from '../api/auth'
import { ApiError } from '../api/client'
import { AuthLayout } from '../components/auth/AuthLayout'
import { FormAlert } from '../components/auth/FormAlert'
import { FormField } from '../components/auth/FormField'
import { SubmitButton } from '../components/auth/SubmitButton'

const genericMessage = 'If an account exists for this email, a password reset link has been sent.'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  async function submit(event: FormEvent) {
    event.preventDefault(); setError(''); setMessage('')
    if (!email) { setError('Enter your email address.'); return }
    setSubmitting(true)
    try { await authApi.forgotPassword(email); setMessage(genericMessage) }
    catch (caught) {
      if (caught instanceof ApiError && caught.status === 429) setError(caught.message)
      else if (caught instanceof ApiError && caught.status === 0) setError(caught.message)
      else setMessage(genericMessage)
    } finally { setSubmitting(false) }
  }
  return <AuthLayout eyebrow="Account recovery" title="Reset your password" description="Enter your email and we’ll send recovery instructions if an account matches." footer={<Link className="font-semibold text-cyan-400 hover:text-cyan-300" to="/login">Back to sign in</Link>}>
    <form className="space-y-5" onSubmit={submit} noValidate>
      <FormAlert message={message} success /><FormAlert message={error} />
      <FormField id="email" label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={submitting} />
      <SubmitButton loading={submitting}>Send reset link</SubmitButton>
    </form>
  </AuthLayout>
}
