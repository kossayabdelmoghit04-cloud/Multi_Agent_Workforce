import type { FieldErrors } from '../types/auth'

const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8000').replace(/\/$/, '')

export class ApiError extends Error {
  status: number
  errors: FieldErrors

  constructor(message: string, status = 0, errors: FieldErrors = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

function xsrfToken(): string | undefined {
  const cookie = document.cookie.split('; ').find((item) => item.startsWith('XSRF-TOKEN='))
  return cookie ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) : undefined
}

function publicMessage(status: number): string {
  if (status === 401) return 'Your session has expired. Please sign in again.'
  if (status === 419) return 'Your session has expired. Please try again.'
  if (status === 429) return 'Too many attempts. Please wait before trying again.'
  if (status >= 500) return 'The service is temporarily unavailable. Please try again later.'
  return 'Something went wrong. Please try again.'
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body) headers.set('Content-Type', 'application/json')
  const token = xsrfToken()
  if (token && !['GET', 'HEAD'].includes(init.method ?? 'GET')) headers.set('X-XSRF-TOKEN', token)

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, { ...init, headers, credentials: 'include' })
  } catch {
    throw new ApiError('Unable to reach the server. Check your connection.')
  }

  const data = response.status === 204
    ? null
    : await response.json().catch(() => null) as { message?: string; errors?: FieldErrors } | null

  if (!response.ok) {
    const safeBackendMessage = response.status === 422 ? data?.message : undefined
    throw new ApiError(safeBackendMessage ?? publicMessage(response.status), response.status, data?.errors)
  }
  return data as T
}

export function getCsrfCookie(): Promise<null> {
  return apiRequest('/sanctum/csrf-cookie')
}
