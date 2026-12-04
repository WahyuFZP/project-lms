import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import { result } from '@/routes/exam';

type Option = {
    id: number;
    label: string;
    body: { text?: string };
    weight: number;
};
type Question = {
    id: number;
    number: number;
    section: string;
    body: { text?: string };
    explanation: { text?: string } | null;
    chosen: number | null;
    flagged: boolean;
    options: Option[];
};
type Props = {
    sessionId: string;
    packageName: string;
    questions: Question[];
};

const FILTERS = {
    all: 'Semua',
    missed: 'Belum dapat poin penuh',
    flagged: 'Ragu-ragu',
} as const;
type Filter = keyof typeof FILTERS;

function points(q: Question) {
    return q.options.find((o) => o.id === q.chosen)?.weight ?? 0;
}

function verdict(q: Question) {
    if (q.chosen === null) {
        return 'Kosong · 0 poin';
    }

    if (q.section === 'TKP') {
        return `${points(q)} dari 5 poin`;
    }

    return points(q) === 5 ? 'Benar · 5 poin' : 'Salah · 0 poin';
}

export default function ExamReview({ sessionId, packageName, questions }: Props) {
    const [filter, setFilter] = useState<Filter>('all');
    const matches: Record<Filter, (q: Question) => boolean> = {
        all: () => true,
        missed: (q) => points(q) < 5,
        flagged: (q) => q.flagged,
    };
    const shown = questions.filter(matches[filter]);

    return (
        <>
            <Head title={`Pembahasan ${packageName}`} />
            <div className="flex max-w-3xl flex-col gap-6 p-4">
                <div>
                    <p className="text-sm text-muted-foreground">
                        {packageName}
                    </p>
                    <h1 className="mt-1 text-2xl font-semibold">Pembahasan</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Opsi ditampilkan dengan urutan A–E dari bank soal. Saat
                        ujian, urutannya diacak, jadi hurufnya bisa berbeda dari
                        yang kamu lihat.
                    </p>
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
                            <li
                                key={q.id}
                                className="rounded-lg border p-4"
                                aria-labelledby={`q-${q.id}`}
                            >
                                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                                    <span
                                        id={`q-${q.id}`}
                                        className="text-muted-foreground"
                                    >
                                        Soal {q.number} · {q.section}
                                        {q.flagged && ' · ragu-ragu'}
                                    </span>
                                    <span
                                        className={cn(
                                            'font-medium',
                                            points(q) < 5 && 'text-destructive',
                                        )}
                                    >
                                        {verdict(q)}
                                    </span>
                                </div>
                                <p className="mt-2 leading-relaxed whitespace-pre-line">
                                    {q.body.text}
                                </p>

                                <ul className="mt-3 flex flex-col gap-1.5">
                                    {q.options.map((o) => {
                                        const isKey =
                                            q.section !== 'TKP' && o.weight === 5;
                                        const isChosen = o.id === q.chosen;

                                        return (
                                            <li
                                                key={o.id}
                                                className={cn(
                                                    'flex flex-wrap items-start gap-x-3 gap-y-1 rounded-md border px-3 py-2',
                                                    isKey && 'border-primary',
                                                    isChosen &&
                                                        !isKey &&
                                                        q.section !== 'TKP' &&
                                                        'border-destructive',
                                                    isChosen &&
                                                        q.section === 'TKP' &&
                                                        'border-primary',
                                                )}
                                            >
                                                <span className="font-medium">
                                                    {o.label}.
                                                </span>
                                                <span className="flex-1">
                                                    {o.body.text}
                                                </span>
                                                <span className="text-sm text-muted-foreground">
                                                    {[
                                                        isChosen && 'Jawabanmu',
                                                        isKey && 'Kunci',
                                                        q.section === 'TKP' &&
                                                            `${o.weight} poin`,
                                                    ]
                                                        .filter(Boolean)
                                                        .join(' · ')}
                                                </span>
                                            </li>
                                        );
                                    })}
                                </ul>

                                <div className="mt-3 rounded-md bg-muted px-3 py-2 text-sm leading-relaxed">
                                    <p className="font-medium">Pembahasan</p>
                                    <p className="mt-1 whitespace-pre-line">
                                        {q.explanation?.text ??
                                            'Pembahasan untuk soal ini belum ditulis.'}
                                    </p>
                                </div>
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
