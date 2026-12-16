import { Form, Head, Link } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { dateTime } from '@/lib/format';
import { destroy, index, store } from '@/routes/admin/announcements';

type Announcement = {
    id: number;
    title: string;
    body: string;
    published_at: string;
};

export default function AdminAnnouncements({
    announcements,
}: {
    announcements: Announcement[];
}) {
    return (
        <>
            <Head title="Pengumuman" />
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 p-4 sm:p-6">
                <div>
                    <h1 className="text-3xl leading-tight font-bold tracking-tight">
                        Pengumuman
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Tiga pengumuman terbaru tampil di dashboard semua
                        peserta. Isi waktu tayang untuk menjadwalkannya.
                    </p>
                </div>

                <Form
                    {...store.form()}
                    resetOnSuccess
                    className="flex flex-col gap-4 rounded-lg card-line bg-card p-4"
                >
                    {({ processing, errors }) => (
                        <>
                            <div>
                                <Label htmlFor="title">Judul</Label>
                                <Input
                                    id="title"
                                    name="title"
                                    required
                                    maxLength={120}
                                    className="mt-1.5"
                                />
                                <InputError message={errors.title} />
                            </div>
                            <div>
                                <Label htmlFor="body">Isi</Label>
                                <textarea
                                    id="body"
                                    name="body"
                                    required
                                    maxLength={2000}
                                    rows={4}
                                    className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                />
                                <InputError message={errors.body} />
                            </div>
                            <div className="flex flex-wrap items-end gap-3">
                                <div>
                                    <Label htmlFor="published_at">
                                        Tayang mulai (WIB, opsional)
                                    </Label>
                                    <Input
                                        id="published_at"
                                        name="published_at"
                                        type="datetime-local"
                                        className="mt-1.5"
                                    />
                                    <InputError message={errors.published_at} />
                                </div>
                                <Button disabled={processing}>Terbitkan</Button>
                            </div>
                        </>
                    )}
                </Form>

                {announcements.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        Belum ada pengumuman.
                    </p>
                ) : (
                    <ul className="divide-y rounded-lg card-line bg-card">
                        {announcements.map((a) => {
                            const scheduled =
                                Date.parse(a.published_at) > Date.now();

                            return (
                                <li
                                    key={a.id}
                                    className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-start sm:gap-4"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="font-medium">{a.title}</p>
                                        <p className="text-sm text-muted-foreground">
                                            {scheduled
                                                ? 'Dijadwalkan '
                                                : 'Tayang '}
                                            {dateTime(a.published_at)}
                                        </p>
                                        <p className="mt-1 text-sm whitespace-pre-line">
                                            {a.body}
                                        </p>
                                    </div>
                                    <Button variant="outline" size="sm" asChild>
                                        <Link
                                            href={destroy(a.id)}
                                            as="button"
                                            preserveScroll
                                            onBefore={() =>
                                                confirm(
                                                    `Hapus pengumuman "${a.title}"?`,
                                                )
                                            }
                                        >
                                            Hapus
                                        </Link>
                                    </Button>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </>
    );
}

AdminAnnouncements.layout = {
    breadcrumbs: [{ title: 'Pengumuman', href: index() }],
};
