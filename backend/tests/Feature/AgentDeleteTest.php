<?php

namespace Tests\Feature;

use App\Enums\AgentStatus;
use App\Enums\OrganizationPermission;
use App\Enums\OrganizationRole;
use App\Models\Agent;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class AgentDeleteTest extends TestCase
{
    use RefreshDatabase;

    #[DataProvider('authorizedRoles')]
    public function test_owner_admin_and_manager_can_delete_an_inactive_agent(OrganizationRole $role): void
    {
        $organization = Organization::factory()->create();
        $actor = $this->actorWithRole($organization, $role);
        $agent = $this->agentFor($organization);

        $this->actingAs($actor)
            ->deleteJson($this->endpoint($organization, $agent))
            ->assertNoContent();

        $this->assertDatabaseMissing('agents', ['id' => $agent->id]);
    }

    public function test_guest_cannot_delete_an_agent(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->deleteJson($this->endpoint($organization, $agent))
            ->assertUnauthorized();

        $this->assertDatabaseHas('agents', ['id' => $agent->id]);
    }

    public function test_employee_cannot_delete_an_agent(): void
    {
        $organization = Organization::factory()->create();
        $employee = $this->actorWithRole($organization, OrganizationRole::Employee);
        $agent = $this->agentFor($organization);

        $this->actingAs($employee)
            ->deleteJson($this->endpoint($organization, $agent))
            ->assertForbidden();

        $this->assertDatabaseHas('agents', ['id' => $agent->id]);
    }

    public function test_non_member_cannot_delete_an_agent_and_receives_not_found(): void
    {
        $organization = Organization::factory()->create();
        $outsider = User::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($outsider)
            ->deleteJson($this->endpoint($organization, $agent))
            ->assertNotFound();

        $this->assertDatabaseHas('agents', ['id' => $agent->id]);
    }

    public function test_user_cannot_delete_an_agent_through_an_inaccessible_tenant(): void
    {
        $accessible = Organization::factory()->create();
        $inaccessible = Organization::factory()->create();
        $agent = $this->agentFor($inaccessible);

        $this->actingAs($accessible->owner)
            ->deleteJson($this->endpoint($inaccessible, $agent))
            ->assertNotFound();

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'organization_id' => $inaccessible->id,
        ]);
    }

    public function test_mismatched_organization_and_agent_are_rejected_for_a_multi_tenant_actor(): void
    {
        $first = Organization::factory()->create();
        $second = Organization::factory()->create();
        $actor = $first->owner;
        $second->members()->attach($actor->id, ['role' => OrganizationRole::Manager->value]);
        $foreignAgent = $this->agentFor($second);

        $this->actingAs($actor)
            ->deleteJson($this->endpoint($first, $foreignAgent))
            ->assertNotFound();

        $this->assertDatabaseHas('agents', [
            'id' => $foreignAgent->id,
            'organization_id' => $second->id,
        ]);
    }

    public function test_active_agent_cannot_be_deleted_and_is_not_modified(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization, AgentStatus::Active);
        $updatedAt = $agent->updated_at->copy();

        $this->actingAs($organization->owner)
            ->deleteJson($this->endpoint($organization, $agent))
            ->assertConflict()
            ->assertExactJson([
                'message' => 'Active agents must be deactivated before deletion.',
            ]);

        $agent->refresh();
        $this->assertSame(AgentStatus::Active, $agent->status);
        $this->assertTrue($agent->updated_at->equalTo($updatedAt));
        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'status' => AgentStatus::Active->value,
        ]);
    }

    public function test_unknown_agent_returns_not_found(): void
    {
        $organization = Organization::factory()->create();

        $this->actingAs($organization->owner)
            ->deleteJson('/api/organizations/'.$organization->id.'/agents/999999')
            ->assertNotFound();
    }

    public function test_agent_delete_permission_is_exposed_for_each_role(): void
    {
        foreach (OrganizationRole::cases() as $role) {
            $organization = Organization::factory()->create();
            $actor = $this->actorWithRole($organization, $role);

            $permissions = $this->actingAs($actor)
                ->getJson('/api/organizations/'.$organization->id)
                ->assertOk()
                ->json('permissions');

            $this->assertSame(
                $role !== OrganizationRole::Employee,
                in_array(OrganizationPermission::DeleteAgents->value, $permissions, true),
            );
        }
    }

    public function test_agent_delete_permission_is_resolved_independently_for_each_tenant(): void
    {
        $first = Organization::factory()->create();
        $second = Organization::factory()->create();
        $actor = $this->actorWithRole($first, OrganizationRole::Manager);
        $second->members()->attach($actor->id, ['role' => OrganizationRole::Employee->value]);
        $firstAgent = $this->agentFor($first, name: 'First Agent');
        $secondAgent = $this->agentFor($second, name: 'Second Agent');

        $this->actingAs($actor)
            ->deleteJson($this->endpoint($first, $firstAgent))
            ->assertNoContent();
        $this->actingAs($actor)
            ->deleteJson($this->endpoint($second, $secondAgent))
            ->assertForbidden();

        $this->assertDatabaseMissing('agents', ['id' => $firstAgent->id]);
        $this->assertDatabaseHas('agents', ['id' => $secondAgent->id]);
    }

    /** @return array<string, array{OrganizationRole}> */
    public static function authorizedRoles(): array
    {
        return [
            'owner' => [OrganizationRole::Owner],
            'admin' => [OrganizationRole::Admin],
            'manager' => [OrganizationRole::Manager],
        ];
    }

    private function agentFor(
        Organization $organization,
        AgentStatus $status = AgentStatus::Inactive,
        string $name = 'Deletable Agent',
    ): Agent {
        $agent = new Agent([
            'name' => $name,
            'description' => 'Agent delete test.',
        ]);
        $agent->createdBy()->associate($organization->owner);
        $organization->agents()->save($agent);

        if ($status !== AgentStatus::Inactive) {
            $agent->forceFill(['status' => $status])->save();
        }

        return $agent->refresh();
    }

    private function actorWithRole(Organization $organization, OrganizationRole $role): User
    {
        if ($role === OrganizationRole::Owner) {
            return $organization->owner;
        }

        $user = User::factory()->create();
        $organization->members()->attach($user->id, ['role' => $role->value]);

        return $user;
    }

    private function endpoint(Organization $organization, Agent $agent): string
    {
        return '/api/organizations/'.$organization->id.'/agents/'.$agent->id;
    }
}
