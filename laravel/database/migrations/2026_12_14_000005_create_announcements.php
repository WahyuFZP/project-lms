<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // PRD M11: admin notices on the dashboard. A future published_at schedules one.
        Schema::create('announcements', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->text('body');
            $table->timestampTz('published_at')->index();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        // Set when the H-1 reminder is claimed, so a rerun or a second scheduler never sends it twice.
        Schema::table('events', fn (Blueprint $t) => $t->timestampTz('reminded_at')->nullable());
    }

    public function down(): void
    {
        Schema::table('events', fn (Blueprint $t) => $t->dropColumn('reminded_at'));
        Schema::dropIfExists('announcements');
    }
};
