import type { CreateOrganizationPayload, Organization, UpdateOrganizationPayload } from '../types/organization'
import { apiRequest } from './client'

export const organizationsApi = {
  list: () => apiRequest<Organization[]>('/api/organizations'),
  get: (id: number) => apiRequest<Organization>(`/api/organizations/${id}`),
  create: (payload: CreateOrganizationPayload) => apiRequest<Organization>('/api/organizations', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  update: (id: number, payload: UpdateOrganizationPayload) => apiRequest<Organization>(`/api/organizations/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  }),
}
