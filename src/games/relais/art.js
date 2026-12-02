import { TAU, circle, drawPenguin, ellipse, roundRect, text } from '../draw';
import { COLS, ROWS } from './rules.js';

// Les dessins de « Relais Express » : tout est peint une fois dans des canvas hors écran (jamais dans la boucle).
// Objets (tuiles 44 × 44 de référence, peintes en 2,4 ×), objets spéciaux, glace, colis égarés, clients,
// Mamie, la Cheffe Mouette, le sac postal, la poubelle, le décor de chaque service (fenêtre du matin au soir).

const RES = 2.4;
const T = 44; // taille de référence d'une tuile

export const FAM_TINT = { toy: '#e3efff', sweet: '#ffe5ef', deco: '#e2f4e4', elec: '#fff1d2' };
export const FAM_INK = { toy: '#3b6fd1', sweet: '#d2457f', deco: '#2b8a54', elec: '#c98a12' };

function offscreen(w, h, res = RES) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * res);
    c.height = Math.ceil(h * res);
    const x = c.getContext('2d');
    x.scale(res, res);
    return [c, x];
}
// canvas hors écran aux pixels exacts de l'écran (pw × ph) : le décor se recopie sans rééchantillonnage
function offscreenPx(w, h, pw, ph) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, pw);
    c.height = Math.max(1, ph);
    const x = c.getContext('2d');
    x.scale(c.width / w, c.height / h);
    return [c, x];
}

// ---------------------------------------------------------------- les objets
function drawItem(x, fam, lv) {
    const C = (cx, cy, r, c) => circle(x, cx, cy, r, c);
    const R = (rx, ry, w, h, r, c) => {
        roundRect(x, rx, ry, w, h, r);
        x.fillStyle = c;
        x.fill();
    };
    if (fam === 'elec') {
        if (lv === 1) {
            R(-6, -9, 12, 20, 3, '#1d2542');
            R(-6, -9, 12, 7, 3, '#ffd23f');
            R(-2, -12, 4, 3, 1, '#c9d4e6');
        } else if (lv === 2) {
            R(-13, -7, 26, 17, 4, '#d7263d');
            C(-5, 2, 5, '#1d2542');
            R(3, -2, 7, 3, 1, '#ffd36e');
            x.strokeStyle = '#1d2542';
            x.lineWidth = 2;
            x.beginPath();
            x.moveTo(6, -7);
            x.lineTo(11, -14);
            x.stroke();
        } else if (lv === 3) {
            R(-12, -12, 24, 18, 3, '#e8d9b5');
            R(-9, -9, 18, 12, 2, '#1d4d4a');
            R(-6, -6, 8, 2, 1, '#7be0a3');
            R(-6, -2, 11, 2, 1, '#7be0a3');
            R(-11, 7, 22, 5, 2, '#c4b38c');
        } else if (lv === 4) {
            R(-12, -2, 24, 13, 4, '#1d2542');
            x.fillStyle = '#1d2542';
            x.beginPath();
            x.arc(0, -2, 13, Math.PI, 0);
            x.fill();
            C(0, 4, 4, '#c9d4e6');
            R(-4, -14, 8, 4, 2, '#d7263d');
        } else {
            R(-8, -13, 16, 26, 4, '#1d2542');
            R(-6, -10, 12, 18, 2, '#7fc8ff');
            R(-4, -7, 4, 4, 1, '#ffd23f');
            R(1, -7, 4, 4, 1, '#ff8fd0');
            R(-4, -2, 4, 4, 1, '#7be0a3');
            C(0, 10.5, 1.5, '#c9d4e6');
        }
    } else if (fam === 'toy') {
        if (lv === 1) {
            C(0, 0, 8, '#7fc8ff');
            C(-2.5, -2.5, 3, 'rgba(255,255,255,0.8)');
        } else if (lv === 2) {
            x.fillStyle = '#ff9f43';
            x.beginPath();
            x.moveTo(-12, -2);
            x.lineTo(12, -2);
            x.lineTo(0, 12);
            x.fill();
            R(-12, -6, 24, 5, 2, '#ffd36e');
            R(-1.5, -13, 3, 8, 1, '#8a5a34');
        } else if (lv === 3) {
            C(-7, -9, 4, '#a5713f');
            C(7, -9, 4, '#a5713f');
            C(0, -3, 9, '#c4864c');
            C(0, 8, 8, '#c4864c');
            C(0, 0, 4, '#e8c08a');
            C(-3, -5, 1.2, '#1d2542');
            C(3, -5, 1.2, '#1d2542');
            R(-5, 3, 10, 3, 1.5, '#d7263d');
        } else if (lv === 4) {
            R(-8, -10, 16, 10, 2, '#c9d4e6');
            R(-9, 1, 18, 12, 3, '#9fb0c9');
            C(-3, -5, 2, '#d7263d');
            C(3, -5, 2, '#d7263d');
            x.strokeStyle = '#9fb0c9';
            x.lineWidth = 1.5;
            x.beginPath();
            x.moveTo(0, -10);
            x.lineTo(0, -14);
            x.stroke();
            C(0, -15, 1.8, '#ffd23f');
            R(-4, 4, 8, 5, 1, '#3b82f6');
        } else {
            R(-15, -4, 10, 11, 2, '#d7263d');
            R(-4, -8, 17, 15, 3, '#2bb673');
            R(-1, -13, 4, 6, 1, '#1d2542');
            R(5, -5, 5, 4, 1, '#ffd36e');
            C(-11, 9, 3, '#1d2542');
            C(2, 9, 3, '#1d2542');
            C(9, 9, 3, '#1d2542');
            C(1, -15, 2, 'rgba(255,255,255,0.8)');
        }
    } else if (fam === 'sweet') {
        if (lv === 1) {
            // un morceau de sucre (petit cube)
            x.fillStyle = '#ffffff';
            x.beginPath();
            x.moveTo(-9, -4);
            x.lineTo(0, -9);
            x.lineTo(9, -4);
            x.lineTo(0, 1);
            x.closePath();
            x.fill();
            x.fillStyle = '#e3e8f2';
            x.beginPath();
            x.moveTo(-9, -4);
            x.lineTo(0, 1);
            x.lineTo(0, 11);
            x.lineTo(-9, 6);
            x.closePath();
            x.fill();
            x.fillStyle = '#cdd5e4';
            x.beginPath();
            x.moveTo(9, -4);
            x.lineTo(0, 1);
            x.lineTo(0, 11);
            x.lineTo(9, 6);
            x.closePath();
            x.fill();
            C(-3, -5, 1, '#c9d4e6');
            C(3, -4, 1, '#c9d4e6');
            C(-4, 4, 0.9, '#b7c1d4');
            C(4, 6, 0.9, '#aab5ca');
        } else if (lv === 2) {
            x.fillStyle = '#ff8fd0';
            x.beginPath();
            x.moveTo(-13, -6);
            x.lineTo(-6, 0);
            x.lineTo(-13, 6);
            x.moveTo(13, -6);
            x.lineTo(6, 0);
            x.lineTo(13, 6);
            x.fill();
            C(0, 0, 7, '#ff5da8');
            C(-2, -2, 2.2, 'rgba(255,255,255,0.7)');
        } else if (lv === 3) {
            x.strokeStyle = '#d7263d';
            x.lineWidth = 5;
            x.lineCap = 'round';
            x.beginPath();
            x.moveTo(-2, 13);
            x.lineTo(-2, -4);
            x.arc(3, -4, 5, Math.PI, 0);
            x.stroke();
            x.strokeStyle = '#ffffff';
            x.lineWidth = 1.6;
            x.beginPath();
            x.moveTo(-2, 10);
            x.lineTo(-2, 7);
            x.moveTo(-2, 3);
            x.lineTo(-2, 0);
            x.stroke();
            x.lineCap = 'butt';
        } else if (lv === 4) {
            R(-13, -8, 26, 17, 3, '#5b3a22');
            R(-13, -8, 26, 5, 2, '#d7263d');
            C(-7, 3, 3, '#3a2010');
            C(0, 3, 3, '#3a2010');
            C(7, 3, 3, '#3a2010');
            R(-2, -11, 4, 6, 1, '#ffd23f');
        } else {
            x.fillStyle = '#6b3d1e';
            x.beginPath();
            x.moveTo(-14, 9);
            x.quadraticCurveTo(-14, -8, 0, -8);
            x.quadraticCurveTo(14, -8, 14, 9);
            x.closePath();
            x.fill();
            x.strokeStyle = '#8a5a34';
            x.lineWidth = 1.5;
            x.beginPath();
            x.moveTo(-10, 0);
            x.quadraticCurveTo(0, -4, 10, 0);
            x.stroke();
            C(4, -10, 2.5, '#d7263d');
            x.fillStyle = '#2bb673';
            x.beginPath();
            x.moveTo(0, -10);
            x.lineTo(-4, -14);
            x.lineTo(1, -13);
            x.fill();
            R(-15, 9, 30, 3, 1.5, '#f4f7fb');
        }
    } else {
        if (lv === 1) {
            ellipse(x, 0, 0, 7, 10, '#8a5a34');
            x.strokeStyle = '#5b3a22';
            x.lineWidth = 1.2;
            [-4, 0, 4].forEach((yy) => {
                x.beginPath();
                x.moveTo(-6, yy);
                x.lineTo(6, yy);
                x.stroke();
            });
        } else if (lv === 2) {
            C(0, 2, 9, '#d7263d');
            R(-3, -10, 6, 4, 1, '#ffd36e');
            C(-3, -1, 2.5, 'rgba(255,255,255,0.7)');
        } else if (lv === 3) {
            x.strokeStyle = '#2b7f54';
            x.lineWidth = 3;
            x.beginPath();
            x.moveTo(-14, -4);
            x.quadraticCurveTo(0, 8, 14, -4);
            x.stroke();
            ['#ff5d5d', '#ffd23f', '#3b82f6', '#ff8fd0'].forEach((c, i) => C(-10 + i * 7, -1 + Math.sin((i / 3) * Math.PI) * 5, 3.2, c));
        } else if (lv === 4) {
            x.fillStyle = '#ffd23f';
            x.beginPath();
            for (let k = 0; k < 10; k++) {
                const a = -Math.PI / 2 + (k * Math.PI) / 5;
                const r = k % 2 ? 5.5 : 13;
                x.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            x.fill();
            C(0, 0, 3, '#fff6c8');
        } else {
            [[-12, 4, 10], [-8, -4, 7], [-4, -10, 4]].forEach(([top, bot, w]) => {
                x.fillStyle = '#2b7f54';
                x.beginPath();
                x.moveTo(0, top);
                x.lineTo(w, bot + 8);
                x.lineTo(-w, bot + 8);
                x.fill();
            });
            R(-2, 12, 4, 3, 1, '#5b3a22');
            C(-4, 6, 1.6, '#ff5d5d');
            C(4, 2, 1.6, '#3b82f6');
            C(0, -3, 1.6, '#ffd23f');
            C(0, -13, 2.2, '#ffd23f');
        }
    }
}

function drawSpecial(x, sp) {
    if (sp === 'ruban') {
        x.fillStyle = '#e0a51c';
        x.beginPath();
        x.ellipse(-6, -3, 7, 5, -0.5, 0, TAU);
        x.ellipse(6, -3, 7, 5, 0.5, 0, TAU);
        x.fill();
        x.beginPath();
        x.moveTo(-2, 0);
        x.lineTo(-8, 12);
        x.lineTo(-3, 10);
        x.lineTo(0, 13);
        x.lineTo(1, 0);
        x.moveTo(2, 0);
        x.lineTo(8, 12);
        x.lineTo(3, 10);
        x.fill();
        circle(x, 0, -2, 3.5, '#ffd23f');
        circle(x, -7, -4, 2, '#fff3b0');
    } else if (sp === 'ciseaux') {
        x.strokeStyle = '#9aa6c4';
        x.lineWidth = 3;
        x.lineCap = 'round';
        x.beginPath();
        x.moveTo(-9, -11);
        x.lineTo(5, 7);
        x.moveTo(9, -11);
        x.lineTo(-5, 7);
        x.stroke();
        x.strokeStyle = '#d7263d';
        x.lineWidth = 2.6;
        x.beginPath();
        x.arc(-6, 10, 4, 0, TAU);
        x.moveTo(10, 10);
        x.arc(6, 10, 4, 0, TAU);
        x.stroke();
        circle(x, 0, 1, 1.6, '#1d2542');
        x.lineCap = 'butt';
    } else if (sp === 'thermos') {
        roundRect(x, -7, -10, 14, 22, 4);
        x.fillStyle = '#d7263d';
        x.fill();
        roundRect(x, -5, -14, 10, 5, 2);
        x.fillStyle = '#1d2542';
        x.fill();
        roundRect(x, -7, -2, 14, 5, 1);
        x.fillStyle = '#ffffff';
        x.fill();
        x.fillStyle = '#ffd23f';
        x.beginPath();
        x.moveTo(1, -1);
        x.lineTo(-2, 1.5);
        x.lineTo(0, 1.5);
        x.lineTo(-1, 4);
        x.lineTo(2, 1);
        x.lineTo(0, 1);
        x.fill();
        x.strokeStyle = 'rgba(255,255,255,0.8)';
        x.lineWidth = 1.2;
        x.beginPath();
        x.moveTo(-3, -18);
        x.quadraticCurveTo(-5, -21, -2, -23);
        x.moveTo(3, -18);
        x.quadraticCurveTo(1, -21, 4, -23);
        x.stroke();
    } else {
        // sablier
        x.fillStyle = '#8a5a34';
        x.fillRect(-9, -13, 18, 3);
        x.fillRect(-9, 10, 18, 3);
        x.fillStyle = 'rgba(190,225,255,0.9)';
        x.beginPath();
        x.moveTo(-7, -10);
        x.lineTo(7, -10);
        x.lineTo(1.5, 0);
        x.lineTo(7, 10);
        x.lineTo(-7, 10);
        x.lineTo(-1.5, 0);
        x.closePath();
        x.fill();
        x.fillStyle = '#ffd36e';
        x.beginPath();
        x.moveTo(-4, -6);
        x.lineTo(4, -6);
        x.lineTo(0, -1);
        x.fill();
        x.beginPath();
        x.moveTo(-6, 10);
        x.lineTo(6, 10);
        x.lineTo(0, 5);
        x.fill();
    }
}

function tile(x, fill, ink) {
    roundRect(x, 2, 3, T - 4, T - 4, 10);
    x.fillStyle = 'rgba(40,30,20,0.22)';
    x.fill();
    roundRect(x, 2, 1, T - 4, T - 4, 10);
    x.fillStyle = fill;
    x.fill();
    x.strokeStyle = ink;
    x.globalAlpha = 0.35;
    x.lineWidth = 1.2;
    x.stroke();
    x.globalAlpha = 1;
}

// tuiles des objets : sprites[`${fam}${lv}`] et sprites[`sp:${nom}`] ; icônes sans tuile : icons[...]
export function makeItemSprites() {
    const sprites = {};
    const icons = {};
    ['toy', 'sweet', 'deco', 'elec'].forEach((f) => {
        for (let lv = 1; lv <= 5; lv++) {
            const [c, x] = offscreen(T, T);
            tile(x, FAM_TINT[f], FAM_INK[f]);
            x.save();
            x.translate(T / 2, T / 2 - 1);
            drawItem(x, f, lv);
            x.restore();
            // niveau (petite pastille en bas à droite)
            circle(x, T - 9, T - 9, 6, FAM_INK[f]);
            text(x, String(lv), T - 9, T - 5.6, { size: 9, weight: 800, align: 'center', color: '#ffffff' });
            sprites[`${f}${lv}`] = c;
            const [ic, ix] = offscreen(T, T);
            circle(ix, T / 2, T / 2, T / 2 - 1, '#ffffff');
            ix.translate(T / 2, T / 2);
            drawItem(ix, f, lv);
            ix.setTransform(RES, 0, 0, RES, 0, 0);
            circle(ix, T - 8, T - 8, 6, FAM_INK[f]);
            text(ix, String(lv), T - 8, T - 4.6, { size: 9, weight: 800, align: 'center', color: '#ffffff' });
            icons[`${f}${lv}`] = ic;
        }
    });
    ['ruban', 'ciseaux', 'thermos', 'sablier'].forEach((sp) => {
        const [c, x] = offscreen(T, T);
        tile(x, '#fff3c4', '#c98a12');
        x.save();
        x.translate(T / 2, T / 2);
        drawSpecial(x, sp);
        x.restore();
        sprites[`sp:${sp}`] = c;
    });
    // colis égaré : carton ficelé, point d'interrogation
    const [pc, px] = offscreen(T, T);
    roundRect(px, 5, 7, T - 10, T - 12, 4);
    px.fillStyle = '#c9965a';
    px.fill();
    px.fillStyle = '#b07f45';
    px.fillRect(5, 7, T - 10, 6);
    px.fillStyle = '#e9d7b0';
    px.fillRect(T / 2 - 2, 7, 4, T - 12);
    px.fillRect(5, T / 2 + 1, T - 10, 4);
    text(px, '?', T / 2 + 9, T / 2 + 14, { size: 13, weight: 800, align: 'center', color: '#5b3a22' });
    sprites.parcel = pc;
    // glace (2 : épaisse, 1 : fendue)
    [2, 1].forEach((hp) => {
        const [c, x] = offscreen(T, T);
        roundRect(x, 1, 1, T - 2, T - 2, 10);
        x.fillStyle = hp === 2 ? 'rgba(190,226,255,0.86)' : 'rgba(205,234,255,0.66)';
        x.fill();
        x.strokeStyle = 'rgba(255,255,255,0.95)';
        x.lineWidth = 2;
        x.stroke();
        x.strokeStyle = 'rgba(255,255,255,0.9)';
        x.lineWidth = 1.6;
        x.beginPath();
        x.moveTo(8, 12);
        x.lineTo(16, 7);
        x.moveTo(10, 20);
        x.lineTo(22, 9);
        x.stroke();
        if (hp === 1) {
            x.strokeStyle = 'rgba(60,110,170,0.8)';
            x.lineWidth = 1.4;
            x.beginPath();
            x.moveTo(T / 2, 4);
            x.lineTo(T / 2 - 4, 15);
            x.lineTo(T / 2 + 3, 22);
            x.lineTo(T / 2 - 2, 32);
            x.moveTo(T / 2 + 3, 22);
            x.lineTo(T - 8, 26);
            x.stroke();
        }
        sprites[`ice${hp}`] = c;
    });
    return { sprites, icons };
}

// ---------------------------------------------------------------- les personnages
const SCARVES = ['#3b82f6', '#2bb673', '#ff9f43', '#b14a7a', '#e94b4b', '#8b5cf6', '#14b8a6', '#f472b6'];
const HATS = ['beanie', 'beanie', 'beanie', 'none', 'party', 'shades'];

// un client : manchot (le plus souvent) ou phoque ; look = entier tiré du jour
export function clientLook(look, type) {
    if (type === 'vip') return { kind: 'maire' };
    if (look % 9 === 4) return { kind: 'phoque', scarf: SCARVES[look % SCARVES.length] };
    return { kind: 'manchot', scarf: SCARVES[look % SCARVES.length], hat: HATS[Math.floor(look / 8) % HATS.length], hatColor: SCARVES[(look + 3) % SCARVES.length] };
}

function drawMaire(x, cx, feet, h, mood) {
    drawPenguin(x, cx, feet, h, { hat: 'none', scarf: '#1d2542', mood });
    const s = h / 124;
    // écharpe d'élu en bandoulière
    x.save();
    x.translate(cx, feet - 60 * s);
    x.rotate(-0.55);
    ['#2b4fa8', '#f4f7fb', '#d7263d'].forEach((c, i) => {
        x.fillStyle = c;
        x.fillRect(-34 * s, (-6 + i * 4) * s, 68 * s, 4 * s);
    });
    x.restore();
    // haut-de-forme
    const top = feet - 118 * s;
    x.fillStyle = '#14172b';
    roundRect(x, cx - 26 * s, top + 6 * s, 52 * s, 7 * s, 3 * s);
    x.fill();
    roundRect(x, cx - 17 * s, top - 26 * s, 34 * s, 34 * s, 4 * s);
    x.fill();
    x.fillStyle = '#d7263d';
    x.fillRect(cx - 17 * s, top + 1 * s, 34 * s, 5 * s);
}

function drawPhoque(x, cx, feet, h, scarf, mood) {
    const s = h / 124;
    ellipse(x, cx, feet - 34 * s, 34 * s, 36 * s, '#8b97ad');
    ellipse(x, cx, feet - 80 * s, 26 * s, 24 * s, '#97a3b9');
    ellipse(x, cx, feet - 26 * s, 22 * s, 24 * s, '#b3bdcf');
    ellipse(x, cx - 26 * s, feet - 10 * s, 12 * s, 6 * s, '#6f7b92', -0.4);
    ellipse(x, cx + 26 * s, feet - 10 * s, 12 * s, 6 * s, '#6f7b92', 0.4);
    x.fillStyle = scarf;
    roundRect(x, cx - 24 * s, feet - 64 * s, 48 * s, 10 * s, 5 * s);
    x.fill();
    const ey = feet - 86 * s;
    if (mood === 'happy') {
        x.strokeStyle = '#1d2542';
        x.lineWidth = 2.4 * s;
        x.beginPath();
        x.arc(cx - 9 * s, ey + 2 * s, 4 * s, Math.PI * 1.1, Math.PI * 1.9);
        x.moveTo(cx + 13 * s, ey + 2 * s);
        x.arc(cx + 9 * s, ey + 2 * s, 4 * s, Math.PI * 1.1, Math.PI * 1.9);
        x.stroke();
    } else {
        circle(x, cx - 9 * s, ey, mood === 'surprised' ? 5 * s : 4 * s, '#1d2542');
        circle(x, cx + 9 * s, ey, mood === 'surprised' ? 5 * s : 4 * s, '#1d2542');
        circle(x, cx - 8 * s, ey - 1.5 * s, 1.3 * s, '#ffffff');
        circle(x, cx + 10 * s, ey - 1.5 * s, 1.3 * s, '#ffffff');
    }
    ellipse(x, cx, feet - 76 * s, 7 * s, 5 * s, '#4b5569');
    x.strokeStyle = 'rgba(40,50,70,0.6)';
    x.lineWidth = 1 * s;
    x.beginPath();
    [-1, 1].forEach((d) => {
        x.moveTo(cx + d * 6 * s, feet - 74 * s);
        x.lineTo(cx + d * 20 * s, feet - 78 * s);
        x.moveTo(cx + d * 6 * s, feet - 72 * s);
        x.lineTo(cx + d * 20 * s, feet - 70 * s);
    });
    x.stroke();
}

// sprite d'un client (mood : 'normal' | 'happy' | 'surprised'), mis en cache
export function makeClientSprites() {
    const cache = new Map();
    return function get(look, type, mood) {
        const key = `${type === 'vip' ? 'v' : look}|${mood}`;
        let c = cache.get(key);
        if (c) return c;
        const L = clientLook(look, type);
        const [cv, x] = offscreen(110, 140, 2);
        if (L.kind === 'maire') drawMaire(x, 55, 134, 112, mood);
        else if (L.kind === 'phoque') drawPhoque(x, 55, 134, 112, L.scarf, mood);
        else drawPenguin(x, 55, 134, 112, { scarf: L.scarf, hat: L.hat, hatColor: L.hatColor, mood });
        cache.set(key, cv);
        c = cv;
        return c;
    };
}

// Mamie Banquise : châle turquoise, lunettes rondes, bonnet violet à pompon jaune (portrait)
export function makeMamie() {
    const [c, x] = offscreen(64, 64, 2.5);
    ellipse(x, 32, 50, 22, 18, '#4a5384');
    ellipse(x, 32, 54, 13, 10, '#f6eedd');
    x.fillStyle = '#18a594';
    x.beginPath();
    x.moveTo(10, 40);
    x.lineTo(32, 46);
    x.lineTo(54, 40);
    x.lineTo(44, 56);
    x.lineTo(32, 60);
    x.lineTo(20, 56);
    x.closePath();
    x.fill();
    ellipse(x, 32, 30, 17, 15, '#4a5384');
    ellipse(x, 34, 33, 12, 10, '#f6eedd');
    x.strokeStyle = '#6b4b2a';
    x.lineWidth = 1.4;
    x.beginPath();
    x.arc(28, 30, 4.2, 0, TAU);
    x.moveTo(42, 30);
    x.arc(38, 30, 4.2, 0, TAU);
    x.moveTo(32, 30);
    x.lineTo(34, 30);
    x.stroke();
    circle(x, 28, 30, 1.4, '#1d2542');
    circle(x, 38, 30, 1.4, '#1d2542');
    x.fillStyle = '#ff9f43';
    x.beginPath();
    x.moveTo(30, 35);
    x.lineTo(36, 35);
    x.lineTo(33, 39);
    x.fill();
    x.fillStyle = '#7c3aed';
    x.beginPath();
    x.moveTo(15, 24);
    x.quadraticCurveTo(32, 2, 49, 24);
    x.closePath();
    x.fill();
    x.fillStyle = '#6d2fa8';
    roundRect(x, 14, 21, 36, 5, 2.5);
    x.fill();
    circle(x, 32, 8, 4.5, '#ffd23f');
    circle(x, 21, 36, 2.6, 'rgba(255,143,168,0.6)');
    circle(x, 45, 36, 2.6, 'rgba(255,143,168,0.6)');
    return c;
}

// la Cheffe Mouette : la postière du port (casquette bleu nuit à insigne doré)
export function makeMouette() {
    const [c, x] = offscreen(48, 48, 2.5);
    ellipse(x, 24, 32, 13, 10, '#f4f7fb');
    ellipse(x, 14, 31, 9, 5, '#c9d4e6', -0.3);
    circle(x, 30, 20, 9, '#f4f7fb');
    x.fillStyle = '#ffb020';
    x.beginPath();
    x.moveTo(37, 20);
    x.lineTo(46, 22);
    x.lineTo(37, 24);
    x.fill();
    circle(x, 32, 18, 1.6, '#1d2542');
    x.fillStyle = '#1d2a55';
    roundRect(x, 22, 9, 16, 6, 2);
    x.fill();
    roundRect(x, 28, 13, 14, 3, 1.5);
    x.fill();
    circle(x, 30, 12, 1.6, '#ffd23f');
    x.fillStyle = '#8a5a34';
    roundRect(x, 14, 34, 12, 9, 2);
    x.fill();
    return c;
}

// le sac postal (enveloppe cousue, pas de marque) et la poubelle de recyclage
export function makeBag() {
    const [c, x] = offscreen(110, 110, 2);
    ellipse(x, 55, 98, 40, 8, 'rgba(40,25,10,0.25)');
    x.fillStyle = '#c99a5b';
    x.beginPath();
    x.moveTo(20, 30);
    x.quadraticCurveTo(10, 92, 34, 98);
    x.lineTo(78, 98);
    x.quadraticCurveTo(102, 92, 90, 30);
    x.closePath();
    x.fill();
    x.strokeStyle = '#a77a43';
    x.lineWidth = 2;
    x.setLineDash([4, 4]);
    x.beginPath();
    x.moveTo(26, 40);
    x.quadraticCurveTo(20, 86, 38, 92);
    x.moveTo(84, 40);
    x.quadraticCurveTo(92, 86, 74, 92);
    x.stroke();
    x.setLineDash([]);
    ellipse(x, 55, 30, 36, 9, '#a77a43');
    ellipse(x, 55, 28, 30, 6, '#7a5328');
    // objets qui dépassent
    circle(x, 44, 24, 7, '#7fc8ff');
    circle(x, 64, 22, 8, '#d7263d');
    roundRect(x, 50, 12, 10, 14, 2);
    x.fillStyle = '#ffd23f';
    x.fill();
    // l'enveloppe cousue
    roundRect(x, 36, 52, 38, 26, 3);
    x.fillStyle = '#fbf7ec';
    x.fill();
    x.strokeStyle = '#d7263d';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(37, 53);
    x.lineTo(55, 67);
    x.lineTo(73, 53);
    x.stroke();
    circle(x, 55, 70, 4, '#d7263d');
    return c;
}

export function makeBin() {
    const [c, x] = offscreen(80, 90, 2);
    ellipse(x, 40, 84, 28, 5, 'rgba(40,25,10,0.25)');
    roundRect(x, 16, 22, 48, 60, 7);
    x.fillStyle = '#5f8f6a';
    x.fill();
    roundRect(x, 10, 12, 60, 12, 5);
    x.fillStyle = '#4a7556';
    x.fill();
    roundRect(x, 32, 5, 16, 9, 3);
    x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.75)';
    x.lineWidth = 3;
    // flèches du recyclage
    x.beginPath();
    x.arc(40, 52, 13, -2.2, 0.4);
    x.stroke();
    x.beginPath();
    x.arc(40, 52, 13, 1.0, 3.3);
    x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.85)';
    x.beginPath();
    x.moveTo(53, 52);
    x.lineTo(58, 46);
    x.lineTo(49, 46);
    x.fill();
    x.beginPath();
    x.moveTo(27, 52);
    x.lineTo(22, 58);
    x.lineTo(31, 58);
    x.fill();
    return c;
}

// ---------------------------------------------------------------- le décor
const SKIES = [
    ['#bfe3ff', '#e9f6ff'], // 9 h
    ['#8fd0ff', '#d9f0ff'], // 12 h
    ['#7d8aa8', '#b8c3d6'], // 15 h, la tempête
    ['#2a2f63', '#c46d7a'] // 18 h, le soir du réveillon
];

// fond d'un service : mur, étagères de colis, fenêtre, guirlande, comptoir, sol, plateau et cases de l'établi.
// Peint à la taille exacte du canvas de jeu (pw × ph pixels) : une seule copie d'image par trame, sans mise à l'échelle.
export function makeBackground(L, svc, rows, pw, ph) {
    const { W, H } = L;
    const [c, x] = offscreenPx(W, H, pw, ph);
    // sol du relais
    x.fillStyle = '#3a2a20';
    x.fillRect(0, 0, W, H);
    const Z = L.zone;
    // mur du fond (crème) et lambris
    x.fillStyle = '#f3e7cf';
    x.fillRect(Z.x, Z.y, Z.w, Z.h);
    x.fillStyle = '#e8d6b4';
    for (let i = 0; i < Z.w; i += 26) x.fillRect(Z.x + i, Z.y, 2, Z.h);
    // la fenêtre et le ciel du service
    const wx = Z.x + Z.w * 0.36;
    const wy = Z.y + 10;
    const ww = Z.w * 0.28;
    const wh = 64;
    const g = x.createLinearGradient(0, wy, 0, wy + wh);
    g.addColorStop(0, SKIES[svc][0]);
    g.addColorStop(1, SKIES[svc][1]);
    roundRect(x, wx, wy, ww, wh, 6);
    x.fillStyle = g;
    x.fill();
    // toits enneigés dehors
    x.fillStyle = svc === 3 ? '#3b3f6e' : '#dfe9f5';
    x.beginPath();
    x.moveTo(wx, wy + wh);
    x.lineTo(wx, wy + wh - 18);
    x.lineTo(wx + ww * 0.2, wy + wh - 30);
    x.lineTo(wx + ww * 0.42, wy + wh - 18);
    x.lineTo(wx + ww * 0.62, wy + wh - 26);
    x.lineTo(wx + ww, wy + wh - 14);
    x.lineTo(wx + ww, wy + wh);
    x.fill();
    if (svc === 3) {
        [[0.25, 0.75], [0.5, 0.8], [0.78, 0.82]].forEach(([fx, fy]) => {
            x.fillStyle = '#ffd36e';
            x.fillRect(wx + ww * fx, wy + wh * fy, 4, 4);
        });
    }
    x.strokeStyle = '#8a5a34';
    x.lineWidth = 4;
    roundRect(x, wx, wy, ww, wh, 6);
    x.stroke();
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(wx + ww / 2, wy);
    x.lineTo(wx + ww / 2, wy + wh);
    x.moveTo(wx, wy + wh / 2);
    x.lineTo(wx + ww, wy + wh / 2);
    x.stroke();
    // étagères de colis de chaque côté
    const shelf = (sx, sw) => {
        for (let k = 0; k < 2; k++) {
            const sy = Z.y + 36 + k * 44;
            x.fillStyle = '#8a5a34';
            x.fillRect(sx, sy, sw, 5);
            let px = sx + 4;
            let n = 0;
            while (px < sx + sw - 16) {
                const bw = 14 + ((n * 7 + k * 5) % 12);
                const bh = 14 + ((n * 5 + k * 3) % 14);
                x.fillStyle = ['#c9965a', '#b07f45', '#d7a86e', '#9fb0c9', '#d7263d'][(n + k * 2) % 5];
                x.fillRect(px, sy - bh, bw, bh);
                x.fillStyle = 'rgba(255,255,255,0.35)';
                x.fillRect(px + bw / 2 - 1, sy - bh, 2, bh);
                px += bw + 3;
                n += 1;
            }
        }
    };
    shelf(Z.x + 8, wx - Z.x - 18);
    shelf(wx + ww + 10, Z.x + Z.w - (wx + ww) - 18);
    // guirlande en haut
    x.strokeStyle = '#2b7f54';
    x.lineWidth = 3;
    x.beginPath();
    for (let i = 0; i <= 20; i++) {
        const px = Z.x + (i / 20) * Z.w;
        const py = Z.y + 4 + Math.sin((i / 20) * Math.PI * 4) * 3;
        if (i === 0) x.moveTo(px, py);
        else x.lineTo(px, py);
    }
    x.stroke();
    // le comptoir
    const cy = L.counterY;
    x.fillStyle = '#6b4226';
    x.fillRect(Z.x, cy, Z.w, L.counterH);
    x.fillStyle = '#8a5a34';
    x.fillRect(Z.x, cy, Z.w, 9);
    x.fillStyle = '#a77a43';
    x.fillRect(Z.x, cy, Z.w, 3);
    for (let i = 0; i < Z.w; i += 54) {
        x.fillStyle = 'rgba(0,0,0,0.12)';
        x.fillRect(Z.x + i, cy + 12, 2, L.counterH - 12);
    }
    // l'arrière-boutique (sous le comptoir) : plancher
    x.fillStyle = '#4a3426';
    x.fillRect(0, cy + L.counterH, L.portrait ? W : Z.w + 6, H - cy - L.counterH);
    x.fillStyle = 'rgba(0,0,0,0.12)';
    for (let yy = cy + L.counterH + 22; yy < H; yy += 24) x.fillRect(0, yy, L.portrait ? W : Z.w + 6, 2);
    // l'établi : plateau de bois
    const B = L.board;
    const bw = COLS * B.cell;
    const bh = ROWS * B.cell;
    roundRect(x, B.x - 8, B.y - 8, bw + 16, bh + 16, 16);
    x.fillStyle = '#c89a62';
    x.fill();
    roundRect(x, B.x - 4, B.y - 4, bw + 8, bh + 8, 12);
    x.fillStyle = '#e4c28f';
    x.fill();
    x.save();
    x.translate(B.x, B.y);
    paintCells(x, B, rows);
    x.restore();
    return c;
}

// les cases de l'établi (la rangée en travaux tant que la rallonge n'est pas posée)
function paintCells(x, B, rows) {
    for (let i = 0; i < COLS * ROWS; i++) {
        const cx = (i % COLS) * B.cell;
        const cy = Math.floor(i / COLS) * B.cell;
        const open = Math.floor(i / COLS) < rows;
        roundRect(x, cx + 3, cy + 3, B.cell - 6, B.cell - 6, 9);
        x.fillStyle = open ? 'rgba(255,250,238,0.62)' : 'rgba(90,60,30,0.28)';
        x.fill();
    }
    if (rows < ROWS) {
        const y = rows * B.cell;
        x.strokeStyle = 'rgba(90,60,30,0.45)';
        x.lineWidth = 2;
        x.setLineDash([6, 5]);
        x.strokeRect(4, y + 4, COLS * B.cell - 8, B.cell - 8);
        x.setLineDash([]);
        text(x, 'Rangée en travaux (renfort « Rallonge »)', (COLS * B.cell) / 2, y + B.cell / 2 + 5, { size: 12, weight: 700, align: 'center', color: 'rgba(70,45,20,0.75)' });
    }
}
