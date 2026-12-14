import { Head, Link, usePoll } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import { edit as profile } from '@/routes/profile';
import { index, show } from '@/routes/rankings';

type Row = { rank: number; total: number; name: string; isMe: boolean };
type Props = {
    event: { id: number; name: string; closes_at: string };
    scope: 'national' | 'formation';
    formationName: string | null;
    top: Row[];
    me: { rank: number; total: number } | null;
    participants: number;
    computedAt: string | null;
};

export default function RankingShow({
    event,
    scope,
    formationName,
    top,
    me,
    participants,
    computedAt,
}: Props) {
    // Rankings are recomputed every 5 minutes; refresh the page on the same rhythm.
    usePoll(5 * 60_000);

    const tabs = [
        { key: 'national', label: 'Nasional', query: {} },
        {
            key: 'formation',
            label: formationName ?? 'Formasi',
            query: { scope: 'formation' },
        },
    ] as const;

    return (
        <>
            <Head title={`Ranking ${event.name}`} />
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4">
                <div>
                    <h1 className="text-xl font-semibold">{event.name}</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {computedAt
                            ? `Diperbarui tiap 5 menit · terakhir ${new Date(computedAt).toLocaleTimeString('id-ID', { timeStyle: 'short' })}`
                            : 'Ranking pertama muncul paling lambat 5 menit setelah ada peserta yang selesai.'}
                    </p>
                </div>

                <nav aria-label="Lingkup ranking" className="flex gap-2">
                    {tabs.map((t) =>
                        t.key === 'formation' && !formationName ? (
                            <Link
                                key={t.key}
                                href={profile()}
                                className="rounded-md border px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted"
                            >
                                Pilih formasi target
                            </Link>
                        ) : (
                            <Link
                                key={t.key}
                                href={show(event.id, { query: t.query })}
                                aria-current={
                                    scope === t.key ? 'page' : undefined
                                }
                                className={cn(
                                    'rounded-md border px-3 py-1.5 text-sm',
                                    scope === t.key
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'hover:bg-muted',
                                )}
                            >
                                {t.label}
                            </Link>
                        ),
                    )}
                </nav>

                <p className="rounded-lg border p-4">
                    {me ? (
                        <>
                            Posisimu{' '}
                            <span className="font-semibold font-mono tabular-nums">
                                #{me.rank}
                            </span>{' '}
                            dari {participants} peserta, skor{' '}
                            <span className="font-mono tabular-nums">{me.total}</span>.
                        </>
                    ) : (
                        'Kamu belum masuk ranking ini. Yang dihitung hanya percobaan pertamamu yang sudah selesai dalam jadwal event.'
                    )}
                </p>

                {top.length > 0 && (
                    <table className="w-full text-left">
                        <caption className="sr-only">
                            100 peringkat teratas
                        </caption>
                        <thead className="text-sm text-muted-foreground">
                            <tr className="border-b">
                                <th className="w-16 py-2 font-normal">#</th>
                                <th className="py-2 font-normal">Peserta</th>
                                <th className="py-2 text-right font-normal">
                                    Skor
                                </th>
                            </tr>
                        </thead>
                        <tbody className="font-mono tabular-nums">
                            {top.map((r, i) => (
                                <tr
                                    key={i}
                                    className={cn(
                                        'border-b',
                                        r.isMe && 'bg-muted font-medium',
                                    )}
                                >
                                    <td className="py-2">{r.rank}</td>
                                    <td className="py-2">
                                        {r.name}
                                        {r.isMe && ' (kamu)'}
                                    </td>
                                    <td className="py-2 text-right">
                                        {r.total}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </>
    );
}

RankingShow.layout = {
    breadcrumbs: [{ title: 'Ranking', href: index() }],
};
