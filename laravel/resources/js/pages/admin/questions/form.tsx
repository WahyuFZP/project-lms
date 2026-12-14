import { Form, Head, Link, useForm } from '@inertiajs/react';
import QuestionController from '@/actions/App/Http/Controllers/Admin/QuestionController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { statusLabel } from './index';

type Topic = { id: number; type: string; name: string };
type Option = { body: string; weight: number };
type Question = {
    id: number;
    status: 'draft' | 'review' | 'published';
    version: number;
    topic_id: number;
    body: string;
    explanation: string;
    review_note: string | null;
    author: string | null;
    reviewer: string | null;
    previous_id: number | null;
    canApprove: boolean;
    options: Option[];
};

const LABELS = ['A', 'B', 'C', 'D', 'E'];
const field =
    'w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60';

// TKP: weights 1–5; other types: one key worth 5, the rest 0.
const blankOptions = (tkp: boolean): Option[] =>
    LABELS.map((_, i) => ({ body: '', weight: tkp ? 5 - i : i === 0 ? 5 : 0 }));

type Props = { question: Question | null; topics: Topic[] };

// Keyed by id so moving to another question (e.g. "versi sebelumnya") resets the form state.
export default function QuestionForm(props: Props) {
    return <Editor key={props.question?.id ?? 'new'} {...props} />;
}

function Editor({ question, topics }: Props) {
    const form = useForm({
        topic_id: question?.topic_id ?? topics[0]?.id ?? '',
        body: question?.body ?? '',
        explanation: question?.explanation ?? '',
        options: question?.options ?? blankOptions(topics[0]?.type === 'TKP'),
    });
    const typeOf = (id: number | string) =>
        topics.find((t) => t.id === Number(id))?.type;
    const tkp = typeOf(form.data.topic_id) === 'TKP';
    const locked = question?.status === 'review';
    const errors = form.errors as Record<string, string | undefined>;

    const setOption = (i: number, patch: Partial<Option>) =>
        form.setData(
            'options',
            form.data.options.map((o, j) => (j === i ? { ...o, ...patch } : o)),
        );

    const save = (e: React.FormEvent) => {
        e.preventDefault();
        form.submit(
            question
                ? QuestionController.update(question.id)
                : QuestionController.store(),
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title={question ? `Soal #${question.id}` : 'Tulis soal'} />
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4">
                <div>
                    <h1 className="text-xl font-semibold">
                        {question ? `Soal #${question.id}` : 'Tulis soal'}
                    </h1>
                    {question && (
                        <p className="mt-1 text-sm text-muted-foreground">
                            {statusLabel[question.status]} · versi{' '}
                            {question.version}
                            {question.author && ` · ditulis ${question.author}`}
                            {question.reviewer &&
                                ` · direview ${question.reviewer}`}
                            {question.previous_id && (
                                <>
                                    {' · '}
                                    <Link
                                        href={QuestionController.edit(
                                            question.previous_id,
                                        )}
                                        className="underline underline-offset-4"
                                    >
                                        versi sebelumnya
                                    </Link>
                                </>
                            )}
                        </p>
                    )}
                </div>

                {question && <ReviewPanel question={question} />}

                <form onSubmit={save} className="flex flex-col gap-5">
                    <fieldset disabled={locked} className="contents">
                        <div className="grid gap-2">
                            <Label htmlFor="topic_id">Topik</Label>
                            <select
                                id="topic_id"
                                value={form.data.topic_id}
                                onChange={(e) => {
                                    const wasTkp = tkp;
                                    const nowTkp =
                                        typeOf(e.target.value) === 'TKP';
                                    form.setData((d) => ({
                                        ...d,
                                        topic_id: Number(e.target.value),
                                        // Weight rules differ between TKP and the rest; reset them on a switch.
                                        options:
                                            wasTkp === nowTkp
                                                ? d.options
                                                : blankOptions(nowTkp).map(
                                                      (o, i) => ({
                                                          ...o,
                                                          body: d.options[i]
                                                              .body,
                                                      }),
                                                  ),
                                    }));
                                }}
                                className={`${field} h-9 py-0`}
                            >
                                {topics.map((t) => (
                                    <option key={t.id} value={t.id}>
                                        {t.type} — {t.name}
                                    </option>
                                ))}
                            </select>
                            <InputError message={errors.topic_id} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="body">Teks soal</Label>
                            <textarea
                                id="body"
                                rows={5}
                                value={form.data.body}
                                onChange={(e) =>
                                    form.setData('body', e.target.value)
                                }
                                className={field}
                            />
                            <InputError message={errors.body} />
                        </div>

                        <fieldset className="grid gap-3">
                            <legend className="mb-1 text-sm font-medium">
                                Opsi jawaban
                            </legend>
                            <p className="-mt-1 text-sm text-muted-foreground">
                                {tkp
                                    ? 'TKP: beri bobot 1 sampai 5, masing-masing sekali.'
                                    : 'Pilih satu kunci jawaban.'}
                            </p>
                            {form.data.options.map((o, i) => (
                                <div key={i} className="flex items-start gap-2">
                                    <span className="w-5 pt-2 text-sm font-medium">
                                        {LABELS[i]}
                                    </span>
                                    <div className="grid flex-1 gap-1">
                                        <textarea
                                            aria-label={`Teks opsi ${LABELS[i]}`}
                                            rows={2}
                                            value={o.body}
                                            onChange={(e) =>
                                                setOption(i, {
                                                    body: e.target.value,
                                                })
                                            }
                                            className={field}
                                        />
                                        <InputError
                                            message={
                                                errors[`options.${i}.body`]
                                            }
                                        />
                                    </div>
                                    {tkp ? (
                                        <select
                                            aria-label={`Bobot opsi ${LABELS[i]}`}
                                            value={o.weight}
                                            onChange={(e) =>
                                                setOption(i, {
                                                    weight: Number(
                                                        e.target.value,
                                                    ),
                                                })
                                            }
                                            className={`${field} h-9 w-16 py-0`}
                                        >
                                            {[1, 2, 3, 4, 5].map((w) => (
                                                <option key={w}>{w}</option>
                                            ))}
                                        </select>
                                    ) : (
                                        <label className="flex h-9 items-center gap-1.5 text-sm">
                                            <input
                                                type="radio"
                                                name="key"
                                                aria-label={`Kunci ${LABELS[i]}`}
                                                checked={o.weight === 5}
                                                onChange={() =>
                                                    form.setData(
                                                        'options',
                                                        form.data.options.map(
                                                            (x, j) => ({
                                                                ...x,
                                                                weight:
                                                                    j === i
                                                                        ? 5
                                                                        : 0,
                                                            }),
                                                        ),
                                                    )
                                                }
                                                className="size-4"
                                            />
                                            Kunci
                                        </label>
                                    )}
                                </div>
                            ))}
                            <InputError message={errors.options} />
                        </fieldset>

                        <div className="grid gap-2">
                            <Label htmlFor="explanation">Pembahasan</Label>
                            <textarea
                                id="explanation"
                                rows={4}
                                value={form.data.explanation}
                                onChange={(e) =>
                                    form.setData('explanation', e.target.value)
                                }
                                className={field}
                            />
                            <InputError message={errors.explanation} />
                        </div>

                        {!locked && (
                            <div className="flex flex-wrap items-center gap-3">
                                <Button disabled={form.processing}>
                                    {question?.status === 'published'
                                        ? 'Simpan sebagai versi baru'
                                        : 'Simpan draf'}
                                </Button>
                                {question?.status === 'published' && (
                                    <p className="text-sm text-muted-foreground">
                                        Soal terbit tidak diubah. Perubahan jadi
                                        draf versi {question.version + 1}.
                                    </p>
                                )}
                            </div>
                        )}
                    </fieldset>
                </form>
            </div>
        </>
    );
}

function ReviewPanel({ question }: { question: Question }) {
    if (question.status === 'published') {
        return null;
    }

    return (
        <section
            aria-label="Review"
            className="flex flex-col gap-3 rounded-lg border p-4"
        >
            {question.status === 'draft' && (
                <>
                    {question.review_note && (
                        <div>
                            <p className="text-sm font-medium">
                                Catatan reviewer
                            </p>
                            <p className="text-sm whitespace-pre-line">
                                {question.review_note}
                            </p>
                        </div>
                    )}
                    <Form
                        {...QuestionController.submit.form(question.id)}
                        className="flex flex-wrap items-center gap-3"
                    >
                        {({ processing, errors }) => (
                            <>
                                <Button variant="outline" disabled={processing}>
                                    Kirim ke review
                                </Button>
                                <span className="text-sm text-muted-foreground">
                                    Simpan dulu perubahanmu sebelum mengirim.
                                </span>
                                <InputError message={errors.review} />
                            </>
                        )}
                    </Form>
                </>
            )}

            {question.status === 'review' &&
                (question.canApprove ? (
                    <>
                        <Form {...QuestionController.approve.form(question.id)}>
                            {({ processing, errors }) => (
                                <>
                                    <Button disabled={processing}>
                                        Setujui dan terbitkan
                                    </Button>
                                    <InputError message={errors.review} />
                                </>
                            )}
                        </Form>
                        <Form
                            {...QuestionController.reject.form(question.id)}
                            className="grid gap-2"
                        >
                            {({ processing, errors }) => (
                                <>
                                    <Label htmlFor="note">
                                        Kembalikan ke penulis
                                    </Label>
                                    <textarea
                                        id="note"
                                        name="note"
                                        rows={3}
                                        placeholder="Apa yang perlu diperbaiki?"
                                        className={field}
                                    />
                                    <InputError message={errors.note} />
                                    <div>
                                        <Button
                                            variant="outline"
                                            disabled={processing}
                                        >
                                            Kembalikan
                                        </Button>
                                    </div>
                                </>
                            )}
                        </Form>
                    </>
                ) : (
                    <p className="text-sm">
                        Menunggu review admin lain. Penulis tidak bisa
                        menyetujui soalnya sendiri.
                    </p>
                ))}
        </section>
    );
}

QuestionForm.layout = {
    breadcrumbs: [{ title: 'Bank soal', href: QuestionController.index() }],
};
