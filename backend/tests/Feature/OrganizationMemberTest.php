<?php

namespace Tests\Feature;

use App\Models\Organization;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class OrganizationMemberTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_is_automatically_a_member_and_can_list_members(): void
    {
        $organization = Organization::factory()->create();

        $this->actingAs($organization->owner)
            ->getJson("/api/organizations/{$organization->id}/members")
            ->assertOk()
            ->assertExactJson([[
                'id' => $organization->owner->id,
                'name' => $organization->owner->name,
                'email' => $organization->owner->email,
                'role' => 'owner',
                'is_owner' => true,
            ]]);

        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $organization->owner_id,
            'role' => 'owner',
        ]);
    }

    public function test_owner_can_add_an_existing_user_and_member_can_view_the_list(): void
    {
        $organization = Organization::factory()->create();
        $member = User::factory()->create();

        $this->actingAs($organization->owner)
            ->postJson("/api/organizations/{$organization->id}/members", ['user_id' => $member->id])
            ->assertCreated()
            ->assertJsonPath('id', $member->id)
            ->assertJsonPath('email', $member->email)
            ->assertJsonPath('role', 'employee')
            ->assertJsonPath('is_owner', false)
            ->assertJsonMissingPath('password')
            ->assertJsonMissingPath('remember_token');

        $this->actingAs($member)
            ->getJson("/api/organizations/{$organization->id}/members")
            ->assertOk()
            ->assertJsonCount(2)
            ->assertJsonFragment(['id' => $member->id, 'role' => 'employee', 'is_owner' => false]);

        $this->actingAs($member)
            ->getJson("/api/organizations/{$organization->id}")
            ->assertOk();
    }

    public function test_outsider_cannot_access_another_organizations_members(): void
    {
        $organization = Organization::factory()->create();
        $outsider = User::factory()->create();

        $this->actingAs($outsider)
            ->getJson("/api/organizations/{$organization->id}/members")
            ->assertNotFound();

        $this->actingAs($outsider)
            ->postJson("/api/organizations/{$organization->id}/members", ['user_id' => $outsider->id])
            ->assertNotFound();
    }

    public function test_non_owner_member_cannot_add_or_remove_members(): void
    {
        $organization = Organization::factory()->create();
        $member = User::factory()->create();
        $target = User::factory()->create();
        $organization->members()->attach([$member->id, $target->id]);

        $this->actingAs($member)
            ->postJson("/api/organizations/{$organization->id}/members", ['user_id' => User::factory()->create()->id])
            ->assertForbidden();

        $this->actingAs($member)
            ->deleteJson("/api/organizations/{$organization->id}/members/{$target->id}")
            ->assertForbidden();

        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $target->id,
            'role' => 'employee',
        ]);
    }

    public function test_duplicate_membership_returns_conflict_without_creating_a_duplicate(): void
    {
        $organization = Organization::factory()->create();
        $member = User::factory()->create();
        $organization->members()->attach($member);

        $this->actingAs($organization->owner)
            ->postJson("/api/organizations/{$organization->id}/members", ['user_id' => $member->id])
            ->assertConflict()
            ->assertJsonPath('message', 'This user is already a member of the organization.');

        $this->assertDatabaseCount('organization_user', 2);
    }

    public function test_owner_cannot_be_removed(): void
    {
        $organization = Organization::factory()->create();

        $this->actingAs($organization->owner)
            ->deleteJson("/api/organizations/{$organization->id}/members/{$organization->owner_id}")
            ->assertConflict()
            ->assertJsonPath('message', 'The organization owner cannot be removed.');

        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $organization->owner_id,
            'role' => 'owner',
        ]);
    }

    public function test_owner_can_remove_a_member(): void
    {
        $organization = Organization::factory()->create();
        $member = User::factory()->create();
        $organization->members()->attach($member);

        $this->actingAs($organization->owner)
            ->deleteJson("/api/organizations/{$organization->id}/members/{$member->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $member->id,
        ]);
    }

    public function test_memberships_are_isolated_between_organizations(): void
    {
        $first = Organization::factory()->create();
        $second = Organization::factory()->create();
        $member = User::factory()->create();
        $first->members()->attach($member);

        $this->actingAs($member)
            ->getJson("/api/organizations/{$first->id}/members")
            ->assertOk()
            ->assertJsonFragment(['id' => $member->id]);

        $this->actingAs($member)
            ->getJson("/api/organizations/{$second->id}/members")
            ->assertNotFound();
    }

    public function test_owner_can_update_a_members_role_and_repeat_the_same_request(): void
    {
        $organization = Organization::factory()->create();
        $member = User::factory()->create();
        $organization->members()->attach($member);

        $endpoint = "/api/organizations/{$organization->id}/members/{$member->id}/role";

        $this->actingAs($organization->owner)
            ->patchJson($endpoint, ['role' => 'manager'])
            ->assertOk()
            ->assertExactJson([
                'id' => $member->id,
                'name' => $member->name,
                'email' => $member->email,
                'role' => 'manager',
                'is_owner' => false,
            ]);

        $this->actingAs($organization->owner)
            ->patchJson($endpoint, ['role' => 'manager'])
            ->assertOk()
            ->assertJsonPath('role', 'manager');

        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $member->id,
            'role' => 'manager',
        ]);
    }

    public function test_non_owner_member_cannot_update_roles(): void
    {
        $organization = Organization::factory()->create();
        $member = User::factory()->create();
        $target = User::factory()->create();
        $organization->members()->attach([$member->id, $target->id]);

        $this->actingAs($member)
            ->patchJson("/api/organizations/{$organization->id}/members/{$target->id}/role", [
                'role' => 'admin',
            ])
            ->assertForbidden();

        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $target->id,
            'role' => 'employee',
        ]);
    }

    public function test_outsider_cannot_update_roles_and_receives_not_found(): void
    {
        $organization = Organization::factory()->create();
        $target = User::factory()->create();
        $organization->members()->attach($target);

        $this->actingAs(User::factory()->create())
            ->patchJson("/api/organizations/{$organization->id}/members/{$target->id}/role", [
                'role' => 'admin',
            ])
            ->assertNotFound();
    }

    public function test_owner_role_cannot_be_assigned_through_the_endpoint(): void
    {
        $organization = Organization::factory()->create();
        $member = User::factory()->create();
        $organization->members()->attach($member);

        $this->actingAs($organization->owner)
            ->patchJson("/api/organizations/{$organization->id}/members/{$member->id}/role", [
                'role' => 'owner',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('role');
    }

    public function test_organization_owner_role_cannot_be_changed(): void
    {
        $organization = Organization::factory()->create();

        $this->actingAs($organization->owner)
            ->patchJson("/api/organizations/{$organization->id}/members/{$organization->owner_id}/role", [
                'role' => 'admin',
            ])
            ->assertConflict()
            ->assertJsonPath('message', 'The organization owner role cannot be changed.');

        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $organization->owner_id,
            'role' => 'owner',
        ]);
    }

    public function test_role_update_requires_an_allowed_role(): void
    {
        $organization = Organization::factory()->create();
        $member = User::factory()->create();
        $organization->members()->attach($member);
        $endpoint = "/api/organizations/{$organization->id}/members/{$member->id}/role";

        $this->actingAs($organization->owner)
            ->patchJson($endpoint, ['role' => 'super-admin'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('role');

        $this->actingAs($organization->owner)
            ->patchJson($endpoint, [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('role');
    }

    public function test_role_of_a_user_absent_from_the_organization_cannot_be_updated(): void
    {
        $organization = Organization::factory()->create();
        $absentUser = User::factory()->create();

        $this->actingAs($organization->owner)
            ->patchJson("/api/organizations/{$organization->id}/members/{$absentUser->id}/role", [
                'role' => 'manager',
            ])
            ->assertNotFound();
    }

    public function test_roles_are_isolated_between_organizations(): void
    {
        $first = Organization::factory()->create();
        $second = Organization::factory()->create();
        $member = User::factory()->create();
        $first->members()->attach($member);
        $second->members()->attach($member);

        $this->actingAs($first->owner)
            ->patchJson("/api/organizations/{$first->id}/members/{$member->id}/role", [
                'role' => 'admin',
            ])
            ->assertOk();

        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $first->id,
            'user_id' => $member->id,
            'role' => 'admin',
        ]);
        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $second->id,
            'user_id' => $member->id,
            'role' => 'employee',
        ]);
    }

    public function test_role_migration_backfills_existing_members_and_restores_a_missing_owner_membership(): void
    {
        $organization = Organization::factory()->create();
        $member = User::factory()->create();
        $organization->members()->attach($member);
        $migration = require database_path('migrations/2026_09_21_000001_add_role_to_organization_user_table.php');

        $migration->down();
        DB::table('organization_user')
            ->where('organization_id', $organization->id)
            ->where('user_id', $organization->owner_id)
            ->delete();
        $migration->up();

        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $organization->owner_id,
            'role' => 'owner',
        ]);
        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $member->id,
            'role' => 'employee',
        ]);
    }

    public function test_database_rejects_an_invalid_role(): void
    {
        $organization = Organization::factory()->create();
        $member = User::factory()->create();

        $this->expectException(QueryException::class);

        DB::table('organization_user')->insert([
            'organization_id' => $organization->id,
            'user_id' => $member->id,
            'role' => 'invalid',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function test_database_rejects_owner_role_for_a_non_owner(): void
    {
        $organization = Organization::factory()->create();
        $member = User::factory()->create();

        $this->expectException(QueryException::class);

        DB::table('organization_user')->insert([
            'organization_id' => $organization->id,
            'user_id' => $member->id,
            'role' => 'owner',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function test_add_member_validates_the_user_identifier(): void
    {
        $organization = Organization::factory()->create();

        $this->actingAs($organization->owner)
            ->postJson("/api/organizations/{$organization->id}/members", ['user_id' => 'invalid'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('user_id');

        $this->actingAs($organization->owner)
            ->postJson("/api/organizations/{$organization->id}/members", ['user_id' => 999999])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('user_id');
    }

    public function test_member_routes_require_authentication(): void
    {
        $organization = Organization::factory()->create();

        $this->getJson("/api/organizations/{$organization->id}/members")->assertUnauthorized();
        $this->postJson("/api/organizations/{$organization->id}/members", ['user_id' => 1])
            ->assertUnauthorized();
        $this->deleteJson("/api/organizations/{$organization->id}/members/{$organization->owner_id}")
            ->assertUnauthorized();
        $this->patchJson("/api/organizations/{$organization->id}/members/{$organization->owner_id}/role", [
            'role' => 'admin',
        ])->assertUnauthorized();
    }
}
