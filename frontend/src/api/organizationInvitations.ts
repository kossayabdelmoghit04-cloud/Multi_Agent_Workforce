import type { CreateOrganizationInvitationPayload, OrganizationInvitation } from '../types/organization'
import { apiRequest } from './client'

export const organizationInvitationsApi = {
  listForOrganization: (organizationId: number) => apiRequest<OrganizationInvitation[]>(`/api/organizations/${organizationId}/invitations`),
  create: (organizationId: number, payload: CreateOrganizationInvitationPayload) => apiRequest<OrganizationInvitation>(`/api/organizations/${organizationId}/invitations`, {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  cancel: (organizationId: number, invitationId: number) => apiRequest<null>(`/api/organizations/${organizationId}/invitations/${invitationId}`, {
    method: 'DELETE',
  }),
  received: () => apiRequest<OrganizationInvitation[]>('/api/invitations'),
  get: (identifier: string | number) => apiRequest<OrganizationInvitation>(`/api/invitations/${encodeURIComponent(identifier)}`),
  accept: (identifier: string | number) => apiRequest<OrganizationInvitation>(`/api/invitations/${encodeURIComponent(identifier)}/accept`, { method: 'POST' }),
  decline: (identifier: string | number) => apiRequest<OrganizationInvitation>(`/api/invitations/${encodeURIComponent(identifier)}/decline`, { method: 'POST' }),
}
