<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        DB::unprepared(file_get_contents(database_path('sql/seed_skd.sql')));

        // Placeholder list: the real top 5–10 SKB formations are still an open question in the PRD.
        DB::table('formations')->insert(array_map(fn ($f) => ['code' => $f[0], 'name' => $f[1]], [
            ['PK', 'Pranata Komputer Ahli Pertama'],
            ['AKP', 'Analis Kebijakan Ahli Pertama'],
            ['GURU', 'Guru Ahli Pertama'],
            ['PERAWAT', 'Perawat Ahli Pertama'],
            ['AUDITOR', 'Auditor Ahli Pertama'],
        ]));

        // A try-out akbar that is open now, reusing the SKD question set.
        $akbar = DB::table('exam_packages')->insertGetId([
            'blueprint_id' => DB::table('blueprints')->value('id'),
            'name' => 'Try-out Akbar Desember 2026',
        ]);
        DB::insert('INSERT INTO package_questions (package_id, question_id, section, position)
            SELECT ?, question_id, section, position FROM package_questions
            WHERE package_id = (SELECT MIN(id) FROM exam_packages)', [$akbar]);
        DB::table('events')->insert([
            'package_id' => $akbar,
            'name' => 'Try-out Akbar Desember 2026',
            'opens_at' => now()->subHour(),
            'closes_at' => now()->addDays(3),
            // after the last possible attempt (closes_at + 100 min) has ended
            'review_opens_at' => now()->addDays(3)->addHours(2),
        ]);

        $user = User::factory()->create([
            'name' => 'Test User',
            'email' => 'test@example.com',
        ]);

        // Stand-in for a paid package until the payment phase.
        DB::table('entitlements')->insert([
            'user_id' => $user->id,
            'attempts_left' => 10,
            'expires_at' => now()->addDays(90),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Two admins, so the two-stage review (author ≠ approver) can be tried locally. Password: "password".
        User::factory()->admin()->create(['name' => 'Admin Penulis', 'email' => 'penulis@example.com', 'avatar' => 'm4']);
        User::factory()->admin()->create(['name' => 'Admin Reviewer', 'email' => 'reviewer@example.com', 'avatar' => 'f7']);
        $this->call([ProductSeeder::class, ModuleSeeder::class, SkbSeeder::class, SkdPaketSeeder::class]);
    }
}
