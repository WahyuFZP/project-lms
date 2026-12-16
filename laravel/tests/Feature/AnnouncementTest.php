<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\EventReminder;
use App\Support\EventReminders;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Queue;
use Illuminate\Notifications\SendQueuedNotifications;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AnnouncementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        DB::unprepared(file_get_contents(database_path('sql/seed_skd.sql')));
    }

    private function event(string $name, $opensAt): int
    {
        $package = DB::table('exam_packages')->insertGetId([
            'blueprint_id' => DB::table('blueprints')->value('id'), 'name' => $name,
        ]);

        return DB::table('events')->insertGetId([
            'package_id' => $package, 'name' => $name, 'opens_at' => $opensAt,
            'closes_at' => $opensAt->addHours(3), 'review_opens_at' => $opensAt->addDay(),
        ]);
    }

    public function test_h1_reminder_goes_once_to_verified_users_for_events_opening_within_a_day(): void
    {
        Notification::fake();
        $verified = User::factory()->count(2)->create();
        $unverified = User::factory()->unverified()->create();
        $soon = $this->event('Besok', now()->addHours(20));
        $this->event('Lusa', now()->addHours(30));
        $this->event('Sudah buka', now()->subHour());

        $this->assertSame(2, EventReminders::send());
        $this->assertSame(0, EventReminders::send()); // the next hourly run sends nothing again

        Notification::assertSentTo($verified, EventReminder::class);
        Notification::assertNotSentTo($unverified, EventReminder::class);
        Notification::assertSentTimes(EventReminder::class, 2);
        $this->assertSame([$soon], DB::table('events')->whereNotNull('reminded_at')->pluck('id')->all());
    }

    public function test_reminder_is_queued_and_logged_when_mailed(): void
    {
        Queue::fake();
        $user = User::factory()->create();
        $this->event('Besok', now()->addHours(2));

        $this->artisan('events:remind')->expectsOutputToContain('1 pengingat')->assertExitCode(0);
        Queue::assertPushed(SendQueuedNotifications::class, 1);

        Log::spy();
        $event = DB::table('events')->first();
        (new EventReminder($event))->toMail($user);
        Log::shouldHaveReceived('info')->with('event reminder mailed', ['event' => $event->id, 'user' => $user->id]);
    }

    public function test_only_admins_post_and_dashboard_shows_published_ones(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user)->post(route('admin.announcements.store'), ['title' => 'x', 'body' => 'y'])->assertForbidden();

        $admin = User::factory()->admin()->create();
        $this->actingAs($admin)->post(route('admin.announcements.store'), ['title' => 'Jadwal baru', 'body' => 'Isi'])->assertRedirect();
        $this->post(route('admin.announcements.store'), [
            'title' => 'Nanti', 'body' => 'Belum tayang', 'published_at' => now('Asia/Jakarta')->addDay()->format('Y-m-d\TH:i'),
        ]);

        $this->actingAs($user)->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page
            ->has('announcements', 1)->where('announcements.0.title', 'Jadwal baru')
            ->where('notifications', fn ($n) => collect($n)->pluck('title')->contains('Jadwal baru')
                && ! collect($n)->pluck('title')->contains('Nanti')));

        $id = DB::table('announcements')->where('title', 'Jadwal baru')->value('id');
        $this->actingAs($admin)->delete(route('admin.announcements.destroy', $id))->assertRedirect();
        $this->actingAs($user)->get(route('dashboard'))->assertInertia(fn (Assert $page) => $page->has('announcements', 0));
    }
}
