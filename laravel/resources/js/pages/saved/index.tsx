import { Head, Link } from '@inertiajs/react';
import { Pager, pageUrl } from '@/components/pager';
import { QuestionReview } from '@/components/question-review';
import type { ReviewQuestion } from '@/components/question-review';
import { index as practice } from '@/routes/practice';
import { index } from '@/routes/saved';

type Page = {
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
    first_page_url: string;
};

const SUBTESTS = ['TWK', 'TIU', 'TKP', 'SKB'] as const;

export default function SavedQuestions({
    questions,
    page,
    counts,
    subtest,
}: {
    questions: ReviewQuestion[];
    page: Page;
    counts: Partial<Record<(typeof SUBTESTS)[number], number>>;
    subtest: string | null;
}) {
    const all = Object.values(counts).reduce((a, n) => a + (n ?? 0), 0);
    const chips = [
        { key: null, label: 'Semua', n: all },
        ...SUBTESTS.filter((s) => counts[s]).map((s) => ({
            key: s,
            label: s,
            n: counts[s]!,
        })),
    ];

    return (
        <>
            <Head title="Soal tersimpan" />
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 sm:p-6">
                <div>
                    <h1 className="text-3xl leading-tight font-bold tracking-tight">
                        Soal tersimpan
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Soal yang kamu simpan dari pembahasan, lengkap dengan
                        kunci dan pembahasannya. Yang terakhir disimpan tampil
                        paling atas.
                    </p>
                </div>

                {all === 0 ? (
                    <div className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                        Belum ada soal tersimpan. Tekan{' '}
                        <span className="font-medium text-foreground">
                            Simpan
                        </span>{' '}
                        di pembahasan try-out atau{' '}
                        <Link
                            href={practice()}
                            className="font-medium text-primary underline underline-offset-4"
                        >
                            latihan topik
                        </Link>{' '}
                        untuk mengumpulkan soal yang ingin kamu ulang.
                    </div>
                ) : (
                    <>
                        {chips.length > 2 && (
                            <nav
                                aria-label="Saring per subtes"
                                className="flex gap-1 overflow-x-auto [scrollbar-width:none]"
                            >
                                {chips.map((c) => (
                                    <Link
                                        key={c.label}
                                        href={index({
                                            query: c.key
                                                ? { subtes: c.key }
                                                : {},
                                        })}
                                        preserveScroll
                                        aria-current={
                                            subtest === c.key
                                                ? 'page'
                                                : undefined
                                        }
                                        className="flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm text-muted-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=page]:bg-secondary aria-[current=page]:font-medium aria-[current=page]:text-foreground sm:h-8"
                                    >
                                        {c.label}
                                        <span className="text-xs font-mono tabular-nums opacity-70">
                                            {c.n}
                                        </span>
                                    </Link>
                                ))}
                            </nav>
                        )}

                        {questions.length === 0 ? (
                            <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                                Tidak ada soal tersimpan di halaman ini.
                            </p>
                        ) : (
                            <ol className="flex flex-col gap-4">
                                {questions.map((q) => (
                                    <li key={q.id}>
                                        <QuestionReview
                                            q={q}
                                            showVerdict={false}
                                        />
                                    </li>
                                ))}
                            </ol>
                        )}

                        <Pager
                            label="Halaman soal tersimpan"
                            page={page.current_page}
                            last={page.last_page}
                            href={(n) => pageUrl(page.first_page_url, n)}
                            summary={
                                page.total > 0
                                    ? `${page.from}–${page.to} dari ${page.total} soal`
                                    : undefined
                            }
                        />
                    </>
                )}
            </div>
        </>
    );
}

SavedQuestions.layout = {
    breadcrumbs: [{ title: 'Soal tersimpan', href: index() }],
};
