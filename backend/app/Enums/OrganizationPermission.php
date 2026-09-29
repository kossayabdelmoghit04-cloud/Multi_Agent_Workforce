<?php

namespace App\Enums;

enum OrganizationPermission: string
{
    case ViewOrganization = 'organization.view';
    case UpdateOrganization = 'organization.update';
    case ViewMembers = 'organization.members.view';
    case AddMembers = 'organization.members.add';
    case RemoveMembers = 'organization.members.remove';
    case UpdateMemberRoles = 'organization.members.update_role';
    case ViewInvitations = 'organization.invitations.view';
    case CreateInvitation = 'organization.invitations.create';
    case CancelInvitation = 'organization.invitations.cancel';
    case ViewAgents = 'agents.view';
    case CreateAgents = 'agents.create';
    case ConfigureAgents = 'agents.configure';
    case UpdateAgents = 'agents.update';
    case ActivateAgents = 'agents.activate';
    case DeleteAgents = 'agents.delete';

    public function isGrantedTo(OrganizationRole $role): bool
    {
        return match ($this) {
            self::ViewOrganization, self::ViewMembers, self::ViewAgents => true,
            self::CreateAgents,
            self::ConfigureAgents,
            self::UpdateAgents,
            self::ActivateAgents,
            self::DeleteAgents => in_array($role, [
                OrganizationRole::Owner,
                OrganizationRole::Admin,
                OrganizationRole::Manager,
            ], true),
            self::UpdateOrganization,
            self::AddMembers,
            self::RemoveMembers,
            self::UpdateMemberRoles,
            self::ViewInvitations,
            self::CreateInvitation,
            self::CancelInvitation => in_array($role, [
                OrganizationRole::Owner,
                OrganizationRole::Admin,
            ], true),
        };
    }

    /** @return list<string> */
    public static function valuesFor(OrganizationRole $role): array
    {
        return array_values(array_map(
            static fn (self $permission): string => $permission->value,
            array_filter(self::cases(), static fn (self $permission): bool => $permission->isGrantedTo($role)),
        ));
    }
}
