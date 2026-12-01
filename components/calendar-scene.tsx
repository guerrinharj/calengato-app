"use client";
import {
    Canvas,
    useFrame,
    useThree,
    type ThreeEvent,
} from "@react-three/fiber";
import { OrbitControls, useTexture } from "@react-three/drei";
import {
    Component,
    Suspense,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";
import * as THREE from "three";
import { art } from "@/lib/campaign";
const W = 3.3,
    H = (W * 685) / 969;
const CAMERA_DISTANCE = 8;
const CAMERA_FOV = 34;
const sources = Array.from({ length: 26 }, (_, i) => art(i + 1));
function faces(p: number): [number, number] {
    return p === 0
        ? [25, 24]
        : p === 13
          ? [24, 25]
          : [(p - 1) * 2, (p - 1) * 2 + 1];
}
function Sheet({
    texture,
    back,
    y,
    onTurn,
    upperCorner = false,
}: {
    texture: THREE.Texture;
    back: THREE.Texture;
    y: number;
    onTurn?: () => void;
    upperCorner?: boolean;
}) {
    const frontGeometry = useRef<THREE.PlaneGeometry>(null);
    const backGeometry = useRef<THREE.PlaneGeometry>(null);
    const hovered = useRef(false);
    const lift = useRef(0);
    const reducedMotion = useRef(false);
    const canvas = useThree((state) => state.gl.domElement);

    useEffect(() => {
        const preference = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
        );
        const syncPreference = () => {
            reducedMotion.current = preference.matches;
        };
        syncPreference();
        preference.addEventListener("change", syncPreference);
        return () => {
            preference.removeEventListener("change", syncPreference);
            hovered.current = false;
            canvas.style.cursor = "";
        };
    }, [canvas, onTurn]);

    function isCorner(event: ThreeEvent<PointerEvent | MouseEvent>) {
        return (
            event.uv &&
            event.uv.x > 0.72 &&
            (upperCorner ? event.uv.y > 0.72 : event.uv.y < 0.28)
        );
    }

    useFrame((_, delta) => {
        const animate = !reducedMotion.current && lift.current > 0;
        const target = onTurn ? (animate && hovered.current ? 1 : 0.4) : 0;
        const next = animate && onTurn
            ? THREE.MathUtils.damp(lift.current, target, 12, delta)
            : target;
        const amount = Math.abs(next - target) < 0.001 ? target : next;
        if (amount === lift.current) return;
        lift.current = amount;

        for (const [geometry, side] of [
            [frontGeometry.current, 1],
            [backGeometry.current, -1],
        ] as const) {
            if (!geometry) continue;
            const positions = geometry.attributes.position;
            for (let i = 0; i < positions.count; i++) {
                const x = (side * positions.getX(i)) / W + 0.5;
                const y = positions.getY(i) / H + 0.5;
                const distance = upperCorner ? 1 - y : y;
                const corner = THREE.MathUtils.smoothstep(x - distance, 0.55, 1);
                positions.setZ(i, side * amount * corner * 0.55);
            }
            positions.needsUpdate = true;
        }
    });

    return (
        <group position={[0, y, 0.025]}>
            <mesh
                onPointerMove={(event) => {
                    if (!onTurn) return;
                    event.stopPropagation();
                    const canTurn = event.buttons === 0 && isCorner(event);
                    canvas.style.cursor = canTurn ? "pointer" : "";
                    hovered.current =
                        !!canTurn &&
                        event.pointerType !== "touch";
                }}
                onPointerOut={() => {
                    if (!onTurn) return;
                    hovered.current = false;
                    canvas.style.cursor = "";
                }}
                onClick={(event) => {
                    if (onTurn && isCorner(event) && event.delta <= 4) {
                        event.stopPropagation();
                        onTurn();
                    }
                }}
            >
                <planeGeometry ref={frontGeometry} args={[W, H, 20, 20]} />
                <meshBasicMaterial map={texture} toneMapped={false} />
            </mesh>
            <mesh rotation={[0, Math.PI, 0]} position={[0, 0, -0.006]}>
                <planeGeometry ref={backGeometry} args={[W, H, 20, 20]} />
                <meshBasicMaterial map={back} toneMapped={false} />
            </mesh>
        </group>
    );
}
function Flip({
    front,
    back,
    done,
    reverse,
}: {
    front: THREE.Texture;
    back: THREE.Texture;
    done: () => void;
    reverse: boolean;
}) {
    const group = useRef<THREE.Group>(null);
    const elapsed = useRef(0);
    const geom = useMemo(
        () => new THREE.PlaneGeometry(W, H, 24, 24).translate(0, -H / 2, 0),
        [],
    );
    const backGeom = useMemo(() => {
        const g = geom.clone();
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
        return g;
    }, [geom]);
    useEffect(
        () => () => {
            geom.dispose();
            backGeom.dispose();
        },
        [geom, backGeom],
    );
    useFrame((_, dt) => {
        if (!group.current) return;
        elapsed.current += dt;
        const t = Math.min(1, elapsed.current / 0.65);
        const eased = t * t * (3 - 2 * t);
        const progress = reverse ? 1 - eased : eased;
        group.current.rotation.x = -Math.PI * progress;
        for (const g of [geom, backGeom]) {
            const p = g.attributes.position;
            for (let i = 0; i < p.count; i++) {
                const y = p.getY(i);
                p.setZ(
                    i,
                    Math.sin((-y / H) * Math.PI) *
                        Math.sin(Math.PI * progress) *
                        0.28,
                );
            }
            p.needsUpdate = true;
            g.computeVertexNormals();
        }
        if (t >= 1) done();
    });
    return (
        <group ref={group} position={[0, 0, 0.07]}>
            <mesh geometry={geom}>
                <meshBasicMaterial
                    map={front}
                    side={THREE.FrontSide}
                    toneMapped={false}
                />
            </mesh>
            <mesh geometry={backGeom} position={[0, 0, -0.003]}>
                <meshBasicMaterial
                    map={back}
                    side={THREE.BackSide}
                    toneMapped={false}
                />
            </mesh>
        </group>
    );
}
function Calendar({
    page,
    onNext,
    onPrevious,
}: {
    page: number;
    onNext: () => void;
    onPrevious: () => void;
}) {
    const { width, height } = useThree((state) => state.size);
    const textures = useTexture(sources);
    useEffect(() => {
        textures.forEach((t) => {
            t.colorSpace = THREE.SRGBColorSpace;
            t.anisotropy = 4;
            t.needsUpdate = true;
        });
    }, [textures]);
    const [shown, setShown] = useState(page);
    const [transition, setTransition] = useState<{
        from: number;
        to: number;
    } | null>(null);
    useEffect(() => {
        if (page === shown) {
            setTransition(null);
            return;
        }
        const reduced = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
        ).matches;
        if (
            !reduced &&
            page > 0 &&
            page < 13 &&
            shown > 0 &&
            shown < 13 &&
            Math.abs(page - shown) === 1
        ) {
            setTransition({ from: shown, to: page });
        } else {
            setShown(page);
            setTransition(null);
        }
    }, [page, shown]);
    const open = shown > 0 && shown < 13;
    const [top, bottom] = faces(shown);
    const next = transition ? faces(transition.to) : [top, bottom];
    const reverse = !!transition && transition.to < transition.from;
    const nextPage =
        !transition && shown === page && shown < 13 ? onNext : undefined;
    const previousPage =
        !transition && shown === page && shown > 0 ? onPrevious : undefined;
    const visibleHeight = 2 * CAMERA_DISTANCE * Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));
    const fit = Math.min(
        (visibleHeight * width * 0.885) / (Math.max(1, height) * W),
        (visibleHeight * 0.94) / (open ? 2 * H : H + 0.2),
    );
    return (
        <group scale={fit}>
            <mesh position={[0, open ? H / 2 : 0, -0.045]}>
                <boxGeometry args={[W + 0.012, H + 0.012, 0.13]} />
                <meshStandardMaterial color="#dedcd3" roughness={0.95} />
            </mesh>
            <Sheet
                texture={textures[transition && reverse ? next[0] : top]}
                back={textures[shown === 13 ? 25 : 24]}
                y={open ? H / 2 : 0}
                onTurn={shown === 0 ? nextPage : previousPage}
                upperCorner={shown !== 0}
            />
            {open && (
                <>
                    <mesh position={[0, -H / 2, -0.045]}>
                        <boxGeometry args={[W + 0.012, H + 0.012, 0.13]} />
                        <meshStandardMaterial color="#e8e5da" />
                    </mesh>
                    <Sheet
                        texture={
                            textures[transition && !reverse ? next[1] : bottom]
                        }
                        back={textures[25]}
                        y={-H / 2}
                        onTurn={nextPage}
                    />
                </>
            )}
            {Array.from({ length: 25 }, (_, i) => (
                <mesh
                    key={i}
                    position={[
                        -W / 2 + 0.1 + (i * (W - 0.2)) / 24,
                        open ? 0 : H / 2,
                        0.025,
                    ]}
                    rotation={[0, Math.PI / 2, 0]}
                >
                    <torusGeometry args={[0.075, 0.012, 8, 20]} />
                    <meshStandardMaterial
                        color="#b9b9b9"
                        metalness={0.15}
                        roughness={0.45}
                    />
                </mesh>
            ))}
            {transition && (
                <Flip
                    key={`${transition.from}-${transition.to}`}
                    reverse={reverse}
                    front={textures[reverse ? next[1] : bottom]}
                    back={textures[reverse ? top : next[0]]}
                    done={() => {
                        setShown(transition.to);
                        setTransition(null);
                    }}
                />
            )}
        </group>
    );
}
class SceneBoundary extends Component<
    { children: ReactNode; fallback: ReactNode },
    { failed: boolean }
> {
    state = { failed: false };
    static getDerivedStateFromError() {
        return { failed: true };
    }
    render() {
        return this.state.failed ? this.props.fallback : this.props.children;
    }
}
function FlatFallback({ page }: { page: number }) {
    const [a, b] = faces(page);
    return (
        <div className="flat-fallback">
            <img src={sources[a]} alt="Arte do calendário" />
            {page > 0 && page < 13 && (
                <img src={sources[b]} alt="Página de datas" />
            )}
            <span>Visualização 2D — WebGL indisponível.</span>
        </div>
    );
}
export default function CalendarScene({
    page,
    reset,
    onNext,
    onPrevious,
}: {
    page: number;
    reset: number;
    onNext: () => void;
    onPrevious: () => void;
}) {
    return (
        <SceneBoundary fallback={<FlatFallback page={page} />}>
            <Canvas
                key={reset}
                className="calendar-canvas"
                camera={{ position: [0, 0, CAMERA_DISTANCE], fov: CAMERA_FOV }}
                dpr={[1, 1.7]}
                gl={{ alpha: true, antialias: true }}
                fallback={<FlatFallback page={page} />}
            >
                <ambientLight intensity={1.5} />
                <directionalLight position={[4, 6, 5]} intensity={2} />
                <directionalLight position={[-5, 1, -2]} intensity={0.6} />
                <Suspense fallback={null}>
                    <Calendar
                        page={page}
                        onNext={onNext}
                        onPrevious={onPrevious}
                    />
                </Suspense>
                <OrbitControls
                    enablePan={false}
                    enableZoom={false}
                    enableDamping={false}
                    rotateSpeed={0.65}
                    minPolarAngle={0.06}
                    maxPolarAngle={Math.PI - 0.06}
                />
            </Canvas>
        </SceneBoundary>
    );
}
