import {
    Color,
    DirectionalLight,
    ExtrudeGeometry,
    Group,
    Mesh,
    MeshBasicMaterial,
    MeshStandardMaterial,
    NeutralToneMapping,
    PerspectiveCamera,
    PMREMGenerator,
    Scene,
    Shape,
    ShapeGeometry,
    SRGBColorSpace,
    TextureLoader,
    WebGLRenderer,
} from 'three';
import type { BufferGeometry, Material } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// World units: the screen keeps the proportions of the screenshot (390 x 835).
const SCREEN = { w: 3.9, h: 8.35, r: 0.5 };
const BEZEL = 0.13;
const FRAME = 0.1;
const DEPTH = 0.4;

function rounded(w: number, h: number, r: number): Shape {
    const [x, y] = [w / 2, h / 2];

    return new Shape()
        .moveTo(-x + r, -y)
        .lineTo(x - r, -y)
        .absarc(x - r, -y + r, r, -Math.PI / 2, 0, false)
        .lineTo(x, y - r)
        .absarc(x - r, y - r, r, 0, Math.PI / 2, false)
        .lineTo(-x + r, y)
        .absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false)
        .lineTo(-x, -y + r)
        .absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false) as Shape;
}

/**
 * Draws the phone into `host` and returns a cleanup function. It renders only while something
 * moves, so an idle or off-screen phone costs no GPU time.
 */
export async function mountPhone(
    host: HTMLElement,
    src: string,
    still: boolean,
): Promise<() => void> {
    const texture = await new TextureLoader().loadAsync(src);
    const renderer = new WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.toneMapping = NeutralToneMapping;

    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    // ShapeGeometry uses raw x/y as UVs, centred on the origin.
    texture.repeat.set(1 / SCREEN.w, 1 / SCREEN.h);
    texture.offset.set(0.5, 0.5);

    const scene = new Scene();
    const pmrem = new PMREMGenerator(renderer);
    const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = environment;
    // Tips the room so its lamps are not mirrored straight back at the viewer when the phone faces front.
    scene.environmentRotation.x = -0.7;
    const key = new DirectionalLight(undefined, 2);
    key.position.set(-6, 6, 8);
    scene.add(key);

    const token = (name: string) =>
        new Color(getComputedStyle(host).getPropertyValue(name).trim());
    const metal = new MeshStandardMaterial({
        color: token('--primary'),
        metalness: 0.85,
        roughness: 0.32,
    });
    const glass = new MeshBasicMaterial({
        color: token('--navy'),
        toneMapped: false,
    });

    const phone = new Group();
    const add = (geometry: BufferGeometry, material: Material, z: number) => {
        const mesh = new Mesh(geometry, material);
        mesh.position.z = z;
        phone.add(mesh);

        return mesh;
    };
    const slab = (w: number, h: number, r: number, depth: number) =>
        new ExtrudeGeometry(rounded(w, h, r), {
            depth,
            bevelSize: 0.06,
            bevelThickness: 0.06,
            bevelSegments: 6,
            curveSegments: 24,
        });

    const edge = 2 * (BEZEL + FRAME);
    add(
        slab(SCREEN.w + edge, SCREEN.h + edge, SCREEN.r + edge / 2, DEPTH),
        metal,
        -DEPTH / 2,
    );
    const front = DEPTH / 2 + 0.065;
    const plate = 2 * BEZEL;
    add(
        new ShapeGeometry(
            rounded(SCREEN.w + plate, SCREEN.h + plate, SCREEN.r + BEZEL),
            24,
        ),
        glass,
        front,
    );
    add(
        new ShapeGeometry(rounded(SCREEN.w, SCREEN.h, SCREEN.r), 24),
        new MeshBasicMaterial({ map: texture, toneMapped: false }),
        front + 0.01,
    );
    add(
        new ShapeGeometry(rounded(0.24, 0.24, 0.12), 16),
        glass,
        front + 0.02,
    ).position.y = SCREEN.h / 2 - 0.24;

    // Volume and power keys.
    for (const [y, h] of [
        [2.1, 1.1],
        [0.7, 0.7],
    ]) {
        add(slab(0.08, h, 0.04, 0.1), metal, -0.05).position.set(
            SCREEN.w / 2 + edge / 2 + 0.06,
            y,
            -0.05,
        );
    }

    scene.add(phone);

    const camera = new PerspectiveCamera(28, 1, 1, 60);
    camera.position.z = 19.6;

    // Starts side-on and turns to face the viewer: the turn is what shows that it is a solid object.
    phone.rotation.y = still ? 0 : -1.35;
    let target = 0;
    let frame = 0;
    let last = 0;

    const tick = (now: number) => {
        const ease = 1 - Math.exp((last - now) / 220);
        last = now;
        const turn = target - phone.rotation.y;
        phone.rotation.y += turn * ease;
        renderer.render(scene, camera);
        frame = Math.abs(turn) > 0.001 ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
        if (!frame) {
            last = performance.now();
            frame = requestAnimationFrame(tick);
        }
    };

    const resize = new ResizeObserver(() => {
        const { clientWidth: w, clientHeight: h } = host;

        if (w && h) {
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.render(scene, camera);
        }
    });
    resize.observe(host);

    // Hold and drag sideways to turn it; letting go brings it back to the front. Vertical drags still scroll.
    let grabbed: number | null = null;
    const move = (e: PointerEvent) => {
        if (grabbed !== null) {
            target = Math.max(-1.2, Math.min(1.2, (e.clientX - grabbed) / 160));
            wake();
        }
    };
    const grab = (e: PointerEvent) => {
        grabbed = e.clientX;
    };
    const release = () => {
        if (grabbed !== null) {
            grabbed = null;
            target = 0;
            wake();
        }
    };

    if (!still) {
        host.addEventListener('pointerdown', grab);
        window.addEventListener('pointermove', move, { passive: true });
        window.addEventListener('pointerup', release);
        window.addEventListener('pointercancel', release);
    }

    renderer.domElement.className = 'block size-full';
    host.append(renderer.domElement);
    wake();

    return () => {
        cancelAnimationFrame(frame);
        resize.disconnect();
        host.removeEventListener('pointerdown', grab);
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', release);
        window.removeEventListener('pointercancel', release);
        phone.traverse((o) => {
            if (o instanceof Mesh) {
                o.geometry.dispose();
                o.material.dispose();
            }
        });
        texture.dispose();
        environment.dispose();
        pmrem.dispose();
        renderer.dispose();
        renderer.domElement.remove();
    };
}
