<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Support\Orders;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    private const STATUSES = ['pending', 'paid', 'cancelled'];

    public function index(Request $request): Response
    {
        $status = in_array($request->query('status'), self::STATUSES, true) ? $request->query('status') : 'pending';

        return Inertia::render('admin/orders', [
            'status' => $status,
            // Month boundaries in WIB, since that is the month the business reports in.
            'summary' => DB::selectOne("
                SELECT COALESCE(SUM(total) FILTER (WHERE paid_at >= date_trunc('month', now() AT TIME ZONE 'Asia/Jakarta') AT TIME ZONE 'Asia/Jakarta'), 0)::int AS month_revenue,
                       COUNT(*) FILTER (WHERE paid_at >= date_trunc('month', now() AT TIME ZONE 'Asia/Jakarta') AT TIME ZONE 'Asia/Jakarta') AS month_paid,
                       COALESCE(SUM(total), 0)::int AS all_revenue,
                       (SELECT COALESCE(SUM(total), 0)::int FROM orders WHERE status = 'pending') AS pending_total
                FROM orders WHERE status = 'paid'"),
            'counts' => DB::table('orders')->selectRaw('status, COUNT(*) AS n')->groupBy('status')->pluck('n', 'status'),
            // shortcut: newest 100 only, no paging; add paging once there are more orders than that per status.
            'orders' => DB::table('orders as o')->join('users as u', 'u.id', '=', 'o.user_id')
                ->where('o.status', $status)->orderByDesc('o.created_at')->limit(100)
                ->get(['o.id', 'o.number', 'o.product_name', 'o.total', 'o.status', 'o.created_at', 'o.paid_at', 'u.name', 'u.email']),
            'vouchers' => DB::table('vouchers')->orderByDesc('id')
                ->get(['id', 'code', 'percent_off', 'max_uses', 'used', 'expires_at', 'active']),
        ]);
    }

    public function confirm(Request $request, string $order): RedirectResponse
    {
        Orders::markPaid($order, $request->user()->id);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Pembayaran dikonfirmasi. Kuota peserta sudah ditambahkan.']);

        return back();
    }

    public function cancel(string $order): RedirectResponse
    {
        Orders::cancel($order);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Pesanan dibatalkan.']);

        return back();
    }

    public function storeVoucher(Request $request): RedirectResponse
    {
        $request->merge(['code' => strtoupper(trim((string) $request->input('code')))]);
        $data = $request->validate([
            'code' => ['required', 'string', 'max:40', 'alpha_dash', Rule::unique('vouchers', 'code')],
            'percent_off' => ['required', 'integer', 'between:1,100'],
            'max_uses' => ['nullable', 'integer', 'min:1'],
            'expires_at' => ['nullable', 'date', 'after:now'],
        ]);
        // The admin types the date in WIB.
        $data['expires_at'] = isset($data['expires_at']) ? Carbon::parse($data['expires_at'], 'Asia/Jakarta')->utc() : null;
        DB::table('vouchers')->insert([...$data, 'created_at' => now(), 'updated_at' => now()]);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Voucher dibuat.']);

        return back();
    }

    public function toggleVoucher(int $voucher): RedirectResponse
    {
        DB::table('vouchers')->where('id', $voucher)->update(['active' => DB::raw('NOT active'), 'updated_at' => now()]);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Status voucher diubah.']);

        return back();
    }
}
