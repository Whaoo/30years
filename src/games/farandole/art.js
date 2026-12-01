// « La Farandole de Flocon » : tout ce qui se dessine une fois, hors écran (jamais dans la boucle de jeu) :
// le ciel et la mer, la banquise d'une manche (cases, glace fine, trous de pêche, rochers, sapins, congères, igloos),
// les manchots de la farandole (4 vues × 6 couleurs, Flocon en tête), les poissons, les éclats dorés, le chocolat
// chaud, l'arche de glace, l'eau de la glace cassée et les halos. La boucle ne fait que des drawImage.
// Personnages originaux du projet (les manchots en bonnet et écharpe de l'archipel).
import { drawPenguin, roundRect, TAU } from '../draw';
import { FLOOR, GATE, HOLE, N, SEA, THIN, at, cx, cy } from './engine';

export const RES = 2; // résolution des images préparées (× le repère du jeu) : net sur écran Retina
export const HOLE_COLORS = ['#ff8a3d', '#4fd1a5'];
// les écharpes et bonnets des manchots de la farandole (Flocon : écharpe rouge, bonnet bleu)
export const VARIANTS = [
    { scarf: '#ffd166', hat: '#ff6b6b' },
    { scarf: '#7be0a3', hat: null },
    { scarf: '#7fc8ff', hat: '#c39bff' },
    { scarf: '#f472b6', hat: null },
    { scarf: '#ff9f43', hat: '#4fd1a5' },
    { scarf: '#c39bff', hat: null }
];

function mk(w, h, res = RES) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w * res));
    c.height = Math.max(1, Math.ceil(h * res));
    const ctx = c.getContext('2d');
    ctx.scale(res, res);
    c.w = w;
    c.h = h;
    return { c, ctx };
}

// bruit fixe (les mêmes taches de neige à chaque dessin)
function noise(a, b) {
    let h = (Math.imul(a + 1, 374761393) + Math.imul(b + 7, 668265263)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function ell(ctx, x, y, rx, ry, color, rot = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
}

// ---------------------------------------------------------------- le ciel, la mer
export function makeSky(W, H) {
    const { c, ctx } = mk(W, H, 1.5);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#081433');
    g.addColorStop(0.5, '#0d2652');
    g.addColorStop(1, '#14497a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // aurore
    for (let k = 0; k < 3; k++) {
        const y0 = H * (0.05 + k * 0.06);
        const ag = ctx.createLinearGradient(0, y0 - 40, 0, y0 + 70);
        ag.addColorStop(0, 'rgba(90,255,190,0)');
        ag.addColorStop(0.5, k === 1 ? 'rgba(130,180,255,0.14)' : 'rgba(90,255,190,0.13)');
        ag.addColorStop(1, 'rgba(90,255,190,0)');
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.moveTo(0, y0 + 40);
        for (let x = 0; x <= W; x += 20) ctx.lineTo(x, y0 + Math.sin(x / (80 + k * 30) + k * 2) * 24 + Math.sin(x / 33 + k) * 6);
        ctx.lineTo(W, y0 + 80);
        for (let x = W; x >= 0; x -= 20) ctx.lineTo(x, y0 + 56 + Math.sin(x / (100 + k * 20) + k) * 18);
        ctx.closePath();
        ctx.fill();
    }
    for (let i = 0; i < 110; i++) {
        const x = noise(i, 1) * W;
        const y = noise(i, 2) * H * 0.6;
        const big = noise(i, 4) < 0.12;
        ctx.globalAlpha = 0.25 + noise(i, 3) * 0.6;
        ctx.fillStyle = '#fff';
        ctx.fillRect(x, y, big ? 2 : 1.2, big ? 2 : 1.2);
    }
    ctx.globalAlpha = 1;
    // vaguelettes et petits glaçons qui dérivent, sur les côtés et en bas
    ctx.strokeStyle = 'rgba(160,210,255,0.10)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 50; i++) {
        const x = noise(i, 5) * W;
        const y = H * 0.4 + noise(i, 6) * H * 0.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 10, y - 4, x + 20, y);
        ctx.stroke();
    }
    for (let i = 0; i < 16; i++) {
        const side = noise(i, 7);
        const x = side < 0.5 ? side * 0.4 * W : W - (side - 0.5) * 0.4 * W;
        const y = H * 0.5 + noise(i, 8) * H * 0.5;
        const r = 5 + noise(i, 9) * 14;
        ell(ctx, x, y + 3, r, r * 0.42, 'rgba(20,50,90,0.5)');
        ell(ctx, x, y, r, r * 0.4, 'rgba(215,236,250,0.75)');
    }
    return c;
}

// ---------------------------------------------------------------- la banquise d'une manche
// Renvoie { c, ox, oy } : l'image et la position de la case (0, 0) dans l'image (repère du jeu).
export function makeBoard(A, cs) {
    const pad = Math.round(cs * 0.55);
    const thick = Math.round(cs * 0.32);
    const size = N * cs;
    const { c, ctx } = mk(size + pad * 2, size + pad * 2 + thick);
    const ox = pad;
    const oy = pad;
    const lo = A.inset;
    const hi = N - 1 - A.inset;
    const fx = ox + lo * cs - cs * 0.18;
    const fy = oy + lo * cs - cs * 0.18;
    const fw = (hi - lo + 1) * cs + cs * 0.36;
    const fh = (hi - lo + 1) * cs + cs * 0.36;
    // ombre dans l'eau, flanc de la banquise, puis le dessus
    roundRect(ctx, fx - 3, fy + thick + 4, fw + 6, fh, cs * 0.7);
    ctx.fillStyle = 'rgba(3,14,40,0.45)';
    ctx.fill();
    roundRect(ctx, fx, fy + thick, fw, fh, cs * 0.6);
    ctx.fillStyle = '#7fb0d6';
    ctx.fill();
    roundRect(ctx, fx, fy + thick * 0.5, fw, fh, cs * 0.6);
    ctx.fillStyle = '#a9d2ee';
    ctx.fill();
    roundRect(ctx, fx, fy, fw, fh, cs * 0.6);
    const g = ctx.createLinearGradient(0, fy, 0, fy + fh);
    g.addColorStop(0, '#f4fbff');
    g.addColorStop(1, '#dcecf8');
    ctx.fillStyle = g;
    ctx.fill();
    // cases (damier très léger : on voit la grille sans qu'elle se voie trop)
    for (let y = lo; y <= hi; y++) {
        for (let x = lo; x <= hi; x++) {
            const k = at(x, y);
            const t = A.cells[k];
            const px = ox + x * cs;
            const py = oy + y * cs;
            if ((x + y) % 2 === 0 && t !== THIN) {
                ctx.fillStyle = 'rgba(120,170,215,0.10)';
                ctx.fillRect(px, py, cs, cs);
            }
            if (t === FLOOR && noise(k, A.m + 11) < 0.16) {
                // taches de neige poudreuse
                ell(ctx, px + cs * (0.3 + noise(k, 3) * 0.4), py + cs * (0.3 + noise(k, 4) * 0.4), cs * 0.24, cs * 0.12, 'rgba(255,255,255,0.85)');
            }
        }
    }
    // glace fine : plaques bleutées, fissures
    for (const p of A.thin || []) {
        const px = ox + p.x * cs + 1.5;
        const py = oy + p.y * cs + 1.5;
        roundRect(ctx, px, py, p.w * cs - 3, p.h * cs - 3, cs * 0.25);
        ctx.fillStyle = 'rgba(120,200,240,0.55)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(40,110,170,0.45)';
        ctx.lineWidth = 1;
        for (let i = 0; i < p.w * p.h; i++) {
            const sx = px + noise(i, p.x * 7 + p.y) * (p.w * cs - 6);
            const sy = py + noise(i, p.x + p.y * 5) * (p.h * cs - 6);
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx + cs * 0.22, sy + cs * 0.12);
            ctx.lineTo(sx + cs * 0.3, sy + cs * 0.3);
            ctx.stroke();
        }
    }
    // trous de pêche
    for (const h of A.holes) {
        [h.a, h.b].forEach((k) => {
            const px = ox + (cx(k) + 0.5) * cs;
            const py = oy + (cy(k) + 0.5) * cs;
            ell(ctx, px, py + cs * 0.04, cs * 0.44, cs * 0.36, '#ffffff');
            ell(ctx, px, py, cs * 0.4, cs * 0.32, HOLE_COLORS[h.col]);
            ell(ctx, px, py + cs * 0.02, cs * 0.32, cs * 0.25, '#0a2f57');
            ell(ctx, px - cs * 0.08, py - cs * 0.04, cs * 0.12, cs * 0.05, 'rgba(120,200,255,0.55)');
        });
    }
    // obstacles, de haut en bas (les plus bas devant)
    [...A.pieces].sort((a, b) => a.y + a.h - (b.y + b.h)).forEach((p) => drawPiece(ctx, p, ox, oy, cs));
    // le pied de l'arche : un petit seuil
    const gxp = ox + cx(A.gate) * cs;
    const gyp = oy + cy(A.gate) * cs;
    roundRect(ctx, gxp + 2, gyp + 2, cs - 4, cs - 4, cs * 0.25);
    ctx.fillStyle = 'rgba(110,150,200,0.25)';
    ctx.fill();
    return { c, ox, oy };
}

function drawPiece(ctx, p, ox, oy, cs) {
    const x = ox + p.x * cs;
    const y = oy + p.y * cs;
    const w = p.w * cs;
    const h = p.h * cs;
    if (p.kind === 'rocher' || p.kind === 'rochers') {
        const set = new Set(p.cells);
        p.cells.forEach((k, i) => {
            const px = ox + (cx(k) + 0.5) * cs;
            const py = oy + (cy(k) + 0.55) * cs;
            const r = cs * (0.42 + 0.05 * ((p.v + i) % 2));
            ell(ctx, px, py + r * 0.45, r * 1.02, r * 0.4, 'rgba(40,70,110,0.28)');
            ctx.beginPath();
            ctx.moveTo(px - r, py + r * 0.4);
            ctx.quadraticCurveTo(px - r * 1.05, py - r * 0.5, px - r * 0.2, py - r * 0.78);
            ctx.quadraticCurveTo(px + r * 0.7, py - r * 0.9, px + r, py + r * 0.4);
            ctx.closePath();
            ctx.fillStyle = '#7d8aa3';
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(px + r * 0.1, py - r * 0.8);
            ctx.quadraticCurveTo(px + r * 0.8, py - r * 0.6, px + r, py + r * 0.4);
            ctx.lineTo(px + r * 0.3, py + r * 0.4);
            ctx.closePath();
            ctx.fillStyle = '#5f6b84';
            ctx.fill();
            // neige sur le dessus
            ctx.beginPath();
            ctx.moveTo(px - r * 0.85, py - r * 0.2);
            ctx.quadraticCurveTo(px - r * 0.6, py - r * 0.95, px + r * 0.1, py - r * 0.82);
            ctx.quadraticCurveTo(px + r * 0.7, py - r * 0.72, px + r * 0.75, py - r * 0.3);
            ctx.quadraticCurveTo(px + r * 0.2, py - r * 0.45, px - r * 0.85, py - r * 0.2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            if (set.size > 1) ell(ctx, px - r * 0.3, py + r * 0.05, r * 0.12, r * 0.08, 'rgba(255,255,255,0.4)');
        });
    } else if (p.kind === 'sapin') {
        const px = x + cs / 2;
        const base = y + cs * 0.92;
        ell(ctx, px, base, cs * 0.38, cs * 0.12, 'rgba(40,70,110,0.28)');
        ctx.fillStyle = '#6b4a2b';
        ctx.fillRect(px - cs * 0.06, base - cs * 0.18, cs * 0.12, cs * 0.18);
        const greens = ['#1f6f50', '#258a5f', '#2fa36f'];
        for (let i = 0; i < 3; i++) {
            const ty = base - cs * (0.15 + i * 0.27);
            const tw = cs * (0.46 - i * 0.1);
            ctx.beginPath();
            ctx.moveTo(px - tw, ty);
            ctx.lineTo(px, ty - cs * 0.42);
            ctx.lineTo(px + tw, ty);
            ctx.closePath();
            ctx.fillStyle = greens[i];
            ctx.fill();
            // neige sur les branches
            ctx.beginPath();
            ctx.moveTo(px - tw * 0.55, ty - cs * 0.17);
            ctx.lineTo(px, ty - cs * 0.42);
            ctx.lineTo(px + tw * 0.55, ty - cs * 0.17);
            ctx.quadraticCurveTo(px, ty - cs * 0.24, px - tw * 0.55, ty - cs * 0.17);
            ctx.fillStyle = 'rgba(255,255,255,0.92)';
            ctx.fill();
        }
        ell(ctx, px, base - cs * 0.98, cs * 0.06, cs * 0.06, '#ffd23f');
    } else if (p.kind === 'congere') {
        // longue bosse de neige
        ell(ctx, x + w / 2, y + h - cs * 0.12, w / 2, cs * 0.16, 'rgba(40,70,110,0.22)');
        roundRect(ctx, x + cs * 0.06, y + cs * 0.12, w - cs * 0.12, h - cs * 0.16, cs * 0.42);
        ctx.fillStyle = '#c4dcf0';
        ctx.fill();
        roundRect(ctx, x + cs * 0.06, y + cs * 0.06, w - cs * 0.12, h - cs * 0.24, cs * 0.42);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.fillStyle = 'rgba(150,200,240,0.7)';
        for (let i = 0; i < p.cells.length * 2; i++) {
            ctx.fillRect(x + cs * 0.2 + noise(i, p.x * 3 + p.y) * (w - cs * 0.4), y + cs * 0.2 + noise(p.y, i) * (h - cs * 0.5), 1.5, 1.5);
        }
    } else if (p.kind === 'igloo') {
        const pxc = x + w / 2;
        const base = y + h - cs * 0.1;
        ell(ctx, pxc, base, w * 0.48, cs * 0.2, 'rgba(40,70,110,0.28)');
        ctx.beginPath();
        ctx.ellipse(pxc, base, w * 0.46, h * 0.82, 0, Math.PI, TAU);
        ctx.closePath();
        ctx.fillStyle = '#f2f8fd';
        ctx.fill();
        ctx.strokeStyle = '#a9c8e3';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        // rangées de blocs
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(pxc, base, w * 0.46, h * 0.82, 0, Math.PI, TAU);
        ctx.clip();
        for (let r = 1; r < 5; r++) {
            const ry = base - r * h * 0.18;
            ctx.beginPath();
            ctx.moveTo(x, ry);
            ctx.lineTo(x + w, ry);
            ctx.stroke();
            for (let k = 0; k < 6; k++) {
                const bx = x + ((k + (r % 2) * 0.5) * w) / 5;
                ctx.beginPath();
                ctx.moveTo(bx, ry);
                ctx.lineTo(bx, ry + h * 0.18);
                ctx.stroke();
            }
        }
        ctx.restore();
        // l'entrée
        ctx.beginPath();
        ctx.ellipse(pxc + w * 0.08, base, w * 0.14, h * 0.28, 0, Math.PI, TAU);
        ctx.closePath();
        ctx.fillStyle = '#25446b';
        ctx.fill();
    }
}

// l'eau de la glace fine cassée (une case), et la fissure sous un manchot
export function makeWater(cs) {
    const { c, ctx } = mk(cs, cs);
    roundRect(ctx, 1, 1, cs - 2, cs - 2, cs * 0.22);
    ctx.fillStyle = '#16497a';
    ctx.fill();
    ell(ctx, cs * 0.5, cs * 0.55, cs * 0.3, cs * 0.12, 'rgba(120,190,240,0.35)');
    // éclats de glace qui flottent
    ctx.fillStyle = '#d9f0fb';
    ctx.beginPath();
    ctx.moveTo(cs * 0.15, cs * 0.2);
    ctx.lineTo(cs * 0.36, cs * 0.16);
    ctx.lineTo(cs * 0.3, cs * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cs * 0.66, cs * 0.66);
    ctx.lineTo(cs * 0.86, cs * 0.7);
    ctx.lineTo(cs * 0.74, cs * 0.86);
    ctx.closePath();
    ctx.fill();
    return c;
}

export function makeCrack(cs) {
    const { c, ctx } = mk(cs, cs);
    ctx.strokeStyle = 'rgba(20,70,130,0.75)';
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    const lines = [[[0.5, 0.5], [0.2, 0.3], [0.05, 0.35]], [[0.5, 0.5], [0.75, 0.25], [0.9, 0.12]], [[0.5, 0.5], [0.62, 0.8], [0.55, 0.95]], [[0.5, 0.5], [0.25, 0.72]]];
    for (const l of lines) {
        ctx.beginPath();
        l.forEach(([a, b], i) => (i ? ctx.lineTo(a * cs, b * cs) : ctx.moveTo(a * cs, b * cs)));
        ctx.stroke();
    }
    return c;
}

// ---------------------------------------------------------------- les manchots
// vue de profil (vers la droite) dans une boîte 100 × 124, pieds en (50, 116)
function penguinSide(ctx, o) {
    const { scarf, hat, mood = 'normal' } = o;
    ell(ctx, 38, 70, 10, 24, '#161c36', 0.35); // nageoire arrière
    ell(ctx, 48, 66, 30, 44, '#1d2542');
    ell(ctx, 59, 73, 18, 31, '#f4f7fb');
    ell(ctx, 40, 112, 11, 4.5, '#ff9f43');
    ell(ctx, 61, 113, 11, 4.5, '#ff9f43');
    // œil
    if (mood === 'dizzy') {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(57, 32);
        ctx.lineTo(67, 42);
        ctx.moveTo(67, 32);
        ctx.lineTo(57, 42);
        ctx.stroke();
    } else if (mood === 'happy') {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(56, 40);
        ctx.quadraticCurveTo(62, 31, 68, 40);
        ctx.stroke();
    } else {
        ell(ctx, 62, 37, 7, 7, '#ffffff');
        ell(ctx, 65, 38, 3.2, 3.2, '#111');
    }
    ctx.globalAlpha = 0.55;
    ell(ctx, 64, 50, 4.5, 4, '#ff8fa8');
    ctx.globalAlpha = 1;
    // bec
    ctx.beginPath();
    ctx.moveTo(72, 41);
    ctx.quadraticCurveTo(92, 45, 74, 51);
    ctx.closePath();
    ctx.fillStyle = '#ff9f43';
    ctx.fill();
    // écharpe
    ctx.beginPath();
    ctx.moveTo(21, 57);
    ctx.quadraticCurveTo(48, 69, 76, 57);
    ctx.lineTo(77, 66);
    ctx.quadraticCurveTo(48, 79, 20, 66);
    ctx.closePath();
    ctx.fillStyle = scarf;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(24, 62);
    ctx.lineTo(12, 84);
    ctx.lineTo(21, 87);
    ctx.lineTo(31, 66);
    ctx.closePath();
    ctx.fill();
    // nageoire avant
    ell(ctx, 44, 78, 8, 20, '#161c36', 0.25);
    if (hat) beanie(ctx, hat, 48, 1);
}

// vue de dos
function penguinBack(ctx, o) {
    const { scarf, hat } = o;
    ell(ctx, 22, 70, 9, 22, '#161c36', 0.3);
    ell(ctx, 78, 70, 9, 22, '#161c36', -0.3);
    ell(ctx, 50, 66, 31, 44, '#1d2542');
    ell(ctx, 50, 50, 22, 18, 'rgba(255,255,255,0.05)');
    ell(ctx, 38, 112, 10, 4.5, '#ff9f43');
    ell(ctx, 62, 112, 10, 4.5, '#ff9f43');
    ctx.beginPath();
    ctx.moveTo(22, 56);
    ctx.quadraticCurveTo(50, 66, 78, 56);
    ctx.lineTo(79, 65);
    ctx.quadraticCurveTo(50, 76, 21, 65);
    ctx.closePath();
    ctx.fillStyle = scarf;
    ctx.fill();
    // les deux pans de l'écharpe dans le dos
    ctx.beginPath();
    ctx.moveTo(52, 64);
    ctx.lineTo(48, 90);
    ctx.lineTo(56, 91);
    ctx.lineTo(60, 64);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(56, 64);
    ctx.lineTo(62, 86);
    ctx.lineTo(69, 84);
    ctx.lineTo(63, 63);
    ctx.closePath();
    ctx.fill();
    ell(ctx, 50, 114, 6, 3, '#161c36'); // petite queue
    if (hat) beanie(ctx, hat, 50, 0);
}

function beanie(ctx, color, x, side) {
    ctx.beginPath();
    ctx.moveTo(x - 23, 25);
    ctx.bezierCurveTo(x - 23, 3, x + 23, 3, x + 23, 25);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    roundRect(ctx, x - 25, 18, 50, 9, 4.5);
    ctx.fill();
    ell(ctx, x - side * 9, 3, 6, 6, '#ffffff');
}

// un manchot dans une vue : 0 droite, 1 bas (face), 2 gauche, 3 haut (dos) ; image de hauteur h (repère du jeu)
function penguinSprite(h, dir, o) {
    const s = h / 124;
    const wpx = 112 * s;
    const { c, ctx } = mk(wpx, h + 6 * s);
    ctx.save();
    ctx.scale(s, s);
    ctx.translate(6, 2);
    if (dir === 1) {
        drawPenguin(ctx, 50, 116, 124, { scarf: o.scarf, hat: o.hat ? 'beanie' : 'none', hatColor: o.hat || '#3b82f6', mood: o.mood || 'normal' });
    } else if (dir === 3) {
        penguinBack(ctx, o);
    } else {
        if (dir === 2) {
            ctx.translate(100, 0);
            ctx.scale(-1, 1);
        }
        penguinSide(ctx, o);
    }
    ctx.restore();
    c.ax = (56 * s); // ancre : milieu des pieds
    c.ay = (118 * s);
    return c;
}

// Flocon (en tête, plus grand : écharpe rouge, bonnet bleu) et les manchots de la farandole
export function makeCast(cs) {
    const hf = cs * 1.36;
    const hc = cs * 1.08;
    const flocon = {};
    ['normal', 'happy', 'dizzy'].forEach((mood) => {
        flocon[mood] = [0, 1, 2, 3].map((d) => penguinSprite(hf, d, { scarf: '#e94b4b', hat: '#3b82f6', mood }));
    });
    const chicks = VARIANTS.map((v) => [0, 1, 2, 3].map((d) => penguinSprite(hc, d, { scarf: v.scarf, hat: v.hat })));
    return { flocon, chicks, hf, hc };
}

// ---------------------------------------------------------------- les objets
export function makeFish(cs) {
    const w = cs * 0.95;
    const h = cs * 0.6;
    const { c, ctx } = mk(w, h);
    ctx.save();
    ctx.scale(w / 60, h / 38);
    ctx.beginPath();
    ctx.moveTo(44, 19);
    ctx.lineTo(58, 6);
    ctx.lineTo(56, 19);
    ctx.lineTo(58, 32);
    ctx.closePath();
    ctx.fillStyle = '#4d8fd1';
    ctx.fill();
    ell(ctx, 26, 19, 21, 12, '#7fb8ec');
    ell(ctx, 27, 23, 17, 6, '#d8ecfb');
    ctx.strokeStyle = 'rgba(40,90,150,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, 17);
    ctx.quadraticCurveTo(28, 12, 42, 17);
    ctx.stroke();
    ell(ctx, 13, 16, 3.4, 3.4, '#ffffff');
    ell(ctx, 12.4, 16, 1.7, 1.7, '#122');
    ctx.restore();
    return c;
}

function star4(ctx, x, y, r, inner) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 4;
        const rr = i % 2 ? r * inner : r;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
}

// l'éclat doré : un cristal d'étoile
export function makeGold(cs) {
    const s = cs * 0.9;
    const { c, ctx } = mk(s, s);
    star4(ctx, s / 2, s / 2, s * 0.48, 0.34);
    ctx.fillStyle = '#ffb627';
    ctx.fill();
    star4(ctx, s / 2, s / 2, s * 0.36, 0.36);
    ctx.fillStyle = '#ffe27a';
    ctx.fill();
    star4(ctx, s / 2, s / 2, s * 0.15, 0.5);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    return c;
}

// le chocolat chaud de Mamie
export function makeChoc(cs) {
    const s = cs * 0.9;
    const { c, ctx } = mk(s, s);
    ctx.save();
    ctx.scale(s / 40, s / 40);
    ell(ctx, 20, 36, 13, 3, 'rgba(40,70,110,0.3)');
    ctx.strokeStyle = '#c8323a';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(31, 22, 6, -1.2, 1.2);
    ctx.stroke();
    roundRect(ctx, 8, 12, 24, 23, 5);
    ctx.fillStyle = '#e5484d';
    ctx.fill();
    ell(ctx, 20, 13, 12, 3.4, '#6b3a1e');
    ell(ctx, 17, 12.4, 3, 1.4, '#f7e6d0');
    ctx.fillStyle = '#ffffff';
    [[13, 21], [22, 25], [17, 30], [27, 19]].forEach(([x, y]) => {
        ctx.beginPath();
        ctx.arc(x, y, 1.6, 0, TAU);
        ctx.fill();
    });
    ctx.restore();
    return c;
}

// halo (dégradé préparé une fois) : couleur 'r,g,b'
export function makeHalo(rgb) {
    const { c, ctx } = mk(64, 64, 1);
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, `rgba(${rgb},0.75)`);
    g.addColorStop(0.45, `rgba(${rgb},0.25)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return c;
}

// l'arche de glace : fermée (barreaux de givre) ou ouverte (rideau d'aurore)
export function makeGate(cs, open) {
    const w = cs * 1.3;
    const h = cs * 1.5;
    const { c, ctx } = mk(w, h);
    const s = w / 52;
    ctx.save();
    ctx.scale(s, s);
    const H = h / s;
    ell(ctx, 26, H - 4, 24, 4, 'rgba(40,70,110,0.3)');
    // intérieur
    ctx.beginPath();
    ctx.moveTo(10, H - 4);
    ctx.lineTo(10, 26);
    ctx.quadraticCurveTo(26, 6, 42, 26);
    ctx.lineTo(42, H - 4);
    ctx.closePath();
    if (open) {
        const g = ctx.createLinearGradient(0, 10, 0, H);
        g.addColorStop(0, '#fff4b8');
        g.addColorStop(0.5, '#7ef0c4');
        g.addColorStop(1, '#5fb4ff');
        ctx.fillStyle = g;
    } else ctx.fillStyle = '#2a4f7c';
    ctx.fill();
    if (!open) {
        ctx.strokeStyle = '#cfeaff';
        ctx.lineWidth = 2.4;
        for (const x of [17, 26, 35]) {
            ctx.beginPath();
            ctx.moveTo(x, x === 26 ? 14 : 20);
            ctx.lineTo(x, H - 5);
            ctx.stroke();
        }
    }
    // l'arche (blocs de glace)
    ctx.beginPath();
    ctx.moveTo(2, H - 4);
    ctx.lineTo(2, 26);
    ctx.quadraticCurveTo(26, -8, 50, 26);
    ctx.lineTo(50, H - 4);
    ctx.lineTo(42, H - 4);
    ctx.lineTo(42, 26);
    ctx.quadraticCurveTo(26, 6, 10, 26);
    ctx.lineTo(10, H - 4);
    ctx.closePath();
    ctx.fillStyle = open ? '#ffe9a8' : '#e6f4fd';
    ctx.fill();
    ctx.strokeStyle = open ? '#d79b1d' : '#8fb8dc';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    for (const y of [34, 46, 58]) {
        if (y > H - 6) continue;
        ctx.moveTo(2, y);
        ctx.lineTo(10, y);
        ctx.moveTo(42, y);
        ctx.lineTo(50, y);
    }
    ctx.stroke();
    if (open) {
        star4(ctx, 26, 4, 5, 0.35);
        ctx.fillStyle = '#ffd23f';
        ctx.fill();
    }
    ctx.restore();
    c.ay = h - cs * 0.12;
    return c;
}

// petites icônes du panneau : une case de glace fine, de trou de pêche
export function makeTileIcon(kind, size) {
    const { c, ctx } = mk(size, size);
    if (kind === THIN) {
        roundRect(ctx, 1, 1, size - 2, size - 2, size * 0.22);
        ctx.fillStyle = '#9fd8f2';
        ctx.fill();
        ctx.strokeStyle = 'rgba(30,100,160,0.7)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(size * 0.2, size * 0.3);
        ctx.lineTo(size * 0.5, size * 0.5);
        ctx.lineTo(size * 0.8, size * 0.35);
        ctx.moveTo(size * 0.5, size * 0.5);
        ctx.lineTo(size * 0.45, size * 0.85);
        ctx.stroke();
    } else if (kind === HOLE) {
        ell(ctx, size / 2, size / 2, size * 0.46, size * 0.38, '#ffffff');
        ell(ctx, size / 2, size / 2, size * 0.42, size * 0.34, HOLE_COLORS[0]);
        ell(ctx, size / 2, size / 2, size * 0.33, size * 0.26, '#0a2f57');
    } else if (kind === SEA) {
        roundRect(ctx, 1, 1, size - 2, size - 2, size * 0.22);
        ctx.fillStyle = '#16497a';
        ctx.fill();
    } else if (kind === GATE) {
        const g = makeGate(size / 1.3, true);
        ctx.drawImage(g, 0, 0, size, (size * g.h) / g.w);
    }
    return c;
}
