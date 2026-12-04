<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('formations', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name');
            $table->boolean('skb_enabled')->default(false);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('target_formation_id')->nullable()->constrained('formations')->nullOnDelete();
        });

        // Try-out akbar: one package, a start window, and a later moment when pembahasan opens.
        Schema::create('events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('package_id')->unique()->constrained('exam_packages');
            $table->string('name');
            $table->timestampTz('opens_at');
            $table->timestampTz('closes_at');
            $table->timestampTz('review_opens_at');
        });

        // formation_id NULL = national ranking.
        Schema::create('rankings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('event_id')->constrained()->cascadeOnDelete();
            $table->foreignId('formation_id')->nullable()->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('rank');
            $table->integer('total');
            $table->timestampTz('computed_at');
            $table->index(['event_id', 'formation_id', 'rank']);
            $table->index(['event_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rankings');
        Schema::dropIfExists('events');
        Schema::table('users', fn (Blueprint $table) => $table->dropConstrainedForeignId('target_formation_id'));
        Schema::dropIfExists('formations');
    }
};
