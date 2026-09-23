import type { FieldErrors } from '../types/auth'
import { invalidateSession } from '../auth/sessionInvalidation'

const loopbackHosts = new Set(['localhost', '127.0.0.1'])

export function resolveApiUrl(configuredUrl: string, browserHostname: string): string {
  const url = new URL(configuredUrl)

  // Keep the SPA and API on the same loopback host so Sanctum's host-scoped
  // session and XSRF cookies work from both localhost and 127.0.0.1.
  if (loopbackHosts.has(url.hostname) && loopbackHosts.has(browserHostname)) {
    url.hostname = browserHostname
  }

  return url.toString().replace(/\/$/, '')
}

const API_URL = resolveApiUrl(
  import.meta.env.VITE_API_URL ?? 'http://localhost:8000',
  window.location.hostname,
)

const publicSessionPaths = new Set([
  '/sanctum/csrf-cookie',
  '/api/auth/register',
  '/api/auth/login',
  '/api/auth/forgot-password',
  '/api/auth/reset-password',
])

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
  if (status === 403) return 'You do not have permission to perform this action.'
  if (status === 404) return 'The requested resource could not be found.'
  if (status === 409) return 'The request conflicts with the current state of the resource.'
  if (status === 410) return 'This invitation has expired and can no longer be used.'
  if (status === 419) return 'Your secure session could not be refreshed. Reload the page and try again.'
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
    // Status 0 is reserved for transport failures: HTTP errors must never be
    // presented as a connectivity issue.
    throw new ApiError('Impossible de contacter le serveur')
  }

  const data = response.status === 204
    ? null
    : await response.json().catch(() => null) as { message?: string; errors?: FieldErrors } | null

  if (!response.ok) {
    if (response.status === 401 && !publicSessionPaths.has(path)) invalidateSession()
    const safeBackendMessage = response.status === 422 ? data?.message : undefined
    throw new ApiError(safeBackendMessage ?? publicMessage(response.status), response.status, data?.errors)
  }
  return data as T
}

export function getCsrfCookie(): Promise<null> {
  return apiRequest('/sanctum/csrf-cookie')
}
