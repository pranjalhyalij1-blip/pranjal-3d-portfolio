import * as THREE from 'three';

/**
 * Deterministic PRNG so PBR albedo/bump/roughness maps stay aligned pixel-for-pixel.
 */
function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const _cache = {};

function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
}

/**
 * Realistic, slightly muted warm terracotta brick PBR map set (albedo + bump + roughness).
 * Soft mortar lines, natural brick-to-brick color variation, subtle mineral pitting
 * so warm sconce light grazes the brick texture naturally without cartoon black outlines.
 */
export function getTerracottaBrickPBR() {
    if (_cache.brickPBR) return _cache.brickPBR;

    const w = 1024;
    const h = 1024;

    const colC = makeCanvas(w, h);
    const bumpC = makeCanvas(w, h);
    const roughC = makeCanvas(w, h);

    const cCtx = colC.getContext('2d');
    const bCtx = bumpC.getContext('2d');
    const rCtx = roughC.getContext('2d');

    const rand = mulberry32(9001);

    // Soft warm-gray/sand mortar base (recessed in bump, very matte in roughness)
    cCtx.fillStyle = '#b4a595';
    cCtx.fillRect(0, 0, w, h);

    bCtx.fillStyle = '#484848';
    bCtx.fillRect(0, 0, w, h);

    rCtx.fillStyle = '#f2f2f2'; // Mortar roughness ~0.95 (very matte)
    rCtx.fillRect(0, 0, w, h);

    // Subtle mortar sand noise
    for (let i = 0; i < 16000; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const v = Math.floor(155 + rand() * 45);
        cCtx.fillStyle = `rgba(${v}, ${v - 14}, ${v - 28}, ${0.12 + rand() * 0.14})`;
        cCtx.fillRect(x, y, 2, 2);
    }

    const rows = 16;
    const cols = 8;
    const rowH = h / rows;
    const colW = w / cols;
    const gap = 9;

    // Realistic muted terracotta brick palette (no harsh contrast)
    const palette = [
        [163, 98, 72],
        [152, 92, 68],
        [173, 108, 79],
        [141, 86, 65],
        [158, 102, 78],
        [146, 94, 73],
        [168, 114, 88],
        [134, 82, 63],
        [156, 90, 66],
    ];

    for (let r = 0; r < rows; r++) {
        const offsetX = r % 2 === 1 ? -colW / 2 : 0;
        for (let c = -1; c <= cols + 1; c++) {
            const jx = (rand() - 0.5) * 2.5;
            const jy = (rand() - 0.5) * 1.5;
            const x = c * colW + offsetX + gap / 2 + jx;
            const y = r * rowH + gap / 2 + jy;
            const bw = colW - gap;
            const bh = rowH - gap;

            const [br, bg, bb] = palette[Math.floor(rand() * palette.length)];
            const shift = (rand() - 0.5) * 18;
            const r1 = Math.max(80, Math.min(210, Math.round(br + shift)));
            const g1 = Math.max(50, Math.min(165, Math.round(bg + shift * 0.72)));
            const b1 = Math.max(38, Math.min(140, Math.round(bb + shift * 0.58)));

            // Slight vertical tonal gradient across brick face
            const grad = cCtx.createLinearGradient(x, y, x, y + bh);
            grad.addColorStop(0, `rgb(${Math.min(220, r1 + 10)}, ${Math.min(180, g1 + 8)}, ${Math.min(155, b1 + 6)})`);
            grad.addColorStop(0.55, `rgb(${r1}, ${g1}, ${b1})`);
            grad.addColorStop(1, `rgb(${Math.max(55, r1 - 14)}, ${Math.max(38, g1 - 11)}, ${Math.max(30, b1 - 9)})`);

            // Soft feathered brick edge (no hard cartoon stroke)
            cCtx.fillStyle = `rgba(${r1 - 24}, ${g1 - 20}, ${b1 - 18}, 0.55)`;
            cCtx.beginPath();
            cCtx.roundRect(x - 1, y - 1, bw + 2, bh + 2, 4);
            cCtx.fill();

            cCtx.fillStyle = grad;
            cCtx.beginPath();
            cCtx.roundRect(x, y, bw, bh, 3.5);
            cCtx.fill();

            // Subtle kiln-baked darker edge patches on random bricks
            if (rand() > 0.55) {
                const sx = x + rand() * bw * 0.65;
                const sy = y + rand() * bh * 0.5;
                const sg = cCtx.createRadialGradient(sx, sy, 2, sx, sy, 28 + rand() * 20);
                sg.addColorStop(0, `rgba(${Math.max(40, r1 - 38)}, ${Math.max(28, g1 - 26)}, ${Math.max(22, b1 - 22)}, 0.28)`);
                sg.addColorStop(1, 'rgba(0,0,0,0)');
                cCtx.fillStyle = sg;
                cCtx.fillRect(x, y, bw, bh);
            }

            // Bump map: raised brick face with natural surface height variation
            const bBase = Math.floor(178 + rand() * 48);
            const bGrad = bCtx.createLinearGradient(x, y, x, y + bh);
            bGrad.addColorStop(0, `rgb(${Math.min(250, bBase + 16)}, ${Math.min(250, bBase + 16)}, ${Math.min(250, bBase + 16)})`);
            bGrad.addColorStop(1, `rgb(${Math.max(120, bBase - 14)}, ${Math.max(120, bBase - 14)}, ${Math.max(120, bBase - 14)})`);
            bCtx.fillStyle = bGrad;
            bCtx.beginPath();
            bCtx.roundRect(x, y, bw, bh, 4);
            bCtx.fill();

            // Roughness map: slightly varied matte clay (~0.74 - 0.90)
            const rv = Math.floor(188 + rand() * 40);
            rCtx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
            rCtx.beginPath();
            rCtx.roundRect(x, y, bw, bh, 3.5);
            rCtx.fill();

            // Fine mineral speckles & tiny pitting across brick
            for (let p = 0; p < 18; p++) {
                const px = x + 3 + rand() * (bw - 6);
                const py = y + 3 + rand() * (bh - 6);
                const pw = 1.5 + rand() * 4;
                const ph = 1 + rand() * 2.5;
                if (rand() > 0.45) {
                    cCtx.fillStyle = `rgba(52, 30, 22, ${0.08 + rand() * 0.14})`;
                    bCtx.fillStyle = `rgba(95, 95, 95, ${0.28 + rand() * 0.25})`;
                } else {
                    cCtx.fillStyle = `rgba(218, 178, 148, ${0.08 + rand() * 0.12})`;
                    bCtx.fillStyle = `rgba(245, 245, 245, ${0.22 + rand() * 0.2})`;
                }
                cCtx.fillRect(px, py, pw, ph);
                bCtx.fillRect(px, py, pw, ph);
            }
        }
    }

    const map = new THREE.CanvasTexture(colC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

    const roughnessMap = new THREE.CanvasTexture(roughC);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

    _cache.brickPBR = { map, bumpMap, roughnessMap };
    return _cache.brickPBR;
}

/**
 * Deep Navy Molded Wainscoting PBR (satin finish with crisp bevel/recess shadows).
 */
export function getNavyWainscotPBR() {
    if (_cache.navyPBR) return _cache.navyPBR;

    const w = 1024;
    const h = 384;

    const colC = makeCanvas(w, h);
    const bumpC = makeCanvas(w, h);
    const roughC = makeCanvas(w, h);

    const cCtx = colC.getContext('2d');
    const bCtx = bumpC.getContext('2d');
    const rCtx = roughC.getContext('2d');

    // Deep satin architectural navy base
    const bg = cCtx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#233e5f');
    bg.addColorStop(0.35, '#1d3552');
    bg.addColorStop(0.85, '#182c45');
    bg.addColorStop(1.0, '#122236');
    cCtx.fillStyle = bg;
    cCtx.fillRect(0, 0, w, h);

    bCtx.fillStyle = '#a8a8a8';
    bCtx.fillRect(0, 0, w, h);

    rCtx.fillStyle = '#7e7e7e'; // Satin wood roughness (~0.49)
    rCtx.fillRect(0, 0, w, h);

    const panelCount = 4;
    const slotW = w / panelCount;
    const padX = 28;
    const padTop = 34;
    const padBottom = 32;

    for (let i = 0; i < panelCount; i++) {
        const px = i * slotW + padX;
        const py = padTop;
        const pw = slotW - padX * 2;
        const ph = h - padTop - padBottom;

        // Soft cast shadow inside frame recess
        cCtx.fillStyle = 'rgba(7, 14, 26, 0.42)';
        cCtx.fillRect(px, py, pw, ph);

        // Outer raised bevel
        cCtx.lineWidth = 6;
        cCtx.strokeStyle = 'rgba(84, 118, 160, 0.48)';
        cCtx.beginPath();
        cCtx.moveTo(px, py + ph);
        cCtx.lineTo(px, py);
        cCtx.lineTo(px + pw, py);
        cCtx.stroke();

        cCtx.strokeStyle = 'rgba(8, 16, 28, 0.80)';
        cCtx.beginPath();
        cCtx.moveTo(px + pw, py);
        cCtx.lineTo(px + pw, py + ph);
        cCtx.lineTo(px, py + ph);
        cCtx.stroke();

        // Bump raised molding trim
        bCtx.lineWidth = 10;
        bCtx.strokeStyle = '#efefef';
        bCtx.strokeRect(px + 2, py + 2, pw - 4, ph - 4);

        // Recessed inner flat panel
        const g = 18;
        const ig = cCtx.createLinearGradient(px + g, py + g, px + pw - g, py + ph - g);
        ig.addColorStop(0.0, '#162b46');
        ig.addColorStop(0.5, '#203a5a');
        ig.addColorStop(1.0, '#13243b');
        cCtx.fillStyle = ig;
        cCtx.fillRect(px + g, py + g, pw - g * 2, ph - g * 2);

        bCtx.fillStyle = '#686868';
        bCtx.fillRect(px + g, py + g, pw - g * 2, ph - g * 2);

        // Inner raised bevel
        cCtx.lineWidth = 2.5;
        cCtx.strokeStyle = 'rgba(98, 134, 176, 0.44)';
        cCtx.beginPath();
        cCtx.moveTo(px + g, py + ph - g);
        cCtx.lineTo(px + g, py + g);
        cCtx.lineTo(px + pw - g, py + g);
        cCtx.stroke();

        cCtx.strokeStyle = 'rgba(6, 12, 22, 0.72)';
        cCtx.beginPath();
        cCtx.moveTo(px + pw - g, py + g);
        cCtx.lineTo(px + pw - g, py + ph - g);
        cCtx.lineTo(px + g, py + ph - g);
        cCtx.stroke();

        // Roughness: slightly glossier beveled edges
        rCtx.strokeStyle = '#5e5e5e';
        rCtx.lineWidth = 10;
        rCtx.strokeRect(px + 2, py + 2, pw - 4, ph - 4);
    }

    const map = new THREE.CanvasTexture(colC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.ClampToEdgeWrapping;

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.ClampToEdgeWrapping;

    const roughnessMap = new THREE.CanvasTexture(roughC);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.ClampToEdgeWrapping;

    _cache.navyPBR = { map, bumpMap, roughnessMap };
    return _cache.navyPBR;
}

/**
 * Light-Oak Plank Flooring PBR (albedo + bump + roughness variation).
 * Planks run lengthwise along the corridor Z-axis.
 */
export function getLightOakFloorPBR() {
    if (_cache.floorPBR) return _cache.floorPBR;

    const w = 1024;
    const h = 1024;
    const colC = makeCanvas(w, h);
    const bumpC = makeCanvas(w, h);
    const roughC = makeCanvas(w, h);

    const cCtx = colC.getContext('2d');
    const bCtx = bumpC.getContext('2d');
    const rCtx = roughC.getContext('2d');
    const rand = mulberry32(9002);

    bCtx.fillStyle = '#c8c8c8';
    bCtx.fillRect(0, 0, w, h);

    const plankCols = 12;
    const colW = w / plankCols;
    const tones = [
        ['#d7b07e', '#caa06c'],
        ['#dec093', '#d0ad7b'],
        ['#cca16d', '#be915e'],
        ['#e0c295', '#d2ae7c'],
        ['#d1a874', '#c29763'],
    ];

    for (let c = 0; c < plankCols; c++) {
        const x = c * colW;
        let y = -Math.floor(rand() * 340);
        while (y < h) {
            const pLen = 280 + Math.floor(rand() * 240);
            const [t1, t2] = tones[Math.floor(rand() * tones.length)];

            const g = cCtx.createLinearGradient(x, y, x + colW, y + pLen);
            g.addColorStop(0.0, t1);
            g.addColorStop(0.5, t2);
            g.addColorStop(1.0, t1);
            cCtx.fillStyle = g;
            cCtx.fillRect(x, y, colW, pLen);

            // Per-plank subtle satin roughness variation (~0.38 - 0.56)
            const rv = Math.floor(96 + rand() * 48);
            rCtx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
            rCtx.fillRect(x, y, colW, pLen);

            // Fine lengthwise wood grain streaks
            for (let s = 0; s < 18; s++) {
                const gx = x + 3 + rand() * (colW - 6);
                const dark = rand() > 0.35;
                cCtx.strokeStyle = dark
                    ? `rgba(112, 74, 38, ${0.06 + rand() * 0.11})`
                    : `rgba(255, 240, 212, ${0.08 + rand() * 0.08})`;
                cCtx.lineWidth = 0.8 + rand() * 1.4;
                cCtx.beginPath();
                cCtx.moveTo(gx, y);
                cCtx.bezierCurveTo(
                    gx + (rand() - 0.5) * 8, y + pLen * 0.33,
                    gx + (rand() - 0.5) * 8, y + pLen * 0.66,
                    gx + (rand() - 0.5) * 5, y + pLen
                );
                cCtx.stroke();

                bCtx.strokeStyle = dark ? 'rgba(155,155,155,0.4)' : 'rgba(225,225,225,0.35)';
                bCtx.lineWidth = 1;
                bCtx.beginPath();
                bCtx.moveTo(gx, y);
                bCtx.lineTo(gx, y + pLen);
                bCtx.stroke();
            }

            // Crisp plank end joint
            cCtx.fillStyle = 'rgba(84, 54, 28, 0.36)';
            cCtx.fillRect(x, y, colW, 2);
            bCtx.fillStyle = '#404040';
            bCtx.fillRect(x, y, colW, 2.5);
            rCtx.fillStyle = '#dcdcdc';
            rCtx.fillRect(x, y, colW, 2.5);

            y += pLen;
        }

        // Thin vertical plank seam
        cCtx.fillStyle = 'rgba(78, 50, 26, 0.42)';
        cCtx.fillRect(x, 0, 2, h);
        bCtx.fillStyle = '#3c3c3c';
        bCtx.fillRect(x, 0, 2.5, h);
        rCtx.fillStyle = '#dcdcdc';
        rCtx.fillRect(x, 0, 2.5, h);
    }

    const map = new THREE.CanvasTexture(colC);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.ClampToEdgeWrapping;
    map.wrapT = THREE.RepeatWrapping;

    const bumpMap = new THREE.CanvasTexture(bumpC);
    bumpMap.wrapS = THREE.ClampToEdgeWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;

    const roughnessMap = new THREE.CanvasTexture(roughC);
    roughnessMap.wrapS = THREE.ClampToEdgeWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;

    _cache.floorPBR = { map, bumpMap, roughnessMap };
    return _cache.floorPBR;
}

/**
 * Off-White Panelled Ceiling Texture (matching the clean architectural reference).
 */
export function getPanelledCeilingTexture() {
    if (_cache.ceilingPanel) return _cache.ceilingPanel;

    const w = 1024;
    const h = 1024;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    const rand = mulberry32(9003);

    // Subtle warm off-white plaster ceiling
    ctx.fillStyle = '#f2ece1';
    ctx.fillRect(0, 0, w, h);

    // Panel grid seams (matching reference ceiling panels)
    ctx.strokeStyle = 'rgba(138, 126, 108, 0.34)';
    ctx.lineWidth = 2.5;
    for (let i = 1; i < 4; i++) {
        const x = (i / 4) * w;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
    }
    for (let i = 1; i < 2; i++) {
        const y = (i / 2) * h;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
    }

    // Fine matte plaster grain
    for (let i = 0; i < 8000; i++) {
        const x = rand() * w;
        const y = rand() * h;
        ctx.fillStyle = rand() > 0.5
            ? `rgba(255, 253, 248, ${rand() * 0.12})`
            : `rgba(165, 150, 130, ${rand() * 0.05})`;
        ctx.fillRect(x, y, 2, 2);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    _cache.ceilingPanel = tex;
    return tex;
}

/**
 * Woven Runner Rug Texture (cream/beige weave + navy & terracotta accent stripes + subtle shading).
 */
export function getRunnerRugTexture() {
    if (_cache.rugTex) return _cache.rugTex;

    const w = 512;
    const h = 1024;
    const c = makeCanvas(w, h);
    const bumpC = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    const bCtx = bumpC.getContext('2d');
    const rand = mulberry32(9004);

    // Cream / oatmeal woven base
    ctx.fillStyle = '#ddd3c0';
    ctx.fillRect(0, 0, w, h);
    bCtx.fillStyle = '#909090';
    bCtx.fillRect(0, 0, w, h);

    // Horizontal woven yarn rows
    for (let y = 0; y < h; y += 6) {
        const shade = (rand() - 0.5) * 18;
        const r = Math.min(242, Math.max(185, Math.round(218 + shade)));
        const g = Math.min(234, Math.max(176, Math.round(208 + shade)));
        const b = Math.min(218, Math.max(158, Math.round(188 + shade)));
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(0, y, w, 4);

        bCtx.fillStyle = y % 12 === 0 ? '#c8c8c8' : '#707070';
        bCtx.fillRect(0, y, w, 4);
    }

    // Subtle vertical warp flecks
    for (let i = 0; i < 6500; i++) {
        const x = rand() * w;
        const y = rand() * h;
        ctx.fillStyle = rand() > 0.5
            ? `rgba(255, 250, 240, ${rand() * 0.25})`
            : `rgba(128, 112, 92, ${rand() * 0.16})`;
        ctx.fillRect(x, y, 2, 5);
    }

    // Helper for textured woven stripe
    const drawStripe = (y, sh, color, weaveColor) => {
        ctx.fillStyle = color;
        ctx.fillRect(0, y, w, sh);
        for (let sx = 0; sx < w; sx += 10) {
            ctx.fillStyle = weaveColor;
            ctx.fillRect(sx, y + (sx % 20 === 0 ? 0 : sh * 0.45), 5, sh * 0.55);
        }
    };

    // Subtle decorative horizontal bands along center
    [0.20, 0.34, 0.50, 0.66, 0.80].forEach((frac) => {
        drawStripe(h * frac, 10, 'rgba(35, 58, 92, 0.35)', 'rgba(224, 214, 196, 0.35)');
    });

    // Crisp navy & terracotta accent stripes near BOTH ends (exact reference match!)
    const paintEndBands = (isTop) => {
        const yNavyOuter = isTop ? 36 : h - 84;
        const yCreamGap = isTop ? 88 : h - 102;
        const yTerra = isTop ? 104 : h - 134;
        const yThinNavy = isTop ? 142 : h - 154;

        drawStripe(yNavyOuter, 48, '#233b5c', 'rgba(58, 86, 126, 0.42)');
        drawStripe(yCreamGap, 14, '#e6dcc8', 'rgba(255,250,240,0.3)');
        drawStripe(yTerra, 30, '#b57b5b', 'rgba(218, 178, 148, 0.36)');
        drawStripe(yThinNavy, 12, '#2d466a', 'rgba(92, 118, 152, 0.35)');
    };
    paintEndBands(true);
    paintEndBands(false);

    // Subtle woven side selvedge edges
    ctx.fillStyle = 'rgba(84, 72, 58, 0.32)';
    ctx.fillRect(0, 0, 8, h);
    ctx.fillRect(w - 8, 0, 8, h);

    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const bumpMap = new THREE.CanvasTexture(bumpC);
    _cache.rugTex = { map, bumpMap };
    return _cache.rugTex;
}

/**
 * Soft vertical gradient shadow strip (for ambient occlusion along floor/wall/ceiling/beam seams).
 */
export function getAOGradientTexture(direction = 'down') {
    const key = `ao_${direction}`;
    if (_cache[key]) return _cache[key];

    const c = makeCanvas(32, 128);
    const ctx = c.getContext('2d');
    const g = direction === 'down'
        ? ctx.createLinearGradient(0, 0, 0, 128)
        : ctx.createLinearGradient(0, 128, 0, 0);
    g.addColorStop(0.0, 'rgba(18, 12, 8, 0.48)');
    g.addColorStop(0.35, 'rgba(22, 14, 10, 0.18)');
    g.addColorStop(1.0, 'rgba(22, 14, 10, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 128);

    const tex = new THREE.CanvasTexture(c);
    _cache[key] = tex;
    return tex;
}

/**
 * Soft radial warm light pool texture (fake sconce up/down wall wash — zero real-time shadow cost!).
 */
export function getWarmLightPoolTexture() {
    if (_cache.lightPool) return _cache.lightPool;

    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 124);
    g.addColorStop(0.0, 'rgba(255, 232, 182, 0.78)');
    g.addColorStop(0.32, 'rgba(255, 208, 138, 0.42)');
    g.addColorStop(0.68, 'rgba(248, 182, 104, 0.14)');
    g.addColorStop(1.0, 'rgba(248, 182, 104, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    _cache.lightPool = tex;
    return tex;
}

/**
 * Soft elliptical floor contact shadow texture (for potted plants & props).
 */
export function getContactShadowTexture() {
    if (_cache.contactShadow) return _cache.contactShadow;

    const c = makeCanvas(128, 128);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
    g.addColorStop(0.0, 'rgba(18, 12, 8, 0.56)');
    g.addColorStop(0.55, 'rgba(20, 14, 10, 0.24)');
    g.addColorStop(1.0, 'rgba(20, 14, 10, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);

    const tex = new THREE.CanvasTexture(c);
    _cache.contactShadow = tex;
    return tex;
}

/**
 * Crisp, warm high-contrast "Let's Connect!" sign texture for the brass/wood 3D frame.
 */
export function getLetsConnectSignTexture() {
    if (_cache.letsConnectSign) return _cache.letsConnectSign;

    const c = makeCanvas(1024, 340);
    const ctx = c.getContext('2d');

    // Warm cream backlit plaque background
    const bg = ctx.createLinearGradient(0, 0, 0, 340);
    bg.addColorStop(0.0, '#fbf3df');
    bg.addColorStop(0.5, '#f6ebd0');
    bg.addColorStop(1.0, '#ecdcba');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 340);

    // Subtle inner hairline border
    ctx.strokeStyle = 'rgba(130, 88, 36, 0.35)';
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, 984, 300);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Crisp large heading
    ctx.fillStyle = '#2d1c10';
    ctx.font = '800 108px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText("Let's Connect!", 512, 142);

    // Warm subtitle
    ctx.fillStyle = '#5c4128';
    ctx.font = '600 42px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText("I'd love to hear from you!", 512, 246);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;

    _cache.letsConnectSign = tex;
    return tex;
}
