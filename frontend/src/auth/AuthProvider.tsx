import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { authApi } from '../api/auth'
import { ApiError } from '../api/client'
import type { User } from '../types/auth'
import { AuthContext, type AuthContextValue } from './AuthContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    try {
      setUser(await authApi.currentUser())
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) setUser(null)
      else throw error
    }
  }, [])

  useEffect(() => {
    // Session restoration is an intentional one-time synchronization with Laravel.
    // oxlint-disable-next-line react/set-state-in-effect
    refreshUser().catch(() => setUser(null)).finally(() => setIsLoading(false))
  }, [refreshUser])

  const value = useMemo<AuthContextValue>(() => ({
    user,
    isAuthenticated: user !== null,
    isLoading,
    login: async (input) => setUser((await authApi.login(input)).user),
    register: async (input) => setUser((await authApi.register(input)).user),
    logout: async () => { await authApi.logout(); setUser(null) },
    refreshUser,
  }), [isLoading, refreshUser, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
