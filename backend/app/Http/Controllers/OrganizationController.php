<?php

namespace App\Http\Controllers;

use App\Http\Requests\Organization\StoreOrganizationRequest;
use App\Http\Requests\Organization\UpdateOrganizationRequest;
use App\Http\Resources\OrganizationResource;
use App\Models\Organization;
use App\Tenancy\CurrentOrganization;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;

class OrganizationController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        $organizations = request()->user()
            ->organizations()
            ->orderByDesc('organizations.id')
            ->get();

        return OrganizationResource::collection($organizations);
    }

    public function store(StoreOrganizationRequest $request): JsonResponse
    {
        $name = $request->validated('name');
        $baseSlug = Str::slug($name) ?: 'organization';

        for ($attempt = 0; $attempt < 5; $attempt++) {
            $slug = $attempt === 0 ? $baseSlug : $baseSlug.'-'.Str::lower(Str::random(8));

            try {
                $organization = DB::transaction(
                    fn () => $request->user()->ownedOrganizations()->create([
                        'name' => $name,
                        'slug' => $slug,
                    ])
                );

                return (new OrganizationResource($organization))
                    ->response()
                    ->setStatusCode(201);
            } catch (QueryException $exception) {
                if (! $this->isUniqueViolation($exception) || $attempt === 4) {
                    throw $exception;
                }
            }
        }

        abort(500);
    }

    public function show(
        Organization $organization,
        CurrentOrganization $currentOrganization,
    ): OrganizationResource {
        $organization = $currentOrganization->organization();
        Gate::authorize('view', $organization);

        return new OrganizationResource($organization);
    }

    public function update(
        UpdateOrganizationRequest $request,
        Organization $organization,
        CurrentOrganization $currentOrganization,
    ): OrganizationResource {
        $organization = $currentOrganization->organization();
        Gate::authorize('update', $organization);
        $organization->update($request->validated());

        return new OrganizationResource($organization);
    }

    private function isUniqueViolation(QueryException $exception): bool
    {
        return in_array((string) $exception->getCode(), ['23000', '23505'], true);
    }
}
