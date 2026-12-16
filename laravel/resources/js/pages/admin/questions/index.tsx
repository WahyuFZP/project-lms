import { Form, Head, Link } from '@inertiajs/react';
import QuestionController from '@/actions/App/Http/Controllers/Admin/QuestionController';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Pager, pageUrl } from '@/components/pager';
import { cn } from '@/lib/utils';

type Row = {
    id: number;
    status: Status;
    version: number;
    type: string;
    topic: string;
    author: string | null;
    snippet: string;
};
type Status = 'draft' | 'review' | 'published';
type Props = {
    questions: {
        data: Row[];
        total: number;
        current_page: number;
        last_page: number;
        first_page_url: string;
    };
    filters: { status?: Status; type?: string; q?: string };
    counts: Partial<Record<Status, number>>;
};

export const statusLabel: Record<Status, string> = {
    draft: 'Draf',
    review: 'Menunggu review',
    published: 'Terbit',
};

const selectClass =
    'h-9 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

export default function QuestionIndex({ questions, filters, counts }: Props) {
    const tabs: { key?: Status; label: string; n?: number }[] = [
        { label: 'Semua' },
        ...(['review', 'draft', 'published'] as const).map((s) => ({
            key: s,
            label: statusLabel[s],
            n: counts[s] ?? 0,
        })),
    ];

    return (
        <>
            <Head title="Bank soal" />
            <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-3xl leading-tight font-bold tracking-tight">
                        Bank soal
                    </h1>
                    <div className="flex gap-2">
                        <Button variant="outline" asChild>
                            <Link href={QuestionController.importForm()}>
                                Impor Excel
                            </Link>
                        </Button>
                        <Button asChild>
                            <Link href={QuestionController.create()}>
                                Tulis soal
                            </Link>
                        </Button>
                    </div>
                </div>

                <nav
                    aria-label="Status soal"
                    className="flex gap-2 overflow-x-auto"
                >
                    {tabs.map((t) => (
                        <Link
                            key={t.label}
                            href={QuestionController.index({
                                query: {
                                    ...filters,
                                    status: t.key,
                                    page: undefined,
                                },
                            })}
                            aria-current={
                                filters.status === t.key ? 'page' : undefined
                            }
                            className={cn(
                                'flex h-10 shrink-0 items-center rounded-md border px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:h-8',
                                filters.status === t.key
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'hover:bg-muted',
                            )}
                        >
                            {t.label}
                            {t.n !== undefined && (
                                <span className="ml-1.5 font-mono tabular-nums opacity-70">
                                    {t.n}
                                </span>
                            )}
                        </Link>
                    ))}
                </nav>

                <Form
                    {...QuestionController.index.form()}
                    className="flex flex-wrap gap-2"
                >
                    {filters.status && (
                        <input
                            type="hidden"
                            name="status"
                            value={filters.status}
                        />
                    )}
                    <label className="sr-only" htmlFor="type">
                        Tipe
                    </label>
                    <select
                        id="type"
                        name="type"
                        defaultValue={filters.type ?? ''}
                        className={selectClass}
                    >
                        <option value="">Semua tipe</option>
                        {['TWK', 'TIU', 'TKP', 'SKB'].map((t) => (
                            <option key={t}>{t}</option>
                        ))}
                    </select>
                    <label className="sr-only" htmlFor="q">
                        Cari teks soal
                    </label>
                    <Input
                        id="q"
                        name="q"
                        type="search"
                        defaultValue={filters.q ?? ''}
                        placeholder="Cari teks soal"
                        className="w-auto min-w-0 flex-1"
                    />
                    <Button variant="outline">Cari</Button>
                </Form>

                {questions.data.length === 0 ? (
                    <p className="text-muted-foreground">
                        Tidak ada soal yang cocok.
                    </p>
                ) : (
                    <ul className="divide-y border-y">
                        {questions.data.map((q) => (
                            <li key={q.id}>
                                <Link
                                    href={QuestionController.edit(q.id)}
                                    className="flex flex-col gap-1 py-3 outline-none hover:bg-muted/50 focus-visible:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset sm:px-2"
                                >
                                    <span className="text-sm text-muted-foreground">
                                        #{q.id} · {q.type} · {q.topic} ·{' '}
                                        <span
                                            className={cn(
                                                q.status === 'review' &&
                                                    'font-medium text-foreground',
                                            )}
                                        >
                                            {statusLabel[q.status]}
                                        </span>
                                        {q.version > 1 && ` · v${q.version}`}
                                        {q.author && ` · ${q.author}`}
                                    </span>
                                    <span className="line-clamp-2">
                                        {q.snippet}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}

                <Pager
                    label="Halaman soal"
                    page={questions.current_page}
                    last={questions.last_page}
                    href={(n) => pageUrl(questions.first_page_url, n)}
                    summary={`${questions.total} soal`}
                />
            </div>
        </>
    );
}

QuestionIndex.layout = {
    breadcrumbs: [{ title: 'Bank soal', href: QuestionController.index() }],
};
