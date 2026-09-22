import { createContext, useContext } from 'react'
import type { ApiError } from '../api/client'
import type { Organization } from '../types/organization'

export interface OrganizationContextValue {
  organizations: Organization[]
  currentOrganization: Organization | null
  isLoading: boolean
  error: ApiError | null
  selectOrganization: (organizationId: number) => boolean
  activateOrganization: (organization: Organization) => void
  refreshOrganizations: () => Promise<Organization[]>
}

export const OrganizationContext = createContext<OrganizationContextValue | undefined>(undefined)

export function useOrganizations(): OrganizationContextValue {
  const context = useContext(OrganizationContext)
  if (!context) throw new Error('useOrganizations must be used inside OrganizationProvider')
  return context
}

export function useOptionalOrganizations(): OrganizationContextValue | undefined {
  return useContext(OrganizationContext)
}
