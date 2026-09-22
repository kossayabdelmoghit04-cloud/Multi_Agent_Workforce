<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        DB::statement(<<<'SQL'
            ALTER TABLE organization_invitations
            DROP CONSTRAINT organization_invitations_status_check
        SQL);
        DB::statement(<<<'SQL'
            ALTER TABLE organization_invitations
            ADD CONSTRAINT organization_invitations_status_check
            CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled', 'expired'))
        SQL);
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        DB::statement(<<<'SQL'
            ALTER TABLE organization_invitations
            DROP CONSTRAINT organization_invitations_status_check
        SQL);
        DB::statement(<<<'SQL'
            UPDATE organization_invitations
            SET status = 'cancelled',
                cancelled_at = COALESCE(cancelled_at, CURRENT_TIMESTAMP)
            WHERE status = 'expired'
        SQL);
        DB::statement(<<<'SQL'
            ALTER TABLE organization_invitations
            ADD CONSTRAINT organization_invitations_status_check
            CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled'))
        SQL);
    }
};
