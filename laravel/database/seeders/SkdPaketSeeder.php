<?php

namespace Database\Seeders;

use App\Support\QuestionBank;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Ten published SKD try-out packages from database/data/skd/paket-NN.json (110 questions each),
 * written to the SKD blueprint in Kepmenpan RB 674/2026 Lampiran I huruf F.
 * Safe to re-run: a package whose name already exists is skipped.
 */
class SkdPaketSeeder extends Seeder
{
    public function run(): void
    {
        $blueprint = DB::table('blueprints')->where('name', 'SKD Umum 2026')->value('id');
        $topics = DB::table('topics')->whereIn('type', ['TWK', 'TIU', 'TKP'])->get(['id', 'type', 'name'])
            ->mapWithKeys(fn ($t) => [$t->type.'|'.$t->name => $t->id]);

        foreach (glob(database_path('data/skd/paket-*.json')) as $file) {
            $name = 'Try-out SKD Paket '.(int) preg_replace('/\D/', '', basename($file));
            if (DB::table('exam_packages')->where('name', $name)->exists()) {
                continue;
            }

            DB::transaction(function () use ($file, $name, $blueprint, $topics) {
                $package = DB::table('exam_packages')->insertGetId(['blueprint_id' => $blueprint, 'name' => $name]);

                foreach (json_decode(file_get_contents($file), true, flags: JSON_THROW_ON_ERROR) as $i => $q) {
                    $weights = $q['section'] === 'TKP'
                        ? $q['weights']
                        : array_map(fn ($l) => $l === $q['key'] ? 5 : 0, QuestionBank::LABELS);
                    $data = QuestionBank::validate([
                        'topic_id' => $topics[$q['section'].'|'.$q['topic']] ?? null,
                        'body' => $q['body'],
                        'explanation' => $q['explanation'],
                        'options' => array_map(fn ($body, $w) => ['body' => $body, 'weight' => $w], $q['options'], $weights),
                    ]);

                    $id = DB::table('questions')->insertGetId([
                        'topic_id' => $data['topic_id'],
                        'body' => json_encode(['text' => $data['body']]),
                        'explanation' => json_encode(['text' => $data['explanation']]),
                        'status' => 'published',
                    ]);
                    DB::table('question_options')->insert(array_map(fn ($o, $n) => [
                        'question_id' => $id,
                        'label' => QuestionBank::LABELS[$n],
                        'body' => json_encode(['text' => $o['body']]),
                        'weight' => $o['weight'],
                    ], $data['options'], array_keys($data['options'])));
                    DB::table('package_questions')->insert([
                        'package_id' => $package, 'question_id' => $id, 'section' => $q['section'], 'position' => $i + 1,
                    ]);
                }
            });
        }
    }
}
