<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use OpenSpout\Reader\XLSX\Reader;

/**
 * Imports an .xlsx sheet into draft questions. All or nothing: one bad row imports none,
 * so writers fix the sheet and upload it again instead of hunting for half-imported rows.
 *
 * Header row (any order, case-insensitive):
 *   tipe, topik, soal, opsi_a … opsi_e, pembahasan, and
 *   kunci (A–E) for TWK/TIU/SKB, or bobot_a … bobot_e (1–5) for TKP.
 */
class QuestionImport
{
    public const MAX_ROWS = 2000;

    public const HEADERS = ['tipe', 'topik', 'soal', 'opsi_a', 'opsi_b', 'opsi_c', 'opsi_d', 'opsi_e',
        'kunci', 'bobot_a', 'bobot_b', 'bobot_c', 'bobot_d', 'bobot_e', 'pembahasan'];

    /** @return array{imported: int, errors: list<string>} */
    public static function fromXlsx(string $path, User $by): array
    {
        $rows = self::readRows($path);
        if ($rows === []) {
            return ['imported' => 0, 'errors' => ['File kosong atau baris judul tidak ditemukan.']];
        }
        if (count($rows) > self::MAX_ROWS) {
            return ['imported' => 0, 'errors' => ['Maksimal '.self::MAX_ROWS.' soal per file.']];
        }

        $topics = DB::table('topics')->get(['id', 'type', 'name'])
            ->keyBy(fn ($t) => $t->type.'|'.mb_strtolower(trim($t->name)));

        $valid = [];
        $errors = [];
        foreach ($rows as $line => $r) {
            $type = strtoupper($r['tipe']);
            $topic = $topics[$type.'|'.mb_strtolower($r['topik'])] ?? null;
            if (! $topic) {
                $errors[] = "Baris {$line}: topik \"{$r['topik']}\" dengan tipe \"{$r['tipe']}\" tidak ada.";

                continue;
            }

            $weights = $type === 'TKP'
                ? array_map(fn ($l) => $r['bobot_'.strtolower($l)], QuestionBank::LABELS)
                : array_map(fn ($l) => strtoupper($r['kunci']) === $l ? 5 : 0, QuestionBank::LABELS);

            try {
                $valid[] = QuestionBank::validate([
                    'topic_id' => $topic->id,
                    'body' => $r['soal'],
                    'explanation' => $r['pembahasan'] === '' ? null : $r['pembahasan'],
                    'options' => array_map(fn ($l, $i) => ['body' => $r['opsi_'.strtolower($l)], 'weight' => $weights[$i]],
                        QuestionBank::LABELS, array_keys(QuestionBank::LABELS)),
                ]);
            } catch (ValidationException $e) {
                $errors[] = "Baris {$line}: ".implode(' ', array_unique($e->validator->errors()->all()));
            }
        }

        if ($errors) {
            return ['imported' => 0, 'errors' => $errors];
        }

        DB::transaction(fn () => array_map(fn ($data) => QuestionBank::save(null, $data, $by), $valid));

        return ['imported' => count($valid), 'errors' => []];
    }

    /** @return array<int, array<string, string>> keyed by spreadsheet line number */
    private static function readRows(string $path): array
    {
        $reader = new Reader;
        $reader->open($path);
        $rows = [];
        $header = null;
        try {
            foreach ($reader->getSheetIterator() as $sheet) {
                foreach ($sheet->getRowIterator() as $i => $row) {
                    $cells = array_map(fn ($v) => trim((string) ($v instanceof \DateTimeInterface ? $v->format('Y-m-d') : $v)), $row->toArray());
                    if ($header === null) {
                        $header = array_map('mb_strtolower', $cells);

                        continue;
                    }
                    if (implode('', $cells) === '') {
                        continue; // blank line
                    }
                    $named = [];
                    foreach (self::HEADERS as $h) {
                        $col = array_search($h, $header, true);
                        $named[$h] = $col === false ? '' : ($cells[$col] ?? '');
                    }
                    $rows[$i] = $named;
                }
                break; // first sheet only
            }
        } finally {
            $reader->close();
        }

        return $rows;
    }
}
