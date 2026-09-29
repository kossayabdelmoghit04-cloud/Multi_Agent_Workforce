<?php

namespace Tests\Feature;

use App\Enums\AgentStatus;
use App\Enums\OrganizationPermission;
use App\Enums\OrganizationRole;
use App\Models\Agent;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class AgentLifecycleTest extends TestCase
{
    use RefreshDatabase;

    public function test_agent_status_is_limited_to_inactive_and_active(): void
    {
        $this->assertSame(
            ['inactive', 'active'],
            array_map(
                static fn (AgentStatus $status): string => $status->value,
                AgentStatus::cases(),
            ),
        );
    }

    public function test_guest_cannot_activate_or_deactivate_an_agent(): void
    {
        $organization = Organization::factory()->create();
        $inactiveAgent = $this->agentFor($organization);
        $activeAgent = $this->agentFor($organization, AgentStatus::Active, 'Active Agent');

        $this->postJson($this->activateEndpoint($organization, $inactiveAgent))
            ->assertUnauthorized();
        $this->postJson($this->deactivateEndpoint($organization, $activeAgent))
            ->assertUnauthorized();

        $this->assertAgentStatus($inactiveAgent, AgentStatus::Inactive);
        $this->assertAgentStatus($activeAgent, AgentStatus::Active);
    }

    #[DataProvider('authorizedRoles')]
    public function test_owner_admin_and_manager_can_activate_a_configured_agent(OrganizationRole $role): void
    {
        $organization = Organization::factory()->create();
        $actor = $this->actorWithRole($organization, $role);
        $agent = $this->agentFor($organization);

        $this->actingAs($actor)
            ->postJson($this->activateEndpoint($organization, $agent))
            ->assertOk()
            ->assertJsonPath('id', $agent->id)
            ->assertJsonPath('status', AgentStatus::Active->value);

        $this->assertAgentStatus($agent, AgentStatus::Active);
    }

    public function test_successful_activation_returns_the_flat_agent_resource_contract(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->postJson($this->activateEndpoint($organization, $agent))
            ->assertOk()
            ->assertJsonMissingPath('data')
            ->assertJsonPath('id', $agent->id)
            ->assertJsonPath('organization_id', $organization->id)
            ->assertJsonPath('created_by', $organization->owner_id)
            ->assertJsonPath('name', 'Lifecycle Agent')
            ->assertJsonPath('description', 'Lifecycle description.')
            ->assertJsonPath('instructions', 'Support customers accurately.')
            ->assertJsonPath('language', 'fr')
            ->assertJsonPath('tone', 'professional')
            ->assertJsonPath('status', AgentStatus::Active->value)
            ->assertJsonStructure(['created_at', 'updated_at']);
    }

    public function test_employee_cannot_activate_or_deactivate_an_agent(): void
    {
        $organization = Organization::factory()->create();
        $employee = $this->actorWithRole($organization, OrganizationRole::Employee);
        $inactiveAgent = $this->agentFor($organization);
        $activeAgent = $this->agentFor($organization, AgentStatus::Active, 'Active Agent');

        $this->actingAs($employee)
            ->postJson($this->activateEndpoint($organization, $inactiveAgent))
            ->assertForbidden();
        $this->actingAs($employee)
            ->postJson($this->deactivateEndpoint($organization, $activeAgent))
            ->assertForbidden();

        $this->assertAgentStatus($inactiveAgent, AgentStatus::Inactive);
        $this->assertAgentStatus($activeAgent, AgentStatus::Active);
    }

    public function test_non_member_cannot_activate_or_deactivate_an_agent_and_receives_not_found(): void
    {
        $organization = Organization::factory()->create();
        $outsider = User::factory()->create();
        $inactiveAgent = $this->agentFor($organization);
        $activeAgent = $this->agentFor($organization, AgentStatus::Active, 'Active Agent');

        $this->actingAs($outsider)
            ->postJson($this->activateEndpoint($organization, $inactiveAgent))
            ->assertNotFound();
        $this->actingAs($outsider)
            ->postJson($this->deactivateEndpoint($organization, $activeAgent))
            ->assertNotFound();

        $this->assertAgentStatus($inactiveAgent, AgentStatus::Inactive);
        $this->assertAgentStatus($activeAgent, AgentStatus::Active);
    }

    public function test_user_cannot_use_lifecycle_actions_through_an_inaccessible_tenant(): void
    {
        $first = Organization::factory()->create();
        $second = Organization::factory()->create();
        $inactiveAgent = $this->agentFor($second);
        $activeAgent = $this->agentFor($second, AgentStatus::Active, 'Active Agent');

        $this->actingAs($first->owner)
            ->postJson($this->activateEndpoint($second, $inactiveAgent))
            ->assertNotFound();
        $this->actingAs($first->owner)
            ->postJson($this->deactivateEndpoint($second, $activeAgent))
            ->assertNotFound();

        $this->assertAgentStatus($inactiveAgent, AgentStatus::Inactive);
        $this->assertAgentStatus($activeAgent, AgentStatus::Active);
    }

    public function test_mismatched_organization_and_agent_are_rejected_for_a_multi_tenant_actor(): void
    {
        $first = Organization::factory()->create();
        $second = Organization::factory()->create();
        $actor = $first->owner;
        $second->members()->attach($actor->id, ['role' => OrganizationRole::Manager->value]);
        $inactiveAgent = $this->agentFor($second);
        $activeAgent = $this->agentFor($second, AgentStatus::Active, 'Active Agent');

        $this->actingAs($actor)
            ->postJson($this->activateEndpoint($first, $inactiveAgent))
            ->assertNotFound();
        $this->actingAs($actor)
            ->postJson($this->deactivateEndpoint($first, $activeAgent))
            ->assertNotFound();

        $this->assertAgentStatus($inactiveAgent, AgentStatus::Inactive);
        $this->assertAgentStatus($activeAgent, AgentStatus::Active);
    }

    public function test_unknown_agent_returns_not_found_for_each_lifecycle_action(): void
    {
        $organization = Organization::factory()->create();

        $this->actingAs($organization->owner)
            ->postJson("/api/organizations/{$organization->id}/agents/999999/activate")
            ->assertNotFound();
        $this->actingAs($organization->owner)
            ->postJson("/api/organizations/{$organization->id}/agents/999999/deactivate")
            ->assertNotFound();
    }

    #[DataProvider('missingConfigurationFields')]
    public function test_activation_requires_complete_configuration(string $field): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization, overrides: [$field => null]);

        $this->actingAs($organization->owner)
            ->postJson($this->activateEndpoint($organization, $agent))
            ->assertConflict()
            ->assertExactJson([
                'message' => 'The agent must be fully configured before activation.',
            ]);

        $this->assertAgentStatus($agent, AgentStatus::Inactive);
    }

    public function test_activating_an_active_agent_returns_conflict_without_changing_it(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization, AgentStatus::Active);

        $this->actingAs($organization->owner)
            ->postJson($this->activateEndpoint($organization, $agent))
            ->assertConflict()
            ->assertExactJson(['message' => 'The agent is already active.']);

        $this->assertAgentStatus($agent, AgentStatus::Active);
    }

    #[DataProvider('authorizedRoles')]
    public function test_owner_admin_and_manager_can_deactivate_an_active_agent(OrganizationRole $role): void
    {
        $organization = Organization::factory()->create();
        $actor = $this->actorWithRole($organization, $role);
        $agent = $this->agentFor($organization, AgentStatus::Active);

        $this->actingAs($actor)
            ->postJson($this->deactivateEndpoint($organization, $agent))
            ->assertOk()
            ->assertJsonMissingPath('data')
            ->assertJsonPath('id', $agent->id)
            ->assertJsonPath('status', AgentStatus::Inactive->value);

        $this->assertAgentStatus($agent, AgentStatus::Inactive);
    }

    public function test_deactivating_an_inactive_agent_returns_conflict_without_changing_it(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->postJson($this->deactivateEndpoint($organization, $agent))
            ->assertConflict()
            ->assertExactJson(['message' => 'The agent is already inactive.']);

        $this->assertAgentStatus($agent, AgentStatus::Inactive);
    }

    public function test_lifecycle_payload_cannot_mutate_any_field_other_than_server_controlled_status(): void
    {
        $organization = Organization::factory()->create();
        $otherOrganization = Organization::factory()->create();
        $otherCreator = User::factory()->create();
        $agent = $this->agentFor($organization);
        $createdAt = $agent->created_at->copy();
        $payload = [
            'id' => 999999,
            'organization_id' => $otherOrganization->id,
            'created_by' => $otherCreator->id,
            'name' => 'Injected name',
            'description' => 'Injected description.',
            'instructions' => 'Injected instructions.',
            'language' => 'ar',
            'tone' => 'friendly',
            'status' => AgentStatus::Inactive->value,
            'created_at' => '2000-01-01T00:00:00Z',
            'updated_at' => '2000-01-01T00:00:00Z',
        ];

        $this->actingAs($organization->owner)
            ->postJson($this->activateEndpoint($organization, $agent), $payload)
            ->assertOk()
            ->assertJsonPath('id', $agent->id)
            ->assertJsonPath('status', AgentStatus::Active->value);

        $agent->refresh();
        $this->assertProtectedFieldsUnchanged($agent, $organization, $createdAt);

        $payload['status'] = AgentStatus::Active->value;
        $this->actingAs($organization->owner)
            ->postJson($this->deactivateEndpoint($organization, $agent), $payload)
            ->assertOk()
            ->assertJsonPath('id', $agent->id)
            ->assertJsonPath('status', AgentStatus::Inactive->value);

        $agent->refresh();
        $this->assertProtectedFieldsUnchanged($agent, $organization, $createdAt);
    }

    public function test_agent_activation_permission_is_exposed_for_each_role(): void
    {
        foreach (OrganizationRole::cases() as $role) {
            $organization = Organization::factory()->create();
            $actor = $this->actorWithRole($organization, $role);
            $expected = $role !== OrganizationRole::Employee;

            $permissions = $this->actingAs($actor)
                ->getJson("/api/organizations/{$organization->id}")
                ->assertOk()
                ->json('permissions');

            $this->assertSame(
                $expected,
                in_array(OrganizationPermission::ActivateAgents->value, $permissions, true),
            );
        }
    }

    public function test_lifecycle_permission_is_resolved_independently_for_each_tenant(): void
    {
        $first = Organization::factory()->create();
        $second = Organization::factory()->create();
        $actor = $this->actorWithRole($first, OrganizationRole::Manager);
        $second->members()->attach($actor->id, ['role' => OrganizationRole::Employee->value]);
        $firstAgent = $this->agentFor($first, name: 'First Agent');
        $secondAgent = $this->agentFor($second, name: 'Second Agent');

        $this->actingAs($actor)
            ->postJson($this->activateEndpoint($first, $firstAgent))
            ->assertOk();
        $this->actingAs($actor)
            ->postJson($this->activateEndpoint($second, $secondAgent))
            ->assertForbidden();

        $this->assertAgentStatus($firstAgent, AgentStatus::Active);
        $this->assertAgentStatus($secondAgent, AgentStatus::Inactive);
    }

    public function test_postgresql_rejects_an_unsupported_agent_status(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            $this->markTestSkipped('The agent status check constraint is PostgreSQL-specific.');
        }

        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->expectException(QueryException::class);

        DB::table('agents')
            ->where('id', $agent->id)
            ->update(['status' => 'running']);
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

    /** @return array<string, array{string}> */
    public static function missingConfigurationFields(): array
    {
        return [
            'instructions' => ['instructions'],
            'language' => ['language'],
            'tone' => ['tone'],
        ];
    }

    /** @param array<string, mixed> $overrides */
    private function agentFor(
        Organization $organization,
        AgentStatus $status = AgentStatus::Inactive,
        string $name = 'Lifecycle Agent',
        array $overrides = [],
    ): Agent {
        $agent = new Agent(array_merge([
            'name' => $name,
            'description' => 'Lifecycle description.',
            'instructions' => 'Support customers accurately.',
            'language' => 'fr',
            'tone' => 'professional',
        ], $overrides));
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

    private function activateEndpoint(Organization $organization, Agent $agent): string
    {
        return "/api/organizations/{$organization->id}/agents/{$agent->id}/activate";
    }

    private function deactivateEndpoint(Organization $organization, Agent $agent): string
    {
        return "/api/organizations/{$organization->id}/agents/{$agent->id}/deactivate";
    }

    private function assertAgentStatus(Agent $agent, AgentStatus $status): void
    {
        $agent->refresh();

        $this->assertSame($status, $agent->status);
        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'status' => $status->value,
        ]);
    }

    private function assertProtectedFieldsUnchanged(
        Agent $agent,
        Organization $organization,
        \DateTimeInterface $createdAt,
    ): void {
        $this->assertSame($organization->id, $agent->organization_id);
        $this->assertSame($organization->owner_id, $agent->created_by);
        $this->assertSame('Lifecycle Agent', $agent->name);
        $this->assertSame('Lifecycle description.', $agent->description);
        $this->assertSame('Support customers accurately.', $agent->instructions);
        $this->assertSame('fr', $agent->language?->value);
        $this->assertSame('professional', $agent->tone?->value);
        $this->assertTrue($agent->created_at->equalTo($createdAt));
        $this->assertNotSame('2000-01-01 00:00:00', $agent->updated_at->format('Y-m-d H:i:s'));
    }
}
