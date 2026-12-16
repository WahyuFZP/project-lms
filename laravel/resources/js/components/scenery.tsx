/**
 * Backdrops drawn for this app. They take the parent's text colour, so both themes and the
 * blue cards follow the tokens. No official emblems: the buildings are generic, and the
 * monument is Jakarta's public landmark, not an institution's logo.
 */

const windows = (x: number, y: number, cols: number, rows: number, gap = 16) =>
    Array.from(
        { length: cols * rows },
        (_, i) => `M${x + (i % cols) * gap} ${y + Math.floor(i / cols) * 20}v8`,
    ).join('');

const PALMS = [86, 474, 968, 1196, 1404];

/** A government district: where the participants hope to work. The main building stays centred on narrow screens. */
export function Skyline({ className }: { className?: string }) {
    return (
        <svg
            aria-hidden
            viewBox="0 0 1440 240"
            preserveAspectRatio="xMidYMax slice"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
        >
            {/* Far buildings, filled so the line work in front gets depth. */}
            <path
                d="M0 240V150h44v-46h62v58h46V84h58v92h70v-58h54v46h60V96h44v66h94v-40h56v46h282v-58h58v50h60V74h50v88h76v-44h62v58h52V92h60v62h50v-34h56v120Z"
                fill="currentColor"
                stroke="none"
                opacity="0.22"
            />
            {/* Office tower and its annex */}
            <path d="M126 238V70h84v168M144 70V54h48v16M168 54V32" />
            <path d={windows(146, 88, 4, 7, 15)} />
            <path d="M210 238V132h76v106" />
            <path d={windows(230, 150, 3, 4, 18)} />
            {/* Pendopo with a joglo roof */}
            <path d="M316 180h132l-34-30h-16l-12-30h-8l-12 30h-16ZM326 180v58M350 180v58M414 180v58M438 180v58M310 226h144" />
            {/* Main office: pediment, columns, flag */}
            <path d="M720 66V16" />
            <path
                d="M720 16h34v11h-34Z"
                fill="var(--art-flag-red)"
                stroke="none"
            />
            <path d="M720 27h34v11h-34Z" fill="var(--paper)" stroke="none" />
            <path d="M720 16h34v22h-34" strokeWidth="1.5" />
            <path d="M598 122 720 66l122 56ZM606 122h228v14H606zM590 222h260v16H590zM604 208h232v14H604z" />
            <circle cx="720" cy="100" r="8" />
            <path
                d={[626, 664, 702, 740, 778, 816]
                    .map(
                        (x) =>
                            `M${x - 10} 136h18M${x - 7} 136v72M${x + 5} 136v72`,
                    )
                    .join('')}
            />
            <path d="M590 238v-60h-76v60M850 238v-60h76v60" />
            <path
                d={windows(530, 194, 3, 2, 22) + windows(866, 194, 3, 2, 22)}
            />
            {/* National monument */}
            <path d="M1072 206h20l5-140h8l5 140h20M1096 66q-4-8 5-20 9 12 5 20ZM1052 190q10 16 20 16M1150 190q-10 16-20 16M1040 206h122v12h-122zM1028 218h146v20" />
            <path d="M1028 218v20" />
            {/* Stepped ministry block */}
            <path d="M1234 238V104h56V78h66v160M1290 104v134" />
            <path
                d={windows(1250, 124, 2, 5, 22) + windows(1306, 98, 3, 6, 17)}
            />
            {/* Palms */}
            {PALMS.map((x) => (
                <path
                    key={x}
                    d={`M${x} 238q4-34 0-62M${x} 176q-14-12-26 2M${x} 176q14-12 26 2M${x} 176q-18-2-22 18M${x} 176q18-2 22 18M${x} 176q-4-14-16-16M${x} 176q4-14 16-16`}
                />
            ))}
            {/* Cloud */}
            <path d="M946 70h58a11 11 0 0 0-3-21 16 16 0 0 0-30-4 12 12 0 0 0-18 8 9 9 0 0 0-7 17Z" />
            <path d="M0 238h1440" />
        </svg>
    );
}

// Which numbers look answered; fixed, so the server and the browser draw the same grid.
const ANSWERED = new Set([1, 2, 3, 5, 6, 8, 9, 10, 13, 14, 16, 19, 21, 24]);

/** The exam's question navigator, enlarged: every participant works through these boxes. */
export function QuestionGrid({ className }: { className?: string }) {
    return (
        <svg aria-hidden viewBox="0 0 440 232" className={className}>
            {Array.from({ length: 32 }, (_, i) => {
                const on = ANSWERED.has(i + 1);
                const x = 4 + (i % 8) * 55;
                const y = 4 + Math.floor(i / 8) * 57;

                return (
                    <g key={i}>
                        <rect
                            x={x}
                            y={y}
                            width="45"
                            height="45"
                            rx="8"
                            fill={on ? 'currentColor' : 'none'}
                            fillOpacity="0.35"
                            stroke="currentColor"
                            strokeWidth="2"
                        />
                        <text
                            x={x + 22.5}
                            y={y + 29}
                            textAnchor="middle"
                            fontSize="17"
                            fill="currentColor"
                            className="font-mono"
                        >
                            {i + 1}
                        </text>
                    </g>
                );
            })}
        </svg>
    );
}
