import { CardBanner, FormationArt } from '@/components/card-art';
import { Link } from '@inertiajs/react';
import {
    CalendarDays,
    ChevronRight,
    Check,
    Flame,
    Trophy,
    Users,
    X,
} from 'lucide-react';
import { useState } from 'react';
import { useInitials } from '@/hooks/use-initials';
import { useNow } from '@/hooks/use-now';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { show as exam } from '@/routes/exam';
import { index as practice, show as practiceTopic } from '@/routes/practice';
import { edit as profile } from '@/routes/profile';
import { index as rankings, show as ranking } from '@/routes/rankings';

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

export function ProfileCard({
    name,
    avatar,
    formation,
    stats,
    attemptsLeft,
}: {
    name: string;
    avatar?: string;
    formation: Formation;
    stats: Stats;
    attemptsLeft: number;
}) {
    const items: [string, string | number][] = [
        ['Skor terbaik', stats.best ?? '-'],
        ['Rata-rata', stats.average ?? '-'],
        ['Lolos ambang', stats.taken ? `${stats.passed}/${stats.taken}` : '-'],
        ['Sisa kuota', attemptsLeft],
    ];

    return (
        <section
            aria-labelledby="profile"
            className="vivid vivid-blue rounded-lg border p-4 shadow-sm sm:p-5"
        >
            <div className="flex items-center gap-3">
                <Initials
                    name={name}
                    src={avatar}
                    className="size-14 text-lg ring-2 ring-primary ring-offset-2 ring-offset-card"
                />
                <div className="min-w-0">
                    <h2 id="profile" className="truncate font-semibold">
                        {name}
                    </h2>
                    <p className="truncate text-sm text-muted-foreground">
                        {formation
                            ? `Target formasi ${formation.code}`
                            : 'Formasi target belum dipilih'}
                    </p>
                </div>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t pt-4">
                {items.map(([label, value]) => (
                    <div key={label}>
                        <dt className="text-xs text-muted-foreground">
                            {label}
                        </dt>
                        <dd
                            className={cn(
                                'font-mono text-xl font-medium tabular-nums',
                                label === 'Sisa kuota' &&
                                    attemptsLeft === 0 &&
                                    'text-destructive',
                            )}
                        >
                            {value}
                        </dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}

// Maximum points per SKD subtest (TWK 30×5, TIU 35×5, TKP 45×5).
const SKD_MAX: Record<string, number> = { TWK: 150, TIU: 175, TKP: 225 };

export function SubtestAverages({ history }: { history: Attempt[] }) {
    const rows = SKD_ORDER.map((sec) => ({
        sec,
        avg: Math.round(
            history.reduce((t, h) => t + (h.scores[sec] ?? 0), 0) /
                Math.max(1, history.length),
        ),
        pass: history[0]?.passing_grade[sec] ?? 0,
        max: SKD_MAX[sec],
    }));

    return (
        <section
            aria-labelledby="subtests"
            className="vivid vivid-purple h-full rounded-lg border p-4 shadow-sm sm:p-5"
        >
            <h2 id="subtests" className="font-semibold">
                Rata-rata per subtes
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
                {history.length
                    ? `Dari ${history.length} try-out SKD terakhir, dibanding ambang batas.`
                    : 'Muncul setelah kamu menyelesaikan try-out SKD pertama.'}
            </p>
            {history.length > 0 && (
                <ul className="mt-4 flex flex-col gap-3">
                    {rows.map((r) => {
                        const ok = r.avg >= r.pass;

                        return (
                            <li key={r.sec}>
                                <div className="flex items-baseline justify-between gap-2 text-sm">
                                    <span className="font-medium">{r.sec}</span>
                                    <span className="font-mono tabular-nums">
                                        {r.avg}
                                        <span className="text-muted-foreground">
                                            {' '}
                                            / ambang {r.pass}
                                        </span>
                                    </span>
                                </div>
                                <div className="relative mt-1.5 h-2 rounded-full bg-muted">
                                    <div
                                        className={cn(
                                            'h-full rounded-full',
                                            ok
                                                ? 'bg-primary'
                                                : 'bg-destructive',
                                        )}
                                        style={{
                                            width: `${Math.min(100, (r.avg / r.max) * 100)}%`,
                                        }}
                                    />
                                    <span
                                        aria-hidden
                                        className="absolute -top-1 h-4 w-0.5 rounded-full bg-foreground"
                                        style={{
                                            left: `${(r.pass / r.max) * 100}%`,
                                        }}
                                    />
                                </div>
                                <p
                                    className={cn(
                                        'mt-1 flex items-center gap-1 text-xs',
                                        ok
                                            ? 'text-primary'
                                            : 'text-destructive',
                                    )}
                                >
                                    {ok ? (
                                        <Check aria-hidden className="size-4" />
                                    ) : (
                                        <X aria-hidden className="size-4" />
                                    )}
                                    {ok
                                        ? 'Di atas ambang'
                                        : `Kurang ${r.pass - r.avg} poin`}
                                </p>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}

export type Board = {
    event: { id: number; name: string };
    top: Row[];
    me: { rank: number; total: number } | null;
    participants: number;
} | null;

type Row = {
    rank: number;
    total: number;
    name: string;
    isMe: boolean;
    avatar: string;
};

function Initials({
    name,
    src,
    className,
}: {
    name: string;
    src?: string;
    className?: string;
}) {
    const initials = useInitials()(name);

    return (
        <Avatar className={className}>
            {/* Decorative: the name is always printed next to it. */}
            <AvatarImage src={src} alt="" className="bg-secondary" />
            <AvatarFallback className="bg-secondary font-display font-bold text-secondary-foreground">
                {initials}
            </AvatarFallback>
        </Avatar>
    );
}

function Podium({ row, first }: { row: Row; first: boolean }) {
    return (
        <li
            className={cn(
                'row-start-1 flex min-w-0 flex-col items-center text-center',
                // Fixed columns so the winner stays centred even with fewer than three rows.
                first
                    ? 'col-start-2'
                    : row.rank === 2
                      ? 'col-start-1 pt-6'
                      : 'col-start-3 pt-6',
            )}
        >
            <div className="relative">
                <Initials
                    name={row.name}
                    src={row.avatar}
                    className={cn(
                        'ring-2 ring-offset-2 ring-offset-card',
                        first
                            ? 'size-16 text-lg ring-primary'
                            : 'size-12 ring-border',
                    )}
                />
                <span
                    className={cn(
                        'absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-md px-1.5 font-mono text-xs font-medium tabular-nums',
                        first
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-foreground',
                    )}
                >
                    #{row.rank}
                </span>
            </div>
            <p className="mt-3 w-full truncate text-sm font-semibold">
                {row.name}
                {row.isMe && <span className="sr-only"> (kamu)</span>}
            </p>
            <p className="font-mono text-sm text-muted-foreground tabular-nums">
                {row.total}
            </p>
        </li>
    );
}

export function Leaderboard({ board }: { board: Board }) {
    const podium = board?.top.slice(0, 3) ?? [];
    const rest = board?.top.slice(3) ?? [];

    return (
        <section
            aria-labelledby="leaderboard"
            className="rounded-lg border bg-card shadow-sm p-4 sm:p-5"
        >
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <h2 id="leaderboard" className="font-semibold">
                        Papan peringkat
                    </h2>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                        {board
                            ? `${board.event.name}, ${board.participants} peserta`
                            : 'Try-out akbar nasional'}
                    </p>
                </div>
                <Trophy
                    aria-hidden
                    className="size-5 shrink-0 text-muted-foreground"
                />
            </div>
            {!board ? (
                <p className="mt-4 text-sm text-muted-foreground">
                    Peringkat muncul setelah try-out akbar pertama selesai
                    dinilai.{' '}
                    <Link
                        href={rankings()}
                        className="font-medium text-primary underline-offset-4 hover:underline"
                    >
                        Lihat daftar try-out akbar
                    </Link>
                </p>
            ) : (
                <>
                    <ol
                        aria-label="Tiga teratas"
                        className="mt-5 grid grid-cols-3 items-start gap-2"
                    >
                        {podium.map((r) => (
                            <Podium
                                key={r.rank + r.name}
                                row={r}
                                first={r.rank === 1}
                            />
                        ))}
                    </ol>
                    {rest.length > 0 && (
                        <ol start={4} className="mt-4 divide-y border-t">
                            {rest.map((r) => (
                                <li
                                    key={r.rank + r.name}
                                    className={cn(
                                        'flex items-center gap-3 py-2.5',
                                        r.isMe &&
                                            '-mx-2 rounded-md bg-secondary px-2',
                                    )}
                                >
                                    <span className="w-6 shrink-0 font-mono text-sm text-muted-foreground tabular-nums">
                                        {r.rank}
                                    </span>
                                    <Initials
                                        name={r.name}
                                        src={r.avatar}
                                        className="size-8 text-xs"
                                    />
                                    <span className="min-w-0 flex-1 truncate text-sm">
                                        {r.name}
                                        {r.isMe && (
                                            <span className="text-muted-foreground">
                                                {' '}
                                                (kamu)
                                            </span>
                                        )}
                                    </span>
                                    <span className="font-mono text-sm tabular-nums">
                                        {r.total}
                                    </span>
                                </li>
                            ))}
                        </ol>
                    )}
                    {board.me && !board.top.some((r) => r.isMe) && (
                        <p className="mt-3 rounded-md bg-secondary px-3 py-2 text-sm text-secondary-foreground">
                            Posisimu{' '}
                            <span className="font-mono font-medium tabular-nums">
                                #{board.me.rank}
                            </span>{' '}
                            dengan skor{' '}
                            <span className="font-mono tabular-nums">
                                {board.me.total}
                            </span>
                        </p>
                    )}
                    <Link
                        href={ranking(board.event.id)}
                        className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
                    >
                        Lihat semua peringkat
                        <ChevronRight aria-hidden className="size-4" />
                    </Link>
                    <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">
                        Avatar: Ramy Wafaa,{' '}
                        <a
                            href="https://creativecommons.org/licenses/by/2.5/"
                            className="underline underline-offset-2 hover:text-foreground"
                            rel="license noopener"
                            target="_blank"
                        >
                            CC BY 2.5
                        </a>
                    </p>
                </>
            )}
        </section>
    );
}

export type Study = { today: number; target: number; streak: number };

type Quest = {
    title: string;
    detail: string;
    value: number;
    max: number;
    label?: string;
    href: ReturnType<typeof practice>;
    action: string;
};

export function DailyQuests({
    study,
    weak,
    active,
}: {
    study: Study;
    weak?: WeakTopic;
    active: { id: string; answered: number; total: number } | null;
}) {
    const quests: Quest[] = [
        {
            title: `Jawab ${study.target} soal hari ini`,
            detail: 'Dihitung dari try-out dan latihan.',
            value: study.today,
            max: study.target,
            href: practice(),
            action: 'Mulai latihan',
        },
        ...(active
            ? [
                  {
                      title: 'Selesaikan try-out yang berjalan',
                      detail: 'Waktu tetap berjalan walau halaman ditutup.',
                      value: active.answered,
                      max: active.total,
                      href: exam(active.id),
                      action: 'Lanjutkan',
                  },
              ]
            : []),
        ...(weak
            ? [
                  {
                      title: `Perkuat ${weak.name}`,
                      detail: `Topik ${weak.type} dengan persentase poin terendah.`,
                      value: weak.score,
                      max: weak.max,
                      label: `${Math.round((weak.score / weak.max) * 100)}% poin`,
                      href: practiceTopic(weak.id),
                      action: 'Latih topik',
                  },
              ]
            : []),
    ];

    return (
        <section
            aria-labelledby="quests"
            className="vivid vivid-orange h-full rounded-lg border p-4 shadow-sm sm:p-5"
        >
            <div className="flex items-start justify-between gap-3">
                <h2 id="quests" className="font-semibold">
                    Misi hari ini
                </h2>
                <p
                    className={cn(
                        'flex shrink-0 items-center gap-1 rounded-md px-2 py-1 font-mono text-sm font-medium tabular-nums',
                        study.streak > 0
                            ? 'bg-secondary text-secondary-foreground'
                            : 'bg-muted text-muted-foreground',
                    )}
                >
                    <Flame aria-hidden className="size-4" />
                    {study.streak} hari
                    <span className="sr-only">berturut-turut</span>
                </p>
            </div>
            <ul className="mt-3 divide-y">
                {quests.map((q) => {
                    const done = q.value >= q.max;

                    return (
                        <li key={q.title} className="py-3 first:pt-0 last:pb-0">
                            <div className="flex items-start gap-3">
                                <span
                                    aria-hidden
                                    className={cn(
                                        'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2',
                                        done
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-input',
                                    )}
                                >
                                    {done && <Check className="size-3" />}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold">
                                        {q.title}
                                        {done && (
                                            <span className="sr-only">
                                                {' '}
                                                (selesai)
                                            </span>
                                        )}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        {q.detail}
                                    </p>
                                    <div
                                        role="progressbar"
                                        aria-label={q.title}
                                        aria-valuemin={0}
                                        aria-valuemax={q.max}
                                        aria-valuenow={Math.min(q.value, q.max)}
                                        className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
                                    >
                                        <div
                                            className="h-full rounded-full bg-primary"
                                            style={{
                                                width: `${Math.min(100, (q.value / Math.max(1, q.max)) * 100)}%`,
                                            }}
                                        />
                                    </div>
                                    <div className="mt-2 flex items-center justify-between gap-2">
                                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                                            {q.label ?? `${q.value}/${q.max}`}
                                        </span>
                                        {!done && (
                                            <Link
                                                href={q.href}
                                                className="inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-sm font-medium text-primary hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                            >
                                                {q.action}
                                                <ChevronRight
                                                    aria-hidden
                                                    className="size-4"
                                                />
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </li>
                    );
                })}
            </ul>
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
            className="overflow-hidden rounded-lg border bg-card shadow-sm"
        >
            <CardBanner art={<FormationArt code={formation?.code} />}>
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Users aria-hidden className="size-3.5" />
                    Posisi di formasi
                </p>
                <h2 id="formation" className="leading-snug font-semibold">
                    {formation
                        ? formation.name
                        : 'Formasi target belum dipilih'}
                </h2>
            </CardBanner>
            <div className="p-4 sm:p-5">
                {!formation ? (
                    <>
                        <p className="text-sm text-muted-foreground">
                            Pilih formasi di profil untuk membandingkan skormu
                            dengan peserta lain yang mengincar formasi yang
                            sama.
                        </p>
                        <Link
                            href={profile()}
                            className="mt-3 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
                        >
                            Pilih formasi
                        </Link>
                    </>
                ) : !r ? (
                    <p className="text-sm text-muted-foreground">
                        Peringkatmu di formasi ini muncul setelah kamu ikut
                        try-out akbar.
                    </p>
                ) : (
                    <>
                        <p className="text-2xl font-semibold font-mono tabular-nums">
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
            </div>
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
        <figure className="rounded-lg border bg-card shadow-sm p-4 sm:p-5">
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
                <span className="font-mono tabular-nums">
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
                <span className="text-muted-foreground font-mono tabular-nums">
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
                    className="absolute right-0 -translate-y-full pb-0.5 text-xs text-muted-foreground font-mono tabular-nums"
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
            className="rounded-lg border bg-card shadow-sm p-4 sm:p-5"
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
                                    <span className="flex shrink-0 items-center gap-1 font-semibold font-mono tabular-nums">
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
            className="overflow-hidden rounded-lg border bg-card shadow-sm"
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
                <p
                    className="text-2xl font-semibold font-mono tabular-nums"
                    role="timer"
                >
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
