import { PAL, mamie, penguin, yeti, pine, shade } from '../crayon/kit';
import { sprite, decor } from '../crayon/sprites';

// Le chœur du réveillon : décors (chez Mamie / devant la caverne du Yéti), choristes et notes, peints une fois.
const WARM = { light: Math.PI + 0.3, rim: '#ffb86a', rimAmt: 0.6, shadow: '#3a2a5a', shadowAmt: 0.45 };
const NIGHT = { light: -Math.PI / 2, rim: '#ffd27a', rimAmt: 0.6, shadow: '#141844', shadowAmt: 0.5 };
export const LANE_COL = ['#ef6f9c', '#f3c331', '#18a38d'];
export const LANE_NAME = ['Sopranos', 'Altos', 'Basses'];

// Le salon de Mamie, où le chœur répète : papier peint, lambris, parquet, poêle, fenêtre sur la neige,
// et le portrait de Papi au mur. Les couloirs de notes couvrent le milieu : le décor vit sur les bords.
export function paintRehearsal(W, H) {
    return decor(W, H, (k, x) => {
        // papier peint à rayures
        k.box(-10, -10, W + 20, 360, '#ead2b8', { edge: false, wob: 0, angle: 0.3, len: 30 });
        for (let sx = 12; sx < W; sx += 46) k.box(sx, -10, 16, 360, '#e0c0a4', { edge: false, wob: 0.4, tex: 0.4, seg: 2 });
        // frise sous le plafond
        k.box(-10, -4, W + 20, 12, '#b8604a', { edge: false, seg: 3, tex: 0.5 });
        // lambris et cimaise
        k.box(-10, 300, W + 20, 92, '#9a6a48', { seg: 4, angle: 1.5 });
        for (let px = 20; px < W; px += 80) k.box(px, 316, 60, 62, '#8a5a3a', { seg: 2, tex: 0.5 });
        k.box(-10, 294, W + 20, 10, '#6b3f22', { seg: 3, tex: 0.5 });
        // parquet
        k.box(-10, 388, W + 20, H - 378, '#b07a50', { seg: 4, angle: 0.08, len: 26 });
        for (let r = 0; r < 3; r++) k.line([[-10, 404 + r * 18], [W + 10, 404 + r * 18]], '#8a5a3a', 1.4, { passes: 1, dash: false, alpha: 0.6 });
        // le tapis sous le chœur
        k.shape(k.ellipse(320, 428, 340, 38, 34, 0.015), '#9a3a5a', { angle: 0.05 });
        k.line(k.ellipse(320, 428, 318, 29, 34, 0.01), '#e0a84a', 2.4, { close: true, dash: false, passes: 1 });
        // la fenêtre : nuit, neige qui tombe, rideaux
        k.box(332, 4, 216, 10, '#6b3f22', { seg: 3, tex: 0.4 });
        k.box(372, 16, 136, 92, '#7a4a2e', { seg: 3 });
        k.box(380, 22, 120, 80, '#1d2a6e', { fill: '#1d2a6e', seg: 3, tex: 0.5, light: false });
        k.clip(k.rect(380, 22, 120, 80, 3), false, () => {
            k.dot(478, 40, 9, '#fff3c4', { light: false });
            k.shape(k.ellipse(430, 112, 90, 22, 24, 0.03), '#dfe6f8', { fill: '#eef2fb', tex: 0.5 });
            for (let i = 0; i < 22; i++) k.dot(k.R(382, 498), k.R(24, 96), k.R(0.8, 1.8), '#ffffff', { tex: 0, edge: false });
        });
        k.box(437, 22, 6, 80, '#7a4a2e', { seg: 2, tex: 0.3 });
        k.box(380, 58, 120, 6, '#7a4a2e', { seg: 2, tex: 0.3 });
        k.box(366, 104, 148, 8, '#8a5a3a', { seg: 3, tex: 0.4 });
        for (const [cx, dir] of [[350, 1], [530, -1]]) {
            k.shape([[cx - 18, 10], [cx + 18, 10], [cx + 14 + dir * 8, 70], [cx + 20 * dir, 118], [cx - 20 * dir, 118], [cx - 14 + dir * 4, 70]], '#b8323a', { angle: 1.5 });
            for (let f = -1; f <= 1; f++) k.line([[cx + f * 8, 14], [cx + f * 9 + dir * 4, 112]], '#8a2028', 1.6, { passes: 1, dash: false, alpha: 0.6 });
        }
        // le portrait de Papi (ovale doré)
        const frame = k.ellipse(612, 76, 30, 37, 28, 0.01);
        k.shape(frame, '#c8963a', { angle: -0.6 });
        const inner = k.ellipse(612, 76, 23, 30, 28, 0.01);
        k.shape(inner, '#f2e6cc', { tex: 0.4 });
        k.clip(inner, true, () => penguin(k, 608, 132, 0.42, {
            id: 'papi-portrait', body: '#2e3a5e', face: 1, look: [0.2, 0], blink: false, open: 0, shadow: false, flapL: 0.1, flapR: 0.1,
            hat: (kk, hy) => {
                kk.shape(kk.ellipse(6, hy - 30, 36, 12, 20, 0.02, -0.12), '#3a2f4a', { tex: 0.5 });
                kk.dot(8, hy - 43, 4.5, '#3a2f4a');
            }
        }));
        k.line([[612, 38], [612, 14]], '#6b3f22', 1.4, { passes: 1, dash: false });
        // le poêle en fonte et son tuyau (lumière chaude à gauche)
        k.box(18, -10, 16, 270, '#3a3340', { seg: 4, tex: 0.5 });
        k.box(-6, 250, 66, 112, '#3a3340', { seg: 3 });
        k.box(-10, 244, 74, 12, '#2a2530', { seg: 3, tex: 0.4 });
        k.box(6, 282, 40, 36, '#2a2530', { seg: 2, tex: 0.4 });
        k.box(11, 287, 30, 26, '#ff9a3a', { fill: '#ffb44a', seg: 2, tex: 0.4, light: false });
        k.box(2, 360, 10, 22, '#2a2530', { seg: 1, tex: 0.3 });
        k.box(40, 360, 10, 22, '#2a2530', { seg: 1, tex: 0.3 });
        // Madame Mi, cheffe de chœur, et Mamie qui tricote dans son fauteuil
        penguin(k, 700, 330, 0.7, { id: 'mi', body: '#2c3358', scarf: 1, scarfCol: PAL.pink, stripeCol: '#ffffff', face: -1, flapR: 1.6, look: [-1, -0.2], blink: false });
        k.line([[652, 248], [618, 218]], '#5a3a2a', 3, { dash: false });
        k.box(708, 340, 96, 96, '#7a3a5a', { seg: 3, angle: 1.4 });
        k.box(700, 372, 16, 60, '#6a2f4e', { seg: 2, tex: 0.5 });
        mamie(k, 760, 438, 0.6, { knit: 1, face: -1, happy: true });
    }, { seed: 'repetition', style: WARM });
}

export function paintCave(W, H) {
    return decor(W, H, (k, x) => {
        const sky = k.vg(0, 300, ['#070b2a', '#151d5c', '#2c2a74']);
        k.box(-10, -10, W + 20, 320, sky.col, { fill: sky.fill, angle: 0.05, len: 30, edge: false, wob: 0 });
        for (let i = 0; i < 80; i++) {
            x.fillStyle = `rgba(255,246,214,${k.R(0.3, 0.9)})`;
            x.beginPath();
            x.arc(k.R(0, W), k.R(0, 220), k.R(0.5, 1.6), 0, Math.PI * 2);
            x.fill();
        }
        // la montagne et l'entrée de la caverne du Yéti, à droite
        const top = [[440, 470], [470, 330], [515, 220], [585, 150], [665, 118], [745, 148], [805, 215], [845, 300], [860, 470]];
        k.shape(top, '#3d4a8a', { angle: -1.1, smooth: false });
        // la neige suit exactement l'arête, puis redescend en festons
        const cap = top.slice(2, 8).map(([a, b]) => [a, b - 2]);
        const back = top.slice(2, 8).reverse().map(([a, b], i) => [a + (i % 2 ? 6 : -4), b + 34 + (i % 2 ? 14 : 0)]);
        k.shape(cap.concat(back), '#dfe6f8', { fill: '#eef2fb', tex: 0.6, smooth: false });
        k.shape(k.ellipse(660, 340, 95, 115, 30, 0.04), '#1a1838', { fill: '#141230', tex: 0.4, light: false });
        pine(k, 470, 400, 120, '#1f5f5a');
        pine(k, 800, 410, 100, '#1f5f5a');
        // sol de neige
        const g = k.vg(380, H, ['#c9cde8', '#9aa0d0']);
        k.box(-10, 380, W + 20, H - 370, g.col, { fill: g.fill, angle: 0.05, len: 26, edge: false, wob: 0 });
    }, { seed: 'caverne', style: NIGHT });
}

// le Yéti sur le seuil (peint à part : il apparaît quand la porte « s'ouvre »)
export function paintYeti() {
    return sprite(200, 240, (k) => yeti(k, 100, 232, 0.95, { mood: 'calm', raise: 0.4 }), { seed: 'yeti-seuil', style: NIGHT, role: 'decor' });
}

// les trois choristes, bec fermé / bec ouvert
const SINGERS = [
    { body: '#3b3f6e', scarf: PAL.pink, s: 0.5 },
    { body: '#2c3358', scarf: PAL.yellow, s: 0.56 },
    { body: '#1d2440', scarf: PAL.teal, s: 0.64 }
];
export function paintSingers(night) {
    return SINGERS.map((g, lane) => [0, 1].map((open) => sprite(110, 130, (k) => penguin(k, 55, 124, g.s, {
        id: `chant${lane}`, body: g.body, scarf: 1, scarfCol: g.scarf, stripeCol: '#ffffff', face: 1,
        open: open ? 7 : 0, look: [0.6, -0.4], blink: false, flapL: open ? 0.6 : 0.15, flapR: open ? 0.8 : 0.2, lid: open ? 0 : 0.2, shadow: false
    }), { seed: `chanteur-${lane}-${open}`, style: night ? NIGHT : WARM, role: 'decor' })));
}

// une note : tête ovale au crayon et sa hampe
export function paintNotes() {
    return LANE_COL.map((col, lane) => sprite(40, 56, (k) => {
        k.shape(k.ellipse(18, 42, 13, 9.5, 18, 0.03, -0.35), col, { edgeShade: -0.45, edgeAlpha: 0.8 });
        k.line([[30, 40], [30, 6]], shade(col, -0.45), 3, { dash: false, passes: 2 });
        if (lane !== 2) k.line([[30, 6], [38, 14], [36, 22]], shade(col, -0.45), 2.6, { dash: false, passes: 1 });
    }, { seed: `note-${lane}`, style: WARM }));
}

export function paintLantern() {
    return sprite(30, 46, (k) => {
        k.line([[15, 0], [15, 8]], '#3a2f3a', 2, { dash: false, passes: 1 });
        k.box(5, 8, 20, 30, '#ffd27a', { seg: 2, tex: 0.4 });
        k.box(3, 6, 24, 5, '#5a3a2a', { seg: 2, tex: 0.3 });
        k.box(3, 37, 24, 5, '#5a3a2a', { seg: 2, tex: 0.3 });
    }, { seed: 'lanterne', style: NIGHT });
}

