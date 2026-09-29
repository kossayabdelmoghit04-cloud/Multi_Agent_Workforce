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
            ALTER TABLE agents
            DROP CONSTRAINT agents_status_check
        SQL);
        DB::statement(<<<'SQL'
            ALTER TABLE agents
            ADD CONSTRAINT agents_status_check
            CHECK (status IN ('inactive', 'active'))
        SQL);
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        DB::statement(<<<'SQL'
            ALTER TABLE agents
            DROP CONSTRAINT agents_status_check
        SQL);
        DB::statement(<<<'SQL'
            UPDATE agents
            SET status = 'inactive'
            WHERE status = 'active'
        SQL);
        DB::statement(<<<'SQL'
            ALTER TABLE agents
            ADD CONSTRAINT agents_status_check
            CHECK (status IN ('inactive'))
        SQL);
    }
};
