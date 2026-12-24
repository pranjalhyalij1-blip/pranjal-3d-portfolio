import { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { PROFILE } from '../../../config/portfolio';

// Bold clean geometric display font (Inter via Google CDN, matching App.jsx)
const DISPLAY_FONT_URL =
    'https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hjp-Ek-_EeA.woff';
const MONO_FONT_URL = '/fonts/CabinSketch-Bold.ttf';

// Rough glyph widths so any name/tagline stays centered
const NARROW = "IJ1!.,:;'|/<>il";
const WIDE = 'MW';
function layoutRow(items, fontSize, avg, gap) {
    const width = (str) =>
        [...str].reduce(
            (w, c) => w + fontSize * (NARROW.includes(c) ? avg * 0.6 : WIDE.includes(c) ? avg * 1.25 : avg),
            0
        );
    const ws = items.map(width);
    const total = ws.reduce((a, b) => a + b, 0) + gap * (items.length - 1);
    let cursor = -total / 2;
    return items.map((text, i) => {
        const x = cursor + ws[i] / 2;
        cursor += ws[i] + gap;
        return { text, x };
    });
}

const easeOutQuad = (t) => t * (2 - t);

/**
 * HeroText Component — Solid 3D Deep-Navy Extruded Letters with Warm Gold/Cream Trim
 * + Bright Sky-Blue/Cyan High-Contrast Subtitle with Soft Glow & Dark Backdrop
 * Preserves existing camera-approach split & gentle floating animations.
 */
const HeroText = ({ position = [0, 0.3, 0] }) => {
    const groupRef = useRef();
    const letterRefs = useRef([]);
    const taglineRefs = useRef([]);
    const { camera } = useThree();

    const [scale, setScale] = useState(1);

    useEffect(() => {
        const updateScale = () => {
            const width = window.innerWidth;
            const minWidth = 320;
            const maxWidth = 1200;
            const minScale = 0.52;
            const maxScale = 1.0;

            const clampedWidth = Math.max(minWidth, Math.min(maxWidth, width));
            const t = (clampedWidth - minWidth) / (maxWidth - minWidth);
            setScale(minScale + t * (maxScale - minScale));
        };

        updateScale();
        window.addEventListener('resize', updateScale);
        return () => window.removeEventListener('resize', updateScale);
    }, []);

    const splitAmount = useRef(0);
    const targetSplit = useRef(0);
    const worldPosVec = useRef(new THREE.Vector3());

    // Bold large hero display scale
    const nameFontSize = useMemo(
        () => Math.min(0.68, 4.1 / ([...PROFILE.firstName].length * 0.78 + 0.6)),
        []
    );
    const letters = useMemo(
        () =>
            layoutRow([...PROFILE.firstName], nameFontSize, 0.72, 0.08).map(({ text, x }) => ({
                char: text,
                baseX: x,
                splitDir: x * 1.15,
            })),
        [nameFontSize]
    );

    const taglineWords = useMemo(
        () =>
            layoutRow(PROFILE.tagline, 0.175, 0.62, 0.11).map(({ text, x }) => ({
                text,
                baseX: x,
                splitDir: x * 1.15,
            })),
        []
    );

    useFrame((state) => {
        if (!groupRef.current) return;
        const time = state.clock.elapsedTime;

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

        // Animate each extruded PRANJAL letter group
        letterRefs.current.forEach((ref, i) => {
            if (!ref) return;
            const letter = letters[i];
            ref.position.x = letter.baseX + letter.splitDir * splitAmount.current;
            ref.position.y = 0.78 + Math.sin(time * 0.7 + i * 0.45) * 0.012;
            ref.rotation.z = Math.sin(time * 0.5 + i) * 0.01 * (1 + splitAmount.current);
        });

        // Animate subtitle words
        taglineRefs.current.forEach((ref, i) => {
            if (!ref) return;
            const word = taglineWords[i];
            ref.position.x = word.baseX + word.splitDir * splitAmount.current * 0.6;
            ref.position.y = -0.02 + Math.sin(time * 0.6 + i * 0.3) * 0.008;
        });

        groupRef.current.position.y = position[1] + Math.sin(time * 0.5) * 0.015;
    });

    return (
        <group ref={groupRef} position={position} scale={[scale, scale, 1]}>
            {/* === "PRANJAL" — Bold Solid Deep-Navy 3D Extruded Letters + Warm Gold/Cream Glowing Trim === */}
            {letters.map((letter, i) => (
                <group
                    key={i}
                    ref={(el) => (letterRefs.current[i] = el)}
                    position={[letter.baseX, 0.78, 0.02]}
                >
                    {/* Soft dark drop shadow backdrop */}
                    <Text
                        position={[0.022, -0.028, -0.085]}
                        fontSize={nameFontSize}
                        font={DISPLAY_FONT_URL}
                        fontWeight={800}
                        color="#0b1320"
                        fillOpacity={0.55}
                        outlineWidth={0.042}
                        outlineColor="#0b1320"
                        outlineOpacity={0.35}
                        anchorX="center"
                        anchorY="middle"
                    >
                        {letter.char}
                    </Text>

                    {/* 3D Extrusion Depth Layers (dark slate-navy) */}
                    {[-0.06, -0.045, -0.03, -0.015].map((dz, idx) => (
                        <Text
                            key={idx}
                            position={[0, -0.006 * (4 - idx), dz]}
                            fontSize={nameFontSize}
                            font={DISPLAY_FONT_URL}
                            fontWeight={800}
                            color="#0f1d32"
                            outlineWidth={0.03}
                            outlineColor="#0f1d32"
                            anchorX="center"
                            anchorY="middle"
                        >
                            {letter.char}
                        </Text>
                    ))}

                    {/* Warm cream/gold glowing outer rim */}
                    <Text
                        position={[0, 0, -0.004]}
                        fontSize={nameFontSize}
                        font={DISPLAY_FONT_URL}
                        fontWeight={800}
                        color="#fae4b4"
                        outlineWidth={0.034}
                        outlineColor="#f5d08a"
                        outlineOpacity={0.95}
                        anchorX="center"
                        anchorY="middle"
                    >
                        {letter.char}
                    </Text>

                    {/* Front solid deep-navy letter face with crisp warm cream inner outline */}
                    <Text
                        position={[0, 0, 0.006]}
                        fontSize={nameFontSize}
                        font={DISPLAY_FONT_URL}
                        fontWeight={800}
                        color="#1d324f"
                        outlineWidth={0.014}
                        outlineColor="#fff2d1"
                        anchorX="center"
                        anchorY="middle"
                    >
                        {letter.char}
                    </Text>
                </group>
            ))}

            {/* === "< computer engineer />" — Crisp High-Contrast Glowing Sky-Blue/Cyan Subtitle === */}
            {taglineWords.map((word, i) => (
                <group
                    key={i}
                    ref={(el) => (taglineRefs.current[i] = el)}
                    position={[word.baseX, -0.02, 0.08]}
                >
                    {/* Soft dark drop shadow for guaranteed contrast over floor/navy/brick */}
                    <Text
                        position={[0.008, -0.01, -0.012]}
                        fontSize={0.175}
                        font={MONO_FONT_URL}
                        color="#081422"
                        fillOpacity={0.78}
                        outlineWidth={0.024}
                        outlineColor="#081422"
                        outlineOpacity={0.62}
                        anchorX="center"
                        anchorY="middle"
                        letterSpacing={0.05}
                    >
                        {word.text}
                    </Text>
                    {/* Soft cyan glow halo */}
                    <Text
                        position={[0, 0, -0.004]}
                        fontSize={0.175}
                        font={MONO_FONT_URL}
                        color="#38bdf8"
                        fillOpacity={0.55}
                        outlineWidth={0.018}
                        outlineColor="#38bdf8"
                        outlineOpacity={0.42}
                        anchorX="center"
                        anchorY="middle"
                        letterSpacing={0.05}
                    >
                        {word.text}
                    </Text>
                    {/* Crisp bright sky-blue/cyan core lettering */}
                    <Text
                        position={[0, 0, 0.004]}
                        fontSize={0.175}
                        font={MONO_FONT_URL}
                        color="#bae6fd"
                        outlineWidth={0.004}
                        outlineColor="#38bdf8"
                        anchorX="center"
                        anchorY="middle"
                        letterSpacing={0.05}
                    >
                        {word.text}
                    </Text>
                </group>
            ))}

            {/* Delicate glowing warm sparkle accents matching the mockup */}
            <WarmSparkle position={[-2.18, 0.72, 0.06]} scale={0.11} />
            <WarmSparkle position={[2.22, 0.85, 0.06]} scale={0.13} />
            <WarmSparkle position={[1.45, 1.32, 0.02]} scale={0.09} />
        </group>
    );
};

const WarmSparkle = ({ position, scale = 0.1 }) => (
    <group position={position} scale={scale}>
        <mesh>
            <planeGeometry args={[1, 0.18]} />
            <meshBasicMaterial color="#fff3c9" transparent opacity={0.92} side={2} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
            <planeGeometry args={[1, 0.18]} />
            <meshBasicMaterial color="#fff3c9" transparent opacity={0.92} side={2} />
        </mesh>
    </group>
);

export default HeroText;
