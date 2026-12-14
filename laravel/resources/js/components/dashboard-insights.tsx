import { Link } from '@inertiajs/react';
import { CalendarDays, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useNow } from '@/hooks/use-now';
import { cn } from '@/lib/utils';
import { result } from '@/routes/exam';

export type Attempt = {
    id: string;
    name: string;
    submitted_at: string;
    total: number;
    passed: boolean;
    scores: Record<string, number>;
    passing_grade: Record<string, number>;
};
export type Stats = {
    taken: number;
    best: number | null;
    average: number | null;
    passed: number;
};
export type WeakTopic = {
    id: number;
    type: string;
    name: string;
    score: number;
    max: number;
    session_id: string;
};
export type NextEvent = {
    package_id: number;
    name: string;
    opens_at: string;
    closes_at: string;
};

const SKD_ORDER = ['TWK', 'TIU', 'TKP'];
const dayFmt = (iso: string) =>
    new Date(iso).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
    });

export function StatStrip({ stats }: { stats: Stats }) {
    const items = [
        ['Try-out selesai', stats.taken],
        ['Skor terbaik', stats.best ?? '—'],
        ['Rata-rata skor', stats.average ?? '—'],
        [
            'Lolos ambang',
            stats.taken ? `${stats.passed} dari ${stats.taken}` : '—',
        ],
    ] as const;

    return (
        <dl className="grid grid-cols-2 overflow-hidden rounded-xl border bg-card xl:grid-cols-4">
            {items.map(([label, value], i) => (
                <div
                    key={label}
                    className={cn(
                        'p-4',
                        i % 2 === 1 && 'border-l',
                        i >= 2 && 'border-t xl:border-t-0',
                        i === 2 && 'xl:border-l',
                    )}
                >
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="mt-1 text-2xl font-semibold tabular-nums">
                        {value}
                    </dd>
                </div>
            ))}
        </dl>
    );
}

/**
 * One small chart per subtest (thresholds differ in scale: 65 vs 166), sharing the x-axis.
 * Hovering or focusing an attempt highlights it in every panel and names it below.
 */
export function ScoreProgress({ history }: { history: Attempt[] }) {
    const attempts = [...history].reverse(); // oldest first, left to right
    const [active, setActive] = useState<number | null>(null);
    const latest = attempts[attempts.length - 1];
    const sections = Object.keys(latest.passing_grade).sort(
        (a, b) =>
            (SKD_ORDER.indexOf(a) + 1 || 99) - (SKD_ORDER.indexOf(b) + 1 || 99),
    );
    const shown = attempts[active ?? attempts.length - 1];

    return (
        <figure className="rounded-xl border bg-card p-4 sm:p-5">
            <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold">Progres skor per subtes</span>
                <span className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-primary" />
                        Lolos ambang
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="size-2 rounded-full border-2 border-primary bg-card" />
                        Di bawah ambang
                    </span>
                </span>
            </figcaption>

            <div
                className="mt-4 grid gap-4 sm:grid-cols-3"
                onMouseLeave={() => setActive(null)}
            >
                {sections.map((section) => (
                    <SectionChart
                        key={section}
                        section={section}
                        attempts={attempts}
                        threshold={latest.passing_grade[section]}
                        active={active}
                        onActive={setActive}
                    />
                ))}
            </div>

            <p
                aria-live="polite"
                className="mt-4 rounded-md bg-muted/60 px-3 py-2 text-sm"
            >
                <span className="font-medium">{shown.name}</span>
                <span className="text-muted-foreground">
                    {' '}
                    · {dayFmt(shown.submitted_at)} ·{' '}
                </span>
                <span className="tabular-nums">
                    {sections
                        .map((s) => `${s} ${shown.scores[s] ?? 0}`)
                        .join(' · ')}{' '}
                    · total {shown.total}
                </span>
            </p>

            <table className="sr-only">
                <caption>Skor per try-out, dari yang terlama</caption>
                <thead>
                    <tr>
                        <th>Try-out</th>
                        {sections.map((s) => (
                            <th key={s}>{s}</th>
                        ))}
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody>
                    {attempts.map((a) => (
                        <tr key={a.id}>
                            <td>
                                {a.name}, {dayFmt(a.submitted_at)}
                            </td>
                            {sections.map((s) => (
                                <td key={s}>{a.scores[s] ?? 0}</td>
                            ))}
                            <td>{a.total}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </figure>
    );
}

function SectionChart({
    section,
    attempts,
    threshold,
    active,
    onActive,
}: {
    section: string;
    attempts: Attempt[];
    threshold: number;
    active: number | null;
    onActive: (i: number) => void;
}) {
    const values = attempts.map((a) => a.scores[section] ?? 0);
    const top = Math.max(threshold * 1.25, ...values) || 1;
    // Percent positions; a single attempt sits in the middle.
    const x = (i: number) =>
        attempts.length === 1 ? 50 : 4 + (i / (attempts.length - 1)) * 92;
    const y = (v: number) => 100 - (v / top) * 100;
    const last = values[values.length - 1];

    return (
        <div>
            <p className="flex items-baseline justify-between text-sm">
                <span className="font-medium">{section}</span>
                <span className="text-muted-foreground tabular-nums">
                    terakhir{' '}
                    <span
                        className={cn(
                            'font-semibold',
                            last >= threshold
                                ? 'text-foreground'
                                : 'text-destructive',
                        )}
                    >
                        {last}
                    </span>
                </span>
            </p>
            <div className="relative mt-2 h-28 border-b border-foreground/20">
                <span
                    aria-hidden
                    className="absolute inset-x-0 border-t border-dashed border-muted-foreground/60"
                    style={{ top: `${y(threshold)}%` }}
                />
                <span
                    aria-hidden
                    className="absolute right-0 -translate-y-full pb-0.5 text-[11px] text-muted-foreground tabular-nums"
                    style={{ top: `${y(threshold)}%` }}
                >
                    ambang {threshold}
                </span>
                <svg
                    aria-hidden
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="absolute inset-0 size-full overflow-visible"
                >
                    <polyline
                        points={values
                            .map((v, i) => `${x(i)},${y(v)}`)
                            .join(' ')}
                        fill="none"
                        className="stroke-primary"
                        strokeWidth={2}
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                    />
                </svg>
                {values.map((v, i) => (
                    <button
                        key={attempts[i].id}
                        type="button"
                        aria-label={`${attempts[i].name}, ${dayFmt(attempts[i].submitted_at)}: ${section} ${v}, ambang ${threshold}`}
                        onMouseEnter={() => onActive(i)}
                        onFocus={() => onActive(i)}
                        className="group absolute inset-y-0 w-6 -translate-x-1/2 outline-none"
                        style={{ left: `${x(i)}%` }}
                    >
                        <span
                            className={cn(
                                'absolute inset-y-0 left-1/2 w-px bg-foreground/15 opacity-0 transition-opacity group-focus-visible:opacity-100',
                                active === i && 'opacity-100',
                            )}
                        />
                        <span
                            className={cn(
                                'absolute left-1/2 size-2.5 -translate-1/2 rounded-full border-2 border-primary ring-2 ring-card transition-transform group-focus-visible:scale-150',
                                v >= threshold ? 'bg-primary' : 'bg-card',
                                active === i && 'scale-150',
                            )}
                            style={{ top: `${y(v)}%` }}
                        />
                    </button>
                ))}
            </div>
        </div>
    );
}

export function WeakTopics({ topics }: { topics: WeakTopic[] }) {
    return (
        <section
            aria-labelledby="weak-topics"
            className="rounded-xl border bg-card p-4 sm:p-5"
        >
            <h2 id="weak-topics" className="font-semibold">
                Topik terlemah
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
                Persentase poin dari semua try-out kamu. Pilih topik untuk
                membuka try-out terakhirnya.
            </p>
            <ol className="-mx-2 mt-3">
                {topics.map((t) => {
                    const pct = Math.round((t.score / t.max) * 100);

                    return (
                        <li key={t.id}>
                            <Link
                                href={result(t.session_id)}
                                className="group block rounded-md p-2 transition-colors outline-none hover:bg-muted/60 focus-visible:bg-muted"
                            >
                                <div className="flex items-baseline justify-between gap-3 text-sm">
                                    <span className="min-w-0">
                                        <span className="mr-1.5 rounded bg-muted px-1.5 py-0.5 text-xs font-medium">
                                            {t.type}
                                        </span>
                                        <span className="font-medium">
                                            {t.name}
                                        </span>
                                    </span>
                                    <span className="flex shrink-0 items-center gap-1 font-semibold tabular-nums">
                                        {pct}%
                                        <ChevronRight
                                            aria-hidden
                                            className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                                        />
                                    </span>
                                </div>
                                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                                    <div
                                        className="h-full origin-left animate-grow rounded-full bg-highlight"
                                        style={{ width: `${pct}%` }}
                                    />
                                </div>
                            </Link>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}

function duration(ms: number): string {
    const s = Math.max(0, Math.floor(ms / 1000));
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    const pad = (n: number) => String(n).padStart(2, '0');

    return d > 0 ? `${d} hari ${h} jam` : `${pad(h)}:${pad(m)}:${pad(s % 60)}`;
}

export function NextEventCard({ event }: { event: NextEvent }) {
    const now = useNow();
    const opens = Date.parse(event.opens_at);
    const open = now !== null && now >= opens;
    const when = new Date(event.opens_at).toLocaleString('id-ID', {
        dateStyle: 'full',
        timeStyle: 'short',
    });

    return (
        <section
            aria-labelledby="next-event"
            className="overflow-hidden rounded-xl border bg-card"
        >
            <div className="bg-highlight/15 p-4 sm:p-5">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <CalendarDays aria-hidden className="size-3.5" />
                    {open
                        ? 'Try-out akbar sedang berlangsung'
                        : 'Try-out akbar berikutnya'}
                </p>
                <h2 id="next-event" className="mt-1 font-semibold">
                    {event.name}
                </h2>
                <p className="mt-3 text-sm text-muted-foreground">
                    {open ? 'Ditutup dalam' : 'Dibuka dalam'}
                </p>
                <p className="text-2xl font-semibold tabular-nums" role="timer">
                    {now === null
                        ? '—'
                        : duration(
                              (open ? Date.parse(event.closes_at) : opens) -
                                  now,
                          )}
                </p>
            </div>
            <div className="flex items-center justify-between gap-3 border-t px-4 py-3 text-sm sm:px-5">
                <span className="text-muted-foreground">{when}</span>
                {open && (
                    <a
                        href={`#paket-${event.package_id}`}
                        className="shrink-0 font-medium text-primary underline-offset-4 hover:underline"
                    >
                        Kerjakan
                    </a>
                )}
            </div>
        </section>
    );
}
