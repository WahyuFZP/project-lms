import { useEffect, useState } from 'react';

/**
 * The current time, ticking every second. Null on the server and the first client render,
 * so SSR markup and hydration agree; render a placeholder until it is set.
 */
export function useNow(): number | null {
    const [now, setNow] = useState<number | null>(null);

    useEffect(() => {
        setNow(Date.now());
        const t = setInterval(() => setNow(Date.now()), 1000);

        return () => clearInterval(t);
    }, []);

    return now;
}
