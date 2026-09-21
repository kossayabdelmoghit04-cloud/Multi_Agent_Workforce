<?php

namespace App\Http\Resources;

use App\Enums\OrganizationPermission;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrganizationResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $role = $request->user() === null ? null : $this->resource->roleFor($request->user());

        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'owner_id' => $this->owner_id,
            'current_user_role' => $role?->value,
            'permissions' => $role === null ? [] : OrganizationPermission::valuesFor($role),
        ];
    }
}
