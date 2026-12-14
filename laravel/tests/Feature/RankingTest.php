<?php

namespace Tests\Feature;

use App\Http\Controllers\RankingController;
use App\Models\User;
use App\Support\Rankings;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class RankingTest extends TestCase
{
    use RefreshDatabase;

    private int $event;

    private int $package;

    private int $formationA;

    private int $formationB;

    protected function setUp(): void
    {
        parent::setUp();
        DB::unprepared(file_get_contents(database_path('sql/seed_skd.sql')));
        $this->package = DB::table('exam_packages')->insertGetId(['blueprint_id' => DB::table('blueprints')->value('id'), 'name' => 'Akbar']);
        DB::insert('INSERT INTO package_questions (package_id, question_id, section, position)
            SELECT ?, question_id, section, position FROM package_questions WHERE package_id <> ?', [$this->package, $this->package]);
        $this->event = DB::table('events')->insertGetId([
            'package_id' => $this->package, 'name' => 'Akbar',
            'opens_at' => now()->subDay(), 'closes_at' => now()->addDay(), 'review_opens_at' => now()->addDays(2),
        ]);
        $this->formationA = DB::table('formations')->insertGetId(['code' => 'A', 'name' => 'Formasi A']);
        $this->formationB = DB::table('formations')->insertGetId(['code' => 'B', 'name' => 'Formasi B']);
    }

    private function user(?int $formation = null, string $name = 'Peserta Uji'): User
    {
        return User::factory()->create(['name' => $name, 'target_formation_id' => $formation]);
    }

    /** What Laravel start + Go submit leave behind. */
    private function attempt(User $user, array $scores, string $startedAgo = '1 hour', bool $submitted = true): string
    {
        $sid = (string) Str::ulid();
        DB::insert("INSERT INTO exam_sessions (id, user_id, package_id, started_at, deadline_at, status, option_seed)
            VALUES (?, ?, ?, now() - ?::interval, now() - ?::interval + interval '100 minutes', ?, 1)",
            [$sid, $user->id, $this->package, $startedAgo, $startedAgo, $submitted ? 'submitted' : 'active']);
        if ($submitted) {
            DB::table('exam_results')->insert([
                'session_id' => $sid, 'scores' => json_encode(['TWK' => $scores[0], 'TIU' => $scores[1], 'TKP' => $scores[2]]),
                'total' => array_sum($scores), 'passed' => false, 'per_topic' => '{}',
            ]);
        }

        return $sid;
    }

    private function national(): array
    {
        return DB::table('rankings')->where('event_id', $this->event)->whereNull('formation_id')
            ->orderBy('rank')->orderBy('user_id')->get(['user_id', 'rank', 'total'])
            ->map(fn ($r) => [$r->user_id, $r->rank, $r->total])->all();
    }

    public function test_only_the_first_attempt_inside_the_window_counts(): void
    {
        $a = $this->user();
        $this->attempt($a, [100, 100, 100], '5 hours');
        $this->attempt($a, [150, 175, 225], '2 hours');

        $early = $this->user();
        $this->attempt($early, [150, 175, 225], '2 days'); // before opens_at
        $this->attempt($early, [50, 50, 100], '1 hour');

        $running = $this->user();
        $this->attempt($running, [], '10 minutes', submitted: false);

        Rankings::compute($this->event);

        $this->assertSame([[$a->id, 1, 300], [$early->id, 2, 200]], $this->national());
    }

    public function test_ties_break_on_tkp_then_tiu_then_twk(): void
    {
        $lowTkp = $this->user();
        $this->attempt($lowTkp, [100, 100, 150]);
        $highTkp = $this->user();
        $this->attempt($highTkp, [100, 50, 200]);
        $highTiu = $this->user();
        $this->attempt($highTiu, [50, 100, 200]);
        $twin = $this->user();
        $this->attempt($twin, [50, 100, 200]);

        Rankings::compute($this->event);

        $this->assertSame([
            [$highTiu->id, 1, 350], [$twin->id, 1, 350], // identical scores share a rank
            [$highTkp->id, 3, 350],
            [$lowTkp->id, 4, 350],
        ], $this->national());
    }

    public function test_formation_rankings_are_separate_and_recompute_replaces_old_rows(): void
    {
        $a1 = $this->user($this->formationA);
        $this->attempt($a1, [100, 100, 100]);
        $a2 = $this->user($this->formationA);
        $this->attempt($a2, [100, 100, 150]);
        $b1 = $this->user($this->formationB);
        $this->attempt($b1, [50, 50, 50]);
        $none = $this->user();
        $this->attempt($none, [150, 175, 225]);

        Rankings::compute($this->event);
        Rankings::compute($this->event);

        $byFormation = fn ($f) => DB::table('rankings')->where('formation_id', $f)->orderBy('rank')->pluck('rank', 'user_id')->all();
        $this->assertSame([$a2->id => 1, $a1->id => 2], $byFormation($this->formationA));
        $this->assertSame([$b1->id => 1], $byFormation($this->formationB));
        $this->assertCount(4, $this->national());
        $this->assertSame(1, DB::table('rankings')->where('user_id', $none->id)->count());
    }

    public function test_ranking_page_masks_names_and_shows_my_position(): void
    {
        $other = $this->user($this->formationA, 'Budi Santoso Wijaya');
        $this->attempt($other, [150, 175, 225]);
        $me = $this->user($this->formationB, 'Siti Aminah');
        $this->attempt($me, [100, 100, 166]);
        Rankings::compute($this->event);

        $this->actingAs($me)->get(route('rankings.show', $this->event))->assertInertia(fn (Assert $page) => $page
            ->component('rankings/show')
            ->where('scope', 'national')
            ->where('participants', 2)
            ->where('me.rank', 2)
            ->where('top.0.name', 'Budi W.')
            ->where('top.0.isMe', false)
            ->where('top.1.isMe', true)
            ->missing('top.0.user_id'));

        $this->get(route('rankings.show', [$this->event, 'scope' => 'formation']))->assertInertia(fn (Assert $page) => $page
            ->where('scope', 'formation')
            ->where('formationName', 'Formasi B')
            ->where('participants', 1)
            ->where('me.rank', 1));

        // No target formation: the formation tab falls back to national.
        $this->actingAs($this->user())->get(route('rankings.show', [$this->event, 'scope' => 'formation']))
            ->assertInertia(fn (Assert $page) => $page->where('scope', 'national')->where('me', null));
    }

    public function test_dashboard_leaderboard_shows_top_of_latest_event(): void
    {
        $other = $this->user($this->formationA, 'Budi Santoso Wijaya');
        $this->attempt($other, [150, 175, 225]);
        $me = $this->user($this->formationB, 'Siti Aminah');
        $this->attempt($me, [100, 100, 166]);

        $this->actingAs($me)->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page->where('leaderboard', null));

        Rankings::compute($this->event);

        $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
            ->where('leaderboard.event.id', $this->event)
            ->where('leaderboard.participants', 2)
            ->where('leaderboard.me.rank', 2)
            ->where('leaderboard.top.0.name', 'Budi W.')
            ->where('leaderboard.top.1.isMe', true)
            ->missing('leaderboard.top.0.user_id')
            ->where('leaderboard.top.0.avatar', null));

        // Only the stock keys map to a file; anything else falls back to initials.
        $other->forceFill(['avatar' => 'm2'])->save();
        $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page->where('leaderboard.top.0.avatar', '/avatars/m2.png'));
        $this->assertNull(User::avatarUrl('../x'));
    }

    public function test_events_that_have_not_opened_are_hidden(): void
    {
        DB::table('events')->where('id', $this->event)->update(['opens_at' => now()->addHour()]);

        $this->actingAs($this->user())->get(route('rankings.show', $this->event))->assertNotFound();
        $this->get(route('rankings.index'))->assertInertia(fn (Assert $page) => $page->has('events', 0));
    }

    public function test_event_package_starts_only_inside_its_window(): void
    {
        $user = $this->user();
        DB::table('entitlements')->insert(['user_id' => $user->id, 'attempts_left' => 3, 'expires_at' => now()->addMonth()]);
        DB::table('events')->where('id', $this->event)->update(['closes_at' => now()->subMinute()]);

        $this->actingAs($user)->post(route('tryouts.start', $this->package))->assertSessionHasErrors('start');
        $this->assertSame(3, (int) DB::table('entitlements')->where('user_id', $user->id)->value('attempts_left'));
    }

    public function test_event_pembahasan_waits_for_review_time(): void
    {
        $user = $this->user();
        $sid = $this->attempt($user, [100, 100, 100]);

        $this->actingAs($user)->get(route('exam.review', $sid))->assertRedirect(route('exam.result', $sid));
        $this->get(route('exam.result', $sid))->assertInertia(fn (Assert $page) => $page->whereNot('reviewOpensAt', null));

        DB::table('events')->where('id', $this->event)->update(['review_opens_at' => now()->subMinute()]);

        $this->get(route('exam.review', $sid))->assertOk();
        $this->get(route('exam.result', $sid))->assertInertia(fn (Assert $page) => $page->where('reviewOpensAt', null));
    }

    public function test_profile_saves_a_valid_target_formation_only(): void
    {
        $user = $this->user();

        $this->actingAs($user)->patch(route('profile.update'), [
            'name' => $user->name, 'email' => $user->email, 'target_formation_id' => $this->formationA,
        ])->assertSessionHasNoErrors();
        $this->assertSame($this->formationA, $user->fresh()->target_formation_id);

        $this->patch(route('profile.update'), [
            'name' => $user->name, 'email' => $user->email, 'target_formation_id' => 999999,
        ])->assertSessionHasErrors('target_formation_id');
    }

    public function test_mask_name(): void
    {
        $this->assertSame('Budi W.', RankingController::maskName('Budi Santoso Wijaya'));
        $this->assertSame('Ani', RankingController::maskName('  Ani '));
    }
}
