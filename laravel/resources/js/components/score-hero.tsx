import type { ReactNode } from 'react';

/** The one focal panel on a result page: what was done, the verdict and the score. */
export function ScoreHero({
    label,
    title,
    score,
    max,
    children,
}: {
    label: string;
    title: ReactNode;
    score: number;
    max?: number;
    children?: ReactNode;
}) {
    return (
        <section className="vivid vivid-deep flex flex-wrap items-end justify-between gap-x-8 gap-y-5 rounded-lg card-line p-5 sm:p-8">
            <div className="max-w-md">
                <p className="text-sm">{label}</p>
                <h1 className="mt-1 text-3xl leading-tight font-bold tracking-tight">
                    {title}
                </h1>
                {children && <p className="mt-2 text-sm">{children}</p>}
            </div>
            <p className="font-mono tabular-nums">
                <span className="text-5xl font-medium">{score}</span>{' '}
                <span className="text-sm">
                    {max === undefined ? 'poin' : `/ ${max} poin`}
                </span>
            </p>
        </section>
    );
}
