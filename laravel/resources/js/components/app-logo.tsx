import { usePage } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';

export default function AppLogo() {
    const { name } = usePage<{ name: string }>().props;

    return (
        <>
            <AppLogoIcon aria-hidden className="size-8 shrink-0" />
            <div className="ml-1 grid flex-1 text-left">
                <span className="truncate text-base leading-tight font-semibold">
                    {name}
                </span>
            </div>
        </>
    );
}
