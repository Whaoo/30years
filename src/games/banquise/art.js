// « La Grande Glissade » : tout ce qui se dessine une fois, hors écran (jamais dans la boucle de jeu) :
// la mer et le ciel, la plaque de banquise d'un niveau avec ses cases, Flocon dans ses poses, les paillettes,
// l'éclat, les glaçons, la balise, le traîneau de Mamie et les halos. La boucle ne fait que des drawImage.
import { drawPenguin, roundRect, TAU } from '../draw';
import { ARROW, EXIT, HOLE, ICE, ROCK, SNOW, THIN, WATER, eff } from './engine';

export const RES = 2; // résolution des images préparées (× le repère du jeu) : net sur écran Retina
export const HOLE_COLORS = ['#ff7a59', '#5fd38a'];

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

// bruit fixe par case (les mêmes rayures et les mêmes rochers à chaque dessin)
function noise(a, b) {
    let h = (Math.imul(a + 1, 374761393) + Math.imul(b + 7, 668265263)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------------------------------------------------------------- la mer, le ciel, l'aurore
export function makeSea(W, H) {
    const { c, ctx } = mk(W, H, 1.5);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#071330');
    g.addColorStop(0.45, '#0c2550');
    g.addColorStop(1, '#134a78');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // aurore : quelques voiles verts et bleus en haut
    for (let k = 0; k < 3; k++) {
        const y0 = H * (0.06 + k * 0.07);
        const ag = ctx.createLinearGradient(0, y0 - 40, 0, y0 + 60);
        ag.addColorStop(0, 'rgba(90,255,190,0)');
        ag.addColorStop(0.5, k === 1 ? 'rgba(120,190,255,0.13)' : 'rgba(90,255,190,0.12)');
        ag.addColorStop(1, 'rgba(90,255,190,0)');
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.moveTo(0, y0 + 40);
        for (let x = 0; x <= W; x += 20) ctx.lineTo(x, y0 + Math.sin(x / (90 + k * 30) + k * 2) * 22 + Math.sin(x / 37 + k) * 6);
        ctx.lineTo(W, y0 + 70);
        for (let x = W; x >= 0; x -= 20) ctx.lineTo(x, y0 + 50 + Math.sin(x / (110 + k * 20) + k) * 18);
        ctx.closePath();
        ctx.fill();
    }
    // étoiles
    for (let i = 0; i < 90; i++) {
        const x = noise(i, 1) * W;
        const y = noise(i, 2) * H * 0.5;
        ctx.globalAlpha = 0.25 + noise(i, 3) * 0.6;
        ctx.fillStyle = '#fff';
        ctx.fillRect(x, y, noise(i, 4) < 0.15 ? 2 : 1.2, noise(i, 4) < 0.15 ? 2 : 1.2);
    }
    ctx.globalAlpha = 1;
    // vaguelettes et petits glaçons qui dérivent
    ctx.strokeStyle = 'rgba(160,210,255,0.10)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 40; i++) {
        const x = noise(i, 5) * W;
        const y = H * 0.45 + noise(i, 6) * H * 0.55;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 10, y - 4, x + 20, y);
        ctx.stroke();
    }
    // (sur les côtés et en bas : jamais derrière les textes du milieu)
    for (let i = 0; i < 14; i++) {
        const side = noise(i, 7);
        const x = side < 0.5 ? side * 0.36 * W : W - (side - 0.5) * 0.36 * W;
        const y = H * 0.55 + noise(i, 8) * H * 0.45;
        const r = 6 + noise(i, 9) * 16;
        ctx.fillStyle = 'rgba(40,90,140,0.6)';
        ctx.beginPath();
        ctx.ellipse(x, y + 3, r, r * 0.4, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(220,238,252,0.85)';
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.38, 0, 0, TAU);
        ctx.fill();
    }
    return c;
}

// ---------------------------------------------------------------- les cases
function blob(ctx, x, y, r, k, seed, wob = 0.18) {
    ctx.beginPath();
    for (let i = 0; i <= k; i++) {
        const a = (i / k) * TAU;
        const rr = r * (1 - wob / 2 + noise(seed, i % k) * wob);
        const px = x + Math.cos(a) * rr;
        const py = y + Math.sin(a) * rr * 0.86;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
}

function iceFloor(ctx, x, y, cs, c, tint = null) {
    const odd = (Math.floor(x / cs) + Math.floor(y / cs)) % 2;
    ctx.fillStyle = tint || (odd ? '#d6eaf8' : '#dcedfa');
    ctx.fillRect(x, y, cs, cs);
    // un reflet et, une case sur trois, une fine rayure de patin (discrets : rien à voir avec les fêlures de la glace fine)
    ctx.lineWidth = Math.max(0.6, cs * 0.018);
    for (let k = 0; k < 2; k++) {
        if (k === 0 && noise(c, 9) > 0.33) continue;
        const a = 0.5 + noise(c, 10 + k) * 0.6;
        const mx = x + cs * (0.25 + noise(c, 12 + k) * 0.5);
        const my = y + cs * (0.25 + noise(c, 14 + k) * 0.5);
        const l = cs * (0.08 + noise(c, 16 + k) * 0.12);
        ctx.strokeStyle = k ? 'rgba(255,255,255,0.6)' : 'rgba(120,170,215,0.16)';
        ctx.beginPath();
        ctx.moveTo(mx - Math.cos(a) * l, my - Math.sin(a) * l);
        ctx.lineTo(mx + Math.cos(a) * l, my + Math.sin(a) * l);
        ctx.stroke();
    }
}

function rock(ctx, x, y, cs, c) {
    const mx = x + cs / 2;
    const my = y + cs / 2;
    ctx.fillStyle = 'rgba(30,70,120,0.22)';
    ctx.beginPath();
    ctx.ellipse(mx + cs * 0.05, my + cs * 0.24, cs * 0.42, cs * 0.17, 0, 0, TAU);
    ctx.fill();
    blob(ctx, mx, my + cs * 0.04, cs * 0.42, 9, c * 3 + 1);
    ctx.fillStyle = '#5e6f8e';
    ctx.fill();
    blob(ctx, mx - cs * 0.04, my - cs * 0.02, cs * 0.34, 8, c * 3 + 2);
    ctx.fillStyle = '#7d8eab';
    ctx.fill();
    // chapeau de neige
    blob(ctx, mx - cs * 0.06, my - cs * 0.12, cs * 0.22, 7, c * 3 + 3, 0.3);
    ctx.fillStyle = '#f4f9ff';
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(mx + cs * 0.14, my + cs * 0.08, cs * 0.06, cs * 0.04, -0.5, 0, TAU);
    ctx.fill();
}

function snow(ctx, x, y, cs, c) {
    const mx = x + cs / 2;
    const my = y + cs / 2;
    ctx.fillStyle = '#c3dbef';
    ctx.beginPath();
    ctx.ellipse(mx, my + cs * 0.2, cs * 0.44, cs * 0.18, 0, 0, TAU);
    ctx.fill();
    const bumps = [[-0.17, 0.04, 0.24], [0.15, 0.06, 0.22], [0, -0.06, 0.25]];
    bumps.forEach(([dx, dy, r], i) => {
        ctx.fillStyle = i === 2 ? '#ffffff' : '#f1f7fd';
        ctx.beginPath();
        ctx.arc(mx + dx * cs + (noise(c, i) - 0.5) * cs * 0.06, my + dy * cs, r * cs, 0, TAU);
        ctx.fill();
    });
    ctx.fillStyle = 'rgba(170,205,235,0.55)';
    ctx.beginPath();
    ctx.ellipse(mx + cs * 0.12, my + cs * 0.16, cs * 0.2, cs * 0.06, 0, 0, TAU);
    ctx.fill();
}

function water(ctx, x, y, cs, c, shards) {
    const mx = x + cs / 2;
    const my = y + cs / 2;
    blob(ctx, mx, my, cs * 0.46, 10, c * 5 + 1, 0.16);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    blob(ctx, mx, my, cs * 0.41, 10, c * 5 + 2, 0.16);
    ctx.fillStyle = '#0f3a66';
    ctx.fill();
    blob(ctx, mx - cs * 0.03, my - cs * 0.04, cs * 0.3, 9, c * 5 + 3, 0.2);
    ctx.fillStyle = '#17518a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,215,255,0.5)';
    ctx.lineWidth = Math.max(0.8, cs * 0.03);
    for (let k = 0; k < 2; k++) {
        const yy = my - cs * 0.08 + k * cs * 0.15;
        ctx.beginPath();
        ctx.moveTo(mx - cs * 0.16, yy);
        ctx.quadraticCurveTo(mx - cs * 0.06, yy - cs * 0.05, mx + cs * 0.04, yy);
        ctx.stroke();
    }
    if (shards) {
        // morceaux de glace fine flottants
        ctx.fillStyle = 'rgba(205,232,250,0.95)';
        for (let k = 0; k < 4; k++) {
            const a = noise(c, 40 + k) * TAU;
            const r = cs * (0.16 + noise(c, 44 + k) * 0.14);
            const sx = mx + Math.cos(a) * r;
            const sy = my + Math.sin(a) * r * 0.8;
            const s = cs * (0.05 + noise(c, 48 + k) * 0.05);
            ctx.beginPath();
            ctx.moveTo(sx - s, sy);
            ctx.lineTo(sx, sy - s * 0.8);
            ctx.lineTo(sx + s * 1.2, sy + s * 0.2);
            ctx.lineTo(sx, sy + s * 0.7);
            ctx.closePath();
            ctx.fill();
        }
    }
}

function thin(ctx, x, y, cs, c) {
    ctx.fillStyle = '#a9d3ef';
    ctx.fillRect(x, y, cs, cs);
    ctx.fillStyle = 'rgba(120,180,225,0.55)';
    for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.ellipse(x + cs * (0.2 + noise(c, 20 + k) * 0.6), y + cs * (0.2 + noise(c, 23 + k) * 0.6), cs * 0.16, cs * 0.1, noise(c, 26 + k) * 3, 0, TAU);
        ctx.fill();
    }
    // fêlures en étoile
    const cx = x + cs * (0.35 + noise(c, 30) * 0.3);
    const cy = y + cs * (0.35 + noise(c, 31) * 0.3);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = Math.max(0.8, cs * 0.028);
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
        const a = (k / 5) * TAU + noise(c, 32 + k);
        const l = cs * (0.22 + noise(c, 37 + k) * 0.2);
        ctx.moveTo(cx, cy);
        const bx = cx + Math.cos(a) * l * 0.55;
        const by = cy + Math.sin(a) * l * 0.55;
        ctx.lineTo(bx, by);
        ctx.lineTo(cx + Math.cos(a + 0.25) * l, cy + Math.sin(a + 0.25) * l);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(70,130,190,0.45)';
    ctx.lineWidth = Math.max(0.6, cs * 0.02);
    ctx.setLineDash([cs * 0.08, cs * 0.06]);
    ctx.strokeRect(x + cs * 0.06, y + cs * 0.06, cs * 0.88, cs * 0.88);
    ctx.setLineDash([]);
}

function filledHole(ctx, x, y, cs, c) {
    // le glaçon a coulé : un carré de glace neuve, bien lisse
    iceFloor(ctx, x, y, cs, c, '#c9e6f7');
    roundRect(ctx, x + cs * 0.12, y + cs * 0.12, cs * 0.76, cs * 0.76, cs * 0.12);
    ctx.fillStyle = '#b5ddf4';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = Math.max(0.8, cs * 0.03);
    ctx.stroke();
}

function arrowTile(ctx, x, y, cs, d) {
    ctx.fillStyle = '#9fe1f1';
    ctx.fillRect(x, y, cs, cs);
    ctx.save();
    ctx.translate(x + cs / 2, y + cs / 2);
    ctx.rotate((d * Math.PI) / 2);
    // lignes de courant
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = Math.max(0.8, cs * 0.025);
    for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(-cs * 0.44, k * cs * 0.3);
        ctx.lineTo(cs * 0.44, k * cs * 0.3);
        ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#2f8fb5';
    ctx.lineWidth = Math.max(1, cs * 0.04);
    for (let k = 0; k < 2; k++) {
        const ox = -cs * 0.14 + k * cs * 0.22;
        ctx.beginPath();
        ctx.moveTo(ox - cs * 0.1, -cs * 0.2);
        ctx.lineTo(ox + cs * 0.1, 0);
        ctx.lineTo(ox - cs * 0.1, cs * 0.2);
        ctx.lineTo(ox - cs * 0.02, 0);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
    }
    ctx.restore();
}

function fishingHole(ctx, x, y, cs, color) {
    const mx = x + cs / 2;
    const my = y + cs / 2;
    ctx.fillStyle = 'rgba(30,70,120,0.2)';
    ctx.beginPath();
    ctx.ellipse(mx, my + cs * 0.06, cs * 0.38, cs * 0.3, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(mx, my, cs * 0.36, cs * 0.3, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#0a2846';
    ctx.beginPath();
    ctx.ellipse(mx, my + cs * 0.01, cs * 0.25, cs * 0.2, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#16497a';
    ctx.beginPath();
    ctx.ellipse(mx - cs * 0.04, my - cs * 0.03, cs * 0.12, cs * 0.07, 0, 0, TAU);
    ctx.fill();
    // petit fanion de la même couleur
    ctx.strokeStyle = '#6b4a2b';
    ctx.lineWidth = Math.max(1, cs * 0.035);
    ctx.beginPath();
    ctx.moveTo(mx + cs * 0.3, my + cs * 0.12);
    ctx.lineTo(mx + cs * 0.3, my - cs * 0.36);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(mx + cs * 0.3, my - cs * 0.36);
    ctx.lineTo(mx + cs * 0.47, my - cs * 0.28);
    ctx.lineTo(mx + cs * 0.3, my - cs * 0.2);
    ctx.closePath();
    ctx.fill();
}

function exitFloor(ctx, x, y, cs) {
    const mx = x + cs / 2;
    const my = y + cs / 2;
    ctx.strokeStyle = 'rgba(255,190,70,0.75)';
    ctx.lineWidth = Math.max(1, cs * 0.05);
    ctx.setLineDash([cs * 0.1, cs * 0.07]);
    ctx.beginPath();
    ctx.ellipse(mx, my + cs * 0.16, cs * 0.36, cs * 0.2, 0, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
}

function startMark(ctx, x, y, cs) {
    const mx = x + cs / 2;
    const my = y + cs / 2;
    ctx.strokeStyle = 'rgba(70,120,180,0.35)';
    ctx.lineWidth = Math.max(1, cs * 0.035);
    ctx.beginPath();
    ctx.ellipse(mx, my + cs * 0.18, cs * 0.3, cs * 0.14, 0, 0, TAU);
    ctx.stroke();
}

// une case seule (aussi pour les cartes des mondes) : t = type affiché
export function paintTile(ctx, t, x, y, cs, c = 0, aux = 0, color = HOLE_COLORS[0]) {
    if (t === ROCK || t === SNOW || t === ICE || t === EXIT) iceFloor(ctx, x, y, cs, c);
    if (t === ROCK) rock(ctx, x, y, cs, c);
    else if (t === SNOW) snow(ctx, x, y, cs, c);
    else if (t === WATER) {
        iceFloor(ctx, x, y, cs, c);
        water(ctx, x, y, cs, c, false);
    } else if (t === 'broken') {
        ctx.fillStyle = '#a9d3ef';
        ctx.fillRect(x, y, cs, cs);
        water(ctx, x, y, cs, c, true);
    } else if (t === 'filled') filledHole(ctx, x, y, cs, c);
    else if (t === THIN) thin(ctx, x, y, cs, c);
    else if (t === ARROW) arrowTile(ctx, x, y, cs, aux);
    else if (t === HOLE) {
        iceFloor(ctx, x, y, cs, c);
        fishingHole(ctx, x, y, cs, color);
    } else if (t === EXIT) exitFloor(ctx, x, y, cs);
}

// ---------------------------------------------------------------- la plaque d'un niveau (dans un état donné)
// Renvoie { c (image), m (marge autour de la grille) } ; à refaire seulement quand la glace casse ou qu'un trou est bouché.
export function paintBoard(L, broken, filled, cs) {
    const m = Math.round(cs * 0.32);
    const thick = Math.round(cs * 0.22);
    const gw = L.w * cs;
    const gh = L.h * cs;
    const { c, ctx } = mk(gw + 2 * m, gh + 2 * m + thick);
    // l'épaisseur de la plaque, puis le dessus
    roundRect(ctx, 0, thick, gw + 2 * m, gh + 2 * m, m * 1.4);
    ctx.fillStyle = '#4f86ba';
    ctx.fill();
    roundRect(ctx, 0, thick * 0.55, gw + 2 * m, gh + 2 * m, m * 1.4);
    ctx.fillStyle = '#7fb3de';
    ctx.fill();
    roundRect(ctx, 0, 0, gw + 2 * m, gh + 2 * m, m * 1.4);
    ctx.fillStyle = '#f3f9fe';
    ctx.fill();
    // congère de bordure
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = m * 0.6;
    roundRect(ctx, m * 0.35, m * 0.35, gw + m * 1.3, gh + m * 1.3, m);
    ctx.stroke();
    for (let cidx = 0; cidx < L.n; cidx++) paintCell(ctx, L, cidx, broken, filled, cs, m);
    // quadrillage discret
    ctx.strokeStyle = 'rgba(110,160,205,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < L.w; i++) {
        ctx.moveTo(m + i * cs, m);
        ctx.lineTo(m + i * cs, m + gh);
    }
    for (let j = 1; j < L.h; j++) {
        ctx.moveTo(m, m + j * cs);
        ctx.lineTo(m + gw, m + j * cs);
    }
    ctx.stroke();
    return { c, m, broken, filled };
}

function paintCell(ctx, L, cidx, broken, filled, cs, m) {
    const x = m + (cidx % L.w) * cs;
    const y = m + Math.floor(cidx / L.w) * cs;
    let t = eff(L, cidx, broken, filled);
    const orig = L.tile[cidx];
    if ((orig === WATER || orig === THIN) && t === ICE) t = 'filled';
    else if (orig === THIN && t === WATER) t = 'broken';
    paintTile(ctx, t, x, y, cs, cidx, L.aux[cidx], HOLE_COLORS[L.holeColor ? L.holeColor[cidx] || 0 : 0]);
    if (cidx === L.start && !L.final) startMark(ctx, x, y, cs);
}

// La glace casse, un trou est bouché (ou on annule) : on ne repeint que les cases qui ont changé (une plaque entière
// coûte 10 à 15 ms, une case une fraction de milliseconde)
export function patchBoard(B, L, broken, filled, cs) {
    const ctx = B.c.getContext('2d');
    const res = B.c.width / B.c.w;
    ctx.setTransform(res, 0, 0, res, 0, 0);
    L.wet.forEach((cidx) => {
        if (eff(L, cidx, B.broken, B.filled) === eff(L, cidx, broken, filled)) return;
        const x = B.m + (cidx % L.w) * cs;
        const y = B.m + Math.floor(cidx / L.w) * cs;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, cs, cs);
        ctx.clip();
        paintCell(ctx, L, cidx, broken, filled, cs, B.m);
        ctx.strokeStyle = 'rgba(110,160,205,0.22)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, cs, cs);
        ctx.restore();
    });
    B.broken = broken;
    B.filled = filled;
}

// ---------------------------------------------------------------- sprites
// Flocon (bonnet bleu, écharpe rouge) : 4 humeurs × nageoires baissées/levées × deux sens
export function makePenguins() {
    const out = {};
    ['normal', 'happy', 'surprised', 'dizzy'].forEach((mood) => {
        [0, 1].forEach((up) => {
            [1, -1].forEach((facing) => {
                const { c, ctx } = mk(112, 124);
                drawPenguin(ctx, 56, 116, 124, { scarf: '#e94b4b', mood, flip: up ? -1.7 : -0.25, facing });
                out[`${mood}${up}${facing}`] = c;
            });
        });
    });
    return out;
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

function star4(ctx, x, y, r, inner) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 4;
        const rr = i % 2 ? r * inner : r;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
}

// une paillette d'étoile (dorée)
export function makeSparkle() {
    const { c, ctx } = mk(48, 48);
    star4(ctx, 24, 24, 21, 0.3);
    ctx.fillStyle = '#ffb627';
    ctx.fill();
    star4(ctx, 24, 24, 16, 0.32);
    ctx.fillStyle = '#ffe27a';
    ctx.fill();
    star4(ctx, 24, 24, 7, 0.45);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    return c;
}

// l'éclat de l'Étoile : un cristal doré et bleu
export function makeShard() {
    const { c, ctx } = mk(56, 72);
    const pts = [[28, 2], [44, 22], [38, 66], [18, 70], [10, 26]];
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    const g = ctx.createLinearGradient(10, 0, 46, 70);
    g.addColorStop(0, '#fff6c8');
    g.addColorStop(0.5, '#ffd23f');
    g.addColorStop(1, '#7fd4ff');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.moveTo(28, 2);
    ctx.lineTo(24, 40);
    ctx.lineTo(10, 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(40,120,200,0.25)';
    ctx.beginPath();
    ctx.moveTo(44, 22);
    ctx.lineTo(24, 40);
    ctx.lineTo(38, 66);
    ctx.closePath();
    ctx.fill();
    return c;
}

// un glaçon (cube de glace translucide)
export function makeBlock() {
    const { c, ctx } = mk(64, 70);
    ctx.fillStyle = 'rgba(30,70,120,0.25)';
    ctx.beginPath();
    ctx.ellipse(33, 62, 28, 7, 0, 0, TAU);
    ctx.fill();
    roundRect(ctx, 5, 14, 54, 48, 9);
    ctx.fillStyle = '#7cc3ea';
    ctx.fill();
    roundRect(ctx, 5, 6, 54, 46, 9);
    ctx.fillStyle = '#c4ecff';
    ctx.fill();
    roundRect(ctx, 10, 10, 44, 20, 7);
    ctx.fillStyle = '#e8f8ff';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(14, 40);
    ctx.lineTo(24, 18);
    ctx.moveTo(22, 44);
    ctx.lineTo(28, 30);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(40,110,170,0.55)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, 5, 6, 54, 56, 9);
    ctx.stroke();
    return c;
}

// la balise : un mât, une lanterne (éteinte ou allumée) et un fanion
export function makeBeacon(lit) {
    const { c, ctx } = mk(48, 80);
    ctx.fillStyle = 'rgba(30,70,120,0.25)';
    ctx.beginPath();
    ctx.ellipse(24, 74, 14, 4.5, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#7a5531';
    ctx.fillRect(21.5, 26, 5, 48);
    ctx.fillStyle = '#5c3e22';
    ctx.fillRect(25, 26, 1.5, 48);
    // fanion rayé
    ctx.fillStyle = '#e94b4b';
    ctx.beginPath();
    ctx.moveTo(26.5, 30);
    ctx.lineTo(44, 36);
    ctx.lineTo(26.5, 42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(32, 32.5, 3, 7);
    // lanterne
    roundRect(ctx, 13, 6, 22, 22, 5);
    ctx.fillStyle = '#2b3550';
    ctx.fill();
    roundRect(ctx, 16, 9, 16, 16, 3);
    ctx.fillStyle = lit ? '#ffd36e' : '#55688c';
    ctx.fill();
    if (lit) {
        ctx.fillStyle = '#fff8d8';
        ctx.beginPath();
        ctx.arc(24, 17, 4.5, 0, TAU);
        ctx.fill();
    }
    ctx.fillStyle = '#2b3550';
    ctx.beginPath();
    ctx.moveTo(11, 7);
    ctx.lineTo(24, 0);
    ctx.lineTo(37, 7);
    ctx.closePath();
    ctx.fill();
    return c;
}

// le traîneau de Mamie (la sortie du dernier niveau)
export function makeSled() {
    const { c, ctx } = mk(72, 52);
    ctx.fillStyle = 'rgba(30,70,120,0.25)';
    ctx.beginPath();
    ctx.ellipse(36, 46, 32, 5, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#c62f2f';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(6, 42);
    ctx.lineTo(60, 42);
    ctx.quadraticCurveTo(70, 42, 68, 32);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(18, 42);
    ctx.lineTo(18, 32);
    ctx.moveTo(48, 42);
    ctx.lineTo(48, 32);
    ctx.stroke();
    roundRect(ctx, 6, 18, 54, 16, 4);
    ctx.fillStyle = '#9a6a3c';
    ctx.fill();
    ctx.fillStyle = '#b98550';
    for (let i = 0; i < 4; i++) ctx.fillRect(9 + i * 13, 20, 10, 12);
    // couverture à carreaux de Mamie
    roundRect(ctx, 12, 8, 30, 14, 4);
    ctx.fillStyle = '#e94b4b';
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(20, 8, 3, 14);
    ctx.fillRect(31, 8, 3, 14);
    ctx.fillRect(12, 13, 30, 3);
    ctx.lineCap = 'butt';
    return c;
}

// une petite image de case pour les cartes des mondes
export function tileIcon(t, aux = 0, color = HOLE_COLORS[0], cs = 44) {
    const { c, ctx } = mk(cs, cs);
    roundRect(ctx, 0, 0, cs, cs, cs * 0.18);
    ctx.save();
    ctx.clip();
    paintTile(ctx, t, 0, 0, cs, 7, aux, color);
    ctx.restore();
    return c;
}
