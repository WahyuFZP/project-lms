import { Head, Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { AkbarArt, CardBanner } from '@/components/card-art';
import { useNow } from '@/hooks/use-now';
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
    // null during SSR; the live/closed split appears once the clock is known.
    const now = useNow();
    const live = (e: Event) =>
        now !== null &&
        Date.parse(e.opens_at) <= now &&
        now < Date.parse(e.closes_at);
    const groups = [
        { title: 'Sedang berlangsung', items: events.filter(live) },
        { title: 'Sudah selesai', items: events.filter((e) => !live(e)) },
    ].filter((g) => g.items.length > 0);

    return (
        <>
            <Head title="Ranking" />
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 sm:p-6">
                <div>
                    <h1 className="text-3xl leading-tight font-bold tracking-tight">
                        Ranking try-out akbar
                    </h1>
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
                    groups.map((g) => (
                        <section
                            key={g.title}
                            aria-label={g.title}
                            className="flex flex-col gap-2"
                        >
                            {now !== null && (
                                <h2 className="text-sm font-medium text-muted-foreground">
                                    {g.title}
                                </h2>
                            )}
                            <ul className="grid gap-4 sm:grid-cols-2">
                                {g.items.map((e) => (
                                    <li key={e.id}>
                                        <Link
                                            href={show(e.id)}
                                            className="group flex h-full flex-col overflow-hidden rounded-lg card-line bg-card transition outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-safe:hover:-translate-y-0.5"
                                        >
                                            <CardBanner
                                                vivid={
                                                    live(e) ? 'light' : 'deep'
                                                }
                                                art={<AkbarArt />}
                                            >
                                                {live(e) && (
                                                    <p className="text-xs font-medium">
                                                        Sedang berlangsung
                                                    </p>
                                                )}
                                                <h3 className="leading-snug font-semibold">
                                                    {e.name}
                                                </h3>
                                            </CardBanner>
                                            <span className="flex flex-1 flex-col gap-3 p-4">
                                                <span className="text-sm text-muted-foreground">
                                                    {fmt(e.opens_at)} –{' '}
                                                    {fmt(e.closes_at)}
                                                </span>
                                                <span className="mt-auto flex items-center justify-between gap-3 border-t pt-3 text-sm">
                                                    <span>
                                                        <span className="font-mono font-semibold tabular-nums">
                                                            {e.participants}
                                                        </span>{' '}
                                                        peserta
                                                    </span>
                                                    <span className="flex items-center gap-1 font-medium text-primary">
                                                        Lihat ranking
                                                        <ChevronRight
                                                            aria-hidden
                                                            className="size-4 transition-transform group-hover:translate-x-0.5"
                                                        />
                                                    </span>
                                                </span>
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))
                )}
            </div>
        </>
    );
}

RankingIndex.layout = {
    breadcrumbs: [{ title: 'Ranking', href: index() }],
};
