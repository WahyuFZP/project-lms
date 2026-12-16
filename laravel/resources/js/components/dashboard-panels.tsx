import { Link } from '@inertiajs/react';
import { Check, Pencil, X } from 'lucide-react';
import { SUBTEST_VIVID, SubtestArt } from '@/components/card-art';
import { SKD_MAX, ThresholdBar } from '@/components/dashboard-insights';
import type {
    Attempt,
    Board,
    Formation,
    Stats,
    Study,
} from '@/components/dashboard-insights';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { useInitials } from '@/hooks/use-initials';
import { cn } from '@/lib/utils';
import { edit as profile } from '@/routes/profile';
import { show as ranking } from '@/routes/rankings';

const SUBTESTS = [
    ['TWK', 'Tes Wawasan Kebangsaan'],
    ['TIU', 'Tes Intelegensia Umum'],
    ['TKP', 'Tes Karakteristik Pribadi'],
] as const;
const SKD_TOTAL = Object.values(SKD_MAX).reduce((a, b) => a + b, 0);

/** One card per subtest: the average against its threshold, the number that decides a pass. */
export function SubtestCards({ history }: { history: Attempt[] }) {
    return (
        <section aria-labelledby="subtests">
            <h2 id="subtests" className="text-lg font-semibold">
                Rata-rata per subtes
            </h2>
            <p className="text-sm text-muted-foreground">
                {history.length
                    ? `Dari ${history.length} try-out SKD terakhir, dibanding ambang batas.`
                    : 'Terisi setelah kamu menyelesaikan try-out SKD pertama.'}
            </p>
            <ul className="mt-3 grid gap-4 sm:grid-cols-3 md:max-lg:grid-cols-1">
                {SUBTESTS.map(([key, name]) => {
                    const pass = history[0]?.passing_grade[key];
                    const avg = Math.round(
                        history.reduce((t, h) => t + (h.scores[key] ?? 0), 0) /
                            Math.max(1, history.length),
                    );
                    const ok = pass !== undefined && avg >= pass;

                    return (
                        <li
                            key={key}
                            className={`vivid vivid-${SUBTEST_VIVID[key]} flex flex-col gap-3 rounded-lg card-line p-4`}
                        >
                            <div className="flex items-center gap-3">
                                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                                    <SubtestArt type={key} className="size-8" />
                                </span>
                                <div className="min-w-0">
                                    <h3 className="font-semibold">{key}</h3>
                                    <p className="text-xs">{name}</p>
                                </div>
                            </div>
                            <dl className="mt-auto grid grid-cols-2 rounded-md bg-secondary px-3 py-2 [&>div+div]:border-l [&>div+div]:pl-3">
                                {[
                                    [
                                        'Rata-rata',
                                        pass === undefined ? '-' : avg,
                                    ],
                                    ['Ambang', pass ?? '-'],
                                ].map(([label, value]) => (
                                    <div key={label}>
                                        <dt className="text-xs">{label}</dt>
                                        <dd className="font-mono text-xl font-medium tabular-nums">
                                            {value}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                            {pass !== undefined && (
                                <div>
                                    <ThresholdBar
                                        score={avg}
                                        pass={pass}
                                        max={SKD_MAX[key]}
                                    />
                                    <p className="mt-2 flex items-center gap-1 text-xs">
                                        {ok ? (
                                            <Check
                                                aria-hidden
                                                className="size-4"
                                            />
                                        ) : (
                                            <X aria-hidden className="size-4" />
                                        )}
                                        {ok
                                            ? 'Di atas ambang'
                                            : `Kurang ${pass - avg} poin`}
                                    </p>
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

// Dates arrive as plain WIB days, so they are formatted in UTC to keep the day from shifting.
const dayFormat = (options: Intl.DateTimeFormatOptions) => {
    const f = new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', ...options });

    return (date: string) => f.format(new Date(`${date}T00:00:00Z`));
};
const weekday = dayFormat({ weekday: 'short' });
const longDay = dayFormat({ weekday: 'long', day: 'numeric', month: 'long' });
const month = dayFormat({ month: 'long', year: 'numeric' });

const GRID = [4, 3, 2, 1, 0];

/** Questions answered per day this week, try-out and practice stacked, against the daily target. */
export function StudyWeek({ study }: { study: Study }) {
    const peak = Math.max(
        study.target,
        ...study.week.map((d) => d.tryout + d.practice),
    );
    // Four even steps that land on round numbers, with headroom above the tallest bar.
    const step = Math.ceil((peak * 1.1) / 20) * 5;
    const pct = (n: number) => `${(n / (step * 4)) * 100}%`;

    return (
        <section
            aria-labelledby="study-week"
            className="flex flex-col rounded-lg card-line bg-card p-4 sm:p-5"
        >
            <h2 id="study-week" className="font-semibold">
                Soal dijawab minggu ini
            </h2>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <li className="flex items-center gap-1.5">
                    <span className="size-3 rounded-sm bg-primary" />
                    Try-out
                </li>
                <li className="flex items-center gap-1.5">
                    <span className="size-3 rounded-sm bg-primary-soft" />
                    Latihan
                </li>
                <li className="flex items-center gap-1.5">
                    <span className="w-4 border-t-2 border-dashed border-foreground" />
                    Target {study.target} soal
                </li>
            </ul>
            <div className="mt-5 grid min-h-52 flex-1 grid-cols-[2rem_1fr] grid-rows-[1fr_auto] gap-x-2">
                <div
                    aria-hidden
                    className="relative font-mono text-xs text-muted-foreground tabular-nums"
                >
                    {GRID.map((i) => (
                        <span
                            key={i}
                            className="absolute right-0 translate-y-1/2"
                            style={{ bottom: `${i * 25}%` }}
                        >
                            {i * step}
                        </span>
                    ))}
                </div>
                <div className="relative">
                    {GRID.map((i) => (
                        <span
                            key={i}
                            aria-hidden
                            className="absolute inset-x-0 border-t"
                            style={{ bottom: `${i * 25}%` }}
                        />
                    ))}
                    <ul className="relative grid h-full grid-cols-7 gap-1.5 sm:gap-3">
                        {study.week.map((d) => (
                            <li key={d.date} className="h-full">
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <button
                                            type="button"
                                            aria-label={`${longDay(d.date)}: ${d.tryout} soal try-out, ${d.practice} soal latihan`}
                                            className="mx-auto flex h-full w-full max-w-10 flex-col justify-end gap-0.5 rounded-t-md outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                        >
                                            {d.practice > 0 && (
                                                <span
                                                    className="block rounded-t-md bg-primary-soft"
                                                    style={{
                                                        height: pct(d.practice),
                                                    }}
                                                />
                                            )}
                                            {d.tryout > 0 && (
                                                <span
                                                    className={cn(
                                                        'block bg-primary',
                                                        !d.practice &&
                                                            'rounded-t-md',
                                                    )}
                                                    style={{
                                                        height: pct(d.tryout),
                                                    }}
                                                />
                                            )}
                                        </button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p className="font-medium">
                                            {longDay(d.date)}
                                        </p>
                                        <p>Try-out: {d.tryout} soal</p>
                                        <p>Latihan: {d.practice} soal</p>
                                    </TooltipContent>
                                </Tooltip>
                            </li>
                        ))}
                    </ul>
                    <span
                        aria-hidden
                        className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-foreground"
                        style={{ bottom: pct(study.target) }}
                    />
                </div>
                <ol
                    aria-hidden
                    className="col-start-2 mt-2 grid grid-cols-7 gap-1.5 text-center text-xs text-muted-foreground sm:gap-3"
                >
                    {study.week.map((d) => (
                        <li key={d.date}>{weekday(d.date)}</li>
                    ))}
                </ol>
            </div>
        </section>
    );
}

/** Best SKD score on a half ring out of the maximum, with the latest and average under it. */
export function ScoreGauge({
    stats,
    latest,
    board,
}: {
    stats: Stats;
    latest?: number;
    board: Board;
}) {
    const share = Math.min(1, (stats.best ?? 0) / SKD_TOTAL);

    return (
        <section
            aria-labelledby="gauge"
            className="vivid vivid-base relative isolate flex flex-col overflow-hidden rounded-lg card-line p-4 sm:p-5"
        >
            <div
                aria-hidden
                className="batik opacity-15 [--batik-fade:to_bottom]"
            />
            <h2 id="gauge" className="font-semibold">
                Skor SKD terbaik
            </h2>
            <div className="relative mx-auto my-auto w-full max-w-52 pt-4">
                <svg
                    aria-hidden
                    viewBox="0 0 200 112"
                    fill="none"
                    strokeWidth="16"
                    strokeLinecap="round"
                >
                    <path
                        d="M16 100a84 84 0 0 1 168 0"
                        className="stroke-muted"
                    />
                    {share > 0 && (
                        <path
                            d="M16 100a84 84 0 0 1 168 0"
                            pathLength={100}
                            strokeDasharray={`${share * 100} 200`}
                            className="stroke-primary"
                        />
                    )}
                </svg>
                <p className="absolute inset-x-0 bottom-0 text-center font-mono tabular-nums">
                    <span className="block text-4xl leading-tight font-medium">
                        {stats.best ?? '-'}
                    </span>
                    <span className="text-xs text-muted-foreground">
                        dari {SKD_TOTAL}
                    </span>
                </p>
            </div>
            <dl className="grid grid-cols-2 pt-5 text-center [&>div+div]:border-l">
                {[
                    ['Terakhir', latest ?? '-'],
                    ['Rata-rata', stats.average ?? '-'],
                ].map(([label, value]) => (
                    <div key={label}>
                        <dt className="text-xs text-muted-foreground">
                            {label}
                        </dt>
                        <dd className="font-mono text-lg font-medium tabular-nums">
                            {value}
                        </dd>
                    </div>
                ))}
            </dl>
            {board?.me && (
                <Link
                    href={ranking(board.event.id)}
                    className="mt-3 border-t pt-3 text-center text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                    Peringkat #{board.me.rank} dari {board.participants} peserta
                </Link>
            )}
        </section>
    );
}

/** Who is studying and how this week went; the ring around the avatar fills with today's target. */
export function ProfilePanel({
    name,
    avatar,
    formation,
    stats,
    attemptsLeft,
    study,
}: {
    name: string;
    avatar?: string;
    formation: Formation;
    stats: Stats;
    attemptsLeft: number;
    study: Study;
}) {
    const initials = useInitials()(name);
    const share = Math.min(1, study.today / study.target);

    return (
        <section
            aria-labelledby="profile"
            className="relative isolate overflow-hidden rounded-lg card-line bg-card p-4 text-center sm:p-5"
        >
            <div
                aria-hidden
                className="vivid vivid-deep absolute inset-x-0 top-0 -z-10 h-24"
            >
                <div className="batik z-0 opacity-20" />
            </div>
            <Button
                asChild
                variant="outline"
                size="icon"
                className="absolute top-3 right-3 bg-card"
            >
                <Link href={profile()} aria-label="Ubah profil">
                    <Pencil aria-hidden />
                </Link>
            </Button>
            <div className="relative mx-auto size-28 rounded-full bg-card">
                <svg
                    aria-hidden
                    viewBox="0 0 112 112"
                    fill="none"
                    strokeWidth="5"
                    strokeLinecap="round"
                    className="size-full -rotate-90"
                >
                    <circle cx="56" cy="56" r="53" className="stroke-muted" />
                    {share > 0 && (
                        <circle
                            cx="56"
                            cy="56"
                            r="53"
                            pathLength={100}
                            strokeDasharray={`${share * 100} 200`}
                            className="stroke-primary"
                        />
                    )}
                </svg>
                <Avatar className="absolute inset-2.5 size-auto">
                    {/* Decorative: the name is printed right below. */}
                    <AvatarImage src={avatar} alt="" className="bg-secondary" />
                    <AvatarFallback className="bg-secondary font-display text-2xl font-bold text-secondary-foreground">
                        {initials}
                    </AvatarFallback>
                </Avatar>
            </div>
            <h2 id="profile" className="mt-3 truncate text-lg font-semibold">
                {name}
            </h2>
            <p className="text-sm text-muted-foreground">
                {formation?.name ?? 'Formasi target belum dipilih'}
            </p>
            <p className="mt-1 text-sm">
                <span className="font-mono font-medium tabular-nums">
                    {study.today}/{study.target}
                </span>{' '}
                soal hari ini
            </p>
            <dl className="mt-4 grid grid-cols-2 border-t pt-4 [&>div+div]:border-l">
                {[
                    [
                        'Lolos ambang',
                        stats.taken ? `${stats.passed}/${stats.taken}` : '-',
                    ],
                    ['Sisa kuota', attemptsLeft],
                ].map(([label, value]) => (
                    <div key={label}>
                        <dt className="text-xs text-muted-foreground">
                            {label}
                        </dt>
                        <dd className="font-mono text-xl font-medium tabular-nums">
                            {value}
                        </dd>
                    </div>
                ))}
            </dl>
            <div className="mt-4 rounded-md border p-3">
                <p className="text-sm font-medium">{month(study.date)}</p>
                <ol
                    aria-label="Hari belajar minggu ini"
                    className="mt-2 grid grid-cols-7 text-xs"
                >
                    {study.week.map((d) => {
                        const today = d.date === study.date;

                        return (
                            <li
                                key={d.date}
                                aria-current={today ? 'date' : undefined}
                                className={cn(
                                    'flex flex-col items-center gap-1 rounded-md py-1.5',
                                    today &&
                                        'bg-primary text-primary-foreground',
                                )}
                            >
                                <span>{weekday(d.date)}</span>
                                <span className="font-mono text-sm font-medium tabular-nums">
                                    {Number(d.date.slice(-2))}
                                </span>
                                <span className="grid h-3 place-items-center">
                                    {d.tryout + d.practice > 0 && (
                                        <>
                                            <Check
                                                aria-hidden
                                                strokeWidth={3}
                                                className="size-3"
                                            />
                                            <span className="sr-only">
                                                belajar
                                            </span>
                                        </>
                                    )}
                                </span>
                            </li>
                        );
                    })}
                </ol>
            </div>
        </section>
    );
}
