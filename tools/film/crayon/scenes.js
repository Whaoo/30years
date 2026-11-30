/* scenes.js — le découpage du film « La Grande Quête de Flocon » (version crayon).
   SHOTS : les plans (début, fin, dessin) ; CAPS : la narration ; PARTS : les 5 films du site.
   window.renderAt(t) dessine l'image du temps t (en secondes) dans le canevas principal. */
'use strict';

let DUR = 245;
const PARTS = [
  { id: 'prologue', from: 0, to: 90, title: 'Le prologue' },
  { id: 'chapitre2', from: 90, to: 114, title: 'Chapitre 2 · Le village de Noël' },
  { id: 'chapitre3', from: 114, to: 138, title: 'Chapitre 3 · L’Archipel du Tri' },
  { id: 'chapitre4', from: 138, to: 170, title: 'Chapitre 4 · Le fort du Golem' },
  { id: 'noel', from: 170, to: 245, title: 'Épilogue · Joyeux Noël !' }
];
const SHOTS = [], CAPS = [];
const shot = (id, from, to, draw, trans = 'fade', td = 0.8) => SHOTS.push({ id, from, to, draw, trans, td });
const cap = (t0, t1, text, who) => CAPS.push({ t0, t1, text, who });

/* ================================================================ outils de mise en scène */
const arc = (a, b, u, hgt) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(Math.PI * u) * hgt];
const scarfShardPos = (x, y, s, face, i) => [x + (4 - 18 + i * 18) * s * face, y - 82 * s];

function paperBg(k, w = W, h = H, col = PAL.paper) {
  k.ctx.fillStyle = col; k.ctx.fillRect(0, 0, w, h);
  k.box(-10, -10, w + 20, h + 20, '#e9dcc0', { fill: col, tex: 0.35, angle: 0.2, len: 30, edge: false, wob: 0 });
}
/* texte « au crayon » : le texte est rempli puis hachuré */
function crayonText(x, text, font, col, cx, cy, align = 'center', tex = 1.2) {
  x.save(); x.font = font;
  const m = x.measureText(text), w = Math.ceil(m.width) + 40, h = Math.ceil((m.actualBoundingBoxAscent || 60) + (m.actualBoundingBoxDescent || 20)) + 30;
  const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
  const tx = c.getContext('2d'); tx.scale(2, 2); tx.font = font; tx.fillStyle = col; tx.textBaseline = 'alphabetic';
  const base = (m.actualBoundingBoxAscent || 60) + 15;
  tx.fillText(text, 20, base);
  tx.globalCompositeOperation = 'source-atop';
  Kit(tx, hashStr(text)).texture([0, 0, w, h], col, { tex, angle: -0.9, len: 10, alpha: 1.6 });
  const ox = align === 'center' ? cx - w / 2 : align === 'right' ? cx - w + 20 : cx - 20;
  x.drawImage(c, ox, cy - base, w, h);
  x.restore();
}
function snowfall(ctx, t, n, speed = 40, seed = 1, wind = 10, size = 2.4, a = 0.85) {
  ctx.save(); ctx.fillStyle = '#ffffff'; ctx.globalAlpha *= a;
  const p = new Path2D();
  for (let i = 0; i < n; i++) {
    const r1 = h2(i, seed), r2 = h2(seed, i), r3 = h2(i + 7, seed + 3), sp = 0.5 + r3;
    const y = ((r2 * (H + 40) + t * speed * sp) % (H + 40)) - 20;
    const x = ((r1 * (W + 80) + t * wind * sp + Math.sin(t * 1.3 + i) * 8) % (W + 80) + W + 80) % (W + 80) - 40;
    const r = size * (0.5 + r3 * 0.8);
    p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU);
  }
  ctx.fill(p); ctx.restore();
}
function aurora(ctx, t, x0, x1, yb, a = 1) {
  const cols = [['#6ff2c4', 0.32], ['#9a7bff', 0.24], ['#4fd6ff', 0.22]];
  cols.forEach(([col, al], j) => {
    const top = [], amp = 60 + j * 20;
    for (let x = x0; x <= x1; x += 20) top.push([x, yb + j * 34 + (noise2(x * 0.004 + j * 5, t * 0.12 + j) - 0.5) * amp * 2 + Math.sin(x * 0.006 + t * 0.4 + j) * 20]);
    const g = ctx.createLinearGradient(0, yb - amp, 0, yb + 200);
    g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.35, rgba(col, al * a)); g.addColorStop(1, rgba(col, 0));
    ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(top[0][0], top[0][1]);
    top.forEach(q => ctx.lineTo(q[0], q[1] - 30)); for (let i = top.length - 1; i >= 0; i--) ctx.lineTo(top[i][0], top[i][1] + 170);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgba(col, 0.09 * a); ctx.lineWidth = 3;
    for (let i = 0; i < top.length; i += 1) { const q = top[i], l = 30 + 110 * noise2(i * 0.7, t * 0.5 + j), ox = (h2(i, j) - 0.5) * 16; ctx.beginPath(); ctx.moveTo(q[0] + ox, q[1] - 10 - l * 0.2); ctx.lineTo(q[0] + ox + 3, q[1] + l); ctx.stroke(); }
    ctx.restore();
  });
}
function stars(k, n, w, h, ymax, seed = 3) {
  const r = mulberry(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * ymax, s = 0.6 + r() * 1.4;
    k.ctx.fillStyle = r() < 0.8 ? '#fff6d6' : '#cfe0ff'; k.ctx.globalAlpha = 0.4 + r() * 0.6;
    k.ctx.beginPath(); k.ctx.arc(x, y, s, 0, TAU); k.ctx.fill();
  }
  k.ctx.globalAlpha = 1;
  for (let i = 0; i < n / 14; i++) k.sparkle(r() * w, r() * ymax * 0.8, 3 + r() * 4, '#ffe58a', 0.8);
}
function pencil(k, x, y, rot = -0.6, col = PAL.purple) {
  const c = k.ctx; c.save(); c.translate(x, y); c.rotate(rot);
  k.shape([[0, 0], [22, -7], [22, 7]], '#e8c49a', { smooth: false, tex: 0.5 });
  k.shape([[0, 0], [8, -2.6], [8, 2.6]], col, { smooth: false, tex: 0 });
  k.box(22, -9, 120, 18, col, { seg: 4, angle: 0 });
  k.line([[24, -3], [140, -3]], shade(col, 0.3), 2, { passes: 1, dash: false });
  k.box(142, -9, 14, 18, '#b9bcc8', { seg: 2, tex: 0.4 });
  k.box(156, -9, 18, 18, PAL.pink, { seg: 2, tex: 0.4 });
  c.restore();
}
function fujiPeak(k, cx, base, top, hw, o = {}) {
  const { R } = k, cw = hw * 0.07;
  const yAt = t => base - (base - top) * Math.pow(t, 1.55);
  const LP = t => [lerp(cx - hw, cx - cw, t), yAt(t)], RP = t => [lerp(cx + hw, cx + cw, t), yAt(t)];
  const crater = [[cx - cw * 0.5, top + 4], [cx, top + 1], [cx + cw * 0.4, top + 5]];
  const body = [];
  for (let i = 0; i <= 16; i++) body.push(LP(i / 16));
  body.push(...crater);
  for (let i = 16; i >= 0; i--) body.push(RP(i / 16));
  body.push([cx + hw, base + 40], [cx - hw, base + 40]);
  const g = k.vg(top, base, [o.c1 || '#3a5cc6', o.c2 || '#5b3fae']);
  k.shape(body, g.col, { fill: g.fill, angle: -1.1 });
  k.clip(body, true, () => k.shape([[cx + 6, top], [cx + hw * 0.15, yAt(0.6)], [cx + hw * 0.3, base + 40], [cx + hw + 20, base + 40], [cx + hw + 20, top - 20]], '#1a2370', { opacity: 0.35, edge: false, smooth: false, wob: 0 }));
  const ts = o.snow ?? 0.45, snow = [];
  for (let i = 0; i <= 10; i++) snow.push(LP(lerp(ts, 1, i / 10)));
  snow.push(...crater);
  for (let i = 10; i >= 0; i--) snow.push(RP(lerp(ts, 1, i / 10)));
  const sr = RP(ts), sl = LP(ts), m = 18;
  for (let i = 1; i < m; i++) { const u = i / m, cc = 1 - Math.abs(u - 0.5) * 1.3; snow.push([lerp(sr[0], sl[0], u) + R(-3, 3), sr[1] + (i % 2 ? 8 + R(6, 36) * cc * (hw / 300) : R(-12, -2))]); }
  k.clip(body, true, () => k.shape(snow, '#e3e9f6', { fill: '#fdfcf8', angle: -1.25, len: 16, tex: 0.9, edgeShade: -0.2 }));
  k.clip(snow, true, () => {
    k.shape([[cx + 4, top - 10], [cx + hw * 0.08, top + (base - top) * 0.3], [cx + hw * 0.2, base], [cx + hw, base], [cx + hw, top - 10]], '#8f9bd8', { opacity: 0.45, edge: false, smooth: false, wob: 0 });
    for (let i = 0; i < 8; i++) {
      const s0 = cx + R(-cw, cw), sp = (s0 - cx) / cw, ex = cx + sp * hw * R(0.4, 0.75), ey = yAt(ts) + R(5, 40);
      k.line([[s0, top + 4], [lerp(s0, ex, 0.45) + R(-6, 6), lerp(top, ey, 0.45)], [ex, ey]], '#b3bde6', R(1.4, 2.6), { alpha: 0.7 });
    }
  });
  return body;
}
function treeGeom(x, y, h) {
  const bulbs = [];
  for (let i = 0; i < 5; i++) {
    const tb = y - h * 0.1 - i * h * 0.16, tw = h * 0.62 * (1 - i * 0.17), th = h * 0.3;
    for (let j = 1; j <= 7; j += 2) { const u = j / 8; bulbs.push([x - tw * 0.42 + tw * 0.84 * u, tb - th * 0.35 + Math.sin(u * Math.PI) * th * 0.18]); }
  }
  return { bulbs, star: [x, y - h * 0.1 - 4 * h * 0.16 - h * 0.3 - 4] };
}
function treeLights(k, x, y, h, lit, t) {
  const g = treeGeom(x, y, h), cols = [PAL.red, PAL.gold, '#7ff7ff', PAL.pink, '#ffffff'];
  g.bulbs.forEach((q, i) => {
    if (lit * g.bulbs.length <= i) return;
    const tw = 0.75 + 0.25 * Math.sin(t * 5 + i * 1.7), col = cols[i % cols.length];
    k.glow(q[0], q[1], 18, col, 0.55 * tw);
    k.ctx.fillStyle = col; k.ctx.beginPath(); k.ctx.arc(q[0], q[1], 4.4, 0, TAU); k.ctx.fill();
  });
  if (lit >= 0.999) { k.glow(g.star[0], g.star[1], 70, '#ffe58a', 0.6 + 0.1 * Math.sin(t * 3)); k.seed('star'); k.star(g.star[0], g.star[1], h * 0.05, PAL.gold, { tex: 0.4 }); }
}
function magnifier(ctx, k, x, y, r, a, text, t, from) {
  if (a <= 0) return;
  const sc = EASE.back(clamp(a)), c = ctx;
  if (from) { c.save(); c.globalAlpha = clamp(a * 2) * 0.6; c.setLineDash([4, 8]); c.strokeStyle = '#ffffff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(from[0], from[1]); c.lineTo(x - r * 0.6 * sc, y + r * 0.6 * sc); c.stroke(); c.restore(); }
  const img = cached('lens:' + text, 2 * r + 40, 2 * r + 40, (kk, x2) => {
    const cx = r + 20, cy = r + 20;
    kk.shape(kk.ellipse(cx, cy, r, r, 40, 0.005), '#d9f3fb', { fill: '#eefaff', angle: -0.8, tex: 0.8 });
    kk.ctx.save(); kk.trace(kk.ellipse(cx, cy, r - 4, r - 4, 40, 0), true); kk.ctx.clip();
    kk.ctx.translate(cx, cy); kk.ctx.rotate(-0.15); kk.ctx.scale(5.2 * r / 170, 5.2 * r / 170);
    kk.shape([[0, -26], [11, -4], [4, 24], [-10, 5]], '#bfeefc', { fill: '#e6fbff', smooth: false, tex: 0.6, edgeShade: -0.4 });
    kk.ctx.restore();
    x2.save(); x2.translate(cx, cy + 6); x2.rotate(-0.12);
    x2.font = `italic 600 ${Math.round(r * 0.26)}px ${FONT.book}`; x2.textAlign = 'center'; x2.fillStyle = '#2a5d86'; x2.globalAlpha = 0.85;
    x2.fillText(text, 0, 0); x2.restore();
    kk.line(kk.ellipse(cx, cy, r, r, 40, 0.005), '#b8902a', 7, { close: true, dash: false, passes: 2 });
    kk.line(kk.ellipse(cx - r * 0.25, cy - r * 0.3, r * 0.42, r * 0.22, 20, 0, -0.6).slice(10, 18), '#ffffff', 4, { dash: false, passes: 1, alpha: 0.6 });
  });
  c.save(); c.translate(x, y); c.scale(sc, sc); c.rotate(Math.sin(t * 1.4) * 0.02);
  c.globalAlpha = clamp(a * 3); c.drawImage(img, -r - 20, -r - 20, img.lw, img.lh); c.restore();
  k.glow(x - r * 0.3, y + r * 0.1, r * 0.5, '#9fe8ff', 0.2 * Math.sin(t * 3) + 0.2);
}
function titleCard(ctx, kicker, title, date, a) {
  if (a <= 0) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = a * 0.5; ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, W, H);
  const img = cached('title:' + title, W, 380, (k, x) => {
    paperLabel(k, W / 2 - 400, 60, 800, 250, '#fbf6ea');
    k.line([[W / 2 - 360, 90], [W / 2 + 360, 90]], PAL.purple, 2, { alpha: 0.35, passes: 1 });
    x.font = `700 19px ${FONT.sans}`; x.fillStyle = PAL.purple; x.textAlign = 'center';
    x.fillText(kicker.toUpperCase().split('').join(' '), W / 2, 122);
    crayonText(x, title, `400 66px ${FONT.title}`, '#2b2233', W / 2, 205);
    x.font = `italic 400 29px ${FONT.book}`; x.fillStyle = '#7a4a2a'; x.fillText(date, W / 2, 262);
    for (let i = 0; i < 3; i++) shard(k, W / 2 - 330 + i * 18, 270 - i * 4, 0.6, 0.6, -0.3 + i * 0.3);
  });
  const sc = 0.9 + 0.1 * EASE.back(clamp(a));
  ctx.globalAlpha = clamp(a); ctx.translate(W / 2, H / 2); ctx.scale(sc, sc); ctx.rotate((1 - clamp(a)) * -0.04);
  ctx.drawImage(img, -W / 2, -190, W, 380); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
}
const cardAlpha = (lt, t0, t1) => clamp((lt - t0) / 0.6) * clamp((t1 - lt) / 0.5);
function fireworks(ctx, k, t, times, x0, x1, y0, y1) {
  times.forEach((ft, i) => {
    const u = (t - ft) / 2.2; if (u < 0 || u > 1) return;
    const cx = lerp(x0, x1, h2(i, 5)), cy = lerp(y0, y1, h2(5, i)), col = [PAL.gold, PAL.pink, '#7ff7ff', PAL.orange, '#b98cff', '#ffffff'][i % 6];
    const r = 30 + EASE.out(u) * 110, a = 1 - u;
    k.glow(cx, cy, r * 1.2, col, 0.25 * a);
    ctx.save(); ctx.fillStyle = col; ctx.globalAlpha = a;
    for (let j = 0; j < 26; j++) { const ang = j / 26 * TAU + i, rr = r * (0.85 + 0.15 * h2(j, i)); ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr + u * u * 30, 3.2 * (1 - u * 0.5), 0, TAU); ctx.fill(); }
    ctx.restore();
  });
}
function frostOverlay(ctx, amount, t) {
  if (amount <= 0) return;
  const frost = cached('frost', W, H, (k, x) => {
    x.fillStyle = 'rgba(190,225,250,0.55)'; x.fillRect(0, 0, W, H);
    const r = mulberry(11);
    const branch = (px, py, ang, len, d) => {
      if (d > 4 || len < 6) return;
      const ex = px + Math.cos(ang) * len, ey = py + Math.sin(ang) * len;
      k.line([[px, py], [ex, ey]], '#ffffff', Math.max(1, 3.4 - d * 0.7), { passes: 1, dash: false, alpha: 0.8 });
      for (let i = 1; i <= 3; i++) {
        const bx = lerp(px, ex, i / 4), by = lerp(py, ey, i / 4);
        branch(bx, by, ang + 0.9, len * 0.38, d + 1); branch(bx, by, ang - 0.9, len * 0.38, d + 1);
      }
    };
    for (let i = 0; i < 46; i++) {
      const side = i % 4, u = r();
      const [px, py, ang] = side === 0 ? [u * W, 0, Math.PI / 2] : side === 1 ? [u * W, H, -Math.PI / 2] : side === 2 ? [0, u * H, 0] : [W, u * H, Math.PI];
      branch(px, py, ang + (r() - 0.5) * 0.9, 60 + r() * 110, 0);
    }
  });
  const buf = FROSTBUF.getContext('2d');
  buf.setTransform(1, 0, 0, 1, 0, 0); buf.globalCompositeOperation = 'source-over'; buf.clearRect(0, 0, W, H);
  buf.drawImage(frost, 0, 0);
  buf.globalCompositeOperation = 'destination-out';
  const rr = lerp(H * 1.15, H * 0.22, clamp(amount));
  const g = buf.createRadialGradient(W / 2, H / 2, rr * 0.55, W / 2, H / 2, rr);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  buf.fillStyle = g; buf.fillRect(0, 0, W, H);
  buf.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = clamp(amount * 1.6); ctx.drawImage(FROSTBUF, 0, 0); ctx.restore();
}

/* ================================================================ décors (peints une fois) */
const P = { igloo: [300, 590], monts: [320, 370], village: [610, 400], archipel: [1030, 470], fort: [790, 150] };

function bgMap() {
  return cached('map', W, H, (k, x) => {
    paperBg(k);
    k.box(34, 34, W - 68, H - 68, '#a9c7e8', { fill: '#cfe0f2', tex: 0.9, angle: 0.15, len: 26, edge: false, wob: 0 });
    for (let i = 0; i < 70; i++) { const px = k.R(50, W - 80), py = k.R(50, H - 60); k.line([[px, py], [px + 8, py - 3], [px + 16, py]], '#7fa6d6', 1.4, { passes: 1, dash: false, alpha: 0.6 }); }
    const blob = (cx, cy, rx, ry, n, amp, seed) => { const pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, m = 1 + amp * (noise2(seed + Math.cos(a) * 1.6, seed + Math.sin(a) * 1.6) - 0.5); pts.push([cx + Math.cos(a) * rx * m, cy + Math.sin(a) * ry * m]); } return pts; };
    const lands = [blob(540, 430, 430, 250, 60, 0.6, 3), blob(790, 190, 170, 130, 36, 0.5, 9), blob(660, 300, 260, 160, 40, 0.4, 14)];
    const isles = [blob(1040, 440, 70, 44, 22, 0.5, 21), blob(1130, 530, 54, 34, 20, 0.5, 23), blob(990, 545, 50, 30, 20, 0.5, 27), blob(1110, 370, 40, 26, 18, 0.5, 29)];
    const all = [...lands, ...isles];
    const grow = (l, f) => { const b = k.bbox(l), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; return l.map(([a, c]) => [cx + (a - cx) * f, cy + (c - cy) * f]); };
    all.forEach(l => k.shape(grow(l, 1.06), '#dcebf7', { fill: '#e6f0fa', edge: false, tex: 0.3 }));
    all.forEach(l => k.line(l, '#5d6f9a', 2.2, { close: true, alpha: 0.7 }));            // le contour de toutes les côtes…
    all.forEach(l => k.shape(grow(l, 0.985), '#dfe7f5', { fill: '#fbfaf6', angle: -0.6, tex: 0.8, edge: false, wob: 0 })); // …puis la neige recouvre les traits intérieurs
    // relief : collines hachurées, petits sapins, sentiers
    for (let i = 0; i < 16; i++) {
      const px = k.R(180, 900), py = k.R(260, 620);
      if (Math.hypot(px - P.village[0], py - P.village[1]) < 110 || Math.hypot(px - P.monts[0], py - P.monts[1]) < 120 || Math.hypot(px - P.igloo[0], py - P.igloo[1]) < 90) continue;
      if (i % 2) for (let j = 0; j < 3; j++) pine(k, px + j * 16, py + (j % 2) * 6, 34, '#2f8a5e', 1);
      else k.line([[px - 24, py], [px - 8, py - 12], [px + 8, py - 14], [px + 24, py]], '#9fb0d8', 2, { alpha: 0.8 });
    }
    // ponts de banquise de l'archipel
    k.line([[960, 470], [990, 455], [1000, 445]], '#9fb6d8', 3, { dash: false, alpha: 0.6 });
    k.line([[1075, 470], [1100, 510]], '#9fb6d8', 3, { dash: false, alpha: 0.6 });
    // cadre
    k.line(k.rect(22, 22, W - 44, H - 44, 8), '#3b2f4a', 2.4, { close: true, smooth: false });
    k.line(k.rect(30, 30, W - 60, H - 60, 8), '#3b2f4a', 1.2, { close: true, smooth: false, alpha: 0.6 });
    // cartouche
    paperLabel(k, 60, 56, 330, 78, '#fbf6ea');
    crayonText(x, 'Royaume du Pôle', `400 40px ${FONT.title}`, '#3b2f6a', 225, 108);
    // rose des vents
    k.star(1170, 640, 30, PAL.red, { tex: 0.5 }); k.star(1170, 640, 14, PAL.paper, { tex: 0, edge: false });
    x.font = `700 18px ${FONT.sans}`; x.fillStyle = '#3b2f4a'; x.textAlign = 'center'; x.fillText('N', 1170, 598);
  }, 1.5);
}
function icon(name) {
  return cached('ico:' + name, 300, 230, (k, x) => {
    x.translate(150, 160);
    const label = (txt, dy = 38) => {
      x.font = `italic 600 27px ${FONT.book}`; x.textAlign = 'center';
      x.lineWidth = 6; x.strokeStyle = 'rgba(251,250,246,0.9)'; x.lineJoin = 'round'; x.strokeText(txt, 0, dy + 4);
      x.fillStyle = '#3b2f4a'; x.fillText(txt, 0, dy + 4);
    };
    if (name === 'igloo') { k.shape(k.ellipse(0, 8, 110, 22, 20), '#b9c8ea', { opacity: 0.8, edge: false, tex: 0.5 }); igloo(k, -10, 8, 0.48); label('chez Mamie Banquise', 34); }
    if (name === 'monts') { fujiPeak(k, 30, 10, -110, 95, { snow: 0.5 }); fujiPeak(k, -45, 14, -70, 70, { snow: 0.55, c1: '#5d73cf', c2: '#7a5cc0' }); label('Les Monts Givrés'); }
    if (name === 'village') {
      house(k, -95, 8, 46, 36, '#f3c39a', PAL.red); house(k, 50, 10, 46, 32, '#bfe0d8', PAL.blue);
      tree(k, 0, 14, 120, { lit: 1 }); label('Le village de Noël', 40);
    }
    if (name === 'archipel') {
      k.box(-48, -46, 96, 54, PAL.purple, { seg: 3 }); k.box(-36, -36, 72, 30, PAL.yellow, { seg: 2 });
      k.box(22, -80, 16, 36, '#3a3f5c', { seg: 2 }); k.cloud(40, -90, 46, { n: 3 });
      parcel(k, -64, 0, 0.8, PAL.red); parcel(k, 66, 0, 0.8, PAL.blue); label('L’Archipel du Tri', 40);
    }
    if (name === 'fort') {
      k.shape([[-110, 14], [-40, -60], [0, -40], [60, -90], [120, 14]], '#7a8fc8', { angle: -1 });
      k.box(-40, -110, 90, 60, '#c3d6f5', { seg: 3 });
      for (let i = 0; i < 4; i++) k.box(-40 + i * 25, -122, 14, 14, '#c3d6f5', { seg: 1 });
      k.box(-62, -140, 30, 90, '#a9c0ec', { seg: 3 }); k.box(44, -150, 30, 100, '#a9c0ec', { seg: 3 });
      k.shape([[-66, -140], [-47, -176], [-28, -140]], '#dff2ff', { smooth: false }); k.shape([[40, -150], [59, -190], [78, -150]], '#dff2ff', { smooth: false });
      k.glow(4, -80, 40, '#9fe8ff', 0.5); label('Le fort du Golem', 40);
    }
  });
}
function drawIcon(ctx, name, p, s) {
  if (s <= 0) return;
  const img = icon(name);
  ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(s, s); ctx.drawImage(img, -150, -160, 300, 230); ctx.restore();
}
function mapPath() {
  const pts = [P.igloo, [270, 480], P.monts, [460, 330], P.village, [800, 470], [930, 480], P.archipel, [990, 320], [900, 230], P.fort];
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < 12; j++) { const u = j / 12; out.push([lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)]); }
  out.push(P.fort);
  // lissage
  for (let it = 0; it < 6; it++) for (let i = 1; i < out.length - 1; i++) out[i] = [(out[i - 1][0] + out[i][0] * 2 + out[i + 1][0]) / 4, (out[i - 1][1] + out[i][1] * 2 + out[i + 1][1]) / 4];
  return out;
}

function bgIgloo(dawn) {
  return cached(dawn ? 'dawn' : 'dusk', 1440, 760, (k, x) => {
    const sky = dawn ? k.vg(0, 480, ['#86b6e6', '#f2c3cf', '#ffd9a8', '#fff1cc']) : k.vg(0, 480, ['#272a73', '#6a4aa0', '#dc86a6', '#f6c29a']);
    k.box(-20, -20, 1480, 520, sky.col, { fill: sky.fill, angle: 0.04, len: 28, edge: false, wob: 0 });
    if (dawn) { k.glow(1040, 455, 260, '#fff0b0', 0.8); k.shape(k.ellipse(1040, 455, 60, 60, 36, 0.01), '#ffd75e', { angle: -0.5, edgeAlpha: 0.2 }); k.cloud(300, 150, 170, { n: 6 }); k.cloud(840, 90, 130); }
    else { stars(k, 90, 1440, 300, 280, 4); k.dot(1120, 110, 30, '#f8eab8', { angle: -0.4 }); k.dot(1134, 100, 26, '#6a4aa0', { tex: 0.3, edge: false }); k.cloud(500, 210, 150, { n: 5, fill: '#e9c9e6', col: '#d5aed4' }); }
    k.ridge(450, 150, 0.004, dawn ? '#b6a7e0' : '#7f6bc4', 2, { bottom: 760 });
    fujiPeak(k, 760, 470, 250, 300, dawn ? { c1: '#7b8fdc', c2: '#9a7cd0', snow: 0.5 } : { c1: '#4e5fbe', c2: '#6b4fb3', snow: 0.5 });
    k.ridge(478, 50, 0.007, dawn ? '#8f7fd2' : '#5c4aa8', 8, { bottom: 760 });
    const gnd = k.vg(480, 760, ['#f3f4fb', dawn ? '#f8e6ea' : '#c9c6ec']);
    const g = [[-20, 800]]; for (let xx = -20; xx <= 1460; xx += 20) g.push([xx, 500 + 16 * noise1(xx * 0.01 + 3)]); g.push([1460, 800]);
    k.shape(g, gnd.col, { fill: gnd.fill, angle: 0.08, len: 22, edgeShade: -0.15 });
    for (let i = 0; i < 26; i++) { const px = k.R(0, 1440), py = k.R(560, 740); k.line(k.seg(px, py, px + k.R(30, 80), py + k.R(-2, 2), 3), '#b9c4ea', 2.2, { alpha: 0.5, passes: 1 }); }
    pine(k, 1180, 560, 220, '#1f7a64'); pine(k, 1270, 580, 170, '#16a08a'); pine(k, 1360, 570, 240, '#1f7a64'); pine(k, 70, 570, 200, '#1f7a64'); pine(k, 150, 590, 140, '#16a08a');
    igloo(k, 400, 560, 1.0, dawn ? 0.6 : 1);
    k.box(560, 500, 6, 60, '#7a4a24', { seg: 2 }); k.shape([[548, 500], [600, 492], [602, 512], [550, 518]], '#f3e6c8', { tex: 0.5 });
    x.save(); x.translate(575, 508); x.rotate(-0.08); x.font = `italic 600 14px ${FONT.book}`; x.fillStyle = '#5a3a2a'; x.textAlign = 'center'; x.fillText('Mamie B.', 0, 4); x.restore();
  });
}
function bgNorth() {
  return cached('north', W, 1120, (k, x) => {
    const sky = k.vg(0, 880, ['#070c2a', '#141f5c', '#2c357e', '#4a3f8f']);
    k.box(-20, -20, W + 40, 920, sky.col, { fill: sky.fill, angle: 0.3, len: 22, edge: false, wob: 0 });
    stars(k, 220, W, 1120, 760, 8);
  });
}
function bgNorthFront() {
  return cached('northFront', W, 1120, (k, x) => {
    k.ridge(860, 220, 0.004, '#3a3f86', 40, { bottom: 1120 });
    k.ridge(900, 120, 0.008, '#2b2f6e', 44, { bottom: 1120 });
    // vallée et lumières du village, très loin
    k.shape([[-20, 940], [500, 900], [700, 950], [700, 1140], [-20, 1140]], '#1f2560', { angle: 0.1 });
    for (let i = 0; i < 14; i++) { const px = 90 + k.R(0, 160), py = 925 + k.R(-6, 10); k.glow(px, py, 14, '#ffcf6a', 0.6); x.fillStyle = '#ffe08a'; x.beginPath(); x.arc(px, py, 2.2, 0, TAU); x.fill(); }
    // le fort de glace sur son pic
    k.shape([[760, 1140], [860, 760], [960, 700], [1050, 720], [1160, 640], [1300, 760], [1300, 1140]], '#556bb8', { angle: -1.1 });
    const ice = '#bcd2f4';
    k.box(900, 560, 260, 160, ice, { seg: 4, angle: -1.2 });
    for (let i = 0; i < 7; i++) k.box(900 + i * 38, 540, 22, 24, ice, { seg: 1 });
    k.box(860, 470, 70, 250, '#a9c0ec', { seg: 4 }); k.box(1130, 440, 74, 280, '#a9c0ec', { seg: 4 });
    k.shape([[852, 472], [895, 380], [938, 472]], '#e2f3ff', { smooth: false }); k.shape([[1122, 442], [1167, 340], [1212, 442]], '#e2f3ff', { smooth: false });
    k.box(1000, 640, 60, 80, '#3a4a8a', { seg: 2 });
    for (const [wx, wy] of [[885, 520], [1157, 500], [960, 600], [1080, 600]]) { k.glow(wx + 8, wy + 10, 26, '#9fe8ff', 0.45); k.box(wx, wy, 16, 22, '#bff4ff', { seg: 1, tex: 0.3 }); }
    // la corniche où le Golem s'assoit
    const ledge = [[-40, 1140], [-40, 1030], [80, 1000], [300, 985], [620, 990], [740, 1020], [790, 1140]];
    k.shape(ledge, '#4b5aa6', { angle: -1.2 });
    const snowTop = [[-40, 1032], [80, 998], [300, 982], [620, 987], [742, 1020], [700, 1036], [400, 1006], [100, 1020], [-40, 1048]];
    k.shape(snowTop, '#dfe7f5', { fill: '#f6f8fd', tex: 0.6 });
  });
}
function bgVillage(night, noStar) {
  return cached((night ? 'villageN' : 'village') + (noStar ? '-ns' : ''), W, 790, (k, x) => {
    const sky = night ? k.vg(0, 520, ['#0b1238', '#1d2a6a', '#3d3f8f']) : k.vg(0, 520, ['#2a3374', '#5a4a9e', '#c98ab0', '#f1bda0']);
    k.box(-20, -20, W + 40, 560, sky.col, { fill: sky.fill, angle: 0.05, len: 26, edge: false, wob: 0 });
    stars(k, night ? 160 : 60, W, H, 330, night ? 21 : 22);
    k.ridge(470, 110, 0.005, night ? '#2f3478' : '#6f5bb8', 31, {});
    const gnd = k.vg(500, 720, ['#eef0fa', night ? '#b3b6e2' : '#d8cdea']);
    const g = [[-20, 820]]; for (let xx = -20; xx <= W + 20; xx += 20) g.push([xx, 520 + 10 * noise1(xx * 0.012 + 5)]); g.push([W + 20, 820]);
    k.shape(g, gnd.col, { fill: gnd.fill, angle: 0.08, len: 22, edgeShade: -0.15 });
    const lit = 1;
    [[30, 545, 110, 90, '#f3c39a', PAL.red], [160, 528, 90, 70, '#bfe0d8', PAL.blue], [930, 540, 100, 86, '#e8b4c8', PAL.purple], [1050, 530, 96, 76, '#f6dea0', PAL.teal], [1160, 548, 110, 92, '#c9d2f4', PAL.red]]
      .forEach(([hx, hy, w, h, wc, rc]) => house(k, hx, hy, w, h, wc, rc, lit));
    // guirlandes de fanions
    const bunting = (x0, y0, x1, y1) => { const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push([lerp(x0, x1, u), lerp(y0, y1, u) + Math.sin(u * Math.PI) * 26]); } k.line(pts, '#3b2f4a', 1.2, { passes: 1, dash: false }); pts.forEach((q, i) => { if (i % 1 === 0 && i < 10) k.shape([[q[0] - 7, q[1]], [q[0] + 7, q[1]], [q[0], q[1] + 16]], [PAL.red, PAL.yellow, PAL.teal, PAL.purple][i % 4], { smooth: false, tex: 0.3 }); }); };
    bunting(140, 420, 420, 400); bunting(860, 400, 1140, 420);
    for (const lx of [440, 840]) { k.box(lx - 3, 400, 6, 150, '#2b2f4a', { seg: 2 }); k.glow(lx, 396, 40, '#ffcf6a', 0.6); k.dot(lx, 396, 9, '#ffe08a', { tex: 0 }); }
    tree(k, 640, 590, 400, { lit: 0, noStar });
    for (let i = 0; i < 30; i++) { const px = k.R(0, W), py = k.R(600, 710); k.line(k.seg(px, py, px + k.R(30, 70), py + k.R(-2, 2), 3), '#b9c4ea', 2.2, { alpha: 0.5, passes: 1 }); }
  });
}
function bgMonts() {
  return cached('monts', W, 790, (k, x) => {
    const sky = k.vg(0, 470, ['#86b0e0', '#cfdbf0', '#fbe3d3']);
    k.box(-20, -20, W + 40, 500, sky.col, { fill: sky.fill, angle: 0.04, len: 28, edge: false, wob: 0 });
    k.glow(1040, 130, 160, '#ffcfa3', 0.6); k.shape(k.ellipse(1040, 130, 52, 52, 36, 0.015), PAL.orange, { angle: -0.6, edgeAlpha: 0.25 });
    k.cloud(170, 110, 140); k.cloud(1180, 250, 110, { n: 4 });
    fujiPeak(k, 640, 520, 150, 560, { snow: 0.42 });
    k.cloud(380, 330, 190, { n: 6 }); k.cloud(930, 290, 150);
    fujiPeak(k, 120, 520, 320, 260, { c1: '#5d73cf', c2: '#7a5cc0', snow: 0.5 });
    const gnd = [[-20, 820]]; for (let xx = -20; xx <= W + 20; xx += 20) gnd.push([xx, 560 + 26 * noise1(xx * 0.01 + 20) - (xx < 250 ? 30 * (1 - xx / 250) : 0)]); gnd.push([W + 20, 820]);
    k.shape(gnd, '#e1e7f5', { fill: '#fbfaf6', angle: 0.1, len: 18, tex: 0.7, edgeShade: -0.18 });
    pine(k, 60, 600, 200, '#1f7a64'); pine(k, 1160, 610, 190, '#1f7a64'); pine(k, 1240, 630, 140, '#16a08a');
    for (let i = 0; i < 20; i++) { const px = k.R(0, W), py = k.R(640, 710); k.line(k.seg(px, py, px + k.R(20, 60), py + k.R(-2, 3), 3), '#b9c4ea', 2.2, { alpha: 0.5, passes: 1 }); }
  });
}
function bgArchipel() {
  return cached('archipel', W, 790, (k, x) => {
    const sky = k.vg(0, 300, ['#a8d4ee', '#f3e6d2']);
    k.box(-20, -20, W + 40, 330, sky.col, { fill: sky.fill, angle: 0.04, len: 28, edge: false, wob: 0 });
    k.cloud(260, 110, 150); k.cloud(980, 80, 130); k.glow(1100, 200, 120, '#fff0b0', 0.5);
    k.shape([[60, 302], [140, 262], [230, 270], [300, 302]], '#8a7cc8', { angle: -1 }); k.shape([[900, 302], [990, 250], [1080, 265], [1180, 302]], '#9f92d6', { angle: -1 });
    const sea = k.vg(298, H, ['#3bbfae', '#1d6f8a']);
    k.box(-20, 298, W + 40, H - 200, sea.col, { fill: sea.fill, angle: 0.02, len: 30, edge: false, wob: 0 });
    for (let y = 318, r = 0; y < H; y += 18, r++) for (let xx = -30 + (r % 2) * 34 + k.R(-8, 8); xx < W + 20; xx += 70) k.line([[xx, y], [xx + 12, y - 4.5], [xx + 24, y]], '#e2faf4', 2, { alpha: 0.5, passes: 1, dash: false });
    const isle = (cx, cy, rx, ry) => { k.shape(k.ellipse(cx, cy + 8, rx + 14, ry + 8, 30, 0.08), '#7fd3c8', { opacity: 0.6, edge: false, tex: 0.3 }); k.shape(k.ellipse(cx, cy, rx, ry, 30, 0.06), '#dfe7f5', { fill: '#fbfaf6', angle: 0.1 }); };
    isle(640, 610, 330, 70); isle(200, 640, 180, 52); isle(1120, 600, 170, 50); isle(420, 420, 110, 30); isle(900, 410, 120, 30);
    // ponts de banquise et rails
    k.line([[370, 640], [440, 628]], '#8a6a4a', 4, { dash: false }); k.line([[940, 620], [980, 612]], '#8a6a4a', 4, { dash: false });
    k.line([[470, 420], [540, 545]], '#8a6a4a', 3, { dash: false, alpha: 0.7 }); k.line([[860, 418], [790, 545]], '#8a6a4a', 3, { dash: false, alpha: 0.7 });
    pine(k, 1150, 590, 110, '#1f7a64'); pine(k, 1210, 600, 80, '#16a08a'); pine(k, 380, 415, 70, '#1f7a64');
    house(k, 880, 405, 40, 30, '#f3c39a', PAL.red); house(k, 1040, 600, 60, 50, '#bfe0d8', PAL.blue);
  });
}
function bgStorm() {
  return cached('storm', 1600, H, (k, x) => {
    const sky = k.vg(0, 560, ['#9fb3d8', '#d9e3f3', '#eef2fa']);
    k.box(-20, -20, 1640, 600, sky.col, { fill: sky.fill, angle: 0.2, len: 34, edge: false, wob: 0 });
    k.ridge(470, 140, 0.004, '#b9c4e4', 61, { x1: 1640, opacity: 0.7 });
    for (let i = 0; i < 9; i++) { k.ctx.globalAlpha = 0.35; pine(k, 80 + i * 190 + k.R(-30, 30), 560, k.R(150, 240), '#7f9bb5', 1); k.ctx.globalAlpha = 1; }
    const g = [[-20, 760]]; for (let xx = -20; xx <= 1620; xx += 20) g.push([xx, 560 + 18 * noise1(xx * 0.01 + 70)]); g.push([1620, 760]);
    k.shape(g, '#dfe6f4', { fill: '#f7f9fd', angle: 0.05, len: 30, edgeShade: -0.12 });
  });
}
function bgSummit(dawn) {
  return cached(dawn ? 'summitD' : 'summitN', W, 790, (k, x) => {
    const sky = dawn ? k.vg(0, 520, ['#7fb0e0', '#f2c3cf', '#ffd9a8']) : k.vg(0, 520, ['#070c2a', '#172266', '#33307e']);
    k.box(-20, -20, W + 40, 560, sky.col, { fill: sky.fill, angle: 0.3, len: 22, edge: false, wob: 0 });
    if (dawn) { k.glow(640, 470, 360, '#fff0b0', 0.8); k.shape(k.ellipse(640, 470, 70, 70, 36, 0.01), '#ffd75e', { angle: -0.5 }); k.cloud(250, 160, 170); k.cloud(1030, 120, 140); }
    else stars(k, 200, W, H, 460, 31);
    k.ridge(500, 90, 0.006, dawn ? '#a99ad8' : '#262b6a', 51, {});
  });
}
function bgSummitFront(dawn) {
  return cached(dawn ? 'summitFD' : 'summitFN', W, 790, (k, x) => {
    const ice = dawn ? '#cfe0fa' : '#9fb3e3', ice2 = dawn ? '#e6f1ff' : '#bcd0f2';
    k.box(-20, 470, W + 40, 110, ice, { seg: 8, angle: -1.2 });
    for (let i = 0; i < 17; i++) k.box(-10 + i * 80, 438, 46, 40, ice, { seg: 2 });
    for (let r = 0; r < 3; r++) k.line(k.seg(-20, 500 + r * 28, W + 20, 500 + r * 28, 10), shade(ice, -0.2), 1.6, { alpha: 0.5, passes: 1 });
    const floor = k.vg(570, H, [ice2, dawn ? '#f8eef0' : '#8fa4d8']);
    k.box(-20, 570, W + 40, 260, floor.col, { fill: floor.fill, seg: 8, angle: 0.05, len: 30 });
    for (let i = 0; i < 12; i++) k.line([[640 + (i - 6) * 60, 572], [640 + (i - 6) * 190, H + 20]], shade(ice2, -0.18), 1.6, { alpha: 0.5, passes: 1 });
    for (let r = 0; r < 4; r++) k.line(k.seg(-20, 600 + r * r * 14 + r * 20, W + 20, 600 + r * r * 14 + r * 20, 10), shade(ice2, -0.18), 1.6, { alpha: 0.5, passes: 1 });
    for (const [tx, w] of [[0, 150], [1130, 150]]) {
      k.box(tx, 160, w, 420, ice, { seg: 6, angle: -1.2 });
      k.shape([[tx - 10, 166], [tx + w / 2, 40], [tx + w + 10, 166]], ice2, { smooth: false });
      k.glow(tx + w / 2, 300, 40, '#9fe8ff', 0.45); k.box(tx + w / 2 - 12, 280, 24, 40, '#bff4ff', { seg: 1, tex: 0.3 });
    }
  });
}

/* ================================================================ les plans */

/* --- PROLOGUE ------------------------------------------------------------ */
shot('titre', 0, 8, (ctx, k, lt, u, t) => {
  put(ctx, cached('paper', W, H, (kk) => { paperBg(kk); kk.line(kk.rect(26, 26, W - 52, H - 52, 8), '#3b2f4a', 1.6, { close: true, smooth: false, alpha: 0.5 }); }));
  const art = cached('titleArt', W, 420, (kk, x) => {
    crayonText(x, 'La Grande Quête', `400 104px ${FONT.title}`, PAL.purple, W / 2, 150);
    crayonText(x, 'de Flocon', `400 118px ${FONT.title}`, PAL.orange, W / 2, 290);
    kk.line([[W / 2 - 250, 322], [W / 2 - 60, 332], [W / 2 + 120, 326], [W / 2 + 260, 334]], PAL.teal, 6, {});
    for (let i = 0; i < 3; i++) shard(kk, W / 2 + 300 + i * 30, 250 - i * 26, 0.9, 0.9, -0.4 + i * 0.3);
  });
  const rev = EASE.io(seg01(lt, 0.5, 5.2)), rx = lerp(300, 1100, rev);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, rx, H); ctx.clip(); ctx.drawImage(art, 0, 90, W, 420); ctx.restore();
  if (rev > 0 && rev < 1) { k.boil('pencil', t, 12); pencil(k, rx, (rev * 7 % 2 < 1 ? 230 : 380) + Math.sin(t * 30) * 8, -0.7); }
  const sa = seg01(lt, 4.6, 5.6);
  if (sa > 0) { ctx.globalAlpha = sa; ctx.drawImage(cached('sub1', W, 60, (kk, x) => { x.font = `italic 400 32px ${FONT.book}`; x.textAlign = 'center'; x.fillStyle = '#5a4a3a'; x.fillText('un conte de Noël dessiné aux crayons', W / 2, 40); }), 0, 520, W, 60); ctx.globalAlpha = 1; }
  snowfall(ctx, t, 60, 30, 2, 12, 2.4, 0.9);
  const fx = lerp(1400, 1060, EASE.out(seg01(lt, 4.8, 7.2)));
  flocon(k, fx, 680, 0.8, { t, face: -1, walking: lt < 7.2, walk: t * 9, look: lt > 7.2 ? [-0.6, -1] : [-1, 0] });
});
cap(8.6, 13.6, 'Il était une fois le Royaume du Pôle, tout en neige et en glace.');
cap(13.9, 19.6, 'Chaque décembre, on y attendait Noël… au chaud, chez Mamie Banquise.');
shot('carte', 8, 20, (ctx, k, lt, u, t) => {
  const z = lerp(1.16, 1.0, EASE.io(seg01(lt, 0, 11.5)));
  camera(ctx, lerp(560, 640, EASE.io(u)), lerp(400, 360, EASE.io(u)), z);
  put(ctx, bgMap());
  [['igloo', 2.0], ['monts', 2.8], ['village', 3.6], ['archipel', 4.4], ['fort', 5.2]].forEach(([n, d]) => drawIcon(ctx, n, P[n], EASE.pop(seg01(lt, d, d + 0.9)) * 0.82));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  snowfall(ctx, t, 50, 26, 3, 14, 2.2, 0.7);
}, 'paper', 1.2);

cap(20.6, 26, 'Son petit-fils, Flocon, était le meilleur glisseur de toute la banquise.');
cap(26.4, 32.4, 'Mamie, elle, tricotait. Toujours. Et pour tout le monde.');
shot('igloo', 20, 33, (ctx, k, lt, u, t) => {
  camera(ctx, lerp(650, 740, EASE.io(u)), 380, 1);
  put(ctx, bgIgloo(false));
  const sl = seg01(lt, 0.4, 5.0), fx = lerp(-80, 900, EASE.out(sl)), up = seg01(lt, 5.2, 5.8);
  // gerbe de neige derrière la glissade
  if (sl > 0 && sl < 1) for (let i = 0; i < 14; i++) { const px = fx - 60 - i * 9, py = 640 - Math.abs(Math.sin(i * 1.7 + t * 9)) * 16; ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.8 * (1 - i / 14); ctx.beginPath(); ctx.arc(px, py, 4 - i * 0.2, 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 1;
  mamie(k, 560, 586, 1.0, { t, face: 1, knit: lt < 7.5 ? 1 : null, wave: lt > 7.6 && lt < 10.5 });
  const spin = lt > 5.2 && lt < 5.9 ? Math.sin(seg01(lt, 5.2, 5.9) * Math.PI) * 60 : 0;
  flocon(k, fx, 642, 0.95, { t, face: lt < 5.6 ? 1 : -1, lie: 1 - up, jump: spin, flapL: lt > 6 && lt < 9 ? 1.1 + Math.sin(t * 10) * 0.3 : 0.1, flapR: lt > 6 && lt < 9 ? 1.1 + Math.sin(t * 10 + 1) * 0.3 : 0.1, look: [-1, -0.2] });
  if (lt > 5.4 && lt < 6.6) for (let i = 0; i < 5; i++) k.sparkle(fx - 50 + i * 26, 520 - Math.sin(i) * 20 - (lt - 5.4) * 30, 7, '#ffffff', 1 - (lt - 5.4) / 1.2);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  snowfall(ctx, t, 40, 24, 4, 10, 2, 0.6);
});

cap(33.6, 38.8, 'Tout au nord, dans son fort de glace, vivait le Golem de givre.');
cap(39.1, 44.6, 'Chaque soir, il regardait de loin les lumières du village… tout seul.');
cap(45.6, 52.6, 'Une nuit, il souffla trois éclats de givre vers le sud.');
shot('nord', 33, 53, (ctx, k, lt, u, t) => {
  const tilt = EASE.io(seg01(lt, 0.2, 6.5));
  const shake = lt > 12.3 && lt < 14 ? (noise1(t * 30) - 0.5) * 10 * (1 - seg01(lt, 12.3, 14)) : 0;
  camera(ctx, 640 + shake, lerp(430, 760, tilt) + shake * 0.6, lerp(1.0, 1.04, seg01(lt, 6, 20)));
  put(ctx, bgNorth());
  aurora(ctx, t, -40, W + 40, 260, 1);
  put(ctx, bgNorthFront());
  const stand = seg01(lt, 12.2, 13.2), launching = lt > 14.5;
  const crown = lt < 14.5 ? 3 : lt < 15.1 ? 2 : lt < 15.7 ? 1 : 0;
  const GX = 470, GS = 0.85;
  golem(k, GX, 1000, GS, { t, pose: stand < 0.5 ? 'sit' : 'stand', face: -1, mood: lt < 12 ? 'sad' : 'angry', crown, crownGlow: lerp(0.3, 1, seg01(lt, 12, 14.4)), armL: stand > 0.5 ? 0.9 : 0.15, armR: stand > 0.5 ? 0.9 : 0.15, closed: lt > 9 && lt < 10.2 });
  // souffle glacé
  if (lt > 12.6 && lt < 16.5) for (let i = 0; i < 6; i++) { const uu = seg01(lt, 12.6 + i * 0.2, 14.6 + i * 0.2); if (uu <= 0 || uu >= 1) continue; k.seed(i + 50); k.shape(k.ellipse(GX - 30 - uu * 240, 1000 - 340 * GS - uu * 90 - i * 6, 16 + uu * 46, 12 + uu * 30, 16), '#dff2ff', { opacity: 0.6 * (1 - uu), edge: false, tex: 0.3 }); }
  // les trois éclats s'envolent vers le sud
  [14.5, 15.1, 15.7].forEach((t0, i) => {
    const uu = seg01(lt, t0, t0 + 2.4); if (uu <= 0 || uu >= 1) return;
    const a = [GX - (-34 + i * 34) * GS, 1000 - 443 * GS], b = [-120 + i * 80, 760 + i * 60];
    const p = arc(a, b, EASE.in(uu) * 0.6 + uu * 0.4, 260 + i * 40);
    for (let j = 1; j < 8; j++) { const q = arc(a, b, Math.max(0, (EASE.in(uu) * 0.6 + uu * 0.4) - j * 0.025), 260 + i * 40); k.glow(q[0], q[1], 16 - j, '#9fe8ff', 0.35 * (1 - j / 8)); }
    k.boil('shard' + i, t, 10); shard(k, p[0], p[1], 1.1, 1, t * 6 + i);
  });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  snowfall(ctx, t, 30, 18, 6, 8, 1.8, 0.5);
}, 'paper', 1.2);

cap(53.8, 58.6, 'Mais là où les éclats tombaient, tout se détraquait.');
cap(58.9, 63.6, 'Le Yéti gronda, les bonshommes boudèrent, et la Grande Trieuse s’emballa.');
shot('triptyque', 53, 64, (ctx, k, lt, u, t) => {
  put(ctx, cached('paper2', W, H, (kk) => paperBg(kk, W, H, '#f1e6cd')));
  const panels = [
    { t0: 0.4, x: 50, name: 'Le Yéti', draw: () => { put(ctx, cached('pan1', 360, 400, (kk) => { const sky = kk.vg(0, 260, ['#7fa6d8', '#dbe4f4']); kk.box(-10, -10, 380, 300, sky.col, { fill: sky.fill, edge: false, wob: 0, angle: 0.1 }); fujiPeak(kk, 180, 300, 70, 240, { snow: 0.45 }); kk.box(-10, 290, 380, 120, '#e1e7f5', { fill: '#fbfaf6', edge: false, wob: 0 }); })); yeti(k, 180, 370, 0.95, { t, mood: 'angry', frozen: 1 }); k.boil('s1', t, 10); shard(k, 205, 150, 1.0, 1, 0.4); } },
    { t0: 2.9, x: 460, name: 'Le Gros Bonhomme', draw: () => { put(ctx, cached('pan2', 360, 400, (kk) => { const sky = kk.vg(0, 300, ['#3b3f8f', '#c98ab0']); kk.box(-10, -10, 380, 320, sky.col, { fill: sky.fill, edge: false, wob: 0 }); house(kk, 20, 300, 90, 80, '#f3c39a', PAL.red); house(kk, 250, 300, 90, 70, '#bfe0d8', PAL.blue); kk.box(-10, 296, 380, 120, '#e1e7f5', { fill: '#fbfaf6', edge: false, wob: 0 }); })); snowman(k, 70, 370, 0.7, { t, id: 'p1', bucket: PAL.blue, sway: 0.05 }); snowman(k, 290, 375, 0.72, { t, id: 'p2', scarfCol: PAL.teal, sway: 0.05 }); snowman(k, 180, 385, 1.05, { t, id: 'gros', hat: true, hatShard: 1 }); } },
    { t0: 5.4, x: 870, name: 'La Grande Trieuse', draw: () => { put(ctx, cached('pan3', 360, 400, (kk) => { const sky = kk.vg(0, 200, ['#a8d4ee', '#f3e6d2']); kk.box(-10, -10, 380, 220, sky.col, { fill: sky.fill, edge: false, wob: 0 }); kk.box(-10, 200, 380, 220, '#2bb3a0', { edge: false, wob: 0, angle: 0.02, len: 30 }); kk.shape(kk.ellipse(180, 360, 200, 50, 24), '#dfe7f5', { fill: '#fbfaf6' }); })); trieuse(k, 180, 360, 0.55, { t, haywire: 1 }); k.boil('s3', t, 10); shard(k, 180, 165, 0.9, 1, -0.4); } }
  ];
  panels.forEach((pn, i) => {
    const a = seg01(lt, pn.t0, pn.t0 + 0.7); if (a <= 0) return;
    const drop = (1 - EASE.back(a)) * -500, rot = (i - 1) * 0.025 + (1 - a) * 0.2;
    ctx.save(); ctx.translate(pn.x + 180, 300 + drop); ctx.rotate(rot); ctx.translate(-180, -200);
    k.seed('frame' + i);
    ctx.globalAlpha = 0.25; ctx.fillStyle = '#2a1d10'; ctx.fillRect(8, 10, 360, 400); ctx.globalAlpha = 1;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 360, 400); ctx.clip(); pn.draw(); ctx.restore();
    k.seed('frame' + i); k.line(k.rect(0, 0, 360, 400, 6), '#2b2233', 4, { close: true, smooth: false });
    ctx.drawImage(cached('plabel' + i, 360, 70, (kk, x) => { paperLabel(kk, 50, 8, 260, 52); crayonText(x, pn.name, `400 30px ${FONT.title}`, '#2b2233', 180, 46); }), 0, 382, 360, 70);
    ctx.restore();
  });
}, 'paper', 1.0);

cap(64.6, 68.8, 'Au petit matin, une lettre du Maire arriva.');
cap(72.8, 77.0, 'Prends cette écharpe. Pingouin qui glisse n’amasse pas de bleus !', 'Mamie Banquise');
cap(77.3, 79.8, 'Et Flocon partit, l’écharpe au vent.');
shot('aube', 64, 80, (ctx, k, lt, u, t) => {
  camera(ctx, 700, 380, 1);
  put(ctx, bgIgloo(true));
  const fall = seg01(lt, 0.2, 3.6);
  const mx = lerp(540, 600, EASE.io(seg01(lt, 8.4, 9.6)));
  const walk = seg01(lt, 12.2, 16), fx = lerp(690, 1500, EASE.in(walk) * 0.6 + walk * 0.4);
  mamie(k, mx, 586, 1.0, { t, face: 1, wave: lt > 12.6, knit: null, walking: lt > 8.4 && lt < 9.6, walk: t * 8, hold: lt > 8.4 && lt < 10.8 ? (kk) => { kk.dot(40, -60, 13, PAL.yellow); } : null });
  const scarfAmt = seg01(lt, 9.6, 11.4);
  flocon(k, fx, 640, 0.95, { t, face: lt > 12 ? 1 : -1, scarf: scarfAmt, wind: lt > 12.2 ? 0.7 : 0.15, walking: lt > 12.2, walk: t * 9, look: lt < 4 ? [0.6, -1] : [-1, -0.3], flapL: lt > 11.4 && lt < 12.2 ? 1.2 : 0.1 });
  if (fall < 1) { k.boil('env', t); envelope(k, lerp(1000, 760, fall) + Math.sin(fall * 9) * 60, lerp(-60, 610, EASE.out(fall)), 0.6, Math.sin(fall * 8) * 0.5); }
  else if (lt < 4.6) { k.boil('env', t); envelope(k, 760, 610, 0.6, 0.1); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // la lettre en gros plan
  const la = clamp(seg01(lt, 4.4, 5.0)) * clamp((9.0 - lt) / 0.5);
  if (la > 0) {
    ctx.globalAlpha = la * 0.45; ctx.fillStyle = '#2a1d10'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = la;
    const img = cached('letter', 700, 560, (kk, x) => {
      kk.shape(kk.rect(30, 30, 640, 500, 6), '#efe0bd', { fill: '#f8efd8', smooth: false, angle: 0.2, len: 24 });
      for (let i = 0; i < 9; i++) kk.line(kk.seg(80, 160 + i * 38, 620, 160 + i * 38, 6), '#c9b48a', 1, { passes: 1, alpha: 0.4 });
      x.fillStyle = '#3a2a4a'; x.textAlign = 'center';
      x.font = `400 40px ${FONT.title}`; x.fillText('Avis à tout le royaume !', 350, 120);
      x.font = `italic 400 33px ${FONT.book}`;
      ['Trois éclats de givre sèment la pagaille.', 'On cherche quelqu’un de courageux', 'pour les rapporter avant Noël.'].forEach((l, i) => x.fillText(l, 350, 210 + i * 46));
      x.textAlign = 'right'; x.font = `italic 600 34px ${FONT.book}`; x.fillText('— Le Maire', 600, 410);
      kk.dot(560, 470, 30, PAL.red); kk.star(560, 470, 16, '#f9c4b8', { tex: 0, edge: false });
    });
    ctx.translate(W / 2, H / 2 + (1 - la) * 40); ctx.rotate(-0.03); ctx.drawImage(img, -350, -290, 700, 560); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  }
}, 'paper', 1.0);

cap(80.4, 85.6, 'Quatre étapes. Quatre dates. Une seule quête.');
shot('chemin', 80, 90, (ctx, k, lt, u, t) => {
  camera(ctx, 640, 360, 1);
  put(ctx, bgMap());
  ['igloo', 'monts', 'village', 'archipel', 'fort'].forEach(n => drawIcon(ctx, n, P[n], 0.82));
  const path = mapPath(), pr = EASE.io(seg01(lt, 0.3, 5.8)), n = Math.floor(pr * (path.length - 1));
  if (n > 1) { k.boil('path', t, 4); ctx.save(); ctx.setLineDash([3, 11]); ctx.lineCap = 'round'; ctx.strokeStyle = PAL.red; ctx.lineWidth = 5; ctx.beginPath(); path.slice(0, n + 1).forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); ctx.restore(); }
  const stamps = [['monts', '1er déc.', 2.0], ['village', '4 déc.', 3.3], ['archipel', '9 déc.', 4.6], ['fort', '15 déc.', 5.9]];
  stamps.forEach(([pl, txt, d], i) => {
    const a = EASE.pop(seg01(lt, d, d + 0.6)); if (a <= 0) return;
    const img = cached('stamp' + i, 150, 80, (kk, x) => { kk.shape(kk.ellipse(75, 40, 62, 28, 26, 0.04), PAL.red, { fill: '#f7e4dc', tex: 0.5 }); kk.line(kk.ellipse(75, 40, 56, 23, 26, 0.03), PAL.red, 2, { close: true, passes: 1 }); x.font = `700 22px ${FONT.sans}`; x.fillStyle = PAL.red; x.textAlign = 'center'; x.fillText(txt, 75, 48); });
    ctx.save(); ctx.translate(P[pl][0] + 70, P[pl][1] - 70); ctx.rotate(-0.15); ctx.scale(a, a); ctx.drawImage(img, -75, -40, 150, 80); ctx.restore();
  });
  const fu = EASE.io(seg01(lt, 0.3, 2.0)), fi = Math.floor(fu * 24), fp = path[Math.min(path.length - 1, fi)];
  flocon(k, fp[0], fp[1] + 14, 0.34, { t, scarf: 1, walking: fu < 1, walk: t * 12, face: 1, shadow: false });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  titleCard(ctx, 'Épisode 1', 'Les Monts Givrés', 'à toi de jouer · le 1er décembre', cardAlpha(lt, 6.2, 10.2));
}, 'paper', 1.0);

/* --- CHAPITRE 2 ---------------------------------------------------------- */
cap(90.6, 95.6, 'Le Yéti, enfin calmé, rendit le premier éclat.');
cap(96.2, 103.4, 'Et dans la glace, quelqu’un avait écrit quelque chose…');
shot('monts', 90, 104, (ctx, k, lt, u, t) => {
  camera(ctx, lerp(620, 660, u), 385, lerp(1.02, 1.05, u));
  put(ctx, bgMonts());
  const raise = EASE.io(seg01(lt, 0.8, 2.6)), fly = seg01(lt, 3.6, 5.4);
  yeti(k, 400, 640, 0.95, { t, mood: 'calm', raise, hold: fly <= 0 ? (kk, hx, hy) => { kk.boil('sh', t, 10); shard(kk, hx, hy - 20, 1.1, 1); } : null });
  const fpos = [830, 650], fs = 1.0, sp = scarfShardPos(fpos[0], fpos[1], fs, -1, 0);
  flocon(k, fpos[0], fpos[1], fs, { t, face: -1, scarf: 1, shards: fly >= 1 ? 1 : 0, look: fly > 0 && fly < 1 ? [-0.5, -1] : [-1, -0.2], flapL: fly >= 1 && lt < 6.5 ? 1.1 + Math.sin(t * 10) * 0.3 : 0.1, jump: fly >= 1 && lt < 6.2 ? Math.abs(Math.sin((lt - 5.4) * 8)) * 12 : 0 });
  if (fly > 0 && fly < 1) { const a = [400 + 0.95 * (66 + Math.cos(-0.35) * 100), 640 - 0.95 * (150 - Math.sin(-0.35) * 100) - 20]; const p = arc(a, sp, EASE.io(fly), 140); k.boil('sh', t, 10); shard(k, p[0], p[1], 1.1 - fly * 0.6, 1, fly * 6); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  snowfall(ctx, t, 50, 30, 9, 14, 2.2, 0.7);
  magnifier(ctx, k, 960, 230, 150, seg01(lt, 6.4, 7.2) * clamp((13.6 - lt) / 0.4), 'Je voudrais…', t, [sp[0] + 60 - 640 * 0.06, sp[1] - 20]);
}, 'paper', 1.0);

cap(104.6, 109.6, 'Au village, des bonshommes grognons encerclaient le grand sapin.');
const SNOWMEN = [[470, 640, 0.62, { bucket: PAL.blue }], [560, 660, 0.58, { scarfCol: PAL.red }], [760, 655, 0.6, { scarfCol: PAL.teal }], [850, 640, 0.64, { bucket: PAL.purple }], [960, 670, 0.62, { scarfCol: PAL.yellow }]];
shot('village', 104, 114, (ctx, k, lt, u, t) => {
  camera(ctx, lerp(600, 640, u), 400, 1.0);
  put(ctx, bgVillage(false));
  SNOWMEN.forEach(([x, y, s, o], i) => snowman(k, x, y, s, { t, id: 'sm' + i, mood: 'grumpy', face: x < 640 ? -1 : 1, sway: 0.04, ...o }));
  snowman(k, 660, 690, 0.9, { t, id: 'gros', hat: true, hatShard: 1, mood: 'grumpy', face: -1 });
  const sl = seg01(lt, 0.5, 2.6), up = seg01(lt, 2.7, 3.2);
  flocon(k, lerp(-100, 290, EASE.out(sl)), 670, 0.9, { t, scarf: 1, shards: 1, lie: 1 - up, wind: 0.5, face: 1, look: [1, -0.4], brows: lt > 3.5 ? -0.6 : 0 });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  snowfall(ctx, t, 50, 28, 10, 12, 2.2, 0.7);
  titleCard(ctx, 'Épisode 2', 'Opération Réveillon', 'à toi de jouer · le 4 décembre', cardAlpha(lt, 6.0, 10.2));
}, 'paper', 1.0);

/* --- CHAPITRE 3 ---------------------------------------------------------- */
cap(114.6, 119.6, 'Le sapin brilla de nouveau, et le deuxième éclat rejoignit l’écharpe.');
cap(120.0, 125.6, '« …fêter Noël… » Mais qui pouvait bien écrire ça ?');
shot('sapin', 114, 126, (ctx, k, lt, u, t) => {
  camera(ctx, 640, lerp(400, 390, u), lerp(1.0, 1.05, u));
  put(ctx, bgVillage(false));
  treeLights(k, 640, 590, 400, EASE.io(seg01(lt, 0.4, 3.0)), t);
  SNOWMEN.forEach(([x, y, s, o], i) => snowman(k, x, y, s, { t, id: 'sm' + i, mood: lt > 1.6 ? 'happy' : 'grumpy', face: x < 640 ? -1 : 1, wave: lt > 2 && i % 2 === 0, sway: 0.03, ...o }));
  const fly = seg01(lt, 3.2, 5.2), fpos = [290, 670], fs = 0.9, sp = scarfShardPos(fpos[0], fpos[1], fs, 1, 1);
  snowman(k, 660, 690, 0.9, { t, id: 'gros', hat: true, hatShard: fly <= 0 ? 1 : 0, mood: lt > 1.6 ? 'happy' : 'grumpy', face: -1 });
  flocon(k, fpos[0], fpos[1], fs, { t, scarf: 1, shards: fly >= 1 ? 2 : 1, face: 1, look: [1, -0.5], flapL: lt > 5.3 && lt < 7 ? 1.2 : 0.1, flapR: lt > 5.3 && lt < 7 ? 1.2 : 0.1 });
  if (fly > 0 && fly < 1) { const p = arc([660, 690 - 0.9 * 262], sp, EASE.io(fly), 160); k.boil('sh2', t, 10); shard(k, p[0], p[1], 1, 1, fly * 6); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  snowfall(ctx, t, 60, 26, 12, 12, 2.2, 0.75);
  magnifier(ctx, k, 1010, 220, 140, seg01(lt, 5.8, 6.6) * clamp((11.6 - lt) / 0.4), '…fêter Noël…', t, null);
}, 'paper', 1.0);

cap(126.6, 132.4, 'Pendant ce temps, à l’Archipel du Tri, plus aucun cadeau ne partait !');
function boats(k, t, calm) {
  for (let i = 0; i < 3; i++) {
    const a = t * (calm ? 0.3 : 1.6) + i * 2.1, bx = [380, 900, 1140][i] + Math.cos(a) * (calm ? 30 : 60), by = [690, 690, 680][i] + Math.sin(a * 2) * 6;
    k.boil('boat' + i, t);
    const c = k.ctx; c.save(); c.translate(bx, by); c.rotate(calm ? Math.sin(t * 2 + i) * 0.04 : Math.sin(a) * 0.3);
    k.shape([[-34, -6], [34, -6], [24, 10], [-24, 10]], [PAL.red, PAL.blue, PAL.orange][i], { smooth: false });
    k.box(-3, -46, 4, 40, '#6d4530', { seg: 1 }); k.shape([[1, -44], [1, -10], [26, -12]], '#f6f1e7', { smooth: false, tex: 0.4 });
    parcel(k, -14, -14, 0.5, PARCEL_COLS[i + 2]);
    c.restore();
  }
}
shot('archipel', 126, 138, (ctx, k, lt, u, t) => {
  camera(ctx, 640, 410, 1.0);
  put(ctx, bgArchipel());
  boats(k, t, false);
  trieuse(k, 650, 610, 0.78, { t, haywire: 1 });
  const fl = seg01(lt, 0.6, 4.0), fx = lerp(-120, 220, EASE.out(fl));
  k.seed('floe'); k.shape(k.ellipse(fx, 668 + Math.sin(t * 2) * 3, 70, 16, 18), '#dfe7f5', { fill: '#fbfaf6' });
  flocon(k, fx, 664 + Math.sin(t * 2) * 3, 0.75, { t, scarf: 1, shards: 2, face: 1, look: [1, -0.6], open: lt > 4 ? 4 : 0, flapL: lt > 4 && lt < 6 ? 0.9 : 0.1 });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  titleCard(ctx, 'Épisode 3', 'Chronoflocon', 'à toi de jouer · le 9 décembre', cardAlpha(lt, 7.0, 12.2));
}, 'paper', 1.0);

/* --- CHAPITRE 4 ---------------------------------------------------------- */
cap(138.6, 143.2, 'La Trieuse se calma et rendit le dernier éclat.');
shot('message', 138, 150, (ctx, k, lt, u, t) => {
  camera(ctx, 640, 410, 1.0);
  put(ctx, bgArchipel());
  boats(k, t, true);
  trieuse(k, 650, 610, 0.78, { t, haywire: 0, calm: true, heart: true });
  const fpos = [250, 655], fs = 0.85, fly = seg01(lt, 1.0, 3.2), sp = scarfShardPos(fpos[0], fpos[1], fs, 1, 2);
  flocon(k, fpos[0], fpos[1], fs, { t, scarf: 1, shards: fly >= 1 ? 3 : 2, shardGlow: fly >= 1 ? 1.4 : 1, face: 1, look: [1, -0.6] });
  if (fly > 0 && fly < 1) { const p = arc([650 + 97 * 0.78, 610 - 430 * 0.78], sp, EASE.io(fly), 120); k.boil('sh3', t, 10); shard(k, p[0], p[1], 1, 1, fly * 6); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // le message caché des trois éclats
  const ma = clamp(seg01(lt, 4.6, 5.4)) * clamp((12 - lt) / 0.3);
  if (ma > 0) {
    ctx.globalAlpha = ma * 0.72; ctx.fillStyle = '#141a40'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    const words = ['Je voudrais', 'fêter Noël', 'avec vous.'];
    words.forEach((w, i) => {
      const a = seg01(lt, 5.4 + i * 1.5, 6.0 + i * 1.5); if (a <= 0) return;
      const x = 340 + i * 300, y = 300;
      k.boil('ms' + i, t, 8); ctx.globalAlpha = ma; shard(k, x, y - Math.sin(t * 2 + i) * 6, 3.0 * EASE.back(a), 1.2, -0.2 + i * 0.2);
      ctx.drawImage(cached('w' + i, 300, 70, (kk, x2) => { x2.font = `italic 600 44px ${FONT.book}`; x2.textAlign = 'center'; x2.fillStyle = '#dff7ff'; x2.fillText(w, 150, 50); }), x - 150, y + 80, 300, 70);
      ctx.globalAlpha = 1;
    });
    const fa = seg01(lt, 9.4, 10.4);
    if (fa > 0) { ctx.globalAlpha = fa * ma; ctx.drawImage(cached('fullmsg', W, 120, (kk, x2) => { crayonText(x2, '« Je voudrais fêter Noël avec vous. »', `italic 600 54px ${FONT.book}`, '#ffe9a8', W / 2, 78); }), 0, 520, W, 120); ctx.globalAlpha = 1; }
  }
}, 'paper', 1.0);

cap(150.6, 155.6, 'Au nord, le Golem se fâcha… et tout le royaume gela.');
cap(156.0, 161.6, '« Pingouin qui glisse n’amasse pas de bleus… » se répéta Flocon.');
shot('tempete', 150, 162, (ctx, k, lt, u, t) => {
  const scroll = (lt * 60 + Math.max(0, lt - 9.5) * 200) % 320;
  camera(ctx, 640 + scroll, 360, 1.0);
  put(ctx, bgStorm());
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 18; i++) { const px = ((h2(i, 77) * 1600 - (lt * 260 + Math.max(0, lt - 9.5) * 500)) % 1500 + 1500) % 1500 - 100; k.seed(i + 900); k.line([[px, 620 + h2(77, i) * 80], [px + 10, 600 + h2(78, i) * 80], [px + 18, 625 + h2(77, i) * 80]], '#9fb0d8', 2, { passes: 1, dash: false, alpha: 0.6 }); }
  const slide = seg01(lt, 9.5, 10.2);
  flocon(k, lerp(560, 640, slide), 610, 1.0, { t, scarf: 1, shards: 3, wind: 1, walking: slide <= 0, walk: t * 7, tilt: slide > 0 ? 0 : 0.14, lie: slide, face: 1, look: [1, 0.2], brows: -0.7 });
  // neige à l'horizontale
  ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round';
  for (let i = 0; i < 160; i++) { const sp = 600 + h2(i, 3) * 700, x = ((h2(i, 1) * 1500 - t * sp) % 1500 + 1500) % 1500 - 110, y = h2(2, i) * H + Math.sin(t * 3 + i) * 10; ctx.globalAlpha = 0.35 + h2(i, 9) * 0.5; ctx.lineWidth = 1 + h2(i, 4) * 2.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 26 + h2(i, 5) * 40, y + 4); ctx.stroke(); }
  ctx.restore();
  frostOverlay(ctx, 0.25 + 0.55 * seg01(lt, 0, 6) - 0.25 * seg01(lt, 9.5, 12), t);
  // souvenir de Mamie dans une bulle
  const ba = seg01(lt, 5.8, 6.6) * clamp((11.4 - lt) / 0.5);
  if (ba > 0) {
    const img = cached('bubble', 420, 320, (kk, x) => {
      const pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; pts.push([210 + Math.cos(a) * (170 + 14 * Math.sin(a * 9)), 150 + Math.sin(a) * (120 + 12 * Math.sin(a * 9))]); }
      kk.shape(pts, '#f3e6cd', { fill: '#fbf3e2', tex: 0.6 });
      kk.dot(420 - 130, 300, 18, '#fbf3e2'); kk.dot(420 - 90, 318, 10, '#fbf3e2');
    });
    ctx.save(); ctx.globalAlpha = ba; ctx.translate(250, 210); ctx.scale(0.85 + 0.15 * EASE.back(ba), 0.85 + 0.15 * EASE.back(ba)); ctx.drawImage(img, -210, -150, 420, 320);
    ctx.beginPath(); ctx.ellipse(0, 0, 150, 104, 0, 0, TAU); ctx.clip();
    igloo(Kit(ctx, 5), -40, 90, 0.42, 1);
    mamie(k, 70, 96, 0.7, { t, knit: 1, face: -1 });
    ctx.restore();
  }
}, 'fade', 1.0);

shot('titreFinal', 162, 170, (ctx, k, lt, u, t) => {
  camera(ctx, 1010, 600, 1.18);
  put(ctx, bgNorth()); aurora(ctx, t, 400, 1400, 300, 0.8); put(ctx, bgNorthFront());
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = 'rgba(30,50,110,0.35)'; ctx.fillRect(0, 0, W, H);
  snowfall(ctx, t, 140, 80, 14, -160, 2.2, 0.8);
  frostOverlay(ctx, 0.75, t);
  titleCard(ctx, 'Le grand final', 'Le fort du Golem', 'à toi de jouer · le 15 décembre', cardAlpha(lt, 0.9, 8.0));
}, 'fade', 0.8);

/* --- ÉPILOGUE ------------------------------------------------------------ */
cap(170.6, 175.6, 'Au sommet du fort, Flocon tendit les trois éclats au Golem.');
cap(176.2, 181.2, 'Pardon… J’avais si froid, tout seul là-haut.', 'Le Golem de givre');
cap(181.6, 185.8, 'Alors viens fêter Noël avec nous ! Il y a de la place pour tout le monde.', 'Flocon');
function summitScene(ctx, k, lt, t, o) {
  put(ctx, bgSummit(false));
  if (o.dawn > 0) put(ctx, bgSummit(true), 0, 0, o.dawn);
  aurora(ctx, t, -40, W + 40, 200, 1 - (o.dawn || 0));
  put(ctx, bgSummitFront(false));
  if (o.dawn > 0) put(ctx, bgSummitFront(true), 0, 0, o.dawn);
}
shot('sommet', 170, 186, (ctx, k, lt, u, t) => {
  camera(ctx, 640, 400, lerp(1.0, 1.04, u));
  summitScene(ctx, k, lt, t, { dawn: 0 });
  const soft = lt > 5.6, kneel = lt > 6.4;
  const drop = kneel ? (1 - EASE.out(seg01(lt, 6.4, 6.9))) * -30 : 0;
  golem(k, 880, 660 + drop, 0.98, { t, mood: lt < 5.6 ? 'angry' : lt < 13.5 ? 'sad' : 'soft', pose: kneel ? 'kneel' : 'stand', crown: 0, crownGlow: 0, face: -1, armL: kneel ? 0.05 : 0.35, armR: kneel ? 0.05 : 0.35, tear: lt > 7 && lt < 11 ? seg01(lt, 7, 9.5) : 0, eyeCol: lt < 5.6 ? '#9ff0ff' : '#7ff7ff' });
  const lift = seg01(lt, 2.2, 4.2), fs = 1.0, fpos = [400, 670];
  flocon(k, lerp(400, 470, seg01(lt, 11, 12.5)), fpos[1], fs, { t, scarf: 1, shards: lift > 0 ? 0 : 3, face: 1, look: [1, -0.8], flapR: lift > 0 && lt < 11 ? 1.6 : 0.2, flapL: lt > 11.5 ? 1.2 + Math.sin(t * 8) * 0.3 : 0.2, talk: lt > 11.6 && lt < 15.6, walking: lt > 11 && lt < 12.5, walk: t * 9 });
  if (lift > 0) {
    [0, 1, 2].forEach(i => {
      const a = scarfShardPos(fpos[0], fpos[1], fs, 1, i), b = [530 + i * 70, 450 - (i === 1 ? 30 : 0) + Math.sin(t * 2 + i) * 6];
      const p = [lerp(a[0], b[0], EASE.io(lift)), lerp(a[1], b[1], EASE.io(lift))];
      k.boil('fs' + i, t, 10); shard(k, p[0], p[1], 1 + lift * 0.6, 1 + lift * 0.4, Math.sin(t * 2 + i) * 0.3);
    });
    const ta = seg01(lt, 4.2, 5.0) * clamp((16 - lt) / 0.5);
    if (ta > 0) { ctx.globalAlpha = ta; ctx.drawImage(cached('fmsg', 600, 60, (kk, x) => { x.font = `italic 600 30px ${FONT.book}`; x.textAlign = 'center'; x.fillStyle = '#dff7ff'; x.fillText('« Je voudrais fêter Noël avec vous. »', 300, 40); }), 300, 300, 600, 60); ctx.globalAlpha = 1; }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  snowfall(ctx, t, 40, 20, 15, 10, 2, 0.6);
  frostOverlay(ctx, 0.35, t);
}, 'paper', 1.0);

cap(186.6, 191.4, 'Le givre fondit… et Mamie arriva avec une très, très grande écharpe.');
cap(191.8, 195.8, 'Je l’avais commencée en novembre. Au cas où.', 'Mamie Banquise');
shot('degel', 186, 196, (ctx, k, lt, u, t) => {
  camera(ctx, 640, 405, 1.04);
  const dawn = EASE.io(seg01(lt, 0.2, 4.0));
  summitScene(ctx, k, lt, t, { dawn });
  const scarfA = seg01(lt, 6.0, 8.0);
  golem(k, 880, 660, 0.98, { t, mood: scarfA > 0.5 ? 'happy' : 'soft', pose: 'kneel', crown: 0, crownGlow: 0, face: -1, armL: 0.05, armR: 0.05, scarf: scarfA });
  const mw = seg01(lt, 2.4, 6.0);
  mamie(k, lerp(-120, 640, EASE.out(mw)), 676, 1.0, { t, face: 1, walking: mw > 0 && mw < 1, walk: t * 8, wave: lt > 8.6, hold: scarfA < 0.3 ? (kk) => { kk.dot(36, -50, 30, PAL.yellow); kk.line([[20, -70], [50, -30]], PAL.purple, 5, { dash: false }); } : null });
  flocon(k, 470, 670, 1.0, { t, scarf: 1, face: 1, look: [lt > 3 ? -1 : 1, -0.5], jump: lt > 8 ? Math.abs(Math.sin(t * 6)) * 18 : 0, flapL: lt > 8 ? 1.3 : 0.2, flapR: lt > 8 ? 1.3 : 0.2 });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  frostOverlay(ctx, 0.35 * (1 - seg01(lt, 0, 3.0)), t);
  if (lt > 1 && lt < 6) for (let i = 0; i < 12; i++) { const uu = ((lt - 1) * 0.5 + i / 12) % 1; k.sparkle(h2(i, 3) * W, H - uu * H, 6, '#fff6c8', Math.sin(uu * Math.PI)); }
}, 'fade', 0.6);

cap(196.8, 202.6, 'Ce soir-là, tout le royaume fêta Noël… même le Golem.');
cap(203.2, 210.6, 'Et cette année, Noël arriva un peu en avance.');
shot('fete', 196, 212, (ctx, k, lt, u, t) => {
  camera(ctx, 640, lerp(370, 405, EASE.io(u)), lerp(1.06, 1.0, EASE.io(u)));
  put(ctx, bgVillage(true));
  fireworks(ctx, k, t, [199, 200.5, 202, 204, 206, 208, 209.2, 210.4], 200, 1080, 90, 260);
  treeLights(k, 640, 590, 400, 1, t);
  golem(k, 1060, 650, 0.62, { t, mood: 'happy', pose: 'stand', crown: 0, crownGlow: 0, face: -1, scarf: 1, armL: 1.6 + Math.sin(t * 4) * 0.4, armR: 0.3 });
  yeti(k, 200, 648, 0.72, { t, mood: 'calm', raise: 0.6 + Math.sin(t * 5) * 0.4 });
  snowman(k, 340, 656, 0.62, { t, id: 'gros', hat: true, mood: 'happy', wave: true });
  snowman(k, 900, 648, 0.5, { t, id: 'sm1', mood: 'happy', wave: true, scarfCol: PAL.red });
  mamie(k, 470, 662, 0.82, { t, face: 1, wave: true });
  penguin(k, 780, 664, 0.72, { t, id: 'p1', body: '#3b3f6e', scarf: 1, scarfCol: PAL.teal, stripeCol: '#ffffff', face: -1, jump: Math.abs(Math.sin(t * 5 + 1)) * 14, flapL: 1.2, flapR: 1.2, phase: 1 });
  penguin(k, 860, 672, 0.6, { t, id: 'p2', body: '#2c3358', scarf: 1, scarfCol: PAL.red, stripeCol: '#ffffff', face: -1, jump: Math.abs(Math.sin(t * 5 + 2.4)) * 10, phase: 2 });
  flocon(k, 620, 668, 0.9, { t, scarf: 1, shards: 3, shardGlow: 1.2, face: 1, jump: Math.abs(Math.sin(t * 5)) * 22, flapL: 1.3 + Math.sin(t * 10) * 0.3, flapR: 1.3 + Math.sin(t * 10 + 1) * 0.3, look: [0.2, -1] });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  snowfall(ctx, t, 90, 26, 16, 10, 2.3, 0.85);
}, 'paper', 1.2);

/* --- GÉNÉRIQUE ------------------------------------------------------------ */
const TEAM = ['Adele', 'Aicha', 'Alice', 'Auderic', 'Benjamin', 'Brieuc', 'Claire', 'Clément', 'Dorian', 'Eddy', 'Emilie', 'Guillaume', 'Hugo', 'Jeremy', 'Julian', 'Laetitia',
  'Laura', 'Louis', 'Maelys', 'Mélissa', 'Nathalie', 'Noël', 'Noémie', 'Paul Henri', 'Pierre', 'Sarah', 'Soizic', 'Sophie', 'Théophane', 'Thibault', 'Thomas'];
const CREDH = 2480;
function creditsImg() {
  return cached('credits', W, CREDH, (k, x) => {
    x.textAlign = 'center';
    crayonText(x, 'La Grande Quête de Flocon', `400 70px ${FONT.title}`, PAL.purple, W / 2, 140);
    x.font = `italic 400 30px ${FONT.book}`; x.fillStyle = '#5a4a3a'; x.fillText('une histoire en quatre épisodes et cinq films', W / 2, 196);
    k.line([[W / 2 - 200, 230], [W / 2 + 200, 236]], PAL.teal, 4, {});
    const cast = [
      ['Flocon', 'le meilleur glisseur de la banquise', (kk, cx, cy) => flocon(kk, cx, cy, 0.62, { t: 0, scarf: 1, shards: 3, blink: false })],
      ['Mamie Banquise', 'qui tricote pour tout le monde', (kk, cx, cy) => mamie(kk, cx, cy, 0.52, { t: 0, knit: 1 })],
      ['Le Golem de givre', 'qui avait froid, tout seul là-haut', (kk, cx, cy) => golem(kk, cx, cy, 0.24, { t: 0, mood: 'happy', crown: 0, crownGlow: 0, scarf: 1 })],
      ['Le Yéti', 'des Monts Givrés', (kk, cx, cy) => yeti(kk, cx, cy, 0.5, { t: 0 })],
      ['Le Gros Bonhomme', 'et ses bonshommes grognons', (kk, cx, cy) => snowman(kk, cx, cy, 0.48, { t: 0, hat: true, mood: 'happy', id: 'cg' })],
      ['La Grande Trieuse', 'de l’Archipel du Tri', (kk, cx, cy) => trieuse(kk, cx, cy, 0.26, { t: 0, calm: true })]
    ];
    cast.forEach(([who, what, draw], i) => {
      const y = 380 + i * 150;
      draw(k, W / 2 - 300, y + 30);
      x.textAlign = 'left'; x.font = `400 36px ${FONT.title}`; x.fillStyle = '#2b2233'; x.fillText(who, W / 2 - 170, y - 10);
      x.font = `italic 400 28px ${FONT.book}`; x.fillStyle = '#6a5a4a'; x.fillText(what, W / 2 - 170, y + 28);
    });
    let y = 1330;
    x.textAlign = 'center'; x.font = `italic 400 34px ${FONT.book}`; x.fillStyle = PAL.purple; x.fillText('~ Et dans le rôle des héros de la quête ~', W / 2, y);
    y += 80;
    for (let i = 0; i < TEAM.length; i += 3) {
      TEAM.slice(i, i + 3).forEach((n, j) => { x.font = `600 34px ${FONT.book}`; x.fillStyle = '#2b2233'; x.fillText(n, W / 2 + (j - 1) * 320, y); });
      y += 56;
    }
    y += 110;
    crayonText(x, 'Joyeux Noël à toute l’équipe !', `400 64px ${FONT.title}`, PAL.orange, W / 2, y);
    x.font = `italic 400 32px ${FONT.book}`; x.fillStyle = '#5a4a3a'; x.fillText('Bonnes fêtes, bonnes vacances, et à l’année prochaine !', W / 2, y + 66);
    for (let i = 0; i < 3; i++) shard(k, W / 2 - 40 + i * 40, y + 130, 0.9, 0.8, -0.3 + i * 0.3);
  });
}
shot('generique', 212, 245, (ctx, k, lt, u, t) => {
  put(ctx, cached('paper3', W, H, (kk) => { paperBg(kk); kk.line(kk.rect(26, 26, W - 52, H - 52, 8), '#3b2f4a', 1.6, { close: true, smooth: false, alpha: 0.5 }); }));
  const img = creditsImg(), endY = -1790;
  const sy = lerp(H - 40, endY, EASE.io(seg01(lt, 0.8, 27)));
  ctx.drawImage(img, 0, sy, W, CREDH);
  snowfall(ctx, t, 50, 24, 17, 10, 2.2, 0.7);
  const fa = seg01(lt, 25.5, 27.5);
  if (fa > 0) flocon(k, lerp(1400, 1080, EASE.out(fa)), 690, 0.9, { t, scarf: 1, shards: 3, face: -1, walking: fa < 1, walk: t * 9, flapR: fa >= 1 ? 1.4 + Math.sin(t * 9) * 0.4 : 0.1, look: [-1, -0.3] });
}, 'paper', 1.2);

/* ================================================================ rendu */
let MAIN = null, BUF = null, FROSTBUF = null;
function setupCanvas(canvas) {
  MAIN = canvas.getContext('2d');
  BUF = document.createElement('canvas'); BUF.width = W; BUF.height = H;
  FROSTBUF = document.createElement('canvas'); FROSTBUF.width = W; FROSTBUF.height = H;
}
function drawShot(ctx, sh, t) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, W, H);
  Object.assign(STYLE, STYLE_DEFAULT);
  sh.draw(ctx, Kit(ctx, 1), t - sh.from, clamp((t - sh.from) / (sh.to - sh.from)), t);
  ctx.restore(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
}
function partAt(t) { return PARTS.find(p => t >= p.from && t < p.to) || PARTS[PARTS.length - 1]; }
function renderAt(t) {
  const ctx = MAIN;
  t = clamp(t, 0, DUR - 1e-4);
  let i = SHOTS.findIndex(s => t >= s.from && t < s.to); if (i < 0) i = SHOTS.length - 1;
  const sh = SHOTS[i];
  drawShot(ctx, sh, t);
  if (i > 0 && sh.trans !== 'cut' && t < sh.from + sh.td && SHOTS[i - 1].to === sh.from && !PARTS.some(p => p.from === sh.from)) {
    const p = EASE.io((t - sh.from) / sh.td), b = BUF.getContext('2d');
    drawShot(b, SHOTS[i - 1], t);
    if (sh.trans === 'fade') { ctx.globalAlpha = 1 - p; ctx.drawImage(BUF, 0, 0); ctx.globalAlpha = 1; }
    else {   // passage par le papier
      if (p < 0.5) { ctx.drawImage(BUF, 0, 0); }
      ctx.globalAlpha = 1 - Math.abs(2 * p - 1); ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    }
  }
  // narration
  for (const c of CAPS) {
    if (t < c.t0 - 0.01 || t > c.t1) continue;
    const a = clamp((t - c.t0) / 0.35) * clamp((c.t1 - t) / 0.35);
    ctx.globalAlpha = a; ctx.drawImage(captionImg(c.text, c.who), 0, H - 176 + (1 - a) * 10, W, 160); ctx.globalAlpha = 1;
  }
  if (STYLE.v2) { ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(paperTone(), 0, 0); ctx.globalCompositeOperation = 'source-over'; }
  ctx.drawImage(paperGrain(), 0, 0);
  // fondu au papier au début et à la fin de chaque film
  const pt = partAt(t), fin = clamp((t - pt.from) / 0.6), fout = clamp((pt.to - t) / 0.7);
  const fa = 1 - Math.min(fin, fout);
  if (fa > 0) { ctx.globalAlpha = fa; ctx.fillStyle = PAL.paper; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
}
window.renderAt = renderAt; window.DUR = DUR; window.PARTS = PARTS;
