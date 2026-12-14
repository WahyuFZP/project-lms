<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\SkbPackages;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use RuntimeException;
use Tests\TestCase;

class SkbTest extends TestCase
{
    use RefreshDatabase;

    private int $pk;

    private int $guru;

    protected function setUp(): void
    {
        parent::setUp();
        DB::unprepared(file_get_contents(database_path('sql/seed_skd.sql')));
        $this->pk = DB::table('formations')->insertGetId(['code' => 'PK', 'name' => 'Pranata Komputer']);
        $this->guru = DB::table('formations')->insertGetId(['code' => 'GURU', 'name' => 'Guru']);
    }

    private function bank(int $formation, int $published, int $draft = 0): void
    {
        $topic = DB::table('topics')->insertGetId(['type' => 'SKB', 'name' => "Teknis {$formation}", 'formation_id' => $formation]);
        foreach ([['published', $published], ['draft', $draft]] as [$status, $n]) {
            for ($i = 0; $i < $n; $i++) {
                DB::table('questions')->insert(['topic_id' => $topic, 'body' => '{"text":"x"}', 'status' => $status]);
            }
        }
    }

    public function test_package_uses_only_published_questions_of_that_formation(): void
    {
        $this->bank($this->pk, 4, draft: 5);
        $this->bank($this->guru, 10);

        try {
            SkbPackages::build('PK', 5);
            $this->fail('Built a package from drafts or another formation');
        } catch (RuntimeException $e) {
            $this->assertStringContainsString('baru 4, butuh 5', $e->getMessage());
        }
        $this->assertSame(0, DB::table('exam_packages')->whereNotNull('formation_id')->count());

        $id = SkbPackages::build('PK', 4, 30);
        $package = DB::table('exam_packages as p')->join('blueprints as b', 'b.id', '=', 'p.blueprint_id')->where('p.id', $id)->first();
        $this->assertSame($this->pk, $package->formation_id);
        $this->assertSame('{}', $package->passing_grade);
        $this->assertSame(1800, $package->duration_sec);
        $this->assertSame(['SKB'], DB::table('package_questions')->where('package_id', $id)->distinct()->pluck('section')->all());
        $this->assertSame(4, DB::table('package_questions as pq')->join('questions as q', 'q.id', '=', 'pq.question_id')
            ->join('topics as t', 't.id', '=', 'q.topic_id')->where('pq.package_id', $id)->where('t.formation_id', $this->pk)->count());
        $this->assertTrue((bool) DB::table('formations')->where('id', $this->pk)->value('skb_enabled'));
    }

    public function test_dashboard_shows_skb_only_for_the_target_formation_and_keeps_it_out_of_skd_stats(): void
    {
        $this->bank($this->pk, 3);
        $skb = SkbPackages::build('PK', 3);
        $pkUser = User::factory()->create(['target_formation_id' => $this->pk]);

        DB::table('exam_sessions')->insert([
            'id' => '01SKB', 'user_id' => $pkUser->id, 'package_id' => $skb, 'status' => 'submitted',
            'deadline_at' => now(), 'submitted_at' => now(), 'option_seed' => 1,
        ]);
        DB::table('exam_results')->insert([
            'session_id' => '01SKB', 'scores' => '{"SKB":10}', 'total' => 10, 'passed' => false, 'per_topic' => '{}',
        ]);

        $this->actingAs($pkUser)->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
            ->where('packages', fn ($p) => collect($p)->where('skb', true)->pluck('id')->all() === [$skb])
            ->where('stats.taken', 0)
            ->where('history.0.skb', true));

        $this->actingAs(User::factory()->create(['target_formation_id' => $this->guru]))->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page->where('packages', fn ($p) => collect($p)->where('skb', true)->isEmpty()));

        // The result page gets no passing grade, so it shows the score without a verdict.
        $this->actingAs($pkUser)->get(route('exam.result', '01SKB'))->assertInertia(fn (Assert $page) => $page
            ->where('sections', ['SKB'])->where('passingGrade', [])->where('total', 10));
    }

    public function test_cli_reports_a_too_small_bank(): void
    {
        $this->bank($this->pk, 2);
        $this->artisan('skb:package', ['formation' => 'PK', '--count' => 3])->expectsOutputToContain('butuh 3')->assertExitCode(1);
        $this->artisan('skb:package', ['formation' => 'PK', '--count' => 2])->assertExitCode(0);
    }
}
