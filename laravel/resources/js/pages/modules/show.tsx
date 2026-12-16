import { Head, Link } from '@inertiajs/react';
import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { complete, index, show, undo } from '@/routes/modules';
import { show as practiceTopic } from '@/routes/practice';

type Module = {
    id: number;
    title: string;
    summary: string;
    body: string;
    video_id: string | null;
    topic_id: number;
    type: string;
    topic: string;
};

export default function ModuleShow({
    module: m,
    done,
    quiz,
    next,
}: {
    module: Module;
    done: boolean;
    quiz: number;
    next: { id: number; title: string }[];
}) {
    return (
        <>
            <Head title={m.title} />
            <article className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-4 sm:p-6">
                <header>
                    <p className="text-sm text-muted-foreground">
                        {m.type} · {m.topic}
                    </p>
                    <h1 className="mt-1 text-3xl leading-tight font-bold tracking-tight">
                        {m.title}
                    </h1>
                    <p className="mt-2 text-muted-foreground">{m.summary}</p>
                </header>

                {m.video_id && (
                    <div className="aspect-video overflow-hidden rounded-lg border bg-muted">
                        <iframe
                            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(m.video_id)}`}
                            title={`Video: ${m.title}`}
                            allow="encrypted-media; picture-in-picture"
                            allowFullScreen
                            loading="lazy"
                            className="size-full"
                        />
                    </div>
                )}

                <div className="flex flex-col gap-4 leading-relaxed">
                    {m.body.split(/\n\s*\n/).map((block, i) =>
                        block.startsWith('## ') ? (
                            <h2 key={i} className="mt-2 text-lg font-semibold">
                                {block.slice(3)}
                            </h2>
                        ) : (
                            <p key={i}>{block}</p>
                        ),
                    )}
                </div>

                <section
                    aria-labelledby="finish"
                    className="flex flex-col gap-3 rounded-lg card-line bg-card p-4 sm:p-5"
                >
                    <h2 id="finish" className="font-semibold">
                        Selesai membaca?
                    </h2>
                    <div className="flex flex-wrap items-center gap-2">
                        {done ? (
                            <>
                                <span className="flex items-center gap-1.5 text-sm font-medium text-primary">
                                    <CheckCircle2
                                        aria-hidden
                                        className="size-4"
                                    />
                                    Ditandai selesai
                                </span>
                                <Button variant="ghost" size="sm" asChild>
                                    <Link
                                        href={undo(m.id)}
                                        as="button"
                                        preserveScroll
                                    >
                                        Batalkan
                                    </Link>
                                </Button>
                            </>
                        ) : (
                            <Button asChild>
                                <Link
                                    href={complete(m.id)}
                                    as="button"
                                    preserveScroll
                                >
                                    Tandai selesai
                                </Link>
                            </Button>
                        )}
                        {quiz > 0 ? (
                            <Button variant="outline" asChild>
                                <Link href={practiceTopic(m.topic_id)}>
                                    Kuis akhir bab: {quiz} soal {m.topic}
                                </Link>
                            </Button>
                        ) : (
                            <span className="text-sm text-muted-foreground">
                                Kuis untuk topik ini belum tersedia.
                            </span>
                        )}
                    </div>
                </section>

                {next.length > 0 && (
                    <nav aria-labelledby="more">
                        <h2 id="more" className="font-semibold">
                            Modul lain di topik ini
                        </h2>
                        <ul className="mt-2 flex flex-col gap-1">
                            {next.map((n) => (
                                <li key={n.id}>
                                    <Link
                                        href={show(n.id)}
                                        className="text-primary underline-offset-4 hover:underline"
                                    >
                                        {n.title}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>
                )}
            </article>
        </>
    );
}

ModuleShow.layout = {
    breadcrumbs: [{ title: 'Materi', href: index() }],
};
