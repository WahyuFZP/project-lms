import { Form, Head, Link, usePage } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { dateTime } from '@/lib/format';
import { destroy, index, store } from '@/routes/admin/events';

type Event = {
    id: number;
    name: string;
    opens_at: string;
    closes_at: string;
    review_opens_at: string;
    reminded_at: string | null;
    package: string;
    sessions: number;
};
type Package = { id: number; name: string; duration_sec: number };

export default function AdminEvents({
    events,
    packages,
}: {
    events: Event[];
    packages: Package[];
}) {
    const { errors } = usePage<{ errors: Record<string, string> }>().props;

    return (
        <>
            <Head title="Jadwal try-out akbar" />
            <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 p-4 sm:p-6">
                <div>
                    <h1 className="text-3xl leading-tight font-bold tracking-tight">
                        Jadwal try-out akbar
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Peserta bisa mulai selama jadwal buka. Pembahasan dan
                        kunci terbuka otomatis setelah waktu tutup ditambah
                        durasi paket. Email pengingat terkirim H-1.
                    </p>
                </div>

                {packages.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                        Tidak ada paket yang bisa dijadwalkan. Paket yang sudah
                        punya event atau sudah dikerjakan sebagai latihan tidak
                        bisa dipakai, supaya soalnya belum pernah terlihat
                        peserta.
                    </p>
                ) : (
                    <Form
                        {...store.form()}
                        resetOnSuccess
                        className="grid gap-4 rounded-lg card-line bg-card p-4 sm:grid-cols-2"
                    >
                        {({ processing, errors }) => (
                            <>
                                <div className="sm:col-span-2">
                                    <Label htmlFor="name">Nama event</Label>
                                    <Input
                                        id="name"
                                        name="name"
                                        required
                                        className="mt-1.5"
                                    />
                                    <InputError message={errors.name} />
                                </div>
                                <div className="sm:col-span-2">
                                    <Label htmlFor="package_id">
                                        Paket soal
                                    </Label>
                                    <select
                                        id="package_id"
                                        name="package_id"
                                        required
                                        defaultValue=""
                                        className="mt-1.5 h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                    >
                                        <option value="" disabled>
                                            Pilih paket
                                        </option>
                                        {packages.map((p) => (
                                            <option key={p.id} value={p.id}>
                                                {p.name} (
                                                {Math.round(
                                                    p.duration_sec / 60,
                                                )}{' '}
                                                menit)
                                            </option>
                                        ))}
                                    </select>
                                    <InputError message={errors.package_id} />
                                </div>
                                <div>
                                    <Label htmlFor="opens_at">Buka (WIB)</Label>
                                    <Input
                                        id="opens_at"
                                        name="opens_at"
                                        type="datetime-local"
                                        required
                                        className="mt-1.5"
                                    />
                                    <InputError message={errors.opens_at} />
                                </div>
                                <div>
                                    <Label htmlFor="closes_at">
                                        Tutup (WIB)
                                    </Label>
                                    <Input
                                        id="closes_at"
                                        name="closes_at"
                                        type="datetime-local"
                                        required
                                        className="mt-1.5"
                                    />
                                    <InputError message={errors.closes_at} />
                                </div>
                                <div>
                                    <Button disabled={processing}>
                                        Jadwalkan
                                    </Button>
                                </div>
                            </>
                        )}
                    </Form>
                )}

                <InputError message={errors.event} />
                {events.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        Belum ada event.
                    </p>
                ) : (
                    <ul className="divide-y rounded-lg card-line bg-card">
                        {events.map((e) => (
                            <li
                                key={e.id}
                                className="flex flex-wrap items-start gap-x-4 gap-y-2 px-4 py-3"
                            >
                                <div className="min-w-0 flex-1 text-sm">
                                    <p className="text-base font-medium">
                                        {e.name}
                                    </p>
                                    <p className="text-muted-foreground">
                                        {e.package} · {e.sessions} peserta
                                    </p>
                                    <p>
                                        {dateTime(e.opens_at)} –{' '}
                                        {dateTime(e.closes_at)}
                                    </p>
                                    <p className="text-muted-foreground">
                                        Pembahasan {dateTime(e.review_opens_at)}{' '}
                                        ·{' '}
                                        {e.reminded_at
                                            ? 'pengingat terkirim'
                                            : 'pengingat belum terkirim'}
                                    </p>
                                </div>
                                {e.sessions === 0 && (
                                    <Button size="sm" variant="ghost" asChild>
                                        <Link
                                            href={destroy(e.id)}
                                            as="button"
                                            preserveScroll
                                            onBefore={() =>
                                                confirm(
                                                    `Hapus event "${e.name}"? Paketnya kembali menjadi paket latihan.`,
                                                )
                                            }
                                        >
                                            Hapus
                                        </Link>
                                    </Button>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </>
    );
}

AdminEvents.layout = {
    breadcrumbs: [{ title: 'Jadwal try-out akbar', href: index() }],
};
