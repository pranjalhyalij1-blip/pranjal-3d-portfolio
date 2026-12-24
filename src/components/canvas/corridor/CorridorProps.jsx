import { useMemo } from 'react';
import * as THREE from 'three';
import {
    getRunnerRugTexture,
    getWarmLightPoolTexture,
    getContactShadowTexture,
} from './corridorPBR';

/**
 * Classic Brass/Gold Wall Sconce with warm fabric shade + fake radial light pools on the bricks.
 * Zero real-time shadow maps for locked 60 FPS performance.
 */
export const BrassWallSconce = ({ position = [0, 0, 0], rotation = [0, 0, 0] }) => {
    const poolTex = useMemo(() => getWarmLightPoolTexture(), []);

    return (
        <group position={position} rotation={rotation}>
            {/* Soft warm UPWARD brick wash pool (turned ON brighter) */}
            <mesh position={[0, 0.56, 0.015]}>
                <planeGeometry args={[1.9, 1.65]} />
                <meshBasicMaterial
                    map={poolTex}
                    transparent
                    opacity={0.78}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                />
            </mesh>
            {/* Soft warm DOWNWARD brick wash pool (turned ON brighter) */}
            <mesh position={[0, -0.46, 0.015]}>
                <planeGeometry args={[1.65, 1.35]} />
                <meshBasicMaterial
                    map={poolTex}
                    transparent
                    opacity={0.62}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                />
            </mesh>

            {/* Circular brushed-brass wall backplate */}
            <mesh position={[0, -0.14, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.125, 0.125, 0.035, 18]} />
                <meshStandardMaterial color="#c99c52" metalness={0.82} roughness={0.28} />
            </mesh>
            {/* Brass mounting stem */}
            <mesh position={[0, -0.14, 0.11]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.02, 0.02, 0.16, 10]} />
                <meshStandardMaterial color="#c99c52" metalness={0.84} roughness={0.26} />
            </mesh>
            {/* Vertical brass riser */}
            <mesh position={[0, -0.02, 0.18]}>
                <cylinderGeometry args={[0.016, 0.018, 0.28, 10]} />
                <meshStandardMaterial color="#d4aa62" metalness={0.84} roughness={0.26} />
            </mesh>
            {/* Decorative bottom brass finial */}
            <mesh position={[0, -0.22, 0.18]}>
                <cylinderGeometry args={[0.014, 0.004, 0.11, 8]} />
                <meshStandardMaterial color="#b98a3f" metalness={0.84} roughness={0.28} />
            </mesh>

            {/* Tapered warm cream fabric shade (turned ON — bright warm emissive glow) */}
            <mesh position={[0, 0.15, 0.18]}>
                <cylinderGeometry args={[0.115, 0.175, 0.28, 18, 1, false]} />
                <meshStandardMaterial
                    color="#fff6de"
                    emissive="#ffc96e"
                    emissiveIntensity={1.65}
                    roughness={0.82}
                    metalness={0.0}
                />
            </mesh>
            {/* Warm glowing inner rim disk */}
            <mesh position={[0, 0.01, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.165, 16]} />
                <meshBasicMaterial color="#fff9e6" />
            </mesh>
            {/* Subtle glowing warm bulb halo */}
            <mesh position={[0, 0.15, 0.2]}>
                <sphereGeometry args={[0.24, 12, 10]} />
                <meshBasicMaterial
                    color="#ffdfa0"
                    transparent
                    opacity={0.14}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                />
            </mesh>
        </group>
    );
};

/**
 * Classic Brass Picture Light Bar (above poster, whiteboard, and sign).
 */
export const BrassPictureLight = ({ position = [0, 0, 0], width = 0.85, glowHeight = 0.95 }) => {
    const poolTex = useMemo(() => getWarmLightPoolTexture(), []);

    return (
        <group position={position}>
            {/* Warm downward wash over artwork (turned ON brighter) */}
            <mesh position={[0, -glowHeight * 0.48, 0.018]}>
                <planeGeometry args={[width * 1.55, glowHeight]} />
                <meshBasicMaterial
                    map={poolTex}
                    transparent
                    opacity={0.52}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                />
            </mesh>
            {/* Wall mounting plate */}
            <mesh position={[0, 0, 0.018]}>
                <boxGeometry args={[width * 0.3, 0.055, 0.03]} />
                <meshStandardMaterial color="#c4954b" metalness={0.82} roughness={0.28} />
            </mesh>
            {/* Horizontal brass arm */}
            <mesh position={[0, 0.03, 0.11]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.012, 0.012, 0.18, 8]} />
                <meshStandardMaterial color="#c99c52" metalness={0.82} roughness={0.28} />
            </mesh>
            {/* Brass light hood cylinder */}
            <mesh position={[0, 0.025, 0.2]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.024, 0.024, width, 12]} />
                <meshStandardMaterial color="#d4aa62" metalness={0.85} roughness={0.25} />
            </mesh>
            {/* Warm emissive underside strip */}
            <mesh position={[0, 0.002, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
                <planeGeometry args={[width * 0.9, 0.032]} />
                <meshBasicMaterial color="#fff3cf" />
            </mesh>
        </group>
    );
};

/**
 * Woven Runner Rug (cream/beige weave + navy & terracotta stripes + light fringe + contact shadow).
 */
export const RunnerRug = ({ position = [0, 0, 0], width = 1.95, length = 7.4 }) => {
    const { map, bumpMap } = useMemo(() => getRunnerRugTexture(), []);

    // Lightweight fringe tufts along front and back edges
    const fringePositions = useMemo(() => {
        const list = [];
        const count = 26;
        for (let i = 0; i < count; i++) {
            const x = ((i + 0.5) / count - 0.5) * (width - 0.08);
            list.push(x);
        }
        return list;
    }, [width]);

    return (
        <group position={position}>
            {/* Soft contact shadow beneath rug */}
            <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[width + 0.18, length + 0.16]} />
                <meshBasicMaterial color="#181008" transparent opacity={0.22} depthWrite={false} />
            </mesh>

            {/* Main woven runner rug */}
            <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[width, length]} />
                <meshStandardMaterial
                    map={map}
                    bumpMap={bumpMap}
                    bumpScale={0.012}
                    roughness={0.94}
                    metalness={0.0}
                />
            </mesh>

            {/* Subtle woven fringe tufts at both ends */}
            {fringePositions.map((fx, i) => (
                <group key={i}>
                    <mesh position={[fx, 0.007, length / 2 + 0.075]} rotation={[-Math.PI / 2, 0, (i % 3 - 1) * 0.08]}>
                        <planeGeometry args={[0.028, 0.14]} />
                        <meshStandardMaterial color={i % 2 === 0 ? '#ddd1bc' : '#c8bba4'} roughness={0.95} />
                    </mesh>
                    <mesh position={[fx, 0.007, -length / 2 - 0.075]} rotation={[-Math.PI / 2, 0, (i % 3 - 1) * 0.08]}>
                        <planeGeometry args={[0.028, 0.14]} />
                        <meshStandardMaterial color={i % 2 === 0 ? '#ddd1bc' : '#c8bba4'} roughness={0.95} />
                    </mesh>
                </group>
            ))}
        </group>
    );
};

/**
 * Taller Low-Poly Fiddle-Leaf Fig in a Matte Ceramic Pot (back-left corner).
 */
export const FiddleLeafPlant = ({ position = [0, 0, 0] }) => {
    const shadowTex = useMemo(() => getContactShadowTexture(), []);

    const leaves = useMemo(() => [
        // [x, y, z, rotX, rotY, rotZ, scale, color]
        [-0.22, 0.88, 0.08, 0.45, 0.5, 0.65, 0.24, '#36582a'],
        [0.18, 0.94, 0.12, 0.4, -0.6, -0.58, 0.26, '#3e6630'],
        [0.02, 1.02, -0.18, -0.45, 0.1, 0.12, 0.25, '#2e4c24'],
        [-0.28, 1.12, -0.06, 0.2, 1.1, 0.82, 0.27, '#416b32'],
        [0.26, 1.18, 0.04, 0.25, -1.2, -0.78, 0.28, '#385c2b'],
        [-0.1, 1.24, 0.2, 0.55, 0.25, 0.35, 0.26, '#487438'],
        [0.12, 1.32, -0.14, -0.35, -0.45, -0.38, 0.25, '#355729'],
        [-0.2, 1.38, 0.06, 0.32, 0.8, 0.52, 0.23, '#4e7a3c'],
        [0.2, 1.44, 0.1, 0.28, -0.9, -0.45, 0.24, '#3f6831'],
        [0.0, 1.54, 0.02, 0.12, 0.2, 0.08, 0.25, '#528040'],
        [-0.12, 1.50, -0.12, -0.25, 0.4, 0.3, 0.22, '#3a602d'],
        [0.08, 1.10, 0.22, 0.62, -0.2, -0.22, 0.24, '#446e34'],
    ], []);

    return (
        <group position={position}>
            {/* Soft floor contact shadow */}
            <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[1.05, 0.95]} />
                <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.85} />
            </mesh>
            {/* Matte off-white ceramic pot */}
            <mesh position={[0, 0.23, 0]}>
                <cylinderGeometry args={[0.24, 0.19, 0.46, 18]} />
                <meshStandardMaterial color="#e6dfd3" roughness={0.82} metalness={0.02} />
            </mesh>
            {/* Pot rim */}
            <mesh position={[0, 0.46, 0]}>
                <cylinderGeometry args={[0.255, 0.245, 0.04, 18]} />
                <meshStandardMaterial color="#ece6db" roughness={0.8} metalness={0.02} />
            </mesh>
            {/* Dark soil */}
            <mesh position={[0, 0.445, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.22, 16]} />
                <meshStandardMaterial color="#3c2f24" roughness={0.96} />
            </mesh>
            {/* Main slender wooden trunk */}
            <mesh position={[0, 0.88, 0]} rotation={[0, 0, 0.04]}>
                <cylinderGeometry args={[0.024, 0.036, 0.92, 8]} />
                <meshStandardMaterial color="#664b33" roughness={0.9} />
            </mesh>
            {/* Secondary twig */}
            <mesh position={[-0.08, 0.98, 0.02]} rotation={[0.1, 0, 0.42]}>
                <cylinderGeometry args={[0.014, 0.02, 0.42, 6]} />
                <meshStandardMaterial color="#664b33" roughness={0.9} />
            </mesh>
            {/* Sculpted low-poly fiddle-leaf fig leaves */}
            {leaves.map(([lx, ly, lz, rx, ry, rz, s, col], i) => (
                <mesh key={i} position={[lx, ly, lz]} rotation={[rx, ry, rz]} scale={[s * 0.78, s * 1.15, 0.12]}>
                    <sphereGeometry args={[1, 7, 6]} />
                    <meshStandardMaterial color={col} roughness={0.62} metalness={0.02} />
                </mesh>
            ))}
        </group>
    );
};

/**
 * Shorter Low-Poly Snake Plant in a Matte Ceramic Pot (back-right corner).
 */
export const SnakePlant = ({ position = [0, 0, 0] }) => {
    const shadowTex = useMemo(() => getContactShadowTexture(), []);

    const blades = useMemo(() => [
        // [x, z, height, width, rotX, rotZ, rotY, color]
        [0.0, 0.0, 0.72, 0.068, 0.04, 0.02, 0.1, '#3e6232'],
        [-0.08, 0.05, 0.62, 0.06, 0.12, 0.14, 0.6, '#4f763d'],
        [0.09, 0.04, 0.64, 0.06, 0.1, -0.15, -0.5, '#335228'],
        [-0.04, -0.08, 0.56, 0.058, -0.12, 0.09, 1.2, '#5c8444'],
        [0.06, -0.07, 0.58, 0.058, -0.11, -0.1, -1.0, '#3a5d2e'],
        [-0.12, -0.02, 0.48, 0.052, 0.04, 0.22, 0.3, '#4c723a'],
        [0.12, -0.01, 0.50, 0.052, 0.05, -0.22, -0.2, '#628a49'],
        [0.02, 0.1, 0.52, 0.054, 0.18, -0.04, 0.0, '#36582a'],
    ], []);

    return (
        <group position={position}>
            {/* Soft floor contact shadow */}
            <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.85, 0.78]} />
                <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.85} />
            </mesh>
            {/* Matte off-white ceramic pot */}
            <mesh position={[0, 0.19, 0]}>
                <cylinderGeometry args={[0.2, 0.16, 0.38, 18]} />
                <meshStandardMaterial color="#e5ded2" roughness={0.84} metalness={0.02} />
            </mesh>
            {/* Dark soil */}
            <mesh position={[0, 0.382, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.185, 16]} />
                <meshStandardMaterial color="#3c2f24" roughness={0.96} />
            </mesh>
            {/* Upright sword-shaped snake plant blades */}
            {blades.map(([bx, bz, h, bw, rx, rz, ry, col], i) => (
                <mesh
                    key={i}
                    position={[bx, 0.38 + h / 2, bz]}
                    rotation={[rx, ry, rz]}
                    scale={[1, 1, 0.22]}
                >
                    <coneGeometry args={[bw, h, 4]} />
                    <meshStandardMaterial color={col} roughness={0.58} metalness={0.02} />
                </mesh>
            ))}
        </group>
    );
};
