import { Head, Link } from '@inertiajs/react';
import { CheckCircle2, PlayCircle } from 'lucide-react';
import { SubtestArt } from '@/components/card-art';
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

    return (
        <>
            <Head title="Materi" />
            <div className="flex max-w-5xl flex-col gap-8 p-4 sm:p-6">
                <div>
                    <h1 className="text-2xl font-semibold">Materi</h1>
                    <p className="mt-1 text-muted-foreground">
                        Baca materi per topik, tandai selesai, lalu uji
                        pemahamanmu dengan kuis di akhir bab.
                    </p>
                    {modules.length > 0 && (
                        <div className="mt-4 max-w-sm">
                            <p className="text-sm">
                                <span className="font-semibold tabular-nums">
                                    {done} dari {modules.length}
                                </span>{' '}
                                modul selesai
                            </p>
                            <div
                                role="progressbar"
                                aria-label="Modul selesai"
                                aria-valuemin={0}
                                aria-valuemax={modules.length}
                                aria-valuenow={done}
                                className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
                            >
                                <div
                                    className="h-full rounded-full bg-primary"
                                    style={{
                                        width: `${(done / modules.length) * 100}%`,
                                    }}
                                />
                            </div>
                        </div>
                    )}
                </div>

                {pick && (
                    <Link
                        href={show(pick.id)}
                        className="group relative flex flex-col gap-1 overflow-hidden rounded-xl border border-highlight/40 bg-highlight/10 p-4 outline-none hover:bg-highlight/15 focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:p-5 sm:pr-32"
                    >
                        <SubtestArt
                            type={pick.type}
                            className="absolute -right-3 -bottom-4 hidden h-28 text-highlight opacity-30 sm:block"
                        />
                        <span className="text-sm font-medium text-[#b8441c] dark:text-highlight">
                            {recommended.reason === 'weak'
                                ? `Disarankan: skor ${pick.topic} kamu baru ${recommended.pct}%`
                                : 'Lanjutkan belajar'}
                        </span>
                        <span className="text-lg font-semibold group-hover:underline">
                            {pick.title}
                        </span>
                        <span className="text-sm text-muted-foreground">
                            {pick.summary}
                        </span>
                    </Link>
                )}

                {modules.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                        Materi belum tersedia.
                    </p>
                ) : (
                    sections.map((section) => (
                        <section
                            key={section}
                            aria-labelledby={`sec-${section}`}
                        >
                            <h2
                                id={`sec-${section}`}
                                className="text-lg font-semibold"
                            >
                                {section}
                            </h2>
                            <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {modules
                                    .filter((m) => m.type === section)
                                    .map((m) => (
                                        <li key={m.id}>
                                            <ModuleCard module={m} />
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

function ModuleCard({ module: m }: { module: Module }) {
    return (
        <Link
            href={show(m.id)}
            className="group flex h-full flex-col overflow-hidden rounded-xl border bg-card shadow-xs outline-none hover:border-primary/40 focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
            <div className="relative h-24 overflow-hidden bg-secondary text-primary">
                <SubtestArt
                    type={m.type}
                    className="absolute -right-2 -bottom-3 h-28 opacity-30"
                />
                <span className="absolute top-3 left-3 rounded bg-foreground/80 px-2 py-0.5 text-xs font-medium text-background">
                    {m.topic}
                </span>
                {m.done && (
                    <span className="absolute top-3 right-3 flex items-center gap-1 rounded bg-background/90 px-2 py-0.5 text-xs font-medium text-primary">
                        <CheckCircle2 aria-hidden className="size-3.5" />
                        Selesai
                    </span>
                )}
            </div>
            <div className="flex flex-1 flex-col gap-1 p-4">
                <h3 className="font-semibold group-hover:underline">
                    {m.title}
                </h3>
                <p className="text-sm text-muted-foreground">{m.summary}</p>
                {m.video_id && (
                    <p className="mt-auto flex items-center gap-1 pt-2 text-xs text-muted-foreground">
                        <PlayCircle aria-hidden className="size-3.5" />
                        Ada video
                    </p>
                )}
            </div>
        </Link>
    );
}

ModuleIndex.layout = {
    breadcrumbs: [{ title: 'Materi', href: index() }],
};
