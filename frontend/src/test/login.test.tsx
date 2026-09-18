import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { AuthContext, type AuthContextValue } from '../auth/AuthContext'
import { LoginPage } from '../pages/LoginPage'

function createAuth(login = vi.fn().mockResolvedValue(undefined)): AuthContextValue {
  return {
    user: null,
    isAuthenticated: false,
    isLoading: false,
    login,
    register: vi.fn(),
    logout: vi.fn(),
    refreshUser: vi.fn(),
  }
}

function renderLogin(auth = createAuth(), entry: string | { pathname: string; state?: unknown } = '/login') {
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<p>Dashboard destination</p>} />
          <Route path="/organizations" element={<p>Organizations destination</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  document.documentElement.dataset.theme = 'dark'
  window.localStorage.clear()
})

describe('login page', () => {
  it('renders only the supported password authentication controls', () => {
    renderLogin()
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('autocomplete', 'email')
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
    expect(screen.getByRole('link', { name: 'Forgot password?' })).toHaveAttribute('href', '/forgot-password')
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute('href', '/register')
    expect(screen.queryByText(/Google|Apple|Facebook/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/Remember me/i)).not.toBeInTheDocument()
  })

  it('validates empty and malformed values before calling login', async () => {
    const auth = createAuth()
    renderLogin(auth)
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByText('Email is required.')).toBeInTheDocument()
    expect(screen.getByText('Password is required.')).toBeInTheDocument()
    expect(auth.login).not.toHaveBeenCalled()

    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email')
    await userEvent.type(screen.getByLabelText('Password'), 'secret')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()
    expect(auth.login).not.toHaveBeenCalled()
  })

  it('shows and hides the password with an accessible control', async () => {
    renderLogin()
    const password = screen.getByLabelText('Password')
    await userEvent.type(password, 'Secret123!')
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password).toHaveAttribute('type', 'text')
    await userEvent.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(password).toHaveAttribute('type', 'password')
  })

  it('submits normalized credentials and restores the protected destination', async () => {
    const login = vi.fn().mockResolvedValue(undefined)
    renderLogin(createAuth(login), { pathname: '/login', state: { from: { pathname: '/organizations', search: '?view=grid' } } })
    await userEvent.type(screen.getByLabelText('Email'), ' user@example.com ')
    await userEvent.type(screen.getByLabelText('Password'), 'Password123!')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(login).toHaveBeenCalledWith({ email: 'user@example.com', password: 'Password123!' })
    expect(await screen.findByText('Organizations destination')).toBeInTheDocument()
  })

  it('renders Laravel 422 field errors and the generic credentials message', async () => {
    const login = vi.fn().mockRejectedValue(new ApiError('The provided credentials are incorrect.', 422, { email: ['The provided credentials are incorrect.'] }))
    renderLogin(createAuth(login))
    await userEvent.type(screen.getByLabelText('Email'), 'user@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'WrongPassword!')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    const messages = await screen.findAllByText('The provided credentials are incorrect.')
    expect(messages).toHaveLength(2)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
  })

  it('disables submission and exposes a named loading state', async () => {
    let resolveLogin: (() => void) | undefined
    const login = vi.fn(() => new Promise<void>((resolve) => { resolveLogin = resolve }))
    renderLogin(createAuth(login))
    await userEvent.type(screen.getByLabelText('Email'), 'user@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'Password123!')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByRole('button', { name: 'Signing in…' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Signing in…' })).toHaveAttribute('aria-busy', 'true')
    resolveLogin?.()
    await waitFor(() => expect(screen.getByText('Dashboard destination')).toBeInTheDocument())
  })

  it('switches and persists the official light theme', async () => {
    renderLogin()
    await userEvent.click(screen.getByRole('button', { name: 'Switch to light mode' }))
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(window.localStorage.getItem('maw-theme')).toBe('light')
    expect(screen.getByRole('button', { name: 'Switch to dark mode' })).toBeInTheDocument()
  })
})
