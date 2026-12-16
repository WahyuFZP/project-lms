import { Head, router } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { result } from '@/routes/exam';

type Option = { id: number; body: { text?: string } };
type Question = {
    id: number;
    section: string;
    body: { text?: string };
    options: Option[];
};
type Answer = { option_id: number | null; flagged: boolean; seq: number };
type FlushState = 'done' | 'pending' | 'closed';

type Props = {
    sessionId: string;
    packageName: string;
    token: string;
    engineUrl: string;
    watermark: string;
};

const LETTERS = 'ABCDE';

function formatTime(ms: number) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const pad = (n: number) => String(n).padStart(2, '0');

    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export default function Exam({
    sessionId,
    packageName,
    token,
    engineUrl,
    watermark,
}: Props) {
    const storeKey = `exam:${sessionId}`;
    const [questions, setQuestions] = useState<Question[]>([]);
    const [answers, setAnswers] = useState<Record<number, Answer>>({});
    const [current, setCurrent] = useState(0);
    const [deadline, setDeadline] = useState<number | null>(null); // local clock, corrected by server_now
    const [now, setNow] = useState(() => Date.now());
    const [unsent, setUnsent] = useState(0);
    const [online, setOnline] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [confirming, setConfirming] = useState(false);
    // Answers not yet ACKed by the engine. Mirrored to localStorage so a closed tab loses nothing.
    const pending = useRef<Record<number, Answer>>({});
    const flushing = useRef<Promise<FlushState> | null>(null);
    const finishing = useRef(false);

    const api = useCallback(
        (path: string, init?: RequestInit) =>
            fetch(`${engineUrl}/v1/sessions/${sessionId}${path}`, {
                ...init,
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
            }),
        [engineUrl, sessionId, token],
    );

    const persist = useCallback(() => {
        localStorage.setItem(storeKey, JSON.stringify(pending.current));
        setUnsent(Object.keys(pending.current).length);
    }, [storeKey]);

    const send = useCallback(async (): Promise<FlushState> => {
        // Loop until the queue is empty: answers given while a request is in flight go out in the next pass.
        while (Object.keys(pending.current).length > 0) {
            for (const [qid, answer] of Object.entries(pending.current)) {
                let res: Response;

                try {
                    res = await api(`/answers/${qid}`, {
                        method: 'PUT',
                        body: JSON.stringify(answer),
                    });
                } catch {
                    return 'pending'; // offline: keep the queue, retry later
                }

                if (res.status === 409) {
                    return 'closed';
                }

                if (res.status >= 500 || res.status === 429) {
                    return 'pending';
                }

                // 204, or a 4xx retrying cannot fix: either way it leaves the queue,
                // unless the user changed that answer again meanwhile.
                if (pending.current[+qid]?.seq === answer.seq) {
                    delete pending.current[+qid];
                }

                persist();
            }
        }

        return 'done';
    }, [api, persist]);

    const flush = useCallback((): Promise<FlushState> => {
        // .finally runs after the assignment, so the ref is cleared even when send() resolves at once.
        flushing.current ??= send().finally(() => {
            persist();
            flushing.current = null;
        });

        return flushing.current;
    }, [persist, send]);

    const finish = useCallback(
        async (manual: boolean) => {
            if (finishing.current) {
                return;
            }

            finishing.current = true;
            setSubmitting(true);
            setError(null);
            await flush();

            if (manual && Object.keys(pending.current).length > 0) {
                setError(
                    'Masih ada jawaban yang belum terkirim. Periksa koneksi, lalu tekan Selesai lagi.',
                );
                finishing.current = false;
                setSubmitting(false);

                return;
            }

            try {
                const res = await api('/submit', { method: 'POST' });

                if (!res.ok) {
                    throw new Error(String(res.status));
                }

                localStorage.removeItem(storeKey);
                toast.success(
                    manual
                        ? 'Ujian terkirim. Ini hasilmu.'
                        : 'Waktu habis. Ujian terkirim otomatis.',
                );
                router.visit(result(sessionId).url);
            } catch {
                setError(
                    'Gagal mengirim ujian. Periksa koneksi, lalu coba lagi.',
                );
                toast.error(
                    'Gagal mengirim ujian. Periksa koneksi, lalu coba lagi.',
                );
                finishing.current = false; // the timer retries an automatic submit every second
                setSubmitting(false);
            }
        },
        [api, flush, sessionId, storeKey],
    );

    const afterFlush = useCallback(
        (state: FlushState) => {
            if (state === 'closed') {
                void finish(false);
            }
        },
        [finish],
    );

    useEffect(() => {
        (async () => {
            try {
                const [sRes, qRes] = await Promise.all([
                    api(''),
                    api('/questions'),
                ]);

                if (!sRes.ok || !qRes.ok) {
                    throw new Error('load failed');
                }

                const session = await sRes.json();
                const { questions } = await qRes.json();

                if (session.status === 'submitted') {
                    router.visit(result(sessionId).url);

                    return;
                }

                const merged: Record<number, Answer> = {};

                for (const a of session.answers) {
                    merged[a.question_id] = {
                        option_id: a.option_id,
                        flagged: a.flagged,
                        seq: a.seq,
                    };
                }

                const local: Record<number, Answer> = JSON.parse(
                    localStorage.getItem(storeKey) ?? '{}',
                );

                for (const [qid, a] of Object.entries(local)) {
                    if ((merged[+qid]?.seq ?? 0) < a.seq) {
                        merged[+qid] = a;
                    } else {
                        delete local[+qid]; // server already has this or newer
                    }
                }

                pending.current = local;
                setAnswers(merged);
                setQuestions(questions);
                setDeadline(
                    Date.parse(session.deadline_at) -
                        (Date.parse(session.server_now) - Date.now()),
                );
                persist();
                afterFlush(await flush());
            } catch {
                setError(
                    'Soal gagal dimuat. Periksa koneksi, lalu muat ulang halaman ini. Waktu ujian tetap berjalan.',
                );
            }
        })();
    }, [afterFlush, api, flush, persist, sessionId, storeKey]);

    useEffect(() => {
        const tick = setInterval(() => setNow(Date.now()), 1000);

        return () => clearInterval(tick);
    }, []);

    useEffect(() => {
        // Same toast id, so "back online" replaces the offline warning instead of stacking.
        const offline = () => {
            setOnline(false);
            toast.warning(
                'Koneksi terputus. Jawabanmu disimpan di perangkat ini dan dikirim otomatis nanti.',
                { id: 'network', duration: Infinity },
            );
        };
        const online = () => {
            setOnline(true);
            toast.success(
                'Koneksi kembali. Jawaban yang tertunda sedang dikirim.',
                {
                    id: 'network',
                    duration: 4000,
                },
            );
            void flush().then(afterFlush);
        };

        setOnline(navigator.onLine);
        window.addEventListener('offline', offline);
        window.addEventListener('online', online);

        return () => {
            window.removeEventListener('offline', offline);
            window.removeEventListener('online', online);
        };
    }, [afterFlush, flush]);

    useEffect(() => {
        if (deadline !== null && now >= deadline) {
            void finish(false);
        } else if (unsent > 0 && now % 5000 < 1000) {
            // roughly every 5 s while answers are queued
            void flush().then(afterFlush);
        }
    }, [afterFlush, deadline, finish, flush, now, unsent]);

    const update = (qid: number, patch: Partial<Answer>) => {
        if (submitting) {
            return;
        }

        const prev = answers[qid] ?? {
            option_id: null,
            flagged: false,
            seq: 0,
        };
        // Wall-clock seq stays increasing across refreshes and device switches without a stored counter.
        const next = {
            ...prev,
            ...patch,
            seq: Math.max(Date.now(), prev.seq + 1),
        };
        setAnswers((a) => ({ ...a, [qid]: next }));
        pending.current[qid] = next;
        persist();
        void flush().then(afterFlush);
    };

    const q = questions[current];
    const answered = Object.values(answers).filter(
        (a) => a.option_id !== null,
    ).length;
    const remaining = deadline === null ? null : deadline - now;
    const answer = q ? answers[q.id] : undefined;

    const unanswered = questions.length - answered;
    const flaggedCount = Object.values(answers).filter((a) => a.flagged).length;

    // A to E or 1 to 5 picks an option, like the keyboard on a CAT terminal.
    useEffect(() => {
        if (!q || submitting || confirming) {
            return;
        }

        const pick = (e: KeyboardEvent) => {
            if (
                e.ctrlKey ||
                e.metaKey ||
                e.altKey ||
                e.key.length !== 1 ||
                e.target instanceof HTMLInputElement ||
                e.target instanceof HTMLTextAreaElement
            ) {
                return;
            }

            const key = e.key.toLowerCase();
            const i = Math.max('abcde'.indexOf(key), '12345'.indexOf(key));
            const option = q.options[i];

            if (option) {
                e.preventDefault();
                update(q.id, { option_id: option.id });
            }
        };

        window.addEventListener('keydown', pick);

        return () => window.removeEventListener('keydown', pick);
    });

    return (
        <>
            <Head title={packageName} />
            <div className="flex min-h-svh flex-col bg-background">
                <header className="sticky top-0 z-10 flex flex-wrap items-center gap-x-4 gap-y-2 border-b bg-background px-4 py-3">
                    <h1 className="min-w-0 flex-1 truncate font-medium">
                        {packageName}
                    </h1>
                    <span
                        role="status"
                        className={cn(
                            'text-sm',
                            !online
                                ? 'font-medium text-destructive'
                                : unsent > 0
                                  ? 'text-muted-foreground'
                                  : 'text-success',
                        )}
                    >
                        {!online
                            ? unsent > 0
                                ? `Offline, ${unsent} jawaban menunggu`
                                : 'Offline'
                            : unsent > 0
                              ? `Menyimpan… (${unsent})`
                              : 'Tersimpan'}
                    </span>
                    <span
                        className={cn(
                            'rounded-md px-2.5 py-1 font-medium font-mono tabular-nums',
                            remaining !== null && remaining < 60_000
                                ? 'bg-destructive text-primary-foreground'
                                : remaining !== null && remaining < 5 * 60_000
                                  ? 'bg-warning text-warning-foreground'
                                  : 'bg-primary text-primary-foreground',
                        )}
                        aria-label="Sisa waktu"
                    >
                        {remaining === null ? '--:--' : formatTime(remaining)}
                    </span>
                    {/* DialogTrigger, not onClick: Radix returns focus to the trigger when the dialog closes. */}
                    <Dialog open={confirming} onOpenChange={setConfirming}>
                        <DialogTrigger asChild>
                            <Button
                                variant="highlight"
                                disabled={submitting || questions.length === 0}
                            >
                                {submitting ? 'Mengirim…' : 'Selesai'}
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogTitle>
                                Selesaikan ujian sekarang?
                            </DialogTitle>
                            <DialogDescription>
                                Jawaban tidak bisa diubah setelah dikirim.
                            </DialogDescription>
                            <ul className="text-sm">
                                <li>
                                    Terjawab:{' '}
                                    <span className="font-medium font-mono tabular-nums">
                                        {answered} dari {questions.length}
                                    </span>
                                </li>
                                {unanswered > 0 && (
                                    <li className="text-destructive">
                                        Masih kosong:{' '}
                                        <span className="font-medium font-mono tabular-nums">
                                            {unanswered}
                                        </span>
                                    </li>
                                )}
                                {flaggedCount > 0 && (
                                    <li>
                                        Ditandai ragu-ragu:{' '}
                                        <span className="font-medium font-mono tabular-nums">
                                            {flaggedCount}
                                        </span>
                                    </li>
                                )}
                            </ul>
                            <DialogFooter>
                                <DialogClose asChild>
                                    <Button variant="outline">
                                        Kembali ke soal
                                    </Button>
                                </DialogClose>
                                <Button
                                    variant="highlight"
                                    onClick={() => {
                                        setConfirming(false);
                                        void finish(true);
                                    }}
                                >
                                    Kirim jawaban
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </header>

                {error && (
                    <p
                        role="alert"
                        className="border-b border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive"
                    >
                        {error}
                    </p>
                )}

                {!q ? (
                    !error && (
                        <p className="p-6 text-muted-foreground">
                            Memuat soal…
                        </p>
                    )
                ) : (
                    <div className="mx-auto grid w-full max-w-6xl flex-1 gap-6 p-4 lg:grid-cols-[1fr_18rem]">
                        <main
                            className="relative select-none"
                            onCopy={(e) => e.preventDefault()}
                            onContextMenu={(e) => e.preventDefault()}
                        >
                            <div
                                aria-hidden
                                className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden text-2xl font-medium text-foreground/[0.06]"
                            >
                                <span className="-rotate-12">{watermark}</span>
                            </div>
                            <p className="text-sm text-muted-foreground">
                                {q.section} · Soal {current + 1} dari{' '}
                                {questions.length}
                                <span className="hidden sm:inline">
                                    {' '}
                                    · Pilih jawaban dengan tombol A sampai E
                                </span>
                            </p>
                            <p className="mt-3 text-lg leading-relaxed whitespace-pre-line">
                                {q.body.text}
                            </p>
                            <div
                                role="radiogroup"
                                aria-label={`Pilihan jawaban soal ${current + 1}`}
                                className="mt-6 flex flex-col gap-2"
                            >
                                {q.options.map((o, i) => {
                                    const checked = answer?.option_id === o.id;

                                    return (
                                        <button
                                            key={o.id}
                                            type="button"
                                            role="radio"
                                            aria-checked={checked}
                                            disabled={submitting}
                                            onClick={() =>
                                                update(q.id, {
                                                    option_id: o.id,
                                                })
                                            }
                                            className={cn(
                                                'flex min-h-12 items-start gap-3 rounded-md border font-sans px-4 py-3 text-left transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                                                checked
                                                    ? 'border-primary bg-primary text-primary-foreground'
                                                    : 'hover:bg-muted',
                                            )}
                                        >
                                            <span className="font-medium">
                                                {LETTERS[i]}.
                                            </span>
                                            <span>{o.body.text}</span>
                                        </button>
                                    );
                                })}
                            </div>
                            <div className="mt-6 flex flex-wrap items-center gap-2">
                                <Button
                                    variant="outline"
                                    disabled={current === 0}
                                    onClick={() => setCurrent(current - 1)}
                                >
                                    Sebelumnya
                                </Button>
                                <Button
                                    variant="outline"
                                    aria-pressed={answer?.flagged ?? false}
                                    disabled={submitting}
                                    onClick={() =>
                                        update(q.id, {
                                            flagged: !(
                                                answer?.flagged ?? false
                                            ),
                                        })
                                    }
                                    className={cn(
                                        answer?.flagged &&
                                            'border-warning bg-warning text-warning-foreground hover:bg-warning/85',
                                    )}
                                >
                                    Ragu-ragu
                                </Button>
                                <Button
                                    variant="outline"
                                    className="ml-auto"
                                    disabled={current === questions.length - 1}
                                    onClick={() => setCurrent(current + 1)}
                                >
                                    Berikutnya
                                </Button>
                            </div>
                        </main>

                        <nav aria-label="Nomor soal">
                            <p className="mb-3 text-sm text-muted-foreground">
                                {answered} dari {questions.length} terjawab
                            </p>
                            <ol className="grid grid-cols-8 gap-1.5 sm:grid-cols-10 lg:grid-cols-6">
                                {questions.map((item, i) => {
                                    const a = answers[item.id];
                                    const isAnswered = a?.option_id != null;
                                    const status = a?.flagged
                                        ? 'ragu-ragu'
                                        : isAnswered
                                          ? 'terjawab'
                                          : 'kosong';

                                    return (
                                        <li key={item.id}>
                                            <button
                                                type="button"
                                                onClick={() => setCurrent(i)}
                                                aria-label={`Soal ${i + 1}, ${status}`}
                                                aria-current={
                                                    i === current
                                                        ? 'step'
                                                        : undefined
                                                }
                                                className={cn(
                                                    'flex h-9 w-full items-center justify-center rounded border text-sm font-mono tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                                                    a?.flagged
                                                        ? 'rounded-full border-warning bg-warning text-warning-foreground'
                                                        : isAnswered
                                                          ? 'border-primary bg-primary text-primary-foreground'
                                                          : 'hover:bg-muted',
                                                    i === current &&
                                                        'ring-2 ring-ring ring-offset-2 ring-offset-background',
                                                )}
                                            >
                                                {i + 1}
                                            </button>
                                        </li>
                                    );
                                })}
                            </ol>
                            <p className="mt-3 text-xs text-muted-foreground">
                                Kotak terisi: terjawab · Bulat kuning: ragu-ragu
                                · Kotak bergaris tepi: kosong
                            </p>
                        </nav>
                    </div>
                )}
            </div>
        </>
    );
}
