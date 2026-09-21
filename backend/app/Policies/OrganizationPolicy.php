<?php

namespace App\Policies;

use App\Models\Organization;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class OrganizationPolicy
{
    public function view(User $user, Organization $organization): Response
    {
        return $this->belongsToOrganization($user, $organization)
            ? Response::allow()
            : Response::denyAsNotFound();
    }

    public function update(User $user, Organization $organization): Response
    {
        return $this->manage($user, $organization);
    }

    public function manageMembers(User $user, Organization $organization): Response
    {
        return $this->manage($user, $organization);
    }

    public function manageRoles(User $user, Organization $organization): Response
    {
        return $this->manage($user, $organization);
    }

    private function manage(User $user, Organization $organization): Response
    {
        if ($user->id === $organization->owner_id) {
            return Response::allow();
        }

        return $this->belongsToOrganization($user, $organization)
            ? Response::deny('Only the organization owner can perform this action.')
            : Response::denyAsNotFound();
    }

    private function belongsToOrganization(User $user, Organization $organization): bool
    {
        return $user->id === $organization->owner_id
            || $organization->members()->whereKey($user->id)->exists();
    }
}
