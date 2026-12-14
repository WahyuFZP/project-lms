import inertia from '@inertiajs/vite';
import { wayfinder } from '@laravel/vite-plugin-wayfinder';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { defineConfig, lazyPlugins } from 'vite-plus';

export default defineConfig({
    plugins: lazyPlugins(() => [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx'],
            refresh: true,
        }),
        inertia(),
        react({ compiler: true }),
        tailwindcss(),
        wayfinder({
            formVariants: true,
            // No local PHP: generate inside the running `web` container. Override with WAYFINDER_COMMAND.
            command:
                process.env.WAYFINDER_COMMAND ??
                'docker compose -f ../docker-compose.yml exec -T web php artisan wayfinder:generate',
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
