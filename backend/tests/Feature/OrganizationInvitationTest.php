<?php

namespace Tests\Feature;

use App\Enums\OrganizationInvitationStatus;
use App\Enums\OrganizationPermission;
use App\Enums\OrganizationRole;
use App\Models\Organization;
use App\Models\OrganizationInvitation;
use App\Models\User;
use App\Notifications\OrganizationInvitationNotification;
use Illuminate\Contracts\Notifications\Dispatcher;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Notification;
use Mockery;
use RuntimeException;
use Tests\TestCase;

class OrganizationInvitationTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_invite_every_non_owner_role_and_notification_is_generated(): void
    {
        Notification::fake();
        $organization = Organization::factory()->create();

        foreach ([OrganizationRole::Admin, OrganizationRole::Manager, OrganizationRole::Employee] as $index => $role) {
            $email = "invitee{$index}@example.com";
            $this->actingAs($organization->owner)
                ->postJson("/api/organizations/{$organization->id}/invitations", [
                    'email' => $email,
                    'role' => $role->value,
                ])
                ->assertCreated()
                ->assertJsonPath('email', $email)
                ->assertJsonPath('role', $role->value)
                ->assertJsonPath('status', 'pending')
                ->assertJsonMissingPath('token_hash');
        }

        Notification::assertSentOnDemand(
            OrganizationInvitationNotification::class,
            fn ($notification, $channels, AnonymousNotifiable $notifiable) => $channels === ['mail']
                && in_array($notifiable->routes['mail'], [
                    'invitee0@example.com',
                    'invitee1@example.com',
                    'invitee2@example.com',
                ], true)
        );
        Notification::assertCount(3);
        $this->assertDatabaseCount('organization_invitations', 3);
    }

    public function test_admin_can_invite_manager_and_employee_but_not_admin(): void
    {
        Notification::fake();
        $organization = Organization::factory()->create();
        $admin = $this->member($organization, OrganizationRole::Admin);

        foreach ([OrganizationRole::Manager, OrganizationRole::Employee] as $index => $role) {
            $this->actingAs($admin)
                ->postJson("/api/organizations/{$organization->id}/invitations", [
                    'email' => "allowed{$index}@example.com",
                    'role' => $role->value,
                ])->assertCreated();
        }

        $this->actingAs($admin)
            ->postJson("/api/organizations/{$organization->id}/invitations", [
                'email' => 'admin-target@example.com',
                'role' => OrganizationRole::Admin->value,
            ])->assertForbidden();
    }

    public function test_owner_role_can_never_be_invited(): void
    {
        $organization = Organization::factory()->create();

        $this->actingAs($organization->owner)
            ->postJson("/api/organizations/{$organization->id}/invitations", [
                'email' => 'owner-target@example.com',
                'role' => OrganizationRole::Owner->value,
            ])->assertUnprocessable()->assertJsonValidationErrors('role');
    }

    public function test_manager_employee_and_outsider_cannot_invite(): void
    {
        $organization = Organization::factory()->create();
        $actors = [
            $this->member($organization, OrganizationRole::Manager),
            $this->member($organization, OrganizationRole::Employee),
        ];

        foreach ($actors as $actor) {
            $this->actingAs($actor)
                ->postJson("/api/organizations/{$organization->id}/invitations", [
                    'email' => "target-{$actor->id}@example.com",
                    'role' => 'employee',
                ])->assertForbidden();
        }

        $this->actingAs(User::factory()->create())
            ->postJson("/api/organizations/{$organization->id}/invitations", [
                'email' => 'target-outsider@example.com',
                'role' => 'employee',
            ])->assertNotFound();
    }

    public function test_existing_member_cannot_be_invited_case_insensitively(): void
    {
        $organization = Organization::factory()->create();
        $member = User::factory()->create(['email' => 'member@example.com']);
        $organization->members()->attach($member, ['role' => 'employee']);

        $this->actingAs($organization->owner)
            ->postJson("/api/organizations/{$organization->id}/invitations", [
                'email' => '  MEMBER@EXAMPLE.COM ',
                'role' => 'employee',
            ])->assertConflict();
    }

    public function test_only_one_normalized_pending_invitation_can_exist(): void
    {
        Notification::fake();
        $organization = Organization::factory()->create();
        $endpoint = "/api/organizations/{$organization->id}/invitations";

        $this->actingAs($organization->owner)
            ->postJson($endpoint, ['email' => ' Person@Example.COM ', 'role' => 'employee'])
            ->assertCreated()->assertJsonPath('email', 'person@example.com');
        $this->actingAs($organization->owner)
            ->postJson($endpoint, ['email' => 'person@example.com', 'role' => 'manager'])
            ->assertConflict();

        $this->assertDatabaseCount('organization_invitations', 1);
    }

    public function test_delivery_failure_rolls_back_invitation_and_returns_a_safe_error(): void
    {
        $organization = Organization::factory()->create();
        $email = 'delivery-failure@example.com';
        $sensitiveDetails = 'smtp.internal.example password=secret raw-token-value';
        $dispatcher = Mockery::mock(Dispatcher::class);
        $dispatcher->shouldReceive('send')
            ->once()
            ->andThrow(new RuntimeException($sensitiveDetails));
        $this->app->instance(Dispatcher::class, $dispatcher);

        $response = $this->actingAs($organization->owner)
            ->postJson("/api/organizations/{$organization->id}/invitations", [
                'email' => $email,
                'role' => 'employee',
            ]);

        $response->assertServiceUnavailable()
            ->assertExactJson([
                'message' => 'Invitation delivery is temporarily unavailable. Please try again.',
            ])
            ->assertDontSee($sensitiveDetails);
        $this->assertDatabaseMissing('organization_invitations', [
            'organization_id' => $organization->id,
            'email' => $email,
        ]);
    }

    public function test_invitation_can_be_retried_after_delivery_failure_and_only_its_hash_is_stored(): void
    {
        $organization = Organization::factory()->create();
        $email = 'retry@example.com';
        $attempts = 0;
        $deliveredToken = null;
        $dispatcher = Mockery::mock(Dispatcher::class);
        $dispatcher->shouldReceive('send')
            ->twice()
            ->andReturnUsing(function ($notifiable, OrganizationInvitationNotification $notification) use (&$attempts, &$deliveredToken): void {
                $attempts++;

                if ($attempts === 1) {
                    throw new RuntimeException('SMTP delivery failed.');
                }

                $actionUrl = $notification->toMail($notifiable)->actionUrl;
                $deliveredToken = rawurldecode(basename((string) parse_url($actionUrl, PHP_URL_PATH)));
            });
        $this->app->instance(Dispatcher::class, $dispatcher);

        $endpoint = "/api/organizations/{$organization->id}/invitations";
        $payload = ['email' => $email, 'role' => 'manager'];

        $this->actingAs($organization->owner)
            ->postJson($endpoint, $payload)
            ->assertServiceUnavailable();
        $this->assertDatabaseMissing('organization_invitations', [
            'organization_id' => $organization->id,
            'email' => $email,
        ]);

        $this->actingAs($organization->owner)
            ->postJson($endpoint, $payload)
            ->assertCreated()
            ->assertJsonPath('status', OrganizationInvitationStatus::Pending->value)
            ->assertJsonMissingPath('token_hash');

        $invitation = OrganizationInvitation::query()
            ->where('organization_id', $organization->id)
            ->where('email', $email)
            ->sole();

        $this->assertIsString($deliveredToken);
        $this->assertSame(64, strlen($deliveredToken));
        $this->assertSame(hash('sha256', $deliveredToken), $invitation->token_hash);
        $this->assertNotSame($deliveredToken, $invitation->token_hash);
        $this->assertSame(OrganizationInvitationStatus::Pending, $invitation->status);
        $this->assertDatabaseCount('organization_invitations', 1);
    }

    public function test_expired_pending_invitation_can_be_replaced_and_only_the_new_token_works(): void
    {
        Notification::fake();
        $organization = Organization::factory()->create();
        $recipient = User::factory()->create(['email' => 'recipient@example.com']);
        [$expiredInvitation, $expiredToken] = $this->invitation(
            $organization,
            $recipient->email,
            overrides: ['expires_at' => now()->subMinute()],
        );

        $this->actingAs($organization->owner)
            ->postJson("/api/organizations/{$organization->id}/invitations", [
                'email' => ' Recipient@Example.COM ',
                'role' => 'manager',
            ])
            ->assertCreated()
            ->assertJsonPath('email', $recipient->email)
            ->assertJsonPath('status', 'pending');

        $expiredInvitation->refresh();
        $newInvitation = OrganizationInvitation::query()
            ->where('organization_id', $organization->id)
            ->where('email', $recipient->email)
            ->where('status', OrganizationInvitationStatus::Pending)
            ->sole();

        $this->assertSame(OrganizationInvitationStatus::Expired, $expiredInvitation->status);
        $this->assertNotSame($expiredInvitation->token_hash, $newInvitation->token_hash);
        $this->assertDatabaseCount('organization_invitations', 2);

        $newToken = null;
        Notification::assertSentOnDemand(
            OrganizationInvitationNotification::class,
            function ($notification, $channels, AnonymousNotifiable $notifiable) use (&$newToken) {
                $actionUrl = $notification->toMail($notifiable)->actionUrl;
                $newToken = rawurldecode(basename((string) parse_url($actionUrl, PHP_URL_PATH)));

                return $channels === ['mail'];
            }
        );

        $this->assertIsString($newToken);
        $this->assertSame($newInvitation->token_hash, hash('sha256', $newToken));
        $this->assertNotSame($newToken, $newInvitation->token_hash);

        $this->actingAs($recipient)->postJson("/api/invitations/{$expiredToken}/accept")->assertGone();
        $this->assertFalse($organization->members()->whereKey($recipient->id)->exists());

        $this->actingAs($recipient)->postJson("/api/invitations/{$newToken}/accept")
            ->assertOk()
            ->assertJsonPath('status', 'accepted')
            ->assertJsonPath('role', 'manager');

        $this->actingAs($recipient)->postJson("/api/invitations/{$expiredToken}/accept")->assertGone();
        $this->assertSame(OrganizationInvitationStatus::Expired, $expiredInvitation->fresh()->status);
        $this->assertSame(1, $organization->members()->whereKey($recipient->id)->count());
    }

    public function test_reinvitation_after_expiration_is_isolated_per_organization(): void
    {
        Notification::fake();
        $first = Organization::factory()->create();
        $second = Organization::factory()->create();
        $email = 'shared@example.com';
        [$expired] = $this->invitation($first, $email, overrides: ['expires_at' => now()->subMinute()]);
        [$secondActive] = $this->invitation($second, $email);

        $this->actingAs($first->owner)
            ->postJson("/api/organizations/{$first->id}/invitations", [
                'email' => $email,
                'role' => 'employee',
            ])->assertCreated();

        $this->assertSame(OrganizationInvitationStatus::Expired, $expired->fresh()->status);
        $this->assertSame(OrganizationInvitationStatus::Pending, $secondActive->fresh()->status);
        $this->assertSame(1, $first->invitations()->where('status', OrganizationInvitationStatus::Pending)->count());
        $this->assertSame(1, $second->invitations()->where('status', OrganizationInvitationStatus::Pending)->count());

        $this->actingAs($second->owner)
            ->postJson("/api/organizations/{$second->id}/invitations", [
                'email' => strtoupper($email),
                'role' => 'employee',
            ])->assertConflict();
    }

    public function test_database_constraint_rejects_two_active_invitations_for_same_organization_and_email(): void
    {
        $organization = Organization::factory()->create();
        $this->invitation($organization, 'recipient@example.com');

        $this->expectException(QueryException::class);
        $this->invitation($organization, 'recipient@example.com');
    }

    public function test_invitation_permissions_are_exposed_by_organization_resource(): void
    {
        $organization = Organization::factory()->create();
        $admin = $this->member($organization, OrganizationRole::Admin);
        $manager = $this->member($organization, OrganizationRole::Manager);

        $this->actingAs($admin)->getJson("/api/organizations/{$organization->id}")
            ->assertOk()
            ->assertJsonFragment(['permissions' => OrganizationPermission::valuesFor(OrganizationRole::Admin)]);
        $this->actingAs($manager)->getJson("/api/organizations/{$organization->id}")
            ->assertOk()
            ->assertJsonMissing(['organization.invitations.create']);
    }

    public function test_invitation_list_respects_rbac_and_tenant_isolation(): void
    {
        $first = Organization::factory()->create();
        $second = Organization::factory()->create();
        $admin = $this->member($first, OrganizationRole::Admin);
        $manager = $this->member($first, OrganizationRole::Manager);
        $this->invitation($first, 'first@example.com');
        $this->invitation($second, 'second@example.com');

        $this->actingAs($admin)->getJson("/api/organizations/{$first->id}/invitations")
            ->assertOk()->assertJsonCount(1)->assertJsonPath('0.email', 'first@example.com');
        $this->actingAs($manager)->getJson("/api/organizations/{$first->id}/invitations")
            ->assertForbidden();
        $this->actingAs($admin)->getJson("/api/organizations/{$second->id}/invitations")
            ->assertNotFound();
    }

    public function test_owner_and_admin_can_cancel_allowed_pending_invitations(): void
    {
        $organization = Organization::factory()->create();
        $admin = $this->member($organization, OrganizationRole::Admin);
        [$first] = $this->invitation($organization, 'first@example.com');
        [$second] = $this->invitation($organization, 'second@example.com', OrganizationRole::Manager);

        $this->actingAs($organization->owner)
            ->deleteJson("/api/organizations/{$organization->id}/invitations/{$first->id}")
            ->assertNoContent();
        $this->actingAs($admin)
            ->deleteJson("/api/organizations/{$organization->id}/invitations/{$second->id}")
            ->assertNoContent();

        $this->assertDatabaseCount('organization_invitations', 2);
        $this->assertDatabaseMissing('organization_invitations', ['status' => 'pending']);
    }

    public function test_admin_cannot_cancel_admin_invitation_and_non_managers_cannot_cancel(): void
    {
        $organization = Organization::factory()->create();
        $admin = $this->member($organization, OrganizationRole::Admin);
        $manager = $this->member($organization, OrganizationRole::Manager);
        [$invitation] = $this->invitation($organization, 'admin@example.com', OrganizationRole::Admin);

        $this->actingAs($admin)
            ->deleteJson("/api/organizations/{$organization->id}/invitations/{$invitation->id}")
            ->assertForbidden();
        $this->actingAs($manager)
            ->deleteJson("/api/organizations/{$organization->id}/invitations/{$invitation->id}")
            ->assertForbidden();
    }

    public function test_recipient_sees_only_invitations_for_their_normalized_email(): void
    {
        $organization = Organization::factory()->create();
        $recipient = User::factory()->create(['email' => 'recipient@example.com']);
        $this->invitation($organization, 'recipient@example.com');
        $this->invitation($organization, 'other@example.com');

        $this->actingAs($recipient)->getJson('/api/invitations')
            ->assertOk()->assertJsonCount(1)->assertJsonPath('0.email', 'recipient@example.com');
    }

    public function test_valid_acceptance_creates_exactly_one_membership_with_invited_role(): void
    {
        $organization = Organization::factory()->create();
        $recipient = User::factory()->create(['email' => 'recipient@example.com']);
        [$invitation, $token] = $this->invitation($organization, $recipient->email, OrganizationRole::Manager);

        $this->actingAs($recipient)->postJson("/api/invitations/{$token}/accept")
            ->assertOk()->assertJsonPath('status', 'accepted')->assertJsonPath('role', 'manager');

        $this->assertDatabaseHas('organization_user', [
            'organization_id' => $organization->id,
            'user_id' => $recipient->id,
            'role' => 'manager',
        ]);
        $this->assertSame(1, $organization->members()->whereKey($recipient->id)->count());
        $this->assertNotNull($invitation->fresh()->accepted_at);
    }

    public function test_recipient_can_accept_by_scoped_identifier_from_received_list(): void
    {
        $organization = Organization::factory()->create();
        $recipient = User::factory()->create(['email' => 'recipient@example.com']);
        [$invitation] = $this->invitation($organization, $recipient->email);

        $this->actingAs($recipient)->postJson("/api/invitations/{$invitation->id}/accept")
            ->assertOk()->assertJsonPath('status', 'accepted');
    }

    public function test_acceptance_by_a_different_email_is_hidden_and_changes_nothing(): void
    {
        $organization = Organization::factory()->create();
        [$invitation, $token] = $this->invitation($organization, 'recipient@example.com');
        $attacker = User::factory()->create(['email' => 'attacker@example.com']);

        $this->actingAs($attacker)->postJson("/api/invitations/{$token}/accept")->assertNotFound();
        $this->assertSame(OrganizationInvitationStatus::Pending, $invitation->fresh()->status);
        $this->assertFalse($organization->members()->whereKey($attacker->id)->exists());
    }

    public function test_expired_invitation_cannot_be_accepted_or_declined(): void
    {
        $organization = Organization::factory()->create();
        $recipient = User::factory()->create(['email' => 'recipient@example.com']);
        [$invitation, $token] = $this->invitation($organization, $recipient->email, overrides: ['expires_at' => now()->subMinute()]);

        $this->actingAs($recipient)->postJson("/api/invitations/{$token}/accept")->assertGone();
        $this->assertSame(OrganizationInvitationStatus::Expired, $invitation->fresh()->status);
        $this->actingAs($recipient)->postJson("/api/invitations/{$token}/decline")->assertGone();
        $this->assertFalse($organization->members()->whereKey($recipient->id)->exists());
    }

    public function test_cancelled_invitation_cannot_be_accepted(): void
    {
        $organization = Organization::factory()->create();
        $recipient = User::factory()->create(['email' => 'recipient@example.com']);
        [, $token] = $this->invitation($organization, $recipient->email, overrides: [
            'status' => OrganizationInvitationStatus::Cancelled,
            'cancelled_at' => now(),
        ]);

        $this->actingAs($recipient)->postJson("/api/invitations/{$token}/accept")->assertConflict();
    }

    public function test_second_acceptance_is_rejected_without_duplicate_membership(): void
    {
        $organization = Organization::factory()->create();
        $recipient = User::factory()->create(['email' => 'recipient@example.com']);
        [, $token] = $this->invitation($organization, $recipient->email);

        $this->actingAs($recipient)->postJson("/api/invitations/{$token}/accept")->assertOk();
        $this->actingAs($recipient)->postJson("/api/invitations/{$token}/accept")->assertConflict();
        $this->assertSame(1, $organization->members()->whereKey($recipient->id)->count());
    }

    public function test_recipient_can_decline_and_then_cannot_accept(): void
    {
        $organization = Organization::factory()->create();
        $recipient = User::factory()->create(['email' => 'recipient@example.com']);
        [$invitation, $token] = $this->invitation($organization, $recipient->email);

        $this->actingAs($recipient)->postJson("/api/invitations/{$token}/decline")
            ->assertOk()->assertJsonPath('status', 'declined');
        $this->assertNotNull($invitation->fresh()->declined_at);
        $this->actingAs($recipient)->postJson("/api/invitations/{$token}/accept")->assertConflict();
        $this->assertFalse($organization->members()->whereKey($recipient->id)->exists());
    }

    public function test_invalid_token_and_another_users_identifier_return_not_found(): void
    {
        $organization = Organization::factory()->create();
        $recipient = User::factory()->create(['email' => 'recipient@example.com']);
        [$invitation] = $this->invitation($organization, $recipient->email);
        $other = User::factory()->create(['email' => 'other@example.com']);

        $this->actingAs($recipient)->postJson('/api/invitations/invalid-token/accept')->assertNotFound();
        $this->actingAs($other)->getJson("/api/invitations/{$invitation->id}")->assertNotFound();
    }

    public function test_token_hash_is_never_exposed_by_any_invitation_resource(): void
    {
        $organization = Organization::factory()->create();
        $recipient = User::factory()->create(['email' => 'recipient@example.com']);
        [$invitation, $token] = $this->invitation($organization, $recipient->email);

        $this->actingAs($organization->owner)
            ->getJson("/api/organizations/{$organization->id}/invitations")
            ->assertOk()->assertJsonMissingPath('0.token_hash')->assertDontSee($invitation->token_hash);
        $this->actingAs($recipient)->getJson("/api/invitations/{$token}")
            ->assertOk()->assertJsonMissingPath('token_hash')->assertDontSee($invitation->token_hash);
    }

    public function test_cancelled_or_accepted_invitation_cannot_be_cancelled_again(): void
    {
        $organization = Organization::factory()->create();
        [$cancelled] = $this->invitation($organization, 'cancelled@example.com', overrides: [
            'status' => OrganizationInvitationStatus::Cancelled,
            'cancelled_at' => now(),
        ]);
        [$accepted] = $this->invitation($organization, 'accepted@example.com', overrides: [
            'status' => OrganizationInvitationStatus::Accepted,
            'accepted_at' => now(),
        ]);

        foreach ([$cancelled, $accepted] as $invitation) {
            $this->actingAs($organization->owner)
                ->deleteJson("/api/organizations/{$organization->id}/invitations/{$invitation->id}")
                ->assertConflict();
        }
    }

    public function test_invitation_routes_require_authentication(): void
    {
        $organization = Organization::factory()->create();
        [$invitation, $token] = $this->invitation($organization, 'recipient@example.com');

        $this->getJson('/api/invitations')->assertUnauthorized();
        $this->getJson("/api/invitations/{$token}")->assertUnauthorized();
        $this->postJson("/api/invitations/{$token}/accept")->assertUnauthorized();
        $this->postJson("/api/invitations/{$token}/decline")->assertUnauthorized();
        $this->getJson("/api/organizations/{$organization->id}/invitations")->assertUnauthorized();
        $this->deleteJson("/api/organizations/{$organization->id}/invitations/{$invitation->id}")->assertUnauthorized();
    }

    public function test_address_without_account_can_be_invited_and_claimed_after_registration(): void
    {
        Notification::fake();
        $organization = Organization::factory()->create();
        $email = 'future-user@example.com';

        $this->actingAs($organization->owner)
            ->postJson("/api/organizations/{$organization->id}/invitations", [
                'email' => $email,
                'role' => 'employee',
            ])->assertCreated();

        $user = User::factory()->create(['email' => $email]);
        $invitation = OrganizationInvitation::where('email', $email)->sole();
        $this->actingAs($user)->postJson("/api/invitations/{$invitation->id}/accept")->assertOk();
        $this->assertTrue($organization->members()->whereKey($user->id)->exists());
    }

    /** @return array{OrganizationInvitation, string} */
    private function invitation(
        Organization $organization,
        string $email,
        OrganizationRole $role = OrganizationRole::Employee,
        array $overrides = [],
    ): array {
        $token = bin2hex(random_bytes(32));
        $invitation = $organization->invitations()->create(array_merge([
            'email' => strtolower(trim($email)),
            'role' => $role,
            'token_hash' => hash('sha256', $token),
            'status' => OrganizationInvitationStatus::Pending,
            'invited_by' => $organization->owner_id,
            'expires_at' => now()->addDays(7),
        ], $overrides));

        return [$invitation, $token];
    }

    private function member(Organization $organization, OrganizationRole $role): User
    {
        $user = User::factory()->create();
        $organization->members()->attach($user, ['role' => $role->value]);

        return $user;
    }
}
