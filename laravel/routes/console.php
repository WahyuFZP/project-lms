<?php

use App\Support\EventReminders;
use App\Support\Rankings;
use App\Support\SkbPackages;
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

// shortcut: the admin builds SKB packages from the CLI until the admin screens of PRD 3.6 exist.
Artisan::command('skb:package {formation : Formation code, e.g. PK} {--count=100} {--minutes=90}', function (string $formation) {
    try {
        $id = SkbPackages::build($formation, (int) $this->option('count'), (int) $this->option('minutes'));
    } catch (RuntimeException $e) {
        $this->error($e->getMessage());

        return 1;
    }
    $this->info("Paket SKB {$id} dibuat.");
})->purpose('Build an SKB try-out package from the published SKB questions of a formation');

// PRD: rankings refresh every 5 minutes during an event; pages poll instead of using websockets.
Schedule::command('rankings:compute')->everyFiveMinutes()->withoutOverlapping();

Artisan::command('events:remind', function () {
    $this->info(EventReminders::send().' pengingat masuk antrean');
})->purpose('Queue the H-1 email for try-out akbar opening within 24 hours');

// PRD M11: H-1 reminder. Hourly, so mail goes out 23 to 24 hours before the event opens.
Schedule::command('events:remind')->hourly()->withoutOverlapping();
