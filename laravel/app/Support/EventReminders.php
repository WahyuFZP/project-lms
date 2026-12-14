<?php

namespace App\Support;

use App\Models\User;
use App\Notifications\EventReminder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;

class EventReminders
{
    /** Queue the H-1 email for every try-out akbar opening within 24 hours. Returns emails queued. */
    public static function send(): int
    {
        // Claim first: an event is marked before anything is queued, so overlapping runs can't both send it.
        $events = DB::select('
            UPDATE events SET reminded_at = now()
            WHERE reminded_at IS NULL AND opens_at > now() AND opens_at <= now() + interval \'24 hours\'
            RETURNING id, name, opens_at, closes_at');

        $queued = 0;
        foreach ($events as $event) {
            $count = 0;
            User::whereNotNull('email_verified_at')->chunkById(500, function ($users) use ($event, &$count) {
                Notification::send($users, new EventReminder($event));
                $count += $users->count();
            });
            Log::info('event reminders queued', ['event' => $event->id, 'count' => $count]);
            $queued += $count;
        }

        return $queued;
    }
}
