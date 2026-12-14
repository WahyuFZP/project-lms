import { Head, Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { useNow } from '@/hooks/use-now';
import { cn } from '@/lib/utils';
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
                    <h1 className="text-2xl font-semibold">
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
                            <ul className="divide-y overflow-hidden rounded-lg border bg-card">
                                {g.items.map((e) => (
                                    <li key={e.id}>
                                        <Link
                                            href={show(e.id)}
                                            className="group flex items-center gap-3 p-4 transition-colors outline-none hover:bg-muted/60 focus-visible:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
                                        >
                                            <span className="min-w-0 flex-1">
                                                <span className="flex items-center gap-2 font-medium">
                                                    {live(e) && (
                                                        <span
                                                            aria-hidden
                                                            className="size-2 shrink-0 rounded-full bg-highlight"
                                                        />
                                                    )}
                                                    <span className="truncate">
                                                        {e.name}
                                                    </span>
                                                </span>
                                                <span className="block text-sm text-muted-foreground">
                                                    {fmt(e.opens_at)} –{' '}
                                                    {fmt(e.closes_at)}
                                                </span>
                                            </span>
                                            <span
                                                className={cn(
                                                    'text-right text-sm font-mono tabular-nums',
                                                    e.participants === 0 &&
                                                        'text-muted-foreground',
                                                )}
                                            >
                                                <span className="block font-semibold">
                                                    {e.participants}
                                                </span>
                                                <span className="text-xs text-muted-foreground">
                                                    peserta
                                                </span>
                                            </span>
                                            <ChevronRight
                                                aria-hidden
                                                className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                                            />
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
