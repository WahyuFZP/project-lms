import { Head, Link } from '@inertiajs/react';
import { QuestionReview } from '@/components/question-review';
import type { ReviewQuestion } from '@/components/question-review';
import { index as practice } from '@/routes/practice';
import { index } from '@/routes/saved';

export default function SavedQuestions({
    questions,
}: {
    questions: ReviewQuestion[];
}) {
    return (
        <>
            <Head title="Soal tersimpan" />
            <div className="flex max-w-3xl flex-col gap-6 p-4">
                <div>
                    <h1 className="text-2xl font-semibold">Soal tersimpan</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Soal yang kamu simpan dari pembahasan, lengkap dengan
                        kunci dan pembahasannya. Yang terakhir disimpan tampil
                        paling atas.
                    </p>
                </div>

                {questions.length === 0 ? (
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
                    <ol className="flex flex-col gap-4">
                        {questions.map((q) => (
                            <li key={q.id}>
                                <QuestionReview q={q} showVerdict={false} />
                            </li>
                        ))}
                    </ol>
                )}
            </div>
        </>
    );
}

SavedQuestions.layout = {
    breadcrumbs: [{ title: 'Soal tersimpan', href: index() }],
};
