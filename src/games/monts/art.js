import { TAU, circle, ellipse, roundRect } from '../draw';

// Décors et personnages des Monts Givrés. Les fonds sont dessinés UNE fois dans des canvas
// hors écran (2× la résolution logique, pour rester nets) puis simplement recopiés à chaque image.

export const W = 800;
export const H = 450;
const RES = 2;

function off(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.round(w * RES);
    c.height = Math.round(h * RES);
    const ctx = c.getContext('2d');
    ctx.scale(RES, RES);
    return [c, ctx];
}

// Petit générateur déterministe pour le décor (le décor ne dépend pas de la graine du jour)
function prng(seed) {
    let s = seed >>> 0 || 1;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function ridge(ctx, w, base, amp, step, seed, color, cap) {
    const r = prng(seed);
    const pts = [];
    for (let x = -step; x <= w + step; x += step) pts.push([x + r() * step * 0.4, base - amp * (0.35 + r() * 0.65)]);
    ctx.beginPath();
    ctx.moveTo(-10, H);
    pts.forEach(([x, y], i) => {
        if (i) ctx.lineTo(x - step * 0.5, base - amp * 0.15 * (1 + Math.sin(i * 2.3)));
        ctx.lineTo(x, y);
    });
    ctx.lineTo(w + 10, H);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (cap) {
        ctx.fillStyle = cap;
        pts.forEach(([x, y]) => {
            const hh = (base - y) * 0.3;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + hh * 0.8, y + hh);
            ctx.lineTo(x + hh * 0.3, y + hh * 0.8);
            ctx.lineTo(x, y + hh * 1.05);
            ctx.lineTo(x - hh * 0.35, y + hh * 0.8);
            ctx.lineTo(x - hh * 0.8, y + hh);
            ctx.closePath();
            ctx.fill();
        });
    }
}

const THEMES = {
    valley: { sky: ['#7fc0f2', '#cde7fb'], far: '#9fb9dc', near: '#7f9fcf', cap: '#f4f9ff' },
    cave: { sky: ['#0b1730', '#13284a'], far: '#1a3358', near: '#21406b', cap: '#6fb3e6' },
    blizzard: { sky: ['#a9bdd6', '#e3ebf5'], far: '#b9c7dc', near: '#9fb2cf', cap: '#ffffff' },
    // l'écran titre garde la nuit étoilée ; l'arène du yéti reprend la brume mauve du film de l'épisode 4
    title: { sky: ['#1b2550', '#5b4f8f'], far: '#3b4a82', near: '#4a5c99', cap: '#e8f2ff' },
    boss: { sky: ['#6e6a8c', '#c6c8d6'], far: '#9a9cb8', near: '#8689a8', cap: '#eef1f8', fog: true }
};

// Fond : ciel fixe + deux chaînes de montagnes en boucle (parallaxe)
export function makeBackdrop(theme) {
    const t = THEMES[theme];
    const [sky, sctx] = off(W, H);
    const g = sctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, t.sky[0]);
    g.addColorStop(1, t.sky[1]);
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, W, H);
    if (theme === 'title') {
        const r = prng(9);
        for (let i = 0; i < 70; i++) circle(sctx, r() * W, r() * 230, 0.6 + r() * 1.4, `rgba(255,251,230,${0.4 + r() * 0.6})`);
        circle(sctx, 650, 90, 34, '#fff3c8');
    }
    if (theme === 'valley') {
        circle(sctx, 660, 80, 40, 'rgba(255,248,210,0.9)');
    }
    const LW = 1600;
    const [far, fctx] = off(LW, H);
    const [near, nctx] = off(LW, H);
    if (theme === 'cave') {
        // stalactites et cristaux au lieu des montagnes
        const r = prng(4);
        fctx.fillStyle = t.far;
        for (let x = 0; x < LW; x += 40 + r() * 50) {
            const h = 40 + r() * 110;
            fctx.beginPath();
            fctx.moveTo(x - 18, 0);
            fctx.lineTo(x, h);
            fctx.lineTo(x + 18, 0);
            fctx.fill();
        }
        nctx.fillStyle = t.near;
        for (let x = 0; x < LW; x += 70 + r() * 80) {
            const h = 30 + r() * 70;
            nctx.beginPath();
            nctx.moveTo(x - 30, H);
            nctx.lineTo(x, H - 60 - h);
            nctx.lineTo(x + 30, H);
            nctx.fill();
            nctx.fillStyle = 'rgba(111,179,230,0.35)';
            nctx.beginPath();
            nctx.moveTo(x, H - 60 - h);
            nctx.lineTo(x + 30, H);
            nctx.lineTo(x + 8, H);
            nctx.fill();
            nctx.fillStyle = t.near;
        }
    } else {
        ridge(fctx, LW, 300, 170, 170, 3, t.far, t.cap);
        ridge(nctx, LW, 350, 110, 130, 7, t.near, t.cap);
    }
    if (t.fog) {
        // nappes de brume (peintes une fois) : le ciel pâlit vers l'horizon, les crêtes se perdent dedans
        const fog = (c, y0, y1, a) => {
            const fg = c.createLinearGradient(0, y0, 0, y1);
            fg.addColorStop(0, 'rgba(214,216,228,0)');
            fg.addColorStop(0.6, `rgba(214,216,228,${a})`);
            fg.addColorStop(1, `rgba(214,216,228,${a * 0.6})`);
            c.fillStyle = fg;
            c.fillRect(0, y0, c === sctx ? W : LW, y1 - y0);
        };
        fog(sctx, 120, H, 0.55);
        fog(fctx, 150, H, 0.6);
        fog(nctx, 250, H, 0.4);
    }
    return { sky, far, near, LW };
}

export function drawBackdrop(ctx, bd, camX) {
    ctx.drawImage(bd.sky, 0, 0, W, H);
    const layer = (img, k) => {
        const x = -((camX * k) % bd.LW);
        ctx.drawImage(img, x, 0, bd.LW, H);
        if (x + bd.LW < W) ctx.drawImage(img, x + bd.LW, 0, bd.LW, H);
    };
    layer(bd.far, 0.15);
    layer(bd.near, 0.35);
}

// Halo de lumière (pour la grotte) : un dégradé dessiné une fois, recopié et agrandi ensuite
export function makeHalo() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.85)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return c;
}

// Couche de neige du blizzard : traits pré-dessinés, qu'on fait défiler
export function makeSnowLayer(seed, n, len, alpha) {
    const [c, x] = off(W, H);
    const r = prng(seed);
    x.strokeStyle = `rgba(255,255,255,${alpha})`;
    x.lineCap = 'round';
    for (let i = 0; i < n; i++) {
        const px = r() * W;
        const py = r() * H;
        x.lineWidth = 1 + r() * 2;
        x.beginPath();
        x.moveTo(px, py);
        x.lineTo(px - len * (0.6 + r() * 0.8), py + len * 0.25);
        x.stroke();
    }
    return c;
}

export function drawScrolling(ctx, img, ox, oy) {
    const x = ((ox % W) + W) % W;
    const y = ((oy % H) + H) % H;
    for (const dx of [x - W, x]) for (const dy of [y - H, y]) ctx.drawImage(img, dx, dy, W, H);
}

// ---------------------------------------------------------------- éléments du niveau
export function drawGround(ctx, x, w, theme) {
    const top = theme === 'cave' ? '#3e6a9a' : '#f4f9ff';
    const body = theme === 'cave' ? '#1c3557' : '#b9cde8';
    ctx.fillStyle = body;
    ctx.fillRect(x, 396, w, 60);
    ctx.fillStyle = top;
    roundRect(ctx, x, 388, w, 14, 6);
    ctx.fill();
    ctx.fillStyle = theme === 'cave' ? 'rgba(127,200,255,0.25)' : 'rgba(120,150,190,0.25)';
    ctx.fillRect(x, 402, w, 4);
}

export function drawPlatform(ctx, p, theme, t) {
    let y = p.y;
    if (p.k === 'crack' && p.shake > 0) y += Math.sin(t * 60) * 1.5;
    if (p.k === 'snow') {
        ctx.fillStyle = theme === 'cave' ? '#2a4a75' : '#dfeaf8';
        roundRect(ctx, p.x, y, p.w, 18, 8);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        roundRect(ctx, p.x, y - 3, p.w, 9, 5);
        ctx.fill();
        return;
    }
    ctx.fillStyle = '#5aa7e0';
    roundRect(ctx, p.x, y, p.w, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#a9dcff';
    roundRect(ctx, p.x + 4, y + 2, p.w - 8, 6, 3);
    ctx.fill();
    if (p.k === 'crack') {
        ctx.strokeStyle = '#1d4f86';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const m = p.x + p.w / 2;
        ctx.moveTo(m - 10, y + 1);
        ctx.lineTo(m, y + 9);
        ctx.lineTo(m - 4, y + 15);
        ctx.moveTo(m + 12, y + 2);
        ctx.lineTo(m + 4, y + 9);
        ctx.stroke();
    }
}

export function drawBlock(ctx, b, theme) {
    const h = 396 - b.y;
    ctx.fillStyle = theme === 'cave' ? '#22426c' : '#cfe0f4';
    roundRect(ctx, b.x, b.y, b.w, h + 6, 10);
    ctx.fill();
    ctx.fillStyle = theme === 'cave' ? '#3e6a9a' : '#ffffff';
    roundRect(ctx, b.x - 2, b.y - 4, b.w + 4, 14, 7);
    ctx.fill();
    ctx.fillStyle = 'rgba(80,110,160,0.18)';
    ctx.fillRect(b.x + b.w * 0.65, b.y + 12, b.w * 0.35 - 4, h - 12);
}

export function drawCeiling(ctx, c, theme) {
    ctx.fillStyle = theme === 'cave' ? '#2a4f7e' : '#8fc6ef';
    ctx.fillRect(c.x, -10, c.w, c.y + 10);
    ctx.fillStyle = theme === 'cave' ? '#5d9bd6' : '#c9ecff';
    for (let x = c.x + 8; x < c.x + c.w - 6; x += 18) {
        ctx.beginPath();
        ctx.moveTo(x - 7, c.y);
        ctx.lineTo(x, c.y + 10);
        ctx.lineTo(x + 7, c.y);
        ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(c.x + 6, c.y - 18, c.w - 12, 5);
}

export function drawSpikes(ctx, s) {
    ctx.fillStyle = '#bfe6ff';
    for (let x = s.x; x < s.x + s.w - 4; x += 14) {
        ctx.beginPath();
        ctx.moveTo(x, s.y);
        ctx.lineTo(x + 7, s.y - 20);
        ctx.lineTo(x + 14, s.y);
        ctx.fill();
    }
    ctx.fillStyle = '#7fc4f0';
    for (let x = s.x; x < s.x + s.w - 4; x += 14) {
        ctx.beginPath();
        ctx.moveTo(x + 7, s.y - 20);
        ctx.lineTo(x + 14, s.y);
        ctx.lineTo(x + 7, s.y);
        ctx.fill();
    }
}

export function drawSpring(ctx, sp) {
    const k = sp.squash || 0;
    ctx.fillStyle = '#e94b4b';
    roundRect(ctx, sp.x - 18, sp.y - 8, 36, 8, 3);
    ctx.fill();
    ctx.strokeStyle = '#c9d4e6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const top = sp.y - 22 + k * 10;
    for (let i = 0; i <= 4; i++) ctx.lineTo(sp.x + (i % 2 ? 10 : -10), sp.y - 8 - (i / 4) * (sp.y - 8 - top));
    ctx.stroke();
    ctx.fillStyle = '#ffd36e';
    roundRect(ctx, sp.x - 18, top - 7, 36, 8, 3);
    ctx.fill();
}

export function drawFish(ctx, x, y, gold, t) {
    const bob = Math.sin(t * 3 + x * 0.05) * 2;
    ctx.save();
    ctx.translate(x, y + bob);
    if (gold) {
        ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 5);
        circle(ctx, 0, 0, 18, '#ffe9a0');
        ctx.globalAlpha = 1;
    }
    const s = gold ? 1.4 : 1;
    ctx.scale(s, s);
    ellipse(ctx, 0, 0, 10, 6, gold ? '#ffb020' : '#ffd36e');
    ctx.fillStyle = gold ? '#ffb020' : '#ffd36e';
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(-15, -6);
    ctx.lineTo(-15, 6);
    ctx.closePath();
    ctx.fill();
    circle(ctx, 5, -1.5, 1.6, '#1d2542');
    ctx.restore();
}

export function drawGift(ctx, x, y, t) {
    const bob = Math.sin(t * 2.5) * 3;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.globalAlpha = 0.3 + 0.15 * Math.sin(t * 4);
    circle(ctx, 0, 0, 24, '#c9b6ff');
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#7b61ff';
    roundRect(ctx, -12, -10, 24, 22, 4);
    ctx.fill();
    ctx.fillStyle = '#ffd36e';
    ctx.fillRect(-2.5, -10, 5, 22);
    ctx.fillRect(-12, -2, 24, 5);
    ctx.fillStyle = '#9d8bff';
    roundRect(ctx, -14, -15, 28, 7, 3);
    ctx.fill();
    ctx.restore();
}

export function drawFlag(ctx, x, name, reached, t, colors) {
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(x - 2, 300, 4, 90);
    const wave = Math.sin(t * 5) * 3;
    ctx.fillStyle = reached ? '#2bb673' : '#8aa0c0';
    ctx.beginPath();
    ctx.moveTo(x + 2, 302);
    ctx.quadraticCurveTo(x + 24, 306 + wave, x + 40, 312);
    ctx.quadraticCurveTo(x + 22, 318 - wave, x + 2, 324);
    ctx.fill();
    if (name) {
        ctx.font = '700 11px "DM Sans", system-ui, sans-serif';
        const w = ctx.measureText(name).width + 14;
        roundRect(ctx, x + 10 - w / 2 + 22, 398, w, 18, 9);
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.fill();
        ctx.fillStyle = '#1d2542';
        ctx.textAlign = 'center';
        ctx.fillText(name, x + 32, 411);
        ctx.textAlign = 'left';
    }
    return colors;
}

export function drawSign(ctx, x, label, key, theme) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '800 13px "Bricolage Grotesque", "DM Sans", system-ui, sans-serif';
    const kw = key ? ctx.measureText(key).width + 16 : 0;
    ctx.font = '600 13px "DM Sans", system-ui, sans-serif';
    const lw = ctx.measureText(label).width;
    const w = kw + lw + (key ? 28 : 20);
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(x + w / 2 - 3, 340, 6, 50);
    roundRect(ctx, x, 304, w, 36, 10);
    ctx.fillStyle = theme === 'cave' ? 'rgba(12,22,46,0.88)' : 'rgba(20,30,60,0.82)';
    ctx.fill();
    let cx = x + 10;
    if (key) {
        roundRect(ctx, cx, 312, kw, 20, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.font = '800 13px "Bricolage Grotesque", "DM Sans", system-ui, sans-serif';
        ctx.fillStyle = '#1d2542';
        ctx.fillText(key, cx + 8, 327);
        cx += kw + 8;
    }
    ctx.font = '600 13px "DM Sans", system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, cx, 327);
}

// ---------------------------------------------------------------- ennemis
export function drawSnowman(ctx, e, t) {
    const asleep = e.sleep > 0;
    ctx.save();
    ctx.translate(e.x + (asleep && e.sleep < 0.8 ? Math.sin(t * 60) * 1.5 : 0), e.y);
    if (e.dead) ctx.scale(1.3, Math.max(0.15, 1 - e.dead * 3));
    if (asleep) {
        // endormi : tassé, yeux fermés, les bras qui pendent
        ellipse(ctx, 0, 2, 18, 4, 'rgba(20,40,80,0.18)');
        circle(ctx, 0, -14, 16, '#ffffff');
        circle(ctx, 0, -35, 11, '#ffffff');
        ctx.save();
        ctx.translate(0, -45);
        ctx.rotate(-0.35 * (e.dir || 1));
        ctx.fillStyle = '#1d2542';
        ctx.fillRect(-9, -8, 18, 6);
        ctx.fillRect(-6, -20, 12, 13);
        ctx.restore();
        ctx.strokeStyle = '#1d2542';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-7, -37);
        ctx.lineTo(-2, -37);
        ctx.moveTo(3, -37);
        ctx.lineTo(8, -37);
        ctx.stroke();
        ctx.fillStyle = '#ff9f43';
        ctx.beginPath();
        ctx.moveTo(1, -33);
        ctx.lineTo(8, -29);
        ctx.lineTo(1, -30);
        ctx.fill();
        ctx.strokeStyle = '#6b4226';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-14, -16);
        ctx.lineTo(-22, -4);
        ctx.moveTo(14, -16);
        ctx.lineTo(22, -4);
        ctx.stroke();
        ctx.restore();
        return;
    }
    const bob = e.dead ? 0 : Math.abs(Math.sin(t * 6 + e.x)) * 2;
    ellipse(ctx, 0, 2, 18, 4, 'rgba(20,40,80,0.18)');
    circle(ctx, 0, -14 - bob, 16, '#ffffff');
    circle(ctx, 0, -38 - bob, 11, '#ffffff');
    ctx.fillStyle = '#1d2542';
    ctx.fillRect(-9, -56 - bob, 18, 6);
    ctx.fillRect(-6, -68 - bob, 12, 13);
    ctx.strokeStyle = '#1d2542';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7 * e.dir - 2, -45 - bob);
    ctx.lineTo(-1 * e.dir, -42 - bob);
    ctx.moveTo(7 * e.dir - 2, -42 - bob);
    ctx.stroke();
    circle(ctx, -4 + 3 * e.dir, -39 - bob, 1.8, '#1d2542');
    circle(ctx, 4 + 3 * e.dir, -39 - bob, 1.8, '#1d2542');
    ctx.fillStyle = '#ff9f43';
    ctx.beginPath();
    ctx.moveTo(2 * e.dir, -36 - bob);
    ctx.lineTo(12 * e.dir, -34 - bob);
    ctx.lineTo(2 * e.dir, -32 - bob);
    ctx.fill();
    ctx.strokeStyle = '#6b4226';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-14, -18 - bob);
    ctx.lineTo(-26, -28 - bob + Math.sin(t * 8) * 3);
    ctx.moveTo(14, -18 - bob);
    ctx.lineTo(26, -26 - bob - Math.sin(t * 8) * 3);
    ctx.stroke();
    ctx.restore();
}

export function drawBat(ctx, e, t) {
    const f = e.sleep > 0 ? 0.6 : Math.sin(t * 18 + e.x) * 0.8;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.fillStyle = '#4b3a7a';
    for (const d of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(d * 14, -10 - f * 10, d * 26, -2 - f * 12);
        ctx.quadraticCurveTo(d * 18, 2, d * 14, 6);
        ctx.quadraticCurveTo(d * 8, 2, 0, 4);
        ctx.fill();
    }
    ellipse(ctx, 0, 0, 9, 8, '#5d4a92');
    if (e.sleep > 0) {
        ctx.fillStyle = '#ffd36e';
        ctx.fillRect(-5, -1.5, 4, 1.6);
        ctx.fillRect(1, -1.5, 4, 1.6);
    } else {
        circle(ctx, -3, -1, 2, '#ffd36e');
        circle(ctx, 3, -1, 2, '#ffd36e');
    }
    ctx.restore();
}

export function drawGull(ctx, e, t) {
    const a = e.sleep > 0 ? 0.2 : Math.sin(t * 14 + e.x * 0.1) * 0.9;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.scale(-1, 1);
    ctx.fillStyle = '#d3dce8';
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.quadraticCurveTo(-20, -18 - a * 14, -36, -6 - a * 18);
    ctx.quadraticCurveTo(-20, -2, -4, 4);
    ctx.fill();
    ellipse(ctx, 0, 0, 16, 9, '#ffffff');
    circle(ctx, 13, -7, 7, '#ffffff');
    if (e.sleep > 0) {
        ctx.fillStyle = '#14172b';
        ctx.fillRect(12.5, -8.5, 5, 1.6);
    } else circle(ctx, 15, -8, 1.6, '#14172b');
    ctx.fillStyle = '#ff9f43';
    ctx.beginPath();
    ctx.moveTo(19, -7);
    ctx.lineTo(28, -5);
    ctx.lineTo(19, -3);
    ctx.fill();
    ctx.fillStyle = '#e3eaf3';
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.quadraticCurveTo(-18, 12 + a * 12, -32, 4 + a * 18);
    ctx.quadraticCurveTo(-18, 3, -4, 5);
    ctx.fill();
    ctx.restore();
}

export function drawStalactite(ctx, e) {
    ctx.save();
    ctx.translate(e.x + (e.shake > 0 ? Math.sin(e.shake * 80) * 2 : 0), e.y);
    ctx.fillStyle = '#9fdcff';
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(0, 46);
    ctx.lineTo(12, 0);
    ctx.fill();
    ctx.fillStyle = '#e6f7ff';
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(0, 30);
    ctx.lineTo(4, 0);
    ctx.fill();
    ctx.restore();
}

// La boule grognonne : une boule de neige qui roule en fronçant les sourcils
export function drawRoller(ctx, e, t) {
    const r = 15;
    ctx.save();
    ctx.translate(e.x, e.y);
    if (e.dead) ctx.scale(1.3, Math.max(0.15, 1 - e.dead * 3));
    ellipse(ctx, 0, 2, 16, 4, 'rgba(20,40,80,0.18)');
    const asleep = e.sleep > 0;
    const shake = asleep && e.sleep < 0.8 ? Math.sin(t * 60) * 1.5 : 0;
    ctx.translate(shake, -r);
    circle(ctx, 0, 0, r, '#ffffff');
    // la neige qui roule
    const rot = asleep ? 0 : e.x / r;
    ctx.strokeStyle = 'rgba(120,150,190,0.45)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
        const a = rot + (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 7, Math.sin(a) * 7, 4, a, a + 2);
        ctx.stroke();
    }
    ellipse(ctx, 3, 6, 11, 6, 'rgba(160,185,220,0.35)');
    const d = e.dir || -1;
    if (asleep) {
        ctx.strokeStyle = '#1d2542';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(d * 2 - 5, -2);
        ctx.lineTo(d * 2 - 1, -2);
        ctx.moveTo(d * 2 + 3, -2);
        ctx.lineTo(d * 2 + 7, -2);
        ctx.stroke();
    } else {
        circle(ctx, d * 2 - 3, -2, 2.2, '#1d2542');
        circle(ctx, d * 2 + 5, -2, 2.2, '#1d2542');
        ctx.strokeStyle = '#1d2542';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(d * 2 - 7, -8);
        ctx.lineTo(d * 2 - 1, -5);
        ctx.moveTo(d * 2 + 9, -8);
        ctx.lineTo(d * 2 + 3, -5);
        ctx.stroke();
    }
    ctx.restore();
}

// Le bonus « flocon de givre » : un grand flocon qui tourne doucement
export function drawPowerup(ctx, x, y, t) {
    const bob = Math.sin(t * 3) * 4;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 5);
    circle(ctx, 0, 0, 24, '#9fe9ff');
    ctx.globalAlpha = 1;
    ctx.rotate(t * 0.8);
    for (const [col, w] of [['#2f8fc4', 6], ['#ffffff', 3]]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3;
            const c = Math.cos(a);
            const s = Math.sin(a);
            ctx.moveTo(0, 0);
            ctx.lineTo(c * 15, s * 15);
            ctx.moveTo(c * 9, s * 9);
            ctx.lineTo(c * 9 + Math.cos(a + 0.8) * 6, s * 9 + Math.sin(a + 0.8) * 6);
            ctx.moveTo(c * 9, s * 9);
            ctx.lineTo(c * 9 + Math.cos(a - 0.8) * 6, s * 9 + Math.sin(a - 0.8) * 6);
        }
        ctx.stroke();
    }
    circle(ctx, 0, 0, 3.5, '#7fe8ff');
    ctx.restore();
}

// Boule de glace lancée par Flocon (elle rebondit au sol)
export function drawIceBall(ctx, b, t) {
    ctx.globalAlpha = 0.35;
    circle(ctx, b.x - b.vx * 0.02, b.y - b.vy * 0.02, b.r * 0.8, '#bff4ff');
    ctx.globalAlpha = 1;
    circle(ctx, b.x, b.y, b.r + 1.5, '#2f8fc4');
    circle(ctx, b.x, b.y, b.r, '#8fe6ff');
    circle(ctx, b.x - 2.5, b.y - 2.5, b.r * 0.45, '#ffffff');
    const a = t * 14;
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(b.x + Math.cos(a) * 4, b.y + Math.sin(a) * 4);
    ctx.lineTo(b.x - Math.cos(a) * 4, b.y - Math.sin(a) * 4);
    ctx.stroke();
}

// Les « z » d'un monstre endormi
export function drawZzz(ctx, x, y, t) {
    ctx.font = '800 14px "Bricolage Grotesque", "DM Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 3; i++) {
        const k = (t * 0.7 + i / 3) % 1;
        ctx.globalAlpha = Math.min(1, (1 - k) * 2, k * 6);
        const zx = x + 6 + k * 14 + Math.sin((k + i) * 6) * 2;
        const zy = y - k * 26;
        const size = 10 + k * 6;
        ctx.font = `800 ${size.toFixed(0)}px "Bricolage Grotesque", "DM Sans", system-ui, sans-serif`;
        ctx.strokeStyle = 'rgba(20,30,60,0.85)';
        ctx.lineWidth = 3;
        ctx.strokeText('z', zx, zy);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('z', zx, zy);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
}

// Fine couche de givre sur un monstre endormi par une boule de glace
export function drawIceShell(ctx, x, y, w, h) {
    roundRect(ctx, x - w / 2, y - h, w, h, 8);
    ctx.fillStyle = 'rgba(150,226,255,0.35)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,248,255,0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
}

// Plateforme mobile : une plaque de glace sur un rail en pointillés (on voit où elle va)
export function drawMover(ctx, m, theme) {
    const cx = m.x0 + m.w / 2;
    const cy = m.y0 + 8;
    ctx.strokeStyle = theme === 'cave' ? 'rgba(127,232,255,0.35)' : 'rgba(40,70,120,0.28)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.moveTo(cx - m.ax, cy - m.ay);
    ctx.lineTo(cx + m.ax, cy + m.ay);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#3f86c7';
    roundRect(ctx, m.x, m.y, m.w, 16, 6);
    ctx.fill();
    ctx.fillStyle = '#d9f4ff';
    roundRect(ctx, m.x + 3, m.y + 2, m.w - 6, 6, 3);
    ctx.fill();
    ctx.fillStyle = '#ffd36e';
    circle(ctx, m.x + 8, m.y + 11, 2.5, '#ffd36e');
    circle(ctx, m.x + m.w - 8, m.y + 11, 2.5, '#ffd36e');
    ctx.fillStyle = '#9fdcff';
    for (let x = m.x + 14; x < m.x + m.w - 12; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x - 4, m.y + 16);
        ctx.lineTo(x, m.y + 24);
        ctx.lineTo(x + 4, m.y + 16);
        ctx.fill();
    }
}

// Paquet de neige qui tombe quand le yéti gronde (son ombre prévient où il tombe)
export function drawClump(ctx, c) {
    if (c.y < c.floor - 4) {
        const k = Math.max(0, Math.min(1, 1 - (c.floor - c.y) / 420));
        ellipse(ctx, c.x, c.floor + 2, 10 + k * 14, 4 + k * 2, `rgba(30,36,70,${(0.25 + k * 0.35).toFixed(2)})`);
    }
    if (c.y < -20) return;
    ctx.save();
    ctx.translate(c.x, c.y);
    circle(ctx, 0, 0, 17, '#5d6f93');
    circle(ctx, 0, -1, 15, '#ffffff');
    circle(ctx, -6, -5, 7, '#ffffff');
    circle(ctx, 7, -3, 8, '#eef5ff');
    ellipse(ctx, 2, 6, 10, 5, 'rgba(150,175,215,0.5)');
    ctx.restore();
}

// Onde de choc du yéti : une vague de neige qui court au sol
export function drawWave(ctx, w, groundY, t) {
    const x = w.x;
    ctx.fillStyle = '#5d6f93';
    ctx.beginPath();
    ctx.moveTo(x - 24, groundY);
    ctx.quadraticCurveTo(x - 4 * w.dir, groundY - 46, x + 24, groundY);
    ctx.fill();
    ctx.fillStyle = '#f4f9ff';
    ctx.beginPath();
    ctx.moveTo(x - 20, groundY);
    ctx.quadraticCurveTo(x - 4 * w.dir, groundY - 40, x + 20, groundY);
    ctx.fill();
    for (let i = 0; i < 3; i++) circle(ctx, x - w.dir * (14 + i * 9), groundY - 30 + Math.sin(t * 20 + i) * 4 + i * 8, 3 - i * 0.6, '#ffffff');
}

// Boule de neige lancée par le yéti (contour sombre : lisible sur la brume)
export function drawSnowball(ctx, b) {
    circle(ctx, b.x, b.y, b.r + 2, '#4b5a7c');
    circle(ctx, b.x, b.y, b.r, '#ffffff');
    circle(ctx, b.x - 4, b.y - 4, b.r * 0.4, '#e6f2ff');
}


// ---------------------------------------------------------------- le yéti (boss)
// Raccord avec son ombre dans le film de l'épisode 4 : une masse énorme et voûtée, façon gorille, la tête
// enfoncée dans les épaules, de longs bras qui touchent presque le sol, des jambes courtes et épaisses,
// une fourrure hirsute gris-bleu sombre bordée d'un liseré plus clair, de petits yeux, et l'éclat bleu
// glacier planté dans le front, qui luit (son point faible). Un personnage du projet, pas une imitation.
// Le corps et les bras sont peints UNE fois hors écran (avec leurs variantes « touché » et « gelé »),
// puis recopiés et animés (accroupi, penché, bras levés) ; seuls le visage et l'éclat se dessinent en direct.
// Repère du sprite : pieds au milieu (0, 0), x vers l'avant. Hauteur au repos : YETI_TOP.

export const YETI_TOP = 232; // du sol au sommet du crâne (sans s'accroupir)
export const YETI_SHOULDER = { x: 100, y: -178 }; // pivot des bras
const YC = { rim: '#a9bedb', fur: '#3a465f', dark: '#28314a', face: '#1c2333', skin: '#262d40', knuckle: '#46516c' };

// Contour du corps, moitié droite, du sommet du crâne au milieu de l'entrejambe : [x, y, touffes du segment suivant]
const YETI_BODY = [
    [0, -235, 4], [20, -231, 5], [33, -222, 5], [40, -211, 6], // le crâne, petit, enfoncé entre les épaules
    [58, -219, 8], [82, -225, 11], [104, -215, 18], [120, -194, 14], [126, -166, 8], // la bosse des épaules (grosses touffes)
    [114, -136, 7], [110, -106, 9], [104, -84, 9], // le flanc
    [102, -62, 8], [100, -36, 8], [96, -14, 4], [104, -4, 0], [98, 0, 0], [34, 0, 0], [26, -8, 0], // jambe courte et épaisse
    [24, -40, 5], [16, -60, 0], [0, -64, 0]
];
// Le bras droit, du pivot de l'épaule (0, 0) jusqu'au poing posé au sol (vers y = 184)
const YETI_ARM = [
    [-30, -12, 7], [0, -26, 9], [33, -10, 10], [41, 30, 10], [41, 70, 15], // épaule, biceps, coude (grosse touffe)
    [43, 92, 8], [35, 124, 6], [31, 140, 0], [35, 152, 0], [31, 172, 0], [14, 184, 0], [-12, 184, 0], [-28, 174, 0], [-33, 154, 0], // poing rond
    [-27, 136, 5], [-23, 100, 6], [-27, 60, 6], [-31, 20, 7]
];

function mirrorHalf(R) {
    const pts = R.map((p) => p.slice());
    for (let j = R.length - 2; j >= 1; j--) pts.push([-R[j][0], R[j][1], R[j - 1][2]]);
    return pts;
}

// Chemin hirsute : chaque segment marqué se hérisse de mèches irrégulières qui retombent (fourrure)
function furPath(ctx, pts, seed) {
    const r = prng(seed);
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < pts.length; i++) {
        const [ax, ay, amp] = pts[i];
        const [bx, by] = pts[(i + 1) % pts.length];
        if (!amp) {
            ctx.lineTo(bx, by);
            continue;
        }
        const dx = bx - ax;
        const dy = by - ay;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const nx = uy;
        const ny = -ux;
        const n = Math.max(1, Math.round(len / (12 + r() * 6)));
        for (let k = 0; k < n; k++) {
            const u1 = (k + 1) / n;
            const um = (k + 0.55 + (r() - 0.5) * 0.35) / n;
            const a = amp * (0.35 + r() * 0.95);
            // la pointe de la mèche part vers l'extérieur et retombe un peu (vers le bas et vers l'arrière du tracé)
            const tx = ax + dx * um + nx * a - ux * a * 0.25;
            const ty = ay + dy * um + ny * a + a * 0.5;
            const ex = ax + dx * u1;
            const ey = ay + dy * u1;
            ctx.quadraticCurveTo(ax + dx * (um - 0.25 / n) + nx * a * 0.55, ay + dy * (um - 0.25 / n) + ny * a * 0.55, tx, ty);
            ctx.quadraticCurveTo(ex + nx * a * 0.3, ey + ny * a * 0.3 + a * 0.2, ex, ey);
        }
    }
    ctx.closePath();
}

// Mèches intérieures : de courts traits courbes, à peine plus clairs (le relief de la fourrure)
function furStrands(ctx, r, n, x0, x1, y0, y1, color, len = 10) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
        const x = x0 + r() * (x1 - x0);
        const y = y0 + r() * (y1 - y0);
        const l = len * (0.6 + r() * 0.7);
        const bend = (x < 0 ? -1 : 1) * l * 0.35;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + bend, y + l * 0.5, x + bend * 0.6, y + l);
        ctx.stroke();
    }
}

// Silhouette en deux temps : le liseré clair, puis la fourrure sombre un peu plus bas (le liseré reste visible en haut)
function paintFur(ctx, pts, seed, rimShift = 3.5) {
    furPath(ctx, pts, seed);
    ctx.fillStyle = YC.rim;
    ctx.fill();
    ctx.save();
    ctx.translate(0, rimShift);
    ctx.scale(0.975, 0.985);
    furPath(ctx, pts, seed);
    ctx.fillStyle = YC.fur;
    ctx.fill();
    ctx.restore();
}

function tinted(src, color) {
    const c = document.createElement('canvas');
    c.width = src.width;
    c.height = src.height;
    const x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = color;
    x.fillRect(0, 0, c.width, c.height);
    return c;
}

// Les sprites du yéti (une fois, au lancement du jeu)
export function makeYeti() {
    // corps
    const BW = 280;
    const BH = 256;
    const [body, b] = off(BW, BH);
    b.translate(BW / 2, BH - 8);
    const bodyPts = mirrorHalf(YETI_BODY);
    paintFur(b, bodyPts, 21);
    b.save();
    furPath(b, bodyPts, 21);
    b.clip();
    const r = prng(5);
    // poitrail un peu plus sombre, creux entre les jambes, ombre sous la bosse des épaules
    ellipse(b, 0, -122, 70, 64, 'rgba(24,30,46,0.32)');
    ellipse(b, 0, -36, 20, 26, 'rgba(18,22,36,0.55)');
    ellipse(b, 0, -192, 74, 14, 'rgba(24,30,46,0.28)');
    furStrands(b, r, 34, -104, 104, -190, -78, 'rgba(98,114,146,0.55)', 11);
    furStrands(b, r, 14, -96, 96, -70, -14, 'rgba(98,114,146,0.45)', 9);
    furStrands(b, r, 12, -112, 112, -214, -168, 'rgba(169,190,219,0.4)', 9);
    b.restore();
    // visage : un masque sombre sous l'arcade, museau un peu plus clair
    b.fillStyle = YC.face;
    b.beginPath();
    b.moveTo(-27, -214);
    b.quadraticCurveTo(0, -222, 27, -214);
    b.quadraticCurveTo(32, -194, 22, -178);
    b.quadraticCurveTo(0, -168, -22, -178);
    b.quadraticCurveTo(-32, -194, -27, -214);
    b.fill();
    ellipse(b, 0, -184, 17, 9, YC.skin);
    // l'arcade sourcilière, lourde, avec un reflet
    b.fillStyle = YC.dark;
    b.beginPath();
    b.moveTo(-31, -212);
    b.quadraticCurveTo(0, -226, 31, -212);
    b.quadraticCurveTo(0, -206, -31, -212);
    b.fill();
    b.strokeStyle = 'rgba(169,190,219,0.55)';
    b.lineWidth = 1.6;
    b.beginPath();
    b.moveTo(-26, -216);
    b.quadraticCurveTo(0, -226, 26, -216);
    b.stroke();
    // bras (même sprite pour les deux, retourné à gauche)
    const AW = 92;
    const AH = 214;
    const [arm, a] = off(AW, AH);
    a.translate(AW / 2, 24);
    const armPts = YETI_ARM.map((p) => p.slice());
    paintFur(a, armPts, 33, 3);
    a.save();
    furPath(a, armPts, 33);
    a.clip();
    const ra = prng(8);
    ellipse(a, -12, 72, 13, 60, 'rgba(24,30,46,0.35)');
    furStrands(a, ra, 12, -20, 30, 8, 130, 'rgba(98,114,146,0.55)', 10);
    a.restore();
    // le poing : dos de la main sombre, jointures posées au sol
    a.fillStyle = YC.skin;
    a.beginPath();
    a.moveTo(-28, 160);
    a.quadraticCurveTo(-30, 182, -10, 184);
    a.lineTo(14, 184);
    a.quadraticCurveTo(32, 182, 30, 160);
    a.quadraticCurveTo(2, 168, -28, 160);
    a.fill();
    for (let i = 0; i < 4; i++) ellipse(a, -16 + i * 11, 181, 5.5, 3.5, YC.knuckle);

    // éclat : halo et reflet en croix (comme dans le film), peints une fois
    const glow = document.createElement('canvas');
    glow.width = glow.height = 128;
    const g = glow.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(210,250,255,1)');
    gr.addColorStop(0.25, 'rgba(127,232,255,0.7)');
    gr.addColorStop(1, 'rgba(127,232,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    const flare = document.createElement('canvas');
    flare.width = 256;
    flare.height = 16;
    const f = flare.getContext('2d');
    const fg = f.createLinearGradient(0, 0, 256, 0);
    fg.addColorStop(0, 'rgba(160,236,255,0)');
    fg.addColorStop(0.5, 'rgba(235,252,255,1)');
    fg.addColorStop(1, 'rgba(160,236,255,0)');
    f.fillStyle = fg;
    f.beginPath();
    f.moveTo(0, 8);
    f.quadraticCurveTo(128, 2, 256, 8);
    f.quadraticCurveTo(128, 14, 0, 8);
    f.fill();

    return {
        body, bodyHit: tinted(body, 'rgba(255,236,236,0.85)'), bodyIce: tinted(body, 'rgba(150,226,255,0.8)'), BW, BH,
        arm, armHit: tinted(arm, 'rgba(255,236,236,0.85)'), armIce: tinted(arm, 'rgba(150,226,255,0.8)'), AW, AH,
        glow, flare
    };
}

// Angle des bras (0 = pendants, π ≈ levés au-dessus de la tête), selon l'attaque en cours
function yetiArms(y, t) {
    const sway = Math.sin(t * 2.4) * 0.03;
    const st = y.state;
    const base = 0.24 + sway; // jambes écartées, poings plantés au sol de part et d'autre (comme son ombre dans le film)
    if (st === 'throw') return [base + 0.1, base + (y.arm || 0) * 2.45];
    if (st === 'slam') return y.air ? [2.7, 2.7] : [base + (y.crouch || 0) * 0.35, base + (y.crouch || 0) * 0.35];
    if (st === 'charge' && y.run) {
        const sw = Math.sin(t * 16) * 0.45;
        return [0.5 + sw, 0.5 - sw];
    }
    if (st === 'roar' || (st === 'intro' && y.roar > 0.3)) return [0.55 + (y.roar || 0) * 0.35, 0.55 + (y.roar || 0) * 0.35];
    if (st === 'tired') return [0.17, 0.17];
    if (st === 'sulk') return [0.02, 0.02]; // vaincu : tassé, les bras ballants
    return [base, base];
}

// y : { x, y (pieds), dir, crouch (0-1), lean, state, roar, flash, ice (0-1), shard, air, t }
export function drawYeti(ctx, y, t, spr, groundY) {
    const crouch = y.crouch || 0;
    const sy = 1 - 0.28 * crouch;
    const sx = 1 + 0.1 * crouch;
    const tired = y.state === 'tired';
    const frozen = y.state === 'frozen';
    const breathe = frozen ? 0 : tired ? Math.sin(t * 9) * 0.035 : Math.sin(t * 2.4) * 0.012;
    const quake = frozen ? 0 : (y.roar || 0) > 0.3 ? Math.sin(t * 95) * 2.4 * y.roar : 0;
    const lift = groundY - y.y; // en l'air (saut écrasant) : l'ombre reste au sol
    ellipse(ctx, y.x, groundY + 3, 140 * sx * Math.max(0.45, 1 - lift / 400), 11, 'rgba(18,22,44,0.3)');
    ctx.save();
    ctx.translate(y.x + quake, y.y);
    ctx.scale(y.dir, 1);
    if (y.lean) ctx.rotate(y.lean);
    ctx.scale(sx, sy * (1 + breathe));
    const hit = y.flash > 0 ? Math.min(1, y.flash / 0.25) : 0;
    const ice = frozen ? 1 : Math.min(1, y.ice || 0);
    const layer = (img, imgHit, imgIce, dx, dy, w, h) => {
        ctx.drawImage(img, dx, dy, w, h);
        if (ice > 0) {
            ctx.globalAlpha = ice * 0.75;
            ctx.drawImage(imgIce, dx, dy, w, h);
        }
        if (hit > 0) {
            ctx.globalAlpha = hit * 0.8;
            ctx.drawImage(imgHit, dx, dy, w, h);
        }
        ctx.globalAlpha = 1;
    };
    // bras : pendants, derrière le torse (la bosse des épaules recouvre leur attache) ; levés, devant
    const [aL, aR] = yetiArms(y, t);
    const drawArm = (d, ang) => {
        ctx.save();
        ctx.translate(d * YETI_SHOULDER.x, YETI_SHOULDER.y);
        ctx.scale(d, 1);
        ctx.rotate(-ang);
        layer(spr.arm, spr.armHit, spr.armIce, -spr.AW / 2, -24, spr.AW, spr.AH);
        if (d === 1 && y.holding) {
            circle(ctx, 0, 190, 17, '#4b5a7c');
            circle(ctx, 0, 190, 15, '#ffffff');
            circle(ctx, -4, 186, 6, '#e6f2ff');
        }
        ctx.restore();
    };
    const arms = [[-1, aL], [1, aR]];
    arms.forEach(([d, ang]) => ang <= 1.2 && drawArm(d, ang));
    layer(spr.body, spr.bodyHit, spr.bodyIce, -spr.BW / 2, -spr.BH + 8, spr.BW, spr.BH);
    arms.forEach(([d, ang]) => ang > 1.2 && drawArm(d, ang));

    // visage (en direct) : petits yeux pâles et méchants, mâchoire qui s'ouvre quand il gronde
    const roar = frozen ? 0 : y.roar || 0;
    const sulk = y.state === 'sulk';
    if (tired || sulk || frozen) {
        ctx.strokeStyle = frozen ? '#e6fbff' : '#c9dcf2';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-15, -199);
        ctx.lineTo(-6, sulk ? -197 : -200);
        ctx.moveTo(8, sulk ? -197 : -200);
        ctx.lineTo(17, -199);
        ctx.stroke();
    } else {
        ellipse(ctx, -10, -200, 4.6, 3, '#d8f3ff');
        ellipse(ctx, 13, -200, 4.6, 3, '#d8f3ff');
        circle(ctx, -8.6, -199.6, 1.9, '#0d1220');
        circle(ctx, 14.4, -199.6, 1.9, '#0d1220');
        ctx.strokeStyle = YC.face;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-18, -207);
        ctx.lineTo(-4, -202);
        ctx.moveTo(21, -207);
        ctx.lineTo(7, -202);
        ctx.stroke();
    }
    const open = tired ? 5 + Math.sin(t * 9) * 2 : roar > 0.05 ? 4 + roar * 11 : 0;
    if (open > 0) {
        ellipse(ctx, 1, -183 + open * 0.3, 11 + open * 0.25, open, '#0d1220');
        ctx.fillStyle = '#e8f6ff';
        ctx.beginPath();
        ctx.moveTo(-8, -183 - open * 0.65);
        ctx.lineTo(-5, -183 - open * 0.65 + 6);
        ctx.lineTo(-2, -183 - open * 0.65);
        ctx.moveTo(4, -183 - open * 0.65);
        ctx.lineTo(7, -183 - open * 0.65 + 6);
        ctx.lineTo(10, -183 - open * 0.65);
        ctx.fill();
    } else {
        ctx.strokeStyle = '#0d1220';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        if (sulk) {
            ctx.moveTo(-8, -180);
            ctx.quadraticCurveTo(1, -186, 10, -180);
        } else {
            ctx.moveTo(-8, -184);
            ctx.quadraticCurveTo(1, -181, 10, -184);
        }
        ctx.stroke();
    }

    // l'éclat bleu glacier planté dans le front : il luit, plus fort quand le yéti est vulnérable
    if (y.shard) {
        const weak = tired || frozen;
        const pulse = 0.5 + 0.5 * Math.sin(t * (weak ? 9 : 4));
        ctx.save();
        ctx.translate(3, -222);
        ctx.scale(1 / sx, 1 / sy);
        ctx.globalCompositeOperation = 'lighter';
        const gs = (weak ? 70 : 54) + pulse * 12;
        ctx.globalAlpha = 0.55 + 0.3 * pulse;
        ctx.drawImage(spr.glow, -gs / 2, -gs / 2, gs, gs);
        const fl = (weak ? 190 : 140) + pulse * 30;
        ctx.globalAlpha = 0.45 + 0.35 * pulse;
        ctx.drawImage(spr.flare, -fl / 2, -5, fl, 10);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(spr.flare, -fl * 0.42, -4, fl * 0.84, 8);
        ctx.restore();
        ctx.save();
        ctx.translate(3, -222);
        ctx.scale(1 / sx, 1 / sy);
        ctx.rotate(0.22);
        drawShardShape(ctx, 0, 0, 1.15);
        ctx.restore();
    }
    ctx.restore();
}


export function drawShardShape(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#bff4ff';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(7, 0);
    ctx.lineTo(0, 14);
    ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(7, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

export function drawHeart(ctx, x, y, s, full) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.bezierCurveTo(-10, -4, -6, -12, 0, -6);
    ctx.bezierCurveTo(6, -12, 10, -4, 0, 4);
    ctx.fillStyle = full ? '#ff5d73' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.restore();
}

export { TAU };
