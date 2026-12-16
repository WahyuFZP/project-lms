import { Head, Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { CardBanner, SUBTEST_VIVID, SubtestArt } from '@/components/card-art';
import { index, show } from '@/routes/practice';

type Topic = { id: number; type: string; name: string; questions: number };

export default function PracticeIndex({ topics }: { topics: Topic[] }) {
    const sections = [...new Set(topics.map((t) => t.type))];

    return (
        <>
            <Head title="Latihan topik" />
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
                <div>
                    <h1 className="text-3xl leading-tight font-bold tracking-tight">
                        Latihan topik
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        10 soal acak dari satu topik, tanpa batas waktu dan
                        tanpa memakai kuota try-out. Kunci dan pembahasan
                        langsung muncul setelah kamu selesai.
                    </p>
                </div>

                {topics.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                        Belum ada soal yang bisa dipakai untuk latihan.
                    </p>
                ) : (
                    <div className="grid items-start gap-4 lg:grid-cols-2">
                        {sections.map((section) => (
                            <section
                                key={section}
                                aria-labelledby={`sec-${section}`}
                                className="overflow-hidden rounded-lg card-line bg-card"
                            >
                                <CardBanner
                                    vivid={SUBTEST_VIVID[section]}
                                    art={<SubtestArt type={section} />}
                                >
                                    <p className="text-xs font-medium text-muted-foreground font-mono tabular-nums">
                                        {
                                            topics.filter(
                                                (t) => t.type === section,
                                            ).length
                                        }{' '}
                                        topik
                                    </p>
                                    <h2
                                        id={`sec-${section}`}
                                        className="text-lg font-semibold"
                                    >
                                        {section}
                                    </h2>
                                </CardBanner>
                                <ul className="divide-y border-t">
                                    {topics
                                        .filter((t) => t.type === section)
                                        .map((t) => (
                                            <li key={t.id}>
                                                <Link
                                                    href={show(t.id)}
                                                    className="flex min-h-12 items-center gap-3 px-4 py-3 outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                                >
                                                    <span className="flex-1 font-medium">
                                                        {t.name}
                                                    </span>
                                                    <span className="text-sm text-muted-foreground">
                                                        {t.questions} soal
                                                    </span>
                                                    <ChevronRight
                                                        aria-hidden
                                                        className="size-4 text-muted-foreground"
                                                    />
                                                </Link>
                                            </li>
                                        ))}
                                </ul>
                            </section>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

PracticeIndex.layout = {
    breadcrumbs: [{ title: 'Latihan topik', href: index() }],
};
