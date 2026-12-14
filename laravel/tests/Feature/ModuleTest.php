<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\ModuleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ModuleTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        DB::unprepared(file_get_contents(database_path('sql/seed_skd.sql')));
        $this->seed(ModuleSeeder::class);
    }

    private function module(string $topic): int
    {
        return (int) DB::table('modules as m')->join('topics as t', 't.id', '=', 'm.topic_id')->where('t.name', $topic)->value('m.id');
    }

    public function test_every_seeded_skd_topic_has_a_module(): void
    {
        $this->assertSame(0, DB::table('topics')->whereIn('type', ['TWK', 'TIU', 'TKP'])
            ->whereNotIn('id', DB::table('modules')->select('topic_id'))->count());
    }

    public function test_progress_is_saved_per_user_and_can_be_undone(): void
    {
        $user = User::factory()->create();
        $twk = $this->module('Nasionalisme');

        $this->actingAs($user)->post(route('modules.complete', $twk))->assertRedirect();
        $this->post(route('modules.complete', $twk)); // repeat is harmless
        $this->get(route('modules.show', $twk))->assertInertia(fn (Assert $page) => $page->component('modules/show')->where('done', true)->where('quiz', 10));
        $this->get(route('modules.index'))->assertInertia(fn (Assert $page) => $page
            ->where('modules', fn ($m) => collect($m)->where('done', true)->pluck('id')->all() === [$twk]));

        // Another user starts from zero.
        $this->actingAs(User::factory()->create())->get(route('modules.show', $twk))
            ->assertInertia(fn (Assert $page) => $page->where('done', false));

        $this->actingAs($user)->delete(route('modules.undo', $twk));
        $this->assertSame(0, DB::table('module_progress')->count());
        $this->post(route('modules.complete', 999999))->assertNotFound();
    }

    public function test_recommendation_follows_the_weakest_unfinished_topic(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        // No try-out yet: the first unfinished module in reading order (TWK, then topic name).
        $this->get(route('modules.index'))->assertInertia(fn (Assert $page) => $page
            ->where('recommended.id', $this->module('Bahasa Negara'))->where('recommended.reason', 'next'));

        $topic = fn (string $name) => DB::table('topics')->where('name', $name)->value('id');
        DB::table('exam_sessions')->insert([
            'id' => '01SESSION0', 'user_id' => $user->id, 'package_id' => DB::table('exam_packages')->value('id'),
            'status' => 'submitted', 'deadline_at' => now(), 'submitted_at' => now(), 'option_seed' => 1,
        ]);
        DB::table('exam_results')->insert([
            'session_id' => '01SESSION0', 'scores' => '{}', 'total' => 0, 'passed' => false,
            'per_topic' => json_encode([
                $topic('Nasionalisme') => ['score' => 80, 'max' => 100, 'answered' => 20],
                $topic('Numerik') => ['score' => 30, 'max' => 100, 'answered' => 20],
                $topic('Pelayanan Publik') => ['score' => 50, 'max' => 100, 'answered' => 20],
            ]),
        ]);

        // Numerik is weakest (30%).
        $this->get(route('modules.index'))->assertInertia(fn (Assert $page) => $page
            ->where('recommended.id', $this->module('Numerik'))->where('recommended.reason', 'weak')->where('recommended.pct', 30));

        // Numerik finished: next weakest is Pelayanan Publik.
        $this->post(route('modules.complete', $this->module('Numerik')));
        $this->get(route('modules.index'))->assertInertia(fn (Assert $page) => $page
            ->where('recommended.id', $this->module('Pelayanan Publik')));
    }
}
