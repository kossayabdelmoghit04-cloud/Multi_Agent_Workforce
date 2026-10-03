export interface Organization {
  id: number
  name: string
  slug: string
  owner_id: number
  current_user_role: OrganizationRole
  permissions: OrganizationPermission[]
}

export interface CreateOrganizationPayload {
  name: string
}

export type UpdateOrganizationPayload = CreateOrganizationPayload

export type OrganizationRole = 'owner' | 'manager' | 'admin' | 'employee'
export type AssignableOrganizationRole = Exclude<OrganizationRole, 'owner'>
export type OrganizationPermission =
  | 'organization.view'
  | 'organization.update'
  | 'organization.members.view'
  | 'organization.members.add'
  | 'organization.members.remove'
  | 'organization.members.update_role'
  | 'organization.invitations.view'
  | 'organization.invitations.create'
  | 'organization.invitations.cancel'
  | 'agents.view'
  | 'agents.create'
  | 'agents.configure'
  | 'agents.update'
  | 'agents.activate'
  | 'agents.delete'

export interface OrganizationMember {
  id: number
  name: string
  email: string
  role: OrganizationRole
  is_owner: boolean
}

export interface AddOrganizationMemberPayload {
  user_id: number
}

export interface UpdateOrganizationMemberRolePayload {
  role: AssignableOrganizationRole
}

export type OrganizationInvitationStatus = 'pending' | 'accepted' | 'declined' | 'cancelled'

export interface OrganizationInvitation {
  id: number
  organization: Pick<Organization, 'id' | 'name' | 'slug'>
  email: string
  role: AssignableOrganizationRole
  status: OrganizationInvitationStatus
  expires_at: string
  is_expired: boolean
  created_at: string
  invited_by?: { id: number; name: string }
}

export interface CreateOrganizationInvitationPayload {
  email: string
  role: AssignableOrganizationRole
}
