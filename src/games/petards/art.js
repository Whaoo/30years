// Pétards de neige : tout ce qui se dessine une fois, hors écran (jamais dans la boucle de jeu) :
// le fond de chaque jardin (décor, cadre, sol), les piliers (sapins, bittes du port, cristaux, colonnes de glace),
// les congères, les pétards, les morceaux de gerbe, Flocon dans ses poses, les grincheux, les bonus, l'arche de givre,
// l'éclat, les halos et les particules. La boucle ne fait que des drawImage (et quelques textes).
import { drawPenguin, roundRect, TAU } from '../draw';

export const RES = 2.5; // résolution des images préparées (× le repère du jeu) : net sur grand écran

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

// bruit fixe (les mêmes touffes, planches et fissures à chaque dessin)
function noise(a, b) {
    let h = (Math.imul(a + 1, 374761393) + Math.imul(b + 7, 668265263)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function circ(ctx, x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
}
function ell(ctx, x, y, rx, ry, color, rot = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
}
function line(ctx, x1, y1, x2, y2, color, w) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.stroke();
}
function star4(ctx, x, y, r, color) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 - Math.PI / 2;
        const rr = i % 2 ? r * 0.22 : r;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
}
function snowflake(ctx, x, y, r, color, w) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const ex = x + Math.cos(a) * r;
        const ey = y + Math.sin(a) * r;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(ex, ey);
        const mx = x + Math.cos(a) * r * 0.6;
        const my = y + Math.sin(a) * r * 0.6;
        for (const s of [-1, 1]) {
            ctx.moveTo(mx, my);
            ctx.lineTo(mx + Math.cos(a + s * 0.8) * r * 0.3, my + Math.sin(a + s * 0.8) * r * 0.3);
        }
        ctx.stroke();
    }
}

// ---------------------------------------------------------------- les 4 jardins
export const THEMES = {
    jardin: {
        bg: ['#132a49', '#24507a'], floor: ['#f4f8fd', '#e8f0f8'], grain: 'rgba(140,175,212,0.35)',
        frame: ['#5f8a63', '#3f6646'], frameEdge: '#2c4a33', block: ['#ffffff', '#cfe0f1', '#9fbcd9'], accent: '#ff6b6b'
    },
    port: {
        bg: ['#0f2338', '#1e4566'], floor: ['#dcccb2', '#d1bf9f'], grain: 'rgba(110,80,50,0.32)',
        frame: ['#2d6a8e', '#1d4b68'], frameEdge: '#133246', block: ['#fbfdff', '#cadcee', '#98b3cf'], accent: '#ffb347'
    },
    grotte: {
        bg: ['#081733', '#14335f'], floor: ['#d3ebfb', '#c3e1f6'], grain: 'rgba(80,140,205,0.35)',
        frame: ['#2f5c96', '#1d3d6d'], frameEdge: '#102648', block: ['#f0f9ff', '#b9daf2', '#86b4dc'], accent: '#7fe3ff'
    },
    aurore: {
        bg: ['#100d2e', '#24305e'], floor: ['#e6e7f8', '#d9dcf2'], grain: 'rgba(130,120,210,0.3)',
        frame: ['#4a4690', '#2f2c66'], frameEdge: '#1d1b48', block: ['#fcfcff', '#d4d6f2', '#a8acdb'], accent: '#ffd36e'
    }
};

// Fond complet d'un jardin (décor autour, cadre, sol) : une image de la taille du canvas
export function makeBackground(W, H, lay, key, portrait, bare = false) {
    const th = THEMES[key];
    const { c, ctx } = mk(W, H, 1.5);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, th.bg[0]);
    g.addColorStop(1, th.bg[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // aurore (dernier jardin) ou étoiles
    if (key === 'aurore') {
        for (let k = 0; k < 3; k++) {
            const y0 = H * (0.08 + k * 0.08);
            const ag = ctx.createLinearGradient(0, y0 - 40, 0, y0 + 70);
            ag.addColorStop(0, 'rgba(110,255,190,0)');
            ag.addColorStop(0.5, k === 1 ? 'rgba(200,130,255,0.16)' : 'rgba(110,255,190,0.15)');
            ag.addColorStop(1, 'rgba(110,255,190,0)');
            ctx.fillStyle = ag;
            ctx.beginPath();
            ctx.moveTo(0, y0 + 40);
            for (let x = 0; x <= W; x += 20) ctx.lineTo(x, y0 + Math.sin(x / (90 + k * 30) + k * 2) * 24);
            ctx.lineTo(W, y0 + 80);
            for (let x = W; x >= 0; x -= 20) ctx.lineTo(x, y0 + 56 + Math.sin(x / (110 + k * 20) + k) * 18);
            ctx.closePath();
            ctx.fill();
        }
    }
    for (let i = 0; i < 110; i++) {
        ctx.globalAlpha = 0.2 + noise(i, 3) * 0.55;
        ctx.fillStyle = '#fff';
        const s = noise(i, 4) < 0.15 ? 2.2 : 1.3;
        ctx.fillRect(noise(i, 1) * W, noise(i, 2) * H, s, s);
    }
    ctx.globalAlpha = 1;
    // collines enneigées en bas
    for (let k = 0; k < 2; k++) {
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, H - 40 - k * 26 + Math.sin(x / (70 + k * 40) + k * 3) * 14);
        ctx.lineTo(W, H);
        ctx.closePath();
        ctx.fillStyle = k ? 'rgba(220,235,255,0.10)' : 'rgba(220,235,255,0.16)';
        ctx.fill();
    }
    if (bare) return c;
    // panneau de gauche (paysage)
    if (!portrait) {
        roundRect(ctx, lay.panel.x, lay.panel.y, lay.panel.w, lay.panel.h, 18);
        ctx.fillStyle = 'rgba(6, 12, 30, 0.42)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        ctx.stroke();
    }
    // le cadre du jardin
    const { bx, by, cs, fw, cols, rows } = lay;
    const bw = cols * cs;
    const bh = rows * cs;
    roundRect(ctx, bx - fw - 3, by - fw + 3, bw + fw * 2 + 6, bh + fw * 2 + 4, fw + 6);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fill();
    roundRect(ctx, bx - fw, by - fw, bw + fw * 2, bh + fw * 2, fw + 4);
    const fg = ctx.createLinearGradient(0, by - fw, 0, by + bh + fw);
    fg.addColorStop(0, th.frame[0]);
    fg.addColorStop(1, th.frame[1]);
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.strokeStyle = th.frameEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    frameDeco(ctx, key, bx, by, bw, bh, fw);
    // le sol
    ctx.save();
    ctx.beginPath();
    ctx.rect(bx, by, bw, bh);
    ctx.clip();
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            const px = bx + x * cs;
            const py = by + y * cs;
            ctx.fillStyle = (x + y) % 2 ? th.floor[1] : th.floor[0];
            ctx.fillRect(px, py, cs + 0.5, cs + 0.5);
            floorDeco(ctx, key, th, px, py, cs, x, y);
        }
    }
    // ombre du cadre sur le sol
    const sg = ctx.createLinearGradient(0, by, 0, by + cs * 0.35);
    sg.addColorStop(0, 'rgba(20,40,80,0.22)');
    sg.addColorStop(1, 'rgba(20,40,80,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(bx, by, bw, cs * 0.35);
    ctx.restore();
    return c;
}

function frameDeco(ctx, key, bx, by, bw, bh, fw) {
    const x0 = bx - fw;
    const y0 = by - fw;
    const W = bw + fw * 2;
    const H = bh + fw * 2;
    if (key === 'jardin') {
        // une haie enneigée : de la neige en paquets sur le vert
        for (let i = 0; i < 150; i++) {
            const t = i / 150;
            const per = 2 * (W + H);
            let d = t * per;
            let x;
            let y;
            if (d < W) [x, y] = [x0 + d, y0 + fw * 0.35];
            else if ((d -= W) < H) [x, y] = [x0 + W - fw * 0.5, y0 + d];
            else if ((d -= H) < W) [x, y] = [x0 + W - d, y0 + H - fw * 0.55];
            else [x, y] = [x0 + fw * 0.5, y0 + H - (d - W)];
            ell(ctx, x, y, fw * (0.3 + noise(i, 9) * 0.22), fw * (0.22 + noise(i, 10) * 0.14), noise(i, 11) < 0.5 ? '#f4f9ff' : '#dfeaf6');
        }
    } else if (key === 'port') {
        // le quai : pierres et anneaux d'amarrage
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 1;
        for (let x = x0 + 18; x < x0 + W; x += 26) {
            line(ctx, x, y0 + 2, x, y0 + fw - 2, 'rgba(0,0,0,0.18)', 1);
            line(ctx, x, y0 + H - fw + 2, x, y0 + H - 2, 'rgba(0,0,0,0.18)', 1);
        }
        for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.arc(x0 + W * (0.2 + i * 0.2), y0 + H - fw / 2, fw * 0.25, 0, TAU);
            ctx.strokeStyle = '#d9b45a';
            ctx.lineWidth = 1.6;
            ctx.stroke();
        }
    } else if (key === 'grotte') {
        // des stalactites sur le bord du haut, des cristaux aux coins
        for (let i = 0; i < 26; i++) {
            const x = x0 + 10 + (i / 25) * (W - 20);
            const h = fw * (0.4 + noise(i, 12) * 0.5);
            ctx.beginPath();
            ctx.moveTo(x - 4, y0 + 2);
            ctx.lineTo(x + 4, y0 + 2);
            ctx.lineTo(x, y0 + 2 + h);
            ctx.closePath();
            ctx.fillStyle = 'rgba(190,230,255,0.55)';
            ctx.fill();
        }
    } else {
        // des petites lanternes dorées sur le cadre
        for (let i = 0; i < 8; i++) {
            const x = x0 + W * (0.08 + i * 0.12);
            circ(ctx, x, y0 + fw / 2, fw * 0.22, '#ffd36e');
            circ(ctx, x, y0 + H - fw / 2, fw * 0.22, '#ffd36e');
        }
    }
}

function floorDeco(ctx, key, th, px, py, cs, x, y) {
    const n = (k) => noise(x * 31 + y, k);
    if (key === 'jardin') {
        // neige fraîche : petits creux et quelques brins d'herbe
        for (let i = 0; i < 3; i++) ell(ctx, px + n(i) * cs, py + n(i + 5) * cs, cs * 0.06, cs * 0.03, th.grain);
        if (n(20) < 0.18) {
            for (let k = 0; k < 3; k++) line(ctx, px + cs * (0.3 + k * 0.08), py + cs * 0.7, px + cs * (0.28 + k * 0.1), py + cs * (0.55 - k * 0.03), 'rgba(80,140,90,0.55)', 1.4);
        }
    } else if (key === 'port') {
        // les planches du ponton, givrées par endroits
        for (let k = 1; k < 3; k++) line(ctx, px, py + (k * cs) / 3, px + cs, py + (k * cs) / 3, th.grain, 1);
        circ(ctx, px + cs * 0.15, py + cs * 0.17, 1, 'rgba(80,60,40,0.4)');
        circ(ctx, px + cs * 0.85, py + cs * 0.84, 1, 'rgba(80,60,40,0.4)');
        if (n(3) < 0.4) ell(ctx, px + n(4) * cs, py + n(5) * cs, cs * 0.3, cs * 0.16, 'rgba(255,255,255,0.45)');
    } else if (key === 'grotte') {
        // glace : fissures et bulles
        if (n(6) < 0.5) {
            ctx.beginPath();
            ctx.moveTo(px + n(7) * cs, py + n(8) * cs);
            ctx.lineTo(px + n(9) * cs, py + n(10) * cs);
            ctx.lineTo(px + n(11) * cs, py + n(12) * cs);
            ctx.strokeStyle = 'rgba(255,255,255,0.7)';
            ctx.lineWidth = 1;
            ctx.stroke();
        }
        for (let i = 0; i < 2; i++) circ(ctx, px + n(i + 13) * cs, py + n(i + 15) * cs, 1.3, 'rgba(120,180,230,0.35)');
    } else {
        // neige du soir, reflets de l'aurore
        if (n(17) < 0.3) ell(ctx, px + cs * 0.5, py + cs * 0.5, cs * 0.4, cs * 0.12, n(18) < 0.5 ? 'rgba(120,255,200,0.12)' : 'rgba(210,140,255,0.12)');
        for (let i = 0; i < 2; i++) ell(ctx, px + n(i) * cs, py + n(i + 5) * cs, cs * 0.05, cs * 0.025, th.grain);
    }
}

// ---------------------------------------------------------------- piliers et congères (cs × 1.4 cs ; la case en bas)
export const TALL = 0.4; // les sprites dépassent de 0,4 case au-dessus de leur case

function pillarSprite(key, cs, v) {
    const { c, ctx } = mk(cs, cs * (1 + TALL));
    const b = cs * TALL; // haut de la case dans le sprite
    ell(ctx, cs / 2, b + cs * 0.86, cs * 0.42, cs * 0.13, 'rgba(20,40,80,0.22)');
    if (key === 'jardin') {
        // un sapin enneigé
        ell(ctx, cs / 2, b + cs * 0.8, cs * 0.4, cs * 0.16, '#ffffff');
        const layers = [[0.82, 0.46], [0.58, 0.38], [0.34, 0.28]];
        layers.forEach(([y, w], i) => {
            const yy = b + cs * y - cs * 0.42 * (i === 2 ? 1 : 0.4 + i * 0.25);
            ctx.beginPath();
            ctx.moveTo(cs / 2, yy - cs * 0.36);
            ctx.lineTo(cs / 2 + cs * w, b + cs * y);
            ctx.lineTo(cs / 2 - cs * w, b + cs * y);
            ctx.closePath();
            ctx.fillStyle = i % 2 ? '#2f8a63' : '#22704f';
            ctx.fill();
            // la neige sur la branche
            ctx.beginPath();
            ctx.moveTo(cs / 2 - cs * w * 0.95, b + cs * y - 1);
            for (let k = 0; k <= 4; k++) ctx.quadraticCurveTo(cs / 2 - cs * w + (k + 0.5) * (cs * w * 2 / 5), b + cs * y + cs * 0.07, cs / 2 - cs * w + (k + 1) * (cs * w * 2 / 5), b + cs * y - 1);
            ctx.lineTo(cs / 2 + cs * w * 0.5, b + cs * y - cs * 0.12);
            ctx.lineTo(cs / 2 - cs * w * 0.5, b + cs * y - cs * 0.12);
            ctx.closePath();
            ctx.fillStyle = '#f4f9ff';
            ctx.fill();
        });
        ctx.beginPath();
        ctx.moveTo(cs / 2, b - cs * 0.38);
        ctx.lineTo(cs / 2 + cs * 0.12, b - cs * 0.12);
        ctx.lineTo(cs / 2 - cs * 0.12, b - cs * 0.12);
        ctx.closePath();
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        if (v === 1) circ(ctx, cs * 0.36, b + cs * 0.5, cs * 0.05, '#e84a5f');
        if (v === 2) circ(ctx, cs * 0.62, b + cs * 0.28, cs * 0.045, '#ffd36e');
    } else if (key === 'port') {
        // une bitte d'amarrage en fonte, cordage et chapeau de neige
        const x = cs / 2;
        ell(ctx, x, b + cs * 0.78, cs * 0.3, cs * 0.12, '#1d2b3a');
        ctx.fillStyle = '#2b3d52';
        ctx.fillRect(x - cs * 0.24, b + cs * 0.1, cs * 0.48, cs * 0.68);
        ell(ctx, x, b + cs * 0.1, cs * 0.24, cs * 0.1, '#3c5470');
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.fillRect(x - cs * 0.17, b + cs * 0.14, cs * 0.07, cs * 0.6);
        // le chapeau évasé
        ell(ctx, x, b - cs * 0.02, cs * 0.33, cs * 0.12, '#2b3d52');
        ell(ctx, x, b - cs * 0.06, cs * 0.31, cs * 0.11, '#f4f9ff');
        ell(ctx, x - cs * 0.05, b - cs * 0.1, cs * 0.16, cs * 0.06, '#ffffff');
        // le cordage
        for (let k = 0; k < 3; k++) {
            ell(ctx, x, b + cs * (0.42 + k * 0.08), cs * 0.26, cs * 0.05, k % 2 ? '#c99a5b' : '#b5864a');
        }
        if (v === 1) circ(ctx, x + cs * 0.18, b + cs * 0.64, cs * 0.05, '#e8c27a');
    } else if (key === 'grotte') {
        // un bouquet de cristaux de glace
        ell(ctx, cs / 2, b + cs * 0.8, cs * 0.38, cs * 0.14, '#e8f5ff');
        const shards = v === 1 ? [[-0.2, 0.62, 0.13], [0.05, 0.98, 0.17], [0.24, 0.7, 0.12]] : [[-0.22, 0.78, 0.14], [0.02, 1.08, 0.16], [0.22, 0.6, 0.12]];
        shards.forEach(([dx, h, w], i) => {
            const x = cs / 2 + cs * dx;
            const y0 = b + cs * 0.82;
            const tip = y0 - cs * h;
            ctx.beginPath();
            ctx.moveTo(x - cs * w, y0);
            ctx.lineTo(x - cs * w * 0.8, tip + cs * 0.18);
            ctx.lineTo(x, tip);
            ctx.lineTo(x + cs * w * 0.8, tip + cs * 0.18);
            ctx.lineTo(x + cs * w, y0);
            ctx.closePath();
            ctx.fillStyle = i === 1 ? '#7cc7f2' : '#9ad6f7';
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(x, tip);
            ctx.lineTo(x + cs * w * 0.8, tip + cs * 0.18);
            ctx.lineTo(x + cs * w, y0);
            ctx.lineTo(x, y0);
            ctx.closePath();
            ctx.fillStyle = 'rgba(40,110,180,0.35)';
            ctx.fill();
            line(ctx, x - cs * w * 0.45, y0 - cs * 0.06, x - cs * w * 0.2, tip + cs * 0.22, 'rgba(255,255,255,0.8)', 1.4);
        });
    } else {
        // une colonne de glace taillée, une étoile d'or au sommet
        const x = cs / 2;
        ell(ctx, x, b + cs * 0.8, cs * 0.34, cs * 0.12, '#c9cdee');
        const cg = ctx.createLinearGradient(x - cs * 0.26, 0, x + cs * 0.26, 0);
        cg.addColorStop(0, '#b9bff0');
        cg.addColorStop(0.45, '#eef0ff');
        cg.addColorStop(1, '#8e95d6');
        ctx.fillStyle = cg;
        ctx.fillRect(x - cs * 0.26, b - cs * 0.05, cs * 0.52, cs * 0.85);
        ell(ctx, x, b + cs * 0.8, cs * 0.26, cs * 0.08, '#8e95d6');
        ell(ctx, x, b - cs * 0.05, cs * 0.26, cs * 0.09, '#f7f8ff');
        for (let k = 0; k < 3; k++) line(ctx, x - cs * 0.14 + k * cs * 0.14, b + cs * 0.05, x - cs * 0.14 + k * cs * 0.14, b + cs * 0.75, 'rgba(90,95,170,0.25)', 1);
        if (v !== 1) star4(ctx, x, b - cs * 0.2, cs * 0.14, '#ffd36e');
        else circ(ctx, x, b - cs * 0.16, cs * 0.08, '#ffe6a8');
    }
    return c;
}

function blockSprite(th, cs, v) {
    const { c, ctx } = mk(cs, cs * (1 + TALL));
    const b = cs * TALL;
    const [top, side, edge] = th.block;
    ell(ctx, cs / 2, b + cs * 0.9, cs * 0.46, cs * 0.1, 'rgba(20,40,80,0.18)');
    // la face de devant
    roundRect(ctx, cs * 0.04, b + cs * 0.1, cs * 0.92, cs * 0.84, cs * 0.16);
    ctx.fillStyle = side;
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // le dessus, bombé
    ctx.beginPath();
    ctx.moveTo(cs * 0.04, b + cs * 0.42);
    ctx.quadraticCurveTo(cs * 0.02, b - cs * 0.2, cs * 0.3, b - cs * 0.22);
    ctx.quadraticCurveTo(cs * 0.5, b - cs * (0.32 + v * 0.04), cs * 0.72, b - cs * 0.2);
    ctx.quadraticCurveTo(cs * 0.98, b - cs * 0.18, cs * 0.96, b + cs * 0.42);
    ctx.quadraticCurveTo(cs * 0.5, b + cs * 0.52, cs * 0.04, b + cs * 0.42);
    ctx.closePath();
    ctx.fillStyle = top;
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1;
    ctx.stroke();
    // reflets et petits creux
    ell(ctx, cs * 0.34, b - cs * 0.05, cs * 0.16, cs * 0.06, 'rgba(255,255,255,0.95)', -0.2);
    ell(ctx, cs * (0.6 + v * 0.08), b + cs * 0.22, cs * 0.08, cs * 0.035, 'rgba(120,160,210,0.25)');
    ell(ctx, cs * 0.3, b + cs * 0.72, cs * 0.12, cs * 0.04, 'rgba(255,255,255,0.35)');
    if (v === 2) star4(ctx, cs * 0.75, b + cs * 0.0, cs * 0.06, '#ffffff');
    return c;
}

// ---------------------------------------------------------------- pétard, gerbe, particules
function petardSprite(cs, k) {
    const { c, ctx } = mk(cs, cs);
    const x = cs / 2;
    const y = cs * 0.58;
    const r = cs * 0.3;
    ell(ctx, x, cs * 0.9, r * 0.9, r * 0.3, 'rgba(20,40,80,0.25)');
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.7, '#e8f1fb');
    g.addColorStop(1, '#b6cde6');
    circ(ctx, x, y, r, g);
    // le ruban rouge en croix
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.clip();
    ctx.fillStyle = k ? '#ff4d6a' : '#e33a55';
    ctx.fillRect(x - r * 0.16, y - r, r * 0.32, r * 2);
    ell(ctx, x, y, r, r * 0.16, k ? '#ff4d6a' : '#e33a55');
    ctx.restore();
    // le nœud et la mèche de givre
    ell(ctx, x - r * 0.25, y - r * 1.02, r * 0.24, r * 0.13, '#e33a55', -0.5);
    ell(ctx, x + r * 0.25, y - r * 1.02, r * 0.24, r * 0.13, '#e33a55', 0.5);
    line(ctx, x, y - r * 1.05, x + r * 0.15, y - r * 1.45, '#8fd3ff', 2);
    star4(ctx, x + r * 0.18, y - r * 1.5, r * (k ? 0.55 : 0.36), k ? '#ffffff' : '#bfeaff');
    if (k) star4(ctx, x + r * 0.18, y - r * 1.5, r * 0.22, '#7fd8ff');
    return c;
}

// la gerbe : une bouffée de neige au centre, des bras de poudreuse, des embouts arrondis
function puffBand(ctx, len, cs, cap) {
    const h = cs * 0.62;
    const y = cs / 2;
    // un liseré bleu glacier : la gerbe se voit aussi sur la neige blanche
    ctx.fillStyle = 'rgba(80,165,250,0.62)';
    roundRect(ctx, 0, y - h * 0.62, cap ? len : len + 2, h * 1.24, cap ? h * 0.62 : 0);
    ctx.fill();
    ctx.fillStyle = 'rgba(175,225,255,0.9)';
    roundRect(ctx, 0, y - h * 0.5, cap ? len - cs * 0.03 : len + 2, h, cap ? h * 0.5 : 0);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, 0, y - h * 0.38, cap ? len - cs * 0.06 : len + 2, h * 0.76, cap ? h * 0.38 : 0);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
        const px = (i + 0.5) * (len / 5);
        circ(ctx, px, y - h * 0.4, cs * (0.08 + noise(i, cap ? 3 : 4) * 0.05), 'rgba(255,255,255,0.95)');
        circ(ctx, px + cs * 0.06, y + h * 0.4, cs * (0.07 + noise(i, cap ? 5 : 6) * 0.05), 'rgba(235,246,255,0.95)');
    }
    for (let i = 0; i < 3; i++) star4(ctx, (i + 0.3 + noise(i, 8) * 0.4) * (len / 3), y + (noise(i, 9) - 0.5) * h * 0.6, cs * 0.08, '#4aa8ff');
}
function gerbeSprites(cs) {
    const center = mk(cs * 1.3, cs * 1.3);
    {
        const { ctx } = center;
        const m = cs * 0.65;
        circ(ctx, m, m, cs * 0.63, 'rgba(80,165,250,0.6)');
        circ(ctx, m, m, cs * 0.55, 'rgba(175,225,255,0.9)');
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * TAU;
            circ(ctx, m + Math.cos(a) * cs * 0.3, m + Math.sin(a) * cs * 0.3, cs * 0.2, '#ffffff');
        }
        circ(ctx, m, m, cs * 0.34, '#ffffff');
        snowflake(ctx, m, m, cs * 0.22, '#4aa8ff', 2);
    }
    const armH = mk(cs, cs);
    puffBand(armH.ctx, cs, cs, false);
    const capR = mk(cs, cs);
    puffBand(capR.ctx, cs * 0.92, cs, true);
    const rot = (src, a) => {
        const out = mk(cs, cs);
        out.ctx.translate(cs / 2, cs / 2);
        out.ctx.rotate(a);
        out.ctx.drawImage(src.c, -cs / 2, -cs / 2, cs, cs);
        return out.c;
    };
    return {
        center: center.c,
        arm: [armH.c, rot(armH, Math.PI / 2), armH.c, rot(armH, Math.PI / 2)],
        cap: [capR.c, rot(capR, Math.PI / 2), rot(capR, Math.PI), rot(capR, -Math.PI / 2)]
    };
}

function puffImg() {
    const { c, ctx } = mk(16, 16, 2);
    const g = ctx.createRadialGradient(8, 8, 1, 8, 8, 8);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.6, 'rgba(240,248,255,0.8)');
    g.addColorStop(1, 'rgba(240,248,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 16, 16);
    return c;
}
export function makeHalo(rgb, size = 64) {
    const { c, ctx } = mk(size, size, 1.5);
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, `rgba(${rgb},0.75)`);
    g.addColorStop(0.45, `rgba(${rgb},0.3)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return c;
}
function sparkleImg() {
    const { c, ctx } = mk(20, 20, 2);
    star4(ctx, 10, 10, 9, 'rgba(255,255,255,0.95)');
    star4(ctx, 10, 10, 4, '#bfe9ff');
    return c;
}

// ---------------------------------------------------------------- Flocon (vu de 3/4 face, de profil, de dos)
const BODY = new Path2D('M50 8C28 8 18 28 18 54C18 82 28 100 50 100C72 100 82 82 82 54C82 28 72 8 50 8Z');
const FLIP_L = new Path2D('M20 52C8 60 8 78 17 86C23 80 25 66 25 55Z');
const FLIP_R = new Path2D('M80 52C92 60 92 78 83 86C77 80 75 66 75 55Z');
const SCARF = new Path2D('M26 50Q50 62 74 50L75 59Q50 71 25 59Z');
const BEANIE_BACK = new Path2D('M26 24C26 -6 74 -6 74 24Z');

function penguinBack(ctx, x, y, h, rotate = 0, flip = 0) {
    const s = h / 124;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotate);
    ctx.scale(s, s);
    ctx.translate(-50, -110);
    ctx.fillStyle = '#161c36';
    ctx.save();
    ctx.translate(23, 55);
    ctx.rotate(-flip);
    ctx.translate(-23, -55);
    ctx.fill(FLIP_L);
    ctx.restore();
    ctx.save();
    ctx.translate(77, 55);
    ctx.rotate(flip);
    ctx.translate(-77, -55);
    ctx.fill(FLIP_R);
    ctx.restore();
    ell(ctx, 37, 101, 10, 4.5, '#ff9f43');
    ell(ctx, 63, 101, 10, 4.5, '#ff9f43');
    ctx.fillStyle = '#1d2542';
    ctx.fill(BODY);
    ell(ctx, 50, 60, 22, 30, 'rgba(255,255,255,0.05)');
    ctx.fillStyle = '#ff6b6b';
    ctx.fill(SCARF);
    ctx.fillRect(56, 58, 9, 24);
    ctx.fillRect(48, 60, 8, 18);
    ctx.fillStyle = '#3b82f6';
    ctx.fill(BEANIE_BACK);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    roundRect(ctx, 25, 17, 50, 9, 4);
    ctx.fill();
    circ(ctx, 50, -4, 6, '#fff');
    ctx.restore();
}

// Flocon : sprites cs × 1,3 cs, les pieds à (cs/2, 1,22 cs)
export const P_H = 1.3;
export const P_FEET = 1.22;
function floconSprite(cs, dir, k, mood = null) {
    const { c, ctx } = mk(cs, cs * P_H);
    const fx = cs / 2;
    const fy = cs * P_FEET;
    const h = cs * 1.08;
    const rot = [0, 0.09, 0, -0.09][k];
    const bob = [0, -0.04, 0, -0.04][k] * cs;
    const flip = [0, -0.35, 0, 0.35][k];
    ell(ctx, fx, fy - cs * 0.02, cs * 0.3, cs * 0.08, 'rgba(20,40,80,0.25)');
    if (mood === 'frozen') {
        drawPenguin(ctx, fx, fy, h, { mood: 'dizzy', hat: 'beanie', scarf: '#ff6b6b', hatColor: '#3b82f6' });
        roundRect(ctx, fx - cs * 0.42, fy - h * 1.02, cs * 0.84, h * 1.02, cs * 0.14);
        ctx.fillStyle = 'rgba(160,220,255,0.5)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        line(ctx, fx - cs * 0.28, fy - h * 0.85, fx - cs * 0.12, fy - h * 0.6, 'rgba(255,255,255,0.8)', 2);
        line(ctx, fx + cs * 0.2, fy - h * 0.4, fx + cs * 0.3, fy - h * 0.25, 'rgba(255,255,255,0.6)', 1.6);
        return c;
    }
    if (mood === 'happy') {
        drawPenguin(ctx, fx, fy - cs * 0.06, h, { mood: 'happy', flip: -0.9, hat: 'beanie', scarf: '#ff6b6b', hatColor: '#3b82f6' });
        return c;
    }
    if (dir === 3) penguinBack(ctx, fx, fy + bob, h, rot, flip);
    else {
        drawPenguin(ctx, fx, fy + bob, h, {
            hat: 'beanie', scarf: '#ff6b6b', hatColor: '#3b82f6', rotate: rot, flip,
            facing: dir === 2 ? -1 : 1, look: dir === 1 ? 0 : 2.6
        });
    }
    return c;
}

// ---------------------------------------------------------------- les grincheux (cs × 1,3 cs, les pieds à 1,22 cs)
function frost(ctx, cs) {
    // un voile de givre sur un grincheux endormi
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(170,225,255,0.45)';
    ctx.fillRect(0, 0, cs, cs * P_H);
    ctx.globalCompositeOperation = 'source-over';
}

function grognonSprite(cs, k, asleep = false, big = false, hat = true, angry = false) {
    const { c, ctx } = mk(cs, cs * P_H);
    const s = big ? 1.14 : 1;
    const x = cs / 2;
    const fy = cs * P_FEET;
    ell(ctx, x, fy - cs * 0.02, cs * 0.32 * s, cs * 0.08, 'rgba(20,40,80,0.25)');
    const rb = cs * 0.27 * s;
    const rh = cs * 0.2 * s;
    const by = fy - rb * (asleep ? 0.85 : 1);
    const hy = by - rb - rh * 0.75 + (asleep ? cs * 0.05 : 0);
    // les bras en bois
    const arm = k ? -0.25 : 0.25;
    if (!asleep) {
        line(ctx, x - rb * 0.8, by - rb * 0.3, x - rb * 1.6, by - rb * (0.9 + arm), '#6b4a2b', cs * 0.04);
        line(ctx, x + rb * 0.8, by - rb * 0.3, x + rb * 1.6, by - rb * (0.9 - arm), '#6b4a2b', cs * 0.04);
        line(ctx, x - rb * 1.45, by - rb * (0.82 + arm), x - rb * 1.7, by - rb * (0.6 + arm), '#6b4a2b', cs * 0.03);
    }
    const shade = (cx, cy, r) => {
        circ(ctx, cx, cy, r, '#f6f9fd');
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, TAU);
        ctx.clip();
        circ(ctx, cx + r * 0.35, cy + r * 0.35, r * 0.95, 'rgba(150,180,215,0.35)');
        circ(ctx, cx - r * 0.35, cy - r * 0.4, r * 0.4, 'rgba(255,255,255,0.9)');
        ctx.restore();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, TAU);
        ctx.strokeStyle = '#a9bfd8';
        ctx.lineWidth = 1;
        ctx.stroke();
    };
    shade(x, by, rb);
    shade(x, hy, rh);
    // boutons de charbon
    circ(ctx, x, by - rb * 0.35, cs * 0.03, '#2a2f45');
    circ(ctx, x, by + rb * 0.05, cs * 0.03, '#2a2f45');
    if (big) {
        // l'écharpe rayée du Bougon
        ctx.fillStyle = '#d7263d';
        roundRect(ctx, x - rh * 1.05, hy + rh * 0.6, rh * 2.1, rh * 0.42, rh * 0.2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 3; i++) ctx.fillRect(x - rh * 0.7 + i * rh * 0.55, hy + rh * 0.6, rh * 0.2, rh * 0.42);
        ctx.fillStyle = '#d7263d';
        ctx.fillRect(x + rh * 0.4, hy + rh * 0.9, rh * 0.35, rh * 0.9);
    }
    // la figure
    if (asleep) {
        ctx.strokeStyle = '#2a2f45';
        ctx.lineWidth = cs * 0.025;
        for (const sx of [-1, 1]) {
            ctx.beginPath();
            ctx.arc(x + sx * rh * 0.38, hy - rh * 0.05, rh * 0.18, 0.2, Math.PI - 0.2);
            ctx.stroke();
        }
        circ(ctx, x, hy + rh * 0.45, cs * 0.025, '#2a2f45');
    } else {
        const ey = hy - rh * 0.1;
        circ(ctx, x - rh * 0.38, ey, cs * (angry ? 0.04 : 0.035), '#2a2f45');
        circ(ctx, x + rh * 0.38, ey, cs * (angry ? 0.04 : 0.035), '#2a2f45');
        const tilt = angry ? 0.42 : 0.28;
        line(ctx, x - rh * 0.65, ey - rh * (0.25 + tilt), x - rh * 0.15, ey - rh * 0.22, '#2a2f45', cs * (big ? 0.045 : 0.032));
        line(ctx, x + rh * 0.65, ey - rh * (0.25 + tilt), x + rh * 0.15, ey - rh * 0.22, '#2a2f45', cs * (big ? 0.045 : 0.032));
        // la bouche boudeuse
        for (let i = 0; i < 5; i++) {
            const a = Math.PI + 0.5 + (i / 4) * (Math.PI - 1);
            circ(ctx, x + Math.cos(a) * rh * 0.42, hy + rh * 0.78 + Math.sin(a) * rh * 0.32, cs * 0.016, '#2a2f45');
        }
        if (angry) {
            circ(ctx, x - rh * 0.62, hy + rh * 0.25, rh * 0.16, 'rgba(255,90,110,0.5)');
            circ(ctx, x + rh * 0.62, hy + rh * 0.25, rh * 0.16, 'rgba(255,90,110,0.5)');
        }
    }
    // le nez-carotte
    ctx.beginPath();
    ctx.moveTo(x - rh * 0.05, hy + rh * 0.12);
    ctx.lineTo(x + rh * 0.75, hy + rh * 0.32);
    ctx.lineTo(x - rh * 0.05, hy + rh * 0.38);
    ctx.closePath();
    ctx.fillStyle = '#ff8c2b';
    ctx.fill();
    // le chapeau : un seau cabossé (grognon), un haut-de-forme (Bougon)
    if (big && hat) {
        ctx.fillStyle = '#1b1f33';
        roundRect(ctx, x - rh * 0.75, hy - rh * 1.9, rh * 1.5, rh * 1.15, rh * 0.12);
        ctx.fill();
        ctx.fillStyle = '#d7263d';
        ctx.fillRect(x - rh * 0.75, hy - rh * 1.0, rh * 1.5, rh * 0.22);
        ell(ctx, x, hy - rh * 0.72, rh * 1.15, rh * 0.2, '#1b1f33');
    } else if (!big) {
        ctx.save();
        ctx.translate(x - rh * 0.1, hy - rh * 0.85);
        ctx.rotate(-0.25);
        ctx.beginPath();
        ctx.moveTo(-rh * 0.55, rh * 0.2);
        ctx.lineTo(-rh * 0.42, -rh * 0.45);
        ctx.lineTo(rh * 0.42, -rh * 0.45);
        ctx.lineTo(rh * 0.55, rh * 0.2);
        ctx.closePath();
        ctx.fillStyle = '#7f8ca6';
        ctx.fill();
        ell(ctx, 0, -rh * 0.45, rh * 0.42, rh * 0.1, '#5e6a84');
        line(ctx, -rh * 0.5, 0, rh * 0.5, 0, 'rgba(255,255,255,0.35)', 1);
        ctx.restore();
    }
    if (asleep) frost(ctx, cs);
    return c;
}

function crabeSprite(cs, k, mode = 'walk') {
    const { c, ctx } = mk(cs, cs * P_H);
    const x = cs / 2;
    const fy = cs * P_FEET;
    const asleep = mode === 'asleep';
    const windup = mode === 'windup';
    ell(ctx, x, fy - cs * 0.02, cs * 0.36, cs * 0.08, 'rgba(20,40,80,0.25)');
    const by = fy - cs * (asleep ? 0.16 : 0.22);
    // les pattes
    for (const sx of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
            const lift = (i + k) % 2 ? -cs * 0.04 : 0;
            line(ctx, x + sx * cs * 0.18, by + cs * 0.02 + i * cs * 0.04, x + sx * cs * (0.36 + i * 0.03), by + cs * 0.14 + i * cs * 0.03 + lift, '#3f97bb', cs * 0.035);
        }
    }
    // les pinces
    const clawY = by - cs * (windup ? 0.32 : asleep ? 0.02 : 0.14);
    for (const sx of [-1, 1]) {
        line(ctx, x + sx * cs * 0.2, by - cs * 0.04, x + sx * cs * 0.32, clawY + cs * 0.06, '#3f97bb', cs * 0.05);
        const cx = x + sx * cs * 0.34;
        circ(ctx, cx, clawY, cs * 0.11, '#7fd3ee');
        ctx.beginPath();
        ctx.moveTo(cx, clawY);
        const open = windup ? 0.75 : k ? 0.35 : 0.5;
        ctx.arc(cx, clawY, cs * 0.12, -Math.PI / 2 - open, -Math.PI / 2 + open);
        ctx.closePath();
        ctx.fillStyle = asleep ? '#7fd3ee' : '#0f2a44';
        ctx.globalCompositeOperation = asleep ? 'source-over' : 'destination-out';
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        circ(ctx, cx - sx * cs * 0.03, clawY + cs * 0.03, cs * 0.03, 'rgba(255,255,255,0.8)');
    }
    // le corps : une carapace de glace à facettes
    ell(ctx, x, by, cs * 0.26, cs * 0.17, '#9fe3f5');
    ctx.beginPath();
    ctx.ellipse(x, by, cs * 0.26, cs * 0.17, 0, 0, TAU);
    ctx.strokeStyle = '#3f97bb';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - cs * 0.16, by - cs * 0.05);
    ctx.lineTo(x, by - cs * 0.13);
    ctx.lineTo(x + cs * 0.16, by - cs * 0.05);
    ctx.lineTo(x, by + cs * 0.02);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fill();
    // les yeux au bout des pédoncules
    for (const sx of [-1, 1]) {
        const ex = x + sx * cs * 0.09;
        const ey = by - cs * (asleep ? 0.16 : 0.27);
        line(ctx, x + sx * cs * 0.05, by - cs * 0.12, ex, ey, '#3f97bb', cs * 0.03);
        circ(ctx, ex, ey, cs * 0.06, '#ffffff');
        if (asleep) line(ctx, ex - cs * 0.04, ey, ex + cs * 0.04, ey, '#0f2a44', cs * 0.02);
        else circ(ctx, ex + sx * cs * 0.01, ey + cs * 0.01, cs * (windup ? 0.035 : 0.025), '#0f2a44');
    }
    if (!asleep) {
        ctx.beginPath();
        ctx.arc(x, by + cs * 0.06, cs * 0.06, Math.PI + 0.4, -0.4);
        ctx.strokeStyle = '#0f2a44';
        ctx.lineWidth = cs * 0.02;
        ctx.stroke();
    }
    if (windup) {
        line(ctx, x, by - cs * 0.56, x, by - cs * 0.46, '#ff5470', cs * 0.05);
        circ(ctx, x, by - cs * 0.4, cs * 0.025, '#ff5470');
    }
    if (asleep) frost(ctx, cs);
    return c;
}

function froufrouSprite(cs, k, asleep = false) {
    const { c, ctx } = mk(cs, cs * P_H);
    const x = cs / 2;
    const fy = cs * P_FEET;
    ell(ctx, x, fy - cs * 0.02, cs * (asleep ? 0.26 : 0.18), cs * 0.06, asleep ? 'rgba(20,40,80,0.25)' : 'rgba(20,40,80,0.16)');
    const by = asleep ? fy - cs * 0.2 : fy - cs * 0.62;
    // les ailes festonnées
    const wing = (sx) => {
        const tipY = asleep ? by + cs * 0.1 : by + (k ? cs * 0.18 : -cs * 0.24);
        const span = asleep ? 0.2 : 0.46;
        ctx.beginPath();
        ctx.moveTo(x + sx * cs * 0.08, by - cs * 0.06);
        ctx.quadraticCurveTo(x + sx * cs * span * 0.6, tipY - cs * 0.14, x + sx * cs * span, tipY);
        for (let i = 3; i >= 0; i--) {
            const px = x + sx * cs * (0.1 + (i / 3) * (span - 0.1));
            ctx.quadraticCurveTo(px + sx * cs * 0.04, tipY + cs * 0.1 - (i / 3) * cs * 0.02, px - sx * cs * 0.04, by + cs * 0.06 + (tipY - by) * (i / 3) * 0.6);
        }
        ctx.closePath();
        ctx.fillStyle = '#8f7fd9';
        ctx.fill();
        ctx.strokeStyle = 'rgba(235,240,255,0.85)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
    };
    wing(-1);
    wing(1);
    // le corps duveteux
    circ(ctx, x, by, cs * 0.16, '#b9a7f0');
    circ(ctx, x - cs * 0.05, by - cs * 0.05, cs * 0.07, 'rgba(255,255,255,0.35)');
    for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + sx * cs * 0.05, by - cs * 0.13);
        ctx.lineTo(x + sx * cs * 0.14, by - cs * 0.27);
        ctx.lineTo(x + sx * cs * 0.15, by - cs * 0.09);
        ctx.closePath();
        ctx.fillStyle = '#9d8be3';
        ctx.fill();
    }
    if (asleep) {
        for (const sx of [-1, 1]) line(ctx, x + sx * cs * 0.08 - cs * 0.035, by - cs * 0.02, x + sx * cs * 0.08 + cs * 0.035, by - cs * 0.02, '#2a2350', cs * 0.02);
    } else {
        for (const sx of [-1, 1]) {
            circ(ctx, x + sx * cs * 0.07, by - cs * 0.02, cs * 0.05, '#ffffff');
            circ(ctx, x + sx * cs * 0.065, by - cs * 0.01, cs * 0.025, '#2a2350');
            line(ctx, x + sx * cs * 0.12, by - cs * 0.1, x + sx * cs * 0.03, by - cs * 0.07, '#2a2350', cs * 0.02);
        }
        ctx.beginPath();
        ctx.arc(x, by + cs * 0.05, cs * 0.04, 0.2, Math.PI - 0.2);
        ctx.strokeStyle = '#2a2350';
        ctx.lineWidth = cs * 0.018;
        ctx.stroke();
    }
    if (asleep) frost(ctx, cs);
    return c;
}

// ---------------------------------------------------------------- bonus, arche, éclat
function itemSprite(cs, type) {
    const { c, ctx } = mk(cs, cs);
    const x = cs / 2;
    const y = cs / 2;
    const r = cs * 0.36;
    const col = { range: '#2f8fe0', bomb: '#e0405a', speed: '#e8a21f', life: '#9a5a36' }[type];
    ell(ctx, x, y + r * 1.02, r * 0.85, r * 0.22, 'rgba(20,40,80,0.25)');
    circ(ctx, x, y, r + 2.5, '#ffffff');
    circ(ctx, x, y, r, col);
    circ(ctx, x - r * 0.3, y - r * 0.35, r * 0.35, 'rgba(255,255,255,0.22)');
    if (type === 'range') {
        snowflake(ctx, x, y, r * 0.62, '#ffffff', 2);
    } else if (type === 'bomb') {
        circ(ctx, x - r * 0.12, y + r * 0.1, r * 0.48, '#ffffff');
        ctx.fillStyle = '#e0405a';
        ctx.fillRect(x - r * 0.2, y - r * 0.38, r * 0.16, r * 0.96);
        star4(ctx, x + r * 0.05, y - r * 0.55, r * 0.28, '#bfeaff');
        line(ctx, x + r * 0.45, y + r * 0.05, x + r * 0.45, y + r * 0.55, '#ffffff', 2.4);
        line(ctx, x + r * 0.2, y + r * 0.3, x + r * 0.7, y + r * 0.3, '#ffffff', 2.4);
    } else if (type === 'speed') {
        // un patin
        ctx.fillStyle = '#ffffff';
        roundRect(ctx, x - r * 0.45, y - r * 0.55, r * 0.5, r * 0.75, r * 0.12);
        ctx.fill();
        roundRect(ctx, x - r * 0.45, y - r * 0.05, r * 0.95, r * 0.3, r * 0.12);
        ctx.fill();
        line(ctx, x - r * 0.55, y + r * 0.45, x + r * 0.6, y + r * 0.45, '#dfe8f2', 2.4);
        line(ctx, x - r * 0.2, y + r * 0.25, x - r * 0.2, y + r * 0.45, '#dfe8f2', 1.6);
        line(ctx, x + r * 0.3, y + r * 0.25, x + r * 0.3, y + r * 0.45, '#dfe8f2', 1.6);
        line(ctx, x - r * 0.35, y - r * 0.4, x - r * 0.05, y - r * 0.4, col, 1.4);
    } else {
        // un chocolat chaud
        ctx.fillStyle = '#ffffff';
        roundRect(ctx, x - r * 0.42, y - r * 0.25, r * 0.7, r * 0.72, r * 0.12);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + r * 0.3, y + r * 0.1, r * 0.2, -Math.PI / 2, Math.PI / 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ell(ctx, x - r * 0.07, y - r * 0.22, r * 0.3, r * 0.08, '#6b3a1e');
        for (let i = 0; i < 2; i++) {
            ctx.beginPath();
            ctx.moveTo(x - r * 0.2 + i * r * 0.25, y - r * 0.38);
            ctx.quadraticCurveTo(x - r * 0.05 + i * r * 0.25, y - r * 0.55, x - r * 0.2 + i * r * 0.25, y - r * 0.72);
            ctx.strokeStyle = 'rgba(255,255,255,0.85)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }
    }
    return c;
}

function archSprite(cs, open) {
    const { c, ctx } = mk(cs, cs * (1 + TALL));
    const b = cs * TALL;
    const x = cs / 2;
    const base = b + cs * 0.92;
    ell(ctx, x, base, cs * 0.46, cs * 0.1, 'rgba(20,40,80,0.2)');
    // l'arche en blocs de glace
    ctx.beginPath();
    ctx.moveTo(x - cs * 0.46, base);
    ctx.lineTo(x - cs * 0.46, b + cs * 0.25);
    ctx.arc(x, b + cs * 0.25, cs * 0.46, Math.PI, 0);
    ctx.lineTo(x + cs * 0.46, base);
    ctx.lineTo(x + cs * 0.27, base);
    ctx.lineTo(x + cs * 0.27, b + cs * 0.28);
    ctx.arc(x, b + cs * 0.28, cs * 0.27, 0, Math.PI, true);
    ctx.lineTo(x - cs * 0.27, base);
    ctx.closePath();
    ctx.fillStyle = '#bfe4fb';
    ctx.fill();
    ctx.strokeStyle = '#6aa9d8';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    for (let i = 0; i < 7; i++) {
        const a = Math.PI + (i / 6) * Math.PI;
        line(ctx, x + Math.cos(a) * cs * 0.28, b + cs * 0.27 + Math.sin(a) * cs * 0.28, x + Math.cos(a) * cs * 0.45, b + cs * 0.25 + Math.sin(a) * cs * 0.45, 'rgba(90,150,205,0.6)', 1);
    }
    // le passage
    ctx.beginPath();
    ctx.moveTo(x - cs * 0.27, base);
    ctx.lineTo(x - cs * 0.27, b + cs * 0.28);
    ctx.arc(x, b + cs * 0.28, cs * 0.27, Math.PI, 0);
    ctx.lineTo(x + cs * 0.27, base);
    ctx.closePath();
    if (open) {
        const g = ctx.createLinearGradient(0, b, 0, base);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(1, '#8fe3ff');
        ctx.fillStyle = g;
        ctx.fill();
        star4(ctx, x - cs * 0.08, b + cs * 0.4, cs * 0.08, '#ffffff');
        star4(ctx, x + cs * 0.1, b + cs * 0.65, cs * 0.06, '#d8f6ff');
    } else {
        ctx.fillStyle = '#26406b';
        ctx.fill();
        // fermée : un rideau de givre
        snowflake(ctx, x, b + cs * 0.55, cs * 0.16, 'rgba(190,230,255,0.9)', 1.5);
        line(ctx, x - cs * 0.22, b + cs * 0.3, x + cs * 0.22, base - cs * 0.05, 'rgba(190,230,255,0.35)', 1);
        line(ctx, x + cs * 0.22, b + cs * 0.3, x - cs * 0.22, base - cs * 0.05, 'rgba(190,230,255,0.35)', 1);
    }
    ell(ctx, x - cs * 0.3, b - cs * 0.12, cs * 0.12, cs * 0.05, '#ffffff', -0.6);
    ell(ctx, x + cs * 0.12, b - cs * 0.2, cs * 0.16, cs * 0.05, '#ffffff', 0.1);
    return c;
}

function eclatSprite(cs, open) {
    const { c, ctx } = mk(cs, cs * (1 + TALL));
    const b = cs * TALL;
    const x = cs / 2;
    const y = b + cs * 0.4;
    const r = cs * 0.32;
    ell(ctx, x, b + cs * 0.9, cs * 0.3, cs * 0.08, 'rgba(20,40,80,0.2)');
    // un éclat d'étoile : une branche d'étoile taillée
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rr = i % 2 ? r * 0.45 : r;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = '#ffd23f';
    ctx.fill();
    ctx.strokeStyle = '#c98a12';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x, y);
    ctx.lineTo(x + Math.cos(-Math.PI / 2 + Math.PI / 5) * r * 0.45, y + Math.sin(-Math.PI / 2 + Math.PI / 5) * r * 0.45);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fill();
    if (!open) {
        // pris dans la glace
        ctx.beginPath();
        ctx.moveTo(x, y - r * 1.4);
        ctx.lineTo(x + r * 1.2, y - r * 0.2);
        ctx.lineTo(x + r * 0.8, y + r * 1.25);
        ctx.lineTo(x - r * 0.8, y + r * 1.25);
        ctx.lineTo(x - r * 1.2, y - r * 0.2);
        ctx.closePath();
        ctx.fillStyle = 'rgba(160,215,255,0.55)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        line(ctx, x - r * 0.7, y - r * 0.4, x - r * 0.3, y + r * 0.6, 'rgba(255,255,255,0.7)', 1.6);
    }
    return c;
}

// ---------------------------------------------------------------- tout préparer pour une taille de case
export function makeArt(cs) {
    const pillars = {};
    const blocks = {};
    for (const key of Object.keys(THEMES)) {
        pillars[key] = [0, 1, 2].map((v) => pillarSprite(key, cs, v));
        blocks[key] = [0, 1, 2].map((v) => blockSprite(THEMES[key], cs, v));
    }
    const flocon = [0, 1, 2, 3].map((d) => [0, 1, 2, 3].map((k) => floconSprite(cs, d, k)));
    return {
        cs,
        pillars,
        blocks,
        petard: [petardSprite(cs, 0), petardSprite(cs, 1)],
        gerbe: gerbeSprites(cs),
        flocon,
        floconFrozen: floconSprite(cs, 1, 0, 'frozen'),
        floconHappy: floconSprite(cs, 1, 0, 'happy'),
        foes: {
            grognon: { walk: [grognonSprite(cs, 0), grognonSprite(cs, 1)], asleep: grognonSprite(cs, 0, true) },
            crabe: { walk: [crabeSprite(cs, 0), crabeSprite(cs, 1)], windup: crabeSprite(cs, 0, 'windup'), asleep: crabeSprite(cs, 0, 'asleep') },
            froufrou: { walk: [froufrouSprite(cs, 0), froufrouSprite(cs, 1)], asleep: froufrouSprite(cs, 0, true) },
            bougon: {
                walk: [grognonSprite(cs, 0, false, true), grognonSprite(cs, 1, false, true)],
                angry: [grognonSprite(cs, 0, false, true, false, true), grognonSprite(cs, 1, false, true, false, true)],
                asleep: grognonSprite(cs, 0, true, true, false)
            }
        },
        items: { range: itemSprite(cs, 'range'), bomb: itemSprite(cs, 'bomb'), speed: itemSprite(cs, 'speed'), life: itemSprite(cs, 'life') },
        arch: [archSprite(cs, false), archSprite(cs, true)],
        eclat: [eclatSprite(cs, false), eclatSprite(cs, true)],
        haloIce: makeHalo('150,225,255'),
        haloGold: makeHalo('255,214,90'),
        haloWarm: makeHalo('255,240,200'),
        puff: puffImg(),
        sparkle: sparkleImg()
    };
}
