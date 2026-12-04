<?php

use App\Support\Rankings;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('rankings:compute {event? : Event id; default: every live event}', function (?int $event = null) {
    foreach ($event ? [$event] : Rankings::liveEventIds() as $id) {
        $this->info("event {$id}: ".Rankings::compute($id).' ranked');
    }
})->purpose('Recompute try-out akbar rankings');

// PRD: rankings refresh every 5 minutes during an event; pages poll instead of using websockets.
Schedule::command('rankings:compute')->everyFiveMinutes()->withoutOverlapping();
