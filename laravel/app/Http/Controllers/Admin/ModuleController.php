<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ModuleController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('admin/modules/index', [
            'modules' => DB::table('modules as m')->join('topics as t', 't.id', '=', 'm.topic_id')
                ->orderByRaw("array_position(ARRAY['TWK','TIU','TKP','SKB'], t.type)")->orderBy('t.name')->orderBy('m.sort')
                ->get(['m.id', 'm.title', 'm.video_id', 't.type', 't.name as topic',
                    DB::raw('(SELECT COUNT(*) FROM module_progress p WHERE p.module_id = m.id) AS completions')]),
        ]);
    }

    public function create(): Response
    {
        return $this->form(null);
    }

    public function edit(int $module): Response
    {
        $row = DB::table('modules')->where('id', $module)->first();
        abort_unless($row, 404);

        return $this->form($row);
    }

    public function store(Request $request): RedirectResponse
    {
        DB::table('modules')->insert([...$this->validated($request), 'created_at' => now(), 'updated_at' => now()]);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Modul ditambahkan.']);

        return to_route('admin.modules.index');
    }

    public function update(Request $request, int $module): RedirectResponse
    {
        abort_unless(DB::table('modules')->where('id', $module)->update([...$this->validated($request), 'updated_at' => now()]), 404);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Perubahan modul disimpan.']);

        return to_route('admin.modules.index');
    }

    public function destroy(int $module): RedirectResponse
    {
        DB::table('modules')->where('id', $module)->delete(); // progress rows cascade

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Modul dihapus.']);

        return back();
    }

    private function form(?object $module): Response
    {
        return Inertia::render('admin/modules/form', [
            'module' => $module,
            'topics' => DB::table('topics')
                ->orderByRaw("array_position(ARRAY['TWK','TIU','TKP','SKB'], type)")->orderBy('name')->get(['id', 'type', 'name']),
        ]);
    }

    private function validated(Request $request): array
    {
        $data = $request->validate([
            'topic_id' => ['required', 'integer', 'exists:topics,id'],
            'title' => ['required', 'string', 'max:255'],
            'summary' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string', 'max:20000'],
            'video' => ['nullable', 'string', 'max:255'],
            'sort' => ['nullable', 'integer', 'min:0', 'max:999'],
        ]);
        // Accept a YouTube link or a bare id; store only the 11-character id.
        $video = trim($data['video'] ?? '');
        if ($video !== '' && ! preg_match('~(?:v=|youtu\.be/|embed/|shorts/|^)([A-Za-z0-9_-]{11})(?:[?&#]|$)~', $video, $m)) {
            throw \Illuminate\Validation\ValidationException::withMessages(['video' => 'Tautan YouTube tidak dikenali.']);
        }
        unset($data['video']);

        return [...$data, 'video_id' => $m[1] ?? null, 'sort' => $data['sort'] ?? 0];
    }
}
