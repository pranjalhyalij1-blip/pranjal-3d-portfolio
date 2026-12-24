import * as THREE from 'three';

/**
 * Deterministic PRNG so procedural wood grain and plaster textures stay consistent.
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

/**
 * Subtle fine plaster stucco micro-grain (no circular blotches or hatching).
 */
function paintFinePlaster(ctx, w, h, rand, count = 14000) {
    ctx.save();
    for (let i = 0; i < count; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const s = 1 + rand() * 1.4;
        if (rand() > 0.5) {
            ctx.fillStyle = `rgba(255, 250, 240, ${rand() * 0.08})`;
        } else {
            ctx.fillStyle = `rgba(145, 118, 86, ${rand() * 0.055})`;
        }
        ctx.fillRect(x, y, s, s);
    }
    ctx.restore();
}

const _cache = {};

/**
 * Upper Wall — Warm Brown Hand-Inked Brick Wall (matching reference image)
 */
export function getWatercolorWallTexture() {
    if (_cache.wall) return _cache.wall;

    const w = 1024;
    const h = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const rand = mulberry32(701);

    // Warm tan mortar background
    ctx.fillStyle = '#c4b094';
    ctx.fillRect(0, 0, w, h);

    const rows = 16;
    const cols = 8;
    const rowH = h / rows;
    const colW = w / cols;
    const gap = 8;

    const brickTones = [
        ['#99663d', '#82522d'],
        ['#8e5d36', '#774a28'],
        ['#a36f45', '#8a5933'],
        ['#80522f', '#6b4223'],
        ['#95633c', '#7c4e2c'],
        ['#a8764b', '#8e5e36'],
    ];

    const drawRoundedBrick = (x, y, bw, bh, r) => {
        ctx.beginPath();
        ctx.roundRect(x, y, bw, bh, r);
        ctx.closePath();
    };

    for (let r = 0; r < rows; r++) {
        const offsetX = r % 2 === 1 ? -colW / 2 : 0;
        for (let c = 0; c <= cols; c++) {
            const x = c * colW + offsetX + gap / 2;
            const y = r * rowH + gap / 2;
            const bw = colW - gap;
            const bh = rowH - gap;

            const [tTop, tBot] = brickTones[Math.floor(rand() * brickTones.length)];
            const grad = ctx.createLinearGradient(x, y, x, y + bh);
            grad.addColorStop(0.0, tTop);
            grad.addColorStop(1.0, tBot);

            // Subtle mortar shadow underneath each brick
            ctx.fillStyle = 'rgba(54, 34, 18, 0.35)';
            drawRoundedBrick(x + 2, y + 3, bw, bh, 5);
            ctx.fill();

            // Main brick fill
            ctx.fillStyle = grad;
            drawRoundedBrick(x, y, bw, bh, 5);
            ctx.fill();

            // Subtle top warm highlight inside brick
            ctx.strokeStyle = 'rgba(235, 198, 152, 0.32)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x + 6, y + 4);
            ctx.lineTo(x + bw - 6, y + 4);
            ctx.stroke();

            // Delicate horizontal sketch grain lines on some bricks
            if (rand() > 0.35) {
                ctx.strokeStyle = 'rgba(42, 24, 12, 0.25)';
                ctx.lineWidth = 1.2;
                const ly = y + bh * (0.35 + rand() * 0.4);
                const lx1 = x + 10 + rand() * (bw * 0.25);
                const lx2 = x + bw - (10 + rand() * (bw * 0.25));
                ctx.beginPath();
                ctx.moveTo(lx1, ly);
                ctx.lineTo(lx2, ly + (rand() - 0.5) * 2);
                ctx.stroke();
            }

            // Crisp dark-espresso hand-inked outline
            ctx.strokeStyle = 'rgba(34, 20, 10, 0.80)';
            ctx.lineWidth = 2.6;
            drawRoundedBrick(x, y, bw, bh, 5);
            ctx.stroke();
        }
    }

    // Subtle fine texture grain over the brick wall
    paintFinePlaster(ctx, w, h, rand, 12000);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;

    _cache.wall = tex;
    return tex;
}

/**
 * Wainscoting — Deep Architectural Navy Blue Molded Panels (Crisp Modern Bevels)
 */
export function getWatercolorWainscotTexture() {
    if (_cache.wainscot) return _cache.wainscot;

    const w = 1024;
    const h = 384;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const rand = mulberry32(702);

    // Rich satin navy / midnight blue base gradient
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#27466d');
    bg.addColorStop(0.35, '#1f3a5c');
    bg.addColorStop(0.82, '#1a314e');
    bg.addColorStop(1.0, '#13253c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 4 clean architectural molded panels per 1024px tile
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

        // Subtle shadow around outer molding frame
        ctx.fillStyle = 'rgba(8, 17, 30, 0.35)';
        ctx.fillRect(px + 4, py + 4, pw, ph);

        // Outer raised bevel (top & left catch warm ceiling light; bottom & right in shadow)
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(102, 138, 180, 0.55)';
        ctx.beginPath();
        ctx.moveTo(px, py + ph);
        ctx.lineTo(px, py);
        ctx.lineTo(px + pw, py);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(10, 20, 35, 0.72)';
        ctx.beginPath();
        ctx.moveTo(px + pw, py);
        ctx.lineTo(px + pw, py + ph);
        ctx.lineTo(px, py + ph);
        ctx.stroke();

        // Molding groove
        const g = 14;
        const innerBg = ctx.createLinearGradient(px + g, py + g, px + pw - g, py + ph - g);
        innerBg.addColorStop(0.0, '#1a3352');
        innerBg.addColorStop(0.5, '#244266');
        innerBg.addColorStop(1.0, '#162a44');
        ctx.fillStyle = innerBg;
        ctx.fillRect(px + g, py + g, pw - g * 2, ph - g * 2);

        // Inner raised bevel
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = 'rgba(115, 152, 194, 0.42)';
        ctx.beginPath();
        ctx.moveTo(px + g, py + ph - g);
        ctx.lineTo(px + g, py + g);
        ctx.lineTo(px + pw - g, py + g);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(8, 16, 28, 0.65)';
        ctx.beginPath();
        ctx.moveTo(px + pw - g, py + g);
        ctx.lineTo(px + pw - g, py + ph - g);
        ctx.lineTo(px + g, py + ph - g);
        ctx.stroke();

        // Crisp dark hairline inside center flat panel
        ctx.strokeStyle = 'rgba(12, 24, 42, 0.48)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(px + 22, py + 22, pw - 44, ph - 44);
    }

    // Extremely subtle satin paint micro-grain
    paintFinePlaster(ctx, w, h, rand, 3500);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;

    _cache.wainscot = tex;
    return tex;
}

/**
 * Rich Honey-Oak Wood Grain Texture (for 3D coffered ceiling beams & crown trim)
 */
export function getArchitecturalWoodTexture() {
    if (_cache.wood) return _cache.wood;

    const w = 1024;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const rand = mulberry32(703);

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#c0834a');
    bg.addColorStop(0.28, '#aa6d38');
    bg.addColorStop(0.65, '#965c2c');
    bg.addColorStop(1.0, '#78461e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Fine realistic horizontal oak wood grain lines
    for (let i = 0; i < 190; i++) {
        const y = rand() * h;
        const alpha = 0.06 + rand() * 0.14;
        ctx.strokeStyle = rand() > 0.35
            ? `rgba(68, 36, 12, ${alpha})`
            : `rgba(232, 186, 126, ${alpha * 0.7})`;
        ctx.lineWidth = 0.8 + rand() * 2.0;
        ctx.beginPath();
        ctx.moveTo(0, y);
        const wave = (rand() - 0.5) * 14;
        const freq = 1 + rand() * 2.5;
        for (let x = 0; x <= w; x += 48) {
            ctx.lineTo(x, y + Math.sin((x / w) * Math.PI * 2 * freq + i) * wave);
        }
        ctx.stroke();
    }

    // Subtle edge bevel shading
    const edgeTop = ctx.createLinearGradient(0, 0, 0, 22);
    edgeTop.addColorStop(0, 'rgba(255, 228, 185, 0.32)');
    edgeTop.addColorStop(1, 'rgba(255, 228, 185, 0)');
    ctx.fillStyle = edgeTop;
    ctx.fillRect(0, 0, w, 22);

    const edgeBot = ctx.createLinearGradient(0, h - 24, 0, h);
    edgeBot.addColorStop(0, 'rgba(42, 22, 8, 0)');
    edgeBot.addColorStop(1, 'rgba(42, 22, 8, 0.42)');
    ctx.fillStyle = edgeBot;
    ctx.fillRect(0, h - 24, w, 24);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;

    _cache.wood = tex;
    return tex;
}

/**
 * Chair-Rail Trim / Crown Molding
 */
export function getWatercolorTrimTexture(variant = 'chair') {
    const key = `trim_${variant}`;
    if (_cache[key]) return _cache[key];

    if (variant === 'crown') {
        const tex = getArchitecturalWoodTexture();
        _cache[key] = tex;
        return tex;
    }

    const w = 512;
    const h = 64;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    // Crisp molded navy chair-rail cap with bright cream top highlight lip
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#fbf6eb');
    g.addColorStop(0.14, '#e3e8ee');
    g.addColorStop(0.24, '#3c5e8a');
    g.addColorStop(0.55, '#203b5e');
    g.addColorStop(0.84, '#13253c');
    g.addColorStop(1.0, '#0c1828');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Crisp subtle molding ridge lines
    ctx.fillStyle = 'rgba(130, 165, 206, 0.38)';
    ctx.fillRect(0, 18, w, 3);
    ctx.fillStyle = 'rgba(8, 16, 28, 0.55)';
    ctx.fillRect(0, 38, w, 3);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;

    _cache[key] = tex;
    return tex;
}

/**
 * Draw a slightly wobbly hand-inked line between two points.
 */
function drawSketchLine(ctx, x1, y1, x2, y2, rand, wobble = 1.4, steps = 16) {
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const nx = -(y2 - y1) / len;
    const ny = (x2 - x1) / len;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const j = i === steps ? 0 : (rand() - 0.5) * wobble * 2;
        ctx.lineTo(x1 + (x2 - x1) * t + nx * j, y1 + (y2 - y1) * t + ny * j);
    }
    ctx.stroke();
}

/**
 * Ceiling — Warm Ivory-Ochre Wash with Hand-Drawn Wood Planks & Ochre Cross-Beams
 * (Clean, no circular blotches)
 */
export function getWatercolorCeilingTexture() {
    if (_cache.ceiling) return _cache.ceiling;

    const w = 1024;
    const h = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const rand = mulberry32(303);

    // Warm ivory-ochre parchment ceiling gradient
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0.0, '#d8be96');
    grad.addColorStop(0.18, '#e8d4b2');
    grad.addColorStop(0.5, '#f0e2c6');
    grad.addColorStop(0.82, '#e8d4b2');
    grad.addColorStop(1.0, '#d8be96');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Hand-drawn longitudinal ceiling plank lines (running along corridor Z axis)
    ctx.save();
    ctx.strokeStyle = 'rgba(78, 56, 36, 0.30)';
    ctx.lineWidth = 1.8;
    const plankCount = 8;
    for (let i = 1; i < plankCount; i++) {
        const x = (i / plankCount) * w;
        drawSketchLine(ctx, x, 0, x, h, rand, 1.5, 22);
    }
    ctx.restore();

    // Warm ochre wooden cross-beams (3 per tile) with soft shadows & hand-inked edges
    const beamCount = 3;
    const beamHeight = 64;
    for (let b = 0; b < beamCount; b++) {
        const by = (b + 0.5) * (h / beamCount) - beamHeight / 2;

        // Soft cast shadow under beam
        const shGrad = ctx.createLinearGradient(0, by + beamHeight, 0, by + beamHeight + 30);
        shGrad.addColorStop(0, 'rgba(65, 45, 28, 0.24)');
        shGrad.addColorStop(1, 'rgba(65, 45, 28, 0)');
        ctx.fillStyle = shGrad;
        ctx.fillRect(0, by + beamHeight, w, 30);

        const shGradTop = ctx.createLinearGradient(0, by, 0, by - 20);
        shGradTop.addColorStop(0, 'rgba(65, 45, 28, 0.18)');
        shGradTop.addColorStop(1, 'rgba(65, 45, 28, 0)');
        ctx.fillStyle = shGradTop;
        ctx.fillRect(0, by - 20, w, 20);

        // Beam wood wash
        const bGrad = ctx.createLinearGradient(0, by, 0, by + beamHeight);
        bGrad.addColorStop(0, '#c29c6d');
        bGrad.addColorStop(0.5, '#cfb082');
        bGrad.addColorStop(1, '#a98153');
        ctx.fillStyle = bGrad;
        ctx.fillRect(0, by, w, beamHeight);

        // Grain strokes inside beam
        ctx.strokeStyle = 'rgba(62, 42, 24, 0.25)';
        ctx.lineWidth = 1.2;
        for (let g = 0; g < 14; g++) {
            const gy = by + 6 + rand() * (beamHeight - 12);
            drawSketchLine(ctx, rand() * w * 0.2, gy, w * (0.75 + rand() * 0.25), gy + (rand() - 0.5) * 5, rand, 1.3, 16);
        }

        // Bold hand-inked beam edges
        ctx.strokeStyle = 'rgba(48, 34, 22, 0.72)';
        ctx.lineWidth = 3.0;
        drawSketchLine(ctx, 0, by, w, by, rand, 1.4, 26);
        drawSketchLine(ctx, 0, by + beamHeight, w, by + beamHeight, rand, 1.4, 26);
    }

    // Side cornice edges where ceiling meets walls
    ctx.strokeStyle = 'rgba(52, 36, 22, 0.58)';
    ctx.lineWidth = 4;
    drawSketchLine(ctx, 6, 0, 6, h, rand, 1.5, 26);
    drawSketchLine(ctx, w - 6, 0, w - 6, h, rand, 1.5, 26);

    paintFinePlaster(ctx, w, h, rand, 5000);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;

    _cache.ceiling = tex;
    return tex;
}

/**
 * Floor — Smooth Warm Honey-Oak Wood Planks Running Lengthwise Along Corridor (Z-axis)
 */
export function getArchitecturalFloorTexture() {
    if (_cache.floor) return _cache.floor;

    const w = 1024;
    const h = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const rand = mulberry32(705);

    const plankCols = 14;
    const colW = w / plankCols;
    const tones = [
        ['#d7a265', '#c88f50'],
        ['#dfae72', '#cf985a'],
        ['#cc9253', '#ba7e41'],
        ['#e3b57c', '#d39f61'],
        ['#d2995b', '#c18548'],
    ];

    for (let c = 0; c < plankCols; c++) {
        const x = c * colW;
        // Stagger joints cleanly between adjacent plank columns
        let y = -Math.floor(rand() * 340);
        while (y < h) {
            const pLen = 280 + Math.floor(rand() * 240);
            const [t1, t2] = tones[Math.floor(rand() * tones.length)];

            const g = ctx.createLinearGradient(x, y, x + colW, y + pLen);
            g.addColorStop(0.0, t1);
            g.addColorStop(0.55, t2);
            g.addColorStop(1.0, t1);
            ctx.fillStyle = g;
            ctx.fillRect(x, y, colW, pLen);

            // Subtle lengthwise wood grain streaks
            for (let s = 0; s < 16; s++) {
                const gx = x + 4 + rand() * (colW - 8);
                ctx.strokeStyle = rand() > 0.35
                    ? `rgba(110, 62, 24, ${0.06 + rand() * 0.11})`
                    : `rgba(255, 232, 192, ${0.08 + rand() * 0.08})`;
                ctx.lineWidth = 0.8 + rand() * 1.4;
                ctx.beginPath();
                ctx.moveTo(gx, y);
                ctx.bezierCurveTo(
                    gx + (rand() - 0.5) * 8, y + pLen * 0.33,
                    gx + (rand() - 0.5) * 8, y + pLen * 0.66,
                    gx + (rand() - 0.5) * 5, y + pLen
                );
                ctx.stroke();
            }

            // Crisp thin plank end joint
            ctx.fillStyle = 'rgba(84, 48, 18, 0.42)';
            ctx.fillRect(x, y, colW, 2);

            y += pLen;
        }

        // Crisp thin vertical plank seam
        ctx.fillStyle = 'rgba(78, 45, 18, 0.48)';
        ctx.fillRect(x, 0, 2, h);
    }

    // Soft satin sheen down the center of the corridor reflecting the overhead ceiling lights
    const sheen = ctx.createLinearGradient(0, 0, w, 0);
    sheen.addColorStop(0.0, 'rgba(65, 36, 12, 0.16)');
    sheen.addColorStop(0.2, 'rgba(255, 244, 215, 0.0)');
    sheen.addColorStop(0.5, 'rgba(255, 246, 222, 0.24)');
    sheen.addColorStop(0.8, 'rgba(255, 244, 215, 0.0)');
    sheen.addColorStop(1.0, 'rgba(65, 36, 12, 0.16)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;

    _cache.floor = tex;
    return tex;
}

/**
 * Architectural Wooden Door Texture (matches reference photo: honey-oak with recessed panels
 * and optional frosted warm-white glass window for PROJECTS).
 */
export function getArchitecturalDoorTexture(variant = 'solid') {
    const key = `door_${variant}`;
    if (_cache[key]) return _cache[key];

    const w = 512;
    const h = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const rand = mulberry32(variant === 'glass' ? 801 : 802);

    // Rich honey-oak door body
    const bg = ctx.createLinearGradient(0, 0, w, 0);
    bg.addColorStop(0.0, '#965c2b');
    bg.addColorStop(0.2, '#b87a42');
    bg.addColorStop(0.5, '#c2844b');
    bg.addColorStop(0.8, '#b0723b');
    bg.addColorStop(1.0, '#895124');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Vertical wood grain streaks
    for (let i = 0; i < 120; i++) {
        const x = rand() * w;
        ctx.strokeStyle = rand() > 0.3
            ? `rgba(68, 36, 12, ${0.06 + rand() * 0.1})`
            : `rgba(242, 198, 138, ${0.06 + rand() * 0.08})`;
        ctx.lineWidth = 1 + rand() * 2;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + (rand() - 0.5) * 12, h);
        ctx.stroke();
    }

    // Outer door border frame
    ctx.strokeStyle = 'rgba(54, 28, 10, 0.72)';
    ctx.lineWidth = 16;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    // Helper for clean beveled wood panel
    const drawPanel = (px, py, pw, ph) => {
        ctx.fillStyle = 'rgba(58, 30, 10, 0.24)';
        ctx.fillRect(px, py, pw, ph);
        ctx.lineWidth = 7;
        ctx.strokeStyle = 'rgba(62, 32, 10, 0.65)';
        ctx.beginPath();
        ctx.moveTo(px + pw, py);
        ctx.lineTo(px, py);
        ctx.lineTo(px, py + ph);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(240, 196, 136, 0.5)';
        ctx.beginPath();
        ctx.moveTo(px + pw, py);
        ctx.lineTo(px + pw, py + ph);
        ctx.lineTo(px, py + ph);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(72, 38, 12, 0.48)';
        ctx.lineWidth = 3;
        ctx.strokeRect(px + 22, py + 22, pw - 44, ph - 44);
    };

    if (variant === 'glass') {
        // Upper frosted warm-white glass window (just like PROJECTS door in reference!)
        const gx = 104, gy = 108, gw = w - 208, gh = 400;
        ctx.fillStyle = 'rgba(62, 32, 10, 0.65)';
        ctx.fillRect(gx - 12, gy - 12, gw + 24, gh + 24);
        const glass = ctx.createLinearGradient(gx, gy, gx + gw, gy + gh);
        glass.addColorStop(0.0, '#fffdf6');
        glass.addColorStop(0.45, '#f6eedb');
        glass.addColorStop(1.0, '#e8dbc2');
        ctx.fillStyle = glass;
        ctx.fillRect(gx, gy, gw, gh);
        // Subtle window sheen stripe
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.beginPath();
        ctx.moveTo(gx + 36, gy);
        ctx.lineTo(gx + 100, gy);
        ctx.lineTo(gx + 20, gy + gh);
        ctx.lineTo(gx, gy + gh);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(92, 52, 20, 0.72)';
        ctx.lineWidth = 6;
        ctx.strokeRect(gx, gy, gw, gh);
    } else {
        // Upper recessed solid wood panel
        drawPanel(92, 104, w - 184, 396);
    }

    // Lower recessed solid wood panel
    drawPanel(92, 566, w - 184, 344);

    // Subtle brass keyhole plate below handle area
    ctx.fillStyle = '#c89b4f';
    ctx.strokeStyle = '#5c3c12';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(w - 58, 574, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;

    _cache[key] = tex;
    return tex;
}

/**
 * Crisp Modern Overhead Room Sign Plaque (white backlit sign with sleek navy border)
 * Matches the "PROJECTS" sign in the reference image.
 */
export function getArchitecturalSignTexture(text) {
    const key = `sign_${text}`;
    if (_cache[key]) return _cache[key];

    const w = 1024;
    const h = 320;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, w, h);

    // Outer sleek navy frame
    ctx.fillStyle = '#1d3657';
    ctx.beginPath();
    ctx.roundRect(14, 14, w - 28, h - 28, 18);
    ctx.fill();

    // Inner bright warm-white backlit panel
    const panelGrad = ctx.createLinearGradient(0, 26, 0, h - 26);
    panelGrad.addColorStop(0.0, '#ffffff');
    panelGrad.addColorStop(0.5, '#fbf8f2');
    panelGrad.addColorStop(1.0, '#f0e9db');
    ctx.fillStyle = panelGrad;
    ctx.beginPath();
    ctx.roundRect(28, 28, w - 56, h - 56, 10);
    ctx.fill();

    // Subtle thin navy inner accent line
    ctx.strokeStyle = 'rgba(29, 54, 87, 0.16)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(38, 38, w - 76, h - 76, 6);
    ctx.stroke();

    // Bold condensed architectural uppercase lettering
    const len = Math.max(text.length, 1);
    const fontSize = Math.min(138, Math.floor(820 / (len * 0.68)));
    ctx.fillStyle = '#1b3352';
    ctx.font = `800 ${fontSize}px "Inter", "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.toUpperCase(), w / 2, h / 2 + 4);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;

    _cache[key] = tex;
    return tex;
}
