import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import { Skyline } from '@/components/scenery';
import type { AppLayoutProps } from '@/types';

export default function AppSidebarLayout({
    children,
    breadcrumbs = [],
}: AppLayoutProps) {
    return (
        <AppShell variant="sidebar">
            <AppSidebar />
            <AppContent
                variant="sidebar"
                className="isolate min-w-0 overflow-x-clip"
            >
                <div
                    aria-hidden
                    className="absolute inset-x-0 top-0 -z-10 h-112 rounded-t-lg bg-linear-to-b from-secondary to-transparent"
                />
                <div
                    aria-hidden
                    className="batik bottom-auto h-112 text-primary opacity-15 [--batik-fade:to_bottom]"
                />
                <AppSidebarHeader breadcrumbs={breadcrumbs} />
                {children}
                {/* In the flow, so it closes the page without ever sitting behind content. */}
                <Skyline className="mt-auto aspect-[6/1] min-h-32 w-full shrink-0 text-primary opacity-30" />
            </AppContent>
        </AppShell>
    );
}
