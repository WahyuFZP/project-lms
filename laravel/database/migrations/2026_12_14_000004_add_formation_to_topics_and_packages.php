<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // SKB (PRD 3.4): an SKB topic and an SKB package belong to one formation; SKD rows keep NULL.
    public function up(): void
    {
        Schema::table('topics', fn (Blueprint $t) => $t->foreignId('formation_id')->nullable()->constrained());
        Schema::table('exam_packages', fn (Blueprint $t) => $t->foreignId('formation_id')->nullable()->constrained());
    }

    public function down(): void
    {
        Schema::table('exam_packages', fn (Blueprint $t) => $t->dropConstrainedForeignId('formation_id'));
        Schema::table('topics', fn (Blueprint $t) => $t->dropConstrainedForeignId('formation_id'));
    }
};
