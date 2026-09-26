<?php

namespace App\Models;

use App\Enums\OrganizationRole;
use Database\Factories\OrganizationFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Organization extends Model
{
    /** @use HasFactory<OrganizationFactory> */
    use HasFactory;

    protected $fillable = [
        'name',
        'slug',
    ];

    protected static function booted(): void
    {
        static::created(function (Organization $organization) {
            $organization->members()->syncWithoutDetaching([
                $organization->owner_id => ['role' => OrganizationRole::Owner->value],
            ]);
        });
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function members(): BelongsToMany
    {
        return $this->belongsToMany(User::class)
            ->using(OrganizationMembership::class)
            ->withPivot('role')
            ->withTimestamps();
    }

    public function invitations(): HasMany
    {
        return $this->hasMany(OrganizationInvitation::class);
    }

    public function agents(): HasMany
    {
        return $this->hasMany(Agent::class);
    }

    public function roleFor(User $user): ?OrganizationRole
    {
        if ($this->owner_id === $user->id) {
            return OrganizationRole::Owner;
        }

        if ($this->relationLoaded('pivot') && $this->pivot?->user_id === $user->id) {
            $role = $this->pivot->role;

            return $role instanceof OrganizationRole ? $role : OrganizationRole::tryFrom($role);
        }

        $role = $this->members()
            ->whereKey($user->id)
            ->value('organization_user.role');

        return is_string($role) ? OrganizationRole::tryFrom($role) : null;
    }
}
