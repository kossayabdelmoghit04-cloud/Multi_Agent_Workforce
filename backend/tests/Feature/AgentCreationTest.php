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

class AgentCreationTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_create_an_agent(): void
    {
        $organization = Organization::factory()->create();

        $this->postJson("/api/organizations/{$organization->id}/agents", [
            'name' => 'Customer Support Agent',
        ])->assertUnauthorized();

        $this->assertDatabaseCount('agents', 0);
    }

    public function test_authorized_user_can_create_an_inactive_agent_for_the_current_organization(): void
    {
        $organization = Organization::factory()->create();
        $endpoint = "/api/organizations/{$organization->id}/agents";

        $response = $this->actingAs($organization->owner)->postJson($endpoint, [
            'name' => 'Customer Support Agent',
            'description' => 'Handles first-level customer support.',
        ])->assertCreated()
            ->assertJsonPath('organization_id', $organization->id)
            ->assertJsonPath('created_by', $organization->owner_id)
            ->assertJsonPath('name', 'Customer Support Agent')
            ->assertJsonPath('description', 'Handles first-level customer support.')
            ->assertJsonPath('status', AgentStatus::Inactive->value)
            ->assertJsonStructure(['id', 'created_at', 'updated_at'])
            ->assertJsonMissingPath('data');

        $agent = Agent::findOrFail($response->json('id'));

        $this->assertTrue($agent->organization->is($organization));
        $this->assertTrue($agent->createdBy->is($organization->owner));
        $this->assertSame(AgentStatus::Inactive, $agent->status);
        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'organization_id' => $organization->id,
            'created_by' => $organization->owner_id,
            'status' => AgentStatus::Inactive->value,
        ]);
    }

    #[DataProvider('authorizedRoles')]
    public function test_owner_admin_and_manager_can_create_agents(OrganizationRole $role): void
    {
        $organization = Organization::factory()->create();
        $actor = $this->actorWithRole($organization, $role);

        $this->actingAs($actor)
            ->postJson("/api/organizations/{$organization->id}/agents", [
                'name' => "Agent created by {$role->value}",
            ])->assertCreated()
            ->assertJsonPath('created_by', $actor->id);
    }

    public function test_name_is_required_and_must_be_a_reasonably_sized_string(): void
    {
        $organization = Organization::factory()->create();
        $endpoint = "/api/organizations/{$organization->id}/agents";

        foreach ([null, ['invalid'], str_repeat('a', 151)] as $name) {
            $this->actingAs($organization->owner)
                ->postJson($endpoint, ['name' => $name])
                ->assertUnprocessable()
                ->assertJsonValidationErrors('name');
        }

        $this->assertDatabaseCount('agents', 0);
    }

    public function test_description_is_nullable_and_validated_when_present(): void
    {
        $organization = Organization::factory()->create();
        $endpoint = "/api/organizations/{$organization->id}/agents";

        $this->actingAs($organization->owner)
            ->postJson($endpoint, ['name' => 'No Description'])
            ->assertCreated()
            ->assertJsonPath('description', null);

        $this->actingAs($organization->owner)
            ->postJson($endpoint, [
                'name' => 'Invalid Description',
                'description' => ['invalid'],
            ])->assertUnprocessable()
            ->assertJsonValidationErrors('description');

        $this->assertDatabaseHas('agents', [
            'organization_id' => $organization->id,
            'name' => 'No Description',
            'description' => null,
        ]);
    }

    public function test_outsider_cannot_create_an_agent_and_receives_not_found(): void
    {
        $organization = Organization::factory()->create();
        $outsider = User::factory()->create();

        $this->actingAs($outsider)
            ->postJson("/api/organizations/{$organization->id}/agents", [
                'name' => 'Cross-tenant Agent',
            ])->assertNotFound();

        $this->assertDatabaseCount('agents', 0);
    }

    public function test_employee_cannot_create_an_agent(): void
    {
        $organization = Organization::factory()->create();
        $employee = $this->actorWithRole($organization, OrganizationRole::Employee);

        $this->actingAs($employee)
            ->postJson("/api/organizations/{$organization->id}/agents", [
                'name' => 'Forbidden Agent',
            ])->assertForbidden();

        $this->assertDatabaseCount('agents', 0);
    }

    public function test_agent_creation_permission_is_isolated_between_organizations(): void
    {
        $first = Organization::factory()->create();
        $second = Organization::factory()->create();
        $actor = $this->actorWithRole($first, OrganizationRole::Manager);
        $second->members()->attach($actor->id, ['role' => OrganizationRole::Employee->value]);

        $this->actingAs($actor)
            ->postJson("/api/organizations/{$first->id}/agents", ['name' => 'Allowed Agent'])
            ->assertCreated();

        $this->actingAs($actor)
            ->postJson("/api/organizations/{$second->id}/agents", ['name' => 'Forbidden Agent'])
            ->assertForbidden();

        $this->assertDatabaseHas('agents', [
            'organization_id' => $first->id,
            'name' => 'Allowed Agent',
        ]);
        $this->assertDatabaseMissing('agents', [
            'organization_id' => $second->id,
        ]);
    }

    public function test_submitted_organization_id_cannot_change_the_tenant(): void
    {
        $organization = Organization::factory()->create();
        $other = Organization::factory()->create();

        $response = $this->actingAs($organization->owner)
            ->postJson("/api/organizations/{$organization->id}/agents", [
                'name' => 'Tenant-bound Agent',
                'organization_id' => $other->id,
            ])->assertCreated()
            ->assertJsonPath('organization_id', $organization->id);

        $this->assertDatabaseHas('agents', [
            'id' => $response->json('id'),
            'organization_id' => $organization->id,
        ]);
        $this->assertDatabaseMissing('agents', [
            'id' => $response->json('id'),
            'organization_id' => $other->id,
        ]);
    }

    public function test_submitted_created_by_cannot_impersonate_another_user(): void
    {
        $organization = Organization::factory()->create();
        $other = User::factory()->create();

        $response = $this->actingAs($organization->owner)
            ->postJson("/api/organizations/{$organization->id}/agents", [
                'name' => 'Authored Agent',
                'created_by' => $other->id,
            ])->assertCreated()
            ->assertJsonPath('created_by', $organization->owner_id);

        $this->assertDatabaseHas('agents', [
            'id' => $response->json('id'),
            'created_by' => $organization->owner_id,
        ]);
    }

    public function test_submitted_active_status_cannot_create_an_active_agent(): void
    {
        $organization = Organization::factory()->create();

        $response = $this->actingAs($organization->owner)
            ->postJson("/api/organizations/{$organization->id}/agents", [
                'name' => 'Inactive Agent',
                'status' => 'active',
            ])->assertCreated()
            ->assertJsonPath('status', AgentStatus::Inactive->value);

        $this->assertDatabaseHas('agents', [
            'id' => $response->json('id'),
            'status' => AgentStatus::Inactive->value,
        ]);
        $this->assertDatabaseMissing('agents', [
            'id' => $response->json('id'),
            'status' => 'active',
        ]);
    }

    public function test_database_rejects_an_unsupported_agent_status(): void
    {
        $organization = Organization::factory()->create();

        $this->expectException(QueryException::class);

        DB::table('agents')->insert([
            'organization_id' => $organization->id,
            'created_by' => $organization->owner_id,
            'name' => 'Invalid Status Agent',
            'status' => 'paused',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function test_submitted_identifiers_and_timestamps_are_ignored(): void
    {
        $organization = Organization::factory()->create();

        $response = $this->actingAs($organization->owner)
            ->postJson("/api/organizations/{$organization->id}/agents", [
                'id' => 999999,
                'name' => 'Server-owned Fields',
                'created_at' => '2000-01-01T00:00:00Z',
                'updated_at' => '2000-01-01T00:00:00Z',
            ])->assertCreated();

        $this->assertNotSame(999999, $response->json('id'));
        $this->assertNotSame('2000-01-01T00:00:00.000000Z', $response->json('created_at'));
        $this->assertNotSame('2000-01-01T00:00:00.000000Z', $response->json('updated_at'));
    }

    public function test_unknown_organization_returns_not_found(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson('/api/organizations/999999/agents', ['name' => 'Unknown Tenant Agent'])
            ->assertNotFound();

        $this->assertDatabaseCount('agents', 0);
    }

    public function test_agent_creation_permission_is_exposed_for_each_role(): void
    {
        foreach (OrganizationRole::cases() as $role) {
            $organization = Organization::factory()->create();
            $actor = $this->actorWithRole($organization, $role);
            $expected = OrganizationPermission::valuesFor($role);

            $response = $this->actingAs($actor)
                ->getJson("/api/organizations/{$organization->id}")
                ->assertOk()
                ->assertJsonPath('permissions', $expected);

            $this->assertSame(
                $role !== OrganizationRole::Employee,
                in_array(OrganizationPermission::CreateAgents->value, $response->json('permissions'), true),
            );
        }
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

    private function actorWithRole(Organization $organization, OrganizationRole $role): User
    {
        if ($role === OrganizationRole::Owner) {
            return $organization->owner;
        }

        $user = User::factory()->create();
        $organization->members()->attach($user->id, ['role' => $role->value]);

        return $user;
    }
}
