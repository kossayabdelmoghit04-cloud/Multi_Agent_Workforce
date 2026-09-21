<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrganizationInvitationResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'organization' => [
                'id' => $this->organization->id,
                'name' => $this->organization->name,
                'slug' => $this->organization->slug,
            ],
            'email' => $this->email,
            'role' => $this->role->value,
            'status' => $this->status->value,
            'expires_at' => $this->expires_at,
            'is_expired' => $this->isExpired(),
            'created_at' => $this->created_at,
            'invited_by' => $this->whenLoaded('invitedBy', fn () => [
                'id' => $this->invitedBy->id,
                'name' => $this->invitedBy->name,
            ]),
        ];
    }
}
