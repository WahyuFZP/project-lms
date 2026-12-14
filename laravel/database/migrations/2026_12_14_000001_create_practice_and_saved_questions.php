<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Topic practice: no quota, no timer. One batch = one 10-question round; also feeds the daily streak.
        Schema::create('practice_answers', function (Blueprint $table) {
            $table->id();
            $table->ulid('batch_id')->index();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('question_id')->constrained();
            $table->foreignId('option_id')->nullable()->constrained('question_options');
            $table->unsignedTinyInteger('weight');
            $table->timestampTz('answered_at')->useCurrent();
            $table->index(['user_id', 'answered_at']);
        });

        Schema::create('saved_questions', function (Blueprint $table) {
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('question_id')->constrained()->cascadeOnDelete();
            $table->timestampTz('created_at')->useCurrent();
            $table->primary(['user_id', 'question_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('saved_questions');
        Schema::dropIfExists('practice_answers');
    }
};
