import { Head, Link } from '@inertiajs/react';
import { QuestionReview } from '@/components/question-review';
import type { ReviewQuestion } from '@/components/question-review';
import { Button } from '@/components/ui/button';
import { index, show } from '@/routes/practice';

type Props = {
    // Null for a retry of try-out mistakes, which mixes topics.
    topic: { id: number; type: string; name: string } | null;
    score: number;
    max: number;
    questions: ReviewQuestion[];
};

export default function PracticeResult({
    topic,
    score,
    max,
    questions,
}: Props) {
    return (
        <>
            <Head
                title={
                    topic ? `Hasil latihan ${topic.name}` : 'Hasil ulang soal'
                }
            />
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4">
                <div>
                    <p className="text-sm text-muted-foreground">
                        {topic
                            ? `Latihan ${topic.type} · ${topic.name}`
                            : 'Ulang soal belum poin penuh'}
                    </p>
                    <h1 className="mt-1 text-2xl font-semibold">
                        {score} dari {max} poin
                    </h1>
                    <div className="mt-3 flex flex-wrap gap-2">
                        {topic && (
                            <Button asChild>
                                <Link href={show(topic.id)}>
                                    Latihan 10 soal lagi
                                </Link>
                            </Button>
                        )}
                        <Button asChild variant="outline">
                            <Link href={index()}>Pilih topik lain</Link>
                        </Button>
                    </div>
                </div>

                <ol className="flex flex-col gap-4">
                    {questions.map((q) => (
                        <li key={q.id}>
                            <QuestionReview q={q} />
                        </li>
                    ))}
                </ol>
            </div>
        </>
    );
}

PracticeResult.layout = {
    breadcrumbs: [{ title: 'Latihan topik', href: index() }],
};
