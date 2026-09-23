import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiRequest } from '../api/client'
import { AuthContext, type AuthContextValue, useAuth } from '../auth/AuthContext'
import { AuthProvider } from '../auth/AuthProvider'
import { ProtectedRoute } from '../auth/ProtectedRoute'
import { LoginPage } from '../pages/LoginPage'
import type { User } from '../types/auth'

const user: User = { id: 7, name: 'Ada Lovelace', email: 'ada@example.com' }
const credentials = { email: user.email, password: 'Password123!' }

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function requestPath(input: RequestInfo | URL): string {
  const url = typeof input === 'string'
    ? input
    : input instanceof URL
      ? input.href
      : input.url
  return new URL(url).pathname
}

function stubFetch(handler: (path: string, init?: RequestInit) => Response | Promise<Response>) {
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => handler(requestPath(input), init))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function AuthProbe({ onAnonymous }: { onAnonymous?: () => void }) {
  const auth = useAuth()

  useEffect(() => {
    if (!auth.isLoading && auth.user === null) onAnonymous?.()
  }, [auth.isLoading, auth.user, onAnonymous])

  return (
    <>
      <p>{auth.isLoading ? 'loading' : auth.user?.email ?? 'anonymous'}</p>
      <button type="button" onClick={() => void apiRequest('/api/protected').catch(() => undefined)}>Expire session</button>
      <button
        type="button"
        onClick={() => void Promise.allSettled([
          apiRequest('/api/protected/one'),
          apiRequest('/api/protected/two'),
          apiRequest('/api/protected/three'),
        ])}
      >Expire concurrently</button>
      <button type="button" onClick={() => void auth.logout().catch(() => undefined)}>Log out</button>
      <button type="button" onClick={() => void auth.login(credentials).catch(() => undefined)}>Log in</button>
    </>
  )
}

function renderProvider(child: React.ReactNode = <AuthProbe />) {
  return render(<AuthProvider>{child}</AuthProvider>)
}

function renderAuthRoutes() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<AuthProbe />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('expired Sanctum session handling', () => {
  it('sets the AuthContext user after a valid /me response', async () => {
    const fetchMock = stubFetch((path) => path === '/api/auth/me'
      ? jsonResponse(user)
      : jsonResponse([]))

    renderProvider()

    expect(await screen.findByText(user.email)).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('finishes initialization with no user after an invalid /me response and does not loop', async () => {
    const fetchMock = stubFetch(() => jsonResponse({ message: 'Unauthenticated.' }, 401))

    renderProvider()

    expect(await screen.findByText('anonymous')).toBeInTheDocument()
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
  })

  it('clears an authenticated user when a protected request returns 401', async () => {
    stubFetch((path) => path === '/api/auth/me'
      ? jsonResponse(user)
      : jsonResponse({ message: 'Unauthenticated.' }, 401))
    renderProvider()
    await screen.findByText(user.email)

    await userEvent.click(screen.getByRole('button', { name: 'Expire session' }))

    expect(await screen.findByText('anonymous')).toBeInTheDocument()
  })

  it('keeps /login stable after session invalidation without redirecting back to the dashboard', async () => {
    stubFetch((path) => {
      if (path === '/api/auth/me') return jsonResponse(user)
      if (path === '/api/organizations') return jsonResponse([])
      return jsonResponse({ message: 'Unauthenticated.' }, 401)
    })
    renderAuthRoutes()
    await screen.findByText(user.email)

    await userEvent.click(screen.getByRole('button', { name: 'Expire session' }))

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Expire session' })).not.toBeInTheDocument())
  })

  it('waits for auth initialization before ProtectedRoute redirects an unauthenticated user', async () => {
    const loadingAuth: AuthContextValue = {
      user: null,
      isAuthenticated: false,
      isLoading: true,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshUser: vi.fn(),
    }
    const view = render(
      <AuthContext.Provider value={loadingAuth}>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route element={<ProtectedRoute />}><Route path="/dashboard" element={<p>Private dashboard</p>} /></Route>
            <Route path="/login" element={<p>Login destination</p>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.queryByText('Login destination')).not.toBeInTheDocument()

    view.rerender(
      <AuthContext.Provider value={{ ...loadingAuth, isLoading: false }}>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route element={<ProtectedRoute />}><Route path="/dashboard" element={<p>Private dashboard</p>} /></Route>
            <Route path="/login" element={<p>Login destination</p>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(await screen.findByText('Login destination')).toBeInTheDocument()
  })

  it('coalesces concurrent 401 responses into one unauthenticated state transition', async () => {
    const becameAnonymous = vi.fn()
    stubFetch((path) => path === '/api/auth/me'
      ? jsonResponse(user)
      : jsonResponse({ message: 'Unauthenticated.' }, 401))
    renderProvider(<AuthProbe onAnonymous={becameAnonymous} />)
    await screen.findByText(user.email)

    await userEvent.click(screen.getByRole('button', { name: 'Expire concurrently' }))

    expect(await screen.findByText('anonymous')).toBeInTheDocument()
    expect(becameAnonymous).toHaveBeenCalledTimes(1)
  })

  it('preserves voluntary logout and clears the local user after a successful response', async () => {
    stubFetch((path) => {
      if (path === '/api/auth/me') return jsonResponse(user)
      if (path === '/sanctum/csrf-cookie' || path === '/api/auth/logout') return new Response(null, { status: 204 })
      return jsonResponse([])
    })
    renderProvider()
    await screen.findByText(user.email)

    await userEvent.click(screen.getByRole('button', { name: 'Log out' }))

    expect(await screen.findByText('anonymous')).toBeInTheDocument()
  })

  it('clears the local user when voluntary logout finds an already expired server session', async () => {
    stubFetch((path) => {
      if (path === '/api/auth/me') return jsonResponse(user)
      if (path === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
      return jsonResponse({ message: 'Unauthenticated.' }, 401)
    })
    renderProvider()
    await screen.findByText(user.email)

    await userEvent.click(screen.getByRole('button', { name: 'Log out' }))

    expect(await screen.findByText('anonymous')).toBeInTheDocument()
  })

  it('does not invalidate the current session for a normal 401 from the public login endpoint', async () => {
    const fetchMock = stubFetch((path) => {
      if (path === '/api/auth/me') return jsonResponse(user)
      if (path === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
      return jsonResponse({ message: 'Invalid credentials.' }, 401)
    })
    renderProvider()
    await screen.findByText(user.email)

    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3))

    expect(screen.getByText(user.email)).toBeInTheDocument()
  })

  it('preserves the existing 419 CSRF refresh and single retry behavior', async () => {
    let loginAttempts = 0
    const fetchMock = stubFetch((path) => {
      if (path === '/api/auth/me') return jsonResponse({ message: 'Unauthenticated.' }, 401)
      if (path === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
      if (path === '/api/auth/login') {
        loginAttempts += 1
        return loginAttempts === 1
          ? jsonResponse({ message: 'CSRF token mismatch.' }, 419)
          : jsonResponse({ user })
      }
      return jsonResponse([])
    })
    renderProvider()
    await screen.findByText('anonymous')

    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByText(user.email)).toBeInTheDocument()
    expect(loginAttempts).toBe(2)
    expect(fetchMock).toHaveBeenCalledTimes(5)
  })

  it('allows a normal re-login and protected dashboard access after expiration', async () => {
    let expired = false
    stubFetch((path) => {
      if (path === '/api/auth/me') return jsonResponse(user)
      if (path === '/api/organizations') return jsonResponse([])
      if (path === '/api/protected') {
        expired = true
        return jsonResponse({ message: 'Unauthenticated.' }, 401)
      }
      if (path === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
      if (path === '/api/auth/login' && expired) return jsonResponse({ user })
      return jsonResponse({ message: 'Unexpected request.' }, 500)
    })
    renderAuthRoutes()
    await screen.findByText(user.email)
    await userEvent.click(screen.getByRole('button', { name: 'Expire session' }))
    await screen.findByRole('heading', { name: 'Welcome back' })

    await userEvent.type(screen.getByLabelText('Email'), user.email)
    await userEvent.type(screen.getByLabelText('Password'), credentials.password)
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByText(user.email)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Expire session' })).toBeInTheDocument()
  })
})
