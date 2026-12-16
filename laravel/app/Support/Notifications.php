<?php

namespace App\Support;

use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class Notifications
{
    /** What the header bell lists: a running try-out, the next try-out akbar, then the latest announcements. */
    public static function for(int $userId): array
    {
        $items = [];

        $active = DB::selectOne("
            SELECT s.id, p.name FROM exam_sessions s JOIN exam_packages p ON p.id = s.package_id
            WHERE s.user_id = ? AND s.status = 'active' AND s.deadline_at > now() LIMIT 1", [$userId]);
        if ($active) {
            $items[] = [
                'id' => "exam-{$active->id}",
                'title' => 'Try-out masih berjalan',
                'body' => "{$active->name}. Waktu tetap berjalan walau halaman ditutup.",
                'href' => route('exam.show', $active->id),
            ];
        }

        $event = DB::selectOne('
            SELECT id, name, opens_at, closes_at, now() >= opens_at AS is_open FROM events
            WHERE closes_at > now() ORDER BY opens_at LIMIT 1');
        if ($event) {
            $when = Carbon::parse($event->is_open ? $event->closes_at : $event->opens_at)
                ->setTimezone('Asia/Jakarta')->locale('id')->isoFormat('D MMM YYYY, HH.mm').' WIB';
            $items[] = [
                // The id changes when the event opens, so the same event counts as new again.
                'id' => "event-{$event->id}-".($event->is_open ? 'open' : 'soon'),
                'title' => $event->is_open ? 'Try-out akbar sedang dibuka' : 'Try-out akbar berikutnya',
                'body' => $event->name.($event->is_open ? ', ditutup ' : ', dibuka ').$when,
                'href' => route('dashboard'),
            ];
        }

        // Same three the dashboard prints in full, so every item has somewhere to lead.
        foreach (DB::table('announcements')->where('published_at', '<=', now())
            ->orderByDesc('published_at')->limit(3)->get(['id', 'title', 'body']) as $a) {
            $items[] = [
                'id' => "news-{$a->id}",
                'title' => $a->title,
                'body' => $a->body,
                'href' => route('dashboard').'#announcements',
            ];
        }

        return $items;
    }
}
