<?php

namespace App\Policies;

use App\Enums\OrganizationPermission;
use App\Enums\OrganizationRole;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class OrganizationPolicy
{
    public function view(User $user, Organization $organization): Response
    {
        return $this->authorize($user, $organization, OrganizationPermission::ViewOrganization);
    }

    public function update(User $user, Organization $organization): Response
    {
        return $this->authorize($user, $organization, OrganizationPermission::UpdateOrganization);
    }

    public function viewMembers(User $user, Organization $organization): Response
    {
        return $this->authorize($user, $organization, OrganizationPermission::ViewMembers);
    }

    public function addMembers(User $user, Organization $organization): Response
    {
        return $this->authorize($user, $organization, OrganizationPermission::AddMembers);
    }

    public function removeMembers(User $user, Organization $organization): Response
    {
        return $this->authorize($user, $organization, OrganizationPermission::RemoveMembers);
    }

    public function updateMemberRoles(User $user, Organization $organization): Response
    {
        return $this->authorize($user, $organization, OrganizationPermission::UpdateMemberRoles);
    }

    public function removeMember(User $user, Organization $organization, User $member): Response
    {
        $authorization = $this->removeMembers($user, $organization);
        if ($authorization->denied()) {
            return $authorization;
        }

        return $this->canAdminManageMember($user, $organization, $member);
    }

    public function updateMemberRole(
        User $user,
        Organization $organization,
        User $member,
        OrganizationRole $newRole,
    ): Response {
        $authorization = $this->updateMemberRoles($user, $organization);
        if ($authorization->denied()) {
            return $authorization;
        }

        $targetAuthorization = $this->canAdminManageMember($user, $organization, $member);
        if ($targetAuthorization->denied()) {
            return $targetAuthorization;
        }

        $actorRole = $organization->roleFor($user);
        if ($actorRole === OrganizationRole::Admin
            && ! in_array($newRole, [OrganizationRole::Manager, OrganizationRole::Employee], true)) {
            return Response::deny('Administrators may only assign manager or employee roles.');
        }

        return Response::allow();
    }

    private function authorize(
        User $user,
        Organization $organization,
        OrganizationPermission $permission,
    ): Response {
        $role = $organization->roleFor($user);

        if ($role === null) {
            return Response::denyAsNotFound();
        }

        return $permission->isGrantedTo($role)
            ? Response::allow()
            : Response::deny('Your organization role does not allow this action.');
    }

    private function canAdminManageMember(User $user, Organization $organization, User $member): Response
    {
        $actorRole = $organization->roleFor($user);
        if ($actorRole === OrganizationRole::Owner) {
            return Response::allow();
        }

        $memberRole = $organization->roleFor($member);
        if ($memberRole === null) {
            return Response::denyAsNotFound();
        }

        if ($actorRole === OrganizationRole::Admin
            && $user->id !== $member->id
            && in_array($memberRole, [OrganizationRole::Manager, OrganizationRole::Employee], true)) {
            return Response::allow();
        }

        return Response::deny('Administrators cannot manage themselves, the owner, or another administrator.');
    }
}
