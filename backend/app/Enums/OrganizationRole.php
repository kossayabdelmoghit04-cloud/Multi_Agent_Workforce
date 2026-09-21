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

    /** @return list<string> */
    public static function invitableValues(): array
    {
        return [self::Admin->value, self::Manager->value, self::Employee->value];
    }
}
