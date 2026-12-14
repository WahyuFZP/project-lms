import { Clock } from 'lucide-react';
import { useNow } from '@/hooks/use-now';

// Try-out akbar schedules and daily streaks are set in WIB, so the clock shows WIB
// whatever the device's time zone is.
const day = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
});
const time = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
});

export function HeaderClock() {
    const now = useNow();

    return (
        <p className="ml-auto flex items-center gap-2 rounded-md border bg-card px-2.5 py-1 text-sm">
            <Clock aria-hidden className="size-4 text-primary" />
            {now === null ? (
                // Holds the time slot until the client clock is known (SSR has none).
                <span className="text-muted-foreground font-mono tabular-nums">
                    --.--.-- WIB
                </span>
            ) : (
                <time
                    dateTime={new Date(now).toISOString()}
                    className="flex gap-2"
                >
                    <span className="hidden text-muted-foreground sm:inline">
                        {day.format(now)}
                    </span>
                    <span className="font-medium font-mono tabular-nums">
                        {time.format(now)} WIB
                    </span>
                </time>
            )}
        </p>
    );
}
