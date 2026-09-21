<?php

namespace App\Enums;

enum OrganizationRole: string
{
    case Owner = 'owner';
    case Manager = 'manager';
    case Admin = 'admin';
    case Employee = 'employee';

    /** @return list<string> */
    public static function assignableValues(): array
    {
        return [
            self::Manager->value,
            self::Admin->value,
            self::Employee->value,
        ];
    }
}
