import type { ReactNode } from 'react';
import { GovBuilding } from '@/components/dashboard-insights';
import { cn } from '@/lib/utils';

/**
 * Original line art for card banners (PRD 2.6). Same stroke style as GovBuilding,
 * colored by the parent's text color so both themes follow the tokens.
 * No official emblems: no Garuda, KORPRI, BKN, ministry or school logos, no red cross.
 */
function Art({
    className,
    children,
}: {
    className?: string;
    children: ReactNode;
}) {
    return (
        <svg
            aria-hidden
            viewBox="0 0 160 120"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
        >
            {children}
            <path d="M6 112h148" />
        </svg>
    );
}

const SUBTEST: Record<string, ReactNode> = {
    // Book and shield: knowledge of the state and its foundations.
    TWK: (
        <>
            <path d="M14 96q24-10 48 2V48Q38 36 14 46ZM62 98q24-12 48-2V46q-24-10-48 2" />
            <path d="M22 58q14-5 30 1M22 70q14-5 30 1M22 82q14-5 30 1M72 59q16-6 30-1M72 71q16-6 30-1M72 83q16-6 30-1" />
            <path d="M136 30l18 7v17c0 15-8 24-18 30-10-6-18-15-18-30V37Z" />
            <path d="M128 56l6 6 11-13" />
        </>
    ),
    // A number sequence over a shape sequence: verbal, numeric and figural reasoning.
    TIU: (
        <>
            <g fill="currentColor" stroke="none" fontSize="24" fontWeight="700">
                <text x="14" y="44">
                    2
                </text>
                <text x="46" y="44">
                    4
                </text>
                <text x="78" y="44">
                    8
                </text>
            </g>
            <rect
                x="108"
                y="22"
                width="26"
                height="28"
                rx="4"
                strokeDasharray="5 5"
            />
            <circle cx="28" cy="84" r="13" />
            <path d="M60 97l14-26 14 26Z" />
            <rect x="100" y="71" width="26" height="26" rx="2" />
            <path d="M134 84h18M146 78l6 6-6 6" />
        </>
    ),
    // Two people in conversation: service, teamwork, social judgement.
    TKP: (
        <>
            <circle cx="44" cy="62" r="11" />
            <path d="M22 108c0-18 9-28 22-28s22 10 22 28" />
            <circle cx="116" cy="62" r="11" />
            <path d="M94 108c0-18 9-28 22-28s22 10 22 28" />
            <path d="M64 12h36a8 8 0 0 1 8 8v14a8 8 0 0 1-8 8H86l-8 8v-8H64a8 8 0 0 1-8-8V20a8 8 0 0 1 8-8Z" />
            <path d="M70 27h.01M82 27h.01M94 27h.01" strokeWidth="5" />
        </>
    ),
    // Briefcase and gear: field competence of a formation.
    SKB: (
        <>
            <rect x="26" y="52" width="80" height="50" rx="6" />
            <path d="M52 52v-8a4 4 0 0 1 4-4h20a4 4 0 0 1 4 4v8M26 74h80M60 74v8h12v-8" />
            <circle cx="130" cy="38" r="9" />
            <path d="M130 20v6M130 50v6M112 38h6M142 38h6M117 25l4 4M139 47l4 4M117 51l4-4M139 29l4-4" />
        </>
    ),
};

const FORMATION: Record<string, ReactNode> = {
    // Policy analyst: a brief with a bar chart.
    AKP: (
        <>
            <path d="M34 14h60l18 18v72H34Z" />
            <path d="M94 14v18h18M46 34h30M46 46h40" />
            <path d="M50 96V78M66 96V66M82 96V72M98 96V58" strokeWidth="6" />
        </>
    ),
    // Teacher: a board on an easel.
    GURU: (
        <>
            <rect x="24" y="14" width="112" height="64" rx="4" />
            <path d="M38 34h40M38 48h60M38 62h28M110 60l12-30" />
            <path d="M80 78v12M52 112l18-34M108 112l-18-34" />
        </>
    ),
    // Nurse: a heart and a pulse line.
    PERAWAT: (
        <>
            <path d="M80 98C44 74 30 56 30 40a20 20 0 0 1 50-10 20 20 0 0 1 50 10c0 16-14 34-50 58Z" />
            <path d="M14 66h40l8-16 12 32 10-22 6 6h56" />
        </>
    ),
    // Auditor: a ledger under a magnifier.
    AUDITOR: (
        <>
            <rect x="20" y="16" width="76" height="88" rx="4" />
            <path d="M32 34h52M32 48h52M32 62h30M32 76h40M64 34v56" />
            <circle cx="108" cy="66" r="20" />
            <path d="M122 80l20 20" strokeWidth="6" />
        </>
    ),
    // Computer staff: a monitor showing code.
    PK: (
        <>
            <rect x="20" y="14" width="120" height="74" rx="6" />
            <path d="M80 88v14M56 104h48" />
            <path d="M62 38l-14 13 14 13M98 38l14 13-14 13M86 32l-12 38" />
        </>
    ),
};

export function SubtestArt({
    type,
    className,
}: {
    type: string;
    className?: string;
}) {
    const art = SUBTEST[type];

    return art ? (
        <Art className={className}>{art}</Art>
    ) : (
        <GovBuilding className={className} />
    );
}

export function FormationArt({
    code,
    className,
}: {
    code?: string | null;
    className?: string;
}) {
    return (
        <Art className={className}>
            {(code && FORMATION[code]) ?? SUBTEST.SKB}
        </Art>
    );
}

/** Try-out akbar: the pillared building with a red-and-white flag on its roof. The flag keeps full color; the building is faded like the other banners. */
export function AkbarArt({ className }: { className?: string }) {
    return (
        <svg
            aria-hidden
            viewBox="0 0 160 140"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinejoin="round"
            className={className}
        >
            <path d="M80 30V4" opacity="0.6" />
            <path d="M80 4h30v8H80Z" fill="var(--art-flag-red)" stroke="none" />
            <path d="M80 12h30v8H80Z" fill="var(--paper)" stroke="none" />
            <path d="M80 4h30v16H80" strokeWidth="1.5" />
            <g transform="translate(0 20)" opacity="0.35">
                <path d="M12 42 80 8l68 34Z" />
                <path d="M16 42h128v10H16zM6 112h148M12 104h136v8H12zM18 96h124v8H18z" />
                {[28, 54, 80, 106, 132].map((x) => (
                    <path
                        key={x}
                        d={`M${x - 6} 52h12M${x - 4} 52v44M${x + 4} 52v44M${x - 6} 96h12`}
                    />
                ))}
            </g>
        </svg>
    );
}

/**
 * Card header that carries the card's label and title over its line art, so the
 * art reads as a backdrop for content rather than an empty placeholder band.
 */
export type Vivid = 'deep' | 'base' | 'light';
export const VIVID: Vivid[] = ['deep', 'base', 'light'];
/** Each subtest keeps one depth of blue on every page, next to its own line art. */
export const SUBTEST_VIVID: Record<string, Vivid> = {
    TWK: 'deep',
    TIU: 'base',
    TKP: 'light',
    SKB: 'deep',
};

export function CardBanner({
    art,
    tone = 'primary',
    vivid,
    children,
}: {
    art: ReactNode;
    tone?: 'primary' | 'highlight';
    vivid?: Vivid;
    children: ReactNode;
}) {
    return (
        <div
            className={cn(
                'relative flex min-h-28 flex-col justify-end gap-1 overflow-hidden p-4',
                vivid
                    ? `vivid vivid-${vivid} text-primary`
                    : tone === 'primary'
                      ? 'bg-secondary text-primary'
                      : 'bg-highlight/15 text-highlight',
            )}
        >
            <div
                aria-hidden
                className="pointer-events-none absolute -right-2 -bottom-2 h-24 w-32 opacity-60 [&>svg]:size-full"
            >
                {art}
            </div>
            <div className="relative max-w-[calc(100%-6rem)] text-foreground">
                {children}
            </div>
        </div>
    );
}
