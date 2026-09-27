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

class AgentReadTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_list_agents(): void
    {
        $organization = Organization::factory()->create();

        $this->getJson($this->indexEndpoint($organization))->assertUnauthorized();
    }

    #[DataProvider('organizationRoles')]
    public function test_each_organization_role_can_list_agents(OrganizationRole $role): void
    {
        $organization = Organization::factory()->create();
        $actor = $this->actorWithRole($organization, $role);
        $agent = $this->agentFor($organization);

        $this->actingAs($actor)
            ->getJson($this->indexEndpoint($organization))
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.id', $agent->id);
    }

    public function test_non_member_cannot_list_agents_and_receives_not_found(): void
    {
        $organization = Organization::factory()->create();

        $this->actingAs(User::factory()->create())
            ->getJson($this->indexEndpoint($organization))
            ->assertNotFound();
    }

    public function test_index_returns_only_current_organization_agents_in_stable_order(): void
    {
        $organization = Organization::factory()->create();
        $otherOrganization = Organization::factory()->create();
        $second = $this->agentFor($organization, 'Beta Agent');
        $first = $this->agentFor($organization, 'Alpha Agent');
        $foreign = $this->agentFor($otherOrganization, 'Foreign Agent');

        $response = $this->actingAs($organization->owner)
            ->getJson($this->indexEndpoint($organization))
            ->assertOk()
            ->assertJsonCount(2)
            ->assertJsonPath('0.id', $first->id)
            ->assertJsonPath('1.id', $second->id)
            ->assertJsonMissing(['id' => $foreign->id])
            ->assertJsonMissingPath('data');

        $this->assertSame([$first->id, $second->id], array_column($response->json(), 'id'));
    }

    public function test_organization_without_agents_returns_an_empty_collection(): void
    {
        $organization = Organization::factory()->create();

        $this->actingAs($organization->owner)
            ->getJson($this->indexEndpoint($organization))
            ->assertOk()
            ->assertExactJson([]);
    }

    public function test_guest_cannot_view_an_agent(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->getJson($this->showEndpoint($organization, $agent))->assertUnauthorized();
    }

    #[DataProvider('organizationRoles')]
    public function test_each_organization_role_can_view_an_agent(OrganizationRole $role): void
    {
        $organization = Organization::factory()->create();
        $actor = $this->actorWithRole($organization, $role);
        $agent = $this->agentFor($organization);

        $this->actingAs($actor)
            ->getJson($this->showEndpoint($organization, $agent))
            ->assertOk()
            ->assertJsonPath('id', $agent->id)
            ->assertJsonPath('organization_id', $organization->id)
            ->assertJsonPath('created_by', $organization->owner_id)
            ->assertJsonPath('name', 'Support Agent')
            ->assertJsonPath('description', 'Handles customer questions.')
            ->assertJsonPath('instructions', 'Answer accurately.')
            ->assertJsonPath('language', 'fr')
            ->assertJsonPath('tone', 'professional')
            ->assertJsonPath('status', AgentStatus::Inactive->value)
            ->assertJsonStructure(['created_at', 'updated_at'])
            ->assertJsonMissingPath('data');
    }

    public function test_non_member_cannot_view_an_agent_and_receives_not_found(): void
    {
        $organization = Organization::factory()->create();
        $agent = $this->agentFor($organization);

        $this->actingAs(User::factory()->create())
            ->getJson($this->showEndpoint($organization, $agent))
            ->assertNotFound();
    }

    public function test_unknown_agent_returns_not_found(): void
    {
        $organization = Organization::factory()->create();

        $this->actingAs($organization->owner)
            ->getJson('/api/organizations/'.$organization->id.'/agents/999999')
            ->assertNotFound();
    }

    public function test_mismatched_organization_and_agent_returns_not_found_for_multi_tenant_user(): void
    {
        $first = Organization::factory()->create();
        $second = Organization::factory()->create();
        $actor = $first->owner;
        $second->members()->attach($actor->id, ['role' => OrganizationRole::Admin->value]);
        $foreignAgent = $this->agentFor($second);

        $this->actingAs($actor)
            ->getJson($this->showEndpoint($first, $foreignAgent))
            ->assertNotFound();
    }

    public function test_agent_view_permission_is_exposed_for_each_role(): void
    {
        foreach (OrganizationRole::cases() as $role) {
            $organization = Organization::factory()->create();
            $actor = $this->actorWithRole($organization, $role);

            $permissions = $this->actingAs($actor)
                ->getJson('/api/organizations/'.$organization->id)
                ->assertOk()
                ->json('permissions');

            $this->assertContains(OrganizationPermission::ViewAgents->value, $permissions);
        }
    }

    /** @return array<string, array{OrganizationRole}> */
    public static function organizationRoles(): array
    {
        return [
            'owner' => [OrganizationRole::Owner],
            'admin' => [OrganizationRole::Admin],
            'manager' => [OrganizationRole::Manager],
            'employee' => [OrganizationRole::Employee],
        ];
    }

    private function indexEndpoint(Organization $organization): string
    {
        return '/api/organizations/'.$organization->id.'/agents';
    }

    private function showEndpoint(Organization $organization, Agent $agent): string
    {
        return '/api/organizations/'.$organization->id.'/agents/'.$agent->id;
    }

    private function agentFor(Organization $organization, string $name = 'Support Agent'): Agent
    {
        $agent = new Agent([
            'name' => $name,
            'description' => 'Handles customer questions.',
            'instructions' => 'Answer accurately.',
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
