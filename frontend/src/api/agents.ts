import type { Agent } from '../types/agent'
import { apiRequest } from './client'

export const agentsApi = {
  list: (organizationId: number) => apiRequest<Agent[]>(`/api/organizations/${organizationId}/agents`),
}
