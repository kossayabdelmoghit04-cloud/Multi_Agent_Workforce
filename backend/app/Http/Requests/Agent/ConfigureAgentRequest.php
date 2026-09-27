<?php

namespace App\Http\Requests\Agent;

use App\Enums\AgentLanguage;
use App\Enums\AgentTone;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class ConfigureAgentRequest extends FormRequest
{
    public function authorize(): bool
    {
        Gate::authorize('configure', [
            $this->route('agent'),
            $this->route('organization'),
        ]);

        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'instructions' => ['bail', 'required', 'string', 'max:10000'],
            'language' => ['bail', 'required', 'string', Rule::enum(AgentLanguage::class)],
            'tone' => ['bail', 'required', 'string', Rule::enum(AgentTone::class)],
        ];
    }
}
