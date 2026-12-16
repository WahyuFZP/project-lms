import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { store as retryStore } from '@/routes/exam/retry';
import { index, store } from '@/routes/practice';

type Option = { id: number; label: string; body: { text?: string } };
type Question = { id: number; body: { text?: string }; options: Option[] };
type Props = {
    // Null when redoing a try-out's missed questions, which span several topics.
    topic: { id: number; type: string; name: string } | null;
    retry?: { session: string; package: string };
    questions: Question[];
};

export default function PracticeShow({ topic, retry, questions }: Props) {
    const eyebrow = retry
        ? 'Ulang soal belum poin penuh'
        : `Latihan ${topic?.type}`;
    const title = retry ? retry.package : (topic?.name ?? '');
    const [answers, setAnswers] = useState<Record<number, number>>({});
    const [sending, setSending] = useState(false);
    const answered = Object.keys(answers).length;

    function submit(e: React.FormEvent) {
        e.preventDefault();
        router.post(
            retry ? retryStore(retry.session) : store(topic!.id),
            {
                answers: questions.map((q) => ({
                    question_id: q.id,
                    option_id: answers[q.id] ?? null,
                })),
            },
            {
                onStart: () => setSending(true),
                onFinish: () => setSending(false),
            },
        );
    }

    return (
        <>
            <Head title={retry ? `Ulang soal ${title}` : `Latihan ${title}`} />
            <form
                onSubmit={submit}
                className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4"
            >
                <div>
                    <p className="text-sm text-muted-foreground">{eyebrow}</p>
                    <h1 className="mt-1 text-3xl leading-tight font-bold tracking-tight">
                        {title}
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Tanpa batas waktu. Soal yang tidak dijawab dihitung 0
                        poin.
                    </p>
                </div>

                {questions.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                        {retry
                            ? 'Semua soal try-out ini sudah dapat poin penuh.'
                            : 'Topik ini belum punya soal yang bisa dipakai latihan.'}{' '}
                        <Link
                            href={index()}
                            className="font-medium text-primary underline underline-offset-4"
                        >
                            Pilih topik lain
                        </Link>
                    </p>
                ) : (
                    <>
                        <ol className="flex flex-col gap-4">
                            {questions.map((q, i) => (
                                <li key={q.id}>
                                    <fieldset className="rounded-lg card-line bg-card p-4">
                                        <legend className="sr-only">
                                            Soal {i + 1}
                                        </legend>
                                        <p className="text-sm text-muted-foreground">
                                            Soal {i + 1}
                                        </p>
                                        <p className="mt-2 leading-relaxed whitespace-pre-line">
                                            {q.body.text}
                                        </p>
                                        <div className="mt-3 flex flex-col gap-1.5">
                                            {q.options.map((o) => (
                                                <label
                                                    key={o.id}
                                                    className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md border px-3 py-2 has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
                                                >
                                                    <input
                                                        type="radio"
                                                        name={`q-${q.id}`}
                                                        value={o.id}
                                                        checked={
                                                            answers[q.id] ===
                                                            o.id
                                                        }
                                                        onChange={() =>
                                                            setAnswers({
                                                                ...answers,
                                                                [q.id]: o.id,
                                                            })
                                                        }
                                                        className="mt-1 accent-primary"
                                                    />
                                                    <span className="font-medium">
                                                        {o.label}.
                                                    </span>
                                                    <span className="flex-1">
                                                        {o.body.text}
                                                    </span>
                                                </label>
                                            ))}
                                        </div>
                                    </fieldset>
                                </li>
                            ))}
                        </ol>

                        <div className="sticky bottom-0 -mx-4 flex items-center justify-between gap-3 border-t bg-background/95 px-4 py-3">
                            <span className="text-sm text-muted-foreground">
                                {answered} dari {questions.length} dijawab
                            </span>
                            <Button type="submit" disabled={sending}>
                                {sending
                                    ? 'Menilai…'
                                    : 'Selesai dan lihat kunci'}
                            </Button>
                        </div>
                    </>
                )}
            </form>
        </>
    );
}

PracticeShow.layout = {
    breadcrumbs: [{ title: 'Latihan topik', href: index() }],
};
