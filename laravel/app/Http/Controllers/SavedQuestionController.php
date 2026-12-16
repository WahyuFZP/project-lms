<?php

namespace App\Http\Controllers;

use App\Support\QuestionAccess;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Arr;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class SavedQuestionController extends Controller
{
    public const SUBTESTS = ['TWK', 'TIU', 'TKP', 'SKB'];

    public function index(Request $request): Response
    {
        $saved = DB::table('saved_questions as sq')
            ->join('questions as q', 'q.id', '=', 'sq.question_id')
            ->join('topics as t', 't.id', '=', 'q.topic_id')
            ->where('sq.user_id', $request->user()->id);
        $subtest = in_array($request->query('subtes'), self::SUBTESTS, true) ? $request->query('subtes') : null;

        // Full questions with keys and explanations are heavy, so they come a page at a time.
        $page = (clone $saved)->when($subtest, fn ($q) => $q->where('t.type', $subtest))
            ->orderByDesc('sq.created_at')->select('sq.question_id')
            ->paginate(10)->withQueryString();
        $ids = $page->pluck('question_id')->all();
        $questions = QuestionAccess::withKeys($ids);

        return Inertia::render('saved/index', [
            'questions' => array_values(array_map(fn ($id, $i) => [
                ...$questions[$id], 'number' => $page->firstItem() + $i, 'chosen' => null, 'saved' => true,
            ], $ids, array_keys($ids))),
            'page' => Arr::only($page->toArray(), ['current_page', 'last_page', 'total', 'from', 'to', 'first_page_url']),
            'counts' => (clone $saved)->groupBy('t.type')->selectRaw('t.type, COUNT(*) AS n')->pluck('n', 'type'),
            'subtest' => $subtest,
        ]);
    }

    public function store(Request $request, int $question): RedirectResponse
    {
        // Saving shows keys later, so only questions the user has already seen reviewed.
        abort_unless(QuestionAccess::reviewedBy($request->user()->id, $question), 403);
        DB::table('saved_questions')->insertOrIgnore(['user_id' => $request->user()->id, 'question_id' => $question]);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Soal disimpan. Buka lagi di menu Soal tersimpan.']);

        return back();
    }

    public function destroy(Request $request, int $question): RedirectResponse
    {
        DB::table('saved_questions')->where('user_id', $request->user()->id)->where('question_id', $question)->delete();
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Soal dihapus dari daftar tersimpan.']);

        return back();
    }
}
