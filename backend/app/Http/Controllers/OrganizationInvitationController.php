<?php

namespace App\Http\Controllers;

use App\Enums\OrganizationInvitationStatus;
use App\Enums\OrganizationRole;
use App\Exceptions\InvitationDeliveryException;
use App\Http\Requests\Organization\StoreOrganizationInvitationRequest;
use App\Http\Resources\OrganizationInvitationResource;
use App\Models\Organization;
use App\Models\OrganizationInvitation;
use App\Models\User;
use App\Notifications\OrganizationInvitationNotification;
use App\Tenancy\CurrentOrganization;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Throwable;

class OrganizationInvitationController extends Controller
{
    public function index(
        Organization $organization,
        CurrentOrganization $currentOrganization,
    ): AnonymousResourceCollection {
        $organization = $currentOrganization->organization();
        Gate::authorize('viewInvitations', $organization);

        return OrganizationInvitationResource::collection(
            $organization->invitations()
                ->with(['organization', 'invitedBy'])
                ->orderByDesc('id')
                ->get()
        );
    }

    public function store(
        StoreOrganizationInvitationRequest $request,
        Organization $organization,
        CurrentOrganization $currentOrganization,
    ): JsonResponse {
        $organization = $currentOrganization->organization();
        $email = $request->validated('email');
        $role = OrganizationRole::from($request->validated('role'));
        Gate::authorize('createInvitation', [$organization, $role]);

        if ($organization->members()
            ->whereRaw('LOWER(users.email) = ?', [$email])
            ->exists()) {
            return $this->conflict('This email already belongs to an organization member.');
        }

        $token = bin2hex(random_bytes(32));

        try {
            $invitation = DB::transaction(function () use ($organization, $email, $role, $token, $request) {
                $pendingInvitation = $organization->invitations()
                    ->where('email', $email)
                    ->where('status', OrganizationInvitationStatus::Pending)
                    ->lockForUpdate()
                    ->first();

                if ($pendingInvitation !== null) {
                    if (! $pendingInvitation->isExpired()) {
                        return null;
                    }

                    $pendingInvitation->update([
                        'status' => OrganizationInvitationStatus::Expired,
                    ]);
                }

                $invitation = $organization->invitations()->create([
                    'email' => $email,
                    'role' => $role,
                    'token_hash' => hash('sha256', $token),
                    'status' => OrganizationInvitationStatus::Pending,
                    'invited_by' => $request->user()->id,
                    'expires_at' => now()->addDays(max(1, (int) config('invitations.expiration_days'))),
                ]);

                $invitation->load(['organization', 'invitedBy']);

                try {
                    Notification::route('mail', $email)
                        ->notify(new OrganizationInvitationNotification($invitation, $token));
                } catch (Throwable $exception) {
                    throw new InvitationDeliveryException(previous: $exception);
                }

                return $invitation;
            });
        } catch (QueryException $exception) {
            if (! $this->isUniqueViolation($exception)) {
                throw $exception;
            }

            return $this->conflict('A pending invitation already exists for this email.');
        } catch (InvitationDeliveryException) {
            return response()->json([
                'message' => 'Invitation delivery is temporarily unavailable. Please try again.',
            ], 503);
        }

        if ($invitation === null) {
            return $this->conflict('A pending invitation already exists for this email.');
        }

        return (new OrganizationInvitationResource($invitation))
            ->response()
            ->setStatusCode(201);
    }

    public function destroy(
        Organization $organization,
        CurrentOrganization $currentOrganization,
        OrganizationInvitation $invitation,
    ): Response|JsonResponse {
        $organization = $currentOrganization->organization();

        return DB::transaction(function () use ($organization, $invitation) {
            $locked = OrganizationInvitation::query()
                ->whereKey($invitation->id)
                ->where('organization_id', $organization->id)
                ->lockForUpdate()
                ->firstOrFail();

            Gate::authorize('cancelInvitation', [$organization, $locked]);

            if ($locked->status === OrganizationInvitationStatus::Expired) {
                return $this->gone('This invitation has expired.');
            }
            if ($locked->status !== OrganizationInvitationStatus::Pending) {
                return $this->conflict('Only a pending invitation can be cancelled.');
            }
            if ($locked->isExpired()) {
                $locked->update([
                    'status' => OrganizationInvitationStatus::Expired,
                ]);

                return $this->gone('This invitation has expired.');
            }

            $locked->update([
                'status' => OrganizationInvitationStatus::Cancelled,
                'cancelled_at' => now(),
            ]);

            return response()->noContent();
        }, 3);
    }

    public function received(Request $request): AnonymousResourceCollection
    {
        $email = $this->normalizeEmail($request->user()->email);

        return OrganizationInvitationResource::collection(
            OrganizationInvitation::query()
                ->with(['organization', 'invitedBy'])
                ->where('email', $email)
                ->orderByDesc('id')
                ->get()
        );
    }

    public function show(Request $request, string $identifier): OrganizationInvitationResource
    {
        $invitation = $this->queryForRecipient($identifier, $request->user())
            ->with(['organization', 'invitedBy'])
            ->firstOrFail();

        return new OrganizationInvitationResource($invitation);
    }

    public function accept(Request $request, string $identifier): OrganizationInvitationResource|JsonResponse
    {
        try {
            $invitation = DB::transaction(function () use ($identifier, $request) {
                $invitation = $this->queryForRecipient($identifier, $request->user())
                    ->lockForUpdate()
                    ->firstOrFail();

                $stateError = $this->activeStateError($invitation);
                if ($stateError !== null) {
                    return $stateError;
                }

                if ($invitation->organization->members()->whereKey($request->user()->id)->exists()) {
                    return $this->conflict('This account is already a member of the organization.');
                }

                if (! in_array($invitation->role->value, OrganizationRole::invitableValues(), true)) {
                    return $this->conflict('The invitation role is no longer valid.');
                }

                $invitation->organization->members()->attach($request->user()->id, [
                    'role' => $invitation->role->value,
                ]);
                $invitation->update([
                    'status' => OrganizationInvitationStatus::Accepted,
                    'accepted_at' => now(),
                ]);

                return $invitation->load(['organization', 'invitedBy']);
            }, 3);
        } catch (QueryException $exception) {
            if (! $this->isUniqueViolation($exception)) {
                throw $exception;
            }

            return $this->conflict('This invitation can no longer be accepted.');
        }

        return $invitation instanceof JsonResponse
            ? $invitation
            : new OrganizationInvitationResource($invitation);
    }

    public function decline(Request $request, string $identifier): OrganizationInvitationResource|JsonResponse
    {
        $invitation = DB::transaction(function () use ($identifier, $request) {
            $invitation = $this->queryForRecipient($identifier, $request->user())
                ->lockForUpdate()
                ->firstOrFail();

            $stateError = $this->activeStateError($invitation);
            if ($stateError !== null) {
                return $stateError;
            }

            $invitation->update([
                'status' => OrganizationInvitationStatus::Declined,
                'declined_at' => now(),
            ]);

            return $invitation->load(['organization', 'invitedBy']);
        }, 3);

        return $invitation instanceof JsonResponse
            ? $invitation
            : new OrganizationInvitationResource($invitation);
    }

    private function queryForRecipient(string $identifier, User $user)
    {
        $query = OrganizationInvitation::query()
            ->where('email', $this->normalizeEmail($user->email));

        if (ctype_digit($identifier) && strlen($identifier) < 20) {
            return $query->whereKey((int) $identifier);
        }

        return $query->where('token_hash', hash('sha256', $identifier));
    }

    private function activeStateError(OrganizationInvitation $invitation): ?JsonResponse
    {
        if ($invitation->status === OrganizationInvitationStatus::Expired) {
            return $this->gone('This invitation has expired.');
        }
        if ($invitation->status !== OrganizationInvitationStatus::Pending) {
            return $this->conflict('This invitation has already been processed.');
        }
        if ($invitation->isExpired()) {
            $invitation->update([
                'status' => OrganizationInvitationStatus::Expired,
            ]);

            return $this->gone('This invitation has expired.');
        }

        return null;
    }

    private function normalizeEmail(string $email): string
    {
        return Str::lower(trim($email));
    }

    private function isUniqueViolation(QueryException $exception): bool
    {
        return in_array((string) $exception->getCode(), ['23000', '23505'], true);
    }

    private function conflict(string $message): JsonResponse
    {
        return response()->json(['message' => $message], 409);
    }

    private function gone(string $message): JsonResponse
    {
        return response()->json(['message' => $message], 410);
    }
}
