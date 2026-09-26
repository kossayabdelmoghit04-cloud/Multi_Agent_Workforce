<?php

namespace App\Policies;

use App\Enums\OrganizationPermission;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class AgentPolicy
{
    public function create(User $user, Organization $organization): Response
    {
        $role = $organization->roleFor($user);

        if ($role === null) {
            return Response::denyAsNotFound();
        }

        return OrganizationPermission::CreateAgents->isGrantedTo($role)
            ? Response::allow()
            : Response::deny('Your organization role does not allow this action.');
    }
}
