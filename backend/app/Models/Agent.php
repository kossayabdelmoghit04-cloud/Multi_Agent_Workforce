<?php

namespace App\Models;

use App\Enums\AgentLanguage;
use App\Enums\AgentStatus;
use App\Enums\AgentTone;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Agent extends Model
{
    protected $fillable = [
        'name',
        'description',
        'instructions',
        'language',
        'tone',
    ];

    protected $attributes = [
        'status' => AgentStatus::Inactive->value,
    ];

    protected function casts(): array
    {
        return [
            'status' => AgentStatus::class,
            'language' => AgentLanguage::class,
            'tone' => AgentTone::class,
        ];
    }

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
