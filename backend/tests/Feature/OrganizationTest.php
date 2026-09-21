<?php

namespace Tests\Feature;

use App\Models\Organization;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OrganizationTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_user_can_create_an_organization(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->postJson('/api/organizations', ['name' => 'Atlas Digital'])
            ->assertCreated()
            ->assertJson([
                'name' => 'Atlas Digital',
                'slug' => 'atlas-digital',
                'owner_id' => $user->id,
            ]);
        $organizationId = $response->json('id');

        $this->assertDatabaseHas('organizations', [
            'name' => 'Atlas Digital',
            'slug' => 'atlas-digital',
            'owner_id' => $user->id,
        ]);
        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organizationId,
            'user_id' => $user->id,
            'role' => 'owner',
        ]);
    }

    public function test_guest_cannot_create_an_organization(): void
    {
        $this->postJson('/api/organizations', ['name' => 'Atlas Digital'])
            ->assertUnauthorized();
    }

    public function test_name_is_required_and_limited_to_150_characters(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->postJson('/api/organizations', ['name' => ''])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');

        $this->actingAs($user)->postJson('/api/organizations', ['name' => str_repeat('a', 151)])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');
    }

    public function test_duplicate_names_receive_unique_slugs(): void
    {
        $user = User::factory()->create();

        $first = $this->actingAs($user)->postJson('/api/organizations', ['name' => 'Atlas Digital'])
            ->assertCreated()
            ->json('slug');
        $second = $this->actingAs($user)->postJson('/api/organizations', ['name' => 'Atlas Digital'])
            ->assertCreated()
            ->json('slug');

        $this->assertSame('atlas-digital', $first);
        $this->assertMatchesRegularExpression('/^atlas-digital-[a-z0-9]{8}$/', $second);
        $this->assertNotSame($first, $second);
    }

    public function test_owner_is_authenticated_user_and_submitted_owner_id_is_ignored(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();

        $this->actingAs($owner)->postJson('/api/organizations', [
            'name' => 'Atlas Digital',
            'owner_id' => $other->id,
        ])->assertCreated()->assertJsonPath('owner_id', $owner->id);

        $this->assertDatabaseHas('organizations', ['owner_id' => $owner->id]);
        $this->assertDatabaseMissing('organizations', ['owner_id' => $other->id]);
    }

    public function test_user_lists_only_organizations_they_belong_to(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $owned = Organization::factory()->for($user, 'owner')->create();
        $joined = Organization::factory()->for($other, 'owner')->create();
        $unrelated = Organization::factory()->create();
        $joined->members()->attach($user);

        $this->actingAs($user)->getJson('/api/organizations')
            ->assertOk()
            ->assertJsonCount(2)
            ->assertJsonPath('0.id', $joined->id)
            ->assertJsonPath('0.current_user_role', 'employee')
            ->assertJsonPath('1.id', $owned->id)
            ->assertJsonPath('1.current_user_role', 'owner')
            ->assertJsonMissing(['id' => $unrelated->id]);
    }

    public function test_owner_can_view_an_organization(): void
    {
        $organization = Organization::factory()->create();

        $this->actingAs($organization->owner)->getJson("/api/organizations/{$organization->id}")
            ->assertOk()
            ->assertJsonPath('id', $organization->id);
    }

    public function test_other_user_cannot_view_an_organization_and_receives_not_found(): void
    {
        $organization = Organization::factory()->create();

        $this->actingAs(User::factory()->create())
            ->getJson("/api/organizations/{$organization->id}")
            ->assertNotFound();
    }

    public function test_owner_can_rename_organization_without_changing_slug(): void
    {
        $organization = Organization::factory()->create([
            'name' => 'Old Name',
            'slug' => 'old-name',
        ]);

        $this->actingAs($organization->owner)
            ->patchJson("/api/organizations/{$organization->id}", ['name' => 'New Name'])
            ->assertOk()
            ->assertJsonPath('name', 'New Name')
            ->assertJsonPath('slug', 'old-name');

        $this->assertDatabaseHas('organizations', [
            'id' => $organization->id,
            'name' => 'New Name',
            'slug' => 'old-name',
        ]);
    }

    public function test_other_user_cannot_update_an_organization(): void
    {
        $organization = Organization::factory()->create(['name' => 'Original']);

        $this->actingAs(User::factory()->create())
            ->patchJson("/api/organizations/{$organization->id}", ['name' => 'Hijacked'])
            ->assertNotFound();

        $this->assertDatabaseHas('organizations', [
            'id' => $organization->id,
            'name' => 'Original',
        ]);
    }

    public function test_disallowed_fields_cannot_be_updated(): void
    {
        $organization = Organization::factory()->create([
            'slug' => 'stable-slug',
        ]);
        $other = User::factory()->create();

        $this->actingAs($organization->owner)->patchJson("/api/organizations/{$organization->id}", [
            'name' => 'Allowed Name',
            'slug' => 'forged-slug',
            'owner_id' => $other->id,
        ])->assertOk();

        $organization->refresh();
        $this->assertSame('Allowed Name', $organization->name);
        $this->assertSame('stable-slug', $organization->slug);
        $this->assertNotSame($other->id, $organization->owner_id);
    }

    public function test_all_organization_routes_require_authentication(): void
    {
        $organization = Organization::factory()->create();

        $this->getJson('/api/organizations')->assertUnauthorized();
        $this->getJson("/api/organizations/{$organization->id}")->assertUnauthorized();
        $this->patchJson("/api/organizations/{$organization->id}", ['name' => 'New'])
            ->assertUnauthorized();
    }
}
