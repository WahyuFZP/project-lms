import { Head, Link } from '@inertiajs/react';
import { Check, ChevronRight, X } from 'lucide-react';
import type { Attempt, Stats } from '@/components/dashboard-insights';
import { Pager, pageUrl } from '@/components/pager';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import { result } from '@/routes/exam';
import { index } from '@/routes/history';

type Props = {
    attempts: {
        data: Omit<Attempt, 'passing_grade'>[];
        current_page: number;
        last_page: number;
        total: number;
        from: number | null;
        to: number | null;
        first_page_url: string;
    };
    stats: Stats;
};

const SUBTESTS = ['TWK', 'TIU', 'TKP'];
const fmt = (iso: string) =>
    new Date(iso).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });

export default function HistoryIndex({ attempts, stats }: Props) {
    return (
        <>
            <Head title="Riwayat" />
            <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 sm:p-6">
                <div>
                    <h1 className="text-3xl leading-tight font-bold tracking-tight">
                        Riwayat try-out
                    </h1>
                    <p className="mt-1 text-muted-foreground">
                        Semua try-out yang sudah kamu selesaikan, dari yang
                        terbaru.
                    </p>
                </div>

                {attempts.total === 0 ? (
                    <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed p-8 text-center">
                        <p className="text-muted-foreground">
                            Belum ada try-out yang selesai. Skor dan
                            pembahasannya tersimpan di sini setelah kamu
                            menyelesaikan satu paket.
                        </p>
                        <Button asChild>
                            <Link href={dashboard()}>Pilih Paket Try-out</Link>
                        </Button>
                    </div>
                ) : (
                    <>
                        {stats.taken > 0 && (
                            <dl
                                aria-label="Ringkasan try-out SKD"
                                className="vivid vivid-deep grid grid-cols-2 gap-y-4 rounded-lg card-line p-4 sm:grid-cols-4 sm:p-5 sm:[&>div+div]:border-l sm:[&>div+div]:pl-5"
                            >
                                {[
                                    ['Try-out SKD selesai', stats.taken],
                                    ['Lolos ambang', stats.passed],
                                    ['Skor terbaik', stats.best],
                                    ['Skor rata-rata', stats.average],
                                ].map(([label, value]) => (
                                    <div key={label}>
                                        <dt className="text-sm">{label}</dt>
                                        <dd className="mt-1 font-mono text-3xl font-medium tabular-nums">
                                            {value}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        )}

                        <div className="overflow-hidden rounded-lg card-line bg-card">
                            <table className="w-full text-left [&_td]:px-3 [&_td]:py-3 [&_th]:px-3 [&_th]:py-2.5 [&_th]:font-normal sm:[&_td]:px-4 sm:[&_th]:px-4">
                                <caption className="sr-only">
                                    Daftar try-out yang sudah selesai
                                </caption>
                                <thead className="border-b bg-muted/60 text-sm text-muted-foreground">
                                    <tr>
                                        <th scope="col">Paket</th>
                                        {SUBTESTS.map((s) => (
                                            <th
                                                key={s}
                                                scope="col"
                                                className="hidden text-right lg:table-cell"
                                            >
                                                {s}
                                            </th>
                                        ))}
                                        <th scope="col" className="text-right">
                                            Skor
                                        </th>
                                        <th
                                            scope="col"
                                            className="hidden sm:table-cell"
                                        >
                                            Status
                                        </th>
                                        <th scope="col" className="w-10">
                                            <span className="sr-only">
                                                Buka
                                            </span>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {attempts.data.map((a) => (
                                        // The link stretches over the row, so the whole row opens the result.
                                        <tr
                                            key={a.id}
                                            className="group relative transition-colors focus-within:bg-muted hover:bg-muted/60"
                                        >
                                            <td>
                                                <Link
                                                    href={result(a.id)}
                                                    className="font-medium outline-none after:absolute after:inset-0 focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
                                                >
                                                    {a.name}
                                                </Link>
                                                <span className="block text-sm text-muted-foreground">
                                                    {fmt(a.submitted_at)}
                                                </span>
                                                <Status
                                                    attempt={a}
                                                    className="mt-1 sm:hidden"
                                                />
                                            </td>
                                            {SUBTESTS.map((s) => (
                                                <td
                                                    key={s}
                                                    className="hidden text-right font-mono text-muted-foreground tabular-nums lg:table-cell"
                                                >
                                                    {a.scores[s] ?? '-'}
                                                </td>
                                            ))}
                                            <td className="text-right font-mono text-lg font-medium tabular-nums">
                                                {a.total}
                                            </td>
                                            <td className="hidden sm:table-cell">
                                                <Status attempt={a} />
                                            </td>
                                            <td>
                                                <ChevronRight
                                                    aria-hidden
                                                    className="size-4 text-muted-foreground"
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pager
                            label="Halaman riwayat"
                            page={attempts.current_page}
                            last={attempts.last_page}
                            href={(n) => pageUrl(attempts.first_page_url, n)}
                            only={['attempts']}
                            summary={`${attempts.from}–${attempts.to} dari ${attempts.total} try-out`}
                        />
                    </>
                )}
            </div>
        </>
    );
}

function Status({
    attempt,
    className,
}: {
    attempt: Pick<Attempt, 'passed' | 'skb'>;
    className?: string;
}) {
    // SKB has no passing grade, so it gets a label instead of a verdict.
    if (attempt.skb) {
        return (
            <span className={cn('text-sm text-muted-foreground', className)}>
                SKB, tanpa ambang
            </span>
        );
    }

    const Icon = attempt.passed ? Check : X;

    return (
        <span
            className={cn(
                'flex items-center gap-1 text-sm font-medium whitespace-nowrap',
                attempt.passed ? 'text-success' : 'text-destructive',
                className,
            )}
        >
            <Icon aria-hidden className="size-4" />
            {attempt.passed ? 'Lolos' : 'Belum lolos'}
        </span>
    );
}

HistoryIndex.layout = {
    breadcrumbs: [{ title: 'Riwayat', href: index() }],
};
