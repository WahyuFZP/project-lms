import { Head, Link } from '@inertiajs/react';
import { Check, X } from 'lucide-react';
import { SKD_MAX, ThresholdBar } from '@/components/dashboard-insights';
import { ScoreHero } from '@/components/score-hero';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { review, retry } from '@/routes/exam';

type Props = {
    sessionId: string;
    packageName: string;
    scores: Record<string, number>;
    passingGrade: Record<string, number>;
    sections: string[];
    total: number;
    passed: boolean;
    reviewOpensAt: string | null;
    wrongCount: number | null;
};

export default function ExamResult({
    sessionId,
    packageName,
    scores,
    passingGrade,
    sections,
    total,
    passed,
    reviewOpensAt,
    wrongCount,
}: Props) {
    // SKB packages carry no passing grade: show the score only, no pass/fail verdict.
    const graded = Object.keys(passingGrade).length > 0;

    return (
        <>
            <Head title={`Hasil ${packageName}`} />
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 sm:p-6">
                <ScoreHero
                    label={packageName}
                    title={
                        !graded
                            ? 'Try-out selesai'
                            : passed
                              ? 'Lolos ambang batas'
                              : 'Belum lolos ambang batas'
                    }
                    score={total}
                >
                    {graded
                        ? 'Peserta harus lolos ambang batas di setiap subtes.'
                        : 'Try-out ini tidak memakai ambang batas. Setiap jawaban benar bernilai 5.'}
                </ScoreHero>

                <div className="rounded-lg card-line bg-card px-4 py-2 sm:px-6">
                    <table className="w-full text-left">
                        <thead className="text-sm text-muted-foreground">
                            <tr className="border-b">
                                <th className="w-2/5 py-2 font-normal">
                                    Subtes
                                </th>
                                <th className="py-2 text-right font-normal">
                                    Skor
                                </th>
                                {graded && (
                                    <>
                                        <th className="py-2 text-right font-normal">
                                            Ambang
                                        </th>
                                        <th className="py-2 text-right font-normal">
                                            Status
                                        </th>
                                    </>
                                )}
                            </tr>
                        </thead>
                        <tbody className="font-mono tabular-nums">
                            {sections.map((section) => {
                                const score = scores[section] ?? 0;
                                const min = passingGrade[section] ?? 0;

                                return (
                                    <tr
                                        key={section}
                                        className="border-b last:border-0"
                                    >
                                        <td className="py-3 font-medium">
                                            {section}
                                            {graded && SKD_MAX[section] && (
                                                <ThresholdBar
                                                    score={score}
                                                    pass={min}
                                                    max={SKD_MAX[section]}
                                                />
                                            )}
                                        </td>
                                        <td className="py-3 text-right">
                                            {score}
                                        </td>
                                        {graded && (
                                            <>
                                                <td className="py-3 text-right">
                                                    {min}
                                                </td>
                                                <td
                                                    className={
                                                        score >= min
                                                            ? 'py-3 pl-3 text-right text-success'
                                                            : 'py-3 pl-3 text-right text-destructive'
                                                    }
                                                >
                                                    <span className="inline-flex items-center gap-1">
                                                        {score >= min ? (
                                                            <Check
                                                                aria-hidden
                                                                className="size-4"
                                                            />
                                                        ) : (
                                                            <X
                                                                aria-hidden
                                                                className="size-4"
                                                            />
                                                        )}
                                                        {score >= min
                                                            ? 'Lolos'
                                                            : 'Kurang'}
                                                    </span>
                                                </td>
                                            </>
                                        )}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                <div className="flex flex-wrap gap-2">
                    {reviewOpensAt ? (
                        <p className="w-full text-sm text-muted-foreground">
                            Pembahasan try-out akbar dibuka{' '}
                            {new Date(reviewOpensAt).toLocaleString('id-ID', {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                            })}
                            , setelah semua peserta selesai.
                        </p>
                    ) : (
                        <>
                            <Button asChild>
                                <Link href={review(sessionId)}>
                                    Lihat pembahasan
                                </Link>
                            </Button>
                            {wrongCount ? (
                                <Button asChild variant="outline">
                                    <Link href={retry(sessionId)}>
                                        Ulang {wrongCount} soal belum poin penuh
                                    </Link>
                                </Button>
                            ) : null}
                        </>
                    )}
                    <Button asChild variant="outline">
                        <Link href={dashboard()}>
                            Kembali ke daftar try-out
                        </Link>
                    </Button>
                </div>
            </div>
        </>
    );
}

ExamResult.layout = {
    breadcrumbs: [{ title: 'Try-out', href: dashboard() }],
};
