<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/** shortcut: create and delete only; to fix a typo, delete and post again. Add editing if admins ask for it. */
class AnnouncementController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('admin/announcements', [
            'announcements' => DB::table('announcements')->orderByDesc('published_at')->limit(50)
                ->get(['id', 'title', 'body', 'published_at']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'body' => ['required', 'string', 'max:2000'],
            'published_at' => ['nullable', 'date'],
        ]);
        DB::table('announcements')->insert([
            ...$data,
            // The admin types the time in WIB; empty means now.
            'published_at' => isset($data['published_at']) ? Carbon::parse($data['published_at'], 'Asia/Jakarta')->utc() : now(),
            'created_by' => $request->user()->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Pengumuman disimpan.']);

        return back();
    }

    public function destroy(int $announcement): RedirectResponse
    {
        DB::table('announcements')->where('id', $announcement)->delete();
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Pengumuman dihapus.']);

        return back();
    }
}
