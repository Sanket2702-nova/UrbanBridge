<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('complaints', function (Blueprint $table) {
            if (! Schema::hasColumn('complaints', 'upvotes')) {
                $table->unsignedInteger('upvotes')->default(0)->after('status');
            }
        });

        if (! Schema::hasTable('complaint_upvotes')) {
            Schema::create('complaint_upvotes', function (Blueprint $table) {
                $table->id();
                $table->foreignId('complaint_id')->constrained()->cascadeOnDelete();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->timestamps();

                $table->unique(['complaint_id', 'user_id']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('complaint_upvotes');

        Schema::table('complaints', function (Blueprint $table) {
            if (Schema::hasColumn('complaints', 'upvotes')) {
                $table->dropColumn('upvotes');
            }
        });
    }
};
