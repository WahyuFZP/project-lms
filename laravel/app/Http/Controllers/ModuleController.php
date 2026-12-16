<?php

namespace App\Http\Controllers;

use App\Support\QuestionAccess;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ModuleController extends Controller
{
    public function index(Request $request): Response
    {
        $userId = $request->user()->id;
        $modules = DB::table('modules as m')->join('topics as t', 't.id', '=', 'm.topic_id')
            ->leftJoin('module_progress as p', fn ($j) => $j->on('p.module_id', '=', 'm.id')->where('p.user_id', $userId))
            ->orderByRaw("array_position(ARRAY['TWK','TIU','TKP','SKB'], t.type)")->orderBy('t.name')->orderBy('m.sort')->orderBy('m.id')
            ->get(['m.id', 'm.title', 'm.summary', 'm.video_id', 't.id as topic_id', 't.type', 't.name as topic', DB::raw('p.completed_at IS NOT NULL AS done')]);

        return Inertia::render('modules/index', [
            'modules' => $modules,
            'recommended' => self::recommend($modules, $userId),
        ]);
    }

    public function show(Request $request, int $module): Response
    {
        $row = DB::table('modules as m')->join('topics as t', 't.id', '=', 'm.topic_id')->where('m.id', $module)
            ->first(['m.id', 'm.title', 'm.summary', 'm.body', 'm.video_id', 't.id as topic_id', 't.type', 't.name as topic']);
        abort_unless($row, 404);

        return Inertia::render('modules/show', [
            'module' => $row,
            'done' => DB::table('module_progress')->where(['user_id' => $request->user()->id, 'module_id' => $module])->exists(),
            // Quiz length = one practice round, capped by what the topic actually has.
            'quiz' => min(10, QuestionAccess::practicable()->where('q.topic_id', $row->topic_id)->count()),
            'next' => DB::table('modules')->where('topic_id', $row->topic_id)->where('id', '!=', $module)
                ->orderBy('sort')->orderBy('id')->get(['id', 'title']),
        ]);
    }

    public function complete(Request $request, int $module): RedirectResponse
    {
        abort_unless(DB::table('modules')->where('id', $module)->exists(), 404);
        DB::table('module_progress')->insertOrIgnore(['user_id' => $request->user()->id, 'module_id' => $module, 'completed_at' => now()]);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Modul ditandai selesai.']);

        return back();
    }

    public function undo(Request $request, int $module): RedirectResponse
    {
        DB::table('module_progress')->where(['user_id' => $request->user()->id, 'module_id' => $module])->delete();
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Tanda selesai dibatalkan.']);

        return back();
    }

    /** First unfinished module of the weakest topic that still has one; without try-out results, the first unfinished module. */
    private static function recommend($modules, int $userId): ?array
    {
        $open = $modules->where('done', false);
        foreach (TryoutController::weakTopics($userId, 100) as $t) {
            if ($m = $open->firstWhere('topic_id', $t->id)) {
                return ['id' => $m->id, 'reason' => 'weak', 'pct' => (int) round($t->score / $t->max * 100)];
            }
        }
        $m = $open->first();

        return $m ? ['id' => $m->id, 'reason' => 'next', 'pct' => null] : null;
    }
}
