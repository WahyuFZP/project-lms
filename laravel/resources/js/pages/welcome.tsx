import { Head, Link, usePage } from '@inertiajs/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
    ArrowRight,
    ArrowUpRight,
    Check,
    Menu,
    Moon,
    Play,
    Sun,
    UserRound,
} from 'lucide-react';
import {
    lazy,
    Suspense,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from 'react';
import type { ComponentProps, PointerEvent } from 'react';
import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';
import { dashboard, login, register } from '@/routes';
import { request } from '@/routes/password';
import type { Auth } from '@/types';

gsap.registerPlugin(ScrollTrigger);

// three.js is large; only the landing page loads it, and only after first paint.
const SECTIONS = [
    ['#subtes', 'Subtes'],
    ['#hasil', 'Hasil ujian'],
    ['#tutor', 'Tutor'],
    ['#harga', 'Harga'],
    ['#faq', 'Pertanyaan'],
] as const;

const Scene3DLazy = lazy(() => import('@/components/landing/scene3d'));

type Blueprint = {
    minutes: number;
    sections: { section: string; count: number }[];
    passingGrade: Record<string, number>;
};

const SECTION_INFO: Record<string, { name: string; scoring: string }> = {
    TWK: {
        name: 'Tes Wawasan Kebangsaan',
        scoring: 'Benar 5, salah atau kosong 0',
    },
    TIU: {
        name: 'Tes Intelegensia Umum',
        scoring: 'Benar 5, salah atau kosong 0',
    },
    TKP: {
        name: 'Tes Karakteristik Pribadi',
        scoring: 'Setiap pilihan bernilai 1 sampai 5',
    },
};

// Every option is worth at most 5 points: the key in TWK/TIU, the best answer in TKP.
const MAX_PER_QUESTION = 5;

const FAQ = [
    [
        'Bagaimana kalau sinyal putus di tengah ujian?',
        'Jawaban disimpan dulu di perangkatmu dan dikirim ulang otomatis begitu koneksi kembali. Di atas layar terlihat berapa jawaban yang masih menunggu.',
    ],
    [
        'Kalau halaman tertutup atau HP mati?',
        'Buka lagi dari perangkat mana pun. Soal, jawaban, dan tanda ragu-ragu kembali seperti terakhir kali, dan sisa waktu tetap dihitung dari server.',
    ],
    [
        'Apa yang terjadi kalau waktu habis?',
        'Ujian terkirim otomatis dengan semua jawaban yang sudah masuk. Kamu tidak perlu menekan apa pun.',
    ],
    [
        'Bagaimana kalau ragu dengan jawaban?',
        'Tandai ragu-ragu. Nomornya berwarna oranye di navigasi soal, jadi mudah dicari lagi sebelum selesai.',
    ],
    [
        'Kenapa total skor tinggi tapi tidak lolos?',
        'Kelulusan dilihat per subtes. Kalau satu saja di bawah ambang batasnya, hasilnya belum lolos walau totalnya besar.',
    ],
];

const ABOUT =
    'Latihan yang meniru hari ujian sampai ke hal kecil: urutan subtes, cara skor, ambang batas, dan waktu yang terus berjalan.';

const reducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Scene3D(props: ComponentProps<typeof Scene3DLazy>) {
    const { resolvedAppearance } = useAppearance();

    // Re-keyed on theme so the scene re-reads the palette.
    return (
        <Suspense fallback={null}>
            <Scene3DLazy key={resolvedAppearance} {...props} />
        </Suspense>
    );
}

/** Counts from 0 to `to` once, after `delay` ms. Jumps straight to `to` under reduced motion. */
function useCountUp(to: number, duration = 900, delay = 0): number {
    const [n, setN] = useState(0);

    useEffect(() => {
        if (reducedMotion()) {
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

/** Feeds the pointer position to CSS so `.spotlight` surfaces light up under the cursor. */
const spotlight = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--y', `${e.clientY - r.top}px`);
};

function Tag({
    children,
    tone = 'highlight',
}: {
    children: string;
    tone?: 'highlight' | 'primary';
}) {
    return (
        <span
            data-anim="pop"
            className={cn(
                'inline-block -rotate-3 rounded-full px-3 py-1 text-xs font-semibold',
                tone === 'highlight'
                    ? 'bg-highlight text-highlight-foreground'
                    : 'bg-primary text-primary-foreground',
            )}
        >
            {children}
        </span>
    );
}

function ThemeToggle({ className }: { className?: string }) {
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const dark = resolvedAppearance === 'dark';

    return (
        <button
            type="button"
            onClick={() => updateAppearance(dark ? 'light' : 'dark')}
            aria-label={dark ? 'Pakai tema terang' : 'Pakai tema gelap'}
            title={dark ? 'Tema terang' : 'Tema gelap'}
            className={cn(
                'relative flex size-10 items-center justify-center overflow-hidden rounded-full border bg-card transition-colors outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50',
                className,
            )}
        >
            <Sun
                aria-hidden
                className={cn(
                    'absolute size-4 transition-all duration-500',
                    dark
                        ? 'translate-y-0 rotate-0 opacity-100'
                        : 'translate-y-6 rotate-90 opacity-0',
                )}
            />
            <Moon
                aria-hidden
                className={cn(
                    'absolute size-4 transition-all duration-500',
                    dark
                        ? '-translate-y-6 -rotate-90 opacity-0'
                        : 'translate-y-0 rotate-0 opacity-100',
                )}
            />
        </button>
    );
}

const pill =
    'inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-[0.98]';

export default function Welcome({
    blueprint,
    whatsapp,
}: {
    blueprint: Blueprint | null;
    whatsapp: string | null;
}) {
    const { auth, name } = usePage<{ auth: Auth; name: string }>().props;
    const root = useRef<HTMLDivElement>(null);
    const total = blueprint?.sections.reduce((n, s) => n + s.count, 0) ?? 0;
    const signedIn = Boolean(auth.user);
    const startHref = signedIn ? dashboard() : register();
    const startLabel = signedIn ? 'Lanjut ke try-out' : 'Coba 1 try-out gratis';

    // One GSAP context for the page: every module gets its own entrance, all reverted on unmount.
    useLayoutEffect(() => {
        const mm = gsap.matchMedia(root);

        mm.add('(prefers-reduced-motion: no-preference)', () => {
            gsap.timeline({ defaults: { ease: 'power3.out' } })
                .from('[data-hero] > *', {
                    y: 40,
                    opacity: 0,
                    duration: 0.9,
                    stagger: 0.09,
                })
                .from(
                    '[data-hero-card]',
                    {
                        rotateY: -38,
                        rotateX: 22,
                        z: -260,
                        opacity: 0,
                        duration: 1.4,
                    },
                    0.15,
                )
                .from(
                    '[data-hero-shape]',
                    {
                        scale: 0.6,
                        opacity: 0,
                        duration: 1.1,
                        stagger: 0.12,
                    },
                    0.1,
                );

            // After its entrance the hero card drifts slowly, so the hero is not frozen without the tiles.
            gsap.to('[data-hero-card]', {
                y: -12,
                duration: 3.2,
                ease: 'sine.inOut',
                repeat: -1,
                yoyo: true,
                delay: 1.6,
            });

            // Cards unmask upward one after another instead of just fading in.
            gsap.utils
                .toArray<HTMLElement>('[data-anim="cards"]')
                .forEach((el) =>
                    gsap.from(el.children, {
                        clipPath: 'inset(100% 0% 0% 0% round 1.25rem)',
                        y: 32,
                        duration: 1,
                        stagger: 0.12,
                        ease: 'power3.out',
                        clearProps: 'clipPath',
                        scrollTrigger: { trigger: el, start: 'top 82%' },
                    }),
                );

            // Call to action: the panel opens out from a smaller rounded window as it scrolls in.
            gsap.utils.toArray<HTMLElement>('[data-cta]').forEach((el) => {
                gsap.fromTo(
                    el,
                    { clipPath: 'inset(8% 7% 8% 7% round 3rem)' },
                    {
                        clipPath: 'inset(0% 0% 0% 0% round 2rem)',
                        ease: 'none',
                        scrollTrigger: {
                            trigger: el,
                            start: 'top 95%',
                            end: 'top 40%',
                            scrub: 0.6,
                        },
                    },
                );
                gsap.from(el.querySelectorAll('[data-cta-item]'), {
                    y: 28,
                    opacity: 0,
                    duration: 0.9,
                    stagger: 0.1,
                    ease: 'power3.out',
                    scrollTrigger: { trigger: el, start: 'top 70%' },
                });
            });

            gsap.utils
                .toArray<HTMLElement>('[data-anim="rise"]')
                .forEach((el) =>
                    gsap.from(el, {
                        y: 48,
                        scale: 0.97,
                        opacity: 0,
                        duration: 1.2,
                        ease: 'power2.out',
                        scrollTrigger: { trigger: el, start: 'top 88%' },
                    }),
                );

            gsap.utils.toArray<HTMLElement>('[data-bar-y]').forEach((el, i) =>
                gsap.from(el, {
                    scaleY: 0,
                    duration: 1.1,
                    delay: (i % 3) * 0.12,
                    ease: 'power3.out',
                    scrollTrigger: { trigger: el, start: 'top 95%' },
                }),
            );

            gsap.utils
                .toArray<HTMLElement>('[data-anim="stagger"]')
                .forEach((el) =>
                    gsap.from(el.children, {
                        y: 40,
                        opacity: 0,
                        duration: 0.8,
                        stagger: 0.1,
                        ease: 'power3.out',
                        scrollTrigger: { trigger: el, start: 'top 80%' },
                    }),
                );

            gsap.utils.toArray<HTMLElement>('[data-anim="pop"]').forEach((el) =>
                gsap.from(el, {
                    scale: 0,
                    rotate: -20,
                    duration: 0.7,
                    ease: 'back.out(2)',
                    scrollTrigger: { trigger: el, start: 'top 90%' },
                }),
            );

            gsap.utils.toArray<HTMLElement>('[data-bar]').forEach((el) =>
                gsap.from(el, {
                    scaleX: 0,
                    duration: 1.2,
                    ease: 'power2.out',
                    scrollTrigger: { trigger: el, start: 'top 90%' },
                }),
            );

            // The about statement fills in word by word as it scrolls through.
            gsap.fromTo(
                '[data-words] span',
                { opacity: 0.2 },
                {
                    opacity: 1,
                    stagger: 0.05,
                    ease: 'none',
                    scrollTrigger: {
                        trigger: '[data-words]',
                        start: 'top 80%',
                        end: 'bottom 45%',
                        scrub: true,
                    },
                },
            );

            gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) =>
                gsap.to(el, {
                    yPercent: Number(el.dataset.parallax),
                    ease: 'none',
                    scrollTrigger: {
                        trigger: el,
                        start: 'top bottom',
                        end: 'bottom top',
                        scrub: true,
                    },
                }),
            );

            // The result stack fans out as it enters.
            gsap.from('[data-fan] > [data-layer]', {
                rotate: 0,
                x: 0,
                y: 0,
                duration: 1.2,
                ease: 'power3.out',
                stagger: 0.1,
                scrollTrigger: { trigger: '[data-fan]', start: 'top 75%' },
            });
        });

        return () => mm.revert();
    }, []);

    return (
        <>
            <Head title="Latihan SKD CPNS" />
            <div
                ref={root}
                className="min-h-svh bg-background font-body text-foreground [&_h1]:font-heading [&_h2]:font-heading [&_h3]:font-heading"
            >
                <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md">
                    <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
                        <Wordmark name={name} />
                        <nav
                            aria-label="Bagian halaman"
                            className="hidden items-center gap-7 text-sm md:flex"
                        >
                            {SECTIONS.map(([href, label]) => (
                                <a
                                    key={href}
                                    href={href}
                                    className="text-muted-foreground transition-colors hover:text-foreground"
                                >
                                    {label}
                                </a>
                            ))}
                        </nav>
                        <div className="flex items-center gap-2">
                            <ThemeToggle />
                            {!signedIn && (
                                <Link
                                    href={login()}
                                    className="hidden rounded-full px-4 py-2 text-sm font-semibold hover:bg-muted sm:block"
                                >
                                    Masuk
                                </Link>
                            )}
                            <Link
                                href={startHref}
                                className={cn(
                                    pill,
                                    'h-10 bg-foreground px-5 text-background hover:bg-foreground/85',
                                )}
                            >
                                {signedIn ? 'Buka try-out' : 'Daftar'}
                            </Link>
                            <MobileMenu signedIn={signedIn} />
                        </div>
                    </div>
                </header>

                <main className="overflow-x-clip">
                    <Hero
                        blueprint={blueprint}
                        total={total}
                        startHref={startHref}
                        startLabel={startLabel}
                    />

                    {blueprint && (
                        <section className="relative mx-auto max-w-4xl px-5 py-24 text-center sm:px-8">
                            <Tag tone="primary">Tentang</Tag>
                            <p
                                data-words
                                className="mt-6 text-2xl leading-snug font-semibold text-balance sm:text-4xl"
                            >
                                {ABOUT.split(' ').map((w, i) => (
                                    <span key={i}>{w} </span>
                                ))}
                            </p>
                            <Facts
                                items={[
                                    [total, 'Soal', 'dalam satu try-out'],
                                    [
                                        blueprint.minutes,
                                        'Menit',
                                        'dihitung dari server',
                                    ],
                                    [
                                        blueprint.sections.length,
                                        'Subtes',
                                        'TWK, TIU, dan TKP',
                                    ],
                                ]}
                            />
                        </section>
                    )}

                    {blueprint && <Subtests blueprint={blueprint} />}

                    {blueprint && (
                        <section
                            id="hasil"
                            className="mx-auto grid max-w-6xl scroll-mt-20 items-center gap-16 px-5 py-24 sm:px-8 lg:grid-cols-2 lg:py-32"
                        >
                            <ResultStack blueprint={blueprint} />
                            <div data-anim="stagger">
                                <div>
                                    <Tag>Setelah ujian</Tag>
                                </div>
                                <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
                                    Tahu persis{' '}
                                    <span className="text-highlight">
                                        subtes mana
                                    </span>{' '}
                                    yang perlu dikejar
                                </h2>
                                <p className="mt-4 leading-relaxed text-muted-foreground">
                                    Begitu kamu menekan Selesai, skor keluar per
                                    subtes lengkap dengan selisihnya dari ambang
                                    batas.
                                </p>
                                <ol className="mt-8 flex flex-col">
                                    {[
                                        [
                                            'Pembahasan setiap soal',
                                            'Jawabanmu, kunci, dan bobot tiap pilihan TKP.',
                                        ],
                                        [
                                            'Ranking try-out akbar',
                                            'Nasional dan per formasi, nama peserta lain disamarkan.',
                                        ],
                                        [
                                            'Riwayat skor',
                                            'Kemajuanmu terlihat dari try-out ke try-out.',
                                        ],
                                    ].map(([title, body], i) => (
                                        <li
                                            key={title}
                                            className="grid grid-cols-[2.5rem_1fr] gap-x-3 border-t py-4 last:border-b"
                                        >
                                            <span className="text-sm font-bold text-highlight tabular-nums">
                                                {String(i + 1).padStart(2, '0')}
                                            </span>
                                            <span>
                                                <span className="font-semibold">
                                                    {title}
                                                </span>
                                                <span className="mt-0.5 block text-sm text-muted-foreground">
                                                    {body}
                                                </span>
                                            </span>
                                        </li>
                                    ))}
                                </ol>
                                <Link
                                    href={startHref}
                                    className={cn(
                                        pill,
                                        'group mt-9 h-11 bg-primary text-primary-foreground hover:bg-primary/90',
                                    )}
                                >
                                    {startLabel}
                                    <ArrowRight
                                        aria-hidden
                                        className="size-4 transition-transform group-hover:translate-x-0.5"
                                    />
                                </Link>
                            </div>
                        </section>
                    )}

                    <Tutors />

                    <Pricing signedIn={signedIn} />

                    <Faq />

                    <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
                        <div
                            data-cta
                            onPointerMove={spotlight}
                            className="spotlight relative isolate overflow-hidden rounded-[2rem] bg-primary text-primary-foreground"
                        >
                            <Scene3D
                                variant="wave"
                                className="absolute inset-x-0 bottom-0 -z-10 h-2/3 w-full opacity-70"
                            />
                            <div className="grid gap-10 px-6 py-14 sm:px-12 md:grid-cols-[1.4fr_1fr] md:items-end md:py-20">
                                <div data-cta-item>
                                    <Tag>Mulai sekarang</Tag>
                                    <h2 className="mt-5 max-w-lg text-3xl font-extrabold tracking-tight text-balance sm:text-5xl">
                                        Siap mencoba{' '}
                                        <span className="whitespace-nowrap">
                                            try-out
                                        </span>{' '}
                                        pertamamu?
                                    </h2>
                                    <p className="mt-4 max-w-md opacity-75">
                                        Buat akun, kerjakan satu try-out, lalu
                                        pelajari pembahasannya sebelum mencoba
                                        lagi.
                                    </p>
                                    <Link
                                        href={startHref}
                                        className={cn(
                                            pill,
                                            'group mt-8 bg-highlight text-highlight-foreground hover:bg-highlight/85',
                                        )}
                                    >
                                        {startLabel}
                                        <ArrowRight
                                            aria-hidden
                                            className="size-4 transition-transform group-hover:translate-x-0.5"
                                        />
                                    </Link>
                                </div>
                                {!signedIn && (
                                    <Link
                                        data-cta-item
                                        href={login()}
                                        className="group flex items-center justify-between gap-4 rounded-2xl border border-current/15 p-5 backdrop-blur-sm transition-colors hover:bg-current/5"
                                    >
                                        <span>
                                            <span className="block font-semibold">
                                                Sudah punya akun?
                                            </span>
                                            <span className="text-sm opacity-70">
                                                Lanjutkan try-out dan lihat
                                                riwayat skormu.
                                            </span>
                                        </span>
                                        <ArrowUpRight
                                            aria-hidden
                                            className="size-5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                        />
                                    </Link>
                                )}
                            </div>
                        </div>
                    </section>
                </main>

                <Footer name={name} signedIn={signedIn} />
                {whatsapp && <WhatsAppButton number={whatsapp} />}
            </div>
        </>
    );
}

function Wordmark({ name }: { name: string }) {
    return (
        <Link
            href="/"
            className="flex items-center gap-2 rounded-md text-lg font-extrabold tracking-tight outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
            <span
                aria-hidden
                className="flex size-8 -rotate-6 items-center justify-center rounded-lg bg-highlight text-base text-highlight-foreground"
            >
                {name.charAt(0)}
            </span>
            {name}
        </Link>
    );
}

function Hero({
    blueprint,
    total,
    startHref,
    startLabel,
}: {
    blueprint: Blueprint | null;
    total: number;
    startHref: ReturnType<typeof dashboard>;
    startLabel: string;
}) {
    return (
        <section className="relative isolate overflow-hidden bg-gradient-to-b from-highlight/15 via-highlight/5 to-background">
            <div className="mx-auto grid max-w-6xl items-center gap-16 px-5 pt-12 pb-24 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:pt-16 lg:pb-32">
                <div data-hero>
                    <div>
                        <Tag>Simulasi CAT SKD</Tag>
                    </div>
                    <h1 className="mt-5 text-4xl leading-[1.08] font-extrabold tracking-tight text-balance sm:text-5xl lg:text-[3.5rem]">
                        Latihan SKD Lebih Terarah &amp;{' '}
                        <span className="relative text-highlight">
                            Sesuai Aturan
                            <svg
                                aria-hidden
                                viewBox="0 0 200 12"
                                preserveAspectRatio="none"
                                className="absolute -bottom-2 left-0 h-3 w-full text-primary"
                            >
                                <path
                                    d="M2 8 C 50 2, 120 2, 198 7"
                                    pathLength={1}
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                    className="animate-draw [animation-delay:900ms]"
                                />
                            </svg>
                        </span>
                    </h1>
                    <p className="mt-7 max-w-lg leading-relaxed text-muted-foreground">
                        {total || 110} soal, {blueprint?.minutes ?? 100} menit,
                        dinilai per subtes seperti CAT BKN. Waktu dihitung di
                        server, jadi refresh atau sinyal putus tidak menghapus
                        jawabanmu.
                    </p>
                    <div className="mt-9 flex flex-wrap items-center gap-5">
                        <Link
                            href={startHref}
                            className={cn(
                                pill,
                                'group bg-primary text-primary-foreground shadow-sm hover:bg-primary/90',
                            )}
                        >
                            {startLabel}
                            <ArrowRight
                                aria-hidden
                                className="size-4 transition-transform group-hover:translate-x-0.5"
                            />
                        </Link>
                        <a
                            href="#subtes"
                            className="group inline-flex items-center gap-3 rounded-full text-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        >
                            <span className="relative flex size-11 items-center justify-center rounded-full bg-highlight text-highlight-foreground transition-transform group-hover:scale-105">
                                <span className="absolute inset-0 animate-ping rounded-full bg-highlight/40 [animation-duration:2.4s] motion-reduce:hidden" />
                                <Play
                                    aria-hidden
                                    className="relative size-4 fill-current"
                                />
                            </span>
                            Cara kerjanya
                        </a>
                    </div>
                </div>

                {blueprint && (
                    <ExamCard3D
                        sections={blueprint.sections}
                        minutes={blueprint.minutes}
                    />
                )}
            </div>
        </section>
    );
}

function Facts({ items }: { items: [number, string, string][] }) {
    return (
        <dl
            data-anim="stagger"
            className="mt-14 grid grid-cols-3 gap-4 border-t pt-10"
        >
            {items.map(([n, label, sub]) => (
                <Fact key={label} n={n} label={label} sub={sub} />
            ))}
        </dl>
    );
}

function Fact({ n, label, sub }: { n: number; label: string; sub: string }) {
    const shown = useCountUp(n, 1000, 200);

    return (
        <div className="flex flex-col items-center gap-1 sm:flex-row sm:justify-center sm:gap-3">
            <dd className="text-4xl font-extrabold tracking-tight tabular-nums sm:text-5xl">
                {shown}
            </dd>
            <dt className="text-sm leading-tight text-muted-foreground sm:text-left">
                <span className="block font-semibold text-foreground">
                    {label}
                </span>
                {sub}
            </dt>
        </div>
    );
}

/**
 * The real exam screen in miniature, tilted in 3D: it follows the pointer, and its labels
 * float above it in depth. The timer ticks and the navigator fills in as on exam day.
 */
function ExamCard3D({
    sections,
    minutes,
}: {
    sections: Blueprint['sections'];
    minutes: number;
}) {
    const [left, setLeft] = useState(minutes * 60 - 1);
    const tilt = useRef<HTMLDivElement>(null);
    const answered = 64;
    const flagged = new Set([11, 37, 52]);
    const CELL_START = 900;
    const CELL_STEP = 28;
    // The label counts in step with the cells filling, so both tell the same story.
    const saved = useCountUp(answered, answered * CELL_STEP, CELL_START);

    useEffect(() => {
        if (reducedMotion()) {
            return;
        }

        const tick = setInterval(
            () => setLeft((s) => Math.max(0, s - 1)),
            1000,
        );
        const el = tilt.current!;
        gsap.set(el, { rotateY: -10, rotateX: 6 });
        const ry = gsap.quickTo(el, 'rotateY', {
            duration: 0.8,
            ease: 'power3',
        });
        const rx = gsap.quickTo(el, 'rotateX', {
            duration: 0.8,
            ease: 'power3',
        });
        const onMove = (e: globalThis.PointerEvent) => {
            ry(-10 + ((e.clientX / window.innerWidth) * 2 - 1) * 12);
            rx(6 - ((e.clientY / window.innerHeight) * 2 - 1) * 8);
        };
        window.addEventListener('pointermove', onMove, { passive: true });

        return () => {
            clearInterval(tick);
            window.removeEventListener('pointermove', onMove);
        };
    }, []);

    const cells = sections.flatMap((s) =>
        Array.from({ length: s.count }, () => s.section),
    );
    let before = 0;
    const perSection = sections.map((s) => {
        const done = Math.max(0, Math.min(s.count, answered - before));
        before += s.count;

        return { ...s, done };
    });

    return (
        <figure className="relative mx-auto w-full max-w-md [perspective:1400px] lg:max-w-none">
            <div aria-hidden className="pointer-events-none absolute inset-0">
                <span
                    data-hero-shape
                    className="absolute -top-8 -right-6 size-72 rounded-full border-2 border-dashed border-teal/40 sm:size-96"
                />
                <span
                    data-hero-shape
                    className="absolute top-0 right-2 h-[80%] w-[55%]"
                >
                    <span className="block size-full rounded-[2rem] bg-teal [transform:skewX(-12deg)]" />
                </span>
                <span
                    data-hero-shape
                    className="absolute bottom-0 left-4 h-[50%] w-[42%]"
                >
                    <span className="block size-full rounded-[2rem] bg-highlight [transform:skewX(-12deg)]" />
                </span>
            </div>

            <div data-hero-card className="[transform-style:preserve-3d]">
                <div
                    ref={tilt}
                    className="relative mx-6 my-10 [transform-style:preserve-3d] sm:mx-14 sm:my-14"
                >
                    <div className="overflow-hidden rounded-2xl border bg-card/95 shadow-2xl shadow-foreground/15 backdrop-blur">
                        <div className="flex items-center justify-between gap-3 border-b bg-gradient-to-r from-secondary to-card px-4 py-3">
                            <span className="text-sm font-semibold">
                                Try-out SKD · Soal {answered + 1}
                            </span>
                            <span className="rounded-md bg-primary px-2.5 py-1 text-sm font-semibold text-primary-foreground tabular-nums">
                                {String(Math.floor(left / 60)).padStart(2, '0')}
                                :{String(left % 60).padStart(2, '0')}
                            </span>
                        </div>
                        <ol
                            aria-hidden
                            className="grid grid-cols-10 gap-1 p-3 sm:p-4"
                        >
                            {cells.map((section, i) => (
                                <li
                                    key={i}
                                    title={section}
                                    style={{
                                        animationDelay: `${CELL_START + i * CELL_STEP}ms`,
                                    }}
                                    className={cn(
                                        'flex aspect-square items-center justify-center rounded-[4px] border text-[9px] tabular-nums sm:text-[11px]',
                                        i < answered &&
                                            (flagged.has(i)
                                                ? 'animate-cell border-highlight bg-highlight text-highlight-foreground'
                                                : 'animate-cell border-primary bg-primary text-primary-foreground'),
                                        i === answered &&
                                            'ring-2 ring-ring ring-offset-1 ring-offset-card',
                                        i > answered && 'text-muted-foreground',
                                    )}
                                >
                                    {i + 1}
                                </li>
                            ))}
                        </ol>
                        <div className="grid grid-cols-3 gap-3 border-t px-4 py-3">
                            {perSection.map((s) => (
                                <div key={s.section} className="text-xs">
                                    <div className="flex justify-between">
                                        <span className="font-semibold">
                                            {s.section}
                                        </span>
                                        <span className="text-muted-foreground tabular-nums">
                                            {s.done}/{s.count}
                                        </span>
                                    </div>
                                    <div className="mt-1.5 h-1 rounded-full bg-muted">
                                        <div
                                            className="h-full origin-left animate-grow rounded-full bg-primary [animation-delay:1.2s]"
                                            style={{
                                                width: `${(s.done / s.count) * 100}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <p
                        aria-hidden
                        className="absolute -top-6 -left-4 rounded-xl border bg-card px-3 py-2 text-sm shadow-lg [transform:translateZ(70px)] sm:-left-8"
                    >
                        <span className="block animate-float">
                            <span className="font-bold tabular-nums">
                                {saved}
                            </span>
                            <span className="text-muted-foreground">
                                {' '}
                                jawaban tersimpan
                            </span>
                        </span>
                    </p>
                    <p
                        aria-hidden
                        className="absolute -right-3 -bottom-5 rounded-xl border bg-card px-3 py-2 text-sm shadow-lg [transform:translateZ(90px)] sm:-right-8"
                    >
                        <span className="flex animate-float items-center gap-2 [animation-delay:1s]">
                            <span className="size-3 rounded-sm bg-highlight" />
                            {flagged.size} ditandai ragu-ragu
                        </span>
                    </p>
                </div>
            </div>
            <figcaption className="sr-only">
                Navigasi soal saat ujian: hijau sudah dijawab, oranye ditandai
                ragu-ragu.
            </figcaption>
        </figure>
    );
}

function Subtests({ blueprint }: { blueprint: Blueprint }) {
    return (
        <section id="subtes" className="scroll-mt-20 bg-muted/60">
            <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8 lg:py-28">
                <div data-anim="stagger" className="max-w-xl">
                    <div>
                        <Tag>Subtes SKD</Tag>
                    </div>
                    <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                        Tiga subtes,{' '}
                        <span className="text-highlight">
                            tiga ambang batas
                        </span>
                    </h2>
                    <p className="mt-4 text-muted-foreground">
                        Lolos kalau ketiga ambang batas terpenuhi, bukan dari
                        total skor.
                    </p>
                </div>

                <div className="mt-12 grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
                    <ThresholdChart blueprint={blueprint} />

                    <ul data-anim="cards" className="flex flex-col gap-3">
                        {blueprint.sections.map((s, i) => {
                            const info = SECTION_INFO[s.section];
                            const max = s.count * MAX_PER_QUESTION;
                            const pass = blueprint.passingGrade[s.section];

                            return (
                                <li
                                    key={s.section}
                                    onPointerMove={spotlight}
                                    className="spotlight group relative grid grid-cols-[auto_1fr_auto] items-center gap-x-5 overflow-hidden rounded-2xl border bg-card px-5 py-5 transition-colors duration-300 hover:border-primary/40"
                                >
                                    <span className="text-stroke text-5xl font-extrabold tracking-tight tabular-nums">
                                        {String(i + 1).padStart(2, '0')}
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block text-lg font-bold">
                                            {s.section}{' '}
                                            <span className="text-sm font-normal text-muted-foreground">
                                                {info?.name}
                                            </span>
                                        </span>
                                        <span className="block text-sm text-muted-foreground">
                                            {s.count} soal · {info?.scoring}
                                        </span>
                                        <span className="mt-3 block h-1.5 rounded-full bg-muted">
                                            <span
                                                data-bar
                                                className="block h-full origin-left rounded-full bg-gradient-to-r from-primary to-teal"
                                                style={{
                                                    width: `${(pass / max) * 100}%`,
                                                }}
                                            />
                                        </span>
                                    </span>
                                    <span className="text-right">
                                        <span className="block text-3xl font-extrabold text-highlight tabular-nums">
                                            {pass}
                                        </span>
                                        <span className="text-xs text-muted-foreground tabular-nums">
                                            dari {max}
                                        </span>
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            </div>
        </section>
    );
}

/** An example result, labeled as one, fanned over two paper layers. Built from the real passing grades. */
function ResultStack({ blueprint }: { blueprint: Blueprint }) {
    // Example scores only: one subtest just under its threshold, to show the per-subtest rule.
    const offsets: Record<string, number> = { TWK: 20, TIU: -5, TKP: 4 };

    return (
        <figure
            data-fan
            data-parallax="-8"
            className="relative mx-auto w-full max-w-md py-6"
        >
            <div
                data-layer
                aria-hidden
                className="absolute inset-6 translate-x-8 translate-y-6 rotate-6 rounded-3xl bg-highlight/80"
            />
            <div
                data-layer
                aria-hidden
                className="absolute inset-6 -translate-x-6 translate-y-3 -rotate-3 rounded-3xl bg-teal/70"
            />
            <div className="relative rounded-3xl border bg-card p-6 shadow-2xl shadow-foreground/10">
                <div className="flex items-center justify-between">
                    <p className="font-bold">Hasil try-out</p>
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
                        Contoh
                    </span>
                </div>
                <ul className="mt-5 flex flex-col gap-4">
                    {blueprint.sections.map((s) => {
                        const pass = blueprint.passingGrade[s.section];
                        const score = pass + (offsets[s.section] ?? 0);
                        const max = s.count * MAX_PER_QUESTION;
                        const ok = score >= pass;

                        return (
                            <li key={s.section}>
                                <div className="flex items-baseline justify-between text-sm">
                                    <span className="font-semibold">
                                        {s.section}
                                    </span>
                                    <span className="tabular-nums">
                                        <span className="font-bold">
                                            {score}
                                        </span>
                                        <span className="text-muted-foreground">
                                            {' '}
                                            / ambang {pass}
                                        </span>
                                    </span>
                                </div>
                                <div className="relative mt-2 h-2 rounded-full bg-muted">
                                    <div
                                        data-bar
                                        className={cn(
                                            'h-full origin-left rounded-full',
                                            ok
                                                ? 'bg-primary'
                                                : 'bg-destructive',
                                        )}
                                        style={{
                                            width: `${(score / max) * 100}%`,
                                        }}
                                    />
                                    <span
                                        className="absolute -top-1 h-4 w-0.5 bg-foreground/60"
                                        style={{
                                            left: `${(pass / max) * 100}%`,
                                        }}
                                    />
                                </div>
                            </li>
                        );
                    })}
                </ul>
                <p className="mt-6 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
                    Belum lolos: TIU kurang 5 poin dari ambang batas.
                </p>
            </div>
        </figure>
    );
}

function Faq() {
    return (
        <section id="faq" className="scroll-mt-20 bg-muted/60">
            <div className="mx-auto grid max-w-6xl gap-10 px-5 py-24 sm:px-8 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
                <div
                    data-anim="stagger"
                    className="lg:sticky lg:top-28 lg:self-start"
                >
                    <div>
                        <Tag>FAQ</Tag>
                    </div>
                    <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                        Pertanyaan yang{' '}
                        <span className="text-highlight">sering diajukan</span>
                    </h2>
                    <p className="mt-4 leading-relaxed text-muted-foreground">
                        Hal yang paling sering ditanyakan sebelum try-out
                        pertama.
                    </p>
                </div>
                <div data-anim="stagger" className="flex flex-col">
                    {FAQ.map(([q, a], i) => (
                        <details
                            key={q}
                            name="faq"
                            open={i === 0}
                            className="group border-b first:border-t"
                        >
                            <summary className="grid cursor-pointer list-none grid-cols-[2.5rem_1fr_auto] items-center gap-3 py-5 font-semibold outline-none focus-visible:text-primary [&::-webkit-details-marker]:hidden">
                                <span className="text-sm text-muted-foreground tabular-nums transition-colors group-open:text-highlight">
                                    {String(i + 1).padStart(2, '0')}
                                </span>
                                {q}
                                <span className="flex size-8 items-center justify-center rounded-full border transition-all duration-300 group-open:rotate-45 group-open:border-highlight group-open:bg-highlight group-open:text-highlight-foreground">
                                    <span
                                        aria-hidden
                                        className="text-lg leading-none"
                                    >
                                        +
                                    </span>
                                </span>
                            </summary>
                            <p className="pb-6 pl-[3.25rem] leading-relaxed text-muted-foreground">
                                {a}
                            </p>
                        </details>
                    ))}
                </div>
            </div>
        </section>
    );
}

function Footer({ name, signedIn }: { name: string; signedIn: boolean }) {
    const columns: [string, [string, string][]][] = [
        [
            'Produk',
            [
                ['Try-out SKD', signedIn ? dashboard().url : register().url],
                ['Cara penilaian', '#subtes'],
                ['Hasil & pembahasan', '#hasil'],
            ],
        ],
        [
            'Akun',
            signedIn
                ? [['Buka try-out', dashboard().url]]
                : [
                      ['Masuk', login().url],
                      ['Daftar', register().url],
                      ['Lupa kata sandi', request().url],
                  ],
        ],
        [
            'Bantuan',
            [
                ['Pertanyaan umum', '#faq'],
                ['Harga paket', '#harga'],
            ],
        ],
    ];

    return (
        <footer className="bg-footer text-footer-foreground">
            <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-[1.6fr_repeat(3,1fr)]">
                <div>
                    <Wordmark name={name} />
                    <p className="mt-4 max-w-xs text-sm leading-relaxed text-footer-foreground/70">
                        Simulasi CAT SKD dengan aturan, waktu, dan cara skor
                        seperti hari ujian.
                    </p>
                </div>
                {columns.map(([title, links]) => (
                    <nav key={title} aria-label={title}>
                        <p className="text-sm font-semibold">{title}</p>
                        <ul className="mt-4 flex flex-col gap-3 text-sm">
                            {links.map(([label, href]) => (
                                <li key={label}>
                                    {href.startsWith('#') ? (
                                        <a
                                            href={href}
                                            className="text-footer-foreground/70 transition-colors hover:text-footer-foreground"
                                        >
                                            {label}
                                        </a>
                                    ) : (
                                        <Link
                                            href={href}
                                            className="text-footer-foreground/70 transition-colors hover:text-footer-foreground"
                                        >
                                            {label}
                                        </Link>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </nav>
                ))}
            </div>
            <div className="border-t border-footer-foreground/15">
                <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-6 pb-24 text-sm text-footer-foreground/70 sm:pb-6 sm:pr-24 xl:pr-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
                    <p>
                        © {new Date().getFullYear()} {name}. Platform latihan
                        mandiri, tidak berafiliasi dengan BKN atau KemenPANRB.
                    </p>
                    <div className="flex items-center gap-3">
                        <span>Tema</span>
                        <ThemeToggle className="border-footer-foreground/20 bg-transparent hover:bg-footer-foreground/10" />
                    </div>
                </div>
            </div>
        </footer>
    );
}

/**
 * Plain 2D column chart: each subtest's passing grade as a share of its maximum score,
 * so the strictest subtest stands out. The strictest one gets the accent color.
 */
function ThresholdChart({ blueprint }: { blueprint: Blueprint }) {
    const rows = blueprint.sections.map((s) => {
        const max = s.count * MAX_PER_QUESTION;
        const pass = blueprint.passingGrade[s.section];

        return { ...s, max, pass, pct: Math.round((pass / max) * 100) };
    });
    const strictest = rows.reduce((a, b) => (b.pct > a.pct ? b : a));

    return (
        <figure
            data-anim="rise"
            className="rounded-[1.75rem] border bg-card p-6 sm:p-8"
        >
            <figcaption>
                <p className="font-bold">Nilai minimal per subtes</p>
                <p className="mt-1 text-sm text-muted-foreground">
                    Ambang batas sebagai persentase dari nilai maksimal.
                </p>
            </figcaption>

            <div className="mt-8 grid grid-cols-[2.25rem_1fr] gap-x-3">
                <div
                    aria-hidden
                    className="relative h-56 text-[11px] text-muted-foreground tabular-nums"
                >
                    {[100, 75, 50, 25, 0].map((t) => (
                        <span
                            key={t}
                            className="absolute right-0 -translate-y-1/2"
                            style={{ top: `${100 - t}%` }}
                        >
                            {t}%
                        </span>
                    ))}
                </div>
                <div className="relative h-56">
                    {[100, 75, 50, 25, 0].map((t) => (
                        <span
                            key={t}
                            aria-hidden
                            className={cn(
                                'absolute inset-x-0 border-t',
                                t === 0
                                    ? 'border-foreground/25'
                                    : 'border-dashed',
                            )}
                            style={{ top: `${100 - t}%` }}
                        />
                    ))}
                    <ul className="relative grid h-full grid-cols-3 gap-6 px-2 sm:gap-10 sm:px-6">
                        {rows.map((r) => (
                            <li
                                key={r.section}
                                className="relative flex h-full flex-col justify-end"
                                aria-label={`${r.section}: ambang batas ${r.pass} dari ${r.max}, ${r.pct} persen`}
                            >
                                <div
                                    data-bar-y
                                    className={cn(
                                        'relative origin-bottom rounded-t-lg',
                                        r === strictest
                                            ? 'bg-highlight'
                                            : 'bg-primary',
                                    )}
                                    style={{ height: `${r.pct}%` }}
                                >
                                    <span className="absolute inset-x-0 -top-7 text-center text-sm font-bold tabular-nums">
                                        {r.pct}%
                                    </span>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
                <span />
                <ul
                    aria-hidden
                    className="mt-3 grid grid-cols-3 gap-6 px-2 text-center sm:gap-10 sm:px-6"
                >
                    {rows.map((r) => (
                        <li key={r.section}>
                            <span className="block text-sm font-bold">
                                {r.section}
                            </span>
                            <span className="text-xs text-muted-foreground tabular-nums">
                                {r.pass}/{r.max}
                            </span>
                        </li>
                    ))}
                </ul>
            </div>

            <p className="mt-6 border-t pt-4 text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">
                    {strictest.section} paling ketat:
                </span>{' '}
                kamu perlu {strictest.pct}% dari nilai maksimalnya, padahal
                tidak ada pilihan bernilai nol.
            </p>
        </figure>
    );
}

/** Below md the header links are hidden, so phones get them in a sheet instead. */
function MobileMenu({ signedIn }: { signedIn: boolean }) {
    return (
        <Sheet>
            <SheetTrigger
                aria-label="Buka menu"
                className="grid size-10 place-items-center rounded-full hover:bg-muted md:hidden"
            >
                <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent
                side="top"
                className="rounded-b-[1.75rem] px-5 pt-5 pb-6"
            >
                <SheetTitle className="font-sans">Menu</SheetTitle>
                <nav aria-label="Bagian halaman" className="mt-2 grid">
                    {SECTIONS.map(([href, label]) => (
                        <SheetClose key={href} asChild>
                            <a
                                href={href}
                                className="border-b py-3.5 text-lg font-semibold"
                            >
                                {label}
                            </a>
                        </SheetClose>
                    ))}
                    {!signedIn && (
                        <Link
                            href={login()}
                            className="py-3.5 text-lg font-semibold text-primary"
                        >
                            Masuk
                        </Link>
                    )}
                </nav>
            </SheetContent>
        </Sheet>
    );
}

// TODO: example prices, agreed with the owner as placeholders. Replace before launch; payment is not built yet.
const PLANS = [
    {
        name: 'Gratis',
        price: 'Rp0',
        period: 'untuk akun baru',
        note: '1 try-out, berlaku 30 hari',
        features: [
            '1 try-out SKD lengkap, 110 soal',
            'Skor per subtes dan status lolos',
            'Pembahasan setiap soal',
        ],
        featured: false,
    },
    {
        name: 'Tahunan',
        price: 'Rp149.000',
        period: 'per tahun',
        note: 'Sekitar Rp12.400 per bulan',
        features: [
            '60 try-out SKD selama 12 bulan',
            'Ikut try-out akbar dan ranking nasional',
            'Pembahasan dan riwayat skor',
            'Bantuan CS lewat WhatsApp',
        ],
        featured: true,
    },
];

function Pricing({ signedIn }: { signedIn: boolean }) {
    const href = signedIn ? dashboard() : register();

    return (
        <section id="harga" className="scroll-mt-20">
            <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
                <div data-anim="stagger" className="max-w-xl">
                    <div>
                        <Tag>Harga</Tag>
                    </div>
                    <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                        Satu paket,{' '}
                        <span className="text-highlight">setahun penuh</span>
                    </h2>
                    <p className="mt-4 text-muted-foreground">
                        Coba gratis dulu. Kalau cocok, langganan tahunan cukup
                        untuk satu musim seleksi CPNS.
                    </p>
                </div>

                <ul
                    data-anim="cards"
                    className="mt-12 grid max-w-4xl gap-5 md:grid-cols-2"
                >
                    {PLANS.map((plan) => (
                        <li
                            key={plan.name}
                            className={cn(
                                'flex flex-col rounded-[1.25rem] border p-7 transition-colors duration-300 sm:p-8',
                                plan.featured
                                    ? 'border-primary/40 bg-secondary/70'
                                    : 'bg-card hover:border-primary/40',
                            )}
                        >
                            <h3 className="text-lg font-bold">{plan.name}</h3>
                            <p className="mt-4 flex items-baseline gap-2">
                                <span className="text-4xl font-extrabold tracking-tight tabular-nums">
                                    {plan.price}
                                </span>
                                <span className="text-sm text-muted-foreground">
                                    {plan.period}
                                </span>
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {plan.note}
                            </p>
                            <ul className="mt-6 flex flex-col gap-3 border-t pt-6 text-sm">
                                {plan.features.map((f) => (
                                    <li key={f} className="flex gap-3">
                                        <Check
                                            aria-hidden
                                            className="mt-0.5 size-4 shrink-0 text-primary"
                                        />
                                        {f}
                                    </li>
                                ))}
                            </ul>
                            <Link
                                href={href}
                                className={cn(
                                    pill,
                                    'mt-8 h-11',
                                    plan.featured
                                        ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                                        : 'border bg-background hover:bg-muted',
                                )}
                            >
                                {plan.featured
                                    ? 'Daftar, bayar saat tersedia'
                                    : 'Coba gratis'}
                            </Link>
                        </li>
                    ))}
                </ul>
                <p className="mt-5 text-sm text-muted-foreground">
                    Harga belum final. Pembayaran sedang disiapkan, jadi untuk
                    sekarang kamu bisa mulai dari paket gratis.
                </p>
            </div>
        </section>
    );
}

// TODO: placeholder profiles until the real tutors (name, background, photo) are supplied.
const TUTORS = [
    { subject: 'TWK', area: 'Pancasila, UUD 1945, NKRI, Bhinneka Tunggal Ika' },
    { subject: 'TIU', area: 'Verbal, numerik, dan figural' },
    {
        subject: 'TKP',
        area: 'Pelayanan publik, jejaring kerja, profesionalisme',
    },
];

function Tutors() {
    return (
        <section id="tutor" className="scroll-mt-20 bg-muted/60">
            <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
                <div data-anim="stagger" className="max-w-xl">
                    <div>
                        <Tag>Tutor</Tag>
                    </div>
                    <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                        Soal dan pembahasan dari{' '}
                        <span className="text-highlight">
                            tutor tiap subtes
                        </span>
                    </h2>
                    <p className="mt-4 text-muted-foreground">
                        Setiap subtes dipegang tutor yang fokus di materinya.
                    </p>
                </div>

                <ul
                    data-anim="cards"
                    className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
                >
                    {TUTORS.map((t) => (
                        <li
                            key={t.subject}
                            className="rounded-[1.25rem] border bg-card p-6 transition-colors duration-300 hover:border-primary/40"
                        >
                            <div className="flex items-center gap-4">
                                <span className="flex size-14 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                                    <UserRound aria-hidden className="size-6" />
                                </span>
                                <span>
                                    <span className="block font-bold">
                                        Tutor {t.subject}
                                    </span>
                                    <span className="text-sm text-muted-foreground">
                                        Profil segera diumumkan
                                    </span>
                                </span>
                            </div>
                            <p className="mt-5 border-t pt-4 text-sm leading-relaxed text-muted-foreground">
                                <span className="font-semibold text-foreground">
                                    Materi:
                                </span>{' '}
                                {t.area}
                            </p>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}

/** Customer service shortcut, shown once the visitor has scrolled past the hero. */
function WhatsAppButton({ number }: { number: string }) {
    const [shown, setShown] = useState(false);

    useEffect(() => {
        const onScroll = () => setShown(window.scrollY > 480);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    return (
        <a
            href={`https://wa.me/${number}?text=${encodeURIComponent('Halo, saya mau tanya soal try-out SKD.')}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat CS lewat WhatsApp"
            title="Chat CS lewat WhatsApp"
            inert={!shown}
            className={cn(
                'fixed right-5 bottom-5 z-50 flex size-14 items-center justify-center rounded-full bg-[#1c9e4d] text-white transition-all duration-500 outline-none hover:scale-105 focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:right-8 sm:bottom-8',
                shown ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0',
            )}
        >
            <svg
                aria-hidden
                viewBox="0 0 24 24"
                className="size-7 fill-current"
            >
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
        </a>
    );
}
