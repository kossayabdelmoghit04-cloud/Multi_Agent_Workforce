import type { LoginInput, RegisterInput, ResetPasswordInput, User } from '../types/auth'
import { ApiError, apiRequest, getCsrfCookie } from './client'

async function csrfPost<T>(path: string, payload?: object): Promise<T> {
  await getCsrfCookie()
  const request = () => apiRequest<T>(path, { method: 'POST', body: payload ? JSON.stringify(payload) : undefined })

  try {
    return await request()
  } catch (error) {
    // A stale XSRF cookie can produce a 419 after a long-lived tab. Refresh it
    // once, then let the explicit 419 message surface if the retry also fails.
    if (!(error instanceof ApiError) || error.status !== 419) throw error
    await getCsrfCookie()
    return request()
  }
}

export const authApi = {
  register: (input: RegisterInput) => csrfPost<{ user: User }>('/api/auth/register', input),
  login: (input: LoginInput) => csrfPost<{ user: User }>('/api/auth/login', input),
  logout: () => csrfPost<void>('/api/auth/logout'),
  currentUser: () => apiRequest<User>('/api/auth/me'),
  forgotPassword: (email: string) => csrfPost<{ message: string }>('/api/auth/forgot-password', { email }),
  resetPassword: (input: ResetPasswordInput) => csrfPost<{ message: string }>('/api/auth/reset-password', input),
  dashboard: () => apiRequest<{ message: string }>('/api/dashboard'),
}
