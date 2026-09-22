<?php

namespace Tests\Feature;

use App\Enums\OrganizationInvitationStatus;
use App\Enums\OrganizationPermission;
use App\Enums\OrganizationRole;
use App\Models\Organization;
use App\Models\User;
use App\Tenancy\CurrentOrganization;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class OrganizationTenancyTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Route::middleware(['api', 'auth:sanctum', 'organization.context'])
            ->get('/api/_tenancy-test/organizations/{organization}', function (
                Organization $organization,
                CurrentOrganization $currentOrganization,
            ) {
                $role = $organization->roleFor(request()->user());

                return response()->json([
                    'id' => $currentOrganization->id(),
                    'same_route_model' => $currentOrganization->organization()->is($organization),
                    'role' => $role?->value,
                    'permissions' => $role === null ? [] : OrganizationPermission::valuesFor($role),
                ]);
            });
    }

    public function test_authenticated_member_receives_the_server_resolved_tenant_context(): void
    {
        $organization = Organization::factory()->create();

        $this->actingAs($organization->owner)
            ->getJson("/api/_tenancy-test/organizations/{$organization->id}")
            ->assertOk()
            ->assertExactJson([
                'id' => $organization->id,
                'same_route_model' => true,
                'role' => OrganizationRole::Owner->value,
                'permissions' => OrganizationPermission::valuesFor(OrganizationRole::Owner),
            ]);
    }

    public function test_non_member_and_stale_membership_are_hidden_as_not_found(): void
    {
        $organization = Organization::factory()->create();
        $member = $this->member($organization, OrganizationRole::Employee);
        $organization->members()->detach($member->id);

        $this->actingAs($member)
            ->getJson("/api/_tenancy-test/organizations/{$organization->id}")
            ->assertNotFound();

        $this->actingAs(User::factory()->create())
            ->getJson("/api/organizations/{$organization->id}")
            ->assertNotFound();
    }

    public function test_guest_and_unknown_organization_are_rejected_before_context_use(): void
    {
        $organization = Organization::factory()->create();

        $this->getJson("/api/_tenancy-test/organizations/{$organization->id}")
            ->assertUnauthorized();

        $this->actingAs($organization->owner)
            ->getJson('/api/_tenancy-test/organizations/999999')
            ->assertNotFound();
    }

    public function test_request_scoped_context_switches_between_accessible_organizations(): void
    {
        $first = Organization::factory()->create();
        $second = Organization::factory()->create();
        $user = $this->member($first, OrganizationRole::Admin);
        $second->members()->attach($user->id, ['role' => OrganizationRole::Employee->value]);

        $this->actingAs($user)
            ->getJson("/api/_tenancy-test/organizations/{$first->id}")
            ->assertOk()
            ->assertJsonPath('id', $first->id)
            ->assertJsonPath('role', OrganizationRole::Admin->value)
            ->assertJsonPath('permissions', OrganizationPermission::valuesFor(OrganizationRole::Admin));

        $this->actingAs($user)
            ->getJson("/api/_tenancy-test/organizations/{$second->id}")
            ->assertOk()
            ->assertJsonPath('id', $second->id)
            ->assertJsonPath('role', OrganizationRole::Employee->value)
            ->assertJsonPath('permissions', OrganizationPermission::valuesFor(OrganizationRole::Employee));
    }

    public function test_admin_permission_in_one_tenant_is_not_reused_in_another(): void
    {
        $first = Organization::factory()->create(['name' => 'First']);
        $second = Organization::factory()->create(['name' => 'Second']);
        $user = $this->member($first, OrganizationRole::Admin);
        $second->members()->attach($user->id, ['role' => OrganizationRole::Employee->value]);

        $this->actingAs($user)
            ->patchJson("/api/organizations/{$first->id}", ['name' => 'Allowed'])
            ->assertOk();

        $this->actingAs($user)
            ->patchJson("/api/organizations/{$second->id}", ['name' => 'Forbidden'])
            ->assertForbidden();

        $this->assertDatabaseHas('organizations', ['id' => $second->id, 'name' => 'Second']);
    }

    public function test_route_tenant_cannot_be_used_to_access_another_tenants_nested_resources(): void
    {
        $first = Organization::factory()->create();
        $second = Organization::factory()->create();
        $foreignMember = $this->member($second, OrganizationRole::Employee);
        $invitation = $second->invitations()->create([
            'email' => 'foreign@example.com',
            'role' => OrganizationRole::Employee,
            'token_hash' => hash('sha256', 'foreign-token'),
            'status' => OrganizationInvitationStatus::Pending,
            'invited_by' => $second->owner_id,
            'expires_at' => now()->addDay(),
        ]);

        $this->actingAs($first->owner)
            ->patchJson("/api/organizations/{$first->id}/members/{$foreignMember->id}/role", [
                'role' => OrganizationRole::Manager->value,
            ])
            ->assertNotFound();

        $this->actingAs($first->owner)
            ->deleteJson("/api/organizations/{$first->id}/invitations/{$invitation->id}")
            ->assertNotFound();

        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $second->id,
            'user_id' => $foreignMember->id,
            'role' => OrganizationRole::Employee->value,
        ]);
        $this->assertDatabaseHas('organization_invitations', [
            'id' => $invitation->id,
            'organization_id' => $second->id,
            'status' => OrganizationInvitationStatus::Pending->value,
        ]);
    }

    #[DataProvider('organizationRoles')]
    public function test_each_role_is_resolved_only_from_the_current_organization(OrganizationRole $role): void
    {
        $organization = Organization::factory()->create();
        $actor = $role === OrganizationRole::Owner
            ? $organization->owner
            : $this->member($organization, $role);

        $this->actingAs($actor)
            ->getJson("/api/_tenancy-test/organizations/{$organization->id}")
            ->assertOk()
            ->assertJsonPath('role', $role->value)
            ->assertJsonPath('permissions', OrganizationPermission::valuesFor($role));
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

    private function member(Organization $organization, OrganizationRole $role): User
    {
        $user = User::factory()->create();
        $organization->members()->attach($user->id, ['role' => $role->value]);

        return $user;
    }
}
