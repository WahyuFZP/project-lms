<?php

namespace Tests\Feature;

use Database\Seeders\SkdPaketSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class SkdPaketTest extends TestCase
{
    use RefreshDatabase;

    public function test_every_package_matches_the_skd_blueprint(): void
    {
        DB::unprepared(file_get_contents(database_path('sql/seed_skd.sql')));
        $this->seed(SkdPaketSeeder::class);
        $this->seed(SkdPaketSeeder::class); // re-running adds nothing

        $files = count(glob(database_path('data/skd/paket-*.json')));
        $counts = DB::select("SELECT p.name, pq.section, COUNT(*) AS n FROM package_questions pq
            JOIN exam_packages p ON p.id = pq.package_id WHERE p.name LIKE 'Try-out SKD Paket %'
            GROUP BY p.name, pq.section");

        $this->assertSame(10, $files);
        $this->assertCount($files * 3, $counts);
        foreach ($counts as $c) {
            $this->assertSame(['TWK' => 30, 'TIU' => 35, 'TKP' => 45][$c->section], $c->n, "{$c->name} {$c->section}");
        }
    }
}
