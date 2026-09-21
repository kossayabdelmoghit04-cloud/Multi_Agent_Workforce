export interface Organization {
  id: number
  name: string
  slug: string
  owner_id: number
}

export interface CreateOrganizationPayload {
  name: string
}

export type UpdateOrganizationPayload = CreateOrganizationPayload

export type OrganizationRole = 'owner' | 'manager' | 'admin' | 'employee'
export type AssignableOrganizationRole = Exclude<OrganizationRole, 'owner'>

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
