import { Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';

type Props = {
    packageName: string;
    scores: Record<string, number>;
    passingGrade: Record<string, number>;
    sections: string[];
    total: number;
    passed: boolean;
};

export default function ExamResult({
    packageName,
    scores,
    passingGrade,
    sections,
    total,
    passed,
}: Props) {
    return (
        <>
            <Head title={`Hasil ${packageName}`} />
            <div className="flex max-w-xl flex-col gap-6 p-4">
                <div>
                    <p className="text-sm text-muted-foreground">
                        {packageName}
                    </p>
                    <h1 className="mt-1 text-2xl font-semibold">
                        {passed
                            ? 'Lolos ambang batas'
                            : 'Belum lolos ambang batas'}
                    </h1>
                    <p className="mt-1 text-muted-foreground">
                        Total skor <span className="tabular-nums">{total}</span>
                        . Peserta harus lolos ambang batas di setiap subtes.
                    </p>
                </div>

                <table className="w-full text-left">
                    <thead className="text-sm text-muted-foreground">
                        <tr className="border-b">
                            <th className="py-2 font-normal">Subtes</th>
                            <th className="py-2 text-right font-normal">Skor</th>
                            <th className="py-2 text-right font-normal">
                                Ambang
                            </th>
                            <th className="py-2 text-right font-normal">
                                Status
                            </th>
                        </tr>
                    </thead>
                    <tbody className="tabular-nums">
                        {sections.map((section) => {
                            const score = scores[section] ?? 0;
                            const min = passingGrade[section] ?? 0;

                            return (
                                <tr key={section} className="border-b">
                                    <td className="py-3 font-medium">
                                        {section}
                                    </td>
                                    <td className="py-3 text-right">{score}</td>
                                    <td className="py-3 text-right">{min}</td>
                                    <td
                                        className={
                                            score >= min
                                                ? 'py-3 text-right'
                                                : 'py-3 text-right text-destructive'
                                        }
                                    >
                                        {score >= min ? 'Lolos' : 'Kurang'}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>

                <Button asChild variant="outline" className="self-start">
                    <Link href={dashboard()}>Kembali ke daftar try-out</Link>
                </Button>
            </div>
        </>
    );
}

ExamResult.layout = {
    breadcrumbs: [{ title: 'Try-out', href: dashboard() }],
};
