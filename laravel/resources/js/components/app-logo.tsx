import { usePage } from '@inertiajs/react';

// shortcut: the product has no logo yet, so this is a text wordmark from APP_NAME; swap in the real mark once it exists.
export default function AppLogo() {
    const { name } = usePage<{ name: string }>().props;
    const initial = name.replace(/[^\p{L}]/gu, '').charAt(0);

    return (
        <>
            <div
                aria-hidden
                className="flex aspect-square size-8 items-center justify-center rounded-md bg-sidebar-primary font-display text-lg text-sidebar-primary-foreground"
            >
                {initial}
            </div>
            <div className="ml-1 grid flex-1 text-left">
                <span className="truncate font-display text-base leading-tight font-semibold">
                    {name}
                </span>
            </div>
        </>
    );
}
