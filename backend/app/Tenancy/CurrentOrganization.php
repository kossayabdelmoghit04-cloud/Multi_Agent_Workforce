<?php

namespace App\Tenancy;

use App\Models\Organization;
use LogicException;

final class CurrentOrganization
{
    private ?Organization $organization = null;

    public function set(Organization $organization): void
    {
        if ($this->organization !== null && ! $this->organization->is($organization)) {
            throw new LogicException('The current organization has already been resolved for this request.');
        }

        $this->organization = $organization;
    }

    public function organization(): Organization
    {
        return $this->organization
            ?? throw new LogicException('No current organization has been resolved for this request.');
    }

    public function id(): int
    {
        return $this->organization()->getKey();
    }

    public function forget(): void
    {
        $this->organization = null;
    }
}
