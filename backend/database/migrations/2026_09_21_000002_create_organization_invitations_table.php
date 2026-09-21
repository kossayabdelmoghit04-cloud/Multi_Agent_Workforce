<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('organization_invitations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->string('email');
            $table->string('role', 20);
            $table->char('token_hash', 64)->unique();
            $table->string('status', 20)->default('pending');
            $table->foreignId('invited_by')->constrained('users');
            $table->timestamp('expires_at');
            $table->timestamp('accepted_at')->nullable();
            $table->timestamp('declined_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamps();

            $table->index(['email', 'status']);
            $table->index(['organization_id', 'created_at']);
        });

        DB::statement(<<<'SQL'
            CREATE UNIQUE INDEX organization_invitations_pending_email_unique
            ON organization_invitations (organization_id, email)
            WHERE status = 'pending'
        SQL);

        if (DB::getDriverName() === 'pgsql') {
            DB::statement(<<<'SQL'
                ALTER TABLE organization_invitations
                ADD CONSTRAINT organization_invitations_role_check
                CHECK (role IN ('admin', 'manager', 'employee'))
            SQL);
            DB::statement(<<<'SQL'
                ALTER TABLE organization_invitations
                ADD CONSTRAINT organization_invitations_status_check
                CHECK (status IN ('pending', 'accepted', 'declined', 'cancelled'))
            SQL);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('organization_invitations');
    }
};
