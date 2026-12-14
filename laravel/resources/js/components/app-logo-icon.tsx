import gsap from 'gsap';
import { useLayoutEffect, useRef } from 'react';
import type { SVGAttributes } from 'react';

/**
 * The Sinau CPNS mark: an "S" (sinau, Javanese for "to study") that climbs from the bottom left
 * and ends in a filled answer bubble, on a tile shaped like a CAT answer key.
 * Colours are fixed brand colours, so it reads the same on light and dark backgrounds.
 * Keep in sync with public/favicon.svg.
 *
 * `animate` plays the climb once on mount: the S is drawn upward, then the bubble is filled.
 */
export default function AppLogoIcon({
    animate = false,
    ...props
}: SVGAttributes<SVGElement> & { animate?: boolean }) {
    const ref = useRef<SVGSVGElement>(null);

    useLayoutEffect(() => {
        if (!animate || !ref.current) {
            return;
        }
        const mm = gsap.matchMedia();
        mm.add('(prefers-reduced-motion: no-preference)', () => {
            const q = gsap.utils.selector(ref);
            gsap.timeline({ delay: 0.15 })
                .from(q('[data-logo-stroke]'), {
                    strokeDashoffset: 1,
                    duration: 0.7,
                    ease: 'power2.inOut',
                })
                .from(
                    q('[data-logo-bubble]'),
                    {
                        scale: 0,
                        transformOrigin: '50% 50%',
                        duration: 0.45,
                        ease: 'back.out(2.5)',
                    },
                    '-=0.15',
                );
        });

        return () => mm.revert();
    }, [animate]);

    return (
        <svg
            ref={ref}
            {...props}
            viewBox="0 0 48 48"
            xmlns="http://www.w3.org/2000/svg"
        >
            <rect width="48" height="48" rx="12" fill="var(--logo)" />
            <g transform="translate(24 24) scale(1.12) translate(-24 -24)">
                {/* Drawn from the bottom end up, so the draw-in animation climbs toward the bubble. */}
                <path
                    data-logo-stroke
                    d="M17.94 34.5A7 7 0 1 0 24 24a7 7 0 1 1 6.06-10.5"
                    pathLength={1}
                    strokeDasharray={1}
                    fill="none"
                    stroke="var(--paper)"
                    strokeWidth="6"
                    strokeLinecap="round"
                />
                <g data-logo-bubble>
                    <circle cx="30.06" cy="13.5" r="6" fill="var(--paper)" />
                    <circle cx="30.06" cy="13.5" r="3.6" fill="var(--logo-dot)" />
                </g>
            </g>
        </svg>
    );
}
