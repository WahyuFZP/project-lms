<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\OrderPaid;
use Database\Seeders\ProductSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class OrderTest extends TestCase
{
    use RefreshDatabase;

    private int $product;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(ProductSeeder::class);
        $this->product = (int) DB::table('products')->where('price', 29000)->value('id');
        Notification::fake();
    }

    private function order(User $user, ?string $voucher = null)
    {
        return $this->actingAs($user)->post(route('orders.store'), ['product_id' => $this->product, 'voucher' => $voucher]);
    }

    private function quota(User $user): int
    {
        return (int) DB::table('entitlements')->where('user_id', $user->id)->sum('attempts_left');
    }

    public function test_checkout_creates_a_pending_invoice_without_quota(): void
    {
        $user = User::factory()->create();
        $this->order($user)->assertRedirect();

        $order = DB::table('orders')->first();
        $this->assertSame('pending', $order->status);
        $this->assertSame(29000, $order->total);
        $this->assertSame(0, $this->quota($user));
        $this->get(route('orders.show', $order->id))
            ->assertInertia(fn (Assert $page) => $page->component('orders/show')->where('order.number', $order->number));

        // Someone else's invoice is not visible.
        $this->actingAs(User::factory()->create())->get(route('orders.show', $order->id))->assertNotFound();
    }

    public function test_admin_confirmation_grants_quota_once(): void
    {
        $user = User::factory()->create();
        $this->order($user);
        $id = DB::table('orders')->value('id');
        $admin = User::factory()->admin()->create();

        $this->actingAs($user)->post(route('admin.orders.confirm', $id))->assertForbidden();
        $this->actingAs($admin)->post(route('admin.orders.confirm', $id))->assertRedirect();
        $this->post(route('admin.orders.confirm', $id))->assertRedirect(); // repeat, like a replayed webhook

        $this->assertSame(10, $this->quota($user));
        $this->assertSame('paid', DB::table('orders')->value('status'));
        Notification::assertSentToTimes($user, OrderPaid::class, 1);
    }

    public function test_voucher_discount_limits_and_full_discount(): void
    {
        DB::table('vouchers')->insert([
            ['code' => 'HEMAT20', 'percent_off' => 20, 'max_uses' => 1, 'active' => true],
            ['code' => 'GRATIS', 'percent_off' => 100, 'max_uses' => null, 'active' => true],
        ]);
        $user = User::factory()->create();

        $this->order($user, 'hemat20')->assertRedirect();
        $this->assertSame(23200, DB::table('orders')->value('total'));

        // Single use: taken, so the next checkout is refused without an order.
        $this->order($user, 'HEMAT20')->assertSessionHasErrors('voucher');
        $this->assertSame(1, DB::table('orders')->count());

        // Cancelling gives the use back.
        $this->post(route('orders.cancel', DB::table('orders')->value('id')));
        $this->assertSame(0, DB::table('vouchers')->where('code', 'HEMAT20')->value('used'));

        // 100% off is paid at once, no admin step.
        $this->order($user, 'GRATIS');
        $this->assertSame(10, $this->quota($user));
    }

    public function test_a_cancelled_order_cannot_be_confirmed(): void
    {
        $user = User::factory()->create();
        $this->order($user);
        $id = DB::table('orders')->value('id');
        $this->post(route('orders.cancel', $id));

        $this->actingAs(User::factory()->admin()->create())->post(route('admin.orders.confirm', $id));
        $this->assertSame(0, $this->quota($user));
        $this->assertSame('cancelled', DB::table('orders')->value('status'));
    }
}
