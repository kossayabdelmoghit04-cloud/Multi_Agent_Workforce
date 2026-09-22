<?php

namespace App\Http\Middleware;

use App\Models\Organization;
use App\Models\User;
use App\Tenancy\CurrentOrganization;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class SetCurrentOrganization
{
    public function __construct(private readonly CurrentOrganization $currentOrganization) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $routeOrganization = $request->route('organization');

        if (! $user instanceof User || ! $routeOrganization instanceof Organization) {
            abort(404);
        }

        $organization = $user->organizations()
            ->whereKey($routeOrganization->getKey())
            ->first();

        if ($organization === null) {
            abort(404);
        }

        // Policies and resources receive the membership-scoped model, including
        // this user's pivot role, instead of trusting the raw route input.
        $request->route()->setParameter('organization', $organization);
        $this->currentOrganization->set($organization);

        try {
            return $next($request);
        } finally {
            // Laravel's test kernel and long-lived workers can reuse the same
            // container. Explicit cleanup provides a second request boundary.
            $this->currentOrganization->forget();
        }
    }
}
