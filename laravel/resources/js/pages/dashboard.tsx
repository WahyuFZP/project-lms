import { Form, Head, Link, usePage } from '@inertiajs/react';
import {
    CalendarDays,
    Check,
    ChevronRight,
    Clock,
    FileText,
    Megaphone,
} from 'lucide-react';
import { useState } from 'react';
import {
    FormationCard,
    GovBuilding,
    NextEventCard,
    ScoreProgress,
    StatStrip,
    StudyCard,
    WeakTopics,
} from '@/components/dashboard-insights';
import type {
    Attempt,
    Formation,
    NextEvent,
    Stats,
    Study,
    WeakTopic,
} from '@/components/dashboard-insights';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { useNow } from '@/hooks/use-now';
import { AkbarArt, FormationArt } from '@/components/card-art';
import { cn } from '@/lib/utils';
import { dashboard, packages as buyPackages } from '@/routes';
import { result, show } from '@/routes/exam';
import { start } from '@/routes/tryouts';
import type { Auth } from '@/types';

type Package = {
    id: number;
    name: string;
    duration_sec: number;
    skb: boolean;
    formation_code: string | null;
    question_count: number;
    event_id: number | null;
    opens_at: string | null;
    closes_at: string | null;
    startable: boolean;
    attempts: number;
    best: number | null;
    ever_passed: boolean;
};
type Active = {
    name: string;
    deadline_at: string;
    answered: number;
    total: number;
};
type Props = {
    packages: Package[];
    attemptsLeft: number;
    activeSessionId: string | null;
    active: Active | null;
    history: Attempt[];
    stats: Stats;
    weakTopics: WeakTopic[];
    nextEvent: NextEvent | null;
    study: Study;
    formation: Formation;
    announcements: Announcement[];
};
type Announcement = {
    id: number;
    title: string;
    body: string;
    published_at: string;
};

const FILTERS = [
    ['all', 'Semua'],
    ['todo', 'Belum dikerjakan'],
    ['done', 'Sudah dikerjakan'],
] as const;
type Filter = (typeof FILTERS)[number][0];

const fmt = (iso: string) =>
    new Date(iso).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });

export default function Dashboard({
    packages,
    attemptsLeft,
    activeSessionId,
    active,
    history,
    stats,
    weakTopics,
    nextEvent,
    study,
    formation,
    announcements,
}: Props) {
    // SKB scores use another scale and have no threshold, so the SKD chart leaves them out.
    const skdHistory = history.filter((h) => !h.skb);
    const { auth } = usePage<{ auth: Auth }>().props;
    const [filter, setFilter] = useState<Filter>('all');
    const shown = packages.filter(
        (p) =>
            filter === 'all' ||
            (filter === 'done' ? p.attempts > 0 : p.attempts === 0),
    );

    return (
        <>
            <Head title="Try-out" />
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 p-4 sm:p-6 lg:p-8">
                <header className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold sm:text-3xl">
                            Halo, {auth.user.name.split(' ')[0]}
                        </h1>
                        <p className="mt-1 text-muted-foreground">
                            Kerjakan satu paket, lalu pelajari pembahasannya
                            sebelum mencoba lagi.
                        </p>
                    </div>
                    <p
                        className={cn(
                            'rounded-md border px-3 py-1.5 text-sm',
                            attemptsLeft === 0 &&
                                'border-destructive/40 text-destructive',
                        )}
                    >
                        Sisa kuota{' '}
                        <span className="font-semibold tabular-nums">
                            {attemptsLeft}
                        </span>{' '}
                        kali
                    </p>
                </header>

                {announcements.length > 0 && (
                    <Announcements items={announcements} />
                )}

                {activeSessionId && active && (
                    <section aria-labelledby="resume" className="animate-rise">
                        <h2 id="resume" className="text-lg font-semibold">
                            Lanjutkan
                        </h2>
                        <ResumeCard id={activeSessionId} active={active} />
                    </section>
                )}

                <section
                    aria-labelledby="progress"
                    className="grid gap-4 lg:grid-cols-3"
                >
                    <div className="flex flex-col gap-4 lg:col-span-2">
                        <h2 id="progress" className="text-lg font-semibold">
                            Perkembangan
                        </h2>
                        <StatStrip stats={stats} />
                        {skdHistory.length > 0 ? (
                            <ScoreProgress history={skdHistory} />
                        ) : (
                            <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
                                Selesaikan satu try-out untuk melihat progres
                                skor TWK, TIU, dan TKP terhadap ambang batasnya.
                            </p>
                        )}
                    </div>
                    <div className="flex flex-col gap-4 lg:pt-11">
                        <StudyCard study={study} />
                        {nextEvent && <NextEventCard event={nextEvent} />}
                        <FormationCard formation={formation} />
                        {weakTopics.length > 0 && (
                            <WeakTopics topics={weakTopics} />
                        )}
                    </div>
                </section>

                <section aria-labelledby="packages">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2
                            id="packages"
                            className="flex items-center gap-2 text-lg font-semibold"
                        >
                            Paket try-out
                            <span className="rounded bg-muted px-1.5 py-0.5 font-sans text-xs font-medium text-muted-foreground tabular-nums">
                                {packages.length}
                            </span>
                        </h2>
                        <div
                            role="group"
                            aria-label="Saring paket"
                            className="flex gap-1 overflow-x-auto [scrollbar-width:none]"
                        >
                            {FILTERS.map(([key, label]) => (
                                <button
                                    key={key}
                                    type="button"
                                    aria-pressed={filter === key}
                                    onClick={() => setFilter(key)}
                                    className="h-10 shrink-0 rounded-full px-3.5 text-sm text-muted-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:bg-secondary aria-pressed:font-medium aria-pressed:text-foreground sm:h-8"
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {shown.length === 0 ? (
                        <p className="mt-6 rounded-lg border border-dashed p-8 text-center text-muted-foreground">
                            {packages.length === 0
                                ? 'Belum ada paket try-out yang terbit.'
                                : 'Tidak ada paket di kategori ini.'}
                        </p>
                    ) : (
                        <ul
                            key={filter}
                            className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                        >
                            {shown.map((p, i) => (
                                <li
                                    key={p.id}
                                    id={`paket-${p.id}`}
                                    className="animate-rise scroll-mt-20"
                                    style={{ animationDelay: `${i * 60}ms` }}
                                >
                                    <PackageCard
                                        p={p}
                                        locked={Boolean(activeSessionId)}
                                        noQuota={attemptsLeft === 0}
                                    />
                                </li>
                            ))}
                        </ul>
                    )}
                    {attemptsLeft === 0 && (
                        <p className="mt-3 text-sm text-muted-foreground">
                            Kuota habis.{' '}
                            <Link
                                href={buyPackages()}
                                className="font-medium text-primary underline-offset-4 hover:underline"
                            >
                                Beli paket
                            </Link>{' '}
                            untuk lanjut try-out.
                        </p>
                    )}
                </section>

                <section aria-labelledby="history">
                    <h2 id="history" className="text-lg font-semibold">
                        Riwayat
                    </h2>
                    {history.length === 0 ? (
                        <p className="mt-3 text-sm text-muted-foreground">
                            Skor try-out yang sudah kamu selesaikan muncul di
                            sini.
                        </p>
                    ) : (
                        <ul className="mt-3 divide-y overflow-hidden rounded-lg border bg-card">
                            {history.map((h) => (
                                <li key={h.id}>
                                    <Link
                                        href={result(h.id)}
                                        className="group flex items-center gap-4 px-4 py-3 transition-colors outline-none hover:bg-muted/60 focus-visible:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
                                    >
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate font-medium">
                                                {h.name}
                                            </span>
                                            <span className="block text-sm text-muted-foreground">
                                                {fmt(h.submitted_at)}
                                            </span>
                                        </span>
                                        <span className="text-right">
                                            <span className="block font-semibold tabular-nums">
                                                {h.total}
                                            </span>
                                            {h.skb ? (
                                                <span className="text-xs text-muted-foreground">
                                                    SKB
                                                </span>
                                            ) : (
                                                <PassLabel passed={h.passed} />
                                            )}
                                        </span>
                                        <ChevronRight
                                            aria-hidden
                                            className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                                        />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </>
    );
}

function Announcements({ items }: { items: Announcement[] }) {
    return (
        <section
            aria-labelledby="announcements"
            className="flex flex-col gap-3 rounded-xl border border-primary/30 bg-secondary/60 p-4 sm:p-5"
        >
            <h2
                id="announcements"
                className="flex items-center gap-2 font-semibold"
            >
                <Megaphone aria-hidden className="size-4 text-primary" />
                Pengumuman
            </h2>
            <ul className="flex flex-col divide-y divide-primary/15">
                {items.map((a) => (
                    <li key={a.id} className="py-2 first:pt-0 last:pb-0">
                        <p className="font-medium">{a.title}</p>
                        <p className="text-xs text-muted-foreground">
                            {fmt(a.published_at)}
                        </p>
                        <p className="mt-1 text-sm whitespace-pre-line">
                            {a.body}
                        </p>
                    </li>
                ))}
            </ul>
        </section>
    );
}

function PassLabel({ passed }: { passed: boolean }) {
    return (
        <span
            className={cn(
                'text-xs font-medium',
                passed ? 'text-primary' : 'text-destructive',
            )}
        >
            {passed ? 'Lolos' : 'Belum lolos'}
        </span>
    );
}

/** The exam navigator in miniature, so every card reads as "a set of questions". */
function Navigator({
    filled,
    tone,
    className,
}: {
    filled: number;
    tone: 'primary' | 'highlight';
    className?: string;
}) {
    return (
        <div
            aria-hidden
            className={cn(
                'grid h-full grid-cols-10 content-center gap-1 p-4',
                tone === 'primary' ? 'bg-secondary' : 'bg-highlight/15',
                className,
            )}
        >
            {Array.from({ length: 30 }, (_, i) => (
                <span
                    key={i}
                    className={cn(
                        'aspect-square rounded-[3px] border',
                        i < filled
                            ? tone === 'primary'
                                ? 'border-primary bg-primary'
                                : 'border-highlight bg-highlight'
                            : 'border-foreground/10 bg-card',
                    )}
                />
            ))}
        </div>
    );
}

function ResumeCard({ id, active }: { id: string; active: Active }) {
    const left = useCountdown(active.deadline_at);
    const pct = active.total ? (active.answered / active.total) * 100 : 0;

    return (
        <div className="mt-3 overflow-hidden rounded-xl border bg-card shadow-xs">
            <div className="flex flex-col sm:flex-row">
                <div className="h-24 sm:h-auto sm:w-52">
                    <Navigator
                        filled={Math.round(pct * 0.3)}
                        tone="highlight"
                    />
                </div>
                <div className="flex flex-1 flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                    <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-muted-foreground">
                            Sedang berjalan
                        </p>
                        <p className="mt-0.5 truncate font-semibold">
                            {active.name}
                        </p>
                        <div className="mt-3 flex items-center gap-3 text-sm">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted sm:max-w-56">
                                <div
                                    className="h-full origin-left animate-grow rounded-full bg-primary"
                                    style={{ width: `${pct}%` }}
                                />
                            </div>
                            <span className="text-muted-foreground tabular-nums">
                                {active.answered}/{active.total} dijawab
                            </span>
                        </div>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-1.5 text-sm tabular-nums">
                            <Clock aria-hidden className="size-4" />
                            {left}
                        </span>
                        <Button variant="highlight" asChild>
                            <Link href={show(id)}>Lanjutkan ujian</Link>
                        </Button>
                    </div>
                </div>
            </div>
            <p className="border-t bg-muted/50 px-4 py-2.5 text-sm text-muted-foreground sm:px-5">
                Waktu tetap berjalan walau halaman ditutup. Jawaban yang sudah
                masuk aman.
            </p>
        </div>
    );
}

function useCountdown(deadline: string): string {
    const now = useNow();

    if (now === null) {
        return '--:--';
    }

    const s = Math.max(0, Math.floor((Date.parse(deadline) - now) / 1000));
    const pad = (n: number) => String(n).padStart(2, '0');

    return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

function PackageCard({
    p,
    locked,
    noQuota,
}: {
    p: Package;
    locked: boolean;
    noQuota: boolean;
}) {
    const event = Boolean(p.event_id);
    const done = p.attempts > 0;
    const notYet = event && p.opens_at && Date.parse(p.opens_at) > Date.now();

    return (
        <article className="flex h-full flex-col overflow-hidden rounded-xl border bg-card shadow-xs transition-shadow hover:shadow-md">
            <div
                className={cn(
                    'relative h-32 overflow-hidden',
                    event
                        ? 'bg-highlight/15 text-highlight'
                        : 'bg-secondary text-primary',
                )}
            >
                {event ? (
                    <AkbarArt className="absolute -right-4 -bottom-2 h-32" />
                ) : p.skb ? (
                    <FormationArt
                        code={p.formation_code}
                        className="absolute -right-2 -bottom-3 h-32 opacity-30"
                    />
                ) : (
                    <GovBuilding className="absolute -right-4 -bottom-3 h-36 opacity-30" />
                )}
                <span className="absolute top-3 left-3 rounded bg-foreground/80 px-2 py-0.5 text-xs font-medium text-background">
                    {p.question_count} soal
                </span>
                {done && (
                    <span className="absolute bottom-3 left-3 flex items-center gap-1 rounded bg-card px-2 py-0.5 text-xs font-medium text-foreground">
                        <Check aria-hidden className="size-3.5 text-primary" />
                        Sudah dikerjakan {p.attempts}×
                    </span>
                )}
            </div>
            <div className="flex flex-1 flex-col gap-3 p-4">
                <div>
                    <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        {event ? (
                            <CalendarDays aria-hidden className="size-3.5" />
                        ) : (
                            <FileText aria-hidden className="size-3.5" />
                        )}
                        {event
                            ? 'Try-out akbar'
                            : p.skb
                              ? 'Try-out SKB'
                              : 'Paket latihan'}
                    </p>
                    <h3 className="mt-1 font-semibold">{p.name}</h3>
                </div>
                <p className="flex flex-wrap gap-1.5 text-xs">
                    <span className="rounded bg-muted px-2 py-0.5">
                        {Math.round(p.duration_sec / 60)} menit
                    </span>
                    {event && p.opens_at && p.closes_at && (
                        <span className="rounded bg-muted px-2 py-0.5">
                            {fmt(p.opens_at)} – {fmt(p.closes_at)}
                        </span>
                    )}
                </p>
                <div className="mt-auto flex items-end justify-between gap-3 border-t pt-3">
                    <p className="text-sm">
                        {done ? (
                            <>
                                <span className="text-muted-foreground">
                                    Skor terbaik{' '}
                                </span>
                                <span className="font-semibold tabular-nums">
                                    {p.best}
                                </span>
                                {!p.skb && (
                                    <span className="block">
                                        <PassLabel passed={p.ever_passed} />
                                    </span>
                                )}
                            </>
                        ) : (
                            <span className="text-muted-foreground">
                                Belum dikerjakan
                            </span>
                        )}
                    </p>
                    {!locked && (
                        <Form {...start.form(p.id)} className="text-right">
                            {({ processing, errors }) => (
                                <>
                                    <Button
                                        size="sm"
                                        variant={done ? 'outline' : 'default'}
                                        disabled={
                                            processing ||
                                            noQuota ||
                                            !p.startable
                                        }
                                    >
                                        {!p.startable
                                            ? notYet
                                                ? 'Belum dibuka'
                                                : 'Sudah ditutup'
                                            : done
                                              ? 'Ulangi'
                                              : 'Mulai'}
                                    </Button>
                                    <InputError message={errors.start} />
                                </>
                            )}
                        </Form>
                    )}
                </div>
            </div>
        </article>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Try-out', href: dashboard() }],
};
