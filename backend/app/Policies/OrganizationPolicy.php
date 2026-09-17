<?php

namespace App\Policies;

use App\Models\Organization;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class OrganizationPolicy
{
    public function view(User $user, Organization $organization): Response
    {
        return $this->owns($user, $organization);
    }

    public function update(User $user, Organization $organization): Response
    {
        return $this->owns($user, $organization);
    }

    private function owns(User $user, Organization $organization): Response
    {
        return $user->id === $organization->owner_id
            ? Response::allow()
            : Response::denyAsNotFound();
    }
}
