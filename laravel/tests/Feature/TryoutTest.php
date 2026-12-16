<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class TryoutTest extends TestCase
{
    use RefreshDatabase;

    private string $publicKey;

    private int $package;

    protected function setUp(): void
    {
        parent::setUp();
        DB::unprepared(file_get_contents(database_path('sql/seed_skd.sql')));
        $this->package = (int) DB::table('exam_packages')->value('id');
        $pair = sodium_crypto_sign_keypair();
        $this->publicKey = sodium_crypto_sign_publickey($pair);
        config(['services.exam_engine.private_key' => base64_encode(sodium_crypto_sign_secretkey($pair))]);
    }

    private function userWithQuota(int $attempts, string $expires = '+30 days'): User
    {
        $user = User::factory()->create();
        DB::table('entitlements')->insert([
            'user_id' => $user->id, 'attempts_left' => $attempts, 'expires_at' => now()->modify($expires),
        ]);

        return $user;
    }

    private function attemptsLeft(User $user): int
    {
        return (int) DB::table('entitlements')->where('user_id', $user->id)->sum('attempts_left');
    }

    public function test_start_spends_one_attempt_and_opens_a_100_minute_session(): void
    {
        $user = $this->userWithQuota(2);

        $response = $this->actingAs($user)->post(route('tryouts.start', $this->package));

        $session = DB::table('exam_sessions')->where('user_id', $user->id)->sole();
        $response->assertRedirect(route('exam.show', $session->id));
        $this->assertSame(1, $this->attemptsLeft($user));
        $this->assertSame('active', $session->status);
        $minutes = (strtotime($session->deadline_at) - strtotime($session->started_at)) / 60;
        $this->assertEqualsWithDelta(100, $minutes, 0.1);
    }

    public function test_start_without_quota_is_refused(): void
    {
        foreach ([$this->userWithQuota(0), $this->userWithQuota(5, '-1 day')] as $user) {
            $this->actingAs($user)->post(route('tryouts.start', $this->package))->assertSessionHasErrors('start');
            $this->assertSame(0, DB::table('exam_sessions')->where('user_id', $user->id)->count());
        }
    }

    public function test_start_with_an_active_session_resumes_it_without_spending_quota(): void
    {
        $user = $this->userWithQuota(3);
        $this->actingAs($user)->post(route('tryouts.start', $this->package));
        $first = DB::table('exam_sessions')->where('user_id', $user->id)->value('id');

        $this->actingAs($user)->post(route('tryouts.start', $this->package))->assertRedirect(route('exam.show', $first));

        $this->assertSame(2, $this->attemptsLeft($user));
    }

    public function test_start_unknown_package_is_404(): void
    {
        $this->actingAs($this->userWithQuota(1))->post(route('tryouts.start', 999))->assertNotFound();
    }

    public function test_exam_page_carries_a_token_the_engine_can_verify(): void
    {
        $user = $this->userWithQuota(1);
        $this->actingAs($user)->post(route('tryouts.start', $this->package));
        $session = DB::table('exam_sessions')->where('user_id', $user->id)->sole();

        $response = $this->get(route('exam.show', $session->id))->assertInertia(fn (Assert $page) => $page
            ->component('exam')
            ->where('sessionId', $session->id));
        $token = $response->inertiaPage()['props']['token'];

        [$header, $payload, $sig] = explode('.', $token);
        $decode = fn ($s) => base64_decode(strtr($s, '-_', '+/'));
        $this->assertTrue(sodium_crypto_sign_verify_detached($decode($sig), "$header.$payload", $this->publicKey));
        $this->assertSame('EdDSA', json_decode($decode($header))->alg);
        $claims = json_decode($decode($payload));
        $this->assertSame($session->id, $claims->sid);
        $this->assertSame((string) $user->id, $claims->sub);
        $this->assertSame(strtotime($session->deadline_at) + 600, $claims->exp);
    }

    public function test_other_users_cannot_open_a_session(): void
    {
        $owner = $this->userWithQuota(1);
        $this->actingAs($owner)->post(route('tryouts.start', $this->package));
        $sid = DB::table('exam_sessions')->where('user_id', $owner->id)->value('id');

        $this->actingAs(User::factory()->create())->get(route('exam.show', $sid))->assertNotFound();
        $this->get(route('exam.result', $sid))->assertNotFound();
        $this->get(route('exam.review', $sid))->assertNotFound();
    }

    public function test_review_shows_keys_only_after_submit(): void
    {
        $user = $this->userWithQuota(1);
        $this->actingAs($user)->post(route('tryouts.start', $this->package));
        $sid = DB::table('exam_sessions')->where('user_id', $user->id)->value('id');
        $first = DB::table('package_questions')->where('package_id', $this->package)->orderBy('position')->value('question_id');
        $wrong = DB::table('question_options')->where('question_id', $first)->where('weight', 0)->value('id');
        DB::table('exam_answers')->insert(['session_id' => $sid, 'question_id' => $first, 'option_id' => $wrong, 'flagged' => true, 'seq' => 1]);

        $this->get(route('exam.review', $sid))->assertRedirect(route('exam.show', $sid));

        DB::table('exam_sessions')->where('id', $sid)->update(['status' => 'submitted', 'submitted_at' => now()]);

        $this->get(route('exam.review', $sid))->assertInertia(fn (Assert $page) => $page
            ->component('exam-review')
            ->has('questions', 110)
            ->where('questions.0.number', 1)
            ->where('questions.0.section', 'TWK')
            ->where('questions.0.chosen', $wrong)
            ->where('questions.0.flagged', true)
            ->where('questions.0.options.0.label', 'A')
            ->where('questions.0.options.0.weight', 5)
            ->where('questions.0.explanation.text', fn ($t) => str_contains($t, 'opsi A'))
            ->where('questions.1.chosen', null)
            ->where('questions.109.section', 'TKP'));
    }

    public function test_retry_redoes_only_questions_below_full_points(): void
    {
        $user = $this->userWithQuota(1);
        $this->actingAs($user)->post(route('tryouts.start', $this->package));
        $sid = DB::table('exam_sessions')->where('user_id', $user->id)->value('id');
        $ids = DB::table('package_questions')->where('package_id', $this->package)->orderBy('position')->pluck('question_id')->all();
        $best = fn (int $q) => DB::table('question_options')->where('question_id', $q)->orderByDesc('weight')->value('id');
        $tkp = end($ids);
        // Full points everywhere except: #1 wrong (0), #2 blank, last TKP item answered with a 4.
        foreach ($ids as $i => $q) {
            $option = match ($q) {
                $ids[0] => DB::table('question_options')->where('question_id', $q)->where('weight', 0)->value('id'),
                $tkp => DB::table('question_options')->where('question_id', $q)->where('weight', 4)->value('id'),
                default => $best($q),
            };
            if ($q !== $ids[1]) {
                DB::table('exam_answers')->insert(['session_id' => $sid, 'question_id' => $q, 'option_id' => $option, 'seq' => $i + 1]);
            }
        }

        // Keys stay closed until the session is scored.
        $this->get(route('exam.retry', $sid))->assertRedirect(route('exam.result', $sid));

        DB::table('exam_results')->insert([
            'session_id' => $sid, 'scores' => json_encode(['TWK' => 145, 'TIU' => 175, 'TKP' => 224]),
            'total' => 544, 'passed' => true, 'per_topic' => '{}',
        ]);
        DB::table('exam_sessions')->where('id', $sid)->update(['status' => 'submitted', 'submitted_at' => now()]);

        $this->get(route('exam.result', $sid))->assertInertia(fn (Assert $page) => $page->where('wrongCount', 3));
        $this->get(route('exam.retry', $sid))->assertInertia(fn (Assert $page) => $page
            ->component('practice/show')
            ->where('topic', null)
            ->where('retry.session', $sid)
            ->has('questions', 3)
            ->where('questions.0.id', $ids[0])
            ->where('questions.1.id', $ids[1])
            ->where('questions.2.id', $tkp)
            ->missing('questions.0.options.0.weight'));

        $answers = array_map(fn ($q) => ['question_id' => $q, 'option_id' => $best($q)], [$ids[0], $ids[1], $tkp]);
        $response = $this->post(route('exam.retry.store', $sid), ['answers' => $answers]);
        $batch = DB::table('practice_answers')->where('user_id', $user->id)->value('batch_id');
        $response->assertRedirect(route('practice.result', $batch));
        $this->get(route('practice.result', $batch))->assertInertia(fn (Assert $page) => $page
            ->where('score', 15)->where('max', 15)->where('topic', null));

        // Questions outside this try-out would hand out keys the user has not earned.
        $this->post(route('exam.retry.store', $sid), ['answers' => [['question_id' => 999999, 'option_id' => null]]])
            ->assertStatus(422);
        $this->actingAs(User::factory()->create())->get(route('exam.retry', $sid))->assertNotFound();
    }

    public function test_result_waits_for_submit_then_shows_scores(): void
    {
        $user = $this->userWithQuota(1);
        $this->actingAs($user)->post(route('tryouts.start', $this->package));
        $sid = DB::table('exam_sessions')->where('user_id', $user->id)->value('id');

        $this->get(route('exam.result', $sid))->assertRedirect(route('exam.show', $sid));

        // What the Go engine writes on submit.
        DB::table('exam_results')->insert([
            'session_id' => $sid, 'scores' => json_encode(['TWK' => 70, 'TIU' => 85, 'TKP' => 160]),
            'total' => 315, 'passed' => false, 'per_topic' => '{}',
        ]);
        DB::table('exam_sessions')->where('id', $sid)->update(['status' => 'submitted', 'submitted_at' => now()]);

        $this->get(route('exam.show', $sid))->assertRedirect(route('exam.result', $sid));
        $this->get(route('exam.result', $sid))->assertInertia(fn (Assert $page) => $page
            ->component('exam-result')
            ->where('total', 315)
            ->where('passed', false)
            ->where('passingGrade.TKP', 166)
            ->where('sections', ['TWK', 'TIU', 'TKP']));
        $this->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
            ->where('activeSessionId', null)
            ->has('history', 1));
        $this->get(route('history.index'))->assertInertia(fn (Assert $page) => $page
            ->component('history/index')
            ->has('attempts.data', 1)->where('attempts.data.0.scores.TKP', 160)
            ->where('stats.taken', 1)->where('stats.passed', 0));
        $this->actingAs(User::factory()->create())->get(route('history.index'))
            ->assertInertia(fn (Assert $page) => $page->where('attempts.total', 0)->where('stats.taken', 0));
    }

    public function test_dashboard_summarises_attempts_weak_topics_and_the_next_event(): void
    {
        $user = User::factory()->create();
        [$twk, $tiu] = [
            DB::table('topics')->where('type', 'TWK')->value('id'),
            DB::table('topics')->where('type', 'TIU')->value('id'),
        ];
        foreach ([[300, false, 20, 50], [320, true, 40, 30]] as $i => [$total, $passed, $twkScore, $tiuScore]) {
            $sid = "01SESSION$i";
            DB::table('exam_sessions')->insert([
                'id' => $sid, 'user_id' => $user->id, 'package_id' => $this->package, 'status' => 'submitted',
                'deadline_at' => now(), 'submitted_at' => now()->addMinutes($i), 'option_seed' => 1,
            ]);
            DB::table('exam_results')->insert([
                'session_id' => $sid, 'scores' => json_encode(['TWK' => $twkScore, 'TIU' => $tiuScore, 'TKP' => 0]),
                'total' => $total, 'passed' => $passed, 'per_topic' => json_encode([
                    $twk => ['score' => $twkScore, 'max' => 100, 'answered' => 20],
                    $tiu => ['score' => $tiuScore, 'max' => 100, 'answered' => 20],
                ]),
            ]);
        }
        DB::table('events')->insert([
            'package_id' => $this->package, 'name' => 'Akbar', 'opens_at' => now()->addDay(),
            'closes_at' => now()->addDays(2), 'review_opens_at' => now()->addDays(3),
        ]);

        $this->actingAs($user)->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
            ->where('stats.taken', 2)
            ->where('stats.best', 320)
            ->where('stats.average', 310)
            ->where('stats.passed', 1)
            // TWK scored 60/200, TIU 80/200: TWK is the weakest.
            ->has('weakTopics', 2)
            ->where('weakTopics.0.id', $twk)
            ->where('weakTopics.0.score', 60)
            ->where('weakTopics.0.session_id', '01SESSION1')
            ->where('history.0.scores.TWK', 40)
            ->where('history.0.passing_grade.TKP', 166)
            ->where('nextEvent.name', 'Akbar'));
    }
}
