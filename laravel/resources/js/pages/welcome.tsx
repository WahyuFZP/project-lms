import { Head, Link, usePage } from "@inertiajs/react";
import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { dashboard, login, register } from "@/routes";
import type { Auth } from "@/types";

type Blueprint = {
    minutes: number;
    sections: { section: string; count: number }[];
    passingGrade: Record<string, number>;
};

const SECTION_NAME: Record<string, string> = {
    TWK: "Tes Wawasan Kebangsaan",
    TIU: "Tes Intelegensia Umum",
    TKP: "Tes Karakteristik Pribadi",
};

const SECTION_SCORING: Record<string, string> = {
    TWK: "Benar 5, salah atau kosong 0.",
    TIU: "Benar 5, salah atau kosong 0.",
    TKP: "Setiap pilihan bernilai 1 sampai 5.",
};

// Every option is worth at most 5 points: the key in TWK/TIU, the best answer in TKP.
const MAX_PER_QUESTION = 5;

const FAQ = [
    [
        "Sinyal putus di tengah ujian",
        "Jawaban disimpan dulu di perangkatmu dan dikirim ulang otomatis begitu koneksi kembali. Di atas layar terlihat berapa jawaban yang masih menunggu.",
    ],
    [
        "Halaman tertutup atau HP mati",
        "Buka lagi dari perangkat mana pun. Soal, jawaban, dan tanda ragu-ragu kembali seperti terakhir kali, dan sisa waktu tetap dihitung dari server.",
    ],
    [
        "Waktu habis sebelum selesai",
        "Ujian terkirim otomatis dengan semua jawaban yang sudah masuk. Kamu tidak perlu menekan apa pun.",
    ],
    [
        "Ragu dengan jawaban",
        "Tandai ragu-ragu. Nomornya berwarna kuning di navigasi soal, jadi mudah dicari lagi sebelum selesai.",
    ],
    [
        "Kenapa total skor tinggi tapi tidak lolos",
        "Kelulusan dilihat per subtes. Kalau satu saja di bawah ambang batasnya, hasilnya belum lolos walau totalnya besar.",
    ],
];

const STEPS = [
    [
        "Skor per subtes langsung keluar",
        "Lengkap dengan subtes mana yang belum mencapai ambang batas.",
    ],
    [
        "Pembahasan setiap soal",
        "Jawabanmu, kunci, bobot tiap pilihan TKP, dan penjelasannya. Terbuka setelah ujian dikirim.",
    ],
    [
        "Ranking di try-out akbar",
        "Posisimu secara nasional dan di formasi target yang sama. Hanya percobaan pertama yang dihitung, nama peserta lain disamarkan.",
    ],
];

/** Counts from 0 to `to` once, after `delay` ms. Jumps straight to `to` under reduced motion. */
function useCountUp(to: number, duration = 900, delay = 0): number {
    const [n, setN] = useState(0);

    useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            setN(to);

            return;
        }

        let raf = 0;
        const t0 = performance.now() + delay;
        const step = (t: number) => {
            const p = Math.min(1, Math.max(0, (t - t0) / duration));
            setN(Math.round(to * (1 - (1 - p) ** 3)));

            if (p < 1) {
                raf = requestAnimationFrame(step);
            }
        };
        raf = requestAnimationFrame(step);

        return () => cancelAnimationFrame(raf);
    }, [to, duration, delay]);

    return n;
}

export default function Welcome({
    blueprint,
}: {
    blueprint: Blueprint | null;
}) {
    const { auth, name } = usePage<{ auth: Auth; name: string }>().props;
    const total = blueprint?.sections.reduce((n, s) => n + s.count, 0) ?? 0;
    const signedIn = Boolean(auth.user);
    const cta = (
        <Button variant="highlight" size="lg" asChild>
            <Link href={signedIn ? dashboard() : register()}>
                {signedIn ? "Lanjut ke try-out" : "Buat akun latihan"}
            </Link>
        </Button>
    );

    return (
        <>
            <Head title="Latihan SKD CPNS" />
            <div className="min-h-svh bg-background text-foreground">
                <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur-md">
                    <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
                        <Link
                            href="/"
                            className="rounded-md font-display text-lg font-semibold text-primary outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        >
                            {name}
                        </Link>
                        <nav
                            aria-label="Bagian halaman"
                            className="hidden items-center gap-6 text-sm text-muted-foreground md:flex"
                        >
                            {blueprint && (
                                <a
                                    href="#scoring"
                                    className="transition-colors hover:text-foreground"
                                >
                                    Penilaian
                                </a>
                            )}
                            <a
                                href="#after"
                                className="transition-colors hover:text-foreground"
                            >
                                Setelah ujian
                            </a>
                            <a
                                href="#faq"
                                className="transition-colors hover:text-foreground"
                            >
                                Pertanyaan
                            </a>
                        </nav>
                        <div className="flex items-center gap-2">
                            {signedIn ? (
                                <Button variant="outline" asChild>
                                    <Link href={dashboard()}>Buka try-out</Link>
                                </Button>
                            ) : (
                                <>
                                    <Button variant="ghost" asChild>
                                        <Link href={login()}>Masuk</Link>
                                    </Button>
                                    <Button asChild>
                                        <Link href={register()}>Daftar</Link>
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                <main>
                    <section className="mx-auto grid max-w-6xl items-center gap-14 px-5 pt-12 pb-20 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pt-20 lg:pb-28">
                        <div>
                            <h1 className="animate-rise text-4xl leading-[1.08] font-semibold text-balance sm:text-5xl lg:text-6xl">
                                Latihan SKD dengan aturan{" "}
                                <span className="relative whitespace-nowrap text-primary">
                                    hari ujian
                                    <svg
                                        aria-hidden
                                        viewBox="0 0 200 12"
                                        preserveAspectRatio="none"
                                        className="absolute -bottom-2 left-0 h-3 w-full text-highlight"
                                    >
                                        <path
                                            d="M2 8 C 50 2, 120 2, 198 7"
                                            pathLength={1}
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="4"
                                            strokeLinecap="round"
                                            className="animate-draw [animation-delay:500ms]"
                                        />
                                    </svg>
                                </span>
                                .
                            </h1>
                            <p className="mt-7 max-w-xl animate-rise text-lg leading-relaxed text-muted-foreground [animation-delay:100ms]">
                                Waktu dihitung di server dan skor dinilai per
                                subtes seperti CAT BKN. Refresh atau sinyal
                                putus tidak menghapus jawabanmu.
                            </p>
                            <div className="mt-8 flex animate-rise flex-wrap items-center gap-3 [animation-delay:200ms]">
                                {cta}
                                {blueprint && (
                                    <Button variant="outline" size="lg" asChild>
                                        <a href="#scoring">
                                            Lihat cara penilaian
                                        </a>
                                    </Button>
                                )}
                            </div>
                            {blueprint && (
                                <HeroFacts
                                    total={total}
                                    minutes={blueprint.minutes}
                                    sections={blueprint.sections.length}
                                />
                            )}
                        </div>

                        {blueprint && (
                            <ExamPreview
                                sections={blueprint.sections}
                                minutes={blueprint.minutes}
                            />
                        )}
                    </section>

                    {blueprint && (
                        <section
                            id="scoring"
                            aria-labelledby="scoring-title"
                            className="scroll-mt-16 bg-sidebar text-sidebar-foreground"
                        >
                            <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-24">
                                <div className="reveal max-w-2xl">
                                    <h2
                                        id="scoring-title"
                                        className="text-3xl font-semibold sm:text-4xl"
                                    >
                                        Tiga subtes, tiga ambang batas
                                    </h2>
                                    <p className="mt-4 leading-relaxed opacity-85">
                                        Lolos kalau ketiga ambang batas
                                        terpenuhi, bukan dari total skor. Garis
                                        kuning menunjukkan batasnya.
                                    </p>
                                </div>
                                <ul className="mt-12 grid gap-4 md:grid-cols-3">
                                    {blueprint.sections.map((s) => {
                                        const max = s.count * MAX_PER_QUESTION;
                                        const pass =
                                            blueprint.passingGrade[s.section];
                                        const at = `${(pass / max) * 100}%`;

                                        return (
                                            <li
                                                key={s.section}
                                                className="reveal flex flex-col rounded-xl border border-sidebar-border bg-sidebar-accent/60 p-6 transition-colors hover:bg-sidebar-accent"
                                            >
                                                <p className="font-display text-4xl font-semibold">
                                                    {s.section}
                                                </p>
                                                <p className="mt-1 text-sm opacity-85">
                                                    {SECTION_NAME[s.section] ??
                                                        ""}
                                                </p>
                                                <p className="mt-6 text-sm opacity-85">
                                                    {s.count} soal ·{" "}
                                                    {SECTION_SCORING[
                                                        s.section
                                                    ] ?? ""}
                                                </p>
                                                <div
                                                    className="relative mt-auto pt-6"
                                                    role="img"
                                                    aria-label={`Ambang batas ${pass} dari nilai maksimal ${max}`}
                                                >
                                                    <div className="h-2 rounded-full bg-sidebar-foreground/15">
                                                        <div
                                                            className="reveal-bar h-full origin-left rounded-full bg-sidebar-foreground/50"
                                                            style={{
                                                                width: at,
                                                            }}
                                                        />
                                                    </div>
                                                    <span
                                                        className="absolute bottom-[-4px] h-4 w-1 -translate-x-1/2 rounded-sm bg-highlight"
                                                        style={{ left: at }}
                                                    />
                                                </div>
                                                <p className="mt-3 flex justify-between text-sm">
                                                    <span>
                                                        Ambang batas{" "}
                                                        <span className="font-semibold text-highlight tabular-nums">
                                                            {pass}
                                                        </span>
                                                    </span>
                                                    <span className="opacity-85 tabular-nums">
                                                        maks {max}
                                                    </span>
                                                </p>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        </section>
                    )}

                    <section
                        id="after"
                        aria-labelledby="after-title"
                        className="mx-auto max-w-6xl scroll-mt-16 px-5 py-20 sm:px-8 lg:py-28"
                    >
                        <h2
                            id="after-title"
                            className="reveal max-w-xl text-3xl font-semibold sm:text-4xl"
                        >
                            Setelah kamu menekan Selesai
                        </h2>
                        <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
                            {STEPS.map(([title, body], i) => (
                                <li key={title} className="reveal">
                                    <span className="font-display text-5xl font-semibold text-highlight tabular-nums">
                                        {String(i + 1).padStart(2, "0")}
                                    </span>
                                    <p className="mt-4 border-t pt-4 text-lg font-semibold">
                                        {title}
                                    </p>
                                    <p className="mt-2 leading-relaxed text-muted-foreground">
                                        {body}
                                    </p>
                                </li>
                            ))}
                        </ol>
                    </section>

                    <section
                        id="faq"
                        aria-labelledby="faq-title"
                        className="scroll-mt-16 border-y bg-card"
                    >
                        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
                            <div className="reveal">
                                <h2
                                    id="faq-title"
                                    className="text-3xl font-semibold sm:text-4xl"
                                >
                                    Kalau sesuatu terjadi di tengah ujian
                                </h2>
                                <p className="mt-4 leading-relaxed text-muted-foreground">
                                    Hal yang paling sering ditanyakan sebelum
                                    try-out pertama.
                                </p>
                            </div>
                            <div className="reveal divide-y border-y">
                                {FAQ.map(([q, a], i) => (
                                    <details
                                        key={q}
                                        name="faq"
                                        open={i === 0}
                                        className="group"
                                    >
                                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-semibold outline-none focus-visible:text-primary [&::-webkit-details-marker]:hidden">
                                            {q}
                                            <ChevronDown
                                                aria-hidden
                                                className="size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-open:rotate-180"
                                            />
                                        </summary>
                                        <p className="pb-5 leading-relaxed text-muted-foreground">
                                            {a}
                                        </p>
                                    </details>
                                ))}
                            </div>
                        </div>
                    </section>

                    <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
                        <div className="reveal flex flex-col items-start gap-6 rounded-2xl bg-primary px-6 py-12 text-primary-foreground sm:px-12 md:flex-row md:items-center md:justify-between">
                            <h2 className="max-w-lg text-3xl font-semibold text-balance">
                                Satu akun untuk semua try-out dan riwayat
                                skormu.
                            </h2>
                            {cta}
                        </div>
                    </section>
                </main>

                <footer className="border-t">
                    <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
                        <p>
                            <span className="font-display font-semibold text-foreground">
                                {name}
                            </span>{" "}
                            · Platform latihan mandiri, tidak berafiliasi dengan
                            BKN atau KemenPANRB.
                        </p>
                        <p>© {new Date().getFullYear()}</p>
                    </div>
                </footer>
            </div>
        </>
    );
}

function HeroFacts({
    total,
    minutes,
    sections,
}: {
    total: number;
    minutes: number;
    sections: number;
}) {
    const facts = [
        [useCountUp(total, 900, 300), "soal"],
        [useCountUp(minutes, 900, 300), "menit"],
        [useCountUp(sections, 600, 300), "subtes"],
    ] as const;

    return (
        <dl className="mt-12 flex animate-rise gap-8 border-t pt-6 [animation-delay:300ms] sm:gap-12">
            {facts.map(([n, label]) => (
                <div key={label}>
                    <dt className="sr-only">{label}</dt>
                    <dd>
                        <span className="font-display text-3xl font-semibold tabular-nums sm:text-4xl">
                            {n}
                        </span>
                        <span className="ml-1.5 text-sm text-muted-foreground">
                            {label}
                        </span>
                    </dd>
                </div>
            ))}
        </dl>
    );
}

/**
 * A miniature of the real exam screen: the server timer ticking down and the question
 * navigator filling in, so visitors see how the CAT screen behaves before signing up.
 */
function ExamPreview({
    sections,
    minutes,
}: {
    sections: Blueprint["sections"];
    minutes: number;
}) {
    const [left, setLeft] = useState(minutes * 60 - 1);
    const answered = 64;
    const flagged = new Set([11, 37, 52]);
    const CELL_START = 400;
    const CELL_STEP = 35;
    // The chip counts in step with the cells filling, so both tell the same story.
    const saved = useCountUp(answered, answered * CELL_STEP, CELL_START);

    useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            return;
        }

        const tick = setInterval(
            () => setLeft((s) => Math.max(0, s - 1)),
            1000,
        );

        return () => clearInterval(tick);
    }, []);

    const cells = sections.flatMap((s) =>
        Array.from({ length: s.count }, () => s.section),
    );

    return (
        <figure className="animate-rise [animation-delay:150ms]">
            <div className="relative">
                {/* Offset panel frames the product screen; it is the only backdrop on the page. */}
                <div
                    aria-hidden
                    className="absolute inset-0 translate-x-3 translate-y-3 rounded-2xl bg-secondary sm:translate-x-5 sm:translate-y-5"
                />
                <div className="relative rounded-2xl border bg-card shadow-sm">
                    <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
                        <span className="text-sm font-medium">
                            Try-out SKD · Soal {answered + 1}
                        </span>
                        <span className="rounded-md bg-primary px-2.5 py-1 font-medium text-primary-foreground tabular-nums">
                            {String(Math.floor(left / 60)).padStart(2, "0")}:
                            {String(left % 60).padStart(2, "0")}
                        </span>
                    </div>
                    <ol
                        aria-hidden
                        className="grid grid-cols-10 gap-1 p-4 sm:gap-1.5"
                    >
                        {cells.map((section, i) => (
                            <li
                                key={i}
                                title={section}
                                style={{
                                    animationDelay: `${CELL_START + i * CELL_STEP}ms`,
                                }}
                                className={cn(
                                    "flex aspect-square items-center justify-center rounded-sm border text-[10px] tabular-nums sm:text-xs",
                                    i < answered &&
                                        (flagged.has(i)
                                            ? "animate-cell border-highlight bg-highlight text-highlight-foreground"
                                            : "animate-cell border-primary bg-primary text-primary-foreground"),
                                    i === answered &&
                                        "ring-2 ring-ring ring-offset-2 ring-offset-card",
                                    i > answered && "text-muted-foreground",
                                )}
                            >
                                {i + 1}
                            </li>
                        ))}
                    </ol>
                </div>
                <p
                    aria-hidden
                    className="absolute -top-13 right-0 animate-pop rounded-lg border bg-card px-3 py-2 text-sm shadow-md [animation-delay:600ms]"
                >
                    <span className="font-semibold tabular-nums">{saved}</span>
                    <span className="text-muted-foreground">
                        {" "}
                        jawaban tersimpan
                    </span>
                </p>
                <p
                    aria-hidden
                    className="absolute -bottom-5 left-4 flex animate-pop items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm shadow-md [animation-delay:2800ms]"
                >
                    <span className="size-3 rounded-sm bg-highlight" />
                    {flagged.size} ditandai ragu-ragu
                </p>
            </div>
            <figcaption className="mt-12 text-sm text-muted-foreground">
                Navigasi soal saat ujian: hijau sudah dijawab, kuning ditandai
                ragu-ragu.
            </figcaption>
        </figure>
    );
}
