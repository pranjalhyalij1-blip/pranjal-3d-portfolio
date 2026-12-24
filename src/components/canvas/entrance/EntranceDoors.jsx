import { useRef, useState, useMemo, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Text, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { playBackgroundMusic } from '../../../utils/audioManager';
import { useAchievements } from '../../../context/AchievementsContext';

// Use same font as App.jsx preload (Inter) - works reliably
const FONT_URL =
    'https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hjp-Ek-_EeA.woff';

// Exact pixel dimensions of the entrance reference artwork
const IMG_W = 1750;
const IMG_H = 899;
const IMG_ASPECT = IMG_W / IMG_H;

// Exact measured pixel bounds inside entrance_scene_ref.jpg
const DOOR_LEFT_PX = 744;
const DOOR_MID_PX = 898;
const DOOR_RIGHT_PX = 1052;
const DOOR_TOP_PX = 298;
const DOOR_BOTTOM_PX = 683;

// Exact cat eyes measured from entrance_scene_ref.jpg
const CAT_LEFT_EYE_PX = { x: 617, y: 580 };
const CAT_RIGHT_EYE_PX = { x: 642, y: 580 };

// Swan/duck position in the planter box (for Rubber Duck Debugging Easter egg)
const SWAN_PX_X = 1368;
const SWAN_PX_Y = 595;

// Camera rests at [0, 0.2, 28] looking at entrance at z = 22 (distance = 6.0)
const ENTRANCE_CENTER_Y = 0.2;
const CAMERA_DISTANCE = 6.0;

/**
 * Custom GLSL shader for subtle living motion on the exact entrance artwork:
 * - Tree canopy leaves gently rustling in the breeze
 * - Hanging backpack softly swaying from its top branch strap
 * - Cat chest softly breathing
 * - Warm sunlit shimmer on dappled light
 */
const BACKDROP_VERTEX_SHADER = /* glsl */ `
    varying vec2 vUv;
    void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const BACKDROP_FRAGMENT_SHADER = /* glsl */ `
    uniform sampler2D uMap;
    uniform float uTime;
    varying vec2 vUv;

    void main() {
        vec2 uv = vUv;

        // 1. Tree canopy breeze rustle (top-left foliage, vUv.y > 0.45 because UV origin is bottom-left)
        float leafMaskX = smoothstep(0.49, 0.26, uv.x);
        float leafMaskY = smoothstep(0.50, 0.72, uv.y);
        float leafMask = leafMaskX * leafMaskY;
        // Extra subtle rustle on lower right branch peeking toward the sign
        float branchMask = smoothstep(0.47, 0.36, uv.x) * smoothstep(0.28, 0.35, uv.x)
                         * smoothstep(0.53, 0.60, uv.y) * smoothstep(0.75, 0.65, uv.y);
        float canopy = max(leafMask, branchMask * 0.8);

        // Keep dark trunk solid by masking only greener/brighter foliage pixels
        vec4 baseSample = texture2D(uMap, uv);
        float greenness = clamp((baseSample.g - baseSample.r * 0.82) * 4.5, 0.0, 1.0);
        canopy *= smoothstep(0.05, 0.35, greenness);

        float swayX = (sin(uTime * 1.45 + uv.y * 14.0 + uv.x * 10.0) * 0.0028
                     + sin(uTime * 2.6 + uv.x * 22.0) * 0.0011) * canopy;
        float swayY = cos(uTime * 1.15 + uv.x * 12.0) * 0.0018 * canopy;

        // 2. Hanging backpack pendulum sway (anchored at strap top uv.y ≈ 0.63)
        float bagX = smoothstep(0.23, 0.255, uv.x) * smoothstep(0.32, 0.295, uv.x);
        float bagY = smoothstep(0.27, 0.33, uv.y) * smoothstep(0.64, 0.56, uv.y);
        float bagMask = bagX * bagY;
        float pivotDist = clamp((0.63 - uv.y) / 0.33, 0.0, 1.0);
        float bagSway = sin(uTime * 1.25) * 0.0055 * pivotDist * bagMask;

        // 3. Planter leaves gentle sway (right side under window)
        float plantX = smoothstep(0.61, 0.66, uv.x) * smoothstep(0.92, 0.87, uv.x);
        float plantY = smoothstep(0.27, 0.32, uv.y) * smoothstep(0.46, 0.38, uv.y);
        float plantSway = sin(uTime * 1.7 + uv.x * 26.0) * 0.0022 * plantX * plantY * greenness;

        // 4. Cat subtle chest breathing (centered around x=0.36, y=0.25)
        float catX = smoothstep(0.32, 0.355, uv.x) * smoothstep(0.40, 0.365, uv.x);
        float catY = smoothstep(0.18, 0.24, uv.y) * smoothstep(0.32, 0.26, uv.y);
        float breathe = sin(uTime * 2.1) * 0.0018 * catX * catY;

        vec2 finalUv = vec2(uv.x + swayX + bagSway + plantSway, uv.y + swayY + breathe);
        vec4 col = texture2D(uMap, finalUv);

        // Preserve transparent door cutout cleanly
        if (baseSample.a < 0.05) discard;

        // Bright sunny lift & exact sRGB output encoding
        float sunPulse = 1.0 + sin(uTime * 0.7) * 0.012;
        gl_FragColor = vec4(col.rgb * sunPulse * 1.06, baseSample.a);
        #include <colorspace_fragment>
    }
`;

/**
 * Create a tiny hand-drawn green leaf texture for falling leaves animation.
 */
function createLeafTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 64, 64);
    ctx.translate(32, 32);
    ctx.rotate(-0.4);
    ctx.fillStyle = '#7bb42e';
    ctx.strokeStyle = '#3f6214';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.quadraticCurveTo(0, -14, 18, 0);
    ctx.quadraticCurveTo(0, 14, -18, 0);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

/**
 * Create a soft glowing circle texture for sunlight dust motes.
 */
function createMoteTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255, 248, 210, 0.95)');
    g.addColorStop(0.5, 'rgba(255, 232, 160, 0.45)');
    g.addColorStop(1, 'rgba(255, 220, 130, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(canvas);
}

/**
 * FallingLeaves — gentle green leaves drifting down from the tree canopy.
 */
const FallingLeaves = ({ backdropW, backdropH }) => {
    const groupRef = useRef();
    const leafTex = useMemo(() => createLeafTexture(), []);
    const leaves = useMemo(() => {
        return Array.from({ length: 10 }, (_, i) => ({
            baseX: -backdropW * (0.44 - (i % 5) * 0.065),
            startY: ENTRANCE_CENTER_Y + backdropH * (0.18 + (i % 3) * 0.14),
            speed: 0.24 + (i % 4) * 0.08,
            driftAmp: 0.22 + (i % 3) * 0.12,
            driftFreq: 0.8 + (i % 4) * 0.25,
            phase: i * 1.37,
            scale: 0.12 + (i % 3) * 0.045,
        }));
    }, [backdropW, backdropH]);

    useFrame(({ clock }) => {
        if (!groupRef.current) return;
        const t = clock.elapsedTime;
        const minY = ENTRANCE_CENTER_Y - backdropH * 0.44;
        const spanY = backdropH * 0.85;

        groupRef.current.children.forEach((mesh, i) => {
            const lf = leaves[i];
            const progress = ((t * lf.speed + lf.phase) % spanY) / spanY;
            const y = lf.startY - progress * spanY;
            mesh.position.y = y < minY ? y + spanY : y;
            mesh.position.x = lf.baseX + Math.sin(t * lf.driftFreq + lf.phase) * lf.driftAmp + progress * 0.45;
            mesh.rotation.z = Math.sin(t * 1.8 + lf.phase) * 0.8 + t * 0.35;
        });
    });

    return (
        <group ref={groupRef} position={[0, 0, 0.06]}>
            {leaves.map((lf, i) => (
                <mesh key={i} scale={[lf.scale, lf.scale, 1]}>
                    <planeGeometry args={[1, 1]} />
                    <meshBasicMaterial map={leafTex} transparent depthWrite={false} opacity={0.92} />
                </mesh>
            ))}
        </group>
    );
};

/**
 * SunlightMotes — warm floating pollen/dust specks dancing in sunbeams.
 */
const SunlightMotes = ({ backdropW, backdropH }) => {
    const groupRef = useRef();
    const moteTex = useMemo(() => createMoteTexture(), []);
    const motes = useMemo(() => {
        return Array.from({ length: 18 }, (_, i) => ({
            x: ((i / 18) - 0.5) * backdropW * 0.9,
            y: ENTRANCE_CENTER_Y + (((i * 37) % 100) / 100 - 0.45) * backdropH * 0.78,
            speed: 0.25 + (i % 5) * 0.09,
            phase: i * 2.1,
            size: 0.07 + (i % 3) * 0.04,
        }));
    }, [backdropW, backdropH]);

    useFrame(({ clock }) => {
        if (!groupRef.current) return;
        const t = clock.elapsedTime;
        groupRef.current.children.forEach((mesh, i) => {
            const m = motes[i];
            mesh.position.x = m.x + Math.sin(t * m.speed + m.phase) * 0.18;
            mesh.position.y = m.y + Math.cos(t * (m.speed * 0.8) + m.phase) * 0.14;
            mesh.material.opacity = 0.25 + (Math.sin(t * 1.4 + m.phase) * 0.5 + 0.5) * 0.55;
        });
    });

    return (
        <group ref={groupRef} position={[0, 0, 0.07]}>
            {motes.map((m, i) => (
                <mesh key={i} scale={[m.size, m.size, 1]}>
                    <planeGeometry args={[1, 1]} />
                    <meshBasicMaterial
                        map={moteTex}
                        transparent
                        depthWrite={false}
                        blending={THREE.AdditiveBlending}
                    />
                </mesh>
            ))}
        </group>
    );
};

/**
 * LiveButterfly — small warm yellow-orange butterfly fluttering over the planter flowers.
 */
const LiveButterfly = ({ centerX, centerY }) => {
    const groupRef = useRef();
    const leftWingRef = useRef();
    const rightWingRef = useRef();

    useFrame(({ clock }) => {
        const t = clock.elapsedTime;
        if (groupRef.current) {
            groupRef.current.position.x = centerX + Math.sin(t * 0.9) * 0.65;
            groupRef.current.position.y = centerY + 0.52 + Math.sin(t * 1.8) * 0.18 + Math.cos(t * 0.6) * 0.1;
            groupRef.current.rotation.z = Math.cos(t * 0.9) * 0.18;
        }
        const flap = Math.sin(t * 18) * 0.95;
        if (leftWingRef.current) leftWingRef.current.rotation.y = flap;
        if (rightWingRef.current) rightWingRef.current.rotation.y = -flap;
    });

    return (
        <group ref={groupRef} position={[centerX, centerY + 0.52, 0.09]} scale={[0.09, 0.09, 1]}>
            <mesh ref={leftWingRef} position={[-0.45, 0, 0]}>
                <circleGeometry args={[0.55, 16]} />
                <meshBasicMaterial color="#ffd54f" side={THREE.DoubleSide} />
            </mesh>
            <mesh ref={rightWingRef} position={[0.45, 0, 0]}>
                <circleGeometry args={[0.55, 16]} />
                <meshBasicMaterial color="#ffca28" side={THREE.DoubleSide} />
            </mesh>
            <mesh>
                <planeGeometry args={[0.14, 0.7]} />
                <meshBasicMaterial color="#4a3117" />
            </mesh>
        </group>
    );
};

/**
 * EntranceDoors Component
 * Exact entrance artwork brought to life with breeze-swaying leaves, swinging bag,
 * breathing + blinking + mouse-tracking cat, falling leaves, floating dust motes,
 * butterfly, and real hinged 3D wooden double doors.
 */
const EntranceDoors = ({ position = [0, 0, 22], onComplete }) => {
    const leftDoorRef = useRef();
    const rightDoorRef = useRef();
    const groupRef = useRef();
    const speechBubbleRef = useRef();
    const backdropMatRef = useRef();
    const leftPupilRef = useRef();
    const rightPupilRef = useRef();
    const leftLidRef = useRef();
    const rightLidRef = useRef();
    const blinkState = useRef({ nextBlink: 2.5, blinkStart: -1 });

    const [isOpen, setIsOpen] = useState(false);
    const [isAnimating, setIsAnimating] = useState(false);
    const [isDuckSpeaking, setIsDuckSpeaking] = useState(false);
    const [duckQuote, setDuckQuote] = useState('');

    const { camera, size } = useThree();
    const { unlockAchievement } = useAchievements();

    // Load exact cropped textures
    const backdropTexture = useTexture('/textures/entrance/exact_backdrop.png');
    const leftDoorTexture = useTexture('/textures/entrance/exact_door_left.png');
    const rightDoorTexture = useTexture('/textures/entrance/exact_door_right.png');
    const speechBubbleTexture = useTexture('/textures/entrance/speech_bubble.webp');

    useEffect(() => {
        [backdropTexture, leftDoorTexture, rightDoorTexture].forEach((tex) => {
            if (!tex) return;
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.needsUpdate = true;
        });
    }, [backdropTexture, leftDoorTexture, rightDoorTexture]);

    const shaderUniforms = useMemo(
        () => ({
            uMap: { value: backdropTexture },
            uTime: { value: 0 },
        }),
        [backdropTexture]
    );

    // Compute exact "cover" plane dimensions at distance = 6.0 so artwork fills viewport edge-to-edge
    const layout = useMemo(() => {
        const fovRad = THREE.MathUtils.degToRad(camera.fov || 60);
        const visibleH = 2 * CAMERA_DISTANCE * Math.tan(fovRad / 2);
        const viewportAspect = size.width / Math.max(size.height, 1);
        const visibleW = visibleH * viewportAspect;

        const backdropW = Math.max(visibleW, visibleH * IMG_ASPECT);
        const backdropH = backdropW / IMG_ASPECT;

        const toWorldX = (px) => ((px - IMG_W / 2) / IMG_W) * backdropW;
        const toWorldY = (py) => ENTRANCE_CENTER_Y + ((IMG_H / 2 - py) / IMG_H) * backdropH;

        const doorLeftX = toWorldX(DOOR_LEFT_PX);
        const doorMidX = toWorldX(DOOR_MID_PX);
        const doorRightX = toWorldX(DOOR_RIGHT_PX);
        const doorTopY = toWorldY(DOOR_TOP_PX);
        const doorBottomY = toWorldY(DOOR_BOTTOM_PX);

        const leftDoorW = doorMidX - doorLeftX;
        const rightDoorW = doorRightX - doorMidX;
        const doorH = doorTopY - doorBottomY;
        const doorCenterY = (doorTopY + doorBottomY) / 2;

        return {
            backdropW,
            backdropH,
            doorLeftX,
            doorRightX,
            leftDoorW,
            rightDoorW,
            doorH,
            doorCenterY,
            catLeftEyeX: toWorldX(CAT_LEFT_EYE_PX.x),
            catLeftEyeY: toWorldY(CAT_LEFT_EYE_PX.y),
            catRightEyeX: toWorldX(CAT_RIGHT_EYE_PX.x),
            catRightEyeY: toWorldY(CAT_RIGHT_EYE_PX.y),
            swanX: toWorldX(SWAN_PX_X),
            swanY: toWorldY(SWAN_PX_Y),
        };
    }, [camera.fov, size.width, size.height]);

    // Live animation loop: shader breeze + cat blinking + eye tracking
    useFrame((state) => {
        const t = state.clock.elapsedTime;
        if (backdropMatRef.current) {
            backdropMatRef.current.uniforms.uTime.value = t;
        }

        // Cat mouse-tracking pupils
        const maxShiftX = 0.022;
        const maxShiftY = 0.015;
        const px = state.pointer.x * maxShiftX;
        const py = state.pointer.y * maxShiftY;

        if (leftPupilRef.current) {
            leftPupilRef.current.position.x = THREE.MathUtils.lerp(
                leftPupilRef.current.position.x,
                layout.catLeftEyeX + px,
                0.14
            );
            leftPupilRef.current.position.y = THREE.MathUtils.lerp(
                leftPupilRef.current.position.y,
                layout.catLeftEyeY + py,
                0.14
            );
        }
        if (rightPupilRef.current) {
            rightPupilRef.current.position.x = THREE.MathUtils.lerp(
                rightPupilRef.current.position.x,
                layout.catRightEyeX + px,
                0.14
            );
            rightPupilRef.current.position.y = THREE.MathUtils.lerp(
                rightPupilRef.current.position.y,
                layout.catRightEyeY + py,
                0.14
            );
        }

        // Natural cat blinking every 2.8–4.8 seconds
        const bs = blinkState.current;
        if (bs.blinkStart < 0 && t > bs.nextBlink) {
            bs.blinkStart = t;
            bs.nextBlink = t + 2.8 + (Math.sin(t * 7.3) * 0.5 + 0.5) * 2.0;
        }
        let lidScaleY = 0.001;
        if (bs.blinkStart >= 0) {
            const elapsed = t - bs.blinkStart;
            const dur = 0.22;
            if (elapsed >= dur) {
                bs.blinkStart = -1;
            } else {
                lidScaleY = Math.sin((elapsed / dur) * Math.PI);
            }
        }
        if (leftLidRef.current) leftLidRef.current.scale.y = Math.max(0.001, lidScaleY);
        if (rightLidRef.current) rightLidRef.current.scale.y = Math.max(0.001, lidScaleY);
    });

    // Rubber Duck Debugging Easter Egg Quotes
    const duckQuotes = useMemo(
        () => [
            'Have you tried console.log()?',
            'Did you clear the cache?',
            'It works on my machine!',
            'Have you turned it off and on again?',
            "Maybe it's a CSS issue?",
            'Check for missing semicolons!',
            'Did you read the error message?',
            'Have you tried Stack Overflow?',
            'Is it plugged in?',
            'Works in production!',
        ],
        []
    );

    const handleDuckClick = (e) => {
        e.stopPropagation();
        if (isDuckSpeaking) return;

        const randomQuote = duckQuotes[Math.floor(Math.random() * duckQuotes.length)];
        setDuckQuote(randomQuote);
        setIsDuckSpeaking(true);

        if (speechBubbleRef.current) {
            speechBubbleRef.current.scale.set(0, 0, 0);
            gsap.to(speechBubbleRef.current.scale, {
                x: 1,
                y: 1,
                z: 1,
                duration: 0.3,
                ease: 'back.out(1.7)',
            });
        }

        setTimeout(() => {
            if (speechBubbleRef.current) {
                gsap.to(speechBubbleRef.current.scale, {
                    x: 0,
                    y: 0,
                    z: 0,
                    duration: 0.2,
                    ease: 'power2.in',
                    onComplete: () => setIsDuckSpeaking(false),
                });
            } else {
                setIsDuckSpeaking(false);
            }
        }, 3000);
    };

    // Click doors -> swing open in 3D + fly straight into the corridor
    const handleClick = (e) => {
        e.stopPropagation();
        if (isOpen || isAnimating) return;

        document.body.style.cursor = 'auto';
        setIsOpen(true);
        setIsAnimating(true);
        playBackgroundMusic();
        unlockAchievement('corridor_enter');

        const tl = gsap.timeline({
            onComplete: () => {
                onComplete?.();
            },
        });

        tl.to(
            leftDoorRef.current.rotation,
            {
                y: -Math.PI * 0.58,
                duration: 0.9,
                ease: 'power2.out',
            },
            0.05
        );

        tl.to(
            rightDoorRef.current.rotation,
            {
                y: Math.PI * 0.58,
                duration: 0.9,
                ease: 'power2.out',
            },
            0.05
        );

        tl.to(
            camera.position,
            {
                z: 11,
                y: 0.2,
                duration: 1.8,
                ease: 'power2.inOut',
            },
            0.25
        );
    };

    // Hover -> slightly crack open the wooden doors
    const handlePointerEnter = () => {
        if (isOpen || isAnimating) return;
        document.body.style.cursor = 'pointer';

        if (leftDoorRef.current) {
            gsap.to(leftDoorRef.current.rotation, {
                y: -0.09,
                duration: 0.28,
                ease: 'power2.out',
                overwrite: true,
            });
        }
        if (rightDoorRef.current) {
            gsap.to(rightDoorRef.current.rotation, {
                y: 0.09,
                duration: 0.28,
                ease: 'power2.out',
                overwrite: true,
            });
        }
    };

    const handlePointerLeave = () => {
        if (isOpen || isAnimating) return;
        document.body.style.cursor = 'auto';

        if (leftDoorRef.current) {
            gsap.to(leftDoorRef.current.rotation, {
                y: 0,
                duration: 0.28,
                ease: 'power2.out',
                overwrite: true,
            });
        }
        if (rightDoorRef.current) {
            gsap.to(rightDoorRef.current.rotation, {
                y: 0,
                duration: 0.28,
                ease: 'power2.out',
                overwrite: true,
            });
        }
    };

    return (
        <group ref={groupRef} position={[position[0], 0, position[2]]}>
            {/* === ANIMATED FULL-SCREEN ENTRANCE FACADE (breeze, swaying bag, breathing cat) === */}
            <mesh position={[0, ENTRANCE_CENTER_Y, 0]}>
                <planeGeometry args={[layout.backdropW, layout.backdropH]} />
                <shaderMaterial
                    ref={backdropMatRef}
                    uniforms={shaderUniforms}
                    vertexShader={BACKDROP_VERTEX_SHADER}
                    fragmentShader={BACKDROP_FRAGMENT_SHADER}
                    transparent={true}
                    toneMapped={false}
                />
            </mesh>

            {/* === LIVE CAT: MOUSE-TRACKING PUPILS & BLINKING EYELIDS === */}
            <mesh ref={leftPupilRef} position={[layout.catLeftEyeX, layout.catLeftEyeY, 0.03]}>
                <circleGeometry args={[0.024, 16]} />
                <meshBasicMaterial color="#18120c" />
            </mesh>
            <mesh ref={rightPupilRef} position={[layout.catRightEyeX, layout.catRightEyeY, 0.03]}>
                <circleGeometry args={[0.024, 16]} />
                <meshBasicMaterial color="#18120c" />
            </mesh>
            <mesh ref={leftLidRef} position={[layout.catLeftEyeX, layout.catLeftEyeY, 0.035]} scale={[1, 0.001, 1]}>
                <circleGeometry args={[0.044, 16]} />
                <meshBasicMaterial color="#d88636" />
            </mesh>
            <mesh ref={rightLidRef} position={[layout.catRightEyeX, layout.catRightEyeY, 0.035]} scale={[1, 0.001, 1]}>
                <circleGeometry args={[0.044, 16]} />
                <meshBasicMaterial color="#d88636" />
            </mesh>

            {/* === AMBIENT LIFE: FALLING LEAVES, GOLDEN DUST MOTES & BUTTERFLY === */}
            <FallingLeaves backdropW={layout.backdropW} backdropH={layout.backdropH} />
            <SunlightMotes backdropW={layout.backdropW} backdropH={layout.backdropH} />
            <LiveButterfly centerX={layout.swanX - 0.5} centerY={layout.swanY} />

            {/* === LEFT HINGED 3D WOODEN DOOR (exact crop with stickers) === */}
            <group ref={leftDoorRef} position={[layout.doorLeftX, layout.doorCenterY, 0]}>
                <mesh
                    position={[layout.leftDoorW / 2, 0, 0.015]}
                    onClick={handleClick}
                    onPointerEnter={handlePointerEnter}
                    onPointerLeave={handlePointerLeave}
                >
                    <planeGeometry args={[layout.leftDoorW, layout.doorH]} />
                    <meshBasicMaterial map={leftDoorTexture} toneMapped={false} />
                </mesh>
                <mesh position={[layout.leftDoorW / 2, 0, -0.025]} rotation={[0, Math.PI, 0]}>
                    <planeGeometry args={[layout.leftDoorW, layout.doorH]} />
                    <meshBasicMaterial color="#9c5c26" toneMapped={false} />
                </mesh>
            </group>

            {/* === RIGHT HINGED 3D WOODEN DOOR (exact crop with stickers) === */}
            <group ref={rightDoorRef} position={[layout.doorRightX, layout.doorCenterY, 0]}>
                <mesh
                    position={[-layout.rightDoorW / 2, 0, 0.015]}
                    onClick={handleClick}
                    onPointerEnter={handlePointerEnter}
                    onPointerLeave={handlePointerLeave}
                >
                    <planeGeometry args={[layout.rightDoorW, layout.doorH]} />
                    <meshBasicMaterial map={rightDoorTexture} toneMapped={false} />
                </mesh>
                <mesh position={[-layout.rightDoorW / 2, 0, -0.025]} rotation={[0, Math.PI, 0]}>
                    <planeGeometry args={[layout.rightDoorW, layout.doorH]} />
                    <meshBasicMaterial color="#9c5c26" toneMapped={false} />
                </mesh>
            </group>

            {/* === INTERACTIVE SWAN / RUBBER DUCK EASTER EGG === */}
            <group position={[layout.swanX, layout.swanY, 0.08]}>
                <mesh
                    onClick={handleDuckClick}
                    onPointerEnter={() => {
                        document.body.style.cursor = 'pointer';
                    }}
                    onPointerLeave={() => {
                        document.body.style.cursor = 'auto';
                    }}
                >
                    <planeGeometry args={[0.9, 0.9]} />
                    <meshBasicMaterial transparent opacity={0} depthWrite={false} />
                </mesh>

                <group ref={speechBubbleRef} position={[0.35, 0.95, 0.05]} scale={[0, 0, 0]}>
                    <mesh>
                        <planeGeometry args={[1.8, 1.2]} />
                        <meshBasicMaterial
                            color="#ffffff"
                            map={speechBubbleTexture}
                            transparent={true}
                            alphaTest={0.01}
                            depthWrite={false}
                        />
                    </mesh>
                    <Text
                        position={[0, 0.1, 0.01]}
                        fontSize={0.07}
                        color="#1a1a1a"
                        anchorX="center"
                        anchorY="middle"
                        font={FONT_URL}
                        maxWidth={1.4}
                        textAlign="center"
                        visible={isDuckSpeaking}
                    >
                        {duckQuote || ' '}
                    </Text>
                </group>
            </group>
        </group>
    );
};

export default EntranceDoors;
