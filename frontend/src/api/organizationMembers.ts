import type { AddOrganizationMemberPayload, OrganizationMember, UpdateOrganizationMemberRolePayload } from '../types/organization'
import { apiRequest } from './client'

export const organizationMembersApi = {
  list: (organizationId: number) => apiRequest<OrganizationMember[]>(`/api/organizations/${organizationId}/members`),
  add: (organizationId: number, payload: AddOrganizationMemberPayload) => apiRequest<OrganizationMember>(`/api/organizations/${organizationId}/members`, {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  updateRole: (organizationId: number, userId: number, payload: UpdateOrganizationMemberRolePayload) => apiRequest<OrganizationMember>(`/api/organizations/${organizationId}/members/${userId}/role`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  }),
  remove: (organizationId: number, userId: number) => apiRequest<null>(`/api/organizations/${organizationId}/members/${userId}`, {
    method: 'DELETE',
  }),
}
