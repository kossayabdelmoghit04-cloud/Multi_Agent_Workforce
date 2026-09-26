<?php

namespace App\Http\Controllers;

use App\Http\Requests\Agent\StoreAgentRequest;
use App\Http\Resources\AgentResource;
use App\Models\Agent;
use App\Models\Organization;
use App\Tenancy\CurrentOrganization;
use Illuminate\Http\JsonResponse;

class AgentController extends Controller
{
    public function store(
        StoreAgentRequest $request,
        Organization $organization,
        CurrentOrganization $currentOrganization,
    ): JsonResponse {
        $organization = $currentOrganization->organization();
        $agent = new Agent($request->validated());
        $agent->createdBy()->associate($request->user());
        $organization->agents()->save($agent);

        return (new AgentResource($agent))
            ->response()
            ->setStatusCode(201);
    }
}
