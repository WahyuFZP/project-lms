import { Link, usePage } from '@inertiajs/react';
import { Bell } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type Notification = { id: string; title: string; body: string; href: string };

// shortcut: read state lives in this browser; store it per user if people switch devices.
const KEY = 'notifications-seen';

export function NotificationBell() {
    const { notifications: items } = usePage<{
        notifications: Notification[];
    }>().props;
    // Null until the browser's read state is known, so SSR never shows a wrong count.
    const [seen, setSeen] = useState<string[] | null>(null);
    const isNew = (n: Notification) => seen !== null && !seen.includes(n.id);
    const unread = items.filter(isNew).length;

    useEffect(() => {
        try {
            setSeen(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
        } catch {
            setSeen([]);
        }
    }, []);

    const markSeen = () => {
        const ids = items.map((n) => n.id);
        setSeen(ids);

        try {
            localStorage.setItem(KEY, JSON.stringify(ids));
        } catch {
            // Storage can be blocked; the count then simply returns on the next visit.
        }
    };

    return (
        <DropdownMenu onOpenChange={(open) => !open && markSeen()}>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="outline"
                    size="icon"
                    className="relative shrink-0 bg-card"
                    aria-label={
                        unread
                            ? `Notifikasi, ${unread} belum dibaca`
                            : 'Notifikasi'
                    }
                >
                    <Bell aria-hidden />
                    {unread > 0 && (
                        <span
                            aria-hidden
                            className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 font-mono text-xs font-medium text-primary-foreground tabular-nums"
                        >
                            {unread}
                        </span>
                    )}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="end"
                className="w-80 max-w-[calc(100vw-2rem)]"
            >
                <DropdownMenuLabel>Notifikasi</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {items.length === 0 && (
                    <p className="px-2 py-4 text-sm text-muted-foreground">
                        Belum ada notifikasi. Pengumuman dan jadwal try-out
                        akbar muncul di sini.
                    </p>
                )}
                {items.map((n) => (
                    <DropdownMenuItem key={n.id} asChild>
                        <Link
                            href={n.href}
                            className="flex cursor-pointer flex-col items-start gap-0.5 py-2.5"
                        >
                            <span className="font-medium">
                                {n.title}
                                {isNew(n) && (
                                    <span className="ml-2 rounded bg-primary px-1.5 py-0.5 text-xs text-primary-foreground">
                                        Baru
                                    </span>
                                )}
                            </span>
                            <span className="line-clamp-2 text-sm text-muted-foreground">
                                {n.body}
                            </span>
                        </Link>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
