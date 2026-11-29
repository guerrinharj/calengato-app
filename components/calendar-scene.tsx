"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, useTexture, ContactShadows } from "@react-three/drei";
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
    z = 0.025,
}: {
    texture: THREE.Texture;
    back: THREE.Texture;
    y: number;
    z?: number;
}) {
    return (
        <group position={[0, y, z]}>
            <mesh>
                <planeGeometry args={[W, H]} />
                <meshBasicMaterial map={texture} toneMapped={false} />
            </mesh>
            <mesh rotation={[0, Math.PI, 0]} position={[0, 0, -0.006]}>
                <planeGeometry args={[W, H]} />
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
function Calendar({ page }: { page: number }) {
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
    return (
        <group scale={open ? 0.83 : 1}>
            <mesh position={[0, open ? H / 2 : 0, -0.045]}>
                <boxGeometry args={[W + 0.012, H + 0.012, 0.13]} />
                <meshStandardMaterial color="#dedcd3" roughness={0.95} />
            </mesh>
            <Sheet
                texture={textures[transition && reverse ? next[0] : top]}
                back={textures[shown === 13 ? 25 : 24]}
                y={open ? H / 2 : 0}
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
                        color="#24241f"
                        metalness={0.35}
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
}: {
    page: number;
    reset: number;
}) {
    return (
        <SceneBoundary fallback={<FlatFallback page={page} />}>
            <Canvas
                key={reset}
                camera={{ position: [-2.3, 1.5, 7.6], fov: 38 }}
                dpr={[1, 1.7]}
                gl={{ antialias: true }}
                fallback={<FlatFallback page={page} />}
            >
                <ambientLight intensity={1.5} />
                <directionalLight position={[4, 6, 5]} intensity={2} />
                <directionalLight position={[-5, 1, -2]} intensity={0.6} />
                <Suspense fallback={null}>
                    <Calendar page={page} />
                    <ContactShadows
                        position={[0, -2.2, 0]}
                        opacity={0.2}
                        scale={9}
                        blur={2.8}
                        far={4}
                    />
                </Suspense>
                <OrbitControls
                    enablePan={false}
                    enableZoom={false}
                    enableDamping
                    rotateSpeed={0.65}
                    minPolarAngle={0.06}
                    maxPolarAngle={Math.PI - 0.06}
                />
            </Canvas>
        </SceneBoundary>
    );
}
