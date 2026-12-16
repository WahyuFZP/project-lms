import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

const SCREEN = '/images/cat-screen.webp';

/** The real exam screen on a 3D phone. The flat picture shows until WebGL is ready, and stays if it never is. */
export function HeroPhone() {
    const host = useRef<HTMLDivElement>(null);
    const [ready, setReady] = useState(false);

    useEffect(() => {
        const el = host.current;

        if (!el) {
            return;
        }

        let gone = false;
        let cleanup: (() => void) | undefined;

        // three.js is large: only this page loads it, and only after first paint.
        import('@/lib/phone-scene')
            .then(({ mountPhone }) =>
                mountPhone(
                    el,
                    SCREEN,
                    matchMedia('(prefers-reduced-motion: reduce)').matches,
                ),
            )
            .then((dispose) => {
                if (gone) {
                    dispose();
                } else {
                    cleanup = dispose;
                    setReady(true);
                }
            })
            // No WebGL or a failed download: the picture is already on screen.
            .catch(() => undefined);

        return () => {
            gone = true;
            cleanup?.();
        };
    }, []);

    return (
        <figure className="relative h-[30rem] w-full sm:h-[36rem] lg:h-[42rem]">
            <img
                src={SCREEN}
                width={975}
                height={2088}
                alt="Layar ujian CAT di ponsel: soal TWK nomor 2 dari 110, sisa waktu, dan jawaban A yang sudah tersimpan."
                className={cn(
                    'absolute inset-0 m-auto h-[84%] w-auto rounded-[2rem] border-4 border-navy transition-opacity duration-300',
                    ready && 'opacity-0',
                )}
            />
            <div
                ref={host}
                aria-hidden
                className={cn(
                    'absolute inset-0 cursor-grab touch-pan-y transition-opacity active:cursor-grabbing motion-reduce:cursor-auto duration-300',
                    !ready && 'opacity-0',
                )}
            />
        </figure>
    );
}
