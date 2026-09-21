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
