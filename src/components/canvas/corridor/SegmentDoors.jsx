import { useRef, useState, useMemo, useEffect, useCallback } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture, PositionalAudio, Text } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { useAudio } from '../../../context/AudioManager';
import { PROFILE, LINKS } from '../../../config/portfolio';
import Avatar from './Avatar';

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
    const wallTexture = useTexture('/textures/corridor/wall_texture.webp');
    const paperTexture = useTexture('/textures/paper-texture.webp');

    wallTexture.wrapS = wallTexture.wrapT = THREE.RepeatWrapping;
    paperTexture.wrapS = paperTexture.wrapT = THREE.RepeatWrapping;

    // Sketched sign texture above the last door ("LET'S CONNECT!")
    const topSignTexture = useMemo(() => {
        const c = document.createElement('canvas');
        c.width = 768;
        c.height = 360;
        const ctx = c.getContext('2d');

        ctx.fillStyle = '#eff6ff';
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.roundRect(16, 16, 736, 328, 28);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#0284c7';
        ctx.font = '800 34px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('PORTFOLIO COMPLETE', 384, 88);

        ctx.fillStyle = '#0f172a';
        ctx.font = '800 56px "Segoe UI", system-ui, sans-serif';
        ctx.fillText("Let's Connect!", 384, 174);

        ctx.fillStyle = '#334155';
        ctx.font = '700 30px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('Click the last door to open', 384, 260);

        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        tex.needsUpdate = true;
        return tex;
    }, []);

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

    // Wall Decorations
    const coffeeTexture = useTexture('/textures/corridor/decorations/coffee_debug.webp');
    const ideaTexture = useTexture('/textures/corridor/decorations/idea_process.webp');

    return (
        <group position={[position[0], 0, position[2]]}>
            {/* === LEFT WALL PANEL (Brainstorming) === */}
            <mesh position={[-(doorOpeningWidth / 2 + sideWallWidth / 2), wallCenterY, 0]}>
                <boxGeometry args={[sideWallWidth, corridorHeight, wallThickness]} />
                <meshBasicMaterial color="#e0e0e0" map={wallTexture} roughness={0.95} />
            </mesh>
            {/* Decoration Left (Idea Process) */}
            {/* 
                EDYCJA GRAFIKI LEWEJ (Idea):
                - rotation={[x, y, z]} -> Obrót (np. z = 0.1 to lekki przechył)
                - args={[Szerokość, Wysokość]} -> Rozmiar
            */}
            <mesh
                position={[-(doorOpeningWidth / 2 + sideWallWidth / 2), wallCenterY, 0.07]}
                rotation={[0, 0, 0.05]}
            >
                <planeGeometry args={[1.2, 1.2 / 0.402]} />
                <meshBasicMaterial color="#ffffff"
                    map={ideaTexture}
                    transparent={true}
                    roughness={0.9}
                    alphaTest={0.1}
                />
            </mesh>

            {/* === RIGHT WALL PANEL (Coffee & Bug) === */}
            <mesh position={[(doorOpeningWidth / 2 + sideWallWidth / 2), wallCenterY, 0]}>
                <boxGeometry args={[sideWallWidth, corridorHeight, wallThickness]} />
                <meshBasicMaterial color="#e0e0e0" map={wallTexture} roughness={0.95} />
            </mesh>
            {/* Decoration Right (Coffee) */}
            {/* 
                EDYCJA GRAFIKI PRAWEJ (Coffee):
            */}
            <mesh
                position={[(doorOpeningWidth / 2 + sideWallWidth / 2), wallCenterY, 0.08]}
                rotation={[0, 0, -0.05]}
            >
                <planeGeometry args={[2.2, 2.2 / 1.833]} />
                <meshBasicMaterial color="#ffffff"
                    map={coffeeTexture}
                    transparent={true}
                    roughness={0.9}
                    alphaTest={0.1}
                />
            </mesh>

            {/* === TOP WALL PANEL (While True) === */}
            <mesh position={[0, topWallCenterY, 0]}>
                <boxGeometry args={[doorOpeningWidth, topWallHeight, wallThickness]} />
                <meshBasicMaterial color="#e0e0e0" map={wallTexture} roughness={0.95} />
            </mesh>
            {/* Top Sign ("Let's Connect! Click the last door") replacing loop art */}
            <mesh position={[0, topWallCenterY, 0.075]}>
                <planeGeometry args={[1.65, 0.77]} />
                <meshBasicMaterial color="#ffffff" map={topSignTexture} transparent alphaTest={0.05} />
            </mesh>

            {/* Transparent click hit-area across closed last doors */}
            {!isEndingOpen && (
                <mesh
                    position={[0, doorCenterY, 0.14]}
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
                    <meshBasicMaterial color="#eeeeee" map={wallTexture} side={THREE.DoubleSide} />
                </mesh>
                {/* Right Wall */}
                <mesh position={[corridorWidth / 2, wallCenterY, 0]} rotation={[0, -Math.PI / 2, 0]}>
                    <planeGeometry args={[10, corridorHeight]} />
                    <meshBasicMaterial color="#eeeeee" map={wallTexture} side={THREE.DoubleSide} />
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

            {/* === TEXTURED FRAME === */}
            {/* Moved to Z = 0.09 to sit in front of baseboards (Z=0.07), hiding the hole edges */}
            <mesh position={[0, frameCenterY, 0.09]}>
                <planeGeometry args={[frameWidth, frameHeight]} />
                <meshBasicMaterial color="#ffffff"
                    map={frameTexture}
                    transparent={true}
                    alphaTest={0.1}
                    roughness={0.9}
                    depthWrite={false}
                />
            </mesh>

            {/* === LEFT DOOR === */}
            <group ref={leftDoorRef} position={[-doorWidth, doorCenterY, 0]}>
                {/* Solid 3D Door Body with edge texture */}
                <mesh position={[doorWidth / 2, 0, 0.06]}>
                    <boxGeometry args={[doorWidth, doorHeight, 0.04]} />
                    <meshBasicMaterial color="#e0e0e0" map={edgeTexture} roughness={0.9} />
                </mesh>

                {/* Front Texture Face */}
                <mesh position={[doorWidth / 2, 0, 0.09]}>
                    <planeGeometry args={[doorWidth, doorHeight]} />
                    <meshBasicMaterial color="#e0e0e0"
                        map={doorLeftTexture}
                        transparent={true}
                        alphaTest={0.5}
                        roughness={0.8}
                    />
                </mesh>

                {/* Back Texture Face (mirrored) */}
                <mesh position={[doorWidth / 2, 0, 0.03]} rotation={[0, Math.PI, 0]} scale={[-1, 1, 1]}>
                    <planeGeometry args={[doorWidth, doorHeight]} />
                    <meshBasicMaterial color="#e0e0e0"
                        map={doorBackTexture}
                        transparent={true}
                        alphaTest={0.5}
                        roughness={0.8}
                        side={2}
                    />
                </mesh>

                {/* Handle Layer */}
                <group ref={leftHandleRef} position={[doorWidth / 2 + 0.357, -0.099, 0.10]}>
                    <mesh position={[-0.357, 0.099, 0]}>
                        <planeGeometry args={[doorWidth, doorHeight]} />
                        <meshBasicMaterial color="#e0e0e0"
                            map={handleLeftTexture}
                            transparent={true}
                            alphaTest={0.5}
                            depthWrite={false}
                        />
                    </mesh>
                </group>
            </group>

            {/* === RIGHT DOOR === */}
            <group ref={rightDoorRef} position={[doorWidth, doorCenterY, 0]}>
                {/* Solid 3D Door Body with edge texture */}
                <mesh position={[-doorWidth / 2, 0, 0.06]}>
                    <boxGeometry args={[doorWidth, doorHeight, 0.04]} />
                    <meshBasicMaterial color="#e0e0e0" map={edgeTexture} roughness={0.9} />
                </mesh>

                {/* Front Texture Face */}
                <mesh position={[-doorWidth / 2, 0, 0.09]}>
                    <planeGeometry args={[doorWidth, doorHeight]} />
                    <meshBasicMaterial color="#e0e0e0"
                        map={doorRightTexture}
                        transparent={true}
                        alphaTest={0.5}
                        roughness={0.8}
                    />
                </mesh>

                {/* Back Texture Face */}
                <mesh position={[-doorWidth / 2, 0, 0.03]} rotation={[0, Math.PI, 0]}>
                    <planeGeometry args={[doorWidth, doorHeight]} />
                    <meshBasicMaterial color="#e0e0e0"
                        map={doorBackTexture}
                        transparent={true}
                        alphaTest={0.5}
                        roughness={0.8}
                    />
                </mesh>

                {/* Handle Layer */}
                <group ref={rightHandleRef} position={[-doorWidth / 2 - 0.357, -0.099, 0.10]}>
                    <mesh position={[0.357, 0.099, 0]}>
                        <planeGeometry args={[doorWidth, doorHeight]} />
                        <meshBasicMaterial color="#e0e0e0"
                            map={handleRightTexture}
                            transparent={true}
                            alphaTest={0.5}
                            depthWrite={false}
                        />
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
            {/* === BASEBOARD (Listwa) LEFT SIDE === */}
            {(() => {
                const bbTex = baseboardTexSrc.clone();
                bbTex.wrapS = bbTex.wrapT = THREE.RepeatWrapping;
                bbTex.rotation = 0;
                bbTex.offset.set(0, 0);
                bbTex.needsUpdate = true;
                bbTex.repeat.set(sideWallWidth / NATURAL_TILE_W, 1);
                return (
                    <mesh position={[-(doorOpeningWidth / 2 + sideWallWidth / 2), floorY + 0.075, wallThickness / 2 + 0.01]}>
                        <planeGeometry args={[sideWallWidth, 0.15]} />
                        <meshBasicMaterial color="#e0e0e0" map={bbTex} roughness={0.8} side={THREE.DoubleSide} />
                    </mesh>
                );
            })()}

            {/* === BASEBOARD (Listwa) RIGHT SIDE === */}
            {(() => {
                const bbTex = baseboardTexSrc.clone();
                bbTex.wrapS = bbTex.wrapT = THREE.RepeatWrapping;
                bbTex.rotation = 0;
                bbTex.offset.set(0, 0);
                bbTex.needsUpdate = true;
                bbTex.repeat.set(sideWallWidth / NATURAL_TILE_W, 1);
                return (
                    <mesh position={[(doorOpeningWidth / 2 + sideWallWidth / 2), floorY + 0.075, wallThickness / 2 + 0.01]}>
                        <planeGeometry args={[sideWallWidth, 0.15]} />
                        <meshBasicMaterial color="#e0e0e0" map={bbTex} roughness={0.8} side={THREE.DoubleSide} />
                    </mesh>
                );
            })()}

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
