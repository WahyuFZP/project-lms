<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class RankingController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('rankings/index', [
            'events' => DB::select('
                SELECT e.id, e.name, e.opens_at, e.closes_at,
                       (SELECT COUNT(*) FROM rankings r WHERE r.event_id = e.id AND r.formation_id IS NULL) AS participants
                FROM events e WHERE e.opens_at <= now() ORDER BY e.opens_at DESC'),
        ]);
    }

    public function show(Request $request, int $event): Response
    {
        $row = DB::table('events')->where('id', $event)->where('opens_at', '<=', now())->first(['id', 'name', 'closes_at']);
        abort_unless($row, 404);

        $user = $request->user();
        $formation = $request->query('scope') === 'formation' ? $user->target_formation_id : null;
        // Without a target formation the formation tab has nothing to show; fall back to national.
        $scope = $formation ? 'formation' : 'national';

        $board = fn () => DB::table('rankings as r')
            ->join('users as u', 'u.id', '=', 'r.user_id')
            ->where('r.event_id', $event)
            ->when($formation, fn ($q) => $q->where('r.formation_id', $formation), fn ($q) => $q->whereNull('r.formation_id'));

        return Inertia::render('rankings/show', [
            'event' => $row,
            'scope' => $scope,
            'formationName' => $user->target_formation_id
                ? DB::table('formations')->where('id', $user->target_formation_id)->value('name') : null,
            // shortcut: top 100 only, no paging; add cursor paging if participants want to browse further.
            'top' => $board()->orderBy('r.rank')->orderBy('r.user_id')->limit(100)
                ->get(['r.rank', 'r.total', 'u.name', 'r.user_id'])
                ->map(fn ($r) => [
                    'rank' => $r->rank,
                    'total' => $r->total,
                    'name' => self::maskName($r->name),
                    'isMe' => $r->user_id === $user->id,
                ]),
            'me' => $board()->where('r.user_id', $user->id)->first(['r.rank', 'r.total']),
            'participants' => $board()->count(),
            'computedAt' => $board()->max('r.computed_at'),
        ]);
    }

    // UU PDP: other participants see a first name and an initial, never the full name.
    public static function maskName(string $name): string
    {
        $parts = preg_split('/\s+/', trim($name)) ?: [''];

        return count($parts) > 1 ? $parts[0].' '.mb_substr(end($parts), 0, 1).'.' : $parts[0];
    }
}
