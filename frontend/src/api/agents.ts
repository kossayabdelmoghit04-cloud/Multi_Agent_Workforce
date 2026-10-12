import type { Agent, CreateAgentPayload } from '../types/agent'
import { apiRequest } from './client'

export const agentsApi = {
  list: (organizationId: number) => apiRequest<Agent[]>(`/api/organizations/${organizationId}/agents`),
  create: (organizationId: number, payload: CreateAgentPayload) => apiRequest<Agent>(`/api/organizations/${organizationId}/agents`, {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
}
