import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ApiError } from '../api/client'
import { organizationsApi } from '../api/organizations'
import type { Organization } from '../types/organization'
import { OrganizationContext, type OrganizationContextValue } from './OrganizationContext'

export const ACTIVE_ORGANIZATION_STORAGE_KEY = 'maw-active-organization-id'

function storedOrganizationId(): number | null {
  const stored = window.localStorage.getItem(ACTIVE_ORGANIZATION_STORAGE_KEY)
  if (stored === null || !/^\d+$/.test(stored)) return null
  const id = Number(stored)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

function persistOrganization(organization: Organization | null): void {
  if (organization === null) window.localStorage.removeItem(ACTIVE_ORGANIZATION_STORAGE_KEY)
  else window.localStorage.setItem(ACTIVE_ORGANIZATION_STORAGE_KEY, String(organization.id))
}

export function OrganizationProvider({ children }: { children: ReactNode }) {
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [currentOrganization, setCurrentOrganization] = useState<Organization | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const latestRequestId = useRef(0)

  const refreshOrganizations = useCallback(async () => {
    const requestId = ++latestRequestId.current
    setIsLoading(true)
    setError(null)
    try {
      const accessible = await organizationsApi.list()
      if (requestId !== latestRequestId.current) return accessible

      const preferredId = storedOrganizationId()
      const selected = accessible.find((organization) => organization.id === preferredId)
        ?? accessible.at(0)
        ?? null

      setOrganizations(accessible)
      setCurrentOrganization(selected)
      persistOrganization(selected)
      return accessible
    } catch (caught) {
      const apiError = caught instanceof ApiError
        ? caught
        : new ApiError('Unable to load organizations. Please try again.')
      if (requestId === latestRequestId.current) {
        setError(apiError)
        if (apiError.status === 401) {
          setOrganizations([])
          setCurrentOrganization(null)
          persistOrganization(null)
        }
      }
      throw apiError
    } finally {
      if (requestId === latestRequestId.current) setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    // Initial tenant synchronization is the purpose of this provider effect.
    // oxlint-disable-next-line react/set-state-in-effect
    void refreshOrganizations().catch(() => undefined)
    return () => { latestRequestId.current += 1 }
  }, [refreshOrganizations])

  const selectOrganization = useCallback((organizationId: number) => {
    const selected = organizations.find((organization) => organization.id === organizationId)
    if (!selected) return false
    setCurrentOrganization(selected)
    persistOrganization(selected)
    return true
  }, [organizations])

  const activateOrganization = useCallback((organization: Organization) => {
    // This method is called only with an Organization returned by the API
    // (detail or create). Server-side tenant middleware remains authoritative.
    setOrganizations((current) => current.some((item) => item.id === organization.id)
      ? current.map((item) => item.id === organization.id ? organization : item)
      : [organization, ...current])
    setCurrentOrganization(organization)
    persistOrganization(organization)
  }, [])

  const value = useMemo<OrganizationContextValue>(() => ({
    organizations,
    currentOrganization,
    isLoading,
    error,
    selectOrganization,
    activateOrganization,
    refreshOrganizations,
  }), [activateOrganization, currentOrganization, error, isLoading, organizations, refreshOrganizations, selectOrganization])

  return <OrganizationContext.Provider value={value}>{children}</OrganizationContext.Provider>
}
