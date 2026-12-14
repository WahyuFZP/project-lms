<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * Local demo only: fills the latest try-out akbar's national board with dummy participants
 * so the dashboard podium can be seen full. Not called from DatabaseSeeder.
 * Run: php artisan db:seed --class=DemoRankingSeeder
 * Rankings::compute() for that event replaces these rows with real results.
 */
class DemoRankingSeeder extends Seeder
{
    // Name, total, stock avatar matching the name.
    private const PEOPLE = [
        ['Rina Ayu', 452, 'f1'], ['Budi Wicaksono', 437, 'm4'], ['Siti Nurhaliza', 421, 'f2'],
        ['Dewi Purnama', 405, 'f3'], ['Agus Setiawan', 398, 'm2'], ['Eka Utami', 381, 'f4'],
        ['Fajar Kurniawan', 366, 'm6'],
    ];

    public function run(): void
    {
        $event = DB::table('events')->orderByDesc('closes_at')->value('id');
        if (! $event) {
            $this->command?->warn('Belum ada try-out akbar; seeder dilewati.');

            return;
        }

        DB::table('users')->where('email', 'test@example.com')->whereNull('avatar')->update(['avatar' => 'm1']);

        $ids = [];
        foreach (self::PEOPLE as $i => [$name, $total, $avatar]) {
            $email = 'demo'.($i + 1).'@example.com';
            DB::table('users')->updateOrInsert(['email' => $email], [
                'name' => $name, 'avatar' => $avatar, 'password' => Hash::make('password'), 'email_verified_at' => now(),
                'role' => 'participant', 'created_at' => now(), 'updated_at' => now(),
            ]);
            $ids[DB::table('users')->where('email', $email)->value('id')] = $total;
        }

        // Keep anyone already ranked (e.g. the test user) and re-rank everyone by total.
        $board = DB::table('rankings')->where('event_id', $event)->whereNull('formation_id')
            ->whereNotIn('user_id', array_keys($ids))->pluck('total', 'user_id')->all() + $ids;
        arsort($board);

        DB::transaction(function () use ($event, $board) {
            DB::table('rankings')->where('event_id', $event)->whereNull('formation_id')->delete();
            $rank = 0;
            foreach ($board as $userId => $total) {
                DB::table('rankings')->insert([
                    'event_id' => $event, 'formation_id' => null, 'user_id' => $userId,
                    'rank' => ++$rank, 'total' => $total, 'computed_at' => now(),
                ]);
            }
        });
    }
}
