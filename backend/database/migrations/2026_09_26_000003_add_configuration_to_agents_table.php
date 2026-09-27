<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('agents', function (Blueprint $table) {
            $table->text('instructions')->nullable();
            $table->string('language', 2)->nullable();
            $table->string('tone', 20)->nullable();
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement(<<<'SQL'
                ALTER TABLE agents
                ADD CONSTRAINT agents_language_check
                CHECK (language IN ('en', 'fr', 'ar'))
            SQL);
            DB::statement(<<<'SQL'
                ALTER TABLE agents
                ADD CONSTRAINT agents_tone_check
                CHECK (tone IN ('professional', 'friendly', 'concise'))
            SQL);
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE agents DROP CONSTRAINT IF EXISTS agents_language_check');
            DB::statement('ALTER TABLE agents DROP CONSTRAINT IF EXISTS agents_tone_check');
        }

        Schema::table('agents', function (Blueprint $table) {
            $table->dropColumn(['instructions', 'language', 'tone']);
        });
    }
};
