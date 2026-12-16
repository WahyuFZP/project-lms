<?php

namespace App\Http\Controllers;

use App\Support\Orders;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function packages(Request $request): Response
    {
        return Inertia::render('orders/packages', [
            'products' => DB::table('products')->where('active', true)->orderBy('sort')->orderBy('price')
                ->get(['id', 'name', 'description', 'price', 'attempts', 'valid_days']),
            'orders' => DB::table('orders')->where('user_id', $request->user()->id)->latest()->limit(10)
                ->get(['id', 'number', 'product_name', 'total', 'status', 'created_at']),
            'whatsapp' => config('services.whatsapp.number'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'product_id' => ['required', 'integer'],
            'voucher' => ['nullable', 'string', 'max:40'],
        ]);

        $order = Orders::create($request->user()->id, $data['product_id'], $data['voucher'] ?? null);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Pesanan dibuat. Lanjutkan dengan pembayaran.']);

        return to_route('orders.show', $order);
    }

    public function show(Request $request, string $order): Response
    {
        $row = DB::table('orders as o')->leftJoin('vouchers as v', 'v.id', '=', 'o.voucher_id')
            ->where('o.id', $order)->where('o.user_id', $request->user()->id)
            ->first(['o.*', 'v.code as voucher_code']);
        abort_unless($row, 404);

        return Inertia::render('orders/show', [
            'order' => $row,
            'customer' => $request->user()->only('name', 'email'),
            'whatsapp' => config('services.whatsapp.number'),
        ]);
    }

    public function cancel(Request $request, string $order): RedirectResponse
    {
        abort_unless(DB::table('orders')->where('id', $order)->where('user_id', $request->user()->id)->exists(), 404);
        Orders::cancel($order);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Pesanan dibatalkan.']);

        return back();
    }
}
