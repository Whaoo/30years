// « À la queue leu leu » : tout ce qui se dessine une fois, hors écran. La boucle de jeu ne fait que des drawImage
// (et quelques traits pour les effets) : les manchots dans toutes leurs poses (5 tenues × 2 sens, préparés à la demande),
// le terrain du niveau au pixel (ImageData : seules les zones creusées ou bâties sont repeintes, `paint`),
// la grotte, la trappe, l'arche de l'éclat, les halos et les icônes des rôles.
import { drawPenguin, roundRect, TAU } from '../draw';
import { AIR, BELT_L, BELT_R, BRICK, ONE_L, ONE_R, ROCK, SNOW, THIN, WATER } from './engine';

function mk(w, h, res = 2) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w * res));
    c.height = Math.max(1, Math.ceil(h * res));
    const ctx = c.getContext('2d');
    ctx.scale(res, res);
    c.w = w;
    c.h = h;
    return { c, ctx };
}

// bruit fixe par pixel (le même grain à chaque dessin)
function noise(a, b) {
    let h = (Math.imul(a + 11, 374761393) + Math.imul(b + 7, 668265263)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ------------------------------------------------------------------ les manchots
// Sprite : 16 × 22 px du monde, pieds en (8, 19). Résolution : 5 px de sprite par pixel du monde.
export const SPR = { w: 16, h: 22, ax: 8, ay: 19, res: 5 };
export const PALETTES = [
    { scarf: '#e94b4b', hat: '#3b82f6' },
    { scarf: '#ffb627', hat: '#e94b4b' },
    { scarf: '#3fbf7f', hat: '#ffd23f' },
    { scarf: '#b06ee8', hat: '#40c4ff' },
    { scarf: '#ff7aa8', hat: '#2e9d6b' }
];

function shovel(ctx, up) {
    const o = up ? -1.6 : 0;
    ctx.strokeStyle = '#9a6a3c';
    ctx.lineWidth = 0.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(11.6, 8.5 + o);
    ctx.lineTo(10, 17.2 + o);
    ctx.stroke();
    ctx.fillStyle = '#c9d3e3';
    ctx.beginPath();
    ctx.moveTo(8.4, 17 + o);
    ctx.lineTo(11.8, 17.4 + o);
    ctx.lineTo(11.2, 20.6 + o);
    ctx.lineTo(9, 20.6 + o);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7d889c';
    ctx.lineWidth = 0.35;
    ctx.stroke();
}
function pick(ctx, ax, ay, bx, by) {
    ctx.strokeStyle = '#9a6a3c';
    ctx.lineWidth = 0.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    // fer de la pioche, perpendiculaire au manche
    const dx = bx - ax;
    const dy = by - ay;
    const l = Math.hypot(dx, dy);
    const nx = -dy / l;
    const ny = dx / l;
    ctx.strokeStyle = '#c9d3e3';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(bx - nx * 2.2 - (dx / l) * 0.6, by - ny * 2.2 - (dy / l) * 0.6);
    ctx.quadraticCurveTo(bx + (dx / l) * 0.7, by + (dy / l) * 0.7, bx + nx * 2.2 - (dx / l) * 0.6, by + ny * 2.2 - (dy / l) * 0.6);
    ctx.stroke();
}
function iceCube(ctx, x, y, s = 2.6) {
    ctx.fillStyle = '#9fdcf6';
    ctx.fillRect(x, y, s, s);
    ctx.fillStyle = '#e2f7ff';
    ctx.fillRect(x, y, s, s * 0.3);
    ctx.strokeStyle = '#4f9fcc';
    ctx.lineWidth = 0.3;
    ctx.strokeRect(x, y, s, s);
}

// Les poses : [options de drawPenguin, décor avant, décor après, décalage vertical]
const POSES = {
    walk0: { o: { rotate: -0.09, flip: -0.55 } },
    walk1: { o: { rotate: 0.09, flip: -0.15 } },
    fall: { o: { mood: 'surprised', flip: -1.9 }, dy: 0 },
    glide: { o: { mood: 'happy', flip: -2.3 }, before: 'canopy' },
    halte: { o: { flip: -2.6, look: 0 }, after: 'sign' },
    build0: { o: { flip: -0.9 }, after: 'cube0' },
    build1: { o: { flip: -0.4, rotate: 0.08 }, after: 'cube1' },
    pelle0: { o: { flip: -1.1, rotate: 0.1 }, after: 'shovel1' },
    pelle1: { o: { flip: -0.5, rotate: 0.16 }, after: 'shovel0' },
    pioche0: { o: { flip: -2.2, rotate: -0.06 }, after: 'pickUp' },
    pioche1: { o: { flip: -0.6, rotate: 0.12 }, after: 'pickFwd' },
    tobo0: { o: { flip: -2.2, rotate: 0.02 }, after: 'pickUp' },
    tobo1: { o: { flip: -0.3, rotate: 0.22 }, after: 'pickDown' },
    climb0: { o: { flip: -2.4, rotate: -0.28 } },
    climb1: { o: { flip: -1.6, rotate: -0.22 } },
    shrug: { o: { flip: -1.2, mood: 'normal', look: -1.5 } },
    exit0: { o: { mood: 'happy', flip: -2.2 } },
    exit1: { o: { mood: 'happy', flip: -1.4 } },
    dazed: { o: { mood: 'dizzy', flip: -0.2, rotate: 0.55 }, dy: 1.2 },
    wave0: { o: { mood: 'happy', flip: -2.6 } },
    wave1: { o: { mood: 'happy', flip: -1.8 } }
};

function decor(ctx, kind, pal) {
    if (kind === 'canopy') {
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 0.3;
        ctx.beginPath();
        ctx.moveTo(1.6, 4.2);
        ctx.lineTo(5, 11.5);
        ctx.moveTo(14.4, 4.2);
        ctx.lineTo(11, 11.5);
        ctx.stroke();
        ctx.fillStyle = pal.scarf;
        ctx.beginPath();
        ctx.moveTo(1, 4.6);
        ctx.quadraticCurveTo(8, -3.4, 15, 4.6);
        ctx.quadraticCurveTo(8, 2.2, 1, 4.6);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        for (let k = 0; k < 3; k++) ctx.fillRect(4 + k * 3, 1.2 + (k === 1 ? -0.8 : 0), 0.7, 1.6);
    } else if (kind === 'sign') {
        ctx.strokeStyle = '#8a8f9e';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(12.6, 12);
        ctx.lineTo(12.6, 5.4);
        ctx.stroke();
        ctx.fillStyle = '#e8384f';
        ctx.beginPath();
        ctx.arc(12.6, 3.6, 2.4, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 0.45;
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.fillRect(11.1, 3.15, 3, 0.9);
    } else if (kind === 'cube0') iceCube(ctx, 11.2, 13.4);
    else if (kind === 'cube1') iceCube(ctx, 12, 16.2);
    else if (kind === 'shovel0') shovel(ctx, false);
    else if (kind === 'shovel1') shovel(ctx, true);
    else if (kind === 'pickUp') pick(ctx, 10, 13.5, 12.6, 6.6);
    else if (kind === 'pickFwd') pick(ctx, 10, 13.5, 15.2, 12.6);
    else if (kind === 'pickDown') pick(ctx, 10, 13.5, 14.4, 18.2);
}

function paintPose(pose, pal) {
    const P = POSES[pose];
    const { c, ctx } = mk(SPR.w, SPR.h, SPR.res);
    if (P.before) decor(ctx, P.before, pal);
    drawPenguin(ctx, SPR.ax, SPR.ay + 0.2 + (P.dy || 0), 12.6, { scarf: pal.scarf, hatColor: pal.hat, ...P.o });
    if (P.after) decor(ctx, P.after, pal);
    return c;
}
function flipped(src) {
    const c = document.createElement('canvas');
    c.width = src.width;
    c.height = src.height;
    const ctx = c.getContext('2d');
    ctx.translate(c.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(src, 0, 0);
    return c;
}
// get(palette, pose, facing) : préparé à la première demande, puis gardé
export function makePenguins() {
    const cache = new Map();
    const get = (pal, pose, facing) => {
        const key = `${pal}|${pose}|${facing}`;
        let c = cache.get(key);
        if (!c) {
            if (facing < 0) c = flipped(get(pal, pose, 1));
            else c = paintPose(pose, PALETTES[pal % PALETTES.length]);
            cache.set(key, c);
        }
        return c;
    };
    // tout de suite les poses de marche et de chute (les plus fréquentes)
    for (let p = 0; p < PALETTES.length; p++) ['walk0', 'walk1', 'fall'].forEach((k) => [1, -1].forEach((f) => get(p, k, f)));
    return get;
}

// ------------------------------------------------------------------ le terrain, au pixel
const C = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const SNOW_TOP = C('#ffffff');
const SNOW_2 = C('#f1f7fd');
const SNOW_B = C('#dfeaf6');
const SNOW_D = C('#cfdff0');
const SNOW_SIDE = C('#c3d6ea');
const ROCK_TOP = C('#8494b6');
const ROCK_B = C('#4d5b7c');
const ROCK_D = C('#3d4865');
const BRICK_T = C('#dff6ff');
const BRICK_B = C('#93d5f2');
const BRICK_BOT = C('#5aa6d2');
const THIN_A = C('#d6f3fd');
const THIN_B = C('#a9def3');
const WATER_T = C('#a6ddff');
const WATER_A = C('#3f8fd8');
const WATER_D = C('#245e9e');
const ONE_A = C('#79bfd6');
const ONE_D = C('#3d88a8');
const ONE_T = C('#c5ecf7');
const BELT_A = C('#2f3852');
const BELT_S = C('#4a5574');

// le terrain d'un monde : un canvas de W × H px (1 px par pixel du monde), dessiné agrandi sans lissage
export function makeTerrain(w) {
    const c = document.createElement('canvas');
    c.width = w.W;
    c.height = w.H;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(w.W, w.H);
    const d = img.data;
    const W = w.W;
    const H = w.H;
    const m = w.m;
    const t = (x, y) => (x < 0 || x >= W || y < 0 || y >= H ? -1 : m[y * W + x]);
    const airLike = (v) => v === AIR || v === WATER || v === -1;
    function color(x, y, v) {
        const n = noise(x, y);
        if (v === SNOW) {
            let up = 0;
            while (up < 6 && !airLike(t(x, y - up - 1))) up++;
            let base = up === 0 ? SNOW_TOP : up === 1 ? SNOW_2 : up < 5 ? SNOW_B : SNOW_D;
            if (up > 0 && (airLike(t(x - 1, y)) || airLike(t(x + 1, y)))) base = SNOW_SIDE;
            if (up > 1 && airLike(t(x, y + 1))) base = SNOW_SIDE;
            const k = up > 1 ? (n - 0.5) * 10 : 0;
            if (up > 2 && n > 0.985) return [255, 255, 255];
            return [base[0] + k, base[1] + k, base[2] + k];
        }
        if (v === ROCK) {
            const top = airLike(t(x, y - 1));
            const base = top ? ROCK_TOP : airLike(t(x, y - 2)) ? ROCK_B : ROCK_D;
            const streak = noise(x >> 2, (y + (x >> 3)) >> 1) > 0.82 ? -10 : 0;
            const k = (n - 0.5) * 16 + streak;
            return [base[0] + k, base[1] + k, base[2] + k];
        }
        if (v === BRICK) {
            if (airLike(t(x, y - 1))) return BRICK_T;
            if (airLike(t(x, y + 1))) return BRICK_BOT;
            return BRICK_B;
        }
        if (v === THIN) {
            if (airLike(t(x, y - 1))) return [240, 252, 255];
            return (x + y) % 5 < 2 ? THIN_B : THIN_A;
        }
        if (v === WATER) {
            let up = 0;
            while (up < 10 && t(x, y - up - 1) === WATER) up++;
            if (up === 0) return WATER_T;
            const k = Math.min(1, up / 10);
            return [WATER_A[0] + (WATER_D[0] - WATER_A[0]) * k, WATER_A[1] + (WATER_D[1] - WATER_A[1]) * k, WATER_A[2] + (WATER_D[2] - WATER_A[2]) * k];
        }
        if (v === ONE_L || v === ONE_R) {
            if (airLike(t(x, y - 1))) return ONE_T;
            const yy = Math.abs((y % 8) - 4);
            const ch = v === ONE_R ? (((x - yy) % 8) + 8) % 8 : (((x + yy) % 8) + 8) % 8;
            return ch < 2 ? ONE_D : ONE_A;
        }
        if (v === BELT_L || v === BELT_R) return airLike(t(x, y - 1)) ? BELT_S : BELT_A;
        return null;
    }
    function paint(x0 = 0, y0 = 0, x1 = W - 1, y1 = H - 1) {
        x0 = Math.max(0, x0);
        y0 = Math.max(0, y0);
        x1 = Math.min(W - 1, x1);
        y1 = Math.min(H - 1, y1);
        if (x1 < x0 || y1 < y0) return;
        for (let y = y0; y <= y1; y++) {
            for (let x = x0; x <= x1; x++) {
                const k = (y * W + x) * 4;
                const v = m[y * W + x];
                const col = v === AIR ? null : color(x, y, v);
                if (!col) {
                    d[k + 3] = 0;
                    continue;
                }
                d[k] = col[0];
                d[k + 1] = col[1];
                d[k + 2] = col[2];
                d[k + 3] = v === WATER ? 225 : 255;
            }
        }
        ctx.putImageData(img, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    }
    paint();
    // zone modifiée par le moteur : on repeint autour (l'ombrage dépend des voisins : 7 px au-dessus et en dessous)
    const patch = (r) => paint(r.x0 - 2, r.y0 - 2, r.x1 + 2, r.y1 + 7);
    return { c, paint, patch };
}

// stalactites de glace sous la roche (la roche ne change jamais) : un calque peint une fois par niveau, 4 px par pixel du monde
export function makeIcicles(w) {
    const R = 4;
    const { c, ctx } = mk(w.W, w.H, R);
    const m = w.m;
    const at = (x, y) => (x < 0 || x >= w.W || y < 0 || y >= w.H ? -1 : m[y * w.W + x]);
    for (let y = 1; y < w.H - 6; y++) {
        for (let x = 1; x < w.W - 1; x++) {
            if (at(x, y) !== ROCK || at(x, y + 1) !== AIR) continue;
            const n = noise(x * 3, y * 5);
            if (n > 0.1) continue;
            let room = 0;
            while (room < 12 && at(x, y + 1 + room) === AIR) room++;
            if (room < 6) continue;
            const len = Math.min(room - 3, 2 + noise(x, y) * 5);
            const half = 0.7 + noise(y, x) * 0.6;
            ctx.fillStyle = 'rgba(205,236,255,0.85)';
            ctx.beginPath();
            ctx.moveTo(x + 0.5 - half, y + 1);
            ctx.lineTo(x + 0.5 + half, y + 1);
            ctx.lineTo(x + 0.5, y + 1 + len);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.9)';
            ctx.fillRect(x + 0.5 - half * 0.5, y + 1, half * 0.45, len * 0.55);
        }
    }
    return c;
}

// ------------------------------------------------------------------ décors
// la grotte (fond), à la taille de l'écran
export function makeCave(W, H) {
    const { c, ctx } = mk(W, H, 1);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0b1430');
    g.addColorStop(0.55, '#10234a');
    g.addColorStop(1, '#0a1834');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // piliers de glace lointains
    for (let i = 0; i < 14; i++) {
        const x = noise(i, 3) * W;
        const w = 18 + noise(i, 4) * 40;
        ctx.fillStyle = `rgba(120,180,230,${0.04 + noise(i, 5) * 0.05})`;
        ctx.beginPath();
        ctx.moveTo(x - w / 2, 0);
        ctx.lineTo(x + w / 2, 0);
        ctx.lineTo(x + w * 0.12, H * (0.35 + noise(i, 6) * 0.5));
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x - w * 0.6 + 30, H);
        ctx.lineTo(x + w * 0.6 + 30, H);
        ctx.lineTo(x + 30, H * (0.55 + noise(i, 7) * 0.35));
        ctx.closePath();
        ctx.fill();
    }
    // lueurs
    [[0.2, 0.3, '120,200,255'], [0.75, 0.55, '160,140,255'], [0.5, 0.85, '90,220,220']].forEach(([fx, fy, rgb]) => {
        const r = Math.max(W, H) * 0.35;
        const gl = ctx.createRadialGradient(fx * W, fy * H, 0, fx * W, fy * H, r);
        gl.addColorStop(0, `rgba(${rgb},0.12)`);
        gl.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = gl;
        ctx.fillRect(0, 0, W, H);
    });
    // cristaux scintillants
    for (let i = 0; i < 90; i++) {
        ctx.fillStyle = `rgba(220,240,255,${0.15 + noise(i, 9) * 0.4})`;
        const s = 0.8 + noise(i, 10) * 1.6;
        ctx.fillRect(noise(i, 11) * W, noise(i, 12) * H, s, s);
    }
    return c;
}

// halo (dégradé préparé une fois) : couleur 'r,g,b'
export function makeHalo(rgb, a = 0.75) {
    const { c, ctx } = mk(64, 64, 1);
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(0.45, `rgba(${rgb},${a / 3})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return c;
}

// un éclat de l'Étoile
export function makeShard() {
    const { c, ctx } = mk(28, 36, 3);
    const pts = [[14, 1], [22, 11], [19, 33], [9, 35], [5, 13]];
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    const g = ctx.createLinearGradient(5, 0, 23, 35);
    g.addColorStop(0, '#fff6c8');
    g.addColorStop(0.5, '#ffd23f');
    g.addColorStop(1, '#7fd4ff');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.moveTo(14, 1);
    ctx.lineTo(12, 20);
    ctx.lineTo(5, 13);
    ctx.closePath();
    ctx.fill();
    return c;
}

// la trappe : un dôme de neige suspendu, deux volets de bois. Taille 20 × 12 px du monde, ancre en bas au milieu.
export const HATCH = { w: 20, h: 12 };
export function makeHatch(open) {
    const { c, ctx } = mk(HATCH.w, HATCH.h, 5);
    ctx.fillStyle = '#e8f2fb';
    ctx.beginPath();
    ctx.moveTo(0.5, 9);
    ctx.quadraticCurveTo(1, 0.5, 10, 0.5);
    ctx.quadraticCurveTo(19, 0.5, 19.5, 9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#a9c4dc';
    ctx.lineWidth = 0.35;
    for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.moveTo(2 + k * 0.4, 3 + k * 2.2);
        ctx.lineTo(18 - k * 0.4, 3 + k * 2.2);
        ctx.stroke();
    }
    for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.moveTo(4 + k * 4, 1 + (k % 2) * 2.2);
        ctx.lineTo(4 + k * 4, 3 + (k % 2) * 2.2);
        ctx.stroke();
    }
    ctx.fillStyle = '#c6d9ea';
    ctx.fillRect(0.5, 8.4, 19, 1.4);
    // l'ouverture
    ctx.fillStyle = '#16213d';
    ctx.fillRect(5, 8.6, 10, 1.2);
    ctx.fillStyle = '#9a6a3c';
    if (!open) {
        ctx.fillRect(5, 8.3, 4.9, 1.5);
        ctx.fillRect(10.1, 8.3, 4.9, 1.5);
        ctx.fillStyle = '#c99a62';
        ctx.fillRect(9.4, 8.6, 1.2, 0.9);
    } else {
        ctx.save();
        ctx.translate(5, 9.5);
        ctx.rotate(1.25);
        ctx.fillRect(0, -0.7, 2.6, 1.4);
        ctx.restore();
        ctx.save();
        ctx.translate(15, 9.5);
        ctx.rotate(Math.PI - 1.25);
        ctx.fillRect(0, -0.7, 2.6, 1.4);
        ctx.restore();
    }
    // un flocon peint
    ctx.strokeStyle = '#7fb7e6';
    ctx.lineWidth = 0.4;
    for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(10 - Math.cos(a) * 2, 4.6 - Math.sin(a) * 2);
        ctx.lineTo(10 + Math.cos(a) * 2, 4.6 + Math.sin(a) * 2);
        ctx.stroke();
    }
    return c;
}

// l'arche de l'éclat (la sortie) : 26 × 24 px du monde, ancre en bas au milieu ; le soir, l'éclat brille au sommet
export const ARCH = { w: 26, h: 24 };
export function makeArch(final) {
    const { c, ctx } = mk(ARCH.w, ARCH.h, 5);
    const cx = ARCH.w / 2;
    // l'intérieur éclairé
    const g = ctx.createLinearGradient(0, 12, 0, 24);
    g.addColorStop(0, '#ffe8a3');
    g.addColorStop(1, '#ffb347');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx - 5, 24);
    ctx.lineTo(cx - 5, 15);
    ctx.quadraticCurveTo(cx, 9, cx + 5, 15);
    ctx.lineTo(cx + 5, 24);
    ctx.closePath();
    ctx.fill();
    // les blocs de glace de l'arche
    ctx.fillStyle = '#cbeaff';
    ctx.strokeStyle = '#7fb7e6';
    ctx.lineWidth = 0.35;
    const blocks = 9;
    for (let k = 0; k < blocks; k++) {
        const a0 = Math.PI + (k / blocks) * Math.PI;
        const a1 = Math.PI + ((k + 1) / blocks) * Math.PI;
        ctx.beginPath();
        ctx.arc(cx, 17, 10.5, a0, a1);
        ctx.arc(cx, 17, 5.4, a1, a0, true);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }
    ctx.fillRect(cx - 10.5, 17, 5.1, 7);
    ctx.strokeRect(cx - 10.5, 17, 5.1, 3.5);
    ctx.strokeRect(cx - 10.5, 20.5, 5.1, 3.5);
    ctx.fillRect(cx + 5.4, 17, 5.1, 7);
    ctx.strokeRect(cx + 5.4, 17, 5.1, 3.5);
    ctx.strokeRect(cx + 5.4, 20.5, 5.1, 3.5);
    // reflets
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(cx - 9.6, 17.6, 1, 2.2);
    ctx.fillRect(cx - 6.5, 8.2, 2, 0.7);
    // l'étoile du sommet
    const sy = final ? 3.4 : 4.2;
    const r = final ? 3.2 : 2.3;
    ctx.fillStyle = final ? '#ffd23f' : '#ffe27a';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rr = i % 2 ? r * 0.45 : r;
        ctx.lineTo(cx + Math.cos(a) * rr, sy + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 0.3;
    ctx.stroke();
    return c;
}

// ------------------------------------------------------------------ icônes (barre des rôles, compteurs)
function iconCanvas() {
    return mk(32, 32, 3);
}
export function makeRoleIcon(role) {
    const { c, ctx } = iconCanvas();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (role === 'halte') {
        ctx.fillStyle = '#e8384f';
        ctx.beginPath();
        ctx.arc(16, 16, 12, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#fff';
        roundRect(ctx, 8, 13.5, 16, 5, 1.5);
        ctx.fill();
    } else if (role === 'escalier') {
        for (let k = 0; k < 4; k++) {
            ctx.fillStyle = '#93d5f2';
            ctx.fillRect(4 + k * 6, 24 - k * 5, 7, 4.5);
            ctx.fillStyle = '#e2f7ff';
            ctx.fillRect(4 + k * 6, 24 - k * 5, 7, 1.4);
        }
        ctx.strokeStyle = '#3f86b8';
        ctx.lineWidth = 1;
        for (let k = 0; k < 4; k++) ctx.strokeRect(4 + k * 6, 24 - k * 5, 7, 4.5);
    } else if (role === 'pelle') {
        ctx.strokeStyle = '#b07a46';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(16, 3);
        ctx.lineTo(16, 17);
        ctx.stroke();
        ctx.fillStyle = '#d5deeb';
        ctx.beginPath();
        ctx.moveTo(9, 16);
        ctx.lineTo(23, 16);
        ctx.lineTo(21, 27);
        ctx.quadraticCurveTo(16, 31, 11, 27);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#7d889c';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#ffd36e';
        ctx.beginPath();
        ctx.moveTo(26, 20);
        ctx.lineTo(31, 20);
        ctx.lineTo(28.5, 25);
        ctx.closePath();
        ctx.fill();
    } else if (role === 'pioche' || role === 'toboggan') {
        ctx.save();
        if (role === 'toboggan') {
            ctx.translate(16, 16);
            ctx.rotate(0.6);
            ctx.translate(-16, -16);
        }
        ctx.strokeStyle = '#b07a46';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(4, 26);
        ctx.lineTo(22, 10);
        ctx.stroke();
        ctx.strokeStyle = '#d5deeb';
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        ctx.moveTo(13, 4);
        ctx.quadraticCurveTo(25, 6, 29, 18);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#ffd36e';
        ctx.beginPath();
        if (role === 'pioche') {
            ctx.moveTo(24, 25);
            ctx.lineTo(31, 28.5);
            ctx.lineTo(24, 32);
        } else {
            ctx.moveTo(22, 31);
            ctx.lineTo(31, 31);
            ctx.lineTo(31, 22);
        }
        ctx.closePath();
        ctx.fill();
    } else if (role === 'crampons') {
        ctx.fillStyle = '#5b6b8f';
        roundRect(ctx, 5, 18, 22, 6, 2);
        ctx.fill();
        ctx.fillStyle = '#d5deeb';
        for (let k = 0; k < 5; k++) {
            ctx.beginPath();
            ctx.moveTo(6 + k * 4.5, 24);
            ctx.lineTo(8 + k * 4.5, 30);
            ctx.lineTo(10 + k * 4.5, 24);
            ctx.closePath();
            ctx.fill();
        }
        ctx.fillStyle = '#ff9f43';
        roundRect(ctx, 9, 8, 13, 11, 4);
        ctx.fill();
        ctx.fillStyle = '#ffd36e';
        ctx.beginPath();
        ctx.moveTo(24, 10);
        ctx.lineTo(28, 3);
        ctx.lineTo(32, 10);
        ctx.closePath();
        ctx.fill();
    } else if (role === 'planeur') {
        ctx.fillStyle = '#e94b4b';
        ctx.beginPath();
        ctx.moveTo(2, 15);
        ctx.quadraticCurveTo(16, -4, 30, 15);
        ctx.quadraticCurveTo(16, 9, 2, 15);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillRect(9, 5, 2, 5);
        ctx.fillRect(15, 3, 2, 5);
        ctx.fillRect(21, 5, 2, 5);
        ctx.strokeStyle = '#e8eef8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(3, 15);
        ctx.lineTo(13, 27);
        ctx.moveTo(29, 15);
        ctx.lineTo(19, 27);
        ctx.stroke();
        ctx.fillStyle = '#1d2542';
        ctx.beginPath();
        ctx.arc(16, 27, 4, 0, TAU);
        ctx.fill();
    }
    return c;
}

// petites icônes des compteurs : trappe, arche, igloo (rentrés au chaud)
export function makeCounterIcon(kind) {
    const { c, ctx } = iconCanvas();
    if (kind === 'trappe') {
        ctx.fillStyle = '#e8f2fb';
        ctx.beginPath();
        ctx.moveTo(3, 20);
        ctx.quadraticCurveTo(4, 5, 16, 5);
        ctx.quadraticCurveTo(28, 5, 29, 20);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#9a6a3c';
        ctx.fillRect(9, 19, 14, 4);
        ctx.fillStyle = '#ffd36e';
        ctx.beginPath();
        ctx.moveTo(12, 25);
        ctx.lineTo(20, 25);
        ctx.lineTo(16, 31);
        ctx.closePath();
        ctx.fill();
    } else if (kind === 'arche') {
        ctx.fillStyle = '#ffd36e';
        ctx.beginPath();
        ctx.moveTo(10, 30);
        ctx.lineTo(10, 18);
        ctx.quadraticCurveTo(16, 10, 22, 18);
        ctx.lineTo(22, 30);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#cbeaff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(16, 20, 9, Math.PI, 0);
        ctx.lineTo(25, 30);
        ctx.moveTo(7, 20);
        ctx.lineTo(7, 30);
        ctx.stroke();
        ctx.fillStyle = '#ffe27a';
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / 5;
            const rr = i % 2 ? 2 : 4.5;
            ctx.lineTo(16 + Math.cos(a) * rr, 5 + Math.sin(a) * rr);
        }
        ctx.closePath();
        ctx.fill();
    } else if (kind === 'igloo') {
        ctx.fillStyle = '#e8f2fb';
        ctx.beginPath();
        ctx.moveTo(2, 28);
        ctx.quadraticCurveTo(2, 8, 16, 8);
        ctx.quadraticCurveTo(30, 8, 30, 28);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#a9c4dc';
        ctx.lineWidth = 1;
        [15, 21].forEach((y) => {
            ctx.beginPath();
            ctx.moveTo(4, y);
            ctx.lineTo(28, y);
            ctx.stroke();
        });
        ctx.fillStyle = '#ffb347';
        ctx.beginPath();
        ctx.moveTo(12, 28);
        ctx.lineTo(12, 22);
        ctx.quadraticCurveTo(16, 17, 20, 22);
        ctx.lineTo(20, 28);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath();
        ctx.moveTo(21, 6);
        ctx.quadraticCurveTo(25, 2, 23, -1);
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.stroke();
    }
    return c;
}
