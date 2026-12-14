<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;
use RuntimeException;

/** Builds SKB try-out packages from a formation's published SKB questions. */
class SkbPackages
{
    /** Returns the new package id. Throws when the formation is unknown or its bank is too small. */
    public static function build(string $formationCode, int $count = 100, int $minutes = 90): int
    {
        return DB::transaction(function () use ($formationCode, $count, $minutes) {
            $formation = DB::table('formations')->where('code', $formationCode)->first();
            if (! $formation) {
                throw new RuntimeException("Formasi {$formationCode} tidak ditemukan.");
            }

            $ids = DB::table('questions as q')->join('topics as t', 't.id', '=', 'q.topic_id')
                ->where('t.type', 'SKB')->where('t.formation_id', $formation->id)->where('q.status', 'published')
                ->inRandomOrder()->limit($count)->pluck('q.id');
            if ($ids->count() < $count) {
                throw new RuntimeException("Soal SKB terbit untuk {$formation->name} baru {$ids->count()}, butuh {$count}.");
            }

            // No passing grade: SKB has no national threshold, so the result page shows the score only.
            $blueprint = DB::table('blueprints')->insertGetId([
                'name' => "SKB {$formation->code} {$count} soal",
                'duration_sec' => $minutes * 60,
                'sections' => json_encode([['section' => 'SKB', 'count' => $count]]),
                'passing_grade' => '{}',
            ]);
            $n = DB::table('exam_packages')->where('formation_id', $formation->id)->count() + 1;
            $package = DB::table('exam_packages')->insertGetId([
                'blueprint_id' => $blueprint, 'formation_id' => $formation->id, 'name' => "Try-out SKB {$formation->name} #{$n}",
            ]);
            DB::table('package_questions')->insert($ids->values()->map(fn ($id, $i) => [
                'package_id' => $package, 'question_id' => $id, 'section' => 'SKB', 'position' => $i + 1,
            ])->all());
            DB::table('formations')->where('id', $formation->id)->update(['skb_enabled' => true]);

            return $package;
        });
    }
}
