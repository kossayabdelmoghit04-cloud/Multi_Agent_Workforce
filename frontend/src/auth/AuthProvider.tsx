import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { authApi } from '../api/auth'
import { ApiError } from '../api/client'
import type { User } from '../types/auth'
import { AuthContext, type AuthContextValue } from './AuthContext'
import { invalidateSession, markSessionAuthenticated, setSessionInvalidationHandler } from './sessionInvalidation'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const clearSession = useCallback(() => setUser(null), [])

  const refreshUser = useCallback(async () => {
    try {
      const currentUser = await authApi.currentUser()
      markSessionAuthenticated()
      setUser(currentUser)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) clearSession()
      else throw error
    }
  }, [clearSession])

  useEffect(() => setSessionInvalidationHandler(clearSession), [clearSession])

  useEffect(() => {
    // Session restoration is an intentional one-time synchronization with Laravel.
    // oxlint-disable-next-line react/set-state-in-effect
    refreshUser().catch(clearSession).finally(() => setIsLoading(false))
  }, [clearSession, refreshUser])

  const value = useMemo<AuthContextValue>(() => ({
    user,
    isAuthenticated: user !== null,
    isLoading,
    login: async (input) => {
      const authenticatedUser = (await authApi.login(input)).user
      markSessionAuthenticated()
      setUser(authenticatedUser)
    },
    register: async (input) => {
      const authenticatedUser = (await authApi.register(input)).user
      markSessionAuthenticated()
      setUser(authenticatedUser)
    },
    logout: async () => {
      try {
        await authApi.logout()
      } finally {
        invalidateSession()
        clearSession()
      }
    },
    refreshUser,
  }), [clearSession, isLoading, refreshUser, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
