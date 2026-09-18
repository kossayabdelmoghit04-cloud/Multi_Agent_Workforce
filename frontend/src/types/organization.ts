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

export interface OrganizationMember {
  id: number
  name: string
  email: string
  is_owner: boolean
}

export interface AddOrganizationMemberPayload {
  user_id: number
}
