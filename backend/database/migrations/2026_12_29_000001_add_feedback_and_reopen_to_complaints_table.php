<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('complaints', function (Blueprint $table) {
            $table->unsignedTinyInteger('rating')->nullable()->after('resolved_at');
            $table->text('feedback_notes')->nullable()->after('rating');
            $table->unsignedInteger('reopen_count')->default(0)->after('feedback_notes');
            $table->text('reopened_reason')->nullable()->after('reopen_count');
        });
    }

    public function down(): void
    {
        Schema::table('complaints', function (Blueprint $table) {
            $table->dropColumn(['rating', 'feedback_notes', 'reopen_count', 'reopened_reason']);
        });
    }
};
