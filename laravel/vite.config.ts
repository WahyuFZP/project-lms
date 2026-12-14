import inertia from '@inertiajs/vite';
import { wayfinder } from '@laravel/vite-plugin-wayfinder';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { bunny } from 'laravel-vite-plugin/fonts';
import { defineConfig, lazyPlugins } from 'vite-plus';

export default defineConfig({
    plugins: lazyPlugins(() => [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx'],
            refresh: true,
            // Preload only what the landing paints first; the app fonts load on demand.
            fonts: [
                bunny('Instrument Sans', {
                    weights: [400, 500, 600],
                    preload: false,
                }),
                bunny('Source Serif 4', {
                    weights: [600],
                    preload: false,
                }),
                bunny('Montserrat', {
                    weights: [700, 800],
                    preload: [{ weight: 800 }],
                }),
                bunny('Plus Jakarta Sans', {
                    weights: [400, 600, 700, 800],
                    preload: [{ weight: 400 }],
                }),
            ],
        }),
        inertia(),
        react({ compiler: true }),
        tailwindcss(),
        wayfinder({
            formVariants: true,
            // No local PHP: set WAYFINDER_COMMAND="docker compose run --rm -T --no-deps web php artisan wayfinder:generate".
            command: process.env.WAYFINDER_COMMAND,
        }),
    ]),
    // One self-contained SSR bundle: the server starts without reading node_modules (slow over the Windows bind mount).
    // Build only: Vite's dev SSR runner cannot inline CommonJS packages such as react.
    ssr: { noExternal: process.argv.includes('build') ? true : [] },
    server: {
        // Listen beyond localhost so Laravel in Docker can reach Vite's dev SSR (INERTIA_SSR_HOT_URL); the browser still uses localhost.
        host: true,
        hmr: { host: 'localhost' },
        allowedHosts: ['host.docker.internal'],
        watch: {
            ignored: [
                '**/.agents/**',
                '**/.claude/**',
                '**/.cursor/**',
                '**/.junie/**',
                '**/vendor/**',
            ],
        },
    },
    lint: {
        ignorePatterns: [
            'vendor/**',
            'node_modules/**',
            'public/**',
            'bootstrap/ssr/**',
            'tailwind.config.js',
            'resources/js/actions/**',
            'resources/js/components/ui/*',
            'resources/js/routes/**',
            'resources/js/wayfinder/**',
        ],
        options: {
            denyWarnings: true,
            typeAware: true,
        },
    },
    fmt: {
        printWidth: 80,
        tabWidth: 4,
        singleQuote: true,
        semi: true,
        singleAttributePerLine: false,
        htmlWhitespaceSensitivity: 'css',
        ignorePatterns: [
            '.github/**',
            'composer.json',
            'resources/js/components/ui/*',
            'resources/views/mail/*',
        ],
        sortTailwindcss: {
            functions: ['clsx', 'cn', 'cva'],
            stylesheet: 'resources/css/app.css',
        },
    },
});
