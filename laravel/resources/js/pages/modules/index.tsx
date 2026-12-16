import { Head, Link } from '@inertiajs/react';
import { CheckCircle2, PlayCircle } from 'lucide-react';
import { CardBanner, SUBTEST_VIVID, SubtestArt } from '@/components/card-art';
import { index, show } from '@/routes/modules';

type Module = {
    id: number;
    title: string;
    summary: string;
    video_id: string | null;
    topic_id: number;
    type: string;
    topic: string;
    done: boolean;
};
type Recommended = {
    id: number;
    reason: 'weak' | 'next';
    pct: number | null;
} | null;

export default function ModuleIndex({
    modules,
    recommended,
}: {
    modules: Module[];
    recommended: Recommended;
}) {
    const done = modules.filter((m) => m.done).length;
    const pick = recommended && modules.find((m) => m.id === recommended.id);
    const sections = [...new Set(modules.map((m) => m.type))];

    const bySection = sections.map((type) => {
        const items = modules.filter((m) => m.type === type);

        return {
            type,
            items,
            done: items.filter((m) => m.done).length,
        };
    });

    return (
        <>
            <Head title="Materi" />
            <div className="mx-auto grid w-full max-w-7xl gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:p-8">
                <div className="flex min-w-0 flex-col gap-6">
                    <div>
                        <h1 className="text-3xl leading-tight font-bold tracking-tight">
                            Materi
                        </h1>
                        <p className="mt-1 text-muted-foreground">
                            Baca materi per topik, tandai selesai, lalu uji
                            pemahamanmu dengan kuis di akhir bab.
                        </p>
                        {modules.length > 0 && (
                            <Progress
                                className="mt-4 max-w-sm lg:hidden"
                                done={done}
                                total={modules.length}
                                label="modul selesai"
                            />
                        )}
                    </div>

                    {pick && (
                        <Link
                            href={show(pick.id)}
                            className="vivid vivid-deep group relative flex flex-col gap-1 overflow-hidden rounded-lg card-line p-4 transition-colors outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:p-5 sm:pr-40"
                        >
                            <SubtestArt
                                type={pick.type}
                                className="absolute -right-3 -bottom-4 hidden h-32 text-highlight opacity-60 sm:block"
                            />
                            <span className="relative text-sm font-medium">
                                {recommended.reason === 'weak'
                                    ? `Disarankan: skor ${pick.topic} kamu baru ${recommended.pct}%`
                                    : 'Lanjutkan belajar'}
                            </span>
                            <span className="relative text-lg font-semibold group-hover:underline">
                                {pick.title}
                            </span>
                            <span className="relative text-sm text-muted-foreground">
                                {pick.summary}
                            </span>
                        </Link>
                    )}

                    {modules.length === 0 ? (
                        <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                            Materi belum tersedia.
                        </p>
                    ) : (
                        bySection.map((sec) => (
                            <section
                                key={sec.type}
                                id={`sec-${sec.type}`}
                                aria-labelledby={`sec-${sec.type}-title`}
                                className="scroll-mt-20 rounded-lg border bg-muted/40 p-4 sm:p-5"
                            >
                                <div className="flex items-baseline justify-between gap-3">
                                    <h2
                                        id={`sec-${sec.type}-title`}
                                        className="text-lg font-semibold"
                                    >
                                        {sec.type}
                                    </h2>
                                    <span className="text-sm text-muted-foreground font-mono tabular-nums">
                                        {sec.done}/{sec.items.length} selesai
                                    </span>
                                </div>
                                <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                                    {sec.items.map((m) => (
                                        <li key={m.id}>
                                            <ModuleCard module={m} />
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        ))
                    )}
                </div>

                {modules.length > 0 && (
                    <aside
                        aria-label="Daftar isi materi"
                        className="hidden lg:block"
                    >
                        <div className="sticky top-4 flex flex-col gap-4 rounded-lg card-line bg-card p-5">
                            <Progress
                                done={done}
                                total={modules.length}
                                label="modul selesai"
                            />
                            <nav className="flex flex-col gap-1 border-t pt-4">
                                <p className="mb-1 text-xs font-medium text-muted-foreground">
                                    Lompat ke
                                </p>
                                {bySection.map((sec) => (
                                    <a
                                        key={sec.type}
                                        href={`#sec-${sec.type}`}
                                        className="flex flex-col gap-1.5 rounded-md px-2 py-2 outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                    >
                                        <span className="flex items-center justify-between text-sm">
                                            <span className="font-medium">
                                                {sec.type}
                                            </span>
                                            <span className="text-muted-foreground font-mono tabular-nums">
                                                {sec.done}/{sec.items.length}
                                            </span>
                                        </span>
                                        <span className="h-1 overflow-hidden rounded-full bg-muted">
                                            <span
                                                className="block h-full rounded-full bg-primary"
                                                style={{
                                                    width: `${(sec.done / sec.items.length) * 100}%`,
                                                }}
                                            />
                                        </span>
                                    </a>
                                ))}
                            </nav>
                        </div>
                    </aside>
                )}
            </div>
        </>
    );
}

function Progress({
    done,
    total,
    label,
    className,
}: {
    done: number;
    total: number;
    label: string;
    className?: string;
}) {
    return (
        <div className={className}>
            <p className="text-sm">
                <span className="font-semibold font-mono tabular-nums">
                    {done} dari {total}
                </span>{' '}
                {label}
            </p>
            <div
                role="progressbar"
                aria-label={label}
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={done}
                className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
            >
                <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${(done / total) * 100}%` }}
                />
            </div>
        </div>
    );
}

function ModuleCard({ module: m }: { module: Module }) {
    return (
        <Link
            href={show(m.id)}
            className="group flex h-full flex-col overflow-hidden rounded-lg card-line bg-card transition outline-none hover:border-primary motion-safe:hover:-translate-y-0.5 focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
            <CardBanner
                vivid={SUBTEST_VIVID[m.type]}
                art={<SubtestArt type={m.type} />}
            >
                <p className="text-xs font-medium text-muted-foreground">
                    {m.topic}
                </p>
                <h3 className="leading-snug font-semibold group-hover:underline">
                    {m.title}
                </h3>
            </CardBanner>
            <div className="flex flex-1 flex-col gap-1 p-4">
                <p className="text-sm text-muted-foreground">{m.summary}</p>
                <p className="mt-auto flex flex-wrap gap-1.5 pt-2 text-xs">
                    {m.done ? (
                        <span className="flex items-center gap-1 rounded bg-secondary px-2 py-0.5 font-medium text-secondary-foreground">
                            <CheckCircle2 aria-hidden className="size-3.5" />
                            Selesai
                        </span>
                    ) : (
                        <span className="rounded bg-muted px-2 py-0.5 text-muted-foreground">
                            Belum dibaca
                        </span>
                    )}
                    {m.video_id && (
                        <span className="flex items-center gap-1 rounded bg-muted px-2 py-0.5 text-muted-foreground">
                            <PlayCircle aria-hidden className="size-3.5" />
                            Ada video
                        </span>
                    )}
                </p>
            </div>
        </Link>
    );
}

ModuleIndex.layout = {
    breadcrumbs: [{ title: 'Materi', href: index() }],
};
