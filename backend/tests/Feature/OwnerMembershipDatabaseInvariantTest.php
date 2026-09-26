<?php

namespace Tests\Feature;

use App\Models\Organization;
use App\Models\User;
use Closure;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class OwnerMembershipDatabaseInvariantTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        if (DB::getDriverName() !== 'pgsql') {
            $this->markTestSkipped('PostgreSQL-specific database integrity test.');
        }
    }

    public function test_direct_owner_membership_delete_is_rejected_without_changing_the_organization(): void
    {
        $organization = Organization::factory()->create();

        $this->assertStatementRejected(fn () => DB::delete(
            'DELETE FROM organization_user WHERE organization_id = ? AND user_id = ?',
            [$organization->id, $organization->owner_id],
        ));

        $this->assertDatabaseHas('organizations', [
            'id' => $organization->id,
            'owner_id' => $organization->owner_id,
        ]);
        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $organization->owner_id,
            'role' => 'owner',
        ]);
    }

    public function test_direct_owner_role_downgrade_is_rejected(): void
    {
        $organization = Organization::factory()->create();

        $this->assertStatementRejected(fn () => DB::update(
            "UPDATE organization_user SET role = 'admin' WHERE organization_id = ? AND user_id = ?",
            [$organization->id, $organization->owner_id],
        ));

        $this->assertOwnerMembershipIsUnchanged($organization);
    }

    public function test_direct_owner_user_id_mutation_is_rejected(): void
    {
        $organization = Organization::factory()->create();
        $otherUser = User::factory()->create();

        $this->assertStatementRejected(fn () => DB::update(
            'UPDATE organization_user SET user_id = ? WHERE organization_id = ? AND user_id = ?',
            [$otherUser->id, $organization->id, $organization->owner_id],
        ));

        $this->assertOwnerMembershipIsUnchanged($organization);
    }

    public function test_direct_owner_organization_id_mutation_is_rejected(): void
    {
        $organization = Organization::factory()->create();
        $otherOrganization = Organization::factory()->create();

        $this->assertStatementRejected(fn () => DB::update(
            'UPDATE organization_user SET organization_id = ? WHERE organization_id = ? AND user_id = ?',
            [$otherOrganization->id, $organization->id, $organization->owner_id],
        ));

        $this->assertOwnerMembershipIsUnchanged($organization);
    }

    public function test_combined_owner_identity_and_role_mutation_is_rejected(): void
    {
        $organization = Organization::factory()->create();
        $otherUser = User::factory()->create();

        $this->assertStatementRejected(fn () => DB::update(
            "UPDATE organization_user SET user_id = ?, role = 'employee' WHERE organization_id = ? AND user_id = ?",
            [$otherUser->id, $organization->id, $organization->owner_id],
        ));

        $this->assertOwnerMembershipIsUnchanged($organization);
    }

    public function test_direct_organization_owner_id_mutation_is_rejected(): void
    {
        $organization = Organization::factory()->create();
        $otherUser = User::factory()->create();

        $this->assertStatementRejected(fn () => DB::update(
            'UPDATE organizations SET owner_id = ? WHERE id = ?',
            [$otherUser->id, $organization->id],
        ));

        $this->assertDatabaseHas('organizations', [
            'id' => $organization->id,
            'owner_id' => $organization->owner_id,
        ]);
        $this->assertOwnerMembershipIsUnchanged($organization);
    }

    public function test_extra_owner_membership_is_rejected(): void
    {
        $organization = Organization::factory()->create();
        $otherUser = User::factory()->create();

        $this->assertStatementRejected(fn () => DB::table('organization_user')->insert([
            'organization_id' => $organization->id,
            'user_id' => $otherUser->id,
            'role' => 'owner',
            'created_at' => now(),
            'updated_at' => now(),
        ]));

        $this->assertSame(1, DB::table('organization_user')
            ->where('organization_id', $organization->id)
            ->where('role', 'owner')
            ->count());
    }

    public function test_non_owner_membership_updates_and_deletes_remain_allowed(): void
    {
        $organization = Organization::factory()->create();
        $member = User::factory()->create();
        $organization->members()->attach($member);

        $updated = DB::table('organization_user')
            ->where('organization_id', $organization->id)
            ->where('user_id', $member->id)
            ->update(['role' => 'admin']);

        $this->assertSame(1, $updated);
        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $member->id,
            'role' => 'admin',
        ]);

        $deleted = DB::table('organization_user')
            ->where('organization_id', $organization->id)
            ->where('user_id', $member->id)
            ->delete();

        $this->assertSame(1, $deleted);
        $this->assertDatabaseMissing('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $member->id,
        ]);
        $this->assertOwnerMembershipIsUnchanged($organization);
    }

    public function test_organization_delete_still_cascades_to_owner_membership(): void
    {
        $organization = Organization::factory()->create();

        $deleted = DB::table('organizations')->where('id', $organization->id)->delete();
        DB::statement('SET CONSTRAINTS organizations_owner_membership_presence_trigger IMMEDIATE');

        $this->assertSame(1, $deleted);
        $this->assertDatabaseMissing('organizations', ['id' => $organization->id]);
        $this->assertDatabaseMissing('organization_user', [
            'organization_id' => $organization->id,
        ]);
        $this->assertDatabaseHas('users', ['id' => $organization->owner_id]);
    }

    public function test_owner_user_delete_is_rejected_without_orphaning_the_organization(): void
    {
        $organization = Organization::factory()->create();

        $this->assertStatementRejected(
            fn () => DB::table('users')->where('id', $organization->owner_id)->delete(),
            ['23514', '23503'],
        );

        $this->assertDatabaseHas('users', ['id' => $organization->owner_id]);
        $this->assertDatabaseHas('organizations', [
            'id' => $organization->id,
            'owner_id' => $organization->owner_id,
        ]);
        $this->assertOwnerMembershipIsUnchanged($organization);
    }

    public function test_organization_insert_without_owner_membership_is_rejected_when_constraints_are_checked(): void
    {
        $owner = User::factory()->create();

        $this->assertStatementRejected(function () use ($owner): void {
            DB::table('organizations')->insert([
                'name' => 'Missing owner membership',
                'slug' => 'missing-owner-membership',
                'owner_id' => $owner->id,
            ]);
            DB::statement('SET CONSTRAINTS organizations_owner_membership_presence_trigger IMMEDIATE');
        });

        $this->assertDatabaseMissing('organizations', [
            'slug' => 'missing-owner-membership',
        ]);
    }

    public function test_organization_and_owner_membership_can_be_created_in_one_transaction(): void
    {
        $owner = User::factory()->create();
        $organizationId = null;

        DB::transaction(function () use ($owner, &$organizationId): void {
            $organizationId = DB::table('organizations')->insertGetId([
                'name' => 'Transactional organization',
                'slug' => 'transactional-organization',
                'owner_id' => $owner->id,
            ]);
            DB::table('organization_user')->insert([
                'organization_id' => $organizationId,
                'user_id' => $owner->id,
                'role' => 'owner',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            DB::statement('SET CONSTRAINTS organizations_owner_membership_presence_trigger IMMEDIATE');
        });

        $this->assertDatabaseHas('organizations', [
            'id' => $organizationId,
            'owner_id' => $owner->id,
        ]);
        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organizationId,
            'user_id' => $owner->id,
            'role' => 'owner',
        ]);
    }

    /** @param list<string> $expectedSqlStates */
    private function assertStatementRejected(
        Closure $statement,
        array $expectedSqlStates = ['23514'],
    ): QueryException {
        try {
            DB::transaction($statement);
        } catch (QueryException $exception) {
            $this->assertContains((string) $exception->getCode(), $expectedSqlStates);

            return $exception;
        }

        $this->fail('PostgreSQL accepted an operation that should violate the owner membership invariant.');
    }

    private function assertOwnerMembershipIsUnchanged(Organization $organization): void
    {
        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $organization->owner_id,
            'role' => 'owner',
        ]);
    }
}
