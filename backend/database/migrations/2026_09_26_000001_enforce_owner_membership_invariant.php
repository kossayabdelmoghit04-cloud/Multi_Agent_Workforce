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

        $this->lockOwnerInvariantTables();
        $this->assertExistingOwnerMembershipsAreValid();
        $this->extendOrganizationUserOwnerRoleTrigger();
        $this->preventOrganizationOwnerChanges();
        $this->requireOwnerMembershipAfterOrganizationInsert();
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        DB::statement('DROP TRIGGER IF EXISTS organizations_owner_membership_presence_trigger ON organizations');
        DB::statement('DROP FUNCTION IF EXISTS enforce_organization_owner_membership_presence()');
        DB::statement('DROP TRIGGER IF EXISTS organizations_owner_id_immutable_trigger ON organizations');
        DB::statement('DROP FUNCTION IF EXISTS prevent_organization_owner_id_change()');
        DB::statement('DROP TRIGGER IF EXISTS organization_user_owner_role_trigger ON organization_user');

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

    private function lockOwnerInvariantTables(): void
    {
        DB::statement(<<<'SQL'
            LOCK TABLE organizations, organization_user
            IN SHARE ROW EXCLUSIVE MODE
        SQL);
    }

    private function assertExistingOwnerMembershipsAreValid(): void
    {
        DB::unprepared(<<<'SQL'
            DO $$
            BEGIN
                IF EXISTS (
                    SELECT 1
                    FROM organizations
                    WHERE NOT EXISTS (
                        SELECT 1
                        FROM organization_user
                        WHERE organization_user.organization_id = organizations.id
                          AND organization_user.user_id = organizations.owner_id
                          AND organization_user.role = 'owner'
                    )
                ) THEN
                    RAISE EXCEPTION 'Cannot enforce the owner membership invariant because existing data is invalid.'
                        USING ERRCODE = '23514';
                END IF;
            END;
            $$
        SQL);
    }

    private function extendOrganizationUserOwnerRoleTrigger(): void
    {
        DB::statement('DROP TRIGGER organization_user_owner_role_trigger ON organization_user');

        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION enforce_organization_user_owner_role()
            RETURNS trigger AS $$
            DECLARE
                organization_owner_id BIGINT;
            BEGIN
                IF TG_OP = 'DELETE' THEN
                    SELECT owner_id INTO organization_owner_id
                    FROM organizations
                    WHERE id = OLD.organization_id;

                    IF FOUND AND OLD.user_id = organization_owner_id THEN
                        RAISE EXCEPTION 'The organization owner membership cannot be removed.'
                            USING ERRCODE = '23514';
                    END IF;

                    RETURN OLD;
                END IF;

                IF TG_OP = 'UPDATE' THEN
                    SELECT owner_id INTO organization_owner_id
                    FROM organizations
                    WHERE id = OLD.organization_id;

                    IF FOUND
                        AND OLD.user_id = organization_owner_id
                        AND (
                            OLD.organization_id IS DISTINCT FROM NEW.organization_id
                            OR OLD.user_id IS DISTINCT FROM NEW.user_id
                            OR OLD.role IS DISTINCT FROM NEW.role
                        ) THEN
                        RAISE EXCEPTION 'The organization owner membership cannot be changed.'
                            USING ERRCODE = '23514';
                    END IF;
                END IF;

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
            BEFORE INSERT OR DELETE OR UPDATE OF organization_id, user_id, role
            ON organization_user
            FOR EACH ROW
            EXECUTE FUNCTION enforce_organization_user_owner_role()
        SQL);
    }

    private function preventOrganizationOwnerChanges(): void
    {
        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION prevent_organization_owner_id_change()
            RETURNS trigger AS $$
            BEGIN
                IF OLD.owner_id IS DISTINCT FROM NEW.owner_id THEN
                    RAISE EXCEPTION 'Organization ownership transfer is not supported.'
                        USING ERRCODE = '23514';
                END IF;

                RETURN NEW;
            END;
            $$ LANGUAGE plpgsql
        SQL);

        DB::statement(<<<'SQL'
            CREATE TRIGGER organizations_owner_id_immutable_trigger
            BEFORE UPDATE OF owner_id
            ON organizations
            FOR EACH ROW
            EXECUTE FUNCTION prevent_organization_owner_id_change()
        SQL);
    }

    private function requireOwnerMembershipAfterOrganizationInsert(): void
    {
        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION enforce_organization_owner_membership_presence()
            RETURNS trigger AS $$
            BEGIN
                IF EXISTS (
                    SELECT 1
                    FROM organizations
                    WHERE id = NEW.id
                ) AND NOT EXISTS (
                    SELECT 1
                    FROM organization_user
                    WHERE organization_id = NEW.id
                      AND user_id = NEW.owner_id
                      AND role = 'owner'
                ) THEN
                    RAISE EXCEPTION 'The organization owner membership must exist.'
                        USING ERRCODE = '23514';
                END IF;

                RETURN NEW;
            END;
            $$ LANGUAGE plpgsql
        SQL);

        DB::statement(<<<'SQL'
            CREATE CONSTRAINT TRIGGER organizations_owner_membership_presence_trigger
            AFTER INSERT
            ON organizations
            DEFERRABLE INITIALLY DEFERRED
            FOR EACH ROW
            EXECUTE FUNCTION enforce_organization_owner_membership_presence()
        SQL);
    }
};
