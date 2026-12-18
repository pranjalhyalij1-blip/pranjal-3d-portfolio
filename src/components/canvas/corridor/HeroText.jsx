import { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { PROFILE } from '../../../config/portfolio';

// Local fonts for sketch-style typography (TTF format required by troika)
const RUBIK_SCRIBBLE_URL = '/fonts/RubikScribble-Regular.ttf';

// Rough glyph widths so any name/tagline is centred without hand-tuning
const NARROW = "IJ1!.,:;'|/<>il";
const WIDE = 'MW';
function layoutRow(items, fontSize, avg, gap) {
    const width = (str) => [...str].reduce((w, c) => w + fontSize * (NARROW.includes(c) ? avg * 0.6 : WIDE.includes(c) ? avg * 1.3 : avg), 0);
    const ws = items.map(width);
    const total = ws.reduce((a, b) => a + b, 0) + gap * (items.length - 1);
    let cursor = -total / 2;
    return items.map((text, i) => { const x = cursor + ws[i] / 2; cursor += ws[i] + gap; return { text, x }; });
}
const CABIN_SKETCH_URL = '/fonts/CabinSketch-Regular.ttf';

// Global flag - draw animation only happens ONCE per page load
let hasPlayedDrawAnimation = false;

/**
 * HeroText Component - Hand-drawn Style with Sketch Fonts
 * 
 * WOW Effects for Awwwards SOTD:
 * - Name in Rubik Scribble font (splits into letters during scroll)
 * - Creative developer in Cabin Sketch font (also splits)
 * - Floating micro-animations
 * - Parallax split effect
 * - RESPONSIVE: scales down on mobile
 */
const HeroText = ({ position = [0, 0.3, 0] }) => {
    const groupRef = useRef();
    const letterRefs = useRef([]);
    const taglineRefs = useRef([]);
    const { camera } = useThree();

    // Responsive scale based on screen width - FLUID (no breakpoints)
    const [scale, setScale] = useState(1);

    useEffect(() => {
        const updateScale = () => {
            const width = window.innerWidth;
            const minWidth = 320;
            const maxWidth = 1200;
            const minScale = 0.65;
            const maxScale = 1.0;

            const clampedWidth = Math.max(minWidth, Math.min(maxWidth, width));
            const t = (clampedWidth - minWidth) / (maxWidth - minWidth);
            setScale(minScale + t * (maxScale - minScale));
        };

        updateScale();
        window.addEventListener('resize', updateScale);
        return () => window.removeEventListener('resize', updateScale);
    }, []);

    // Split and dodge state
    const splitAmount = useRef(0);
    const targetSplit = useRef(0);
    const floatY = useRef(0);
    // Pre-allocate Vector3 to avoid per-frame garbage collection
    const worldPosVec = useRef(new THREE.Vector3());

    // Balanced header scale so PRANJAL fits comfortably above the avatar on entry
    const nameFontSize = useMemo(() => Math.min(0.56, 3.3 / ([...PROFILE.firstName].length * 0.72 + 1)), []);
    const letters = useMemo(() => layoutRow([...PROFILE.firstName], nameFontSize, 0.7, 0.04)
        .map(({ text, x }) => ({ char: text, baseX: x, splitDir: x * 1.15, delay: 0 })), [nameFontSize]);

    const taglineWords = useMemo(() => layoutRow(PROFILE.tagline, 0.145, 0.58, 0.1)
        .map(({ text, x }) => ({ text, baseX: x, splitDir: x * 1.15, delay: 0 })), []);

    // Animation loop
    useFrame((state, delta) => {
        if (!groupRef.current) return;

        const time = state.clock.elapsedTime;

        // === SPLIT LOGIC based on camera distance (keep PRANJAL clear longer) ===
        groupRef.current.getWorldPosition(worldPosVec.current);
        const distance = camera.position.z - worldPosVec.current.z;

        const SPLIT_START = 1.8;
        const SPLIT_PEAK = -0.2;
        const SPLIT_END = -2.2;
        const SPLIT_AMOUNT = 0.75;

        if (distance > SPLIT_PEAK && distance < SPLIT_START) {
            const t = (SPLIT_START - distance) / (SPLIT_START - SPLIT_PEAK);
            targetSplit.current = SPLIT_AMOUNT * easeOutQuad(t);
        } else if (distance <= SPLIT_PEAK && distance > SPLIT_END) {
            const t = (distance - SPLIT_END) / (SPLIT_PEAK - SPLIT_END);
            targetSplit.current = SPLIT_AMOUNT * easeOutQuad(t);
        } else {
            targetSplit.current = 0;
        }

        splitAmount.current = THREE.MathUtils.lerp(splitAmount.current, targetSplit.current, 0.1);

        // Apply split to each letter of the name
        letterRefs.current.forEach((ref, i) => {
            if (ref) {
                if (ref.material) ref.material.opacity = 1;
                ref.scale.setScalar(1);

                const letter = letters[i];
                ref.position.x = letter.baseX + letter.splitDir * splitAmount.current;
                ref.position.y = 0.78 + Math.sin(time * 0.7 + i * 0.5) * 0.015;
                ref.rotation.z = Math.sin(time * 0.5 + i) * 0.015 * (1 + splitAmount.current);
            }
        });

        // Apply split to tagline words
        taglineRefs.current.forEach((ref, i) => {
            if (ref) {
                if (ref.material) ref.material.opacity = 1;

                const word = taglineWords[i];
                ref.position.x = word.baseX + word.splitDir * splitAmount.current * 0.6;
                ref.position.y = 0.16 + Math.sin(time * 0.6 + i * 0.3) * 0.008;
            }
        });

        // === FLOATING ANIMATION ===
        floatY.current = Math.sin(time * 0.5) * 0.02;
        groupRef.current.position.y = position[1] + floatY.current;
    });

    return (
        <group ref={groupRef} position={position} scale={[scale, scale, 1]}>
            {/* Name letters - Rubik Scribble font, original white paper style with bold outline */}
            {letters.map((letter, i) => (
                <Text
                    key={i}
                    ref={(el) => (letterRefs.current[i] = el)}
                    position={[letter.baseX, 0.88, 0.02]}
                    fontSize={nameFontSize}
                    font={RUBIK_SCRIBBLE_URL}
                    color="#ffffff"
                    outlineWidth={0.016}
                    outlineColor="#0f172a"
                    anchorX="center"
                    anchorY="middle"
                    letterSpacing={0}
                >
                    {letter.char}
                </Text>
            ))}

            {/* Tagline words - Cabin Sketch font */}
            {taglineWords.map((word, i) => (
                <Text
                    key={i}
                    ref={(el) => (taglineRefs.current[i] = el)}
                    position={[word.baseX, 0.42, 0.05]}
                    fontSize={0.145}
                    font={CABIN_SKETCH_URL}
                    color="#0369a1"
                    anchorX="center"
                    anchorY="middle"
                    letterSpacing={0.04}
                >
                    {word.text}
                </Text>
            ))}

            {/* Small decorative doodles around title */}
            <SmallStar position={[-1.75, 0.6, 0]} scale={0.07} />
            <SmallStar position={[1.8, 0.5, 0]} scale={0.05} />
            <SmallStar position={[-1.0, -0.6, 0]} scale={0.04} />
            <SmallStar position={[1.1, -0.55, 0]} scale={0.035} />
        </group>
    );
};

// Easing function
const easeOutQuad = (t) => t * (2 - t);

/**
 * Small decorative star - STATIC to avoid useFrame overhead
 * Parent HeroText already handles all animations
 */
const SmallStar = ({ position, scale = 0.1 }) => {
    return (
        <group position={position} scale={scale}>
            {[0, 1, 2, 3].map((i) => (
                <mesh key={i} rotation={[0, 0, (i * Math.PI) / 4]}>
                    <planeGeometry args={[1, 0.12]} />
                    <meshBasicMaterial color="#333" transparent opacity={0.6} side={2} />
                </mesh>
            ))}
        </group>
    );
};

export default HeroText;
