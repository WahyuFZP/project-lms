import type { SVGAttributes } from 'react';

/**
 * The Sinau CPNS mark: an "S" (sinau, Javanese for "to study") that climbs from the bottom left
 * and ends in a filled answer bubble, on a tile shaped like a CAT answer key.
 * Colours are fixed brand colours, so it reads the same on light and dark backgrounds.
 * Keep in sync with public/favicon.svg.
 */
export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg {...props} viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
            <rect width="48" height="48" rx="12" fill="#0b7f6b" />
            <g transform="translate(24 24) scale(1.12) translate(-24 -24)">
                <path
                    d="M30.06 13.5A7 7 0 1 0 24 24a7 7 0 1 1-6.06 10.5"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="6"
                    strokeLinecap="round"
                />
                <circle cx="30.06" cy="13.5" r="6" fill="#fff" />
                <circle cx="30.06" cy="13.5" r="3.6" fill="#f26b3d" />
            </g>
        </svg>
    );
}
