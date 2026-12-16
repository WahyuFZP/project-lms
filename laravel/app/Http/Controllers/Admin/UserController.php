<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $q = trim((string) $request->query('q'));

        return Inertia::render('admin/users', [
            'q' => $q,
            'users' => DB::table('users as u')->leftJoin('formations as f', 'f.id', '=', 'u.target_formation_id')
                ->when($q !== '', fn ($w) => $w->where(fn ($w) => $w->whereRaw('u.name ILIKE ?', ["%{$q}%"])->orWhereRaw('u.email ILIKE ?', ["%{$q}%"])))
                ->orderByDesc('u.id')
                ->select(['u.id', 'u.name', 'u.email', 'u.role', 'u.email_verified_at', 'u.created_at', 'f.name as formation',
                    DB::raw('(SELECT COALESCE(SUM(attempts_left), 0) FROM entitlements e WHERE e.user_id = u.id AND e.expires_at > now()) AS quota')])
                ->paginate(25)->withQueryString(),
        ]);
    }

    public function role(Request $request, int $user): RedirectResponse
    {
        $data = $request->validate(['role' => ['required', 'in:participant,admin']]);
        // An admin can't demote themself, so the last admin can't lock everyone out by accident.
        if ($user === $request->user()->id) {
            throw ValidationException::withMessages(['role' => 'Peran akun sendiri tidak bisa diubah.']);
        }
        DB::table('users')->where('id', $user)->update(['role' => $data['role'], 'updated_at' => now()]);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Peran pengguna diubah.']);

        return back();
    }

    /** Bonus quota outside a paid order (compensation, partners). */
    public function grant(Request $request, int $user): RedirectResponse
    {
        $data = $request->validate([
            'attempts' => ['required', 'integer', 'between:1,100'],
            'days' => ['required', 'integer', 'between:1,365'],
        ]);
        abort_unless(DB::table('users')->where('id', $user)->exists(), 404);
        DB::table('entitlements')->insert([
            'user_id' => $user, 'attempts_left' => $data['attempts'], 'expires_at' => now()->addDays((int) $data['days']),
            'created_at' => now(), 'updated_at' => now(),
        ]);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Kuota ditambahkan ke akun pengguna.']);

        return back();
    }
}
