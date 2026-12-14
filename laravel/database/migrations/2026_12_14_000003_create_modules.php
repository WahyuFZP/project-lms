<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Study module per topic (PRD M9). Body is plain text: blank line = paragraph, "## " = subheading.
        Schema::create('modules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('topic_id')->constrained();
            $table->string('title');
            $table->string('summary');
            $table->text('body');
            $table->string('video_id')->nullable(); // YouTube id, embedded via youtube-nocookie
            $table->unsignedSmallInteger('sort')->default(0);
            $table->timestamps();
            $table->index(['topic_id', 'sort']);
        });

        Schema::create('module_progress', function (Blueprint $table) {
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('module_id')->constrained()->cascadeOnDelete();
            $table->timestampTz('completed_at');
            $table->primary(['user_id', 'module_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('module_progress');
        Schema::dropIfExists('modules');
    }
};
