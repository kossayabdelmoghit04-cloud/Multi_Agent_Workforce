<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('organization_user', function (Blueprint $table) {
            $table->string('role', 20)->default('employee')->after('user_id');
        });

        $driver = DB::getDriverName();

        if ($driver === 'pgsql') {
            DB::statement(<<<'SQL'
                INSERT INTO organization_user (organization_id, user_id, role, created_at, updated_at)
                SELECT id, owner_id, 'owner', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
                FROM organizations
                ON CONFLICT (organization_id, user_id) DO NOTHING
            SQL);
        } elseif ($driver === 'sqlite') {
            DB::statement(<<<'SQL'
                INSERT OR IGNORE INTO organization_user (organization_id, user_id, role, created_at, updated_at)
                SELECT id, owner_id, 'owner', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
                FROM organizations
            SQL);
        }

        DB::statement(<<<'SQL'
            UPDATE organization_user
            SET role = 'owner'
            WHERE EXISTS (
                SELECT 1
                FROM organizations
                WHERE organizations.id = organization_user.organization_id
                  AND organizations.owner_id = organization_user.user_id
            )
        SQL);

        DB::statement(<<<'SQL'
            CREATE UNIQUE INDEX organization_user_single_owner_unique
            ON organization_user (organization_id)
            WHERE role = 'owner'
        SQL);

        if ($driver === 'pgsql') {
            $this->addPostgresConstraints();
        } elseif ($driver === 'sqlite') {
            $this->addSqliteConstraints();
        }
    }

    public function down(): void
    {
        $driver = DB::getDriverName();

        if ($driver === 'pgsql') {
            DB::statement('DROP TRIGGER IF EXISTS organization_user_owner_role_trigger ON organization_user');
            DB::statement('DROP FUNCTION IF EXISTS enforce_organization_user_owner_role()');
            DB::statement('ALTER TABLE organization_user DROP CONSTRAINT IF EXISTS organization_user_role_check');
        } elseif ($driver === 'sqlite') {
            DB::statement('DROP TRIGGER IF EXISTS organization_user_role_insert');
            DB::statement('DROP TRIGGER IF EXISTS organization_user_role_update');
        }

        DB::statement('DROP INDEX IF EXISTS organization_user_single_owner_unique');

        Schema::table('organization_user', function (Blueprint $table) {
            $table->dropColumn('role');
        });
    }

    private function addPostgresConstraints(): void
    {
        DB::statement(<<<'SQL'
            ALTER TABLE organization_user
            ADD CONSTRAINT organization_user_role_check
            CHECK (role IN ('owner', 'manager', 'admin', 'employee'))
        SQL);

        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION enforce_organization_user_owner_role()
            RETURNS trigger AS $$
            DECLARE
                organization_owner_id BIGINT;
            BEGIN
                SELECT owner_id INTO organization_owner_id
                FROM organizations
                WHERE id = NEW.organization_id;

                IF (NEW.user_id = organization_owner_id AND NEW.role <> 'owner')
                    OR (NEW.user_id <> organization_owner_id AND NEW.role = 'owner') THEN
                    RAISE EXCEPTION 'The organization owner role must match organizations.owner_id.'
                        USING ERRCODE = '23514';
                END IF;

                RETURN NEW;
            END;
            $$ LANGUAGE plpgsql
        SQL);

        DB::statement(<<<'SQL'
            CREATE TRIGGER organization_user_owner_role_trigger
            BEFORE INSERT OR UPDATE OF organization_id, user_id, role
            ON organization_user
            FOR EACH ROW
            EXECUTE FUNCTION enforce_organization_user_owner_role()
        SQL);
    }

    private function addSqliteConstraints(): void
    {
        DB::unprepared(<<<'SQL'
            CREATE TRIGGER organization_user_role_insert
            BEFORE INSERT ON organization_user
            FOR EACH ROW
            WHEN NEW.role NOT IN ('owner', 'manager', 'admin', 'employee')
                OR (NEW.user_id = (SELECT owner_id FROM organizations WHERE id = NEW.organization_id) AND NEW.role <> 'owner')
                OR (NEW.user_id <> (SELECT owner_id FROM organizations WHERE id = NEW.organization_id) AND NEW.role = 'owner')
            BEGIN
                SELECT RAISE(ABORT, 'Invalid organization membership role.');
            END
        SQL);

        DB::unprepared(<<<'SQL'
            CREATE TRIGGER organization_user_role_update
            BEFORE UPDATE OF organization_id, user_id, role ON organization_user
            FOR EACH ROW
            WHEN NEW.role NOT IN ('owner', 'manager', 'admin', 'employee')
                OR (NEW.user_id = (SELECT owner_id FROM organizations WHERE id = NEW.organization_id) AND NEW.role <> 'owner')
                OR (NEW.user_id <> (SELECT owner_id FROM organizations WHERE id = NEW.organization_id) AND NEW.role = 'owner')
            BEGIN
                SELECT RAISE(ABORT, 'Invalid organization membership role.');
            END
        SQL);
    }
};
