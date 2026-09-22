<?php

namespace App\Http\Controllers;

use App\Enums\OrganizationRole;
use App\Http\Requests\Organization\DestroyOrganizationMemberRequest;
use App\Http\Requests\Organization\StoreOrganizationMemberRequest;
use App\Http\Requests\Organization\UpdateOrganizationMemberRoleRequest;
use App\Http\Resources\OrganizationMemberResource;
use App\Models\Organization;
use App\Models\User;
use App\Tenancy\CurrentOrganization;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

class OrganizationMemberController extends Controller
{
    public function index(
        Organization $organization,
        CurrentOrganization $currentOrganization,
    ): AnonymousResourceCollection {
        $organization = $currentOrganization->organization();
        Gate::authorize('viewMembers', $organization);

        return OrganizationMemberResource::collection(
            $organization->members()->orderBy('users.name')->orderBy('users.id')->get()
        );
    }

    public function store(
        StoreOrganizationMemberRequest $request,
        Organization $organization,
        CurrentOrganization $currentOrganization,
    ): JsonResponse {
        $organization = $currentOrganization->organization();
        $user = User::findOrFail($request->integer('user_id'));

        if ($organization->members()->whereKey($user->id)->exists()) {
            return $this->conflict('This user is already a member of the organization.');
        }

        try {
            $organization->members()->attach($user->id, [
                'role' => OrganizationRole::Employee->value,
            ]);
        } catch (QueryException $exception) {
            if (! in_array((string) $exception->getCode(), ['23000', '23505'], true)) {
                throw $exception;
            }

            return $this->conflict('This user is already a member of the organization.');
        }

        $member = $organization->members()->findOrFail($user->id);

        return (new OrganizationMemberResource($member))
            ->response()
            ->setStatusCode(201);
    }

    public function updateRole(
        UpdateOrganizationMemberRoleRequest $request,
        Organization $organization,
        CurrentOrganization $currentOrganization,
        User $user,
    ): OrganizationMemberResource|JsonResponse {
        $organization = $currentOrganization->organization();
        if (! $organization->members()->whereKey($user->id)->exists()) {
            abort(404);
        }

        $role = OrganizationRole::from($request->validated('role'));
        Gate::authorize('updateMemberRole', [$organization, $user, $role]);

        if ($user->id === $organization->owner_id) {
            return $this->conflict('The organization owner role cannot be changed.');
        }

        $member = $organization->members()->findOrFail($user->id);

        if ($member->pivot->role !== $role) {
            $organization->members()->updateExistingPivot($user->id, ['role' => $role->value]);
            $member = $organization->members()->findOrFail($user->id);
        }

        return new OrganizationMemberResource($member);
    }

    public function destroy(
        DestroyOrganizationMemberRequest $request,
        Organization $organization,
        CurrentOrganization $currentOrganization,
        User $user,
    ): Response|JsonResponse {
        $organization = $currentOrganization->organization();
        if (! $organization->members()->whereKey($user->id)->exists()) {
            abort(404);
        }

        Gate::authorize('removeMember', [$organization, $user]);

        if ($user->id === $organization->owner_id) {
            return $this->conflict('The organization owner cannot be removed.');
        }

        $organization->members()->detach($user->id);

        return response()->noContent();
    }

    private function conflict(string $message): JsonResponse
    {
        return response()->json(['message' => $message], 409);
    }
}
