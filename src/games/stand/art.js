import { PAL, mamie, penguin, snowman, house, shade } from '../crayon/kit';
import { sprite, decor } from '../crayon/sprites';

// Le stand du marché : décor du marché de Noël, Mamie qui tricote, clients et tricots, peints une fois.
const DUSK = { light: -2.0, rim: '#ffd9a0', rimAmt: 0.55, shadow: '#2a2560', shadowAmt: 0.42 };

// name : la couleur seule (« bleu ») ; f / fp : accordée à un mot féminin (« écharpe bleue », « moufles bleues »)
export const YARN = [
    { id: 'rouge', col: '#d8392b', name: 'rouge', f: 'rouge', fp: 'rouges' },
    { id: 'jaune', col: '#f3c331', name: 'jaune', f: 'jaune', fp: 'jaunes' },
    { id: 'bleu', col: '#2f63d0', name: 'bleu', f: 'bleue', fp: 'bleues' },
    { id: 'vert', col: '#1f9c7c', name: 'vert', f: 'verte', fp: 'vertes' },
    { id: 'violet', col: '#8b3fd0', name: 'violet', f: 'violette', fp: 'violettes' }
];
// mêmes prix et rangs que l'épisode 3 : bonnet 3 rangs 12 sous, écharpe 4 rangs 18 sous, moufles 3 rangs 10 sous (laine : 20 sous)
export const ITEMS = [
    { id: 'bonnet', name: 'bonnet', g: 'name', rows: 3, price: 12 },
    { id: 'echarpe', name: 'écharpe', g: 'f', rows: 4, price: 18 },
    { id: 'moufles', name: 'moufles', g: 'fp', rows: 3, price: 10 }
];

export function paintBackground(W, H) {
    return decor(W, H, (k, x) => {
        const sky = k.vg(0, 300, ['#121a4a', '#2c2a72', '#5a3f8a', '#a86a8a']);
        k.box(-10, -10, W + 20, 320, sky.col, { fill: sky.fill, angle: 0.05, len: 28, edge: false, wob: 0 });
        for (let i = 0; i < 60; i++) {
            x.fillStyle = `rgba(255,246,214,${k.R(0.3, 0.9)})`;
            x.beginPath();
            x.arc(k.R(0, W), k.R(0, 170), k.R(0.5, 1.5), 0, Math.PI * 2);
            x.fill();
        }
        k.ridge(250, 50, 0.01, '#3a3478', 4, { bottom: 330 });
        // les chalets du marché, au fond
        [[20, 262, 110, 80, '#e7c39a', PAL.red], [150, 255, 100, 70, '#cfe0d8', PAL.blue], [470, 258, 104, 76, '#e9cfe0', PAL.purple]]
            .forEach(([hx, hy, w, h, wc, rc]) => house(k, hx, hy, w, h, wc, rc, 1));
        // le stand du comité des fêtes (le Gros Bonhomme), clinquant, à droite
        k.box(600, 170, 190, 110, '#f6e6b8', { seg: 4 });
        k.shape([[588, 176], [695, 120], [802, 176]], PAL.red, { smooth: false });
        k.box(612, 186, 166, 26, PAL.gold, { seg: 3, tex: 0.4 });
        x.font = '800 13px "Bricolage Grotesque", system-ui, sans-serif';
        x.textAlign = 'center';
        x.fillStyle = '#7a2a1a';
        x.fillText('COMITÉ DES FÊTES', 695, 204);
        snowman(k, 660, 282, 0.42, { id: 'gb', hat: true, mood: 'grumpy' });
        // sol de neige piétinée
        const g = k.vg(280, H, ['#e6e8f4', '#c9c6e2']);
        k.box(-10, 280, W + 20, H - 270, g.col, { fill: g.fill, angle: 0.06, len: 26, edge: false, wob: 0 });
        // guirlande du marché
        const pts = [];
        for (let i = 0; i <= 16; i++) pts.push([i * (W / 16), 60 + Math.sin((i / 16) * Math.PI * 3) * 14 + 10]);
        k.line(pts, '#3b2f4a', 1.4, { passes: 1, dash: false });
        x.globalAlpha = 1;
    }, { seed: 'marche', style: DUSK });
}

// la table de Mamie (devant Mamie) : nappe, panneau en carton
export function paintTable() {
    return sprite(470, 120, (k, x) => {
        k.box(10, 18, 450, 26, '#a8673a', { seg: 5 });
        k.box(0, 34, 470, 70, '#f6efe2', { seg: 6, angle: 1.4 });
        k.clip(k.rect(0, 34, 470, 70, 6), false, () => {
            for (let i = 0; i < 12; i++) k.box(i * 40, 34, 20, 70, PAL.red, { seg: 2, edge: false, tex: 0.6 });
        });
        k.box(20, 100, 14, 20, '#5a3a2a', { seg: 1 });
        k.box(436, 100, 14, 20, '#5a3a2a', { seg: 1 });
        k.shape([[300, 22], [400, 18], [404, -6], [298, -2]], '#e8c99a', { tex: 0.5 });
        x.save();
        x.translate(351, 12);
        x.rotate(-0.03);
        x.font = 'italic 600 13px "Crimson Pro", Georgia, serif';
        x.textAlign = 'center';
        x.fillStyle = '#5a3a2a';
        x.fillText('Tricots de Mamie', 0, 0);
        x.restore();
    }, { seed: 'table', style: DUSK, role: 'decor' });
}

export function paintMamie() {
    return [0, 1].map((i) => sprite(170, 210, (k) => mamie(k, 85, 205, 1.1, { t: i * 0.06 + 0.02, knit: 1, face: 1 }), { seed: `mamie-${i}`, style: DUSK, role: 'decor' }));
}

const BODIES = [['#1d2440', PAL.teal], ['#3b3f6e', PAL.red], ['#2c3358', PAL.yellow], ['#4a2f5a', '#7fd3c8'], ['#1f3a4a', PAL.pink], ['#3a2f2a', PAL.blue]];
export function paintClients() {
    return BODIES.map(([body, scarf], i) => [false, true].map((happy) => sprite(120, 170, (k) => penguin(k, 60, 165, 0.92, {
        t: i, id: `client${i}`, body, scarf: 1, scarfCol: scarf, stripeCol: '#ffffff', face: -1, look: happy ? [-0.5, -0.8] : [-1, 0.1],
        open: happy ? 5 : 0, flapL: happy ? 1.2 : 0.1, flapR: happy ? 1.3 : 0.15, blink: false, brows: happy ? 0 : -0.15, shadow: false
    }), { seed: `client-${i}-${happy}`, style: DUSK, role: 'decor' })));
}

// les tricots : 3 modèles × 5 couleurs (et une version « parfaite » qui brille un peu)
function bonnet(k, cx, cy, s, col) {
    k.shape([[cx - s, cy + s * 0.45], [cx - s * 0.92, cy - s * 0.35], [cx, cy - s], [cx + s * 0.92, cy - s * 0.35], [cx + s, cy + s * 0.45]], col, {});
    k.box(cx - s * 1.05, cy + s * 0.2, s * 2.1, s * 0.5, shade(col, -0.25), { seg: 3, tex: 0.6 });
    k.dot(cx, cy - s * 1.05, s * 0.35, '#fbfaf6');
}
function echarpe(k, cx, cy, s, col) {
    k.shape([[cx - s * 1.1, cy - s * 0.5], [cx + s * 1.1, cy - s * 0.5], [cx + s * 1.1, cy - s * 0.05], [cx - s * 1.1, cy - s * 0.05]], col, { smooth: false });
    k.shape([[cx + s * 0.4, cy - s * 0.2], [cx + s * 0.9, cy - s * 0.2], [cx + s * 0.8, cy + s * 1.0], [cx + s * 0.35, cy + s * 1.0]], col, { smooth: false });
    for (let i = 0; i < 3; i++) k.line([[cx - s * 0.8 + i * s * 0.55, cy - s * 0.5], [cx - s * 0.8 + i * s * 0.55, cy - s * 0.05]], '#fbfaf6', s * 0.12, { dash: false, passes: 1 });
    for (let i = 0; i < 4; i++) k.line([[cx + s * 0.38 + i * 0.13 * s, cy + s], [cx + s * 0.36 + i * 0.13 * s, cy + s * 1.25]], col, 1.6, { passes: 1, dash: false });
}
function moufles(k, cx, cy, s, col) {
    for (const dx of [-0.55, 0.55]) {
        k.shape(k.ellipse(cx + dx * s, cy, s * 0.48, s * 0.72, 16, 0.05), col, {});
        k.shape(k.ellipse(cx + dx * s + (dx < 0 ? -0.42 : 0.42) * s, cy - s * 0.12, s * 0.2, s * 0.32, 10, 0.05), col, {});
        k.box(cx + dx * s - s * 0.5, cy + s * 0.45, s, s * 0.3, '#fbfaf6', { seg: 2, tex: 0.4 });
    }
}
const DRAW = { bonnet, echarpe, moufles };
export function paintItems() {
    const out = {};
    ITEMS.forEach((it) => YARN.forEach((y) => {
        out[`${it.id}:${y.id}`] = sprite(48, 48, (k) => DRAW[it.id](k, 24, 22, 15, y.col), { seed: `tricot-${it.id}-${y.id}`, style: DUSK });
    }));
    return out;
}
export function paintYarn() {
    return YARN.map((y) => sprite(44, 44, (k) => {
        k.dot(22, 22, 17, y.col);
        for (let i = 0; i < 4; i++) k.line([[8 + i * 6, 12 + i * 2], [30 - i * 2, 34 - i * 3]], shade(y.col, -0.3), 1.4, { passes: 1, dash: false });
        k.line([[34, 30], [42, 40]], y.col, 2, { passes: 1, dash: false });
    }, { seed: `pelote-${y.id}`, style: DUSK }));
}
export function paintCrate() {
    return sprite(80, 64, (k) => {
        k.box(4, 14, 72, 46, '#b5713e', { seg: 3 });
        k.line([[4, 30], [76, 30]], '#7a4a24', 2, { passes: 1, dash: false });
        YARN.slice(0, 3).forEach((y, i) => k.dot(18 + i * 22, 12, 10, y.col, { tex: 0.5 }));
    }, { seed: 'caisse', style: DUSK });
}
