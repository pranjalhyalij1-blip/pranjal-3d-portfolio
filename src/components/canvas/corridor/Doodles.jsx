import { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { usePerformance } from '../../../context/PerformanceContext';

/**
 * Doodles Component - Hand-drawn Sketch Elements
 * 
 * WOW Effects for Awwwards SOTD:
 * - Sketchy paper elements (paper ball, airplane, pencil, coffee)
 * - Floating animations with physics-like feel
 * - Consistent hand-drawn aesthetic
 * - (Interaction removed for performance)
 */
const Doodles = () => {
    const groupRef = useRef();
    const { viewport } = useThree();
    const isPortrait = viewport.aspect < 0.85;
    const { tier } = usePerformance();
    const isLowTier = tier === 'LOW';

    // Load all sketch textures
    const textures = useTexture({
        paperBall: '/textures/corridor/decorations/paper_ball.webp',
        paperAirplane: '/textures/corridor/decorations/paper_airplane.webp',
        pencil: '/textures/corridor/decorations/pencil.webp',
        coffeeCup: '/textures/corridor/decorations/coffee_cup.webp',
    });

    // Set color space for all textures
    Object.values(textures).forEach(tex => {
        tex.colorSpace = THREE.SRGBColorSpace;
    });

    return (
        <group ref={groupRef}>
            {/* Paper Airplane - BIGGER, above head */}
            <SketchElement
                texture={textures.paperAirplane}
                position={[0.5, 0.8, 0.3]}
                scale={0.55}
                rotationSpeed={0.15}
                floatSpeed={0.7}
                floatAmount={0.04}
            />

            {/* Paper Ball - BIGGER, lower left near creative developer */}
            <SketchElement
                texture={textures.paperBall}
                position={[-0.9, -0.7, 0.4]}
                scale={0.4}
                rotationSpeed={0.4}
                floatSpeed={0.5}
                floatAmount={0.02}
            />

            {/* Second Paper Ball - upper left, bigger */}
            <SketchElement
                texture={textures.paperBall}
                position={[-1.3, 0.5, -0.2]}
                scale={0.3}
                rotationSpeed={-0.3}
                floatSpeed={0.6}
                floatAmount={0.03}
            />

            {/* Pencil - BIGGER, under creative developer */}
            <SketchElement
                texture={textures.pencil}
                position={[0.7, -0.8, 0.5]}
                scale={0.5}
                rotationSpeed={0.1}
                floatSpeed={0.4}
                floatAmount={0.02}
                initialRotation={-0.4}
            />

            {/* Coffee Cup - bigger, upper right */}
            <SketchElement
                texture={textures.coffeeCup}
                position={[1.2, 0.6, -0.1]}
                scale={0.35}
                rotationSpeed={0.05}
                floatSpeed={0.35}
                floatAmount={0.025}
            />

            {/* Thought bubble near avatar (centered inward on portrait phones so it stays inside screen) */}
            <ThoughtBubble position={isPortrait ? [0.54, 0.72, 0.5] : [0.92, 0.72, 0.5]} />

            {/* Minor decorative elements - HIDDEN on LOW tier for performance */}
            {!isLowTier && (
                <>
                    {/* Animated hand-drawn stars */}
                    <AnimatedStar position={[-1.5, 1.2, 0]} scale={0.1} speed={0.4} />
                    <AnimatedStar position={[1.6, 0.8, -0.5]} scale={0.08} speed={0.5} />
                    <AnimatedStar position={[-1.2, 0.1, 0.5]} scale={0.06} speed={0.3} />
                    <AnimatedStar position={[1.3, 1.4, -1]} scale={0.07} speed={0.6} />

                    {/* Hand-drawn circles */}
                    <DoodleCircle position={[1.2, -0.2, 0.2]} scale={0.05} />
                    <DoodleCircle position={[-1.3, 1.0, 0.3]} scale={0.04} />

                    {/* Squiggly decorative lines */}
                    <Squiggle position={[-1.6, 0.5, -0.3]} rotation={0.2} />
                    <Squiggle position={[1.4, 0.3, 0.2]} rotation={-0.3} />
                </>
            )}
        </group>
    );
};

/**
 * Sketch Element - textured 2D element with floating animation
 */
const SketchElement = ({
    texture,
    position,
    scale = 0.3,
    rotationSpeed = 0.1,
    floatSpeed = 0.5,
    floatAmount = 0.03,
    initialRotation = 0
}) => {
    const ref = useRef();
    const [dimensions, setDimensions] = useState({ width: 1, height: 1 });

    // Calculate dimensions from texture
    useEffect(() => {
        if (texture.image) {
            const aspectRatio = texture.image.width / texture.image.height;
            setDimensions({
                width: scale * aspectRatio,
                height: scale
            });
        }
    }, [texture, scale]);

    useFrame((state) => {
        if (!ref.current) return;

        const time = state.clock.elapsedTime;

        // Simple gentle float
        ref.current.position.y = position[1] + Math.sin(time * floatSpeed + position[0]) * floatAmount;

        // Rotation animation
        ref.current.rotation.z = initialRotation + Math.sin(time * rotationSpeed) * 0.1;

        // Subtle scale pulse
        const pulse = 1 + Math.sin(time * 1.5 + position[0] * 2) * 0.03;
        ref.current.scale.setScalar(pulse);
    });

    return (
        <group ref={ref} position={position}>
            {/* Shadow layer */}
            <mesh position={[0.01, -0.01, -0.01]}>
                <planeGeometry args={[dimensions.width, dimensions.height]} />
                <meshBasicMaterial color="#ffffff"
                    map={texture}
                    transparent={true}
                    opacity={0.15}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                    alphaTest={0.5}
                />
            </mesh>
            {/* Main element */}
            <mesh>
                <planeGeometry args={[dimensions.width, dimensions.height]} />
                <meshBasicMaterial color="#ffffff"
                    map={texture}
                    transparent={true}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                    alphaTest={0.5}
                />
            </mesh>
        </group>
    );
};


/**
 * Animated rotating star - hand-drawn style
 */
const AnimatedStar = ({ position, scale = 0.1, speed = 0.5 }) => {
    const ref = useRef();

    useFrame((state) => {
        if (ref.current) {
            const time = state.clock.elapsedTime;
            ref.current.rotation.z = time * speed;
            ref.current.position.y = position[1] + Math.sin(time * 0.8 + position[0]) * 0.03;
            ref.current.scale.setScalar(scale * (1 + Math.sin(time * 2) * 0.15));
        }
    });

    return (
        <group ref={ref} position={position} scale={scale}>
            {[0, 1, 2, 3].map((i) => (
                <mesh key={i} rotation={[0, 0, (i * Math.PI) / 4]}>
                    <planeGeometry args={[1, 0.12]} />
                    <meshBasicMaterial color="#0284c7" transparent opacity={0.75} side={2} />
                </mesh>
            ))}
        </group>
    );
};

/**
 * Squiggly hand-drawn line
 */
const Squiggle = ({ position, rotation = 0 }) => {
    const ref = useRef();

    useFrame((state) => {
        if (ref.current) {
            const time = state.clock.elapsedTime;
            ref.current.position.x = position[0] + Math.sin(time * 0.5) * 0.02;
        }
    });

    return (
        <group ref={ref} position={position} rotation={[0, 0, rotation]}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
                <mesh key={i} position={[i * 0.07, Math.sin(i * 1.5) * 0.035, 0]}>
                    <circleGeometry args={[0.015, 8]} />
                    <meshBasicMaterial color="#059669" transparent opacity={0.6} />
                </mesh>
            ))}
        </group>
    );
};

/**
 * Hand-drawn circle with pulsing animation
 */
const DoodleCircle = ({ position, scale = 0.08 }) => {
    const ref = useRef();

    useFrame((state) => {
        if (ref.current) {
            const time = state.clock.elapsedTime;
            const pulse = 1 + Math.sin(time * 2) * 0.1;
            ref.current.scale.setScalar(scale * pulse);
        }
    });

    return (
        <mesh ref={ref} position={position}>
            <ringGeometry args={[0.6, 1, 12]} />
            <meshBasicMaterial color="#d97706" transparent opacity={0.55} side={2} />
        </mesh>
    );
};

/**
 * Thought bubble - comic style with balanced connect message (avatar photo itself shows happy smile)
 */
const ThoughtBubble = ({ position }) => {
    const ref = useRef();
    const contentRef = useRef();

    const bubbleTexture = useMemo(() => {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 300;
        const ctx = c.getContext('2d');

        // Clean warm-white thought cloud
        ctx.fillStyle = '#fffdf7';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.roundRect(20, 20, 472, 260, 120);
        ctx.fill();
        ctx.stroke();

        // Subtle colored-pencil inner border
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(34, 34, 444, 232, 108);
        ctx.stroke();

        // Balanced centered text (no emoji)
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.fillStyle = '#0284c7';
        ctx.font = '800 38px "Segoe UI", system-ui, sans-serif';
        ctx.fillText("Let's Connect!", 256, 106);

        ctx.fillStyle = '#0f172a';
        ctx.font = '700 28px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('Happy to join &', 256, 164);
        ctx.fillText('build with you!', 256, 204);

        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        tex.needsUpdate = true;
        return tex;
    }, []);

    useFrame((state) => {
        if (ref.current) {
            const time = state.clock.elapsedTime;
            ref.current.position.y = position[1] + Math.sin(time * 0.8) * 0.025;
        }
        if (contentRef.current) {
            const pulse = 0.96 + Math.sin(state.clock.elapsedTime * 2.5) * 0.04;
            contentRef.current.scale.setScalar(pulse);
        }
    });

    return (
        <group ref={ref} position={position}>
            {/* Leading thinking dots (o -> O) */}
            <mesh position={[-0.36, -0.20, 0]}>
                <circleGeometry args={[0.025, 12]} />
                <meshBasicMaterial color="#fffdf7" side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[-0.36, -0.20, 0.002]}>
                <ringGeometry args={[0.022, 0.029, 12]} />
                <meshBasicMaterial color="#0f172a" side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[-0.25, -0.12, 0]}>
                <circleGeometry args={[0.042, 14]} />
                <meshBasicMaterial color="#fffdf7" side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[-0.25, -0.12, 0.002]}>
                <ringGeometry args={[0.038, 0.046, 14]} />
                <meshBasicMaterial color="#0f172a" side={THREE.DoubleSide} />
            </mesh>

            {/* Main balanced connect thought cloud */}
            <mesh ref={contentRef} position={[0.04, 0.04, 0.01]}>
                <planeGeometry args={[0.62, 0.36]} />
                <meshBasicMaterial
                    map={bubbleTexture}
                    transparent
                    alphaTest={0.05}
                    side={THREE.DoubleSide}
                />
            </mesh>
        </group>
    );
};

export default Doodles;
