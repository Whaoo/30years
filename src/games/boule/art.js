import { PAL, flocon, snowman, pine, parcel, shade } from '../crayon/kit';
import { sprite, decor } from '../crayon/sprites';
import { WW, WH } from './world';

// La grande boule : décor du village vu du dessus et sprites, peints une fois au crayon.
const DAY = { light: -2.3, rim: '#fff6dc', rimAmt: 0.45, shadow: '#3a3f7a', shadowAmt: 0.35 };

// Maison vue de trois quarts (comme dans les jeux vus du dessus) : le toit enneigé, et en bas la façade
// avec sa porte et ses fenêtres allumées. On lit une maison au premier coup d'œil, pas un coffre.
function toit(k, b) {
    const { x, y, w, h } = b;
    const c = k.ctx;
    const fy = y + h * 0.62; // bas du toit ; en dessous, la façade
    c.save();
    c.globalAlpha = 0.22;
    c.fillStyle = '#2a2f5a';
    c.fillRect(x + 10, y + 12, w, h);
    c.restore();
    // façade : mur, porte, fenêtres allumées
    k.box(x + 4, fy - 6, w - 8, y + h - fy + 6, b.wall, { seg: 4, angle: 1.5 });
    const dx = x + w * k.R(0.4, 0.6);
    k.box(dx - 11, y + h - 32, 22, 32, '#6b3f22', { seg: 2, tex: 0.5 });
    k.dot(dx + 6, y + h - 16, 1.8, '#f3c331', { tex: 0, edge: false });
    for (const wx of [x + w * 0.2, x + w * 0.8]) {
        if (Math.abs(wx - dx) < 34) continue;
        k.box(wx - 12, fy + 8, 24, 18, '#ffd27a', { fill: '#ffe39a', seg: 2, tex: 0.3, light: false });
        k.line([[wx, fy + 8], [wx, fy + 26]], '#7a4a2e', 1.6, { passes: 1, dash: false });
    }
    // le toit (un pan, vu d'en haut), son rebord de tuiles au-dessus de la façade
    k.box(x - 6, y - 4, w + 12, fy - y + 4, b.roof, { seg: 4, angle: 0.2 });
    for (let i = 1; i <= 3; i++) {
        const ty = y + (fy - y) * (0.5 + i * 0.12);
        k.line(k.seg(x - 2, ty, x + w + 2, ty, 5), shade(b.roof, -0.35), 1.4, { alpha: 0.6, passes: 1 });
    }
    k.box(x - 8, fy - 8, w + 16, 10, shade(b.roof, -0.3), { seg: 4, tex: 0.5 });
    // neige sur le haut du toit, et quelques glaçons au bord
    const pts = [];
    for (let i = 0; i <= 10; i++) pts.push([x - 4 + (w + 8) * (i / 10), y - 4 + k.R(0, 3)]);
    for (let i = 10; i >= 0; i--) pts.push([x - 4 + (w + 8) * (i / 10), y + (fy - y) * k.R(0.4, 0.54)]);
    k.shape(pts, '#dfe6f4', { fill: '#fbfcfe', tex: 0.6, edgeShade: -0.15 });
    for (let gx = x + 8; gx < x + w - 6; gx += k.R(16, 26)) {
        const l = k.R(5, 10);
        k.shape([[gx - 3, fy + 1], [gx + 3, fy + 1], [gx, fy + 1 + l]], '#eef4fb', { smooth: false, tex: 0, edgeShade: -0.2 });
    }
    // cheminée qui fume
    const cx = x + w * k.R(0.22, 0.78);
    const cy = y + (fy - y) * k.R(0.12, 0.3);
    k.box(cx - 8, cy, 16, 16, '#8a5a44', { seg: 2, tex: 0.5 });
    k.box(cx - 10, cy - 3, 20, 5, '#6b3f2e', { seg: 2, tex: 0.4 });
    for (let i = 0; i < 3; i++) k.dot(cx + 10 + i * 9, cy - 6 - i * 6, 5 + i * 2, '#eef1f8', { opacity: 0.8 - i * 0.2, tex: 0.2, edgeShade: -0.1 });
}

function sapinDessus(k, t, big = false) {
    const c = k.ctx;
    c.save();
    c.globalAlpha = 0.22;
    c.fillStyle = '#20304a';
    c.beginPath();
    c.ellipse(t.x + 10, t.y + 12, t.r * 1.1, t.r * 0.9, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
    const etoile = (r, n, col, rot = 0) => {
        const pts = [];
        for (let i = 0; i < n * 2; i++) {
            const a = rot + (i * Math.PI) / n;
            const rr = i % 2 ? r * 0.62 : r;
            pts.push([t.x + Math.cos(a) * rr, t.y + Math.sin(a) * rr]);
        }
        k.shape(pts, col, { smooth: false, angle: -1.1, tex: 0.8 });
    };
    etoile(t.r * 1.15, big ? 12 : 9, '#1f6e5c', 0.1);
    etoile(t.r * 0.82, big ? 10 : 8, '#2b8a6e', 0.4);
    etoile(t.r * 0.45, 7, '#3ca07d', 0.9);
    for (let i = 0; i < (big ? 10 : 4); i++) {
        const a = k.R(0, Math.PI * 2);
        const d = k.R(0.15, 0.7) * t.r;
        k.dot(t.x + Math.cos(a) * d, t.y + Math.sin(a) * d, k.R(2.5, 5), '#fbfcfe', { tex: 0.3, edgeShade: -0.1 });
    }
}

export function paintWorld(W) {
    return decor(WW, WH, (k, x) => {
        k.box(-10, -10, WW + 20, WH + 20, '#e6ecf8', { fill: '#f6f8fd', angle: 0.35, len: 34, tex: 0.5, edge: false, wob: 0 });
        // ombres douces des congères
        for (let i = 0; i < 40; i++) {
            k.shape(k.ellipse(k.R(0, WW), k.R(0, WH), k.R(80, 220), k.R(30, 80), 18, 0.2, k.R(0, 3)), '#dfe5f3', { opacity: 0.45, edge: false, tex: 0.3, light: false });
        }
        W.roads.forEach((r) => {
            k.box(r.x, r.y, r.w, r.h, '#d8dfec', { fill: '#e3e9f3', tex: 0.6, edge: false, wob: 0.6, angle: r.w > r.h ? 0.05 : 1.5 });
            const horiz = r.w > r.h;
            for (const off of [0.32, 0.68]) {
                const pts = [];
                for (let i = 0; i <= 30; i++) {
                    const u = i / 30;
                    pts.push(horiz ? [r.x + r.w * u, r.y + r.h * off + k.R(-3, 3)] : [r.x + r.w * off + k.R(-3, 3), r.y + r.h * u]);
                }
                k.line(pts, '#c1cadc', 3, { alpha: 0.6 });
            }
        });
        W.ice.forEach((p) => {
            k.shape(k.ellipse(p.x, p.y, p.r, p.r * 0.8, 24, 0.12, k.R(0, 3)), '#bfe2f2', { fill: '#d9f0fa', tex: 0.4, angle: 0.6 });
            for (let i = 0; i < 4; i++) k.line([[p.x - p.r * 0.5 + i * 12, p.y - p.r * 0.3 + i * 6], [p.x - p.r * 0.1 + i * 12, p.y - p.r * 0.5 + i * 6]], '#ffffff', 3, { alpha: 0.7, passes: 1, dash: false });
        });
        // la place : pavés de neige, grand sapin illuminé
        const S = W.square;
        k.shape(k.ellipse(S.x, S.y, S.r, S.r, 48, 0.01), '#d9d3c8', { fill: '#e8e3da', tex: 0.6 });
        for (let i = 1; i <= 3; i++) k.line(k.ellipse(S.x, S.y, S.r * i * 0.24 + 30, S.r * i * 0.24 + 30, 40, 0.01), '#c4bcae', 2, { close: true, alpha: 0.6 });
        sapinDessus(k, { x: S.x, y: S.y, r: 62 }, true);
        for (let i = 0; i < 18; i++) {
            const a = (i / 18) * Math.PI * 2;
            k.dot(S.x + Math.cos(a) * 52, S.y + Math.sin(a) * 52, 4, [PAL.red, PAL.gold, '#7ff7ff', PAL.pink][i % 4], { tex: 0, edge: false });
        }
        k.star(S.x, S.y, 14, PAL.gold, { tex: 0.3 });
        x.font = '700 30px "Bricolage Grotesque", system-ui, sans-serif';
        x.textAlign = 'center';
        x.fillStyle = 'rgba(60,50,90,0.55)';
        x.fillText('LA PLACE', S.x, S.y + S.r - 22);
        // le départ
        x.fillStyle = 'rgba(60,50,90,0.45)';
        x.fillText('DÉPART', W.start.x, W.start.y + 92);
        k.line(k.seg(W.start.x + 60, W.start.y - 70, W.start.x + 60, W.start.y + 70, 6), PAL.red, 5, { alpha: 0.6 });
        W.houses.forEach((b) => toit(k, b));
        W.trees.forEach((t) => sapinDessus(k, t));
    }, { seed: 'village', scale: 1, style: DAY, paper: 0.8 });
}

// le sillage : la neige tassée là où la boule est passée (dessiné en cours de partie)
export function makeTrail() {
    const c = document.createElement('canvas');
    c.width = WW / 2;
    c.height = WH / 2;
    return c;
}

const SZ = (s) => Math.round(s * 2.8);
export function paintObjects() {
    const out = {};
    const make = (kind, size, draw) => {
        const n = SZ(size);
        out[kind] = sprite(n, n, (k) => draw(k, n / 2, n / 2, size), { seed: `obj-${kind}`, style: DAY });
    };
    make('bonnet', 16, (k, cx, cy, s) => {
        k.shape([[cx - s, cy + s * 0.4], [cx - s * 0.9, cy - s * 0.4], [cx, cy - s], [cx + s * 0.9, cy - s * 0.4], [cx + s, cy + s * 0.4]], PAL.red, {});
        k.box(cx - s * 1.05, cy + s * 0.2, s * 2.1, s * 0.5, '#fbfaf6', { seg: 3, tex: 0.5 });
        k.dot(cx, cy - s * 1.05, s * 0.35, '#fbfaf6');
    });
    make('moufle', 14, (k, cx, cy, s) => {
        k.shape(k.ellipse(cx, cy, s * 0.7, s, 18, 0.05), PAL.teal, {});
        k.shape(k.ellipse(cx + s * 0.7, cy - s * 0.1, s * 0.3, s * 0.45, 12, 0.05, 0.4), PAL.teal, {});
        k.box(cx - s * 0.75, cy + s * 0.6, s * 1.5, s * 0.45, '#fbfaf6', { seg: 2, tex: 0.4 });
    });
    make('poisson', 18, (k, cx, cy, s) => {
        k.shape(k.leaf(cx - s, cy, 0, s * 1.6, s * 0.9, 12, 0.7), '#7fa6c8', {});
        k.shape([[cx + s * 0.5, cy], [cx + s * 1.05, cy - s * 0.5], [cx + s * 1.05, cy + s * 0.5]], '#6f94b8', { smooth: false });
        k.dot(cx - s * 0.6, cy - s * 0.12, 2, '#1b1d2c', { tex: 0, edge: false });
    });
    make('seau', 24, (k, cx, cy, s) => {
        k.shape([[cx - s * 0.7, cy - s * 0.6], [cx + s * 0.7, cy - s * 0.6], [cx + s * 0.5, cy + s * 0.7], [cx - s * 0.5, cy + s * 0.7]], PAL.blue, { smooth: false });
        k.line([[cx - s * 0.7, cy - s * 0.6], [cx, cy - s * 1.2], [cx + s * 0.7, cy - s * 0.6]], '#5a5f7a', 2.4, { dash: false });
    });
    make('cadeau', 26, (k, cx, cy, s) => parcel(k, cx, cy, s / 14, PAL.purple, 0.1));
    make('luge', 34, (k, cx, cy, s) => {
        k.box(cx - s, cy - s * 0.25, s * 2, s * 0.35, '#b5713e', { seg: 4 });
        k.line([[cx - s * 1.05, cy + s * 0.45], [cx + s * 0.9, cy + s * 0.45], [cx + s * 1.1, cy + s * 0.2]], '#5a5f7a', 3, { dash: false });
        k.line([[cx - s * 0.6, cy + s * 0.1], [cx - s * 0.6, cy + s * 0.45]], '#5a5f7a', 2.4, { dash: false });
        k.line([[cx + s * 0.5, cy + s * 0.1], [cx + s * 0.5, cy + s * 0.45]], '#5a5f7a', 2.4, { dash: false });
    });
    make('bonhomme', 44, (k, cx, cy, s) => snowman(k, cx, cy + s * 0.95, s / 48, { id: 'b', mood: 'happy', scarfCol: PAL.red }));
    make('banc', 50, (k, cx, cy, s) => {
        k.box(cx - s, cy - s * 0.35, s * 2, s * 0.2, '#8a5a3a', { seg: 4 });
        k.box(cx - s, cy, s * 2, s * 0.18, '#9c6b46', { seg: 4 });
        k.box(cx - s * 0.85, cy, s * 0.12, s * 0.5, '#5a3a2a', { seg: 1 });
        k.box(cx + s * 0.73, cy, s * 0.12, s * 0.5, '#5a3a2a', { seg: 1 });
        k.box(cx - s, cy - s * 0.45, s * 2, s * 0.1, '#fbfaf6', { seg: 3, tex: 0.4 });
    });
    make('sapinou', 58, (k, cx, cy, s) => pine(k, cx, cy + s * 0.95, s * 1.8, '#1f7a64'));
    return out;
}

// la boule : peinte grande, réduite à l'affichage
export function paintBall() {
    return sprite(220, 220, (k) => {
        const cx = 110;
        const cy = 110;
        k.shape(k.ellipse(cx, cy, 100, 100, 40, 0.025), '#d6def0', { fill: '#fbfcfe', angle: 0.6, tex: 0.9, shadeAmt: 1.3 });
        for (let i = 0; i < 9; i++) {
            const a = k.R(0, Math.PI * 2);
            const d = k.R(10, 70);
            k.shape(k.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, k.R(8, 18), k.R(6, 12), 12, 0.2, a), '#e3e9f6', { opacity: 0.7, tex: 0.3, edgeShade: -0.12, light: false });
        }
    }, { seed: 'boule', style: { light: -2.3, rim: '#ffffff', rimAmt: 0.7, shadow: '#5a6aa8', shadowAmt: 0.45 } });
}

// Flocon qui pousse : deux images de marche
export function paintFlocon() {
    return [0, Math.PI].map((ph, i) => sprite(120, 170, (k) => flocon(k, 60, 160, 0.95, { t: i * 0.3, scarf: 1, walking: true, walk: ph, tilt: 0.12, flapL: 0.9, flapR: 1.1, look: [1, 0.2], shadow: false }), { seed: `flocon-pousse-${i}`, style: DAY, role: 'decor' }));
}
