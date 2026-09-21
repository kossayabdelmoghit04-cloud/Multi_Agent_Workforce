<?php

namespace App\Http\Requests\Organization;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class DestroyOrganizationMemberRequest extends FormRequest
{
    public function authorize(): bool
    {
        Gate::authorize('removeMembers', $this->route('organization'));

        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [];
    }
}
