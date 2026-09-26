<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('agents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('organization_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->constrained('users');
            $table->string('name', 150);
            $table->text('description')->nullable();
            $table->string('status', 20)->default('inactive');
            $table->timestamps();

            $table->index('organization_id');
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement(<<<'SQL'
                ALTER TABLE agents
                ADD CONSTRAINT agents_status_check
                CHECK (status IN ('inactive'))
            SQL);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('agents');
    }
};
