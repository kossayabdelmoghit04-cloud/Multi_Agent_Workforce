<?php

namespace App\Policies;

use App\Enums\OrganizationPermission;
use App\Models\Agent;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class AgentPolicy
{
    public function viewAny(User $user, Organization $organization): Response
    {
        return $this->authorize($user, $organization, OrganizationPermission::ViewAgents);
    }

    public function view(User $user, Agent $agent, Organization $organization): Response
    {
        if ($agent->organization_id !== $organization->id) {
            return Response::denyAsNotFound();
        }

        return $this->authorize($user, $organization, OrganizationPermission::ViewAgents);
    }

    public function create(User $user, Organization $organization): Response
    {
        return $this->authorize($user, $organization, OrganizationPermission::CreateAgents);
    }

    public function configure(User $user, Agent $agent, Organization $organization): Response
    {
        if ($agent->organization_id !== $organization->id) {
            return Response::denyAsNotFound();
        }

        return $this->authorize($user, $organization, OrganizationPermission::ConfigureAgents);
    }

    public function update(User $user, Agent $agent, Organization $organization): Response
    {
        if ($agent->organization_id !== $organization->id) {
            return Response::denyAsNotFound();
        }

        return $this->authorize($user, $organization, OrganizationPermission::UpdateAgents);
    }

    public function activate(User $user, Agent $agent, Organization $organization): Response
    {
        if ($agent->organization_id !== $organization->id) {
            return Response::denyAsNotFound();
        }

        return $this->authorize($user, $organization, OrganizationPermission::ActivateAgents);
    }

    public function deactivate(User $user, Agent $agent, Organization $organization): Response
    {
        if ($agent->organization_id !== $organization->id) {
            return Response::denyAsNotFound();
        }

        return $this->authorize($user, $organization, OrganizationPermission::ActivateAgents);
    }

    public function delete(User $user, Agent $agent, Organization $organization): Response
    {
        if ($agent->organization_id !== $organization->id) {
            return Response::denyAsNotFound();
        }

        return $this->authorize($user, $organization, OrganizationPermission::DeleteAgents);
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
}
