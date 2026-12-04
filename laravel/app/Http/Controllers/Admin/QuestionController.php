<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Support\QuestionBank;
use App\Support\QuestionImport;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class QuestionController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'status' => ['nullable', 'in:draft,review,published'],
            'type' => ['nullable', 'in:TWK,TIU,TKP,SKB'],
            'q' => ['nullable', 'string', 'max:100'],
        ]);

        $questions = DB::table('questions as q')
            ->join('topics as t', 't.id', '=', 'q.topic_id')
            ->leftJoin('users as u', 'u.id', '=', 'q.created_by')
            ->when($filters['status'] ?? null, fn ($w, $s) => $w->where('q.status', $s))
            ->when($filters['type'] ?? null, fn ($w, $t) => $w->where('t.type', $t))
            ->when($filters['q'] ?? null, fn ($w, $s) => $w->whereRaw("q.body->>'text' ILIKE ?", ['%'.addcslashes($s, '%_\\').'%']))
            ->orderByDesc('q.id')
            ->select('q.id', 'q.status', 'q.version', 't.type', 't.name as topic', 'u.name as author',
                DB::raw("left(q.body->>'text', 140) AS snippet"))
            ->paginate(25)->withQueryString();

        return Inertia::render('admin/questions/index', [
            'questions' => $questions,
            'filters' => (object) $filters,
            'counts' => DB::table('questions')->selectRaw('status, count(*) AS n')->groupBy('status')->pluck('n', 'status'),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/questions/form', ['question' => null, 'topics' => $this->topics()]);
    }

    public function store(Request $request): RedirectResponse
    {
        $id = QuestionBank::save(null, QuestionBank::validate($request->all()), $request->user());
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Draf soal disimpan.']);

        return to_route('admin.questions.edit', $id);
    }

    public function edit(Request $request, int $question): Response
    {
        $q = DB::table('questions as q')
            ->leftJoin('users as a', 'a.id', '=', 'q.created_by')
            ->leftJoin('users as r', 'r.id', '=', 'q.reviewed_by')
            ->where('q.id', $question)
            ->first(['q.*', 'a.name as author', 'r.name as reviewer']);
        abort_unless($q, 404);

        return Inertia::render('admin/questions/form', [
            'question' => [
                'id' => $q->id,
                'status' => $q->status,
                'version' => $q->version,
                'topic_id' => $q->topic_id,
                'body' => json_decode($q->body, true)['text'] ?? '',
                'explanation' => json_decode($q->explanation ?? 'null', true)['text'] ?? '',
                'review_note' => $q->review_note,
                'author' => $q->author,
                'reviewer' => $q->reviewer,
                'previous_id' => $q->previous_id,
                'canApprove' => $q->status === 'review' && $q->created_by !== $request->user()->id,
                'options' => DB::table('question_options')->where('question_id', $q->id)->orderBy('label')
                    ->get(['body', 'weight'])
                    ->map(fn ($o) => ['body' => json_decode($o->body, true)['text'] ?? '', 'weight' => $o->weight]),
            ],
            'topics' => $this->topics(),
        ]);
    }

    public function update(Request $request, int $question): RedirectResponse
    {
        abort_unless(DB::table('questions')->where('id', $question)->exists(), 404);
        $id = QuestionBank::save($question, QuestionBank::validate($request->all()), $request->user());
        Inertia::flash('toast', ['type' => 'success', 'message' => $id === $question
            ? 'Draf soal disimpan.'
            : 'Soal terbit tidak diubah; perubahanmu disimpan sebagai versi baru (draf).']);

        return to_route('admin.questions.edit', $id);
    }

    public function submit(int $question): RedirectResponse
    {
        return $this->move($question, 'draft', ['status' => 'review', 'review_note' => null], 'Soal dikirim untuk direview.');
    }

    public function approve(Request $request, int $question): RedirectResponse
    {
        // Two-stage review (PRD): the author can't approve their own question.
        $author = DB::table('questions')->where('id', $question)->value('created_by');
        if ($author === $request->user()->id) {
            return back()->withErrors(['review' => 'Soal harus disetujui admin lain, bukan penulisnya.']);
        }

        return $this->move($question, 'review', ['status' => 'published', 'reviewed_by' => $request->user()->id],
            'Soal diterbitkan.');
    }

    public function reject(Request $request, int $question): RedirectResponse
    {
        $data = $request->validate(['note' => ['required', 'string', 'max:2000']], [], ['note' => 'catatan']);

        return $this->move($question, 'review',
            ['status' => 'draft', 'review_note' => $data['note'], 'reviewed_by' => $request->user()->id],
            'Soal dikembalikan ke penulis.');
    }

    public function importForm(): Response
    {
        return Inertia::render('admin/questions/import', ['headers' => QuestionImport::HEADERS]);
    }

    public function upload(Request $request): RedirectResponse
    {
        $request->validate(['file' => ['required', 'file', 'mimes:xlsx', 'max:10240']], [], ['file' => 'file']);
        $result = QuestionImport::fromXlsx($request->file('file')->getRealPath(), $request->user());

        if ($result['errors']) {
            // One key per row so Inertia shows every message, not only the first.
            return back()->withErrors(collect($result['errors'])->take(50)
                ->mapWithKeys(fn ($e, $i) => ["rows.$i" => $e])->all());
        }
        Inertia::flash('toast', ['type' => 'success', 'message' => "{$result['imported']} soal diimpor sebagai draf."]);

        return to_route('admin.questions.index', ['status' => 'draft']);
    }

    private function move(int $id, string $from, array $changes, string $message): RedirectResponse
    {
        abort_unless(DB::table('questions')->where('id', $id)->exists(), 404);
        if (! QuestionBank::transition($id, $from, $changes)) {
            return back()->withErrors(['review' => 'Status soal sudah berubah. Muat ulang halaman.']);
        }
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return to_route('admin.questions.edit', $id);
    }

    private function topics()
    {
        return DB::table('topics')->orderBy('type')->orderBy('name')->get(['id', 'type', 'name']);
    }
}
