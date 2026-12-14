<?php

namespace Database\Seeders;

use App\Support\SkbPackages;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Local demo only: one SKB topic for Pranata Komputer with 120 placeholder questions and one package.
 * Real SKB banks (≥ 300 published questions per formation, PRD 3.4) come from the content team via Excel import.
 */
class SkbSeeder extends Seeder
{
    public function run(): void
    {
        $formation = DB::table('formations')->where('code', 'PK')->value('id');
        if (! $formation || DB::table('topics')->where('formation_id', $formation)->exists()) {
            return;
        }
        $topic = DB::table('topics')->insertGetId([
            'type' => 'SKB', 'name' => 'Kompetensi Teknis Pranata Komputer', 'formation_id' => $formation,
        ]);

        for ($i = 1; $i <= 120; $i++) {
            $q = DB::table('questions')->insertGetId([
                'topic_id' => $topic,
                'body' => json_encode(['text' => "Contoh soal SKB Pranata Komputer {$i}"]),
                'explanation' => json_encode(['text' => 'Contoh pembahasan: jawaban yang benar adalah opsi A.']),
                'status' => 'published',
            ]);
            DB::table('question_options')->insert(array_map(fn ($n) => [
                'question_id' => $q, 'label' => chr(64 + $n),
                'body' => json_encode(['text' => 'Opsi '.chr(64 + $n)]), 'weight' => $n === 1 ? 5 : 0,
            ], range(1, 5)));
        }

        SkbPackages::build('PK');
    }
}
