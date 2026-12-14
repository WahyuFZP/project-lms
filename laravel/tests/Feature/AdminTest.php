<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        DB::unprepared(file_get_contents(database_path('sql/seed_skd.sql')));
        $this->admin = User::factory()->admin()->create();
    }

    public function test_participants_are_refused_on_every_admin_action(): void
    {
        $this->actingAs(User::factory()->create());
        foreach ([
            ['get', route('admin.modules.index')], ['get', route('admin.modules.create')], ['post', route('admin.modules.store')],
            ['get', route('admin.modules.edit', 1)], ['put', route('admin.modules.update', 1)], ['delete', route('admin.modules.destroy', 1)],
            ['get', route('admin.users.index')], ['put', route('admin.users.role', 1)], ['post', route('admin.users.grant', 1)],
            ['get', route('admin.events.index')], ['post', route('admin.events.store')], ['delete', route('admin.events.destroy', 1)],
            ['get', route('admin.orders.index')],
        ] as [$method, $url]) {
            $this->{$method}($url)->assertForbidden();
        }
    }

    public function test_orders_page_sums_paid_revenue(): void
    {
        $product = DB::table('products')->insertGetId(['name' => 'P', 'price' => 29000, 'attempts' => 10, 'valid_days' => 30]);
        $user = User::factory()->create();
        foreach ([['paid', now()], ['paid', now()->subMonths(2)], ['pending', null]] as $i => [$status, $paidAt]) {
            DB::table('orders')->insert([
                'id' => "01ORDER{$i}", 'number' => "INV-{$i}", 'user_id' => $user->id, 'product_id' => $product, 'product_name' => 'P',
                'attempts' => 10, 'valid_days' => 30, 'price' => 29000, 'total' => 29000, 'status' => $status, 'paid_at' => $paidAt,
            ]);
        }

        $this->actingAs($this->admin)->get(route('admin.orders.index'))->assertInertia(fn (Assert $page) => $page
            ->where('summary.month_revenue', 29000)->where('summary.month_paid', 1)
            ->where('summary.all_revenue', 58000)->where('summary.pending_total', 29000));
    }

    public function test_module_crud_keeps_only_the_youtube_id(): void
    {
        $topic = DB::table('topics')->value('id');
        $this->actingAs($this->admin);
        $base = ['topic_id' => $topic, 'title' => 'Modul uji', 'summary' => 'Ringkas', 'body' => 'Isi'];

        $this->post(route('admin.modules.store'), [...$base, 'video' => 'https://example.com/x'])->assertSessionHasErrors('video');
        $this->post(route('admin.modules.store'), [...$base, 'video' => 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=5'])
            ->assertRedirect(route('admin.modules.index'));
        $id = DB::table('modules')->value('id');
        $this->assertSame('dQw4w9WgXcQ', DB::table('modules')->value('video_id'));

        $this->put(route('admin.modules.update', $id), [...$base, 'title' => 'Diubah', 'video' => ''])->assertRedirect();
        $this->assertSame(['Diubah', null], [DB::table('modules')->value('title'), DB::table('modules')->value('video_id')]);

        $this->delete(route('admin.modules.destroy', $id));
        $this->assertSame(0, DB::table('modules')->count());
    }

    public function test_roles_and_bonus_quota(): void
    {
        $user = User::factory()->create();
        $this->actingAs($this->admin);

        $this->put(route('admin.users.role', $user->id), ['role' => 'admin'])->assertRedirect();
        $this->assertSame('admin', $user->fresh()->role);
        $this->put(route('admin.users.role', $this->admin->id), ['role' => 'participant'])->assertSessionHasErrors('role');
        $this->assertSame('admin', $this->admin->fresh()->role);

        $this->post(route('admin.users.grant', $user->id), ['attempts' => '5', 'days' => '30'])->assertRedirect(); // strings, as a browser form sends them
        $this->get(route('admin.users.index', ['q' => $user->email]))->assertInertia(fn (Assert $page) => $page
            ->has('users.data', 1)->where('users.data.0.quota', 5));
    }

    public function test_event_schedule_rules(): void
    {
        $this->actingAs($this->admin);
        $blueprint = DB::table('blueprints')->value('id'); // 6000 s
        $fresh = DB::table('exam_packages')->insertGetId(['blueprint_id' => $blueprint, 'name' => 'Paket akbar baru']);
        $used = DB::table('exam_packages')->value('id'); // the seeded practice package
        DB::table('exam_sessions')->insert([
            'id' => '01USED', 'user_id' => $this->admin->id, 'package_id' => $used, 'deadline_at' => now(), 'option_seed' => 1,
        ]);
        $wib = fn ($d) => $d->setTimezone('Asia/Jakarta')->format('Y-m-d\TH:i');
        $opens = now()->addDays(2)->startOfMinute();
        $form = ['name' => 'Akbar Januari', 'package_id' => $fresh, 'opens_at' => $wib($opens), 'closes_at' => $wib($opens->addHours(3))];

        $this->post(route('admin.events.store'), [...$form, 'opens_at' => $wib(now()->subHour())])->assertSessionHasErrors('opens_at');
        $this->post(route('admin.events.store'), [...$form, 'closes_at' => $form['opens_at']])->assertSessionHasErrors('closes_at');
        $this->post(route('admin.events.store'), [...$form, 'package_id' => $used])->assertSessionHasErrors('package_id');

        $this->post(route('admin.events.store'), $form)->assertSessionHasNoErrors();
        $event = DB::table('events')->first();
        $this->assertTrue($opens->eq($event->opens_at));
        $this->assertTrue($opens->addHours(3)->eq($event->closes_at));
        // Review opens after the last possible attempt: close + 100 minutes.
        $this->assertTrue($opens->addHours(3)->addSeconds(6000)->eq($event->review_opens_at));
        $this->post(route('admin.events.store'), $form)->assertSessionHasErrors('package_id'); // one event per package

        DB::table('exam_sessions')->insert([
            'id' => '01AKBAR', 'user_id' => User::factory()->create()->id, 'package_id' => $fresh, 'deadline_at' => now(), 'option_seed' => 1,
        ]);
        $this->delete(route('admin.events.destroy', $event->id))->assertSessionHasErrors('event');
        DB::table('exam_sessions')->where('id', '01AKBAR')->delete();
        $this->delete(route('admin.events.destroy', $event->id))->assertRedirect();
        $this->assertSame(0, DB::table('events')->count());
    }
}
