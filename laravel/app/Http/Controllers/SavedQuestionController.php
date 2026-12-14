<?php

namespace App\Http\Controllers;

use App\Support\QuestionAccess;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class SavedQuestionController extends Controller
{
    public function index(Request $request): Response
    {
        $ids = DB::table('saved_questions')->where('user_id', $request->user()->id)
            ->orderByDesc('created_at')->pluck('question_id')->all();
        $questions = QuestionAccess::withKeys($ids);

        return Inertia::render('saved/index', [
            'questions' => array_values(array_map(fn ($id, $i) => [
                ...$questions[$id], 'number' => $i + 1, 'chosen' => null, 'saved' => true,
            ], $ids, array_keys($ids))),
        ]);
    }

    public function store(Request $request, int $question): RedirectResponse
    {
        // Saving shows keys later, so only questions the user has already seen reviewed.
        abort_unless(QuestionAccess::reviewedBy($request->user()->id, $question), 403);
        DB::table('saved_questions')->insertOrIgnore(['user_id' => $request->user()->id, 'question_id' => $question]);

        return back();
    }

    public function destroy(Request $request, int $question): RedirectResponse
    {
        DB::table('saved_questions')->where('user_id', $request->user()->id)->where('question_id', $question)->delete();

        return back();
    }
}
