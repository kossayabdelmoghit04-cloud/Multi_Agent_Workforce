<?php

namespace Tests\Feature;

use App\Models\Organization;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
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
                'is_owner' => true,
            ]]);

        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $organization->owner_id,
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
            ->assertJsonPath('is_owner', false)
            ->assertJsonMissingPath('password')
            ->assertJsonMissingPath('remember_token');

        $this->actingAs($member)
            ->getJson("/api/organizations/{$organization->id}/members")
            ->assertOk()
            ->assertJsonCount(2)
            ->assertJsonFragment(['id' => $member->id, 'is_owner' => false]);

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
    }
}
