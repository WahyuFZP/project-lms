import { useEffect, useRef } from 'react';
import * as THREE from 'three';

type Palette = { ink: string };

type Setup = (
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    palette: Palette,
) => {
    update: (t: number, pointer: THREE.Vector2, progress: number) => void;
};

export type Variant = 'wave';

type Props = {
    variant: Variant;
    className?: string;
};

const css = (name: string) =>
    getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/**
 * One WebGL canvas per landing section. It only renders while on screen, caps the pixel
 * ratio, draws a single still frame under reduced motion, and frees the GPU on unmount.
 */
export default function Scene3D({ variant, className }: Props) {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;

        if (!canvas) {
            return;
        }

        // The wave sits on the teal CTA panel, so it takes the panel's text color.
        const palette: Palette = { ink: css('--primary-foreground') };
        const still = window.matchMedia(
            '(prefers-reduced-motion: reduce)',
        ).matches;

        const renderer = new THREE.WebGLRenderer({
            canvas,
            alpha: true,
            antialias: true,
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
        scene.add(new THREE.AmbientLight(0xffffff, 1.6));
        const sun = new THREE.DirectionalLight(0xffffff, 2.2);
        sun.position.set(4, 6, 8);
        scene.add(sun);

        const setups: Record<Variant, Setup> = { wave };
        const { update } = setups[variant](scene, camera, palette);

        const resize = () => {
            const { clientWidth: w, clientHeight: h } = canvas;
            renderer.setSize(w, h, false);
            camera.aspect = w / Math.max(h, 1);
            camera.updateProjectionMatrix();
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(canvas);

        const pointer = new THREE.Vector2();
        const onPointer = (e: PointerEvent) => {
            pointer.set(
                (e.clientX / window.innerWidth) * 2 - 1,
                (e.clientY / window.innerHeight) * 2 - 1,
            );
        };
        window.addEventListener('pointermove', onPointer, { passive: true });

        let visible = false;
        let shownAt = 0;
        const io = new IntersectionObserver(([e]) => {
            visible = e.isIntersecting;

            if (visible && !shownAt) {
                shownAt = performance.now();
            }
        });
        io.observe(canvas);

        let raf = 0;
        const loop = (now: number) => {
            raf = requestAnimationFrame(loop);

            if (!visible) {
                return;
            }

            // 0 → 1 over the first 1.6 s on screen, for entrance animations.
            const progress = Math.min(1, (now - shownAt) / 1600);
            update(now / 1000, pointer, 1 - (1 - progress) ** 3);
            renderer.render(scene, camera);
        };

        if (still) {
            update(0, pointer, 1);
            renderer.render(scene, camera);
        } else {
            raf = requestAnimationFrame(loop);
        }

        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            io.disconnect();
            window.removeEventListener('pointermove', onPointer);
            scene.traverse((o) => {
                if (o instanceof THREE.Mesh || o instanceof THREE.Points) {
                    o.geometry.dispose();
                    (o.material as THREE.Material).dispose();
                }
            });
            renderer.dispose();
        };
    }, [variant]);

    return <canvas ref={ref} aria-hidden className={className} />;
}

/** Call to action: a calm field of points rolling like a wave. */
const wave: Setup = (scene, camera, p) => {
    camera.position.set(0, 4, 12);
    camera.lookAt(0, 0, 0);
    const cols = 70;
    const rows = 26;
    const pos = new Float32Array(cols * rows * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const points = new THREE.Points(
        geo,
        new THREE.PointsMaterial({
            color: p.ink,
            size: 0.09,
            transparent: true,
            opacity: 0.45,
        }),
    );
    scene.add(points);

    return {
        update(t) {
            let k = 0;

            for (let i = 0; i < cols; i++) {
                for (let j = 0; j < rows; j++) {
                    const x = (i - cols / 2) * 0.42;
                    const z = (j - rows / 2) * 0.42;
                    pos[k++] = x;
                    pos[k++] =
                        Math.sin(x * 0.45 + t * 0.9) * 0.45 +
                        Math.cos(z * 0.6 + t * 0.7) * 0.35;
                    pos[k++] = z;
                }
            }

            geo.attributes.position.needsUpdate = true;
        },
    };
};
