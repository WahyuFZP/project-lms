import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import { points, QuestionReview } from '@/components/question-review';
import type { ReviewQuestion } from '@/components/question-review';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { result, retry } from '@/routes/exam';

type Props = {
    sessionId: string;
    packageName: string;
    questions: ReviewQuestion[];
};

const FILTERS = {
    all: 'Semua',
    missed: 'Belum dapat poin penuh',
    flagged: 'Ragu-ragu',
} as const;
type Filter = keyof typeof FILTERS;

export default function ExamReview({
    sessionId,
    packageName,
    questions,
}: Props) {
    const [filter, setFilter] = useState<Filter>('all');
    const matches: Record<Filter, (q: ReviewQuestion) => boolean> = {
        all: () => true,
        missed: (q) => points(q) < 5,
        flagged: (q) => Boolean(q.flagged),
    };
    const shown = questions.filter(matches[filter]);
    const missed = questions.filter(matches.missed).length;

    return (
        <>
            <Head title={`Pembahasan ${packageName}`} />
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4">
                <div>
                    <p className="text-sm text-muted-foreground">
                        {packageName}
                    </p>
                    <h1 className="mt-1 text-3xl leading-tight font-bold tracking-tight">
                        Pembahasan
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Opsi ditampilkan dengan urutan A–E dari bank soal. Saat
                        ujian, urutannya diacak, jadi hurufnya bisa berbeda dari
                        yang kamu lihat.
                    </p>
                    {missed > 0 && (
                        <Button asChild className="mt-3">
                            <Link href={retry(sessionId)}>
                                Ulang {missed} soal belum poin penuh
                            </Link>
                        </Button>
                    )}
                </div>

                <div
                    role="group"
                    aria-label="Saring soal"
                    className="flex flex-wrap gap-2"
                >
                    {(Object.keys(FILTERS) as Filter[]).map((f) => (
                        <Button
                            key={f}
                            size="sm"
                            variant={filter === f ? 'default' : 'outline'}
                            aria-pressed={filter === f}
                            onClick={() => setFilter(f)}
                        >
                            {FILTERS[f]} ({questions.filter(matches[f]).length})
                        </Button>
                    ))}
                </div>

                {shown.length === 0 ? (
                    <p className="text-muted-foreground">
                        {filter === 'flagged'
                            ? 'Tidak ada soal yang kamu tandai ragu-ragu.'
                            : 'Semua soal mendapat poin penuh.'}
                    </p>
                ) : (
                    <ol className="flex flex-col gap-4">
                        {shown.map((q) => (
                            <li key={q.id}>
                                <QuestionReview q={q} />
                            </li>
                        ))}
                    </ol>
                )}

                <Button asChild variant="outline" className="self-start">
                    <Link href={result(sessionId)}>Kembali ke hasil</Link>
                </Button>
            </div>
        </>
    );
}

ExamReview.layout = {
    breadcrumbs: [{ title: 'Try-out', href: dashboard() }],
};
