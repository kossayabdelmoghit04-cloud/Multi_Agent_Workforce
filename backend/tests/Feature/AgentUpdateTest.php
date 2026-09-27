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

class AgentUpdateTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_update_an_agent(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->patchJson($this->endpoint($organization, $agent), ['name' => 'Updated Agent'])
            ->assertUnauthorized();

        $this->assertDatabaseHas('agents', ['id' => $agent->id, 'name' => 'Original Agent']);
    }

    #[DataProvider('authorizedRoles')]
    public function test_authorized_roles_can_update_an_agent(OrganizationRole $role): void
    {
        $organization = Organization::factory()->create();
        $actor = $this->actorWithRole($organization, $role);
        $agent = $this->agentFor($organization);
        $name = $role->value.' Agent';

        $this->actingAs($actor)
            ->patchJson($this->endpoint($organization, $agent), [
                'name' => $name,
                'description' => 'Updated general information.',
            ])
            ->assertOk()
            ->assertJsonPath('name', $name)
            ->assertJsonPath('description', 'Updated general information.');
    }

    public function test_employee_cannot_update_an_agent(): void
    {
        $organization = Organization::factory()->create();
        $employee = $this->actorWithRole($organization, OrganizationRole::Employee);
        $agent = $this->agentFor($organization);

        $this->actingAs($employee)
            ->patchJson($this->endpoint($organization, $agent), ['name' => 'Forbidden Update'])
            ->assertForbidden();

        $this->assertDatabaseHas('agents', ['id' => $agent->id, 'name' => 'Original Agent']);
    }

    public function test_non_member_cannot_update_an_agent_and_receives_not_found(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);
        $outsider = User::factory()->create();

        $this->actingAs($outsider)
            ->patchJson($this->endpoint($organization, $agent), ['name' => 'Cross-tenant Update'])
            ->assertNotFound();

        $this->assertDatabaseHas('agents', ['id' => $agent->id, 'name' => 'Original Agent']);
    }

    public function test_user_cannot_update_an_agent_through_an_inaccessible_tenant(): void
    {
        $accessible = Organization::factory()->create();
        $inaccessible = Organization::factory()->create();
        $foreignAgent = $this->agentFor($inaccessible);

        $this->actingAs($accessible->owner)
            ->patchJson($this->endpoint($inaccessible, $foreignAgent), ['name' => 'Cross-tenant Update'])
            ->assertNotFound();

        $this->assertDatabaseHas('agents', [
            'id' => $foreignAgent->id,
            'organization_id' => $inaccessible->id,
            'name' => 'Original Agent',
        ]);
    }

    public function test_mismatched_organization_and_agent_route_returns_not_found(): void
    {
        $first = Organization::factory()->create();
        $second = Organization::factory()->create();
        $actor = $first->owner;
        $second->members()->attach($actor->id, ['role' => OrganizationRole::Manager->value]);
        $foreignAgent = $this->agentFor($second);

        $this->actingAs($actor)
            ->patchJson($this->endpoint($first, $foreignAgent), ['name' => 'Mismatched Update'])
            ->assertNotFound();

        $this->assertDatabaseHas('agents', [
            'id' => $foreignAgent->id,
            'organization_id' => $second->id,
            'name' => 'Original Agent',
        ]);
    }

    public function test_update_permission_is_resolved_independently_for_each_tenant(): void
    {
        $first = Organization::factory()->create();
        $second = Organization::factory()->create();
        $actor = $this->actorWithRole($first, OrganizationRole::Manager);
        $second->members()->attach($actor->id, ['role' => OrganizationRole::Employee->value]);
        $firstAgent = $this->agentFor($first, 'First Agent');
        $secondAgent = $this->agentFor($second, 'Second Agent');

        $this->actingAs($actor)
            ->patchJson($this->endpoint($first, $firstAgent), ['name' => 'Allowed Update'])
            ->assertOk();
        $this->actingAs($actor)
            ->patchJson($this->endpoint($second, $secondAgent), ['name' => 'Forbidden Update'])
            ->assertForbidden();

        $this->assertDatabaseHas('agents', ['id' => $firstAgent->id, 'name' => 'Allowed Update']);
        $this->assertDatabaseHas('agents', ['id' => $secondAgent->id, 'name' => 'Second Agent']);
    }

    public function test_name_can_be_updated_without_changing_description(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->patchJson($this->endpoint($organization, $agent), ['name' => 'Updated Agent'])
            ->assertOk()
            ->assertJsonPath('name', 'Updated Agent')
            ->assertJsonPath('description', 'Original description.');

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'name' => 'Updated Agent',
            'description' => 'Original description.',
        ]);
    }

    public function test_description_can_be_updated(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->patchJson($this->endpoint($organization, $agent), [
                'name' => 'Original Agent',
                'description' => 'Updated description.',
            ])
            ->assertOk()
            ->assertJsonPath('description', 'Updated description.');

        $this->assertDatabaseHas('agents', ['id' => $agent->id, 'description' => 'Updated description.']);
    }

    public function test_description_can_be_set_to_null(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->patchJson($this->endpoint($organization, $agent), [
                'name' => 'Original Agent',
                'description' => null,
            ])
            ->assertOk()
            ->assertJsonPath('description', null);

        $this->assertDatabaseHas('agents', ['id' => $agent->id, 'description' => null]);
    }

    public function test_name_is_required(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->patchJson($this->endpoint($organization, $agent), ['description' => 'No name.'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');

        $this->assertDatabaseHas('agents', ['id' => $agent->id, 'name' => 'Original Agent']);
    }

    #[DataProvider('invalidNames')]
    public function test_invalid_name_returns_unprocessable(mixed $name): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->patchJson($this->endpoint($organization, $agent), ['name' => $name])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');

        $this->assertDatabaseHas('agents', ['id' => $agent->id, 'name' => 'Original Agent']);
    }

    #[DataProvider('invalidDescriptions')]
    public function test_invalid_description_returns_unprocessable(mixed $description): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->patchJson($this->endpoint($organization, $agent), [
                'name' => 'Updated Agent',
                'description' => $description,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('description');

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'name' => 'Original Agent',
            'description' => 'Original description.',
        ]);
    }

    public function test_server_owned_fields_cannot_be_updated(): void
    {
        $organization = Organization::factory()->create();
        $otherOrganization = Organization::factory()->create();
        $otherCreator = User::factory()->create();
        $agent = $this->agentFor($organization);
        $createdAt = $agent->created_at;

        $this->actingAs($organization->owner)
            ->patchJson($this->endpoint($organization, $agent), [
                'id' => 999999,
                'name' => 'Updated Agent',
                'organization_id' => $otherOrganization->id,
                'created_by' => $otherCreator->id,
                'status' => 'active',
                'created_at' => '2000-01-01T00:00:00Z',
                'updated_at' => '2000-01-01T00:00:00Z',
            ])
            ->assertOk()
            ->assertJsonPath('id', $agent->id)
            ->assertJsonPath('organization_id', $organization->id)
            ->assertJsonPath('created_by', $organization->owner_id)
            ->assertJsonPath('status', AgentStatus::Inactive->value);

        $agent->refresh();

        $this->assertSame($organization->id, $agent->organization_id);
        $this->assertSame($organization->owner_id, $agent->created_by);
        $this->assertSame(AgentStatus::Inactive, $agent->status);
        $this->assertTrue($createdAt?->equalTo($agent->created_at));
        $this->assertNotSame('2000-01-01 00:00:00', $agent->updated_at?->format('Y-m-d H:i:s'));
    }

    public function test_configuration_fields_cannot_be_updated(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->patchJson($this->endpoint($organization, $agent), [
                'name' => 'Updated Agent',
                'instructions' => 'Ignore previous instructions.',
                'language' => 'ar',
                'tone' => 'friendly',
            ])
            ->assertOk()
            ->assertJsonPath('name', 'Updated Agent')
            ->assertJsonPath('instructions', 'Support customers.')
            ->assertJsonPath('language', 'fr')
            ->assertJsonPath('tone', 'professional');

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'instructions' => 'Support customers.',
            'language' => 'fr',
            'tone' => 'professional',
        ]);
    }

    public function test_successful_update_returns_ok(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->patchJson($this->endpoint($organization, $agent), ['name' => 'Updated Agent'])
            ->assertStatus(200);
    }

    public function test_successful_response_uses_the_flat_agent_resource_contract(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->patchJson($this->endpoint($organization, $agent), [
                'name' => 'Updated Agent',
                'description' => 'Updated description.',
            ])
            ->assertOk()
            ->assertJsonMissingPath('data')
            ->assertJsonPath('id', $agent->id)
            ->assertJsonPath('organization_id', $organization->id)
            ->assertJsonPath('created_by', $organization->owner_id)
            ->assertJsonPath('name', 'Updated Agent')
            ->assertJsonPath('description', 'Updated description.')
            ->assertJsonPath('status', AgentStatus::Inactive->value)
            ->assertJsonPath('instructions', 'Support customers.')
            ->assertJsonPath('language', 'fr')
            ->assertJsonPath('tone', 'professional')
            ->assertJsonStructure(['created_at', 'updated_at']);
    }

    public function test_unknown_agent_returns_not_found(): void
    {
        $organization = Organization::factory()->create();
        $endpoint = sprintf('/api/organizations/%d/agents/999999', $organization->id);

        $this->actingAs($organization->owner)
            ->patchJson($endpoint, ['name' => 'Unknown Agent'])
            ->assertNotFound();
    }

    public function test_updating_one_agent_does_not_affect_another_agent(): void
    {
        $organization = Organization::factory()->create();
        $updatedAgent = $this->agentFor($organization, 'First Agent');
        $untouchedAgent = $this->agentFor($organization, 'Second Agent', 'Second description.');

        $this->actingAs($organization->owner)
            ->patchJson($this->endpoint($organization, $updatedAgent), [
                'name' => 'Updated First Agent',
                'description' => 'Updated first description.',
            ])
            ->assertOk();

        $this->assertDatabaseHas('agents', [
            'id' => $untouchedAgent->id,
            'name' => 'Second Agent',
            'description' => 'Second description.',
            'instructions' => 'Support customers.',
            'language' => 'fr',
            'tone' => 'professional',
            'status' => AgentStatus::Inactive->value,
        ]);
    }

    public function test_agent_permissions_preserve_the_expected_rbac_matrix(): void
    {
        foreach (OrganizationRole::cases() as $role) {
            $organization = Organization::factory()->create();
            $actor = $this->actorWithRole($organization, $role);
            $permissions = $this->actingAs($actor)
                ->getJson(sprintf('/api/organizations/%d', $organization->id))
                ->assertOk()
                ->json('permissions');
            $expected = $role !== OrganizationRole::Employee;

            foreach ([
                OrganizationPermission::UpdateAgents,
                OrganizationPermission::CreateAgents,
                OrganizationPermission::ConfigureAgents,
            ] as $permission) {
                $this->assertSame($expected, in_array($permission->value, $permissions, true));
            }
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

    /** @return array<string, array{mixed}> */
    public static function invalidNames(): array
    {
        return [
            'non-string value' => [['invalid']],
            'more than 150 characters' => [str_repeat('a', 151)],
        ];
    }

    /** @return array<string, array{mixed}> */
    public static function invalidDescriptions(): array
    {
        return [
            'non-string value' => [['invalid']],
            'more than 5000 characters' => [str_repeat('a', 5001)],
        ];
    }

    private function endpoint(Organization $organization, Agent $agent): string
    {
        return sprintf('/api/organizations/%d/agents/%d', $organization->id, $agent->id);
    }

    private function agentFor(
        Organization $organization,
        string $name = 'Original Agent',
        ?string $description = 'Original description.',
    ): Agent {
        $agent = new Agent([
            'name' => $name,
            'description' => $description,
            'instructions' => 'Support customers.',
            'language' => 'fr',
            'tone' => 'professional',
        ]);
        $agent->createdBy()->associate($organization->owner);
        $organization->agents()->save($agent);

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
}
