import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Pages to show: first, last, and the current one with its neighbours; null marks a gap. */
export function pageWindow(page: number, last: number): (number | null)[] {
    const keep = new Set([1, last, page - 1, page, page + 1]);
    const out: (number | null)[] = [];
    for (let n = 1; n <= last; n++) {
        if (keep.has(n)) {
            out.push(n);
        } else if (out.at(-1) !== null) {
            out.push(null);
        }
    }

    return out;
}

/** Turns a paginator's first_page_url into the URL of page n, keeping the other query params. */
export const pageUrl = (firstPageUrl: string, n: number, name = 'page') =>
    firstPageUrl.replace(new RegExp(`([?&]${name}=)1(?!\\d)`), `$1${n}`);

const cell =
    'inline-flex h-10 min-w-10 items-center justify-center gap-1 rounded-md px-2 text-sm font-mono tabular-nums outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:h-8 sm:min-w-8';

/**
 * Numbered pagination. Server pages pass `href` (Inertia links, scroll kept);
 * client-side lists pass `onPage`.
 */
export function Pager({
    page,
    last,
    label,
    summary,
    href,
    onPage,
    only,
}: {
    page: number;
    last: number;
    label: string;
    summary?: ReactNode;
    href?: (n: number) => string;
    onPage?: (n: number) => void;
    only?: string[];
}) {
    if (last <= 1) {
        return summary ? (
            <p className="text-sm text-muted-foreground">{summary}</p>
        ) : null;
    }

    const go = (n: number, children: ReactNode, aria: string, extra = '') => {
        const off = n < 1 || n > last;
        const className = cn(
            cell,
            'hover:bg-muted',
            off && 'pointer-events-none opacity-40',
            extra,
        );
        if (off) {
            return (
                <span aria-hidden className={className}>
                    {children}
                </span>
            );
        }

        return href ? (
            <Link
                href={href(n)}
                preserveScroll
                preserveState
                only={only}
                aria-label={aria}
                className={className}
            >
                {children}
            </Link>
        ) : (
            <button
                type="button"
                onClick={() => onPage?.(n)}
                aria-label={aria}
                className={className}
            >
                {children}
            </button>
        );
    };

    return (
        <nav
            aria-label={label}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"
        >
            {summary && (
                <p className="text-sm text-muted-foreground">{summary}</p>
            )}
            <div className="flex items-center gap-1">
                {go(
                    page - 1,
                    <>
                        <ChevronLeft aria-hidden className="size-4" />
                        <span className="sr-only sm:not-sr-only">
                            Sebelumnya
                        </span>
                    </>,
                    'Halaman sebelumnya',
                    'sm:pr-3',
                )}
                {pageWindow(page, last).map((n, i) =>
                    n === null ? (
                        <span
                            key={`gap-${i}`}
                            aria-hidden
                            className="px-1 text-muted-foreground"
                        >
                            …
                        </span>
                    ) : n === page ? (
                        <span
                            key={n}
                            aria-current="page"
                            className={cn(
                                cell,
                                'bg-primary font-semibold text-primary-foreground',
                            )}
                        >
                            {n}
                        </span>
                    ) : (
                        <span key={n}>{go(n, n, `Halaman ${n}`)}</span>
                    ),
                )}
                {go(
                    page + 1,
                    <>
                        <span className="sr-only sm:not-sr-only">
                            Berikutnya
                        </span>
                        <ChevronRight aria-hidden className="size-4" />
                    </>,
                    'Halaman berikutnya',
                    'sm:pl-3',
                )}
            </div>
        </nav>
    );
}
