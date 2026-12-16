<?php

namespace Tests\Feature;

use App\Http\Controllers\TryoutController;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PracticeTest extends TestCase
{
    use RefreshDatabase;

    private int $topic;

    private int $package;

    protected function setUp(): void
    {
        parent::setUp();
        DB::unprepared(file_get_contents(database_path('sql/seed_skd.sql')));
        $this->package = (int) DB::table('exam_packages')->value('id');
        $this->topic = (int) DB::table('topics')->where('type', 'TWK')->value('id');
    }

    private function topicQuestions(): array
    {
        return DB::table('questions')->where('topic_id', $this->topic)->where('status', 'published')
            ->orderBy('id')->pluck('id')->all();
    }

    private function key(int $question): int
    {
        return (int) DB::table('question_options')->where('question_id', $question)->orderByDesc('weight')->value('id');
    }

    public function test_practice_serves_questions_without_keys(): void
    {
        $this->actingAs(User::factory()->create())->get(route('practice.show', $this->topic))
            ->assertInertia(fn (Assert $page) => $page
                ->component('practice/show')
                ->has('questions', 10)
                ->missing('questions.0.options.0.weight')
                ->missing('questions.0.explanation'));
    }

    public function test_questions_of_a_locked_try_out_akbar_are_left_out(): void
    {
        DB::table('events')->insert([
            'package_id' => $this->package, 'name' => 'Akbar', 'opens_at' => now()->subHour(),
            'closes_at' => now()->addHour(), 'review_opens_at' => now()->addDay(),
        ]);
        $locked = $this->topicQuestions()[0];

        $this->actingAs(User::factory()->create())->get(route('practice.show', $this->topic))
            ->assertInertia(fn (Assert $page) => $page->has('questions', 0));
        $this->post(route('practice.store', $this->topic), [
            'answers' => [['question_id' => $locked, 'option_id' => null]],
        ])->assertStatus(422);
        $this->assertDatabaseCount('practice_answers', 0);
    }

    public function test_submitting_scores_the_round_and_shows_keys(): void
    {
        [$right, $wrong, $blank] = $this->topicQuestions();
        $otherOption = $this->key($right);

        $this->actingAs(User::factory()->create())->post(route('practice.store', $this->topic), ['answers' => [
            ['question_id' => $right, 'option_id' => $this->key($right)],
            ['question_id' => $wrong, 'option_id' => $otherOption], // option of another question: no answer
            ['question_id' => $blank, 'option_id' => null],
        ]])->assertRedirect();

        $batch = DB::table('practice_answers')->value('batch_id');
        $this->get(route('practice.result', $batch))->assertInertia(fn (Assert $page) => $page
            ->component('practice/result')
            ->where('score', 5)
            ->where('max', 15)
            ->where('questions.1.chosen', null)
            ->has('questions.0.options.0.weight')
            ->has('questions.0.explanation'));

        // Someone else's round is not visible.
        $this->actingAs(User::factory()->create())->get(route('practice.result', $batch))->assertNotFound();
    }

    public function test_only_reviewed_questions_can_be_saved(): void
    {
        $user = User::factory()->create();
        $question = $this->topicQuestions()[0];

        $this->actingAs($user)->post(route('saved.store', $question))->assertForbidden();

        DB::table('practice_answers')->insert([
            'batch_id' => '01JABCDEFGHJKMNPQRSTVWXYZ0', 'user_id' => $user->id, 'question_id' => $question, 'weight' => 0,
        ]);
        $this->post(route('saved.store', $question))->assertRedirect();
        $this->post(route('saved.store', $question))->assertRedirect(); // idempotent
        $this->get(route('saved.index'))->assertInertia(fn (Assert $page) => $page
            ->has('questions', 1)
            ->where('questions.0.id', $question)
            ->has('questions.0.options.0.weight'));

        $this->delete(route('saved.destroy', $question))->assertRedirect();
        $this->assertDatabaseCount('saved_questions', 0);
    }

    public function test_streak_counts_consecutive_wib_days(): void
    {
        $user = User::factory()->create();
        $question = $this->topicQuestions()[0];
        $now = now()->parse('2026-12-14 10:00', 'Asia/Jakarta'); // the app's own date class (immutable), like production
        // Yesterday 23:30 WIB is 16:30 UTC: it must count as yesterday, not today.
        foreach (['2026-12-11 09:00', '2026-12-12 20:00', '2026-12-13 23:30'] as $wib) {
            DB::table('practice_answers')->insert([
                'batch_id' => '01JABCDEFGHJKMNPQRSTVWXYZ0', 'user_id' => $user->id, 'question_id' => $question,
                'weight' => 0, 'answered_at' => Carbon::parse($wib, 'Asia/Jakarta')->utc(),
            ]);
        }

        $study = TryoutController::study($user->id, $now);
        $this->assertSame([0, 20, 3], [$study['today'], $study['target'], $study['streak']]);
        // 14 Dec 2026 is a Monday: a new week starts empty, and the day before closes the week with all three days.
        $this->assertSame(['2026-12-14', '2026-12-14'], [$study['date'], $study['week'][0]['date']]);
        $this->assertSame([0, 0, 0, 0, 1, 1, 1], array_column(TryoutController::study($user->id, $now->copy()->subDay())['week'], 'practice'));
        $this->assertSame(0, TryoutController::study($user->id, $now->copy()->addDays(2))['streak']);
    }
}
