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
        $options = DB::table('question_options')->whereIn('question_id', $ids)->orderBy('label')
            ->get(['id', 'question_id', 'label', 'body'])->groupBy('question_id');

        return Inertia::render('practice/show', [
            'topic' => $row,
            // Weights and pembahasan stay on the server until the round is submitted.
            'questions' => DB::table('questions')->whereIn('id', $ids)->get(['id', 'body'])
                ->map(fn ($q) => [
                    'id' => $q->id,
                    'body' => json_decode($q->body, true),
                    'options' => $options[$q->id]->map(fn ($o) => [
                        'id' => $o->id, 'label' => $o->label, 'body' => json_decode($o->body, true),
                    ])->values(),
                ])->shuffle()->values(),
        ]);
    }

    public function store(Request $request, int $topic): RedirectResponse
    {
        $data = $request->validate([
            'answers' => ['required', 'array', 'min:1', 'max:'.self::SIZE],
            'answers.*.question_id' => ['required', 'integer', 'distinct'],
            'answers.*.option_id' => ['nullable', 'integer'],
        ]);
        $ids = array_column($data['answers'], 'question_id');

        // Only questions this topic's practice could have served: anything else would hand out locked keys.
        $allowed = QuestionAccess::practicable()->where('q.topic_id', $topic)->whereIn('q.id', $ids)->count();
        abort_unless($allowed === count($ids), 422, 'Soal tidak termasuk latihan topik ini.');

        $weights = DB::table('question_options')->whereIn('question_id', $ids)
            ->get(['id', 'question_id', 'weight'])->keyBy('id');
        $batch = (string) Str::ulid();

        DB::table('practice_answers')->insert(array_map(function ($a) use ($weights, $batch, $request) {
            $option = $weights[$a['option_id'] ?? 0] ?? null;
            // An option from another question counts as no answer.
            $valid = $option && (int) $option->question_id === (int) $a['question_id'];

            return [
                'batch_id' => $batch,
                'user_id' => $request->user()->id,
                'question_id' => $a['question_id'],
                'option_id' => $valid ? $option->id : null,
                'weight' => $valid ? $option->weight : 0,
            ];
        }, $data['answers']));

        return to_route('practice.result', $batch);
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
        $topic = DB::table('questions as q')->join('topics as t', 't.id', '=', 'q.topic_id')
            ->where('q.id', $ids[0])->first(['t.id', 't.type', 't.name']);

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
