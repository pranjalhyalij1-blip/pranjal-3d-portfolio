import { useRef, useState, useMemo, useEffect, useCallback } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture, PositionalAudio, Text } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { useAudio } from '../../../context/AudioManager';
import { PROFILE, LINKS } from '../../../config/portfolio';
import Avatar from './Avatar';
import {
    CORRIDOR_PALETTE,
    WAINSCOT_HEIGHT,
    WAINSCOT_TRIM_HEIGHT,
    BASEBOARD_HEIGHT,
} from './corridorPalette';
import { getWatercolorTrimTexture } from './corridorWatercolor';
import {
    getTerracottaBrickPBR,
    getNavyWainscotPBR,
    getAOGradientTexture,
    getLetsConnectSignTexture,
} from './corridorPBR';
import {
    BrassPictureLight,
    RunnerRug,
    FiddleLeafPlant,
    SnakePlant,
} from './CorridorProps';

// Global settings for automatic segment doors audio
const SEGMENT_DOOR_AUDIO_SETTINGS = {
    openVolume: 0.15, // Volume for "otwarciedrzwi"
    closeVolume: 0.15,// Volume for "zamknieciedrzwi"
    distance: 4,      // Reference distance for spatial audio
    rolloff: 2,       // Dropoff factor
    closeDelay: 0.5   // Seconds to wait before playing close sound
};

/**
 * SegmentDoors Component
 *
 * Interactive double doors at the end of the portfolio corridor.
 * Does NOT restart/loop the portfolio — clicking the last door opens
 * a Connect & Thank-You closing space featuring Pranjal's avatar, a smiley
 * thinking bubble, and direct connect actions.
 */
const SegmentDoors = ({
    position = [0, 0, 0],
    corridorHeight = 3.5,
    corridorWidth = 7,
    setCameraOverride
}) => {
    const leftDoorRef = useRef();
    const rightDoorRef = useRef();
    const leftHandleRef = useRef();
    const rightHandleRef = useRef();
    const isOpenRef = useRef(false);
    const savedCameraRef = useRef(null);
    const [isEndingOpen, setIsEndingOpen] = useState(false);
    const isAnimatingRef = useRef(false);
    const touchStartYRef = useRef(null);
    const [hoveredBtn, setHoveredBtn] = useState(null);

    // Audio Refs for 3D positional sound
    const openAudioRef = useRef();
    const closeAudioRef = useRef();
    const closeAudioTimeoutRef = useRef(null);

    const { camera, viewport } = useThree();
    const isPortrait = viewport.aspect < 0.9;
    const { globalVolume, isMuted } = useAudio();

    // Load textures
    // Note: User provided specific filenames in corridor/doors/
    const frameTexture = useTexture('/textures/corridor/doors/frame_sketch.webp');
    const doorLeftTexture = useTexture('/textures/corridor/doors/doorrleft.webp');
    const doorRightTexture = useTexture('/textures/corridor/doors/dorright.webp');
    const handleLeftTexture = useTexture('/textures/corridor/doors/handle_left_sketch.webp');
    const handleRightTexture = useTexture('/textures/corridor/doors/handle_right_sketch.webp');
    const doorBackTexture = useTexture('/textures/corridor/doors/door_back.webp');
    const edgeTexture = useTexture('/textures/corridor/doors/pien.webp');
    // Shared PBR terracotta brick & satin navy wainscoting maps matching CorridorWalls
    const brickPBR = useMemo(() => getTerracottaBrickPBR(), []);
    const navyPBR = useMemo(() => getNavyWainscotPBR(), []);
    const aoDownTex = useMemo(() => getAOGradientTexture('down'), []);
    const aoUpTex = useMemo(() => getAOGradientTexture('up'), []);

    const wallMaps = useMemo(() => {
        const clone = (t) => {
            const c = t.clone();
            c.needsUpdate = true;
            c.wrapS = c.wrapT = THREE.RepeatWrapping;
            c.repeat.set(0.82, 1);
            return c;
        };
        return {
            map: clone(brickPBR.map),
            bumpMap: clone(brickPBR.bumpMap),
            roughnessMap: clone(brickPBR.roughnessMap),
        };
    }, [brickPBR]);

    const navyMaps = useMemo(() => {
        const clone = (t) => {
            const c = t.clone();
            c.needsUpdate = true;
            c.wrapS = THREE.RepeatWrapping;
            c.wrapT = THREE.ClampToEdgeWrapping;
            c.repeat.set(0.82, 1);
            return c;
        };
        return {
            map: clone(navyPBR.map),
            bumpMap: clone(navyPBR.bumpMap),
            roughnessMap: clone(navyPBR.roughnessMap),
        };
    }, [navyPBR]);

    const endChairTrimTex = useMemo(() => {
        const tex = getWatercolorTrimTexture('chair').clone();
        tex.needsUpdate = true;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.repeat.set(1, 1);
        return tex;
    }, []);
    const paperTexture = useTexture('/textures/paper-texture.webp');
    paperTexture.wrapS = paperTexture.wrapT = THREE.RepeatWrapping;

    // Crisp warm high-contrast "Let's Connect!" sign texture for brass/wood 3D frame
    const topSignTexture = useMemo(() => getLetsConnectSignTexture(), []);

    // Clean colored-pencil thinking bubble (NO yellow smiley emoji — Pranjal's own avatar carries the happy smile!)
    const connectThoughtTexture = useMemo(() => {
        const c = document.createElement('canvas');
        c.width = 1024;
        c.height = 585;
        const ctx = c.getContext('2d');

        // Soft cream colored-pencil card with pastel sky wash
        const grad = ctx.createLinearGradient(0, 0, 1024, 585);
        grad.addColorStop(0, '#fffdf7');
        grad.addColorStop(1, '#eff6ff');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.roundRect(18, 18, 988, 549, 48);
        ctx.fill();
        ctx.stroke();

        // Inner colored-pencil accent border
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(36, 36, 952, 513, 36);
        ctx.stroke();

        // Centered pill tag
        ctx.fillStyle = '#dbeafe';
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(362, 68, 300, 52, 26);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#0284c7';
        ctx.font = '800 28px "Segoe UI", system-ui, sans-serif';
        ctx.fillText("LET'S CONNECT", 512, 94);

        // Main aligned message
        ctx.fillStyle = '#0f172a';
        ctx.font = '800 44px "Segoe UI", system-ui, sans-serif';
        ctx.fillText("I'd love to join & collaborate", 512, 185);
        ctx.fillText('with you!', 512, 240);

        ctx.fillStyle = '#334155';
        ctx.font = '600 30px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('Thank you for exploring my portfolio.', 512, 326);
        ctx.fillText('Always excited to build & contribute together.', 512, 372);

        // Balanced colored signature line
        ctx.fillStyle = '#059669';
        ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(`— ${PROFILE.firstName} · ${PROFILE.role}`, 512, 466);

        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        tex.needsUpdate = true;
        return tex;
    }, []);

    // Baseboard texture (1582x94 px)
    const baseboardTexSrc = useTexture('/textures/corridor/texturadoprogow.webp');
    const NATURAL_TILE_W = (1582 / 94) * 0.15; // ~2.524 units per natural tile

    // --- Dimensions from EntranceDoors ---
    // Door dimensions - calculated from legacy texture proportions (332x848 = 0.391)
    const doorHeight = 2.4;
    const doorWidth = doorHeight * 0.391;
    const doorOpeningWidth = doorWidth * 2;
    const wallThickness = 0.12;

    // Frame dimensions from legacy texture (718x877 = 0.818)
    const frameWidth = doorOpeningWidth + 0.16;
    const frameHeight = frameWidth * (1 / 0.818);

    // Floor is at Y = -corridorHeight/2 = -1.75
    const floorY = -corridorHeight / 2;
    const doorBottomY = floorY;
    const doorCenterY = doorBottomY + doorHeight / 2;
    const frameCenterY = doorBottomY + frameHeight / 2;

    const wallCenterY = floorY + corridorHeight / 2;
    const topWallHeight = corridorHeight - doorHeight;
    const topWallCenterY = doorBottomY + doorHeight + topWallHeight / 2;
    const sideWallWidth = (corridorWidth - doorOpeningWidth) / 2;

    const openEnding = useCallback(() => {
        if (isOpenRef.current || isAnimatingRef.current) return;
        isOpenRef.current = true;
        isAnimatingRef.current = true;
        setIsEndingOpen(true);
        document.body.style.cursor = 'auto';

        savedCameraRef.current = {
            x: camera.position.x,
            y: camera.position.y,
            z: camera.position.z,
            rx: camera.rotation.x,
            ry: camera.rotation.y,
            rz: camera.rotation.z,
        };
        setCameraOverride?.(true);

        if (closeAudioTimeoutRef.current) clearTimeout(closeAudioTimeoutRef.current);
        if (openAudioRef.current) {
            const vol = isMuted ? 0 : SEGMENT_DOOR_AUDIO_SETTINGS.openVolume * globalVolume;
            openAudioRef.current.setVolume(vol);
            if (openAudioRef.current.isPlaying) openAudioRef.current.stop();
            openAudioRef.current.play();
        }

        if (leftHandleRef.current) {
            gsap.to(leftHandleRef.current.rotation, { z: 0.4, duration: 0.15, ease: 'power2.out' });
        }
        if (rightHandleRef.current) {
            gsap.to(rightHandleRef.current.rotation, { z: -0.4, duration: 0.15, ease: 'power2.out' });
        }

        gsap.to(leftDoorRef.current.rotation, { y: -Math.PI * 0.62, duration: 0.85, ease: 'power2.out', delay: 0.08 });
        gsap.to(rightDoorRef.current.rotation, { y: Math.PI * 0.62, duration: 0.85, ease: 'power2.out', delay: 0.08 });

        const lookTarget = new THREE.Vector3(position[0], 0.05, position[2] - 5.0);
        const targetCamZ = position[2] - 0.85;
        const startQuat = camera.quaternion.clone();
        const dummyCam = camera.clone();
        dummyCam.position.set(position[0], 0.12, targetCamZ);
        dummyCam.lookAt(lookTarget);
        const endQuat = dummyCam.quaternion.clone();
        const quatProgress = { t: 0 };

        gsap.to(camera.position, {
            x: position[0],
            y: 0.12,
            z: targetCamZ,
            duration: 1.05,
            ease: 'power2.inOut',
            onComplete: () => {
                isAnimatingRef.current = false;
            }
        });
        gsap.to(quatProgress, {
            t: 1,
            duration: 1.05,
            ease: 'power2.inOut',
            onUpdate: () => {
                camera.quaternion.slerpQuaternions(startQuat, endQuat, quatProgress.t);
            }
        });
    }, [camera, globalVolume, isMuted, position, setCameraOverride]);

    const closeEnding = useCallback(() => {
        if (!isOpenRef.current || isAnimatingRef.current) return;
        isOpenRef.current = false;
        isAnimatingRef.current = true;
        setIsEndingOpen(false);
        document.body.style.cursor = 'auto';

        if (closeAudioRef.current) {
            closeAudioTimeoutRef.current = setTimeout(() => {
                const vol = isMuted ? 0 : SEGMENT_DOOR_AUDIO_SETTINGS.closeVolume * globalVolume;
                if (closeAudioRef.current) {
                    closeAudioRef.current.setVolume(vol);
                    if (closeAudioRef.current.isPlaying) closeAudioRef.current.stop();
                    closeAudioRef.current.play();
                }
            }, SEGMENT_DOOR_AUDIO_SETTINGS.closeDelay * 1000);
        }

        gsap.to(leftDoorRef.current.rotation, { y: 0, duration: 0.65, ease: 'power2.in' });
        gsap.to(rightDoorRef.current.rotation, { y: 0, duration: 0.65, ease: 'power2.in' });
        if (leftHandleRef.current) {
            gsap.to(leftHandleRef.current.rotation, { z: 0, duration: 0.2, ease: 'power2.out', delay: 0.4 });
        }
        if (rightHandleRef.current) {
            gsap.to(rightHandleRef.current.rotation, { z: 0, duration: 0.2, ease: 'power2.out', delay: 0.4 });
        }

        const returnZ = Math.min(Math.max(savedCameraRef.current?.z ?? (position[2] + 4.5), position[2] + 4.5), 9.5);
        const dummyCam = camera.clone();
        dummyCam.position.set(0, 0.2, returnZ);
        dummyCam.lookAt(0, 0.13, returnZ - 10);
        const startQuat = camera.quaternion.clone();
        const endQuat = dummyCam.quaternion.clone();
        const quatProgress = { t: 0 };

        gsap.to(camera.position, {
            x: 0,
            y: 0.2,
            z: returnZ,
            duration: 0.85,
            ease: 'power2.inOut',
            onComplete: () => {
                isAnimatingRef.current = false;
                setCameraOverride?.(false);
            }
        });
        gsap.to(quatProgress, {
            t: 1,
            duration: 0.85,
            ease: 'power2.inOut',
            onUpdate: () => {
                camera.quaternion.slerpQuaternions(startQuat, endQuat, quatProgress.t);
            }
        });
    }, [camera, globalVolume, isMuted, position, setCameraOverride]);

    // Allow backtracking seamlessly via scroll-up, ArrowUp/PageUp, touch-drag down, or Escape!
    useEffect(() => {
        if (!isEndingOpen) return;

        const handleKey = (e) => {
            if (e.key === 'Escape' || e.key === 'ArrowUp' || e.key === 'PageUp') {
                e.preventDefault();
                closeEnding();
            }
        };
        const handleWheelBacktrack = (e) => {
            const raw = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
            if (raw < -15) {
                e.preventDefault();
                closeEnding();
            }
        };
        const handleTouchStart = (e) => {
            if (e.touches && e.touches.length === 1) {
                touchStartYRef.current = e.touches[0].clientY;
            }
        };
        const handleTouchMove = (e) => {
            if (touchStartYRef.current !== null && e.touches && e.touches.length === 1) {
                const dy = e.touches[0].clientY - touchStartYRef.current;
                if (dy > 35) {
                    touchStartYRef.current = null;
                    closeEnding();
                }
            }
        };

        window.addEventListener('keydown', handleKey);
        window.addEventListener('wheel', handleWheelBacktrack, { passive: false });
        window.addEventListener('touchstart', handleTouchStart, { passive: true });
        window.addEventListener('touchmove', handleTouchMove, { passive: true });
        return () => {
            window.removeEventListener('keydown', handleKey);
            window.removeEventListener('wheel', handleWheelBacktrack);
            window.removeEventListener('touchstart', handleTouchStart);
            window.removeEventListener('touchmove', handleTouchMove);
        };
    }, [isEndingOpen, closeEnding]);

    useEffect(() => {
        return () => {
            if (closeAudioTimeoutRef.current) clearTimeout(closeAudioTimeoutRef.current);
            document.body.style.cursor = 'auto';
        };
    }, []);

    // Subtle door crack-open invite when hovering before clicking
    const handleDoorPointerOver = (e) => {
        if (isOpenRef.current) return;
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        if (leftDoorRef.current) gsap.to(leftDoorRef.current.rotation, { y: -0.1, duration: 0.25, ease: 'power2.out' });
        if (rightDoorRef.current) gsap.to(rightDoorRef.current.rotation, { y: 0.1, duration: 0.25, ease: 'power2.out' });
    };

    const handleDoorPointerOut = () => {
        if (isOpenRef.current) return;
        document.body.style.cursor = 'auto';
        if (leftDoorRef.current) gsap.to(leftDoorRef.current.rotation, { y: 0, duration: 0.25, ease: 'power2.out' });
        if (rightDoorRef.current) gsap.to(rightDoorRef.current.rotation, { y: 0, duration: 0.25, ease: 'power2.out' });
    };

    // Original sticker drawings renovated with crisp warm-white die-cut backing cards
    const coffeeTexture = useTexture('/textures/corridor/decorations/coffee_debug.webp');
    const ideaTexture = useTexture('/textures/corridor/decorations/idea_process.webp');

    return (
        <group position={[position[0], 0, position[2]]}>
            {/* === FLOOR & CORNER PROPS (Runner Rug + Potted Plants) === */}
            <RunnerRug position={[0, floorY, 4.05]} width={1.92} length={7.2} />
            <FiddleLeafPlant position={[-2.86, floorY, 0.56]} />
            <SnakePlant position={[2.86, floorY, 0.56]} />

            {/* === LEFT WALL PANEL (PBR Terracotta Brick + Satin Navy Wainscoting) === */}
            <mesh position={[-(doorOpeningWidth / 2 + sideWallWidth / 2), wallCenterY, 0]}>
                <boxGeometry args={[sideWallWidth, corridorHeight, wallThickness]} />
                <meshStandardMaterial
                    map={wallMaps.map}
                    bumpMap={wallMaps.bumpMap}
                    bumpScale={0.04}
                    roughnessMap={wallMaps.roughnessMap}
                    roughness={0.9}
                    metalness={0.02}
                />
            </mesh>
            {/* Ceiling AO strip (left) */}
            <mesh position={[-(doorOpeningWidth / 2 + sideWallWidth / 2), corridorHeight / 2 - 0.16, wallThickness / 2 + 0.004]}>
                <planeGeometry args={[sideWallWidth, 0.32]} />
                <meshBasicMaterial map={aoDownTex} transparent opacity={0.44} depthWrite={false} />
            </mesh>
            {/* Left Wainscoting & Chair-Rail */}
            <mesh position={[-(doorOpeningWidth / 2 + sideWallWidth / 2), floorY + BASEBOARD_HEIGHT + WAINSCOT_HEIGHT / 2, wallThickness / 2 + 0.008]}>
                <planeGeometry args={[sideWallWidth, WAINSCOT_HEIGHT]} />
                <meshStandardMaterial
                    map={navyMaps.map}
                    bumpMap={navyMaps.bumpMap}
                    bumpScale={0.025}
                    roughnessMap={navyMaps.roughnessMap}
                    roughness={0.52}
                    metalness={0.08}
                    side={THREE.DoubleSide}
                />
            </mesh>
            <mesh position={[-(doorOpeningWidth / 2 + sideWallWidth / 2), floorY + BASEBOARD_HEIGHT + WAINSCOT_HEIGHT, wallThickness / 2 + 0.014]}>
                <planeGeometry args={[sideWallWidth, WAINSCOT_TRIM_HEIGHT]} />
                <meshStandardMaterial map={endChairTrimTex} roughness={0.48} metalness={0.08} side={THREE.DoubleSide} />
            </mesh>

            {/* === LEFT POSTER ("IDEA -> DEV -> BUG!") — Dark Wood 3D Frame + Shadow + Brass Picture Light === */}
            <group position={[-(doorOpeningWidth / 2 + sideWallWidth / 2) + 0.35, wallCenterY + 0.06, wallThickness / 2 + 0.02]}>
                {/* Soft drop shadow against brick wall */}
                <mesh position={[0.04, -0.05, 0.001]}>
                    <planeGeometry args={[1.18, 2.66]} />
                    <meshBasicMaterial color="#120a04" transparent opacity={0.42} depthWrite={false} />
                </mesh>
                {/* Sleek dark wood/black 3D frame casing */}
                <mesh position={[0, 0, 0.025]}>
                    <boxGeometry args={[1.12, 2.6, 0.05]} />
                    <meshStandardMaterial color="#251c16" roughness={0.62} metalness={0.08} />
                </mesh>
                {/* Off-white poster mat board */}
                <mesh position={[0, 0, 0.052]}>
                    <planeGeometry args={[1.0, 2.48]} />
                    <meshStandardMaterial color="#f8f4ec" roughness={0.86} />
                </mesh>
                {/* Original IDEA -> DEV -> BUG! illustration */}
                <mesh position={[0, 0, 0.056]}>
                    <planeGeometry args={[0.96, 0.96 / 0.402]} />
                    <meshBasicMaterial map={ideaTexture} transparent alphaTest={0.08} />
                </mesh>
                {/* Subtle brass picture light bar above poster */}
                <BrassPictureLight position={[0, 1.38, 0.0]} width={0.68} glowHeight={1.15} />
            </group>

            {/* === RIGHT WALL PANEL (PBR Terracotta Brick + Satin Navy Wainscoting) === */}
            <mesh position={[(doorOpeningWidth / 2 + sideWallWidth / 2), wallCenterY, 0]}>
                <boxGeometry args={[sideWallWidth, corridorHeight, wallThickness]} />
                <meshStandardMaterial
                    map={wallMaps.map}
                    bumpMap={wallMaps.bumpMap}
                    bumpScale={0.04}
                    roughnessMap={wallMaps.roughnessMap}
                    roughness={0.9}
                    metalness={0.02}
                />
            </mesh>
            {/* Ceiling AO strip (right) */}
            <mesh position={[(doorOpeningWidth / 2 + sideWallWidth / 2), corridorHeight / 2 - 0.16, wallThickness / 2 + 0.004]}>
                <planeGeometry args={[sideWallWidth, 0.32]} />
                <meshBasicMaterial map={aoDownTex} transparent opacity={0.44} depthWrite={false} />
            </mesh>
            {/* Right Wainscoting & Chair-Rail */}
            <mesh position={[(doorOpeningWidth / 2 + sideWallWidth / 2), floorY + BASEBOARD_HEIGHT + WAINSCOT_HEIGHT / 2, wallThickness / 2 + 0.008]}>
                <planeGeometry args={[sideWallWidth, WAINSCOT_HEIGHT]} />
                <meshStandardMaterial
                    map={navyMaps.map}
                    bumpMap={navyMaps.bumpMap}
                    bumpScale={0.025}
                    roughnessMap={navyMaps.roughnessMap}
                    roughness={0.52}
                    metalness={0.08}
                    side={THREE.DoubleSide}
                />
            </mesh>
            <mesh position={[(doorOpeningWidth / 2 + sideWallWidth / 2), floorY + BASEBOARD_HEIGHT + WAINSCOT_HEIGHT, wallThickness / 2 + 0.014]}>
                <planeGeometry args={[sideWallWidth, WAINSCOT_TRIM_HEIGHT]} />
                <meshStandardMaterial map={endChairTrimTex} roughness={0.48} metalness={0.08} side={THREE.DoubleSide} />
            </mesh>

            {/* === RIGHT WHITEBOARD — Metallic 3D Frame + Marker Tray + Shadow + Brass Picture Light === */}
            <group position={[(doorOpeningWidth / 2 + sideWallWidth / 2) + 0.06, wallCenterY + 0.18, wallThickness / 2 + 0.02]}>
                {/* Subtle drop shadow against brick wall */}
                <mesh position={[0.04, -0.05, 0.001]}>
                    <planeGeometry args={[2.08, 1.28]} />
                    <meshBasicMaterial color="#120a04" transparent opacity={0.38} depthWrite={false} />
                </mesh>
                {/* Thin brushed-metallic frame */}
                <mesh position={[0, 0, 0.022]}>
                    <boxGeometry args={[2.0, 1.2, 0.044]} />
                    <meshStandardMaterial color="#b4b8bd" metalness={0.78} roughness={0.34} />
                </mesh>
                {/* Crisp white dry-erase board face */}
                <mesh position={[0, 0, 0.046]}>
                    <planeGeometry args={[1.9, 1.1]} />
                    <meshStandardMaterial color="#fbfbfa" roughness={0.28} metalness={0.02} />
                </mesh>
                {/* Original coffee/bug debug artwork */}
                <mesh position={[0, 0, 0.05]}>
                    <planeGeometry args={[1.84, 1.84 / 1.833]} />
                    <meshBasicMaterial map={coffeeTexture} transparent alphaTest={0.08} />
                </mesh>
                {/* Bottom aluminum marker tray */}
                <mesh position={[0, -0.61, 0.085]}>
                    <boxGeometry args={[1.48, 0.032, 0.09]} />
                    <meshStandardMaterial color="#a8adb3" metalness={0.78} roughness={0.32} />
                </mesh>
                {/* Colored dry-erase markers resting in tray */}
                <mesh position={[-0.26, -0.586, 0.09]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.012, 0.012, 0.14, 8]} />
                    <meshStandardMaterial color="#1e293b" roughness={0.4} />
                </mesh>
                <mesh position={[-0.06, -0.586, 0.095]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.012, 0.012, 0.14, 8]} />
                    <meshStandardMaterial color="#dc2626" roughness={0.4} />
                </mesh>
                <mesh position={[0.14, -0.586, 0.09]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.012, 0.012, 0.14, 8]} />
                    <meshStandardMaterial color="#2563eb" roughness={0.4} />
                </mesh>
                {/* Subtle brass picture light bar above whiteboard */}
                <BrassPictureLight position={[0, 0.69, 0.0]} width={0.92} glowHeight={0.9} />
            </group>

            {/* === TOP WALL PANEL (PBR Terracotta Brick) === */}
            <mesh position={[0, topWallCenterY, 0]}>
                <boxGeometry args={[doorOpeningWidth, topWallHeight, wallThickness]} />
                <meshStandardMaterial
                    map={wallMaps.map}
                    bumpMap={wallMaps.bumpMap}
                    bumpScale={0.04}
                    roughnessMap={wallMaps.roughnessMap}
                    roughness={0.9}
                    metalness={0.02}
                />
            </mesh>
            {/* Ceiling AO strip (center) */}
            <mesh position={[0, corridorHeight / 2 - 0.16, wallThickness / 2 + 0.004]}>
                <planeGeometry args={[doorOpeningWidth, 0.32]} />
                <meshBasicMaterial map={aoDownTex} transparent opacity={0.44} depthWrite={false} />
            </mesh>

            {/* === "LET'S CONNECT!" SIGN — Warm Brass/Wood 3D Frame + Picture Light === */}
            <group position={[0, topWallCenterY - 0.04, wallThickness / 2 + 0.02]}>
                {/* Drop shadow against brick wall */}
                <mesh position={[0.03, -0.04, 0.001]}>
                    <planeGeometry args={[1.94, 0.7]} />
                    <meshBasicMaterial color="#120a04" transparent opacity={0.42} depthWrite={false} />
                </mesh>
                {/* Warm brass outer 3D frame */}
                <mesh position={[0, 0, 0.03]}>
                    <boxGeometry args={[1.86, 0.64, 0.06]} />
                    <meshStandardMaterial color="#c49449" metalness={0.78} roughness={0.3} />
                </mesh>
                {/* Crisp high-contrast warm cream sign face */}
                <mesh position={[0, 0, 0.062]}>
                    <planeGeometry args={[1.72, 0.52]} />
                    <meshBasicMaterial map={topSignTexture} />
                </mesh>
                {/* Subtle brass picture light above sign */}
                <BrassPictureLight position={[0, 0.39, 0.0]} width={1.08} glowHeight={0.56} />
            </group>

            {/* Transparent click hit-area across closed last doors (in front of brass knobs) */}
            {!isEndingOpen && (
                <mesh
                    position={[0, doorCenterY, 0.18]}
                    onClick={(e) => {
                        e.stopPropagation();
                        openEnding();
                    }}
                    onPointerOver={handleDoorPointerOver}
                    onPointerOut={handleDoorPointerOut}
                >
                    <planeGeometry args={[doorOpeningWidth, doorHeight]} />
                    <meshBasicMaterial transparent opacity={0} depthWrite={false} />
                </mesh>
            )}

            {/* === CLOSING CONNECT CHAMBER (behind last doors — stops portfolio loop!) === */}
            <group position={[0, 0, -5]}>
                {/* Floor */}
                <mesh position={[0, floorY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[corridorWidth, 10]} />
                    <meshBasicMaterial color="#f5f5f5" map={paperTexture} side={THREE.DoubleSide} />
                </mesh>
                {/* Ceiling */}
                <mesh position={[0, corridorHeight / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[corridorWidth, 10]} />
                    <meshBasicMaterial color="#fafafa" map={paperTexture} side={THREE.DoubleSide} />
                </mesh>
                {/* Left Wall */}
                <mesh position={[-corridorWidth / 2, wallCenterY, 0]} rotation={[0, Math.PI / 2, 0]}>
                    <planeGeometry args={[10, corridorHeight]} />
                    <meshStandardMaterial map={wallMaps.map} bumpMap={wallMaps.bumpMap} bumpScale={0.03} roughness={0.9} side={THREE.DoubleSide} />
                </mesh>
                {/* Right Wall */}
                <mesh position={[corridorWidth / 2, wallCenterY, 0]} rotation={[0, -Math.PI / 2, 0]}>
                    <planeGeometry args={[10, corridorHeight]} />
                    <meshStandardMaterial map={wallMaps.map} bumpMap={wallMaps.bumpMap} bumpScale={0.03} roughness={0.9} side={THREE.DoubleSide} />
                </mesh>
                {/* Back Wall */}
                <mesh position={[0, wallCenterY, -5]}>
                    <planeGeometry args={[corridorWidth, corridorHeight]} />
                    <meshBasicMaterial color="#fafafa" map={paperTexture} side={THREE.DoubleSide} />
                </mesh>

                {/* Balanced centered header inside visible camera frame (scales cleanly on portrait phones) */}
                <Text
                    position={[0, isPortrait ? 1.24 : 1.15, -0.05]}
                    fontSize={isPortrait ? 0.11 : 0.14}
                    maxWidth={isPortrait ? 1.65 : 3.2}
                    textAlign="center"
                    color="#0284c7"
                    font="/fonts/CabinSketch-Bold.ttf"
                    anchorX="center"
                    anchorY="middle"
                >
                    THANK YOU FOR CONNECTING
                </Text>
                <Text
                    position={[0, isPortrait ? 1.07 : 0.96, -0.05]}
                    fontSize={isPortrait ? 0.072 : 0.095}
                    maxWidth={isPortrait ? 1.65 : 3.2}
                    textAlign="center"
                    color="#0f172a"
                    font="/fonts/CabinSketch-Bold.ttf"
                    anchorX="center"
                    anchorY="middle"
                >
                    {`${PROFILE.fullName.toUpperCase()}  •  ${PROFILE.role.toUpperCase()}`}
                </Text>

                {/* Pranjal's own happy smiling Avatar (stacked neatly on portrait mobile, side-by-side on desktop) */}
                <group position={isPortrait ? [0, 0.52, -0.05] : [-0.86, -0.48, 0.0]} scale={isPortrait ? 0.52 : 1}>
                    <Avatar position={[0, 0, 0]} />
                </group>

                {/* Thinking dots connecting Avatar to the Connect thought card */}
                {!isPortrait && (
                    <group position={[-0.38, 0.28, 0.02]}>
                        <mesh position={[-0.12, -0.06, 0]}>
                            <circleGeometry args={[0.03, 14]} />
                            <meshBasicMaterial color="#fffdf7" />
                        </mesh>
                        <mesh position={[-0.12, -0.06, 0.002]}>
                            <ringGeometry args={[0.026, 0.034, 14]} />
                            <meshBasicMaterial color="#0f172a" />
                        </mesh>
                        <mesh position={[0.02, 0.04, 0]}>
                            <circleGeometry args={[0.052, 16]} />
                            <meshBasicMaterial color="#fffdf7" />
                        </mesh>
                        <mesh position={[0.02, 0.04, 0.002]}>
                            <ringGeometry args={[0.047, 0.057, 16]} />
                            <meshBasicMaterial color="#0f172a" />
                        </mesh>
                    </group>
                )}

                {/* Balanced thought bubble card (fits portrait mobile width cleanly) */}
                <mesh position={isPortrait ? [0, -0.28, 0.03] : [0.68, 0.22, 0.02]}>
                    <planeGeometry args={isPortrait ? [1.46, 0.84] : [1.82, 1.04]} />
                    <meshBasicMaterial map={connectThoughtTexture} transparent alphaTest={0.05} />
                </mesh>

                {/* Aligned Action Pills right underneath the thought bubble card */}
                <group position={isPortrait ? [0, -0.84, 0.05] : [0.68, -0.52, 0.05]}>
                    {[
                        {
                            id: 'email',
                            label: 'EMAIL ME',
                            x: isPortrait ? -0.48 : -0.60,
                            bg: '#e0f2fe',
                            border: '#0284c7',
                            onClick: () => window.open(`mailto:${PROFILE.email}`, '_self')
                        },
                        {
                            id: 'github',
                            label: 'GITHUB',
                            x: 0.0,
                            bg: '#dcfce7',
                            border: '#059669',
                            onClick: () => window.open(LINKS.github, '_blank', 'noopener,noreferrer')
                        },
                        {
                            id: 'back',
                            label: '← BACK',
                            x: isPortrait ? 0.48 : 0.60,
                            bg: '#fef3c7',
                            border: '#d97706',
                            onClick: closeEnding
                        }
                    ].map((btn) => (
                        <group
                            key={btn.id}
                            position={[btn.x, 0, 0]}
                            onClick={(e) => {
                                e.stopPropagation();
                                btn.onClick();
                            }}
                            onPointerOver={(e) => {
                                e.stopPropagation();
                                setHoveredBtn(btn.id);
                                document.body.style.cursor = 'pointer';
                            }}
                            onPointerOut={() => {
                                setHoveredBtn(null);
                                document.body.style.cursor = 'auto';
                            }}
                        >
                            <mesh>
                                <planeGeometry args={isPortrait ? [0.44, 0.19] : [0.54, 0.22]} />
                                <meshBasicMaterial color={hoveredBtn === btn.id ? '#ffffff' : btn.bg} />
                            </mesh>
                            <mesh position={[0, 0, -0.002]}>
                                <planeGeometry args={isPortrait ? [0.47, 0.22] : [0.57, 0.25]} />
                                <meshBasicMaterial color={btn.border} />
                            </mesh>
                            <Text
                                position={[0, 0, 0.01]}
                                fontSize={isPortrait ? 0.056 : 0.068}
                                maxWidth={isPortrait ? 0.40 : 0.48}
                                textAlign="center"
                                color="#0f172a"
                                font="/fonts/CabinSketch-Bold.ttf"
                                anchorX="center"
                                anchorY="middle"
                            >
                                {btn.label}
                            </Text>
                        </group>
                    ))}
                </group>

                {/* Backtrack hint at bottom */}
                <Text
                    position={isPortrait ? [0, -1.04, 0.05] : [0.68, -0.78, 0.05]}
                    fontSize={isPortrait ? 0.055 : 0.068}
                    maxWidth={isPortrait ? 1.6 : 2.2}
                    textAlign="center"
                    color="#475569"
                    font="/fonts/CabinSketch-Bold.ttf"
                    anchorX="center"
                    anchorY="middle"
                >
                    Scroll up, press ESC, or click ← BACK to return
                </Text>
            </group>

            {/* === 3D OFF-WHITE DOOR CASING FRAME + SHADOW DEPTH === */}
            {/* Subtle frame shadow cast onto brick wall */}
            <mesh position={[0, frameCenterY, wallThickness / 2 + 0.002]}>
                <planeGeometry args={[frameWidth + 0.16, frameHeight + 0.08]} />
                <meshBasicMaterial color="#160d06" transparent opacity={0.38} depthWrite={false} />
            </mesh>
            {/* Solid 3D off-white casing molding around double doors */}
            <mesh position={[0, doorBottomY + doorHeight + 0.06, 0.095]}>
                <boxGeometry args={[doorOpeningWidth + 0.24, 0.12, 0.09]} />
                <meshStandardMaterial color="#efeae0" roughness={0.62} metalness={0.02} />
            </mesh>
            <mesh position={[-(doorOpeningWidth / 2 + 0.06), doorCenterY, 0.095]}>
                <boxGeometry args={[0.12, doorHeight + 0.12, 0.09]} />
                <meshStandardMaterial color="#efeae0" roughness={0.62} metalness={0.02} />
            </mesh>
            <mesh position={[doorOpeningWidth / 2 + 0.06, doorCenterY, 0.095]}>
                <boxGeometry args={[0.12, doorHeight + 0.12, 0.09]} />
                <meshStandardMaterial color="#efeae0" roughness={0.62} metalness={0.02} />
            </mesh>

            {/* === LEFT DOOR (White + Vibrant Blue Infinity Symbol + 3D Brass Handle) === */}
            <group ref={leftDoorRef} position={[-doorWidth, doorCenterY, 0]}>
                <mesh position={[doorWidth / 2, 0, 0.06]}>
                    <boxGeometry args={[doorWidth, doorHeight, 0.05]} />
                    <meshStandardMaterial color="#e8e2d8" roughness={0.6} metalness={0.02} />
                </mesh>
                <mesh position={[doorWidth / 2, 0, 0.09]}>
                    <planeGeometry args={[doorWidth, doorHeight]} />
                    <meshBasicMaterial color="#ffffff"
                        map={doorLeftTexture}
                        transparent={true}
                        alphaTest={0.5}
                    />
                </mesh>
                <mesh position={[doorWidth / 2, 0, 0.03]} rotation={[0, Math.PI, 0]} scale={[-1, 1, 1]}>
                    <planeGeometry args={[doorWidth, doorHeight]} />
                    <meshStandardMaterial color="#ece6dc" map={doorBackTexture} roughness={0.7} side={2} />
                </mesh>
                {/* 3D Brushed-Brass Door Handle */}
                <group ref={leftHandleRef} position={[doorWidth / 2 + 0.357, -0.099, 0.108]}>
                    <mesh rotation={[Math.PI / 2, 0, 0]}>
                        <cylinderGeometry args={[0.022, 0.022, 0.026, 12]} />
                        <meshStandardMaterial color="#d4a659" metalness={0.86} roughness={0.22} />
                    </mesh>
                    <mesh position={[0, 0, 0.032]}>
                        <sphereGeometry args={[0.036, 14, 12]} />
                        <meshStandardMaterial color="#dbb062" metalness={0.88} roughness={0.2} />
                    </mesh>
                </group>
            </group>

            {/* === RIGHT DOOR (White + Vibrant Blue Infinity Symbol + 3D Brass Handle) === */}
            <group ref={rightDoorRef} position={[doorWidth, doorCenterY, 0]}>
                <mesh position={[-doorWidth / 2, 0, 0.06]}>
                    <boxGeometry args={[doorWidth, doorHeight, 0.05]} />
                    <meshStandardMaterial color="#e8e2d8" roughness={0.6} metalness={0.02} />
                </mesh>
                <mesh position={[-doorWidth / 2, 0, 0.09]}>
                    <planeGeometry args={[doorWidth, doorHeight]} />
                    <meshBasicMaterial color="#ffffff"
                        map={doorRightTexture}
                        transparent={true}
                        alphaTest={0.5}
                    />
                </mesh>
                <mesh position={[-doorWidth / 2, 0, 0.03]} rotation={[0, Math.PI, 0]}>
                    <planeGeometry args={[doorWidth, doorHeight]} />
                    <meshStandardMaterial color="#ece6dc" map={doorBackTexture} roughness={0.7} />
                </mesh>
                {/* 3D Brushed-Brass Door Handle */}
                <group ref={rightHandleRef} position={[-doorWidth / 2 - 0.357, -0.099, 0.108]}>
                    <mesh rotation={[Math.PI / 2, 0, 0]}>
                        <cylinderGeometry args={[0.022, 0.022, 0.026, 12]} />
                        <meshStandardMaterial color="#d4a659" metalness={0.86} roughness={0.22} />
                    </mesh>
                    <mesh position={[0, 0, 0.032]}>
                        <sphereGeometry args={[0.036, 14, 12]} />
                        <meshStandardMaterial color="#dbb062" metalness={0.88} roughness={0.2} />
                    </mesh>
                </group>
            </group>

            {/* Warm lighting for the door area - WYLACZONE */}
            {/* <pointLight
                position={[0, doorBottomY + doorHeight * 0.5, 1]}
                intensity={0.6}
                color="#fff8e8"
                distance={6}
                decay={2}
            /> */}
            {/* === THRESHOLD STRIPE (Próg przy drzwiach) === */}
            {(() => {
                // =============================================
                // REGULACJA PROGU PRZY DRZWIACH KOŃCOWYCH
                // =============================================
                // THRESHOLD_DEPTH  → grubość progu (wzdłuż Z korytarza)
                // THRESHOLD_WIDTH  → szerokość progu (wzdłuż X korytarza)
                const THRESHOLD_DEPTH = 0.15;
                const THRESHOLD_WIDTH = frameWidth + 0.1;

                const threshTex = baseboardTexSrc.clone();
                threshTex.needsUpdate = true;
                threshTex.wrapS = threshTex.wrapT = THREE.RepeatWrapping;
                threshTex.rotation = 0; // Brak rotacji - tekstura idzie wzdłuż X
                threshTex.offset.set(0, 0);
                // Naturalny kafelek: 1582x94px przy wysokości 0.15 → szerokość ~2.524 units
                // Dla progu: powtarzamy wzdłuż X (szerokość), 1 raz wzdłuż Z (głębokość)
                threshTex.repeat.set(THRESHOLD_WIDTH / NATURAL_TILE_W, 1);

                return (
                    <mesh
                        position={[0, floorY + 0.005, 0]}
                        rotation={[-Math.PI / 2, 0, 0]}
                    >
                        <planeGeometry args={[THRESHOLD_WIDTH, THRESHOLD_DEPTH]} />
                        <meshBasicMaterial color="#e0e0e0"
                            map={threshTex}
                            roughness={0.9}
                            metalness={0}
                            side={THREE.DoubleSide}
                        />
                    </mesh>
                );
            })()}
            {/* === BASEBOARD (Satin Navy + AO) LEFT SIDE === */}
            <mesh position={[-(doorOpeningWidth / 2 + sideWallWidth / 2), floorY + BASEBOARD_HEIGHT / 2, wallThickness / 2 + 0.01]}>
                <planeGeometry args={[sideWallWidth, BASEBOARD_HEIGHT]} />
                <meshStandardMaterial color={CORRIDOR_PALETTE.baseboard} roughness={0.5} metalness={0.08} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[-(doorOpeningWidth / 2 + sideWallWidth / 2), floorY + BASEBOARD_HEIGHT, wallThickness / 2 + 0.012]}>
                <planeGeometry args={[sideWallWidth, 0.018]} />
                <meshStandardMaterial color={CORRIDOR_PALETTE.baseboardHighlight} roughness={0.45} metalness={0.1} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[-(doorOpeningWidth / 2 + sideWallWidth / 2), floorY + 0.08, wallThickness / 2 + 0.014]}>
                <planeGeometry args={[sideWallWidth, 0.16]} />
                <meshBasicMaterial map={aoUpTex} transparent opacity={0.36} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>

            {/* === BASEBOARD (Satin Navy + AO) RIGHT SIDE === */}
            <mesh position={[(doorOpeningWidth / 2 + sideWallWidth / 2), floorY + BASEBOARD_HEIGHT / 2, wallThickness / 2 + 0.01]}>
                <planeGeometry args={[sideWallWidth, BASEBOARD_HEIGHT]} />
                <meshStandardMaterial color={CORRIDOR_PALETTE.baseboard} roughness={0.5} metalness={0.08} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[(doorOpeningWidth / 2 + sideWallWidth / 2), floorY + BASEBOARD_HEIGHT, wallThickness / 2 + 0.012]}>
                <planeGeometry args={[sideWallWidth, 0.018]} />
                <meshStandardMaterial color={CORRIDOR_PALETTE.baseboardHighlight} roughness={0.45} metalness={0.1} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[(doorOpeningWidth / 2 + sideWallWidth / 2), floorY + 0.08, wallThickness / 2 + 0.014]}>
                <planeGeometry args={[sideWallWidth, 0.16]} />
                <meshBasicMaterial map={aoUpTex} transparent opacity={0.36} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>

            {/* SPATIAL AUDIO NODES */}
            <PositionalAudio
                ref={openAudioRef}
                url="/sounds/otwarciedrzwi.mp3"
                distanceModel="exponential"
                rolloffFactor={SEGMENT_DOOR_AUDIO_SETTINGS.rolloff}
                refDistance={SEGMENT_DOOR_AUDIO_SETTINGS.distance}
                loop={false}
            />
            <PositionalAudio
                ref={closeAudioRef}
                url="/sounds/zamknieciedrzwi.mp3"
                distanceModel="exponential"
                rolloffFactor={SEGMENT_DOOR_AUDIO_SETTINGS.rolloff}
                refDistance={SEGMENT_DOOR_AUDIO_SETTINGS.distance}
                loop={false}
            />
        </group>
    );
};

export default SegmentDoors;
