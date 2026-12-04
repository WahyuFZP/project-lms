import { Form, Head, Link } from '@inertiajs/react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';
import { result, show } from '@/routes/exam';
import { start } from '@/routes/tryouts';

type Package = {
    id: number;
    name: string;
    duration_sec: number;
    question_count: number;
    event_id: number | null;
    opens_at: string | null;
    closes_at: string | null;
    startable: boolean;
};

const fmt = (iso: string) =>
    new Date(iso).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });
type Attempt = {
    id: string;
    name: string;
    submitted_at: string;
    total: number;
    passed: boolean;
};
type Props = {
    packages: Package[];
    attemptsLeft: number;
    activeSessionId: string | null;
    history: Attempt[];
};

export default function Dashboard({
    packages,
    attemptsLeft,
    activeSessionId,
    history,
}: Props) {
    return (
        <>
            <Head title="Try-out" />
            <div className="flex max-w-3xl flex-col gap-8 p-4">
                {activeSessionId && (
                    <section className="flex flex-wrap items-center gap-3 rounded-lg border border-primary p-4">
                        <p className="flex-1">
                            Kamu punya try-out yang belum selesai. Waktunya
                            tetap berjalan.
                        </p>
                        <Button asChild>
                            <Link href={show(activeSessionId)}>
                                Lanjutkan ujian
                            </Link>
                        </Button>
                    </section>
                )}

                <section>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h1 className="text-xl font-semibold">Try-out SKD</h1>
                        <p className="text-sm text-muted-foreground">
                            Sisa kuota: {attemptsLeft} kali
                        </p>
                    </div>
                    {packages.length === 0 ? (
                        <p className="mt-4 text-muted-foreground">
                            Belum ada paket try-out yang terbit.
                        </p>
                    ) : (
                        <ul className="mt-4 divide-y rounded-lg border">
                            {packages.map((p) => (
                                <li
                                    key={p.id}
                                    className="flex flex-wrap items-center gap-3 p-4"
                                >
                                    <div className="flex-1">
                                        <p className="font-medium">{p.name}</p>
                                        <p className="text-sm text-muted-foreground">
                                            {p.question_count} soal ·{' '}
                                            {Math.round(p.duration_sec / 60)}{' '}
                                            menit
                                        </p>
                                        {p.event_id && p.opens_at && p.closes_at && (
                                            <p className="text-sm text-muted-foreground">
                                                Try-out akbar · {fmt(p.opens_at)} –{' '}
                                                {fmt(p.closes_at)}
                                            </p>
                                        )}
                                    </div>
                                    {!activeSessionId && (
                                        <Form {...start.form(p.id)}>
                                            {({ processing, errors }) => (
                                                <>
                                                    <Button
                                                        disabled={
                                                            processing ||
                                                            attemptsLeft === 0 ||
                                                            !p.startable
                                                        }
                                                    >
                                                        Mulai
                                                    </Button>
                                                    <InputError
                                                        message={errors.start}
                                                    />
                                                </>
                                            )}
                                        </Form>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                    {attemptsLeft === 0 && (
                        <p className="mt-3 text-sm text-muted-foreground">
                            Kuota habis. Pembelian paket belum tersedia di
                            versi ini.
                        </p>
                    )}
                </section>

                <section>
                    <h2 className="font-semibold">Riwayat</h2>
                    {history.length === 0 ? (
                        <p className="mt-2 text-sm text-muted-foreground">
                            Skor try-out yang sudah kamu selesaikan muncul di
                            sini.
                        </p>
                    ) : (
                        <ul className="mt-2 divide-y rounded-lg border">
                            {history.map((h) => (
                                <li key={h.id}>
                                    <Link
                                        href={result(h.id)}
                                        className="flex flex-wrap items-center gap-3 p-4 hover:bg-muted"
                                    >
                                        <span className="flex-1">
                                            {h.name}
                                            <span className="block text-sm text-muted-foreground">
                                                {new Date(
                                                    h.submitted_at,
                                                ).toLocaleString('id-ID')}
                                            </span>
                                        </span>
                                        <span className="tabular-nums">
                                            {h.total}
                                        </span>
                                        <span
                                            className={
                                                h.passed
                                                    ? 'text-sm font-medium'
                                                    : 'text-sm text-destructive'
                                            }
                                        >
                                            {h.passed ? 'Lolos' : 'Belum lolos'}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Try-out', href: dashboard() }],
};
