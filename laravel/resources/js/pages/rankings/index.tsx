import { Head, Link } from '@inertiajs/react';
import { index, show } from '@/routes/rankings';

type Event = {
    id: number;
    name: string;
    opens_at: string;
    closes_at: string;
    participants: number;
};

const fmt = (iso: string) =>
    new Date(iso).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });

export default function RankingIndex({ events }: { events: Event[] }) {
    return (
        <>
            <Head title="Ranking" />
            <div className="flex max-w-3xl flex-col gap-4 p-4">
                <div>
                    <h1 className="text-xl font-semibold">Ranking try-out akbar</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Hanya percobaan pertama tiap peserta dalam jadwal event
                        yang dihitung.
                    </p>
                </div>
                {events.length === 0 ? (
                    <p className="text-muted-foreground">
                        Belum ada try-out akbar yang dibuka. Ranking muncul di
                        sini begitu event pertama dimulai.
                    </p>
                ) : (
                    <ul className="divide-y rounded-lg border">
                        {events.map((e) => (
                            <li key={e.id}>
                                <Link
                                    href={show(e.id)}
                                    className="flex flex-wrap items-center gap-3 p-4 hover:bg-muted"
                                >
                                    <span className="flex-1">
                                        <span className="font-medium">
                                            {e.name}
                                        </span>
                                        <span className="block text-sm text-muted-foreground">
                                            {fmt(e.opens_at)} –{' '}
                                            {fmt(e.closes_at)}
                                        </span>
                                    </span>
                                    <span className="text-sm text-muted-foreground tabular-nums">
                                        {e.participants} peserta
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </>
    );
}

RankingIndex.layout = {
    breadcrumbs: [{ title: 'Ranking', href: index() }],
};
