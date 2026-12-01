import { TAU, circle, drawPenguin, ellipse, roundRect } from '../draw';
import { KINDS } from './rules.js';

// Dessins de la Tour des bonshommes. Tout est peint UNE fois dans des canvas hors écran (2× la taille, pour rester net)
// puis recopié à chaque image : boules (tête / corps), glaçon, chapeaux, écharpes, carotte, paliers, pingouins,
// mouette, éclat, et les décors qui défilent en montant (jardin, toits, clocher, nuages, aurore).
// Un « sprite » : { c (canvas), w, h (taille en unités du monde), ax, ay (point d'ancrage : le pied de l'objet) }.

const RES = 2;
export const HAT_COLS = ['#e94b4b', '#2f9e6b', '#f2b630', '#7a5cc7'];
export const SCARF_COLS = [['#e94b4b', '#ff8a8a'], ['#3aa0e0', '#8fd0ff'], ['#f29a2e', '#ffd08a'], ['#9b59d0', '#cfa6f2']];

function off(w, h, res = RES) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * res));
    c.height = Math.max(1, Math.round(h * res));
    const ctx = c.getContext('2d');
    ctx.scale(res, res);
    return [c, ctx];
}

// petit générateur déterministe pour le décor (il ne dépend pas de la graine du jour)
function prng(seed) {
    let s = seed >>> 0 || 1;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function drawSpr(ctx, spr, x, alt, scale = 1) {
    if (scale === 1) ctx.drawImage(spr.c, x - spr.ax, -alt - spr.ay, spr.w, spr.h);
    else ctx.drawImage(spr.c, x - spr.ax * scale, -alt - spr.ay * scale, spr.w * scale, spr.h * scale);
}

// ---------------------------------------------------------------- boules, glaçon, chapeau, accessoires
function ballPath(ctx, w, h) {
    // « boule tassée » : super-ellipse, côtés ronds et dessus un peu plat
    const a = w / 2;
    const b = h / 2;
    const n = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
        const t = (i / 64) * TAU;
        const c = Math.cos(t);
        const s = Math.sin(t);
        const x = a * Math.sign(c) * Math.abs(c) ** (2 / n);
        const y = b * Math.sign(s) * Math.abs(s) ** (2 / n);
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
    }
    ctx.closePath();
}

function makeBall(type, face) {
    const { w, h } = KINDS[type];
    const pad = 6;
    const [c, x] = off(w + pad * 2, h + pad * 2);
    x.translate(w / 2 + pad, h / 2 + pad);
    // ombre de contact
    ellipse(x, 0, h / 2 + 1, w * 0.4, 3, 'rgba(60,80,120,0.18)');
    ballPath(x, w, h);
    const g = x.createRadialGradient(-w * 0.22, -h * 0.32, 2, -w * 0.05, -h * 0.05, w * 0.72);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.5, '#eef5fc');
    g.addColorStop(1, '#b4c9e2');
    x.fillStyle = g;
    x.fill();
    x.save();
    x.clip();
    const sh = x.createLinearGradient(0, h * 0.05, 0, h / 2);
    sh.addColorStop(0, 'rgba(120,150,195,0)');
    sh.addColorStop(1, 'rgba(110,140,190,0.32)');
    x.fillStyle = sh;
    x.fillRect(-w / 2, 0, w, h / 2);
    const r = prng(w * 7 + h + (face === 'head' ? 3 : 0));
    for (let i = 0; i < w * 0.45; i++) {
        const px = (r() - 0.5) * w;
        const py = (r() - 0.5) * h;
        x.fillStyle = r() < 0.6 ? 'rgba(255,255,255,0.9)' : 'rgba(140,165,200,0.35)';
        x.fillRect(px, py, 1.2, 1.2);
    }
    x.restore();
    ballPath(x, w, h);
    x.strokeStyle = 'rgba(95,125,170,0.55)';
    x.lineWidth = 1.4;
    x.stroke();
    const k = w / 84;
    if (face === 'head') {
        const ey = -h * 0.14;
        const ex = w * 0.15;
        circle(x, -ex, ey, 3.3 * k, '#1b1f33');
        circle(x, ex, ey, 3.3 * k, '#1b1f33');
        circle(x, -ex + 1, ey - 1.1, 1 * k, '#ffffff');
        circle(x, ex + 1, ey - 1.1, 1 * k, '#ffffff');
        x.globalAlpha = 0.35;
        circle(x, -w * 0.27, h * 0.06, 4.5 * k, '#ff8fa8');
        circle(x, w * 0.27, h * 0.06, 4.5 * k, '#ff8fa8');
        x.globalAlpha = 1;
        for (let i = 0; i < 5; i++) {
            const a = Math.PI * (0.25 + (i / 4) * 0.5);
            circle(x, Math.cos(a) * w * 0.13, h * 0.08 + Math.sin(a) * h * 0.22, 1.8 * k, '#1b1f33');
        }
    } else {
        circle(x, 0, -h * 0.16, 3 * k, '#1b1f33');
        circle(x, 0, h * 0.16, 3 * k, '#1b1f33');
        circle(x, 0.8, -h * 0.16 - 1, 0.9 * k, 'rgba(255,255,255,0.7)');
    }
    return { c, w: w + pad * 2, h: h + pad * 2, ax: w / 2 + pad, ay: h + pad };
}

function makeIce() {
    const { w, h } = KINDS.ice;
    const pad = 5;
    const [c, x] = off(w + pad * 2, h + pad * 2);
    x.translate(pad, pad);
    roundRect(x, 0, 0, w, h, 8);
    const g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, 'rgba(225,248,255,0.96)');
    g.addColorStop(0.5, 'rgba(160,220,245,0.92)');
    g.addColorStop(1, 'rgba(105,180,225,0.95)');
    x.fillStyle = g;
    x.fill();
    x.strokeStyle = '#5aa6d6';
    x.lineWidth = 1.6;
    x.stroke();
    x.strokeStyle = 'rgba(255,255,255,0.85)';
    x.lineWidth = 2.2;
    x.beginPath();
    x.moveTo(8, 9);
    x.lineTo(w * 0.55, 9);
    x.moveTo(8, 9);
    x.lineTo(8, h * 0.6);
    x.stroke();
    x.strokeStyle = 'rgba(70,140,190,0.45)';
    x.lineWidth = 1;
    x.beginPath();
    x.moveTo(w * 0.62, h * 0.3);
    x.lineTo(w * 0.72, h * 0.55);
    x.lineTo(w * 0.66, h * 0.8);
    x.moveTo(w * 0.72, h * 0.55);
    x.lineTo(w * 0.86, h * 0.6);
    x.stroke();
    circle(x, w * 0.3, h * 0.62, 2.4, 'rgba(255,255,255,0.7)');
    circle(x, w * 0.4, h * 0.74, 1.6, 'rgba(255,255,255,0.6)');
    return { c, w: w + pad * 2, h: h + pad * 2, ax: w / 2 + pad, ay: h + pad };
}

function makeHat(col) {
    const { w, h } = KINDS.hat;
    const brim = w + 26;
    const pad = 4;
    const [c, x] = off(brim + pad * 2, h + pad * 2);
    x.translate(pad + brim / 2, pad + h);
    roundRect(x, -brim / 2, -7, brim, 7, 3.5);
    x.fillStyle = '#1b1e2e';
    x.fill();
    x.beginPath();
    x.moveTo(-w / 2 + 3, -6);
    x.lineTo(-w / 2, -h);
    x.lineTo(w / 2, -h);
    x.lineTo(w / 2 - 3, -6);
    x.closePath();
    x.fillStyle = '#23273a';
    x.fill();
    x.fillStyle = col;
    x.fillRect(-w / 2 + 2.4, -14, w - 4.8, 7);
    x.fillStyle = 'rgba(255,255,255,0.14)';
    x.fillRect(-w / 2 + 6, -h + 3, 6, h - 18);
    roundRect(x, -w / 2, -h - 2, w, 5, 2.5);
    x.fillStyle = '#2d3249';
    x.fill();
    return { c, w: brim + pad * 2, h: h + pad * 2, ax: brim / 2 + pad, ay: h + pad };
}

function makeCarrot() {
    const L = 26;
    const [c, x] = off(L + 6, 16);
    x.translate(2, 8);
    x.beginPath();
    x.moveTo(0, -5);
    x.quadraticCurveTo(L * 0.6, -3, L, 1.5);
    x.quadraticCurveTo(L * 0.6, 4, 0, 5);
    x.closePath();
    x.fillStyle = '#ff8a2a';
    x.fill();
    x.strokeStyle = '#d0661a';
    x.lineWidth = 1;
    x.beginPath();
    for (const px of [6, 12, 18]) {
        x.moveTo(px, -3.4 + px * 0.08);
        x.lineTo(px + 1.5, -0.6 + px * 0.06);
    }
    x.stroke();
    return { c, w: L + 6, h: 16, ax: 2, ay: 8 };
}

// écharpe nouée sous la tête (une par taille de boule et par couleur)
function makeScarf(type, ci) {
    const { w } = KINDS[type];
    const [col, light] = SCARF_COLS[ci];
    const sw = w * 0.98;
    const [c, x] = off(sw + 16, 42);
    x.translate(sw / 2 + 8, 8);
    // le tour du cou
    x.beginPath();
    x.moveTo(-sw / 2, 0);
    x.quadraticCurveTo(0, 9, sw / 2, 0);
    x.lineTo(sw / 2 - 2, 9);
    x.quadraticCurveTo(0, 18, -sw / 2 + 2, 9);
    x.closePath();
    x.fillStyle = col;
    x.fill();
    x.strokeStyle = light;
    x.lineWidth = 2;
    for (let i = -3; i <= 3; i++) {
        x.beginPath();
        x.moveTo(i * sw * 0.13, 2 + Math.abs(i) * -0.6 + 5 - Math.abs(i) * 0.5);
        x.lineTo(i * sw * 0.13 + 2, 11 - Math.abs(i) * 0.6 + 2);
        x.stroke();
    }
    // le pan qui pend
    const tx = sw * 0.22;
    x.beginPath();
    x.moveTo(tx - 6, 8);
    x.lineTo(tx + 7, 8);
    x.lineTo(tx + 12, 30);
    x.lineTo(tx, 31);
    x.closePath();
    x.fillStyle = col;
    x.fill();
    x.strokeStyle = light;
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(tx + 1, 16);
    x.lineTo(tx + 9, 15.5);
    x.moveTo(tx + 2, 23);
    x.lineTo(tx + 10, 22.5);
    x.stroke();
    x.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) {
        x.beginPath();
        x.moveTo(tx + 1 + i * 3.4, 31);
        x.lineTo(tx + 1 + i * 3.4, 35);
        x.stroke();
    }
    return { c, w: sw + 16, h: 42, ax: sw / 2 + 8, ay: 8 };
}

function makePalier() {
    const { w, h } = KINDS.palier;
    const [c, x] = off(w + 20, h + 46);
    x.translate(10, 40);
    // les deux lanternes
    for (const lx of [10, w - 10]) {
        x.fillStyle = '#5b3a22';
        x.fillRect(lx - 1.5, -30, 3, 30);
        roundRect(x, lx - 6, -40, 12, 13, 3);
        x.fillStyle = '#ffd36e';
        x.fill();
        x.strokeStyle = '#5b3a22';
        x.lineWidth = 1.5;
        x.stroke();
    }
    roundRect(x, 0, 2, w, h - 2, 4);
    x.fillStyle = '#8a5a35';
    x.fill();
    x.strokeStyle = '#6b4226';
    x.lineWidth = 1.2;
    for (let px = 22; px < w; px += 26) {
        x.beginPath();
        x.moveTo(px, 4);
        x.lineTo(px, h);
        x.stroke();
    }
    x.fillStyle = '#a8734a';
    x.fillRect(2, h - 4, w - 4, 2);
    // la neige sur le dessus
    x.beginPath();
    x.moveTo(-2, 5);
    for (let px = 0; px <= w + 2; px += 11) x.quadraticCurveTo(px + 5, -3 - (px % 3), px + 11, 4);
    x.lineTo(w + 2, 7);
    x.lineTo(-2, 7);
    x.closePath();
    x.fillStyle = '#f6fbff';
    x.fill();
    return { c, w: w + 20, h: h + 46, ax: w / 2 + 10, ay: h + 40 };
}

function makeBase() {
    const { w, h } = KINDS.base;
    const [c, x] = off(w + 40, h + 30);
    x.translate(20, 10);
    ellipse(x, w / 2, h + 6, w / 2 + 18, 10, 'rgba(70,95,140,0.22)');
    for (let i = 0; i < 3; i++) {
        roundRect(x, 6 + i * ((w - 30) / 2), 8, 18, h - 6, 3);
        x.fillStyle = '#7a4e2e';
        x.fill();
    }
    roundRect(x, 0, 0, w, 10, 3);
    x.fillStyle = '#9b6a42';
    x.fill();
    x.beginPath();
    x.moveTo(-4, 2);
    for (let px = 0; px <= w + 4; px += 12) x.quadraticCurveTo(px + 6, -8, px + 12, 1);
    x.lineTo(w + 4, 4);
    x.lineTo(-4, 4);
    x.closePath();
    x.fillStyle = '#f6fbff';
    x.fill();
    return { c, w: w + 40, h: h + 30, ax: w / 2 + 20, ay: h + 10 };
}

// fissures (jointure qui craque)
function makeCrack() {
    const [c, x] = off(60, 30);
    x.strokeStyle = 'rgba(70,95,140,0.85)';
    x.lineWidth = 1.6;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(30, 0);
    x.lineTo(26, 9);
    x.lineTo(33, 15);
    x.lineTo(27, 26);
    x.moveTo(26, 9);
    x.lineTo(14, 12);
    x.moveTo(33, 15);
    x.lineTo(46, 19);
    x.stroke();
    return { c, w: 60, h: 30, ax: 30, ay: 30 };
}

// le niveau à bulle de l'interface (zones vert, orange, rouge)
export function makeLevel(w) {
    const h = 22;
    const [c, x] = off(w, h);
    roundRect(x, 0, 0, w, h, h / 2);
    const g = x.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#e2533f');
    g.addColorStop(0.1, '#e2533f');
    g.addColorStop(0.2, '#f2a33a');
    g.addColorStop(0.32, '#8fd66b');
    g.addColorStop(0.68, '#8fd66b');
    g.addColorStop(0.8, '#f2a33a');
    g.addColorStop(0.9, '#e2533f');
    g.addColorStop(1, '#e2533f');
    x.fillStyle = g;
    x.fill();
    x.fillStyle = 'rgba(255,255,255,0.35)';
    roundRect(x, 6, 3, w - 12, 5, 2.5);
    x.fill();
    x.strokeStyle = 'rgba(20,28,60,0.55)';
    x.lineWidth = 1.5;
    for (const k of [-1, -0.5, 0.5, 1]) {
        const px = w / 2 + k * (w / 2) * 0.8;
        x.beginPath();
        x.moveTo(px, 3);
        x.lineTo(px, h - 3);
        x.stroke();
    }
    roundRect(x, 0.75, 0.75, w - 1.5, h - 1.5, h / 2);
    x.strokeStyle = 'rgba(255,255,255,0.7)';
    x.stroke();
    return { c, w, h };
}

// ---------------------------------------------------------------- personnages
function penguinSprite(h, o, extra) {
    const [c, x] = off(h * 1.1, h * 1.35);
    drawPenguin(x, h * 0.55, h * 1.25, h, o);
    if (extra) extra(x, h * 0.55, h * 1.25, h);
    return { c, w: h * 1.1, h: h * 1.35, ax: h * 0.55, ay: h * 1.25 };
}
const mamieBun = (x, cx, by, h) => {
    const k = h / 124;
    circle(x, cx, by - 104 * k, 10 * k, '#e9eef7');
    circle(x, cx + 6 * k, by - 110 * k, 6 * k, '#dfe6f2');
};
const maireHat = (x, cx, by, h) => {
    const k = h / 124;
    x.fillStyle = '#1b1e2e';
    x.fillRect(cx - 16 * k, by - 112 * k, 32 * k, 5 * k);
    x.fillRect(cx - 10 * k, by - 138 * k, 20 * k, 27 * k);
    x.fillStyle = '#e94b4b';
    x.fillRect(cx - 10 * k, by - 116 * k, 20 * k, 4 * k);
};

export function makePeople() {
    return {
        mamie: penguinSprite(60, { hat: 'none', scarf: '#b14a7a', mood: 'happy' }, mamieBun),
        mamieCheer: penguinSprite(60, { hat: 'none', scarf: '#b14a7a', mood: 'happy', flip: -2.3 }, mamieBun),
        maire: penguinSprite(60, { hat: 'none', scarf: '#26345e' }, maireHat),
        flocon: penguinSprite(46, { scarf: '#e94b4b', mood: 'happy', flip: -2.2 }),
        floconJump: penguinSprite(46, { scarf: '#e94b4b', mood: 'happy', flip: -2.8, rotate: -0.15 }),
        floconSad: penguinSprite(46, { scarf: '#e94b4b', mood: 'surprised', flip: -0.6 }),
        crowd: [
            penguinSprite(46, { scarf: '#34d399', hatColor: '#f59e0b', mood: 'happy', flip: -2 }),
            penguinSprite(42, { scarf: '#60a5fa', hatColor: '#ef4444' }),
            penguinSprite(44, { scarf: '#f472b6', hat: 'party', mood: 'happy', flip: -1.8 }),
            penguinSprite(40, { scarf: '#fbbf24', hatColor: '#7c3aed', look: 2 })
        ],
        // petits portraits pour les bulles (tête seulement)
        faces: {
            Mamie: penguinSprite(40, { hat: 'none', scarf: '#b14a7a', mood: 'happy' }, mamieBun),
            Maire: penguinSprite(40, { hat: 'none', scarf: '#26345e' }, maireHat),
            Flocon: penguinSprite(40, { scarf: '#e94b4b', mood: 'happy' }),
            Radio: penguinSprite(40, { scarf: '#2dd4bf', hatColor: '#334155', hat: 'shades' })
        }
    };
}

export function makeGull() {
    const frames = [0, 1].map((f) => {
        const [c, x] = off(54, 32);
        x.translate(27, 18);
        x.fillStyle = '#c9d3e2';
        x.beginPath();
        if (f === 0) {
            x.moveTo(-4, -2);
            x.quadraticCurveTo(-16, -18, -26, -12);
            x.quadraticCurveTo(-14, -6, -2, 3);
            x.moveTo(4, -2);
            x.quadraticCurveTo(16, -18, 26, -12);
            x.quadraticCurveTo(14, -6, 2, 3);
        } else {
            x.moveTo(-4, 0);
            x.quadraticCurveTo(-16, 10, -24, 12);
            x.quadraticCurveTo(-12, 2, -2, 2);
            x.moveTo(4, 0);
            x.quadraticCurveTo(16, 10, 24, 12);
            x.quadraticCurveTo(12, 2, 2, 2);
        }
        x.fill();
        ellipse(x, 0, 2, 12, 6, '#ffffff');
        circle(x, 10, -1, 5, '#ffffff');
        circle(x, 12, -2, 1.3, '#1b1f33');
        x.fillStyle = '#ffb02e';
        x.beginPath();
        x.moveTo(14, 0);
        x.lineTo(21, 1);
        x.lineTo(14, 2.5);
        x.fill();
        x.fillStyle = '#8b97ab';
        x.beginPath();
        x.moveTo(-11, 1);
        x.lineTo(-18, -2);
        x.lineTo(-17, 5);
        x.fill();
        return { c, w: 54, h: 32, ax: 27, ay: 18 };
    });
    return frames;
}

// halo doux (dégradé dessiné une fois, recopié et agrandi)
export function makeHalo(rgb = '255,236,170') {
    const [c, x] = off(128, 128, 1);
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, `rgba(${rgb},0.9)`);
    g.addColorStop(0.35, `rgba(${rgb},0.35)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return c;
}

export function makeShard() {
    const [c, x] = off(40, 56);
    x.translate(20, 28);
    x.beginPath();
    x.moveTo(0, -26);
    x.lineTo(11, -4);
    x.lineTo(6, 24);
    x.lineTo(-9, 10);
    x.lineTo(-12, -6);
    x.closePath();
    const g = x.createLinearGradient(-12, -26, 12, 24);
    g.addColorStop(0, '#fffbe8');
    g.addColorStop(0.5, '#ffe08a');
    g.addColorStop(1, '#f2b630');
    x.fillStyle = g;
    x.fill();
    x.fillStyle = 'rgba(255,255,255,0.85)';
    x.beginPath();
    x.moveTo(0, -26);
    x.lineTo(11, -4);
    x.lineTo(1, -2);
    x.closePath();
    x.fill();
    x.strokeStyle = 'rgba(200,140,20,0.6)';
    x.lineWidth = 1;
    x.stroke();
    return { c, w: 40, h: 56, ax: 20, ay: 28 };
}

// ---------------------------------------------------------------- décors
// Le ciel : une bande verticale de dégradé (une fois), dont on recopie la tranche visible.
// alt 0 = l'après-midi au jardin ; on monte vers le crépuscule, puis la nuit et l'aurore.
export const SKY_TOP = 4200;
export function makeSky() {
    const [c, x] = off(2, 1024, 1);
    const g = x.createLinearGradient(0, 1024, 0, 0);
    const stop = (alt, col) => g.addColorStop(Math.min(1, alt / SKY_TOP), col);
    stop(0, '#cfe7fb');
    stop(300, '#9fd0f3');
    stop(700, '#8fb8ea');
    stop(1100, '#f3c3a0');
    stop(1500, '#d995a8');
    stop(1900, '#7d6aa8');
    stop(2400, '#3a3f80');
    stop(2900, '#1c2459');
    stop(3500, '#0f1638');
    stop(4200, '#070b22');
    x.fillStyle = g;
    x.fillRect(0, 0, 2, 1024);
    return c;
}

export function makeStars(W, H) {
    const [c, x] = off(W, H, 1);
    const r = prng(99);
    for (let i = 0; i < 140; i++) {
        const s = r() < 0.12 ? 2 : 1.2;
        x.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.6})`;
        x.fillRect(r() * W, r() * H, s, s);
    }
    return c;
}

function tree(x, px, py, s, col = '#2f6f5b') {
    x.fillStyle = '#5b3a22';
    x.fillRect(px - 3 * s, py - 10 * s, 6 * s, 10 * s);
    for (let i = 0; i < 3; i++) {
        const w = (34 - i * 8) * s;
        const y = py - (8 + i * 16) * s;
        x.beginPath();
        x.moveTo(px - w / 2, y);
        x.lineTo(px, y - 26 * s);
        x.lineTo(px + w / 2, y);
        x.closePath();
        x.fillStyle = col;
        x.fill();
        x.beginPath();
        x.moveTo(px - w / 2 + 2, y);
        x.lineTo(px, y - 22 * s);
        x.lineTo(px - w * 0.1, y - 4 * s);
        x.closePath();
        x.fillStyle = '#f4f9ff';
        x.fill();
    }
}

function chalet(x, px, py, w, h, wall = '#b5653f', roof = '#7a3b2a', lit = true) {
    x.fillStyle = wall;
    x.fillRect(px - w / 2, py - h, w, h);
    x.fillStyle = 'rgba(0,0,0,0.12)';
    for (let yy = py - h + 6; yy < py; yy += 7) x.fillRect(px - w / 2, yy, w, 1.2);
    x.beginPath();
    x.moveTo(px - w / 2 - 10, py - h + 2);
    x.lineTo(px, py - h - w * 0.45);
    x.lineTo(px + w / 2 + 10, py - h + 2);
    x.closePath();
    x.fillStyle = roof;
    x.fill();
    x.beginPath();
    x.moveTo(px - w / 2 - 12, py - h + 2);
    x.lineTo(px, py - h - w * 0.45 - 6);
    x.lineTo(px + w / 2 + 12, py - h + 2);
    x.lineTo(px + w / 2 + 4, py - h - 2);
    x.lineTo(px, py - h - w * 0.45);
    x.lineTo(px - w / 2 - 4, py - h - 2);
    x.closePath();
    x.fillStyle = '#f6fbff';
    x.fill();
    const win = lit ? '#ffd36e' : '#8fb2d9';
    x.fillStyle = win;
    x.fillRect(px - w * 0.3, py - h * 0.62, w * 0.18, h * 0.26);
    x.fillRect(px + w * 0.12, py - h * 0.62, w * 0.18, h * 0.26);
    x.fillStyle = '#5b3a22';
    x.fillRect(px - w * 0.08, py - h * 0.46, w * 0.16, h * 0.46);
}

// collines et village au loin (couche lointaine : elle descend deux fois moins vite que la tour)
export function makeFar() {
    const W = 1600;
    const H = 260;
    const [c, x] = off(W, H, 1);
    const g0 = H;
    x.fillStyle = '#b8d2ec';
    x.beginPath();
    x.moveTo(0, g0);
    for (let px = 0; px <= W; px += 30) x.lineTo(px, g0 - 120 - 40 * Math.sin(px * 0.006) - 22 * Math.sin(px * 0.017));
    x.lineTo(W, g0);
    x.fill();
    const r = prng(5);
    for (let i = 0; i < 17; i++) {
        const px = 30 + i * 92 + r() * 30;
        chalet(x, px, g0 - 52 - r() * 20, 34 + r() * 16, 22 + r() * 8, '#8aa3c4', '#6c84a8', r() < 0.6);
    }
    x.fillStyle = '#dbe9f7';
    x.beginPath();
    x.moveTo(0, g0 - 40);
    for (let px = 0; px <= W; px += 40) x.lineTo(px, g0 - 46 - 10 * Math.sin(px * 0.01));
    x.lineTo(W, g0);
    x.lineTo(0, g0);
    x.fill();
    return { c, w: W, h: H, ax: W / 2, ay: H };
}

// le jardin de Mamie (au sol) : le chalet, les sapins, la clôture ; l'altitude 0 est le haut de la neige
export function makeGround() {
    const W = 1500;
    const H = 330;
    const [c, x] = off(W, H, 1.5);
    const g0 = 230;
    const r = prng(8);
    x.fillStyle = '#f4f9ff';
    x.beginPath();
    x.moveTo(0, g0 + 4);
    for (let px = 0; px <= W; px += 50) x.lineTo(px, g0 - 4 - 5 * Math.sin(px * 0.013));
    x.lineTo(W, H);
    x.lineTo(0, H);
    x.fill();
    for (let i = 0; i < 40; i++) ellipse(x, r() * W, g0 + 14 + r() * 80, 20 + r() * 40, 3, 'rgba(160,190,225,0.3)');
    chalet(x, W / 2 - 330, g0 + 4, 150, 96, '#c0663c', '#8d3b2a', true);
    x.fillStyle = '#8d3b2a';
    x.fillRect(W / 2 - 300, g0 - 190, 14, 40);
    tree(x, W / 2 - 470, g0 + 6, 2.2);
    tree(x, W / 2 + 300, g0 + 6, 2.6);
    tree(x, W / 2 + 390, g0 + 8, 1.8, '#2b6150');
    tree(x, W / 2 - 200, g0 + 4, 1.4);
    x.fillStyle = '#7a4e2e';
    for (let px = W / 2 + 150; px < W / 2 + 270; px += 18) x.fillRect(px, g0 - 30, 6, 32);
    x.fillRect(W / 2 + 146, g0 - 22, 130, 5);
    return { c, w: W, h: H, ax: W / 2, ay: g0 };
}

// les maisons à colombages du village, de part et d'autre de la tour (leurs toits passent à l'étape 2)
export function makeRoofs() {
    const W = 1400;
    const H = 1000;
    const [c, x] = off(W, H, 1);
    const r = prng(17);
    const house = (cxw, topAlt, w, wall, roof, shut) => {
        const px = W / 2 + cxw;
        const top = H - topAlt;
        // le mur et les colombages
        x.fillStyle = wall;
        x.fillRect(px - w / 2, top, w, H - top);
        x.fillStyle = 'rgba(0,0,0,0.06)';
        x.fillRect(px + w * 0.2, top, w * 0.3, H - top);
        x.strokeStyle = '#7a4e2e';
        x.lineWidth = 6;
        x.strokeRect(px - w / 2 + 3, top + 3, w - 6, H - top);
        for (let yy = top + 86; yy < H; yy += 86) {
            x.beginPath();
            x.moveTo(px - w / 2, yy);
            x.lineTo(px + w / 2, yy);
            x.stroke();
        }
        x.lineWidth = 4;
        let f = 0;
        for (let yy = top; yy < H; yy += 86, f++) {
            x.beginPath();
            x.moveTo(px, yy);
            x.lineTo(px, yy + 86);
            if (f % 2) {
                x.moveTo(px - w / 2 + 4, yy + 86);
                x.lineTo(px - w * 0.3, yy + 50);
                x.moveTo(px + w / 2 - 4, yy + 86);
                x.lineTo(px + w * 0.3, yy + 50);
            }
            x.stroke();
            // deux fenêtres à volets par étage, avec un bac de neige
            for (const side of [-1, 1]) {
                const wx = px + side * w * 0.24;
                const wy = yy + 22;
                x.fillStyle = shut;
                x.fillRect(wx - 25, wy, 9, 38);
                x.fillRect(wx + 16, wy, 9, 38);
                x.fillStyle = r() < 0.72 ? '#ffd36e' : '#3a4566';
                x.fillRect(wx - 15, wy, 30, 38);
                x.fillStyle = '#7a4e2e';
                x.fillRect(wx - 1.5, wy, 3, 38);
                x.fillRect(wx - 15, wy + 17, 30, 3);
                x.fillStyle = '#f6fbff';
                roundRect(x, wx - 19, wy + 37, 38, 7, 3);
                x.fill();
            }
        }
        // le toit pentu, chargé de neige, et la cheminée qui fume
        const rh = w * 0.72;
        x.beginPath();
        x.moveTo(px - w / 2 - 16, top + 6);
        x.lineTo(px, top - rh);
        x.lineTo(px + w / 2 + 16, top + 6);
        x.closePath();
        x.fillStyle = roof;
        x.fill();
        x.beginPath();
        x.moveTo(px - w / 2 - 20, top + 4);
        x.lineTo(px, top - rh - 10);
        x.lineTo(px + w / 2 + 20, top + 4);
        x.lineTo(px + w / 2 + 6, top - 6);
        x.lineTo(px, top - rh + 6);
        x.lineTo(px - w / 2 - 6, top - 6);
        x.closePath();
        x.fillStyle = '#f6fbff';
        x.fill();
        for (let i = 0; i < 9; i++) {
            const ix = px - w / 2 - 10 + (i + 0.5) * ((w + 20) / 9);
            x.beginPath();
            x.moveTo(ix - 3, top + 5);
            x.lineTo(ix, top + 12 + r() * 10);
            x.lineTo(ix + 3, top + 5);
            x.fillStyle = 'rgba(220,240,255,0.9)';
            x.fill();
        }
        const chx = px + w * 0.2;
        x.fillStyle = '#6b4a3a';
        x.fillRect(chx, top - rh * 0.72, 18, rh * 0.42);
        x.fillStyle = '#f6fbff';
        x.fillRect(chx - 3, top - rh * 0.72 - 5, 24, 7);
        for (let i = 0; i < 5; i++) circle(x, chx + 9 + i * 7, top - rh * 0.72 - 16 - i * 16, 7 + i * 3, `rgba(235,240,250,${0.5 - i * 0.07})`);
    };
    house(-570, 600, 200, '#efe2c8', '#6d3427', '#3f7f6e');
    house(-385, 420, 170, '#f3dcc6', '#7c4a2a', '#a34a4a');
    house(390, 480, 180, '#e9e4d2', '#584070', '#3a5f9a');
    house(585, 640, 210, '#f0e0c0', '#6d3a2a', '#3f7f6e');
    // une guirlande d'ampoules d'une maison à l'autre, derrière la tour
    const gy0 = H - 470;
    const gy1 = H - 520;
    x.strokeStyle = 'rgba(40,40,60,0.6)';
    x.lineWidth = 1.4;
    x.beginPath();
    x.moveTo(W / 2 - 300, gy0);
    x.quadraticCurveTo(W / 2, gy0 + 110, W / 2 + 300, gy1);
    x.stroke();
    const bulbs = ['#ff6b6b', '#ffd36e', '#7be0a3', '#7fc8ff'];
    for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        const bx = (1 - t) * (1 - t) * (W / 2 - 300) + 2 * (1 - t) * t * (W / 2) + t * t * (W / 2 + 300);
        const by = (1 - t) * (1 - t) * gy0 + 2 * (1 - t) * t * (gy0 + 110) + t * t * gy1;
        circle(x, bx, by + 5, 3.6, bulbs[i % 4]);
    }
    return { c, w: W, h: H, ax: W / 2, ay: H };
}

// le clocher du village, à gauche (étape 3) : sa flèche culmine vers 34 m
export function makeClocher() {
    const W = 200;
    const H = 1180;
    const [c, x] = off(W, H, 1.25);
    const cx = W / 2;
    x.fillStyle = '#b9a58c';
    x.fillRect(cx - 52, 360, 104, H - 360);
    x.fillStyle = 'rgba(0,0,0,0.08)';
    for (let yy = 380; yy < H; yy += 22) x.fillRect(cx - 52, yy, 104, 2);
    for (let yy = 420; yy < H; yy += 160) {
        roundRect(x, cx - 12, yy, 24, 44, 12);
        x.fillStyle = '#ffd36e';
        x.fill();
    }
    // la chambre des cloches
    x.fillStyle = '#a28e74';
    x.fillRect(cx - 60, 250, 120, 115);
    roundRect(x, cx - 36, 266, 72, 86, 34);
    x.fillStyle = '#2a2140';
    x.fill();
    x.fillStyle = '#e0b040';
    x.beginPath();
    x.moveTo(cx - 18, 330);
    x.quadraticCurveTo(cx - 16, 292, cx, 290);
    x.quadraticCurveTo(cx + 16, 292, cx + 18, 330);
    x.closePath();
    x.fill();
    circle(x, cx, 334, 4, '#b8862a');
    // l'horloge
    circle(x, cx, 400, 24, '#f6efe0');
    x.strokeStyle = '#3a2f22';
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(cx, 400);
    x.lineTo(cx, 384);
    x.moveTo(cx, 400);
    x.lineTo(cx + 12, 404);
    x.stroke();
    // la flèche et le coq
    x.beginPath();
    x.moveTo(cx - 70, 252);
    x.lineTo(cx, 40);
    x.lineTo(cx + 70, 252);
    x.closePath();
    x.fillStyle = '#4b5d82';
    x.fill();
    x.beginPath();
    x.moveTo(cx - 70, 252);
    x.lineTo(cx, 40);
    x.lineTo(cx - 20, 252);
    x.closePath();
    x.fillStyle = '#f6fbff';
    x.globalAlpha = 0.85;
    x.fill();
    x.globalAlpha = 1;
    x.fillStyle = '#3a2f22';
    x.fillRect(cx - 1.5, 6, 3, 36);
    x.fillStyle = '#e0b040';
    x.beginPath();
    x.moveTo(cx - 14, 14);
    x.quadraticCurveTo(cx - 4, 2, cx + 6, 10);
    x.lineTo(cx + 14, 6);
    x.lineTo(cx + 10, 18);
    x.quadraticCurveTo(cx, 22, cx - 14, 14);
    x.fill();
    return { c, w: W, h: H, ax: cx, ay: H };
}

export function makeClouds() {
    return [0, 1, 2].map((k) => {
        const W = 360;
        const H = 170;
        const [c, x] = off(W, H, 1);
        const r = prng(31 + k * 7);
        const puffs = [];
        for (let i = 0; i < 8; i++) puffs.push([70 + r() * (W - 140), 86 + r() * 20, 20 + r() * 22]);
        puffs.forEach(([px, py, pr]) => circle(x, px, py + 7, pr, 'rgba(185,175,220,0.8)'));
        ellipse(x, W / 2, 112, W * 0.36, 16, 'rgba(185,175,220,0.8)');
        puffs.forEach(([px, py, pr]) => circle(x, px, py, pr, 'rgba(250,246,255,0.95)'));
        ellipse(x, W / 2, 106, W * 0.35, 13, 'rgba(250,246,255,0.95)');
        return { c, w: W, h: H, ax: W / 2, ay: H / 2 };
    });
}

// l'aurore (étape 5) : rubans verts et roses, peints une fois
export function makeAurora() {
    const W = 1600;
    const H = 520;
    const [c, x] = off(W, H, 0.75);
    const ribbon = (y0, amp, col, alpha, ph) => {
        for (let px = 0; px < W; px += 6) {
            const y = y0 + Math.sin(px * 0.004 + ph) * amp + Math.sin(px * 0.011 + ph * 2) * amp * 0.35;
            const h = 160 + Math.sin(px * 0.007 + ph) * 60;
            const g = x.createLinearGradient(0, y - h, 0, y);
            g.addColorStop(0, `rgba(${col},0)`);
            g.addColorStop(0.7, `rgba(${col},${alpha * 0.6})`);
            g.addColorStop(1, `rgba(${col},${alpha})`);
            x.fillStyle = g;
            x.fillRect(px, y - h, 6.5, h);
        }
    };
    ribbon(330, 70, '90,240,170', 0.55, 0);
    ribbon(400, 50, '120,200,255', 0.35, 1.7);
    ribbon(280, 60, '235,120,210', 0.28, 3.1);
    return { c, w: W, h: H, ax: W / 2, ay: H };
}

// la poutre de la grue, en haut de l'écran
export function makeCrane(W) {
    const [c, x] = off(W, 26);
    x.fillStyle = '#e0a93a';
    x.fillRect(0, 2, W, 6);
    x.fillRect(0, 18, W, 6);
    x.strokeStyle = '#c38a1f';
    x.lineWidth = 2.4;
    x.beginPath();
    for (let px = 0; px < W; px += 22) {
        x.moveTo(px, 8);
        x.lineTo(px + 11, 18);
        x.lineTo(px + 22, 8);
    }
    x.stroke();
    return { c, w: W, h: 26 };
}

export function makeArt(W, H) {
    const balls = {};
    ['S', 'M', 'L'].forEach((t) => {
        balls[t] = { head: makeBall(t, 'head'), body: makeBall(t, 'body') };
    });
    balls.flocon = balls.S;
    const scarves = {};
    ['S', 'M', 'L'].forEach((t) => {
        scarves[t] = SCARF_COLS.map((_, i) => makeScarf(t, i));
    });
    return {
        balls,
        scarves,
        ice: makeIce(),
        hats: HAT_COLS.map(makeHat),
        carrot: makeCarrot(),
        palier: makePalier(),
        base: makeBase(),
        crack: makeCrack(),
        people: makePeople(),
        gull: makeGull(),
        halo: makeHalo(),
        haloBlue: makeHalo('150,220,255'),
        shard: makeShard(),
        sky: makeSky(),
        stars: makeStars(W, H),
        far: makeFar(),
        ground: makeGround(),
        level: makeLevel(W > H ? 176 : 156),
        roofs: makeRoofs(),
        clocher: makeClocher(),
        clouds: makeClouds(),
        aurora: makeAurora(),
        crane: makeCrane(W)
    };
}
