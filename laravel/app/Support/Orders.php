<?php

namespace App\Support;

use App\Notifications\OrderPaid;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class Orders
{
    /** Create a pending order; a 100% voucher makes it paid at once. Returns the order id. */
    public static function create(int $userId, int $productId, ?string $voucherCode): string
    {
        return DB::transaction(function () use ($userId, $productId, $voucherCode) {
            $product = DB::table('products')->where('id', $productId)->where('active', true)->first();
            if (! $product) {
                throw ValidationException::withMessages(['product' => 'Paket tidak tersedia.']);
            }

            $voucher = null;
            if ($voucherCode !== null && $voucherCode !== '') {
                // Locked so two checkouts can't both take the last use.
                $voucher = DB::table('vouchers')->whereRaw('upper(code) = ?', [Str::upper(trim($voucherCode))])
                    ->lockForUpdate()->first();
                $usable = $voucher && $voucher->active
                    && ($voucher->expires_at === null || now()->lt($voucher->expires_at))
                    && ($voucher->max_uses === null || $voucher->used < $voucher->max_uses);
                if (! $usable) {
                    throw ValidationException::withMessages(['voucher' => 'Kode voucher tidak berlaku.']);
                }
                DB::table('vouchers')->where('id', $voucher->id)->increment('used');
            }

            $discount = $voucher ? intdiv($product->price * $voucher->percent_off, 100) : 0;
            $id = (string) Str::ulid();
            DB::table('orders')->insert([
                'id' => $id,
                'number' => 'INV-'.now('Asia/Jakarta')->format('Ymd').'-'.Str::upper(Str::substr($id, -6)),
                'user_id' => $userId,
                'product_id' => $product->id,
                'product_name' => $product->name,
                'attempts' => $product->attempts,
                'valid_days' => $product->valid_days,
                'price' => $product->price,
                'voucher_id' => $voucher?->id,
                'discount' => $discount,
                'total' => $product->price - $discount,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            if ($product->price - $discount === 0) {
                self::markPaid($id, null);
            }

            return $id;
        });
    }

    /**
     * The single place quota is granted. Admin confirmation calls it now; a gateway webhook will call it later.
     * Idempotent: an order that is not pending is left alone, so a repeat changes nothing.
     */
    public static function markPaid(string $orderId, ?int $confirmedBy): bool
    {
        $paid = DB::transaction(function () use ($orderId, $confirmedBy) {
            $order = DB::table('orders')->where('id', $orderId)->lockForUpdate()->first();
            if (! $order || $order->status !== 'pending') {
                return null;
            }

            DB::table('orders')->where('id', $orderId)->update([
                'status' => 'paid', 'paid_at' => now(), 'confirmed_by' => $confirmedBy, 'updated_at' => now(),
            ]);
            DB::table('entitlements')->insert([
                'user_id' => $order->user_id,
                'order_id' => $order->id,
                'attempts_left' => $order->attempts,
                'expires_at' => now()->addDays($order->valid_days),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return $order;
        });

        if ($paid) {
            User::find($paid->user_id)?->notify(new OrderPaid($paid));
        }

        return (bool) $paid;
    }

    /** Cancel a pending order and give its voucher use back. */
    public static function cancel(string $orderId): bool
    {
        return DB::transaction(function () use ($orderId) {
            $order = DB::table('orders')->where('id', $orderId)->lockForUpdate()->first();
            if (! $order || $order->status !== 'pending') {
                return false;
            }
            DB::table('orders')->where('id', $orderId)->update(['status' => 'cancelled', 'updated_at' => now()]);
            if ($order->voucher_id) {
                DB::table('vouchers')->where('id', $order->voucher_id)->where('used', '>', 0)->decrement('used');
            }

            return true;
        });
    }
}
