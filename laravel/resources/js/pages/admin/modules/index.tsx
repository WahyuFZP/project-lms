import { Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { create, destroy, edit, index } from '@/routes/admin/modules';

type Row = {
    id: number;
    title: string;
    video_id: string | null;
    type: string;
    topic: string;
    completions: number;
};

export default function AdminModules({ modules }: { modules: Row[] }) {
    return (
        <>
            <Head title="Materi" />
            <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-4 sm:p-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="text-3xl leading-tight font-bold tracking-tight">
                            Materi
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Modul yang tampil di halaman Materi peserta.
                        </p>
                    </div>
                    <Button asChild>
                        <Link href={create()}>Tambah modul</Link>
                    </Button>
                </div>

                {modules.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                        Belum ada modul.
                    </p>
                ) : (
                    <ul className="divide-y rounded-lg card-line bg-card">
                        {modules.map((m) => (
                            <li
                                key={m.id}
                                className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="font-medium">{m.title}</p>
                                    <p className="text-sm text-muted-foreground">
                                        {m.type} · {m.topic} · selesai dibaca{' '}
                                        {m.completions}×
                                        {m.video_id && ' · ada video'}
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <Button size="sm" variant="outline" asChild>
                                        <Link href={edit(m.id)}>Ubah</Link>
                                    </Button>
                                    <Button size="sm" variant="ghost" asChild>
                                        <Link
                                            href={destroy(m.id)}
                                            as="button"
                                            preserveScroll
                                            onBefore={() =>
                                                confirm(
                                                    `Hapus modul "${m.title}"? Progres peserta untuk modul ini ikut terhapus.`,
                                                )
                                            }
                                        >
                                            Hapus
                                        </Link>
                                    </Button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </>
    );
}

AdminModules.layout = {
    breadcrumbs: [{ title: 'Materi', href: index() }],
};
