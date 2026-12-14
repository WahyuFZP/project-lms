import { FormationArt } from '@/components/card-art';
import { Link } from '@inertiajs/react';
import {
    Award,
    CalendarDays,
    ChevronRight,
    ClipboardCheck,
    Flame,
    Gauge,
    Target,
    Users,
} from 'lucide-react';
import { useState } from 'react';
import { useNow } from '@/hooks/use-now';
import { cn } from '@/lib/utils';
import { index as practice, show as practiceTopic } from '@/routes/practice';
import { edit as profile } from '@/routes/profile';
import { show as ranking } from '@/routes/rankings';

export type Attempt = {
    id: string;
    name: string;
    submitted_at: string;
    total: number;
    passed: boolean;
    scores: Record<string, number>;
    passing_grade: Record<string, number>;
    skb: boolean;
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
    // The best score is the number the user is chasing, so it alone gets the orange accent.
    const items = [
        ['Try-out selesai', stats.taken, ClipboardCheck, false],
        ['Skor terbaik', stats.best ?? '—', Award, true],
        ['Rata-rata skor', stats.average ?? '—', Gauge, false],
        [
            'Lolos ambang',
            stats.taken ? `${stats.passed} dari ${stats.taken}` : '—',
            Target,
            false,
        ],
    ] as const;

    return (
        <dl className="grid grid-cols-2 overflow-hidden rounded-xl border bg-card shadow-sm xl:grid-cols-4">
            {items.map(([label, value, Icon, accent], i) => (
                <div
                    key={label}
                    className={cn(
                        // dt and dd must be direct children of this div (HTML dl rules), so grid places the icon beside them.
                        'grid content-start gap-x-3 p-4 sm:grid-cols-[auto_1fr] sm:items-center xl:grid-cols-1',
                        i % 2 === 1 && 'border-l',
                        i >= 2 && 'border-t xl:border-t-0',
                        i === 2 && 'xl:border-l',
                    )}
                >
                    <span
                        aria-hidden
                        className={cn(
                            'mb-3 grid size-10 shrink-0 place-items-center rounded-lg sm:row-span-2 sm:mb-0 xl:mb-3',
                            accent
                                ? 'bg-highlight/15 text-[#b8441c] dark:text-highlight'
                                : 'bg-secondary text-secondary-foreground',
                        )}
                    >
                        <Icon className="size-5" />
                    </span>
                    <dt className="min-w-0 text-sm text-muted-foreground sm:self-end xl:self-auto">
                        {label}
                    </dt>
                    <dd className="min-w-0 text-2xl font-semibold tabular-nums sm:self-start xl:self-auto">
                        {value}
                    </dd>
                </div>
            ))}
        </dl>
    );
}

export type Study = { today: number; target: number; streak: number };

export function StudyCard({ study }: { study: Study }) {
    const pct = Math.min(100, (study.today / study.target) * 100);
    const met = study.today >= study.target;

    return (
        <section
            aria-labelledby="study"
            className="rounded-xl border bg-card p-4 shadow-sm sm:p-5"
        >
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 id="study" className="font-semibold">
                        Target harian
                    </h2>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                        Soal dijawab hari ini, dari try-out dan latihan.
                    </p>
                </div>
                <p
                    className={cn(
                        'flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-sm font-semibold tabular-nums',
                        study.streak > 0
                            ? 'bg-highlight/15 text-[#b8441c] dark:text-highlight'
                            : 'bg-muted text-muted-foreground',
                    )}
                >
                    <Flame aria-hidden className="size-4" />
                    {study.streak} hari
                    <span className="sr-only">berturut-turut</span>
                </p>
            </div>
            <p className="mt-3 text-2xl font-semibold tabular-nums">
                {study.today}
                <span className="text-base font-normal text-muted-foreground">
                    {' '}
                    / {study.target} soal
                </span>
            </p>
            <div
                role="progressbar"
                aria-label="Target harian"
                aria-valuemin={0}
                aria-valuemax={study.target}
                aria-valuenow={Math.min(study.today, study.target)}
                className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
            >
                <div
                    className="h-full origin-left animate-grow rounded-full bg-primary"
                    style={{ width: `${pct}%` }}
                />
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
                {met
                    ? 'Target hari ini tercapai. Lanjutkan besok agar streak tidak putus.'
                    : study.streak > 0
                      ? 'Jawab minimal satu soal hari ini agar streak tidak putus.'
                      : 'Jawab satu soal hari ini untuk memulai streak.'}{' '}
                {!met && (
                    <Link
                        href={practice()}
                        className="font-medium text-primary underline-offset-4 hover:underline"
                    >
                        Latihan topik
                    </Link>
                )}
            </p>
        </section>
    );
}

export type Formation = {
    code: string;
    name: string;
    rank: {
        rank: number;
        total: number;
        event_id: number;
        event: string;
        participants: number;
    } | null;
} | null;

export function FormationCard({ formation }: { formation: Formation }) {
    const r = formation?.rank;

    return (
        <section
            aria-labelledby="formation"
            className="overflow-hidden rounded-xl border bg-card p-4 sm:p-5"
        >
            <div className="relative -mx-4 -mt-4 mb-4 h-20 overflow-hidden bg-secondary text-primary sm:-mx-5 sm:-mt-5">
                <FormationArt
                    code={formation?.code}
                    className="absolute -right-2 -bottom-3 h-28 opacity-30"
                />
            </div>
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Users aria-hidden className="size-3.5" />
                Posisi di formasi
            </p>
            {!formation ? (
                <>
                    <h2 id="formation" className="mt-1 font-semibold">
                        Formasi target belum dipilih
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Pilih formasi di profil untuk membandingkan skormu
                        dengan peserta lain yang mengincar formasi yang sama.
                    </p>
                    <Link
                        href={profile()}
                        className="mt-3 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
                    >
                        Pilih formasi
                    </Link>
                </>
            ) : !r ? (
                <>
                    <h2 id="formation" className="mt-1 font-semibold">
                        {formation.name}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Peringkatmu di formasi ini muncul setelah kamu ikut
                        try-out akbar.
                    </p>
                </>
            ) : (
                <>
                    <h2 id="formation" className="mt-1 font-semibold">
                        {formation.name}
                    </h2>
                    <p className="mt-2 text-2xl font-semibold tabular-nums">
                        #{r.rank}
                        <span className="text-base font-normal text-muted-foreground">
                            {' '}
                            dari {r.participants} peserta
                        </span>
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Skor {r.total} di {r.event}, masuk{' '}
                        {Math.max(
                            1,
                            Math.ceil((r.rank / r.participants) * 100),
                        )}
                        % teratas.
                    </p>
                    <Link
                        href={ranking(r.event_id, {
                            query: { scope: 'formation' },
                        })}
                        className="mt-3 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
                    >
                        Lihat ranking formasi
                    </Link>
                </>
            )}
        </section>
    );
}

/** Original line drawing of a columned government building: decoration only, no institution's emblem. */
export function GovBuilding({ className }: { className?: string }) {
    return (
        <svg
            aria-hidden
            viewBox="0 0 160 120"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinejoin="round"
            className={className}
        >
            <path d="M12 42 80 8l68 34Z" />
            <circle cx="80" cy="30" r="5" />
            <path d="M16 42h128v10H16zM6 112h148M12 104h136v8H12zM18 96h124v8H18z" />
            {[28, 54, 80, 106, 132].map((x) => (
                <path
                    key={x}
                    d={`M${x - 6} 52h12M${x - 4} 52v44M${x + 4} 52v44M${x - 6} 96h12`}
                />
            ))}
        </svg>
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
                latihan 10 soal tanpa memakai kuota.
            </p>
            <ol className="-mx-2 mt-3">
                {topics.map((t) => {
                    const pct = Math.round((t.score / t.max) * 100);

                    return (
                        <li key={t.id}>
                            <Link
                                href={practiceTopic(t.id)}
                                className="group block rounded-md p-2 transition-colors outline-none hover:bg-muted/60 focus-visible:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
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
