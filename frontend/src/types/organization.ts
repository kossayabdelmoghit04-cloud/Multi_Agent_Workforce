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
