import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '../api/auth'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { OrganizationSwitcher } from '../components/organizations/OrganizationSwitcher'
import { useOrganizations } from '../organizations/OrganizationContext'

export function DashboardPage() {
  const { user, logout } = useAuth()
  const { currentOrganization } = useOrganizations()
  const navigate = useNavigate()
  const [apiMessage, setApiMessage] = useState('Verifying protected API access…')
  const [error, setError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)
  useEffect(() => {
    authApi.dashboard().then((result) => setApiMessage(result.message)).catch((caught: unknown) => {
      setApiMessage('Protected API check unavailable')
      if (caught instanceof ApiError && caught.status === 401) navigate('/login', { replace: true })
    })
  }, [navigate])
  async function signOut() {
    setLoggingOut(true); setError('')
    try { await logout(); navigate('/login', { replace: true }) }
    catch (caught) { setError(caught instanceof ApiError ? caught.message : 'Unable to sign out. Please try again.'); setLoggingOut(false) }
  }
  return <main className="min-h-screen bg-slate-950 px-4 py-10 text-slate-100 sm:grid sm:place-items-center">
    <section className="mx-auto w-full max-w-2xl rounded-3xl border border-slate-800 bg-slate-900 p-7 shadow-2xl sm:p-10">
      <div className="flex flex-col gap-7 sm:flex-row sm:items-start sm:justify-between">
        <div><p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-400">Multi-Agent Workforce</p><h1 className="mt-3 text-3xl font-bold">Welcome, {user?.name}</h1><p className="mt-2 text-slate-400">{user?.email}</p></div>
        <button onClick={signOut} disabled={loggingOut} className="rounded-xl border border-slate-700 px-5 py-2.5 font-semibold hover:border-cyan-400 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:opacity-60">{loggingOut ? 'Signing out…' : 'Logout'}</button>
      </div>
      <div className="mt-9 rounded-2xl border border-emerald-900 bg-emerald-950/40 p-5"><p className="text-sm font-semibold text-emerald-300">Protected access</p><p className="mt-1 text-sm text-emerald-200/70">{apiMessage}</p></div>
      <div className="mt-5"><OrganizationSwitcher /></div>
      {currentOrganization && <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-950/40 p-5"><p className="text-sm text-slate-400">Current tenant context</p><p className="mt-1 font-bold">{currentOrganization.name}</p><p className="mt-1 text-sm capitalize text-cyan-300">{currentOrganization.current_user_role} · {currentOrganization.permissions.length} permissions</p></div>}
      <div className="mt-5 flex flex-wrap gap-3"><Link to="/organizations" className="inline-block rounded-xl bg-cyan-400 px-5 py-3 font-bold text-slate-950 hover:bg-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">Manage organizations</Link><Link to="/invitations" className="inline-block rounded-xl border border-slate-700 px-5 py-3 font-bold hover:border-cyan-400 hover:text-cyan-300">Your invitations</Link></div>
      {error && <p role="alert" className="mt-4 text-sm text-rose-400">{error}</p>}
    </section>
  </main>
}
