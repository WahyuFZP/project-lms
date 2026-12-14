import { Form, Head, Link, usePage } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { dateTime } from '@/lib/format';
import { grant, index, role } from '@/routes/admin/users';
import type { Auth } from '@/types';

type User = {
    id: number;
    name: string;
    email: string;
    role: 'participant' | 'admin';
    email_verified_at: string | null;
    created_at: string;
    formation: string | null;
    quota: number;
};
type Page = {
    data: User[];
    total: number;
    current_page: number;
    last_page: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};

export default function AdminUsers({ q, users }: { q: string; users: Page }) {
    const { auth } = usePage<{ auth: Auth }>().props;

    return (
        <>
            <Head title="Pengguna" />
            <div className="flex max-w-5xl flex-col gap-6 p-4 sm:p-6">
                <div>
                    <h1 className="text-2xl font-semibold">Pengguna</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {users.total} akun. Kuota bonus berlaku seperti kuota
                        dari paket, tanpa pesanan.
                    </p>
                </div>

                <form
                    method="get"
                    role="search"
                    className="flex max-w-md gap-2"
                >
                    <Input
                        name="q"
                        defaultValue={q}
                        placeholder="Cari nama atau email"
                        aria-label="Cari nama atau email"
                    />
                    <Button variant="outline">Cari</Button>
                </form>

                {users.data.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                        Tidak ada akun yang cocok.
                    </p>
                ) : (
                    <ul className="divide-y rounded-lg border bg-card">
                        {users.data.map((u) => (
                            <li
                                key={u.id}
                                className="flex flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="font-medium">
                                        {u.name}
                                        {u.role === 'admin' && (
                                            <span className="ml-2 rounded bg-secondary px-1.5 py-0.5 text-xs font-medium text-secondary-foreground">
                                                Admin
                                            </span>
                                        )}
                                    </p>
                                    <p className="truncate text-sm text-muted-foreground">
                                        {u.email}
                                        {!u.email_verified_at &&
                                            ' · belum verifikasi'}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        Kuota {u.quota} ·{' '}
                                        {u.formation ?? 'formasi belum dipilih'}{' '}
                                        · daftar {dateTime(u.created_at)}
                                    </p>
                                </div>

                                <Form
                                    {...grant.form(u.id)}
                                    options={{ preserveScroll: true }}
                                    resetOnSuccess
                                    className="flex flex-wrap items-start gap-2"
                                >
                                    {({ processing, errors }) => (
                                        <>
                                            <Input
                                                name="attempts"
                                                type="number"
                                                min={1}
                                                max={100}
                                                required
                                                placeholder="Kuota"
                                                aria-label={`Kuota bonus untuk ${u.name}`}
                                                className="w-20"
                                            />
                                            <Input
                                                name="days"
                                                type="number"
                                                min={1}
                                                max={365}
                                                required
                                                defaultValue={30}
                                                aria-label="Berlaku (hari)"
                                                className="w-20"
                                            />
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-9"
                                                disabled={processing}
                                            >
                                                Beri kuota
                                            </Button>
                                            <InputError
                                                className="w-full"
                                                message={
                                                    errors.attempts ??
                                                    errors.days
                                                }
                                            />
                                        </>
                                    )}
                                </Form>

                                {u.id !== auth.user.id && (
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        className="h-9 self-start"
                                        asChild
                                    >
                                        <Link
                                            href={role(u.id)}
                                            as="button"
                                            data={{
                                                role:
                                                    u.role === 'admin'
                                                        ? 'participant'
                                                        : 'admin',
                                            }}
                                            preserveScroll
                                            onBefore={() =>
                                                confirm(
                                                    u.role === 'admin'
                                                        ? `Cabut akses admin ${u.name}?`
                                                        : `Jadikan ${u.name} admin? Admin bisa mengubah soal, pesanan, dan pengguna.`,
                                                )
                                            }
                                        >
                                            {u.role === 'admin'
                                                ? 'Cabut admin'
                                                : 'Jadikan admin'}
                                        </Link>
                                    </Button>
                                )}
                            </li>
                        ))}
                    </ul>
                )}

                {users.last_page > 1 && (
                    <nav
                        aria-label="Halaman"
                        className="flex items-center justify-between text-sm"
                    >
                        {users.prev_page_url ? (
                            <Link href={users.prev_page_url}>← Sebelumnya</Link>
                        ) : (
                            <span />
                        )}
                        <span className="text-muted-foreground tabular-nums">
                            {users.current_page} / {users.last_page}
                        </span>
                        {users.next_page_url ? (
                            <Link href={users.next_page_url}>Berikutnya →</Link>
                        ) : (
                            <span />
                        )}
                    </nav>
                )}
            </div>
        </>
    );
}

AdminUsers.layout = {
    breadcrumbs: [{ title: 'Pengguna', href: index() }],
};
