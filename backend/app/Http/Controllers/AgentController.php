<?php

namespace App\Http\Controllers;

use App\Enums\AgentStatus;
use App\Http\Requests\Agent\ConfigureAgentRequest;
use App\Http\Requests\Agent\StoreAgentRequest;
use App\Http\Requests\Agent\UpdateAgentRequest;
use App\Http\Resources\AgentResource;
use App\Models\Agent;
use App\Models\Organization;
use App\Tenancy\CurrentOrganization;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class AgentController extends Controller
{
    public function index(
        Organization $organization,
        CurrentOrganization $currentOrganization,
    ): AnonymousResourceCollection {
        $organization = $currentOrganization->organization();
        Gate::authorize('viewAny', [Agent::class, $organization]);

        return AgentResource::collection(
            $organization->agents()->orderBy('name')->orderBy('id')->get()
        );
    }

    public function show(
        Organization $organization,
        Agent $agent,
        CurrentOrganization $currentOrganization,
    ): AgentResource {
        $organization = $currentOrganization->organization();
        $agent = $organization->agents()->findOrFail($agent->getKey());
        Gate::authorize('view', [$agent, $organization]);

        return new AgentResource($agent);
    }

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

    public function configure(
        ConfigureAgentRequest $request,
        Organization $organization,
        Agent $agent,
        CurrentOrganization $currentOrganization,
    ): AgentResource {
        $organization = $currentOrganization->organization();
        $agent = $organization->agents()->findOrFail($agent->getKey());
        $agent->update($request->validated());

        return new AgentResource($agent);
    }

    public function update(
        UpdateAgentRequest $request,
        Organization $organization,
        Agent $agent,
        CurrentOrganization $currentOrganization,
    ): AgentResource {
        $organization = $currentOrganization->organization();
        $agent = $organization->agents()->findOrFail($agent->getKey());
        $agent->update($request->validated());

        return new AgentResource($agent);
    }

    public function destroy(
        Organization $organization,
        Agent $agent,
        CurrentOrganization $currentOrganization,
    ): Response|JsonResponse {
        $organization = $currentOrganization->organization();

        return DB::transaction(function () use ($organization, $agent) {
            $agent = $organization->agents()
                ->whereKey($agent->getKey())
                ->lockForUpdate()
                ->firstOrFail();
            Gate::authorize('delete', [$agent, $organization]);

            if ($agent->status === AgentStatus::Active) {
                return $this->conflict('Active agents must be deactivated before deletion.');
            }

            $agent->delete();

            return response()->noContent();
        }, 3);
    }

    public function activate(
        Organization $organization,
        Agent $agent,
        CurrentOrganization $currentOrganization,
    ): AgentResource|JsonResponse {
        $organization = $currentOrganization->organization();

        return DB::transaction(function () use ($organization, $agent) {
            $agent = $organization->agents()
                ->whereKey($agent->getKey())
                ->lockForUpdate()
                ->firstOrFail();
            Gate::authorize('activate', [$agent, $organization]);

            if ($agent->status === AgentStatus::Active) {
                return $this->conflict('The agent is already active.');
            }

            if (blank($agent->instructions) || $agent->language === null || $agent->tone === null) {
                return $this->conflict('The agent must be fully configured before activation.');
            }

            $agent->status = AgentStatus::Active;
            $agent->save();

            return new AgentResource($agent);
        }, 3);
    }

    public function deactivate(
        Organization $organization,
        Agent $agent,
        CurrentOrganization $currentOrganization,
    ): AgentResource|JsonResponse {
        $organization = $currentOrganization->organization();

        return DB::transaction(function () use ($organization, $agent) {
            $agent = $organization->agents()
                ->whereKey($agent->getKey())
                ->lockForUpdate()
                ->firstOrFail();
            Gate::authorize('deactivate', [$agent, $organization]);

            if ($agent->status === AgentStatus::Inactive) {
                return $this->conflict('The agent is already inactive.');
            }

            $agent->status = AgentStatus::Inactive;
            $agent->save();

            return new AgentResource($agent);
        }, 3);
    }

    private function conflict(string $message): JsonResponse
    {
        return response()->json(['message' => $message], 409);
    }
}
