<?php

namespace App\Http\Requests\Agent;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class UpdateAgentRequest extends FormRequest
{
    public function authorize(): bool
    {
        Gate::authorize('update', [
            $this->route('agent'),
            $this->route('organization'),
        ]);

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
