<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// The SQL lives in a file so the Go engine's tests can load the same schema without PHP.
return new class extends Migration
{
    public function up(): void
    {
        DB::unprepared(file_get_contents(database_path('sql/exam.sql')));
    }

    public function down(): void
    {
        DB::unprepared('DROP TABLE exam_results, exam_answers, exam_sessions, package_questions, exam_packages,
            blueprints, question_options, questions, topics');
    }
};
