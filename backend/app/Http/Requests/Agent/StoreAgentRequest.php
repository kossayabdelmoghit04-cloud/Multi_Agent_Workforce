<?php

namespace App\Http\Requests\Agent;

use App\Models\Agent;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class StoreAgentRequest extends FormRequest
{
    public function authorize(): bool
    {
        Gate::authorize('create', [Agent::class, $this->route('organization')]);

        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:5000'],
        ];
    }
}
