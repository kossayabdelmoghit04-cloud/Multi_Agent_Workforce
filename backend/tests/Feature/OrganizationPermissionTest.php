<?php

namespace Tests\Feature;

use App\Enums\OrganizationPermission;
use App\Enums\OrganizationRole;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrganizationPermissionTest extends TestCase
{
    use RefreshDatabase;

    public function test_permission_matrix_is_enforced_for_every_organization_role(): void
    {
        foreach (OrganizationRole::cases() as $role) {
            $organization = Organization::factory()->create();
            $actor = $this->actorWithRole($organization, $role);
            $canMutate = in_array($role, [OrganizationRole::Owner, OrganizationRole::Admin], true);

            $this->actingAs($actor)
                ->getJson("/api/organizations/{$organization->id}")
                ->assertOk()
                ->assertJsonPath('current_user_role', $role->value)
                ->assertJsonPath('permissions', OrganizationPermission::valuesFor($role));

            $this->actingAs($actor)
                ->getJson("/api/organizations/{$organization->id}/members")
                ->assertOk();

            $rename = $this->actingAs($actor)
                ->patchJson("/api/organizations/{$organization->id}", ['name' => "Renamed by {$role->value}"]);
            $canMutate ? $rename->assertOk() : $rename->assertForbidden();

            $newMember = User::factory()->create();
            $add = $this->actingAs($actor)
                ->postJson("/api/organizations/{$organization->id}/members", ['user_id' => $newMember->id]);
            $canMutate ? $add->assertCreated() : $add->assertForbidden();

            $roleTarget = $this->addMember($organization, OrganizationRole::Employee);
            $updateRole = $this->actingAs($actor)
                ->patchJson("/api/organizations/{$organization->id}/members/{$roleTarget->id}/role", [
                    'role' => OrganizationRole::Manager->value,
                ]);
            $canMutate ? $updateRole->assertOk() : $updateRole->assertForbidden();

            $removeTarget = $this->addMember($organization, OrganizationRole::Employee);
            $remove = $this->actingAs($actor)
                ->deleteJson("/api/organizations/{$organization->id}/members/{$removeTarget->id}");
            $canMutate ? $remove->assertNoContent() : $remove->assertForbidden();
        }
    }

    public function test_admin_can_manage_managers_and_employees(): void
    {
        $organization = Organization::factory()->create();
        $admin = $this->addMember($organization, OrganizationRole::Admin);
        $manager = $this->addMember($organization, OrganizationRole::Manager);
        $employee = $this->addMember($organization, OrganizationRole::Employee);

        $this->actingAs($admin)
            ->patchJson("/api/organizations/{$organization->id}/members/{$manager->id}/role", [
                'role' => OrganizationRole::Employee->value,
            ])
            ->assertOk()
            ->assertJsonPath('role', OrganizationRole::Employee->value);

        $this->actingAs($admin)
            ->patchJson("/api/organizations/{$organization->id}/members/{$employee->id}/role", [
                'role' => OrganizationRole::Manager->value,
            ])
            ->assertOk()
            ->assertJsonPath('role', OrganizationRole::Manager->value);

        $this->actingAs($admin)
            ->deleteJson("/api/organizations/{$organization->id}/members/{$employee->id}")
            ->assertNoContent();
    }

    public function test_admin_cannot_manage_owner_self_or_another_admin(): void
    {
        $organization = Organization::factory()->create();
        $admin = $this->addMember($organization, OrganizationRole::Admin);
        $otherAdmin = $this->addMember($organization, OrganizationRole::Admin);

        foreach ([$organization->owner, $admin, $otherAdmin] as $protectedMember) {
            $this->actingAs($admin)
                ->patchJson("/api/organizations/{$organization->id}/members/{$protectedMember->id}/role", [
                    'role' => OrganizationRole::Employee->value,
                ])
                ->assertForbidden();

            $this->actingAs($admin)
                ->deleteJson("/api/organizations/{$organization->id}/members/{$protectedMember->id}")
                ->assertForbidden();
        }
    }

    public function test_admin_can_only_assign_manager_and_employee_roles(): void
    {
        $organization = Organization::factory()->create();
        $admin = $this->addMember($organization, OrganizationRole::Admin);
        $employee = $this->addMember($organization, OrganizationRole::Employee);
        $endpoint = "/api/organizations/{$organization->id}/members/{$employee->id}/role";

        $this->actingAs($admin)
            ->patchJson($endpoint, ['role' => OrganizationRole::Admin->value])
            ->assertForbidden();

        $this->actingAs($admin)
            ->patchJson($endpoint, ['role' => OrganizationRole::Owner->value])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('role');

        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $employee->id,
            'role' => OrganizationRole::Employee->value,
        ]);
    }

    public function test_owner_can_assign_and_remove_the_admin_role(): void
    {
        $organization = Organization::factory()->create();
        $member = $this->addMember($organization, OrganizationRole::Employee);
        $endpoint = "/api/organizations/{$organization->id}/members/{$member->id}/role";

        $this->actingAs($organization->owner)
            ->patchJson($endpoint, ['role' => OrganizationRole::Admin->value])
            ->assertOk()
            ->assertJsonPath('role', OrganizationRole::Admin->value);

        $this->actingAs($organization->owner)
            ->patchJson($endpoint, ['role' => OrganizationRole::Employee->value])
            ->assertOk()
            ->assertJsonPath('role', OrganizationRole::Employee->value);

        $this->actingAs($organization->owner)
            ->patchJson($endpoint, ['role' => OrganizationRole::Admin->value])
            ->assertOk();

        $this->actingAs($organization->owner)
            ->deleteJson("/api/organizations/{$organization->id}/members/{$member->id}")
            ->assertNoContent();
    }

    public function test_permissions_are_isolated_between_organizations(): void
    {
        $first = Organization::factory()->create();
        $second = Organization::factory()->create();
        $user = $this->addMember($first, OrganizationRole::Admin);
        $second->members()->attach($user->id, ['role' => OrganizationRole::Employee->value]);
        $target = $this->addMember($second, OrganizationRole::Employee);

        $this->actingAs($user)
            ->patchJson("/api/organizations/{$first->id}", ['name' => 'Allowed'])
            ->assertOk();

        $this->actingAs($user)
            ->patchJson("/api/organizations/{$second->id}", ['name' => 'Denied'])
            ->assertForbidden();

        $this->actingAs($user)
            ->deleteJson("/api/organizations/{$second->id}/members/{$target->id}")
            ->assertForbidden();
    }

    public function test_outsider_cannot_discover_or_mutate_organization_resources(): void
    {
        $organization = Organization::factory()->create();
        $target = $this->addMember($organization, OrganizationRole::Employee);
        $outsider = User::factory()->create();

        $this->actingAs($outsider)->getJson("/api/organizations/{$organization->id}")->assertNotFound();
        $this->actingAs($outsider)->getJson("/api/organizations/{$organization->id}/members")->assertNotFound();
        $this->actingAs($outsider)
            ->patchJson("/api/organizations/{$organization->id}", ['name' => 'Denied'])
            ->assertNotFound();
        $this->actingAs($outsider)
            ->postJson("/api/organizations/{$organization->id}/members", ['user_id' => $outsider->id])
            ->assertNotFound();
        $this->actingAs($outsider)
            ->patchJson("/api/organizations/{$organization->id}/members/{$target->id}/role", [
                'role' => OrganizationRole::Manager->value,
            ])
            ->assertNotFound();
        $this->actingAs($outsider)
            ->deleteJson("/api/organizations/{$organization->id}/members/{$target->id}")
            ->assertNotFound();
    }

    private function actorWithRole(Organization $organization, OrganizationRole $role): User
    {
        return $role === OrganizationRole::Owner
            ? $organization->owner
            : $this->addMember($organization, $role);
    }

    private function addMember(Organization $organization, OrganizationRole $role): User
    {
        $member = User::factory()->create();
        $organization->members()->attach($member->id, ['role' => $role->value]);

        return $member;
    }
}
