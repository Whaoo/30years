import { Kit, STYLE, STYLE_DEFAULT, hashStr, noise2, h2 } from './kit';

/* global __TEST_MODE__ */

// Sprites des jeux de décembre : peints une seule fois, hors écran, avec les outils des films.
// Le jeu ne fait ensuite que des drawImage (aucun traçage dans la boucle de jeu).
//
// Quatre rendus possibles (en test : &style=crayon | cartoon | decoupe | pixel dans l'adresse) :
// - crayon  : grain de pigment, traits tremblés, papier (le style des films)
// - cartoon : aplats francs cernés d'un gros trait sombre, sans ombrage
// - decoupe : papier découpé, aplats sans contour posés avec une ombre portée
// - pixel   : pixel art à palette limitée, peint en basse résolution, affiché sans lissage
// Chaque sprite déclare son rôle : 'decor' (fonds, personnages) ou 'jeu' (objets manipulés, notes, interface).

export const LOOKS = ['crayon', 'cartoon', 'decoupe', 'pixel'];
const PIXEL = 1 / 2; // en pixel : un pixel de sprite = 2 unités logiques
let look = 'crayon';

// palette du pixel art (42 teintes d'hiver : neige, nuit, bois, laine). Pas de tramage : sur les grands aplats
// (ciel, neige) il faisait un damier qui grésille ; chaque couleur se pose franchement sur la teinte la plus proche.
const PALETTE = ['#141626', '#1f2440', '#2c3466', '#3f4a8a', '#5b3f9a', '#8b3fd0', '#b48ce0', '#2f63d0', '#6a9be0', '#a8cdf0',
    '#0f6b5c', '#18a38d', '#7fd3c8', '#1f6e3e', '#3ca05a', '#9bd46a', '#8a1f2a', '#d8392b', '#ef6f9c', '#f6b3c4',
    '#6b3f22', '#b5713e', '#ee7a2e', '#f3c331', '#ffe9a0', '#e8dcc8', '#f8f4ec', '#ffffff', '#9aa0b8', '#c9d0e4', '#5a5f7a', '#d9b8a0',
    '#eef1f8', '#dde2ef', '#b8c0dc', '#2a2868', '#4e3c86', '#e8c6b0', '#9a3a5a', '#8a5a3a', '#f5f7fc', '#e6eaf4']
    .map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
function quantize(c) {
    const x = c.getContext('2d');
    const img = x.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    for (let j = 0; j < c.height; j++) {
        for (let i = 0; i < c.width; i++) {
            const p = (j * c.width + i) * 4;
            if (d[p + 3] < 110) {
                d[p + 3] = 0;
                continue;
            }
            d[p + 3] = 255;
            const r = d[p];
            const g = d[p + 1];
            const b = d[p + 2];
            let best = 0;
            let bd = 1e9;
            for (let k = 0; k < PALETTE.length; k++) {
                const q = PALETTE[k];
                const dd = (r - q[0]) ** 2 * 0.3 + (g - q[1]) ** 2 * 0.59 + (b - q[2]) ** 2 * 0.11;
                if (dd < bd) {
                    bd = dd;
                    best = k;
                }
            }
            [d[p], d[p + 1], d[p + 2]] = PALETTE[best];
        }
    }
    x.putImageData(img, 0, 0);
}

export function setLook(l) {
    look = LOOKS.includes(l) ? l : 'crayon';
    return look;
}
export function getLook() {
    return look;
}
// rendu demandé dans l'adresse (mode test seulement), sinon le rendu par défaut du jeu
export function lookFromUrl(fallback = 'crayon') {
    if (__TEST_MODE__) {
        const q = new URLSearchParams(window.location.search).get('style');
        if (LOOKS.includes(q)) return q;
    }
    return fallback;
}
// eslint-disable-next-line no-unused-vars
const flatMode = (role) => ({ crayon: false, cartoon: 'cel', decoupe: 'cutout', pixel: 'cel' })[look];
const isFlat = (role) => !!flatMode(role);
// le papier (et son grain) ne va qu'avec le crayon
export const usePaper = (role = 'decor') => !isFlat(role);
// à appeler avant de poser les sprites : en pixel, pas de lissage (les pixels restent carrés)
export function pixelSmoothing(ctx) {
    ctx.imageSmoothingEnabled = look !== 'pixel';
}

// Peint un sprite de w × h (repère logique). En crayon, cartoon et découpé : 2× pour rester net sur Retina ; en pixel : 1/2.
// style : réglages de lumière du plan (voir STYLE dans kit.js), remis à zéro après.
export function sprite(w, h, draw, { seed = 'sprite', scale = 2, style = null, role = 'jeu' } = {}) {
    const sc = look === 'pixel' ? PIXEL : scale;
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w * sc));
    c.height = Math.max(1, Math.ceil(h * sc));
    const x = c.getContext('2d');
    x.scale(sc, sc);
    const saved = { ...STYLE };
    Object.assign(STYLE, STYLE_DEFAULT, style || {}, { flat: flatMode(role), flatEdge: look === 'pixel' ? 3 : 2.4 });
    try {
        draw(Kit(x, hashStr(seed)), x);
    } finally {
        Object.assign(STYLE, saved);
    }
    if (look === 'pixel') quantize(c);
    c.lw = w;
    c.lh = h;
    c.role = role;
    return c;
}

// Pose un sprite centré sur (x, y), avec une échelle et un retournement horizontal éventuels
export function blitCentered(ctx, spr, x, y, s = 1, flip = false) {
    const w = spr.lw * s;
    const h = spr.lh * s;
    if (!flip) {
        ctx.drawImage(spr, x - w / 2, y - h / 2, w, h);
        return;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(-1, 1);
    ctx.drawImage(spr, -w / 2, -h / 2, w, h);
    ctx.restore();
}

// Ton de papier (marbrures chaudes et fibres) à poser en « multiplier » sur un décor déjà peint.
// res < 1 : la texture est calculée en plus petit puis agrandie (beaucoup plus rapide pour un grand décor).
export function paperTone(ctx, W0, H0, strength = 1, res = 1) {
    const w = Math.max(1, Math.round(W0 * res));
    const h = Math.max(1, Math.round(H0 * res));
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let j = 0; j < h; j++) {
        for (let i = 0; i < w; i++) {
            const n = noise2(i * 0.004, j * 0.004) * 0.55 + noise2(i * 0.021 + 9, j * 0.021) * 0.3 + noise2(i * 0.11, j * 0.11 + 3) * 0.15;
            const v = 1 - strength * (0.07 - n * 0.07 + h2(i, j) * 0.035);
            const p = (j * w + i) * 4;
            d[p] = 255 * Math.min(1, v + 0.02);
            d[p + 1] = 255 * Math.min(1, v);
            d[p + 2] = 255 * Math.min(1, v - 0.04 * strength);
            d[p + 3] = 255;
        }
    }
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.getContext('2d').putImageData(img, 0, 0);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(c, 0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
}

// Décor peint puis « papier » ajouté seulement si le rendu le veut. Renvoie le sprite (avec lw/lh).
export function decor(w, h, draw, opts = {}) {
    const spr = sprite(w, h, draw, { ...opts, role: 'decor' });
    if (usePaper('decor')) paperTone(spr.getContext('2d'), w, h, opts.paper ?? 0.7, 0.5);
    return spr;
}
