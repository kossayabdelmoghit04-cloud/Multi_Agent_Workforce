import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiRequest, resolveApiUrl } from './client'

afterEach(() => vi.restoreAllMocks())

describe('resolveApiUrl', () => {
  it('keeps localhost when the frontend uses localhost', () => {
    expect(resolveApiUrl('http://localhost:8000', 'localhost')).toBe('http://localhost:8000')
  })

  it('uses 127.0.0.1 when the frontend uses the IPv4 loopback address', () => {
    expect(resolveApiUrl('http://localhost:8000', '127.0.0.1')).toBe('http://127.0.0.1:8000')
  })

  it('does not rewrite a non-loopback API host', () => {
    expect(resolveApiUrl('https://api.example.com', '127.0.0.1')).toBe('https://api.example.com')
  })
})

describe('apiRequest error classification', () => {
  it('uses the connectivity message only for a transport failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(apiRequest('/api/auth/login')).rejects.toMatchObject({
      name: 'ApiError',
      message: 'Impossible de contacter le serveur',
      status: 0,
    } satisfies Partial<ApiError>)
  })

  it('keeps an HTTP 419 distinct from a network failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: 'CSRF token mismatch.' }), {
      status: 419,
      headers: { 'Content-Type': 'application/json' },
    })))
    await expect(apiRequest('/api/auth/login')).rejects.toMatchObject({
      status: 419,
      message: 'Your secure session could not be refreshed. Reload the page and try again.',
    } satisfies Partial<ApiError>)
  })
})
