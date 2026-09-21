<?php

namespace App\Http\Resources;

use App\Enums\OrganizationRole;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrganizationMemberResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $isOwner = $this->id === $request->route('organization')->owner_id;
        $role = $this->pivot?->role;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $role instanceof OrganizationRole
                ? $role->value
                : ($role ?? ($isOwner ? OrganizationRole::Owner->value : OrganizationRole::Employee->value)),
            'is_owner' => $isOwner,
        ];
    }
}
