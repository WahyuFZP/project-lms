import { usePage } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';

export default function AppLogo() {
    const { name } = usePage<{ name: string }>().props;

    return (
        <>
            {/* Wrapped: the sidebar button shrinks any direct <svg> child to 16px. */}
            <span aria-hidden className="flex size-8 shrink-0">
                <AppLogoIcon className="size-full" />
            </span>
            <div className="ml-1 grid flex-1 text-left">
                <span className="truncate text-base leading-tight font-semibold">
                    {name}
                </span>
            </div>
        </>
    );
}
