<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Support\ExamToken;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class TryoutController extends Controller
{
    public function index(Request $request): Response
    {
        $userId = $request->user()->id;
        $activeId = $this->activeSessionId($userId);

        return Inertia::render('dashboard', [
            'packages' => DB::select('
                SELECT p.id, p.name, b.duration_sec, p.formation_id IS NOT NULL AS skb,
                       (SELECT code FROM formations f WHERE f.id = p.formation_id) AS formation_code,
                       (SELECT COUNT(*) FROM package_questions pq WHERE pq.package_id = p.id) AS question_count,
                       e.id AS event_id, e.opens_at, e.closes_at,
                       e.id IS NULL OR (now() >= e.opens_at AND now() < e.closes_at) AS startable,
                       COUNT(r.session_id) AS attempts, MAX(r.total) AS best,
                       COALESCE(BOOL_OR(r.passed), false) AS ever_passed
                FROM exam_packages p
                JOIN blueprints b ON b.id = p.blueprint_id
                LEFT JOIN events e ON e.package_id = p.id
                LEFT JOIN exam_sessions s ON s.package_id = p.id AND s.user_id = ?
                LEFT JOIN exam_results r ON r.session_id = s.id
                -- SKB packages only for the formation the participant targets.
                WHERE p.formation_id IS NULL OR p.formation_id = ?
                GROUP BY p.id, b.duration_sec, e.id ORDER BY e.id IS NULL, p.formation_id IS NOT NULL, p.id', [$userId, $request->user()->target_formation_id]),
            'attemptsLeft' => (int) DB::table('entitlements')
                ->where('user_id', $userId)->where('expires_at', '>', now())->sum('attempts_left'),
            'activeSessionId' => $activeId,
            'active' => $activeId ? DB::selectOne('
                SELECT p.name, s.deadline_at,
                       (SELECT COUNT(*) FROM exam_answers a WHERE a.session_id = s.id AND a.option_id IS NOT NULL) AS answered,
                       (SELECT COUNT(*) FROM package_questions pq WHERE pq.package_id = p.id) AS total
                FROM exam_sessions s JOIN exam_packages p ON p.id = s.package_id WHERE s.id = ?', [$activeId]) : null,
            'history' => array_map(fn ($h) => [
                ...(array) $h,
                'scores' => json_decode($h->scores, true),
                'passing_grade' => json_decode($h->passing_grade, true),
            ], DB::select('
                SELECT s.id, p.name, s.submitted_at, r.total, r.passed, r.scores, b.passing_grade, p.formation_id IS NOT NULL AS skb
                FROM exam_sessions s
                JOIN exam_packages p ON p.id = s.package_id
                JOIN blueprints b ON b.id = p.blueprint_id
                JOIN exam_results r ON r.session_id = s.id
                WHERE s.user_id = ? ORDER BY s.submitted_at DESC LIMIT 10', [$userId])),
            'stats' => self::stats($userId),
            // Lowest share of points over all finished attempts; links to the newest attempt with that topic.
            'weakTopics' => self::weakTopics($userId),
            'nextEvent' => DB::selectOne('
                SELECT package_id, name, opens_at, closes_at FROM events
                WHERE closes_at > now() ORDER BY opens_at LIMIT 1'),
            'announcements' => DB::table('announcements')->where('published_at', '<=', now())
                ->orderByDesc('published_at')->limit(3)->get(['id', 'title', 'body', 'published_at']),
            'study' => self::study($userId),
            'formation' => self::formation($request->user()->target_formation_id, $userId),
            'leaderboard' => self::leaderboard($userId),
        ]);
    }

    /** Every finished try-out, newest first, a page at a time. */
    public function history(Request $request): Response
    {
        $userId = $request->user()->id;

        return Inertia::render('history/index', [
            'attempts' => DB::table('exam_sessions as s')
                ->join('exam_packages as p', 'p.id', '=', 's.package_id')
                ->join('exam_results as r', 'r.session_id', '=', 's.id')
                ->where('s.user_id', $userId)
                ->orderByDesc('s.submitted_at')
                ->select('s.id', 'p.name', 's.submitted_at', 'r.total', 'r.passed', 'r.scores', DB::raw('p.formation_id IS NOT NULL AS skb'))
                ->paginate(10)
                ->through(fn ($a) => [...(array) $a, 'scores' => json_decode($a->scores, true)]),
            'stats' => self::stats($userId),
        ]);
    }

    /** SKD only; SKB has another scale. */
    private static function stats(int $userId): object
    {
        return DB::selectOne('
            SELECT COUNT(*) AS taken, MAX(r.total) AS best, ROUND(AVG(r.total))::int AS average,
                   COUNT(*) FILTER (WHERE r.passed) AS passed
            FROM exam_results r JOIN exam_sessions s ON s.id = r.session_id
            JOIN exam_packages p ON p.id = s.package_id
            WHERE s.user_id = ? AND p.formation_id IS NULL', [$userId]);
    }

    /** Topics by share of points earned across all submitted try-outs, weakest first. */
    public static function weakTopics(int $userId, int $limit = 3): array
    {
        return DB::select("
            SELECT t.id, t.type, t.name,
                   SUM((j.v->>'score')::int) AS score, SUM((j.v->>'max')::int) AS max,
                   (ARRAY_AGG(s.id ORDER BY s.submitted_at DESC))[1] AS session_id
            FROM exam_results r
            JOIN exam_sessions s ON s.id = r.session_id
            CROSS JOIN LATERAL jsonb_each(r.per_topic) AS j(topic_id, v)
            JOIN topics t ON t.id = j.topic_id::bigint
            WHERE s.user_id = ?
            GROUP BY t.id
            HAVING SUM((j.v->>'max')::int) > 0
            ORDER BY SUM((j.v->>'score')::int)::float / SUM((j.v->>'max')::int), t.id
            LIMIT ?", [$userId, $limit]);
    }

    /** Daily question target and the run of consecutive study days (WIB), from try-out and practice answers. */
    public static function study(int $userId, ?CarbonInterface $now = null): array
    {
        $today = ($now ?? now())->setTimezone('Asia/Jakarta')->startOfDay();
        $days = collect(DB::select("
            SELECT (answered_at AT TIME ZONE 'Asia/Jakarta')::date AS day, COUNT(*) AS answered,
                   COUNT(*) FILTER (WHERE tryout) AS tryout FROM (
                SELECT a.answered_at, true AS tryout FROM exam_answers a JOIN exam_sessions s ON s.id = a.session_id
                WHERE s.user_id = ? AND a.option_id IS NOT NULL
                UNION ALL
                SELECT answered_at, false FROM practice_answers WHERE user_id = ?
            ) x WHERE answered_at >= ? GROUP BY 1", [$userId, $userId, $today->copy()->subDays(60)]))
            ->keyBy('day');

        // A streak survives until the end of today, so it counts back from yesterday when today is still empty.
        $day = $days->has($today->toDateString()) ? $today->copy() : $today->copy()->subDay();
        $streak = 0;
        while ($days->has($day->toDateString())) {
            $streak++;
            $day = $day->subDay();
        }

        $monday = $today->copy()->startOfWeek(CarbonInterface::MONDAY);
        $week = array_map(function (int $i) use ($monday, $days) {
            $date = $monday->copy()->addDays($i)->toDateString();
            $tryout = (int) ($days->get($date)->tryout ?? 0);

            return ['date' => $date, 'tryout' => $tryout, 'practice' => (int) ($days->get($date)->answered ?? 0) - $tryout];
        }, range(0, 6));

        return [
            'date' => $today->toDateString(),
            'today' => (int) ($days->get($today->toDateString())->answered ?? 0),
            'target' => self::DAILY_TARGET,
            'streak' => $streak,
            'week' => $week,
        ];
    }

    // shortcut: one target for everyone; make it a profile setting if users ask to change it.
    private const DAILY_TARGET = 20;

    /** Top eight of the latest try-out akbar that has a national ranking, plus the user's own row. */
    private static function leaderboard(int $userId): ?array
    {
        $event = DB::selectOne('
            SELECT e.id, e.name FROM events e
            WHERE EXISTS (SELECT 1 FROM rankings r WHERE r.event_id = e.id AND r.formation_id IS NULL)
            ORDER BY e.closes_at DESC LIMIT 1');
        if (! $event) {
            return null;
        }

        $board = fn () => DB::table('rankings as r')->join('users as u', 'u.id', '=', 'r.user_id')
            ->where('r.event_id', $event->id)->whereNull('r.formation_id');

        return [
            'event' => $event,
            'top' => $board()->orderBy('r.rank')->orderBy('r.user_id')->limit(8)
                ->get(['r.rank', 'r.total', 'u.name', 'r.user_id', 'u.avatar'])
                ->map(fn ($r) => [
                    'rank' => $r->rank,
                    'total' => $r->total,
                    'name' => RankingController::maskName($r->name),
                    'isMe' => $r->user_id === $userId,
                    'avatar' => User::avatarUrl($r->avatar),
                ]),
            'me' => $board()->where('r.user_id', $userId)->first(['r.rank', 'r.total']),
            'participants' => $board()->count(),
        ];
    }

    /** The user's place in their target formation at the latest try-out akbar they were ranked in. */
    private static function formation(?int $formationId, int $userId): ?array
    {
        if (! $formationId) {
            return null;
        }
        $rank = DB::selectOne('
            SELECT r.rank, r.total, e.id AS event_id, e.name AS event,
                   (SELECT COUNT(*) FROM rankings x WHERE x.event_id = r.event_id AND x.formation_id = r.formation_id) AS participants
            FROM rankings r JOIN events e ON e.id = r.event_id
            WHERE r.user_id = ? AND r.formation_id = ? ORDER BY e.closes_at DESC LIMIT 1', [$userId, $formationId]);

        $f = DB::table('formations')->where('id', $formationId)->first(['code', 'name']);

        return ['code' => $f->code, 'name' => $f->name, 'rank' => $rank];
    }

    public function start(Request $request, int $package): RedirectResponse
    {
        $userId = $request->user()->id;
        abort_unless(DB::table('exam_packages')->where('id', $package)->exists(), 404);

        if ($active = $this->activeSessionId($userId)) {
            Inertia::flash('toast', ['type' => 'info', 'message' => 'Kamu melanjutkan try-out yang belum selesai.']);

            return to_route('exam.show', $active);
        }

        if (DB::table('events')->where('package_id', $package)
            ->whereRaw('NOT (now() >= opens_at AND now() < closes_at)')->exists()) {
            return back()->withErrors(['start' => 'Try-out akbar ini hanya bisa dimulai selama jadwalnya berlangsung.']);
        }

        try {
            $sessionId = DB::transaction(function () use ($userId, $package) {
                // Quota is spent when the attempt starts, not on submit (PRD).
                $entitlement = DB::table('entitlements')
                    ->where('user_id', $userId)->where('attempts_left', '>', 0)->where('expires_at', '>', now())
                    ->orderBy('expires_at')->lockForUpdate()->first();
                if (! $entitlement) {
                    return null;
                }
                DB::table('entitlements')->where('id', $entitlement->id)->decrement('attempts_left');

                $sessionId = (string) Str::ulid();
                DB::insert('
                    INSERT INTO exam_sessions (id, user_id, package_id, deadline_at, option_seed)
                    SELECT ?, ?, p.id, now() + make_interval(secs => b.duration_sec), ?
                    FROM exam_packages p JOIN blueprints b ON b.id = p.blueprint_id WHERE p.id = ?',
                    [$sessionId, $userId, random_int(1, PHP_INT_MAX), $package]);

                return $sessionId;
            });
        } catch (UniqueConstraintViolationException) {
            // A parallel start won the one-active-session race; the quota decrement was rolled back.
            return to_route('exam.show', $this->activeSessionId($userId));
        }

        if (! $sessionId) {
            return back()->withErrors(['start' => 'Kuota try-out kamu habis atau sudah kedaluwarsa.']);
        }
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Try-out dimulai. Waktu sudah berjalan.']);

        return to_route('exam.show', $sessionId);
    }

    public function show(Request $request, string $session): Response|RedirectResponse
    {
        $row = $this->ownedSession($request, $session);
        if ($row->status === 'submitted') {
            return to_route('exam.result', $session);
        }

        return Inertia::render('exam', [
            'sessionId' => $session,
            'packageName' => $row->name,
            'token' => ExamToken::sign($session, $request->user()->id, Carbon::parse($row->deadline_at)),
            'engineUrl' => config('services.exam_engine.url'),
            'watermark' => $request->user()->email,
        ]);
    }

    public function result(Request $request, string $session): Response|RedirectResponse
    {
        $row = $this->ownedSession($request, $session);
        $result = DB::table('exam_results')->where('session_id', $session)->first();
        if (! $result) {
            return to_route('exam.show', $session);
        }

        return Inertia::render('exam-result', [
            'sessionId' => $session,
            'packageName' => $row->name,
            'scores' => json_decode($result->scores, true),
            'passingGrade' => json_decode($row->passing_grade, true),
            // jsonb sorts object keys; the blueprint's sections array keeps the official TWK → TIU → TKP order.
            'sections' => array_column(json_decode($row->sections, true), 'section'),
            'total' => $result->total,
            'passed' => $result->passed,
            'reviewOpensAt' => $row->review_locked ? $row->review_opens_at : null,
            // Count only once keys are open; a locked event must not hint at which answers missed.
            'wrongCount' => $row->review_locked ? null : count(PracticeController::wrongIds($session, $row->package_id)),
        ]);
    }

    public function review(Request $request, string $session): Response|RedirectResponse
    {
        $row = $this->ownedSession($request, $session);
        // Keys and weights leave the server only after the session is scored.
        if ($row->status !== 'submitted') {
            return to_route('exam.show', $session);
        }
        // Try-out akbar: keys stay hidden until the event's review time, so they can't leak to people still taking it.
        if ($row->review_locked) {
            return to_route('exam.result', $session);
        }

        $options = collect(DB::select('
            SELECT o.id, o.question_id, o.label, o.body, o.weight
            FROM question_options o
            JOIN package_questions pq ON pq.question_id = o.question_id
            WHERE pq.package_id = ?
            ORDER BY o.question_id, o.label', [$row->package_id]))
            ->map(fn ($o) => [...(array) $o, 'body' => json_decode($o->body, true)])
            ->groupBy('question_id');

        $saved = DB::table('saved_questions')->where('user_id', $request->user()->id)->pluck('question_id')->flip();
        $questions = array_map(fn ($q) => [
            'saved' => isset($saved[$q->id]),
            'id' => $q->id,
            'number' => $q->position,
            'section' => $q->section,
            'body' => json_decode($q->body, true),
            'explanation' => json_decode($q->explanation ?? 'null', true),
            'chosen' => $q->option_id,
            'flagged' => (bool) $q->flagged,
            'options' => $options[$q->id]->map(fn ($o) => collect($o)->except('question_id'))->values(),
        ], DB::select('
            SELECT pq.position, pq.section, q.id, q.body, q.explanation, a.option_id, a.flagged
            FROM package_questions pq
            JOIN questions q ON q.id = pq.question_id
            LEFT JOIN exam_answers a ON a.question_id = q.id AND a.session_id = ?
            WHERE pq.package_id = ?
            ORDER BY pq.position', [$session, $row->package_id]));

        return Inertia::render('exam-review', [
            'sessionId' => $session,
            'packageName' => $row->name,
            'questions' => $questions,
        ]);
    }

    private function activeSessionId(int $userId): ?string
    {
        return DB::table('exam_sessions')->where('user_id', $userId)->where('status', 'active')->value('id');
    }

    private function ownedSession(Request $request, string $session): object
    {
        $row = DB::table('exam_sessions as s')
            ->join('exam_packages as p', 'p.id', '=', 's.package_id')
            ->join('blueprints as b', 'b.id', '=', 'p.blueprint_id')
            ->leftJoin('events as e', 'e.package_id', '=', 's.package_id')
            ->where('s.id', $session)->where('s.user_id', $request->user()->id)
            ->first(['s.status', 's.deadline_at', 's.package_id', 'p.name', 'b.passing_grade', 'b.sections',
                'e.review_opens_at', DB::raw('COALESCE(now() < e.review_opens_at, false) AS review_locked')]);
        abort_unless($row, 404);

        return $row;
    }
}
