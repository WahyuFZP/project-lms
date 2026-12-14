<?php

namespace App\Http\Controllers;

use App\Support\QuestionAccess;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

/** Topic practice: 10 random questions, no quota, no timer, keys shown right after submit. */
class PracticeController extends Controller
{
    private const SIZE = 10;

    public function index(): Response
    {
        return Inertia::render('practice/index', [
            'topics' => QuestionAccess::practicable()
                ->join('topics as t', 't.id', '=', 'q.topic_id')
                ->groupBy('t.id', 't.type', 't.name')
                ->orderByRaw("array_position(ARRAY['TWK','TIU','TKP','SKB'], t.type)")->orderBy('t.name')
                ->get(['t.id', 't.type', 't.name', DB::raw('COUNT(*) AS questions')]),
        ]);
    }

    public function show(int $topic): Response
    {
        $row = DB::table('topics')->where('id', $topic)->first(['id', 'type', 'name']);
        abort_unless($row, 404);

        $ids = QuestionAccess::practicable()->where('q.topic_id', $topic)
            ->inRandomOrder()->limit(self::SIZE)->pluck('q.id')->all();

        return Inertia::render('practice/show', [
            'topic' => $row,
            'questions' => self::withoutKeys($ids)->shuffle()->values(),
        ]);
    }

    /** Redo only the questions of a finished try-out that did not earn full points. */
    public function retry(Request $request, string $session): Response|RedirectResponse
    {
        $row = self::reviewableSession($request, $session);
        if (! $row) {
            return to_route('exam.result', $session);
        }

        return Inertia::render('practice/show', [
            'topic' => null,
            'retry' => ['session' => $session, 'package' => $row->name],
            'questions' => self::withoutKeys(self::wrongIds($session, $row->package_id))->values(),
        ]);
    }

    public function retryStore(Request $request, string $session): RedirectResponse
    {
        $row = self::reviewableSession($request, $session);
        abort_unless($row, 404);
        $data = self::validateAnswers($request, 200);
        $ids = array_column($data['answers'], 'question_id');

        // Only this try-out's questions: its keys are already open to the user, nothing else is.
        $allowed = DB::table('package_questions')->where('package_id', $row->package_id)->whereIn('question_id', $ids)->count();
        abort_unless($allowed === count($ids), 422, 'Soal tidak termasuk try-out ini.');

        return to_route('practice.result', self::record($request->user()->id, $data['answers']));
    }

    /**
     * Questions in the session that were left blank or answered below their best option.
     * Covers TKP too, where every option scores but only one gives full points.
     *
     * @return list<int>
     */
    public static function wrongIds(string $session, int $packageId): array
    {
        return array_map(fn ($r) => $r->question_id, DB::select('
            SELECT pq.question_id
            FROM package_questions pq
            LEFT JOIN exam_answers a ON a.session_id = ? AND a.question_id = pq.question_id
            LEFT JOIN question_options o ON o.id = a.option_id
            WHERE pq.package_id = ?
              AND COALESCE(o.weight, 0) < (SELECT MAX(m.weight) FROM question_options m WHERE m.question_id = pq.question_id)
            ORDER BY pq.position', [$session, $packageId]));
    }

    /** The user's scored session, or null while its pembahasan is still locked (try-out akbar). */
    private static function reviewableSession(Request $request, string $session): ?object
    {
        $row = DB::table('exam_sessions as s')
            ->join('exam_packages as p', 'p.id', '=', 's.package_id')
            ->leftJoin('events as e', 'e.package_id', '=', 's.package_id')
            ->where('s.id', $session)->where('s.user_id', $request->user()->id)
            ->first(['s.status', 's.package_id', 'p.name', DB::raw('COALESCE(now() < e.review_opens_at, false) AS review_locked')]);
        abort_unless($row, 404);

        return $row->status === 'submitted' && ! $row->review_locked ? $row : null;
    }

    /**
     * Questions with their options but no weights or pembahasan: those stay on the server until submit.
     *
     * @param  list<int>  $ids
     */
    private static function withoutKeys(array $ids): \Illuminate\Support\Collection
    {
        $options = DB::table('question_options')->whereIn('question_id', $ids)->orderBy('label')
            ->get(['id', 'question_id', 'label', 'body'])->groupBy('question_id');
        $questions = DB::table('questions')->whereIn('id', $ids)->get(['id', 'body'])->keyBy('id');

        // Keeps the order of $ids, so a retry follows the try-out's numbering.
        return collect($ids)->map(fn ($id) => [
            'id' => $id,
            'body' => json_decode($questions[$id]->body, true),
            'options' => $options[$id]->map(fn ($o) => [
                'id' => $o->id, 'label' => $o->label, 'body' => json_decode($o->body, true),
            ])->values(),
        ]);
    }

    public function store(Request $request, int $topic): RedirectResponse
    {
        $data = self::validateAnswers($request, self::SIZE);
        $ids = array_column($data['answers'], 'question_id');

        // Only questions this topic's practice could have served: anything else would hand out locked keys.
        $allowed = QuestionAccess::practicable()->where('q.topic_id', $topic)->whereIn('q.id', $ids)->count();
        abort_unless($allowed === count($ids), 422, 'Soal tidak termasuk latihan topik ini.');

        return to_route('practice.result', self::record($request->user()->id, $data['answers']));
    }

    /** @return array{answers: list<array{question_id: int, option_id: ?int}>} */
    private static function validateAnswers(Request $request, int $max): array
    {
        return $request->validate([
            'answers' => ['required', 'array', 'min:1', 'max:'.$max],
            'answers.*.question_id' => ['required', 'integer', 'distinct'],
            'answers.*.option_id' => ['nullable', 'integer'],
        ]);
    }

    /**
     * Scores the answers server-side and stores them as one practice batch.
     *
     * @param  list<array{question_id: int, option_id: ?int}>  $answers
     */
    private static function record(int $userId, array $answers): string
    {
        $ids = array_column($answers, 'question_id');
        $weights = DB::table('question_options')->whereIn('question_id', $ids)
            ->get(['id', 'question_id', 'weight'])->keyBy('id');
        $batch = (string) Str::ulid();

        DB::table('practice_answers')->insert(array_map(function ($a) use ($weights, $batch, $userId) {
            $option = $weights[$a['option_id'] ?? 0] ?? null;
            // An option from another question counts as no answer.
            $valid = $option && (int) $option->question_id === (int) $a['question_id'];

            return [
                'batch_id' => $batch,
                'user_id' => $userId,
                'question_id' => $a['question_id'],
                'option_id' => $valid ? $option->id : null,
                'weight' => $valid ? $option->weight : 0,
            ];
        }, $answers));

        return $batch;
    }

    public function result(Request $request, string $batch): Response
    {
        $userId = $request->user()->id;
        $answers = DB::table('practice_answers')->where('batch_id', $batch)->where('user_id', $userId)
            ->orderBy('id')->get(['question_id', 'option_id', 'weight']);
        abort_if($answers->isEmpty(), 404);

        $ids = $answers->pluck('question_id')->all();
        $questions = QuestionAccess::withKeys($ids);
        $saved = DB::table('saved_questions')->where('user_id', $userId)->whereIn('question_id', $ids)
            ->pluck('question_id')->flip();
        $topics = DB::table('questions as q')->join('topics as t', 't.id', '=', 'q.topic_id')
            ->whereIn('q.id', $ids)->distinct()->get(['t.id', 't.type', 't.name']);
        // A retry of try-out mistakes mixes topics; then there is no single topic to name or repeat.
        $topic = $topics->count() === 1 ? $topics->first() : null;

        return Inertia::render('practice/result', [
            'topic' => $topic,
            'score' => $answers->sum('weight'),
            'max' => count($ids) * 5,
            'questions' => $answers->values()->map(fn ($a, $i) => [
                ...$questions[$a->question_id],
                'number' => $i + 1,
                'chosen' => $a->option_id,
                'saved' => isset($saved[$a->question_id]),
            ]),
        ]);
    }
}
