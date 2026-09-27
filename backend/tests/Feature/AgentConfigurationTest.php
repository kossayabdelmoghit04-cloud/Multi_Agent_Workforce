<?php

namespace Tests\Feature;

use App\Enums\AgentStatus;
use App\Enums\OrganizationRole;
use App\Models\Agent;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class AgentConfigurationTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_configure_an_agent(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->putJson($this->endpoint($organization, $agent), $this->validConfiguration())
            ->assertUnauthorized();

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'instructions' => null,
            'language' => null,
            'tone' => null,
        ]);
    }

    #[DataProvider('authorizedRoles')]
    public function test_owner_admin_and_manager_can_configure_an_agent(OrganizationRole $role): void
    {
        $organization = Organization::factory()->create();
        $actor = $this->actorWithRole($organization, $role);
        $agent = $this->agentFor($organization);

        $this->actingAs($actor)
            ->putJson($this->endpoint($organization, $agent), $this->validConfiguration())
            ->assertOk();

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'instructions' => 'You are a customer support assistant.',
            'language' => 'fr',
            'tone' => 'professional',
        ]);
    }

    public function test_employee_cannot_configure_an_agent(): void
    {
        $organization = Organization::factory()->create();
        $employee = $this->actorWithRole($organization, OrganizationRole::Employee);
        $agent = $this->agentFor($organization);

        $this->actingAs($employee)
            ->putJson($this->endpoint($organization, $agent), $this->validConfiguration())
            ->assertForbidden();

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'instructions' => null,
            'language' => null,
            'tone' => null,
        ]);
    }

    public function test_non_member_cannot_configure_an_agent_and_receives_not_found(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);
        $outsider = User::factory()->create();

        $this->actingAs($outsider)
            ->putJson($this->endpoint($organization, $agent), $this->validConfiguration())
            ->assertNotFound();

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'instructions' => null,
            'language' => null,
            'tone' => null,
        ]);
    }

    public function test_user_cannot_configure_an_agent_through_an_inaccessible_tenant(): void
    {
        $first = Organization::factory()->create();
        $second = Organization::factory()->create();
        $foreignAgent = $this->agentFor($second);

        $this->actingAs($first->owner)
            ->putJson($this->endpoint($second, $foreignAgent), $this->validConfiguration())
            ->assertNotFound();

        $this->assertDatabaseHas('agents', [
            'id' => $foreignAgent->id,
            'organization_id' => $second->id,
            'instructions' => null,
            'language' => null,
            'tone' => null,
        ]);
    }

    public function test_mismatched_organization_and_agent_route_is_rejected_even_when_actor_can_configure_both_tenants(): void
    {
        $first = Organization::factory()->create();
        $second = Organization::factory()->create();
        $actor = $first->owner;
        $second->members()->attach($actor->id, ['role' => OrganizationRole::Manager->value]);
        $foreignAgent = $this->agentFor($second);

        $this->actingAs($actor)
            ->putJson($this->endpoint($first, $foreignAgent), $this->validConfiguration())
            ->assertNotFound();

        $this->assertDatabaseHas('agents', [
            'id' => $foreignAgent->id,
            'organization_id' => $second->id,
            'instructions' => null,
            'language' => null,
            'tone' => null,
        ]);
    }

    public function test_configuration_permission_is_resolved_independently_for_each_tenant(): void
    {
        $first = Organization::factory()->create();
        $second = Organization::factory()->create();
        $actor = $this->actorWithRole($first, OrganizationRole::Manager);
        $second->members()->attach($actor->id, ['role' => OrganizationRole::Employee->value]);
        $firstAgent = $this->agentFor($first, 'First Agent');
        $secondAgent = $this->agentFor($second, 'Second Agent');

        $this->actingAs($actor)
            ->putJson($this->endpoint($first, $firstAgent), $this->validConfiguration())
            ->assertOk();

        $this->actingAs($actor)
            ->putJson($this->endpoint($second, $secondAgent), $this->validConfiguration())
            ->assertForbidden();

        $this->assertDatabaseHas('agents', [
            'id' => $firstAgent->id,
            'instructions' => 'You are a customer support assistant.',
        ]);
        $this->assertDatabaseHas('agents', [
            'id' => $secondAgent->id,
            'instructions' => null,
        ]);
    }

    public function test_valid_instructions_are_saved(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);
        $instructions = 'Answer billing questions and escalate account-security requests.';

        $this->actingAs($organization->owner)
            ->putJson($this->endpoint($organization, $agent), $this->validConfiguration([
                'instructions' => $instructions,
            ]))
            ->assertOk()
            ->assertJsonPath('instructions', $instructions);

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'instructions' => $instructions,
        ]);
    }

    #[DataProvider('supportedLanguages')]
    public function test_each_supported_language_is_saved(string $language): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->putJson($this->endpoint($organization, $agent), $this->validConfiguration([
                'language' => $language,
            ]))
            ->assertOk()
            ->assertJsonPath('language', $language);

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'language' => $language,
        ]);
    }

    #[DataProvider('supportedTones')]
    public function test_each_supported_tone_is_saved(string $tone): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->putJson($this->endpoint($organization, $agent), $this->validConfiguration([
                'tone' => $tone,
            ]))
            ->assertOk()
            ->assertJsonPath('tone', $tone);

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'tone' => $tone,
        ]);
    }

    #[DataProvider('invalidLanguages')]
    public function test_invalid_language_is_rejected(mixed $language): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->putJson($this->endpoint($organization, $agent), $this->validConfiguration([
                'language' => $language,
            ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('language');

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'language' => null,
        ]);
    }

    #[DataProvider('invalidTones')]
    public function test_invalid_tone_is_rejected(mixed $tone): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->putJson($this->endpoint($organization, $agent), $this->validConfiguration([
                'tone' => $tone,
            ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('tone');

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'tone' => null,
        ]);
    }

    public function test_missing_instructions_are_rejected(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);
        $payload = $this->validConfiguration();
        unset($payload['instructions']);

        $this->actingAs($organization->owner)
            ->putJson($this->endpoint($organization, $agent), $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('instructions');

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'instructions' => null,
        ]);
    }

    #[DataProvider('otherRequiredConfigurationFields')]
    public function test_language_and_tone_are_required_for_complete_configuration(string $field): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);
        $payload = $this->validConfiguration();
        unset($payload[$field]);

        $this->actingAs($organization->owner)
            ->putJson($this->endpoint($organization, $agent), $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors($field);

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            $field => null,
        ]);
    }

    public function test_instructions_longer_than_ten_thousand_characters_are_rejected(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->putJson($this->endpoint($organization, $agent), $this->validConfiguration([
                'instructions' => str_repeat('a', 10_001),
            ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('instructions');

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'instructions' => null,
        ]);
    }

    public function test_submitted_organization_id_cannot_change_the_agent_tenant(): void
    {
        $organization = Organization::factory()->create();
        $other = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->putJson($this->endpoint($organization, $agent), $this->validConfiguration([
                'organization_id' => $other->id,
            ]))
            ->assertOk()
            ->assertJsonPath('organization_id', $organization->id);

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'organization_id' => $organization->id,
        ]);
        $this->assertDatabaseMissing('agents', [
            'id' => $agent->id,
            'organization_id' => $other->id,
        ]);
    }

    public function test_submitted_created_by_cannot_change_the_agent_creator(): void
    {
        $organization = Organization::factory()->create();
        $other = User::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->putJson($this->endpoint($organization, $agent), $this->validConfiguration([
                'created_by' => $other->id,
            ]))
            ->assertOk()
            ->assertJsonPath('created_by', $organization->owner_id);

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'created_by' => $organization->owner_id,
        ]);
    }

    public function test_submitted_status_cannot_activate_the_agent(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->putJson($this->endpoint($organization, $agent), $this->validConfiguration([
                'status' => 'active',
            ]))
            ->assertOk()
            ->assertJsonPath('status', AgentStatus::Inactive->value);

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'status' => AgentStatus::Inactive->value,
        ]);
        $this->assertDatabaseMissing('agents', [
            'id' => $agent->id,
            'status' => 'active',
        ]);
    }

    public function test_name_cannot_be_modified_by_the_configuration_endpoint(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization, 'Original Agent Name');

        $this->actingAs($organization->owner)
            ->putJson($this->endpoint($organization, $agent), $this->validConfiguration([
                'name' => 'Injected Agent Name',
            ]))
            ->assertOk()
            ->assertJsonPath('name', 'Original Agent Name');

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'name' => 'Original Agent Name',
        ]);
    }

    public function test_description_cannot_be_modified_by_the_configuration_endpoint(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization, description: 'Original description.');

        $this->actingAs($organization->owner)
            ->putJson($this->endpoint($organization, $agent), $this->validConfiguration([
                'description' => 'Injected description.',
            ]))
            ->assertOk()
            ->assertJsonPath('description', 'Original description.');

        $this->assertDatabaseHas('agents', [
            'id' => $agent->id,
            'description' => 'Original description.',
        ]);
    }

    public function test_submitted_id_and_timestamps_are_ignored(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->putJson($this->endpoint($organization, $agent), $this->validConfiguration([
                'id' => 999999,
                'created_at' => '2000-01-01T00:00:00Z',
                'updated_at' => '2000-01-01T00:00:00Z',
            ]))
            ->assertOk()
            ->assertJsonPath('id', $agent->id);

        $agent->refresh();

        $this->assertSame($agent->id, $agent->getKey());
        $this->assertNotSame('2000-01-01 00:00:00', $agent->created_at?->format('Y-m-d H:i:s'));
        $this->assertNotSame('2000-01-01 00:00:00', $agent->updated_at?->format('Y-m-d H:i:s'));
    }

    public function test_successful_configuration_returns_ok(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs($organization->owner)
            ->putJson($this->endpoint($organization, $agent), $this->validConfiguration())
            ->assertStatus(200);
    }

    public function test_successful_response_uses_the_flat_agent_resource_contract(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization, 'Support Agent', 'First-level support.');

        $this->actingAs($organization->owner)
            ->putJson($this->endpoint($organization, $agent), $this->validConfiguration())
            ->assertOk()
            ->assertJsonMissingPath('data')
            ->assertJsonPath('id', $agent->id)
            ->assertJsonPath('organization_id', $organization->id)
            ->assertJsonPath('created_by', $organization->owner_id)
            ->assertJsonPath('name', 'Support Agent')
            ->assertJsonPath('description', 'First-level support.')
            ->assertJsonPath('status', AgentStatus::Inactive->value)
            ->assertJsonPath('instructions', 'You are a customer support assistant.')
            ->assertJsonPath('language', 'fr')
            ->assertJsonPath('tone', 'professional')
            ->assertJsonStructure(['created_at', 'updated_at']);
    }

    public function test_unknown_agent_returns_not_found(): void
    {
        $organization = Organization::factory()->create();

        $this->actingAs($organization->owner)
            ->putJson(
                "/api/organizations/{$organization->id}/agents/999999/configuration",
                $this->validConfiguration(),
            )
            ->assertNotFound();
    }

    public function test_existing_configuration_can_be_replaced(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);
        $endpoint = $this->endpoint($organization, $agent);

        $this->actingAs($organization->owner)
            ->putJson($endpoint, $this->validConfiguration())
            ->assertOk();

        $replacement = [
            'instructions' => 'Reply only with the shortest useful answer.',
            'language' => 'ar',
            'tone' => 'concise',
        ];

        $this->actingAs($organization->owner)
            ->putJson($endpoint, $replacement)
            ->assertOk()
            ->assertJsonPath('instructions', $replacement['instructions'])
            ->assertJsonPath('language', $replacement['language'])
            ->assertJsonPath('tone', $replacement['tone']);

        $this->assertDatabaseHas('agents', array_merge(['id' => $agent->id], $replacement));
    }

    public function test_configuration_permission_is_exposed_for_each_role(): void
    {
        foreach (OrganizationRole::cases() as $role) {
            $organization = Organization::factory()->create();
            $actor = $this->actorWithRole($organization, $role);

            $permissions = $this->actingAs($actor)
                ->getJson("/api/organizations/{$organization->id}")
                ->assertOk()
                ->json('permissions');

            $this->assertSame(
                $role !== OrganizationRole::Employee,
                in_array('agents.configure', $permissions, true),
            );
        }
    }

    #[DataProvider('unsupportedDatabaseConfigurationValues')]
    public function test_database_rejects_unsupported_configuration_values(string $column, string $value): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->expectException(QueryException::class);

        DB::table('agents')
            ->where('id', $agent->id)
            ->update([$column => $value]);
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
    public static function supportedLanguages(): array
    {
        return [
            'English' => ['en'],
            'French' => ['fr'],
            'Arabic' => ['ar'],
        ];
    }

    /** @return array<string, array{string}> */
    public static function supportedTones(): array
    {
        return [
            'professional' => ['professional'],
            'friendly' => ['friendly'],
            'concise' => ['concise'],
        ];
    }

    /** @return array<string, array{mixed}> */
    public static function invalidLanguages(): array
    {
        return [
            'unsupported language' => ['de'],
            'uppercase variant' => ['EN'],
            'non-string value' => [['fr']],
        ];
    }

    /** @return array<string, array{mixed}> */
    public static function invalidTones(): array
    {
        return [
            'unsupported tone' => ['casual'],
            'uppercase variant' => ['FRIENDLY'],
            'non-string value' => [['professional']],
        ];
    }

    /** @return array<string, array{string}> */
    public static function otherRequiredConfigurationFields(): array
    {
        return [
            'language' => ['language'],
            'tone' => ['tone'],
        ];
    }

    /** @return array<string, array{string, string}> */
    public static function unsupportedDatabaseConfigurationValues(): array
    {
        return [
            'language constraint' => ['language', 'de'],
            'tone constraint' => ['tone', 'casual'],
        ];
    }

    /** @param array<string, mixed> $overrides
     * @return array<string, mixed>
     */
    private function validConfiguration(array $overrides = []): array
    {
        return array_merge([
            'instructions' => 'You are a customer support assistant.',
            'language' => 'fr',
            'tone' => 'professional',
        ], $overrides);
    }

    private function endpoint(Organization $organization, Agent $agent): string
    {
        return "/api/organizations/{$organization->id}/agents/{$agent->id}/configuration";
    }

    private function agentFor(
        Organization $organization,
        string $name = 'Customer Support Agent',
        ?string $description = 'Handles first-level customer support.',
    ): Agent {
        $agent = new Agent([
            'name' => $name,
            'description' => $description,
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
