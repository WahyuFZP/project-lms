<?php

namespace App\Support;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/** Which questions a user may see with keys and pembahasan outside a try-out. */
class QuestionAccess
{
    /**
     * Published questions open for topic practice: never one from a try-out akbar whose
     * pembahasan is still locked, so practice can't leak its keys while the event runs.
     */
    public static function practicable(): Builder
    {
        return DB::table('questions as q')
            ->where('q.status', 'published')
            ->whereNotExists(fn ($s) => $s->from('package_questions as pq')
                ->join('events as e', 'e.package_id', '=', 'pq.package_id')
                ->whereColumn('pq.question_id', 'q.id')
                ->whereRaw('now() < e.review_opens_at'));
    }

    /** Questions the user has already seen with their keys: a reviewable try-out or a practice round. */
    public static function reviewedBy(int $userId, int $questionId): bool
    {
        return DB::table('practice_answers')->where('user_id', $userId)->where('question_id', $questionId)->exists()
            || DB::table('exam_sessions as s')
                ->join('package_questions as pq', 'pq.package_id', '=', 's.package_id')
                ->leftJoin('events as e', 'e.package_id', '=', 's.package_id')
                ->where('s.user_id', $userId)->where('s.status', 'submitted')->where('pq.question_id', $questionId)
                ->whereRaw('(e.id IS NULL OR now() >= e.review_opens_at)')
                ->exists();
    }

    /**
     * Questions with every option (weights included) and pembahasan, keyed by id, in the given order.
     *
     * @param  list<int>  $ids
     */
    public static function withKeys(array $ids): Collection
    {
        $options = DB::table('question_options')->whereIn('question_id', $ids)->orderBy('label')
            ->get(['id', 'question_id', 'label', 'body', 'weight'])
            ->map(fn ($o) => [...(array) $o, 'body' => json_decode($o->body, true)])
            ->groupBy('question_id');

        return DB::table('questions as q')->join('topics as t', 't.id', '=', 'q.topic_id')
            ->whereIn('q.id', $ids)->get(['q.id', 'q.body', 'q.explanation', 't.type', 't.name as topic'])
            ->keyBy('id')
            ->map(fn ($q) => [
                'id' => $q->id,
                'section' => $q->type,
                'topic' => $q->topic,
                'body' => json_decode($q->body, true),
                'explanation' => json_decode($q->explanation ?? 'null', true),
                'options' => $options[$q->id]->map(fn ($o) => collect($o)->except('question_id'))->values(),
            ]);
    }
}
