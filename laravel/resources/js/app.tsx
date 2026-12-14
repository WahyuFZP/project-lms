import { createInertiaApp } from '@inertiajs/react';
import { lazy, Suspense } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';

// Lazy in the browser, so the landing page does not download the sidebar and its Radix parts.
// SSR's renderToString cannot wait for lazy(), so the server bundle loads them up front.
const AppLayout = import.meta.env.SSR
    ? (await import('@/layouts/app-layout')).default
    : lazy(() => import('@/layouts/app-layout'));
const AuthLayout = import.meta.env.SSR
    ? (await import('@/layouts/auth-layout')).default
    : lazy(() => import('@/layouts/auth-layout'));
const SettingsLayout = import.meta.env.SSR
    ? (await import('@/layouts/settings/layout')).default
    : lazy(() => import('@/layouts/settings/layout'));

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case name === 'welcome':
            case name === 'exam': // CAT screen: no app chrome during the exam
                return null;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                <Suspense>{app}</Suspense>
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: 'var(--primary)',
    },
});

// This will set light / dark mode on load...
initializeTheme();
