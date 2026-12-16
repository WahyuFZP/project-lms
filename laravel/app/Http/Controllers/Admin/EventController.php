<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/** Try-out akbar schedule. Times are typed in WIB. */
class EventController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('admin/events', [
            'events' => DB::table('events as e')->join('exam_packages as p', 'p.id', '=', 'e.package_id')
                ->orderByDesc('e.opens_at')
                ->get(['e.id', 'e.name', 'e.opens_at', 'e.closes_at', 'e.review_opens_at', 'e.reminded_at', 'p.name as package',
                    DB::raw('(SELECT COUNT(*) FROM exam_sessions s WHERE s.package_id = e.package_id) AS sessions')]),
            // A package can host one event, and one already used for practice would leak its questions.
            'packages' => DB::table('exam_packages as p')->join('blueprints as b', 'b.id', '=', 'p.blueprint_id')
                ->whereNotExists(fn ($q) => $q->from('events')->whereColumn('events.package_id', 'p.id'))
                ->whereNotExists(fn ($q) => $q->from('exam_sessions')->whereColumn('exam_sessions.package_id', 'p.id'))
                ->orderBy('p.name')->get(['p.id', 'p.name', 'b.duration_sec']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'package_id' => ['required', 'integer'],
            'name' => ['required', 'string', 'max:255'],
            'opens_at' => ['required', 'date'],
            'closes_at' => ['required', 'date'],
        ]);
        $opens = Date::parse($data['opens_at'], 'Asia/Jakarta')->utc();
        $closes = Date::parse($data['closes_at'], 'Asia/Jakarta')->utc();
        if ($opens->isPast()) {
            throw ValidationException::withMessages(['opens_at' => 'Waktu buka harus di masa depan.']);
        }
        if ($closes->lte($opens)) {
            throw ValidationException::withMessages(['closes_at' => 'Waktu tutup harus setelah waktu buka.']);
        }

        DB::transaction(function () use ($data, $opens, $closes) {
            $package = DB::table('exam_packages as p')->join('blueprints as b', 'b.id', '=', 'p.blueprint_id')
                ->where('p.id', $data['package_id'])
                ->whereNotExists(fn ($q) => $q->from('events')->whereColumn('events.package_id', 'p.id'))
                ->whereNotExists(fn ($q) => $q->from('exam_sessions')->whereColumn('exam_sessions.package_id', 'p.id'))
                ->lockForUpdate()->first(['p.id', 'b.duration_sec']);
            if (! $package) {
                throw ValidationException::withMessages(['package_id' => 'Paket sudah dipakai atau tidak ada.']);
            }
            DB::table('events')->insert([
                'package_id' => $package->id, 'name' => $data['name'], 'opens_at' => $opens, 'closes_at' => $closes,
                // Keys stay hidden until the last possible attempt (started right before closing) has ended.
                'review_opens_at' => $closes->addSeconds($package->duration_sec),
            ]);
        });
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Jadwal try-out akbar disimpan.']);

        return back();
    }

    public function destroy(int $event): RedirectResponse
    {
        $row = DB::table('events')->where('id', $event)->first();
        abort_unless($row, 404);
        if (DB::table('exam_sessions')->where('package_id', $row->package_id)->exists()) {
            throw ValidationException::withMessages(['event' => 'Event yang sudah dikerjakan peserta tidak bisa dihapus.']);
        }
        DB::table('events')->where('id', $event)->delete();
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Jadwal try-out akbar dihapus.']);

        return back();
    }
}
