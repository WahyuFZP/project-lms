<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Kept out of database/sql/exam.sql: these reference users, which the Go engine's test schema doesn't have.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('role')->default('participant'); // participant | admin
        });

        Schema::table('questions', function (Blueprint $table) {
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('review_note')->nullable();
            // Published questions are immutable; editing one makes a new draft that points back here.
            $table->foreignId('previous_id')->nullable()->constrained('questions');
            $table->timestampsTz();
            $table->index(['status', 'topic_id']);
        });
    }

    public function down(): void
    {
        Schema::table('questions', function (Blueprint $table) {
            $table->dropIndex(['status', 'topic_id']);
            $table->dropTimestampsTz();
            $table->dropConstrainedForeignId('previous_id');
            $table->dropConstrainedForeignId('reviewed_by');
            $table->dropConstrainedForeignId('created_by');
            $table->dropColumn('review_note');
        });
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn('role'));
    }
};
