<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

class Rankings
{
    /**
     * Recompute national and per-formation rankings of one event. Returns ranked participants.
     *
     * Only each participant's FIRST attempt inside the event window counts (PRD); while that attempt
     * is still running the participant is simply not ranked yet, a later attempt never replaces it.
     * Tie-breaker: total, then TKP, TIU, TWK (common CAT BKN practice; still to be confirmed with BKN).
     */
    public static function compute(int $eventId): int
    {
        return DB::transaction(function () use ($eventId) {
            DB::delete('DELETE FROM rankings WHERE event_id = ?', [$eventId]);

            DB::insert("
                WITH first_attempt AS (
                    SELECT DISTINCT ON (s.user_id) s.id, s.user_id
                    FROM events e
                    JOIN exam_sessions s ON s.package_id = e.package_id
                        AND s.started_at >= e.opens_at AND s.started_at < e.closes_at
                    WHERE e.id = ?
                    ORDER BY s.user_id, s.started_at
                ), scored AS (
                    SELECT f.user_id, u.target_formation_id, r.total,
                           (r.scores->>'TKP')::int AS tkp, (r.scores->>'TIU')::int AS tiu, (r.scores->>'TWK')::int AS twk
                    FROM first_attempt f
                    JOIN exam_results r ON r.session_id = f.id
                    JOIN users u ON u.id = f.user_id
                )
                INSERT INTO rankings (event_id, formation_id, user_id, rank, total, computed_at)
                SELECT ?::bigint, NULL::bigint, user_id,
                       RANK() OVER (ORDER BY total DESC, tkp DESC NULLS LAST, tiu DESC NULLS LAST, twk DESC NULLS LAST),
                       total, now()
                FROM scored
                UNION ALL
                SELECT ?::bigint, target_formation_id, user_id,
                       RANK() OVER (PARTITION BY target_formation_id
                                    ORDER BY total DESC, tkp DESC NULLS LAST, tiu DESC NULLS LAST, twk DESC NULLS LAST),
                       total, now()
                FROM scored WHERE target_formation_id IS NOT NULL", [$eventId, $eventId, $eventId]);

            return DB::table('rankings')->where('event_id', $eventId)->whereNull('formation_id')->count();
        });
    }

    /**
     * Events whose results can still change: open, or closed less than one exam duration (+15 min) ago.
     *
     * @return list<int>
     */
    public static function liveEventIds(): array
    {
        return DB::table('events as e')
            ->join('exam_packages as p', 'p.id', '=', 'e.package_id')
            ->join('blueprints as b', 'b.id', '=', 'p.blueprint_id')
            ->where('e.opens_at', '<=', now())
            ->whereRaw("now() < e.closes_at + make_interval(secs => b.duration_sec) + interval '15 minutes'")
            ->pluck('e.id')->all();
    }
}
