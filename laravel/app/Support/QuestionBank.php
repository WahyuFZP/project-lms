<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

/**
 * Authoring rules for the question bank, shared by the admin form and the Excel import.
 * Status flow: draft → review → published, or review → draft (rejected, with a note).
 */
class QuestionBank
{
    public const LABELS = ['A', 'B', 'C', 'D', 'E'];

    /**
     * @param  array{topic_id?: mixed, body?: mixed, explanation?: mixed, weights?: mixed, options?: mixed}  $input
     * @return array{topic_id: int, body: string, explanation: ?string, options: list<array{body: string, weight: int}>}
     *
     * @throws ValidationException
     */
    public static function validate(array $input): array
    {
        $validator = Validator::make($input, [
            'topic_id' => ['required', 'integer', 'exists:topics,id'],
            'body' => ['required', 'string', 'max:5000'],
            'explanation' => ['nullable', 'string', 'max:5000'],
            'options' => ['required', 'array', 'size:5'],
            'options.*.body' => ['required', 'string', 'max:1000'],
            'options.*.weight' => ['required', 'integer', 'between:0,5'],
        ], [], [
            'topic_id' => 'topik',
            'body' => 'teks soal',
            'options.*.body' => 'teks opsi',
            'options.*.weight' => 'bobot opsi',
        ]);

        $validator->after(function ($v) use ($input) {
            if ($v->errors()->isNotEmpty()) {
                return;
            }
            $type = DB::table('topics')->where('id', $input['topic_id'])->value('type');
            $weights = array_map('intval', array_column($input['options'], 'weight'));
            if ($error = self::weightError($type, $weights)) {
                $v->errors()->add('options', $error);
            }
        });

        $data = $validator->validate();
        $data['options'] = array_map(fn ($o) => ['body' => $o['body'], 'weight' => (int) $o['weight']], $data['options']);
        $data['explanation'] ??= null;

        return $data;
    }

    /** TWK/TIU/SKB: one key worth 5, the rest 0. TKP: weights 1–5, each used once. */
    public static function weightError(string $type, array $weights): ?string
    {
        if ($type === 'TKP') {
            $sorted = $weights;
            sort($sorted);

            return $sorted === [1, 2, 3, 4, 5] ? null : 'Bobot opsi TKP harus 1 sampai 5, masing-masing dipakai sekali.';
        }

        $counts = array_count_values($weights);

        return ($counts[5] ?? 0) === 1 && ($counts[0] ?? 0) === 4
            ? null : 'Harus ada tepat satu kunci (bobot 5); opsi lain bobot 0.';
    }

    /**
     * Create a draft, update a draft, or (for a published question) start a new version.
     * Returns the id of the draft that now holds the content.
     */
    public static function save(?int $questionId, array $data, User $by): int
    {
        return DB::transaction(function () use ($questionId, $data, $by) {
            $existing = $questionId
                ? DB::table('questions')->where('id', $questionId)->lockForUpdate()->first()
                : null;

            if ($existing && $existing->status === 'review') {
                throw ValidationException::withMessages(['body' => 'Soal sedang direview. Tolak dulu sebelum mengubahnya.']);
            }

            $fields = [
                'topic_id' => $data['topic_id'],
                'body' => json_encode(['text' => $data['body']]),
                'explanation' => $data['explanation'] === null ? null : json_encode(['text' => $data['explanation']]),
                'updated_at' => now(),
            ];

            if ($existing && $existing->status === 'draft') {
                DB::table('questions')->where('id', $existing->id)->update($fields);
                // Drafts are never in a package or a session, so their options can be replaced outright.
                DB::table('question_options')->where('question_id', $existing->id)->delete();
                $id = $existing->id;
            } else {
                $id = DB::table('questions')->insertGetId($fields + [
                    'status' => 'draft',
                    'version' => $existing ? $existing->version + 1 : 1,
                    'previous_id' => $existing?->id,
                    'created_by' => $by->id,
                    'created_at' => now(),
                ]);
            }

            DB::table('question_options')->insert(array_map(fn ($o, $i) => [
                'question_id' => $id,
                'label' => self::LABELS[$i],
                'body' => json_encode(['text' => $o['body']]),
                'weight' => $o['weight'],
            ], $data['options'], array_keys($data['options'])));

            return $id;
        });
    }

    /** Move a question between statuses; returns false when it is not in the expected status. */
    public static function transition(int $id, string $from, array $changes): bool
    {
        return DB::table('questions')->where('id', $id)->where('status', $from)
            ->update($changes + ['updated_at' => now()]) === 1;
    }
}
