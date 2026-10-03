import type {
  AssignableOrganizationRole,
  Organization,
  OrganizationMember,
  OrganizationPermission,
  OrganizationRole,
} from '../types/organization'

export const organizationPermissions = {
  view: 'organization.view',
  update: 'organization.update',
  viewMembers: 'organization.members.view',
  addMembers: 'organization.members.add',
  removeMembers: 'organization.members.remove',
  updateMemberRoles: 'organization.members.update_role',
  viewInvitations: 'organization.invitations.view',
  createInvitation: 'organization.invitations.create',
  cancelInvitation: 'organization.invitations.cancel',
  viewAgents: 'agents.view',
  createAgents: 'agents.create',
  configureAgents: 'agents.configure',
  updateAgents: 'agents.update',
  activateAgents: 'agents.activate',
  deleteAgents: 'agents.delete',
} as const satisfies Record<string, OrganizationPermission>

export function hasOrganizationPermission(
  organization: Organization,
  permission: OrganizationPermission,
): boolean {
  return organization.permissions.includes(permission)
}

export function canManageOrganizationMember(
  organization: Organization,
  currentUserId: number,
  member: OrganizationMember,
  permission: OrganizationPermission,
): boolean {
  if (!hasOrganizationPermission(organization, permission) || member.is_owner) return false
  if (organization.current_user_role === 'owner') return true

  return organization.current_user_role === 'admin'
    && member.id !== currentUserId
    && (member.role === 'manager' || member.role === 'employee')
}

export function assignableRolesFor(role: OrganizationRole): AssignableOrganizationRole[] {
  if (role === 'owner') return ['admin', 'manager', 'employee']
  if (role === 'admin') return ['manager', 'employee']
  return []
}
