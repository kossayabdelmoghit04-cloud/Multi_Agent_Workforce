import type { LoginInput, RegisterInput, ResetPasswordInput, User } from '../types/auth'
import { apiRequest, getCsrfCookie } from './client'

async function csrfPost<T>(path: string, payload?: object): Promise<T> {
  await getCsrfCookie()
  return apiRequest<T>(path, { method: 'POST', body: payload ? JSON.stringify(payload) : undefined })
}

export const authApi = {
  register: (input: RegisterInput) => csrfPost<{ user: User }>('/api/auth/register', input),
  login: (input: LoginInput) => csrfPost<{ user: User }>('/api/auth/login', input),
  logout: () => apiRequest<void>('/api/auth/logout', { method: 'POST' }),
  currentUser: () => apiRequest<User>('/api/auth/me'),
  forgotPassword: (email: string) => csrfPost<{ message: string }>('/api/auth/forgot-password', { email }),
  resetPassword: (input: ResetPasswordInput) => csrfPost<{ message: string }>('/api/auth/reset-password', input),
  dashboard: () => apiRequest<{ message: string }>('/api/dashboard'),
}
