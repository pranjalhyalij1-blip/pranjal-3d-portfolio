import { useMemo } from 'react';
import * as THREE from 'three';
import {
    CORRIDOR_PALETTE,
    WAINSCOT_HEIGHT,
    WAINSCOT_TRIM_HEIGHT,
    BASEBOARD_HEIGHT,
} from './corridorPalette';
import { getWatercolorTrimTexture, getArchitecturalWoodTexture } from './corridorWatercolor';
import {
    getTerracottaBrickPBR,
    getNavyWainscotPBR,
    getLightOakFloorPBR,
    getPanelledCeilingTexture,
    getAOGradientTexture,
    getWarmLightPoolTexture,
} from './corridorPBR';
import { BrassWallSconce } from './CorridorProps';

const WALL_X_OUTER = 3.5;
const WALL_X_INNER = 1.7;

/**
 * Recessed Circular Ceiling Light (emissive warm bulb + trim ring + buttery soft radial glow).
 */
const RecessedCeilingLight = ({ position, glowTex }) => (
    <group position={position}>
        {/* Outer subtle trim bezel */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.105, 0.145, 22]} />
            <meshStandardMaterial color="#e8dfd1" roughness={0.55} metalness={0.12} />
        </mesh>
        {/* Warm emissive bulb core */}
        <mesh position={[0, -0.004, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.112, 22]} />
            <meshBasicMaterial color="#fffcf2" />
        </mesh>
        {/* Soft feathered radial glow on ceiling (no hard circular edge!) */}
        <mesh position={[0, -0.008, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.55, 1.55]} />
            <meshBasicMaterial
                map={glowTex}
                transparent
                opacity={0.42}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
            />
        </mesh>
    </group>
);

/**
 * CorridorWalls Component
 * Upgraded atmospheric PBR corridor matching the reference mockup:
 * - Warm terracotta brick walls (albedo + bump + roughness)
 * - Satin deep-navy molded wainscoting panels, chair-rail & baseboard
 * - Light-oak lengthwise plank floor with roughness variation & AO seams
 * - Panelled off-white ceiling, warm wood crossbeams with soft contact shadows
 * - 3x3 recessed circular ceiling lights & brass wall sconces in the back bay
 */
const CorridorWalls = ({ zStart = 10, length = 80, doorPositions = [], zClip = 100000 }) => {
    const corridorHeight = 3.5;
    const corridorWidth = WALL_X_OUTER * 2; // 7.0
    const floorY = -corridorHeight / 2;
    const ceilingY = corridorHeight / 2;

    // Cached procedural PBR map sets
    const brickPBR = useMemo(() => getTerracottaBrickPBR(), []);
    const navyPBR = useMemo(() => getNavyWainscotPBR(), []);
    const floorPBR = useMemo(() => getLightOakFloorPBR(), []);
    const chairTrimTexture = useMemo(() => getWatercolorTrimTexture('chair'), []);
    const woodBeamTexture = useMemo(() => getArchitecturalWoodTexture(), []);
    const ceilingBaseTex = useMemo(() => getPanelledCeilingTexture(), []);
    const aoDownTex = useMemo(() => getAOGradientTexture('down'), []);
    const aoUpTex = useMemo(() => getAOGradientTexture('up'), []);
    const lightGlowTex = useMemo(() => getWarmLightPoolTexture(), []);

    const effectiveStart = Math.min(zStart, zClip);
    const effectiveLength = effectiveStart - (zStart - length);
    const zCenter = effectiveStart - effectiveLength / 2;
    const segmentEndZ = effectiveStart - effectiveLength;

    // Clone floor PBR maps for clean lengthwise repeat matching corridor length
    const floorMaps = useMemo(() => {
        const repY = Math.max(1, effectiveLength / 7.5);
        const cloneRepeat = (t) => {
            const c = t.clone();
            c.needsUpdate = true;
            c.wrapS = THREE.ClampToEdgeWrapping;
            c.wrapT = THREE.RepeatWrapping;
            c.repeat.set(1, repY);
            return c;
        };
        return {
            map: cloneRepeat(floorPBR.map),
            bumpMap: cloneRepeat(floorPBR.bumpMap),
            roughnessMap: cloneRepeat(floorPBR.roughnessMap),
        };
    }, [floorPBR, effectiveLength]);

    const ceilingTex = useMemo(() => {
        const c = ceilingBaseTex.clone();
        c.needsUpdate = true;
        c.wrapS = c.wrapT = THREE.RepeatWrapping;
        c.repeat.set(1, Math.max(1, effectiveLength / 8));
        return c;
    }, [ceilingBaseTex, effectiveLength]);

    const beamTex = useMemo(() => {
        const c = woodBeamTexture.clone();
        c.needsUpdate = true;
        c.wrapS = c.wrapT = THREE.RepeatWrapping;
        c.repeat.set(2.5, 1);
        return c;
    }, [woodBeamTexture]);

    // Back wall sits at zStart - length + 5 (for Segment 0: z = -65)
    const backWallZ = zStart - length + 5;
    const isMainSegment = zStart === 10 && length === 80;

    // Consistent ceiling lighting & warm wood crossbeams across ALL corridor sections
    // (matches the exact rhythm of the "Let's Connect!" end bay)
    const BAY_SPACING = 4.6;

    const beamZs = useMemo(() => {
        const list = [];
        if (isMainSegment) {
            for (let z = backWallZ + 3.6; z < effectiveStart - 1.5; z += BAY_SPACING) {
                list.push(z);
            }
        }
        return list;
    }, [isMainSegment, backWallZ, effectiveStart]);

    // 3 columns of recessed circular ceiling lights centered inside EVERY bay along the whole corridor
    const allCeilingLightPositions = useMemo(() => {
        const cols = [-2.15, 0, 2.15];
        const list = [];
        if (isMainSegment) {
            for (let z = backWallZ + 1.9; z < effectiveStart - 0.8; z += BAY_SPACING) {
                cols.forEach((cx) => list.push([cx, ceilingY - 0.012, z]));
            }
        }
        return list;
    }, [isMainSegment, backWallZ, effectiveStart, ceilingY]);

    const BASEBOARD_DOOR_MARGIN = 0.05;

    const generateWallSegments = (side) => {
        const segments = [];
        const isLeft = side === 'left';
        const baseX = isLeft ? -WALL_X_OUTER : WALL_X_OUTER;
        const innerX = isLeft ? -WALL_X_INNER : WALL_X_INNER;

        let currentZ = effectiveStart;
        const endZ = effectiveStart - effectiveLength;

        const sideDoors = doorPositions
            .filter((d) => d.side === side)
            .sort((a, b) => b.relativeZ - a.relativeZ);

        sideDoors.forEach((door) => {
            const doorZ = zStart + door.relativeZ;
            const doorStartZ = doorZ + 2.0;
            const doorEndZ = doorZ - 2.0;

            if (doorStartZ > currentZ || doorEndZ < endZ) return;

            if (currentZ > doorStartZ) {
                const segLength = currentZ - doorStartZ;
                const segCenterZ = currentZ - segLength / 2;
                segments.push({
                    type: 'filler',
                    position: [baseX, 0, segCenterZ],
                    rotation: [0, isLeft ? Math.PI / 2 : -Math.PI / 2, 0],
                    width: segLength,
                    isLeft,
                    trimLowZ: true,
                });
            }

            const connWidth = Math.abs(baseX - innerX);
            const connX = (innerX + baseX) / 2;
            segments.push({
                type: 'connector',
                position: [connX, 0, doorEndZ],
                rotation: [0, Math.PI, 0],
                width: connWidth,
                isLeft,
            });

            currentZ = doorEndZ;
        });

        if (currentZ > endZ) {
            const segLength = currentZ - endZ;
            const segCenterZ = currentZ - segLength / 2;
            segments.push({
                type: 'filler',
                position: [baseX, 0, segCenterZ],
                rotation: [0, isLeft ? Math.PI / 2 : -Math.PI / 2, 0],
                width: segLength,
                isLeft,
                trimHighZ: currentZ !== effectiveStart,
            });
        }

        return segments;
    };

    const leftSegments = useMemo(
        () => generateWallSegments('left'),
        [effectiveStart, effectiveLength, doorPositions]
    );
    const rightSegments = useMemo(
        () => generateWallSegments('right'),
        [effectiveStart, effectiveLength, doorPositions]
    );

    if (effectiveLength <= 0) return null;

    return (
        <group>
            {/* === WARM ATMOSPHERIC LIGHTING RIG — EVEN BRIGHTNESS WHOLE CORRIDOR === */}
            {isMainSegment && (
                <>
                    <hemisphereLight args={['#fff8ea', '#8a6f56', 1.55]} />
                    <directionalLight position={[2, 6, 12]} intensity={0.72} color="#fff4df" />
                    <directionalLight position={[-2, 5, -18]} intensity={0.42} color="#ffefd4" />
                    {/* Evenly spaced warm ceiling & wall-bay lights matching the bright "Let's Connect!" bay */}
                    {[6, 0, -6, -12, -18, -24, -30, -36, -42, -48, -54, backWallZ + 6.5].map((lz, idx) => (
                        <pointLight
                            key={`cl-pt-${idx}`}
                            position={[0, 1.32, lz]}
                            intensity={20}
                            distance={18}
                            decay={2}
                            color="#ffecd0"
                        />
                    ))}
                    <pointLight position={[-2.6, 0.72, backWallZ + 5.6]} intensity={10} distance={12} decay={2} color="#ffd699" />
                    <pointLight position={[2.6, 0.72, backWallZ + 5.6]} intensity={10} distance={12} decay={2} color="#ffd699" />
                    <pointLight position={[0, 0.85, backWallZ + 2.2]} intensity={16} distance={14} decay={2} color="#ffedd0" />
                </>
            )}

            {/* === LIGHT-OAK PLANK FLOOR (PBR) === */}
            <mesh position={[0, floorY, zCenter]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[corridorWidth, effectiveLength]} />
                <meshStandardMaterial
                    map={floorMaps.map}
                    bumpMap={floorMaps.bumpMap}
                    bumpScale={0.015}
                    roughnessMap={floorMaps.roughnessMap}
                    roughness={0.82}
                    metalness={0.04}
                />
            </mesh>

            {/* Subtle soft ambient occlusion along left/right wall-floor seams */}
            <mesh position={[-(WALL_X_OUTER - 0.34), floorY + 0.004, zCenter]} rotation={[-Math.PI / 2, 0, -Math.PI / 2]}>
                <planeGeometry args={[effectiveLength, 0.68]} />
                <meshBasicMaterial map={aoDownTex} transparent opacity={0.48} depthWrite={false} />
            </mesh>
            <mesh position={[WALL_X_OUTER - 0.34, floorY + 0.004, zCenter]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
                <planeGeometry args={[effectiveLength, 0.68]} />
                <meshBasicMaterial map={aoDownTex} transparent opacity={0.48} depthWrite={false} />
            </mesh>

            {/* === PANELLED OFF-WHITE CEILING (subtle warm bounce so it never looks dull) === */}
            <mesh position={[0, ceilingY, zCenter]} rotation={[Math.PI / 2, 0, 0]}>
                <planeGeometry args={[corridorWidth, effectiveLength]} />
                <meshStandardMaterial
                    map={ceilingTex}
                    emissive="#f5ead4"
                    emissiveIntensity={0.42}
                    roughness={0.88}
                    metalness={0.0}
                />
            </mesh>

            {/* Soft AO along wall-ceiling corners */}
            <mesh position={[-(WALL_X_OUTER - 0.25), ceilingY - 0.005, zCenter]} rotation={[Math.PI / 2, 0, Math.PI / 2]}>
                <planeGeometry args={[effectiveLength, 0.5]} />
                <meshBasicMaterial map={aoDownTex} transparent opacity={0.32} depthWrite={false} />
            </mesh>
            <mesh position={[WALL_X_OUTER - 0.25, ceilingY - 0.005, zCenter]} rotation={[Math.PI / 2, 0, -Math.PI / 2]}>
                <planeGeometry args={[effectiveLength, 0.5]} />
                <meshBasicMaterial map={aoDownTex} transparent opacity={0.32} depthWrite={false} />
            </mesh>

            {/* === WARM WOOD CROSSBEAMS WITH SOFT CONTACT SHADOWS === */}
            {beamZs.map((bz) => (
                <group key={`beam-${bz}`} position={[0, ceilingY - 0.085, bz]}>
                    <mesh>
                        <boxGeometry args={[corridorWidth, 0.17, 0.22]} />
                        <meshStandardMaterial map={beamTex} roughness={0.68} metalness={0.05} />
                    </mesh>
                    {/* Soft ceiling contact shadow stripes flanking the beam */}
                    <mesh position={[0, 0.08, -0.24]} rotation={[Math.PI / 2, 0, 0]}>
                        <planeGeometry args={[corridorWidth, 0.28]} />
                        <meshBasicMaterial map={aoDownTex} transparent opacity={0.34} depthWrite={false} />
                    </mesh>
                    <mesh position={[0, 0.08, 0.24]} rotation={[Math.PI / 2, 0, Math.PI]}>
                        <planeGeometry args={[corridorWidth, 0.28]} />
                        <meshBasicMaterial map={aoDownTex} transparent opacity={0.34} depthWrite={false} />
                    </mesh>
                </group>
            ))}

            {/* === 3-COLUMN RECESSED CIRCULAR CEILING LIGHTS ACROSS ALL CORRIDOR SECTIONS === */}
            {isMainSegment && allCeilingLightPositions.map((pos, i) => (
                <RecessedCeilingLight key={`cl-${i}`} position={pos} glowTex={lightGlowTex} />
            ))}

            {/* === BRASS WALL SCONCES EVENLY ACROSS THE ENTIRE CORRIDOR (AVOIDING FRAMES) === */}
            {isMainSegment && (() => {
                // Known picture frame zones in Segment 0 (from CorridorDecorations.jsx)
                const frameZones = [
                    { side: 'right', z: zStart - 10, half: 1.95 }, // frame-1
                    { side: 'left', z: zStart - 25, half: 1.95 },  // frame-2
                    { side: 'right', z: zStart - 40, half: 1.95 }, // frame-3 (Gymkhana Portal)
                    { side: 'left', z: zStart - 55, half: 1.95 },  // frame-4 (Want to connect?)
                ];
                const overlapsFrame = (isLeft, wz) => {
                    const sideName = isLeft ? 'left' : 'right';
                    return frameZones.some(
                        (f) => f.side === sideName && Math.abs(wz - f.z) < f.half
                    );
                };

                return [...leftSegments, ...rightSegments]
                    .filter((seg) => seg.type === 'filler' && seg.width >= 3.2)
                    .flatMap((seg, segIdx) => {
                        const count = Math.max(1, Math.floor(seg.width / 5.4));
                        const spacing = seg.width / (count + 1);
                        const wallZCenter = seg.position[2];
                        const items = [];

                        for (let k = 1; k <= count; k++) {
                            const localOffset = -seg.width / 2 + k * spacing;
                            const worldZ = wallZCenter + localOffset;

                            if (worldZ <= backWallZ + 1.4 || worldZ >= effectiveStart - 1.2) continue;
                            if (overlapsFrame(seg.isLeft, worldZ)) continue;

                            items.push(
                                <BrassWallSconce
                                    key={`sconce-${seg.isLeft ? 'L' : 'R'}-${segIdx}-${k}`}
                                    position={[
                                        seg.isLeft ? -WALL_X_OUTER + 0.015 : WALL_X_OUTER - 0.015,
                                        0.48,
                                        worldZ,
                                    ]}
                                    rotation={[0, seg.isLeft ? Math.PI / 2 : -Math.PI / 2, 0]}
                                />
                            );
                        }
                        return items;
                    });
            })()}

            {/* === WALL SEGMENTS (PBR TERRACOTTA BRICK + SATIN NAVY WAINSCOTING + AO) === */}
            {[...leftSegments, ...rightSegments].map((seg, i) => {
                const repX = Math.max(0.5, seg.width / 3.4);
                const cloneBrick = (t) => {
                    const c = t.clone();
                    c.needsUpdate = true;
                    c.wrapS = c.wrapT = THREE.RepeatWrapping;
                    c.repeat.set(repX, 1);
                    return c;
                };
                const cloneNavy = (t) => {
                    const c = t.clone();
                    c.needsUpdate = true;
                    c.wrapS = THREE.RepeatWrapping;
                    c.wrapT = THREE.ClampToEdgeWrapping;
                    c.repeat.set(Math.max(0.5, seg.width / 3.4), 1);
                    return c;
                };

                const segBrickMap = cloneBrick(brickPBR.map);
                const segBrickBump = cloneBrick(brickPBR.bumpMap);
                const segBrickRough = cloneBrick(brickPBR.roughnessMap);

                const segNavyMap = cloneNavy(navyPBR.map);
                const segNavyBump = cloneNavy(navyPBR.bumpMap);
                const segNavyRough = cloneNavy(navyPBR.roughnessMap);

                const chairTex = chairTrimTexture.clone();
                chairTex.needsUpdate = true;
                chairTex.wrapS = THREE.RepeatWrapping;
                chairTex.wrapT = THREE.ClampToEdgeWrapping;
                chairTex.repeat.set(Math.max(1, seg.width / 3), 1);

                const bbMarginHighZ = seg.trimHighZ ? BASEBOARD_DOOR_MARGIN : 0;
                const bbMarginLowZ = seg.trimLowZ ? BASEBOARD_DOOR_MARGIN : 0;
                const bbWidth = Math.max(0.05, seg.width - bbMarginHighZ - bbMarginLowZ);
                const bbOffsetX = seg.isLeft
                    ? (bbMarginLowZ - bbMarginHighZ) / 2
                    : (bbMarginHighZ - bbMarginLowZ) / 2;

                return (
                    <group key={i} position={seg.position} rotation={seg.rotation}>
                        {/* Realistic muted warm terracotta brick wall (PBR) */}
                        <mesh>
                            <planeGeometry args={[seg.width, corridorHeight]} />
                            <meshStandardMaterial
                                map={segBrickMap}
                                bumpMap={segBrickBump}
                                bumpScale={0.04}
                                roughnessMap={segBrickRough}
                                roughness={0.9}
                                metalness={0.02}
                                side={THREE.DoubleSide}
                            />
                        </mesh>

                        {/* Soft ceiling-wall corner AO shadow strip */}
                        <mesh position={[0, corridorHeight / 2 - 0.16, 0.005]}>
                            <planeGeometry args={[seg.width, 0.32]} />
                            <meshBasicMaterial map={aoDownTex} transparent opacity={0.45} depthWrite={false} side={THREE.DoubleSide} />
                        </mesh>

                        {/* Deep navy satin molded wainscoting panels (PBR) */}
                        <mesh
                            position={[
                                bbOffsetX,
                                -corridorHeight / 2 + BASEBOARD_HEIGHT + WAINSCOT_HEIGHT / 2,
                                0.009,
                            ]}
                        >
                            <planeGeometry args={[bbWidth, WAINSCOT_HEIGHT]} />
                            <meshStandardMaterial
                                map={segNavyMap}
                                bumpMap={segNavyBump}
                                bumpScale={0.025}
                                roughnessMap={segNavyRough}
                                roughness={0.52}
                                metalness={0.08}
                                side={THREE.DoubleSide}
                            />
                        </mesh>

                        {/* Crisp molded chair-rail cap */}
                        <mesh
                            position={[
                                bbOffsetX,
                                -corridorHeight / 2 + BASEBOARD_HEIGHT + WAINSCOT_HEIGHT,
                                0.016,
                            ]}
                        >
                            <planeGeometry args={[bbWidth, WAINSCOT_TRIM_HEIGHT]} />
                            <meshStandardMaterial
                                map={chairTex}
                                roughness={0.48}
                                metalness={0.08}
                                side={THREE.DoubleSide}
                            />
                        </mesh>

                        {/* Crisp satin navy baseboard */}
                        <mesh position={[bbOffsetX, -corridorHeight / 2 + BASEBOARD_HEIGHT / 2, 0.015]}>
                            <planeGeometry args={[bbWidth, BASEBOARD_HEIGHT]} />
                            <meshStandardMaterial
                                color={CORRIDOR_PALETTE.baseboard}
                                roughness={0.5}
                                metalness={0.08}
                                side={THREE.DoubleSide}
                            />
                        </mesh>
                        {/* Baseboard top highlight bevel */}
                        <mesh position={[bbOffsetX, -corridorHeight / 2 + BASEBOARD_HEIGHT, 0.017]}>
                            <planeGeometry args={[bbWidth, 0.018]} />
                            <meshStandardMaterial
                                color={CORRIDOR_PALETTE.baseboardHighlight}
                                roughness={0.45}
                                metalness={0.1}
                                side={THREE.DoubleSide}
                            />
                        </mesh>
                        {/* Subtle AO shadow line right above floor/baseboard */}
                        <mesh position={[bbOffsetX, -corridorHeight / 2 + 0.08, 0.019]}>
                            <planeGeometry args={[bbWidth, 0.16]} />
                            <meshBasicMaterial map={aoUpTex} transparent opacity={0.35} depthWrite={false} side={THREE.DoubleSide} />
                        </mesh>
                    </group>
                );
            })}
        </group>
    );
};

export default CorridorWalls;
