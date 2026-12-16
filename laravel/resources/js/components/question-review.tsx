import { Link } from '@inertiajs/react';
import { Bookmark } from 'lucide-react';
import { cn } from '@/lib/utils';
import { destroy, store } from '@/routes/saved';

export type ReviewOption = {
    id: number;
    label: string;
    body: { text?: string };
    weight: number;
};
export type ReviewQuestion = {
    id: number;
    number: number;
    section: string;
    topic?: string;
    body: { text?: string };
    explanation: { text?: string } | null;
    chosen: number | null;
    flagged?: boolean;
    saved: boolean;
    options: ReviewOption[];
};

export function points(q: ReviewQuestion): number {
    return q.options.find((o) => o.id === q.chosen)?.weight ?? 0;
}

function verdict(q: ReviewQuestion): string {
    if (q.chosen === null) {
        return 'Kosong · 0 poin';
    }

    if (q.section === 'TKP') {
        return `${points(q)} dari 5 poin`;
    }

    return points(q) === 5 ? 'Benar · 5 poin' : 'Salah · 0 poin';
}

/**
 * One question after scoring: options with the key, the user's answer, pembahasan, and a save toggle.
 * `showVerdict` is off where there is no answer to judge (the saved list).
 */
export function QuestionReview({
    q,
    showVerdict = true,
}: {
    q: ReviewQuestion;
    showVerdict?: boolean;
}) {
    return (
        <article
            className="rounded-lg card-line bg-card p-4"
            aria-labelledby={`q-${q.id}`}
        >
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span id={`q-${q.id}`} className="text-muted-foreground">
                    Soal {q.number} · {q.section}
                    {q.topic && ` · ${q.topic}`}
                    {q.flagged && ' · ragu-ragu'}
                </span>
                <span className="flex items-center gap-3">
                    {showVerdict && (
                        <span
                            className={cn(
                                'font-medium',
                                points(q) < 5 && 'text-destructive',
                            )}
                        >
                            {verdict(q)}
                        </span>
                    )}
                    <Link
                        as="button"
                        method={q.saved ? 'delete' : 'post'}
                        href={q.saved ? destroy(q.id) : store(q.id)}
                        preserveScroll
                        aria-pressed={q.saved}
                        className="inline-flex h-9 items-center gap-1.5 rounded-md border px-2.5 text-sm transition-colors outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:border-primary aria-pressed:text-primary"
                    >
                        <Bookmark
                            aria-hidden
                            className={cn('size-4', q.saved && 'fill-current')}
                        />
                        {q.saved ? 'Tersimpan' : 'Simpan'}
                    </Link>
                </span>
            </div>
            <p className="mt-2 leading-relaxed whitespace-pre-line">
                {q.body.text}
            </p>

            <ul className="mt-3 flex flex-col gap-1.5">
                {q.options.map((o) => {
                    const isKey = q.section !== 'TKP' && o.weight === 5;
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
                            <span className="font-medium">{o.label}.</span>
                            <span className="flex-1">{o.body.text}</span>
                            <span className="text-sm text-muted-foreground">
                                {[
                                    isChosen && 'Jawabanmu',
                                    isKey && 'Kunci',
                                    q.section === 'TKP' && `${o.weight} poin`,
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
        </article>
    );
}
