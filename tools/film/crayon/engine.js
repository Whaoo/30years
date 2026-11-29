/* engine.js — moteur « crayon sur papier » du film.
   Tout est déterministe : chaque image ne dépend que du temps t (window.renderAt(t)).
   Les formes = un aplat un peu tremblé + des centaines de petits traits de crayon
   découpés dans la forme + du grain + un contour plus sombre. */
'use strict';

const W = 1280, H = 720, FPS = 60, TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const seg01 = (t, a, b) => clamp((t - a) / (b - a));           // avancement de t entre a et b
const EASE = {
  io: t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  out: t => 1 - Math.pow(1 - t, 3),
  in: t => t * t * t,
  back: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  pop: t => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 9)
};

/* ---------- hasard et bruit déterministes ---------- */
function mulberry(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function h2(ix, iy) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function noise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = h2(ix, iy), b = h2(ix + 1, iy), c = h2(ix, iy + 1), d = h2(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const noise1 = x => noise2(x, 0.37);

/* ---------- couleurs ---------- */
const PAL = {
  paper: '#f4ecd8', ink: '#1b1d2c', purple: '#8b3fd0', yellow: '#f3c331', teal: '#18a38d',
  blue: '#2552c8', orange: '#ee5b2e', red: '#d8392b', pink: '#ea8c8f', snow: '#fcfbf7',
  green: '#2f8a5e', navy: '#1b2a5e', ice: '#bfe6f5', gold: '#ffd75e'
};
const _rgb = new Map();
function hexToRgb(h) {
  let v = _rgb.get(h); if (v) return v;
  let s = h.replace('#', ''); if (s.length === 3) s = s.split('').map(c => c + c).join('');
  v = [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  _rgb.set(h, v); return v;
}
const toHex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
function rgba(h, a = 1) { const [r, g, b] = hexToRgb(h); return `rgba(${r},${g},${b},${a})`; }
function shade(h, amt) {
  const [r, g, b] = hexToRgb(h), t = amt < 0 ? 0 : 255, k = Math.abs(amt);
  return toHex(r + (t - r) * k, g + (t - g) * k, b + (t - b) * k);
}
function mixHex(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
const _shades = new Map();
const SHADE_STEPS = [-0.24, -0.12, -0.03, 0.07, 0.18];
function shadesOf(c) {
  let v = _shades.get(c); if (v) return v;
  v = SHADE_STEPS.map(a => shade(c, a)); _shades.set(c, v); return v;
}
const _mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

/* ---------- style v2 : lumière et grain de pigment ---------- */
const STYLE = {
  v2: true,
  flat: false,            // rendus des jeux : false (crayon), 'cel' (cartoon : aplats + gros contour), 'cutout' (papier découpé : aplats + ombre portée)
  light: -2.2,            // direction VERS la source de lumière (radians, repère écran) ; null = pas d'ombrage
  shadow: '#2b2a5e', shadowAmt: 0.42,
  rim: '#fff3d6', rimAmt: 0.5
};
const STYLE_DEFAULT = { ...STYLE };
/* tuile de grain de crayon (traits courts + points), raccordable, une par couleur */
const _grainTiles = new Map(), _grainPats = new WeakMap();
function grainTile(col, v) {
  const [r0, g0, b0] = hexToRgb(col), q = c => Math.min(255, Math.round(c / 8) * 8);
  const key = toHex(q(r0), q(g0), q(b0)) + v;
  let c = _grainTiles.get(key); if (c) return [key, c];
  const S = 192; c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d'), r = mulberry(hashStr(key));
  x.strokeStyle = key.slice(0, 7); x.fillStyle = key.slice(0, 7); x.lineCap = 'round';
  const paths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
  for (let i = 0; i < 1400; i++) {
    const px = r() * S, py = r() * S, l = 3 + r() * 12, a = (r() - 0.5) * 0.45, p = paths[Math.floor(r() * 4)];
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { p.moveTo(px + ox, py + oy); p.lineTo(px + ox + Math.cos(a) * l, py + oy + Math.sin(a) * l); }
  }
  paths.forEach((p, i) => { x.globalAlpha = [0.18, 0.3, 0.45, 0.62][i]; x.lineWidth = [0.6, 1, 1.4, 1.9][i]; x.stroke(p); });
  const dots = new Path2D();
  for (let i = 0; i < 900; i++) dots.rect(r() * S, r() * S, 0.6 + r() * 1.2, 0.6 + r() * 1.2);
  x.globalAlpha = 0.35; x.fill(dots);
  _grainTiles.set(key, c); return [key, c];
}
function grainPattern(ctx, col, v) {
  const [key, tile] = grainTile(col, v);
  let m = _grainPats.get(ctx); if (!m) { m = new Map(); _grainPats.set(ctx, m); }
  let p = m.get(key); if (!p) { p = ctx.createPattern(tile, 'repeat'); m.set(key, p); }
  return p;
}
/* papier découpé : fibres claires et points sombres, posés en motif dans chaque forme */
let _cutTile = null; const _cutPats = new WeakMap();
function cutPattern(ctx) {
  if (!_cutTile) {
    const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
    const x = c.getContext('2d'), r = mulberry(77);
    x.lineCap = 'round';
    for (let i = 0; i < 260; i++) {
      const a = r() * TAU, l = 2 + r() * 7, px = r() * S, py = r() * S;
      x.strokeStyle = r() < 0.6 ? `rgba(255,252,240,${0.10 + r() * 0.14})` : `rgba(40,24,40,${0.05 + r() * 0.06})`;
      x.lineWidth = 0.5 + r() * 0.7; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
    }
    for (let i = 0; i < 700; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,250,235,0.16)' : 'rgba(30,20,40,0.07)'; x.fillRect(r() * S, r() * S, 0.8, 0.8); }
    _cutTile = c;
  }
  let p = _cutPats.get(ctx); if (!p) { p = ctx.createPattern(_cutTile, 'repeat'); _cutPats.set(ctx, p); }
  return p;
}
/* ton du papier : marbrures chaudes et fibres, posé en « multiplier » sur l'image */
function paperTone() {
  return cached('paperTone', W, H, (k, x) => {
    const img = x.createImageData(W, H), d = img.data;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const n = noise2(i * 0.004, j * 0.004) * 0.55 + noise2(i * 0.021 + 9, j * 0.021) * 0.3 + noise2(i * 0.11, j * 0.11 + 3) * 0.15;
      const v = 0.93 + n * 0.07 - h2(i, j) * 0.035, p = (j * W + i) * 4;
      d[p] = 255 * Math.min(1, v + 0.03); d[p + 1] = 255 * Math.min(1, v); d[p + 2] = 255 * Math.min(1, v - 0.045); d[p + 3] = 255;
    }
    x.putImageData(img, 0, 0);
  });
}

/* ---------- la trousse : formes au crayon ---------- */
function Kit(ctx, seed = 1) {
  let rnd = mulberry(seed);
  const R = (a, b) => a + (b - a) * rnd();
  const k = { ctx, R };
  k.seed = s => { rnd = mulberry(typeof s === 'string' ? hashStr(s) : s >>> 0); return k; };
  /* « boil » : le trait tremble à 6 images/s comme un dessin animé fait main */
  k.boil = (id, t, fps = 6) => k.seed((hashStr(id) + Math.floor(t * fps) * 7919) >>> 0);
  k.rnd = () => rnd();
  k.pick = a => a[Math.floor(rnd() * a.length)];

  k.trace = (pts, smooth = true, close = true, path) => {
    const c = path || ctx; if (!path) ctx.beginPath();
    const n = pts.length;
    if (!smooth || n < 3) {
      c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < n; i++) c.lineTo(pts[i][0], pts[i][1]);
      if (close) c.closePath(); return;
    }
    if (close) {
      const m = _mid(pts[n - 1], pts[0]); c.moveTo(m[0], m[1]);
      for (let i = 0; i < n; i++) { const a = pts[i], m2 = _mid(a, pts[(i + 1) % n]); c.quadraticCurveTo(a[0], a[1], m2[0], m2[1]); }
      c.closePath();
    } else {
      c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < n - 1; i++) { const m2 = _mid(pts[i], pts[i + 1]); c.quadraticCurveTo(pts[i][0], pts[i][1], m2[0], m2[1]); }
      c.lineTo(pts[n - 1][0], pts[n - 1][1]);
    }
  };
  k.jit = (pts, a) => a && !STYLE.flat ? pts.map(q => [q[0] + R(-a, a), q[1] + R(-a, a)]) : pts;
  k.bbox = pts => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const q of pts) { if (q[0] < x0) x0 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[0] > x1) x1 = q[0]; if (q[1] > y1) y1 = q[1]; }
    return [x0, y0, x1, y1];
  };
  k.ellipse = (cx, cy, rx, ry, n = 28, j = 0.02, rot = 0) => {
    const pts = [], off = R(0, 100), c = Math.cos(rot), s = Math.sin(rot);
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, m = 1 + j * 4 * (noise2(off + Math.cos(a) * 1.2, off + Math.sin(a) * 1.2) - 0.5);
      const x = Math.cos(a) * rx * m, y = Math.sin(a) * ry * m;
      pts.push([cx + x * c - y * s, cy + x * s + y * c]);
    }
    return pts;
  };
  k.rect = (x, y, w, h, seg = 5) => {
    const pts = [];
    for (let i = 0; i < seg; i++) pts.push([x + w * i / seg, y]);
    for (let i = 0; i < seg; i++) pts.push([x + w, y + h * i / seg]);
    for (let i = 0; i < seg; i++) pts.push([x + w - w * i / seg, y + h]);
    for (let i = 0; i < seg; i++) pts.push([x, y + h - h * i / seg]);
    return pts;
  };
  k.seg = (x1, y1, x2, y2, n = 5) => { const p = []; for (let i = 0; i <= n; i++) p.push([x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n]); return p; };
  k.leaf = (x, y, ang, len, wid, n = 14, pw = 0.8) => {
    const A = [], B = [], ca = Math.cos(ang), sa = Math.sin(ang);
    for (let i = 0; i <= n; i++) {
      const t = i / n, w = Math.pow(Math.sin(Math.PI * t), pw) * wid / 2, ax = x + ca * len * t, ay = y + sa * len * t;
      A.push([ax - sa * w, ay + ca * w]); B.push([ax + sa * w, ay - ca * w]);
    }
    return A.concat(B.reverse().slice(1, -1));
  };
  k.vg = (y0, y1, stops) => {
    const gr = ctx.createLinearGradient(0, y0, 0, y1);
    stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c));
    const col = (x, y) => {
      const t = clamp((y - y0) / (y1 - y0)), f = t * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(f));
      return mixHex(stops[i], stops[i + 1], f - i);
    };
    return { fill: gr, col };
  };

  /* traits de crayon dans une boîte (à appeler dans un clip) — regroupés par teinte pour aller vite */
  k.texture = (b, col, o = {}) => {
    if (STYLE.flat) return;
    const [x0, y0, x1, y1] = b, area = Math.max(1, (x1 - x0) * (y1 - y0));
    const n = Math.min(o.max ?? 9000, area / 38 * (o.tex ?? 1));
    const ang = o.angle ?? -0.9, len = o.len ?? 14, a0 = o.alpha ?? 1, ga = ctx.globalAlpha;
    const bands = typeof col === 'function' ? 6 : 1, WID = [0.7, 1.3, 2.1];
    ctx.lineCap = 'round';
    for (let bnd = 0; bnd < bands; bnd++) {
      const by0 = y0 + (y1 - y0) * bnd / bands, by1 = y0 + (y1 - y0) * (bnd + 1) / bands;
      const c = bands > 1 ? col((x0 + x1) / 2, (by0 + by1) / 2) : col, sh = shadesOf(c);
      const paths = []; for (let i = 0; i < 15; i++) paths.push(new Path2D());
      const nn = n / bands;
      for (let i = 0; i < nn; i++) {
        const x = R(x0, x1), y = R(by0, by1), a = ang + R(-0.25, 0.25), l = R(len * 0.3, len);
        const p = paths[Math.floor(rnd() * 15)];
        p.moveTo(x, y); p.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      }
      for (let i = 0; i < 15; i++) {
        ctx.strokeStyle = sh[Math.floor(i / 3)]; ctx.lineWidth = WID[i % 3];
        ctx.globalAlpha = ga * R(0.1, 0.32) * a0; ctx.stroke(paths[i]);
      }
    }
    if (o.grain !== false) {
      const pw = new Path2D(), pb = new Path2D();
      for (let i = 0; i < n * 0.6; i++) (rnd() < 0.5 ? pw : pb).rect(R(x0, x1), R(y0, y1), R(0.6, 1.8), R(0.6, 1.8));
      ctx.globalAlpha = ga * 0.1; ctx.fillStyle = '#ffffff'; ctx.fill(pw);
      ctx.globalAlpha = ga * 0.05; ctx.fillStyle = '#000000'; ctx.fill(pb);
    }
    ctx.globalAlpha = ga;
  };

  const colAt = (col, pts) => { if (typeof col !== 'function') return col; const b = k.bbox(pts); return col((b[0] + b[2]) / 2, (b[1] + b[3]) / 2); };

  /* v2 : pigment sur papier — grain de crayon en motif, ombre propre côté opposé à la lumière,
     liseré lumineux côté lumière, pigment accumulé sur les bords */
  k.paintInside = (pts, smooth, b, base, o, col) => {
    const [x0, y0, x1, y1] = b, w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.max(w, h) / 2 + 1;
    const ga = ctx.globalAlpha, tex = o.tex ?? 1, m = ctx.getTransform(), sc = Math.hypot(m.a, m.b) || 1, ang = o.angle ?? -0.9;
    const pat = (c, a, v) => {
      const p = grainPattern(ctx, c, v);
      p.setTransform(new DOMMatrix().translateSelf(R(0, 190), R(0, 190)).rotateSelf(a * 180 / Math.PI).scaleSelf(1 / sc, 1 / sc));
      return p;
    };
    // le grain s'efface sur les grands aplats (ciel, sol) pour ne pas faire « pluie »
    const big = clamp(0.3 + 45 / (r * sc)), gk = Math.min(1, tex) * big;
    ctx.globalAlpha = ga * 0.5 * gk; ctx.fillStyle = pat(shade(base, -0.24), ang, 0); ctx.fillRect(x0 - 2, y0 - 2, w + 4, h + 4);
    ctx.globalAlpha = ga * 0.32 * gk; ctx.fillStyle = pat(shade(base, 0.3), ang + 0.22, 1); ctx.fillRect(x0 - 2, y0 - 2, w + 4, h + 4);
    ctx.globalAlpha = ga;
    if (tex > 0.3) k.texture(b, col, { ...o, tex: tex * 0.22, grain: false });
    if (o.light !== false && STYLE.light != null) {
      const inv = m.inverse(); let lx = Math.cos(STYLE.light), ly = Math.sin(STYLE.light);
      const dx = inv.a * lx + inv.c * ly, dy = inv.b * lx + inv.d * ly, dl = Math.hypot(dx, dy) || 1; lx = dx / dl; ly = dy / dl;
      const g = ctx.createLinearGradient(cx + lx * r, cy + ly * r, cx - lx * r, cy - ly * r);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.4, 'rgba(255,255,255,0)'); g.addColorStop(1, rgba(STYLE.shadow, STYLE.shadowAmt * (o.shadeAmt ?? 1)));
      ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = g; ctx.fillRect(x0 - 2, y0 - 2, w + 4, h + 4);
      const rg = ctx.createLinearGradient(cx + lx * r, cy + ly * r, cx, cy);
      rg.addColorStop(0, rgba(STYLE.rim, STYLE.rimAmt * (o.rimAmt ?? 1))); rg.addColorStop(0.7, rgba(STYLE.rim, 0));
      ctx.globalCompositeOperation = 'screen'; ctx.strokeStyle = rg; ctx.lineWidth = Math.min(16, Math.max(3, r * 0.18));
      k.trace(pts, smooth); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'multiply'; ctx.strokeStyle = rgba(shade(base, -0.22), 0.5);
    ctx.lineWidth = Math.min(8, Math.max(1.6, r * 0.07)); k.trace(pts, smooth); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = ga;
  };

  k.shape = (pts, col, o = {}) => {
    const smooth = o.smooth ?? true;
    if (STYLE.flat) {   // rendus des jeux : cartoon (aplat + gros contour) ou papier découpé (aplat + ombre portée)
      ctx.save();
      ctx.globalAlpha *= o.opacity ?? 1;
      const base = colAt(col, pts);
      if (STYLE.flat === 'cutout') {
        if (o.edge !== false && (o.opacity ?? 1) > 0.6) {   // ombre portée douce (deux couches) : la forme est posée sur la précédente
          const d = STYLE.cutShadow ?? 2.6;
          [[1.6, 0.16], [1, 0.14]].forEach(([f, a]) => {
            ctx.save(); ctx.translate(d * f * 0.7, d * f); ctx.fillStyle = `rgba(28,18,48,${a})`; k.trace(pts, smooth); ctx.fill(); ctx.restore();
          });
        }
        ctx.fillStyle = o.fill || base; k.trace(pts, smooth); ctx.fill();
        if ((o.tex ?? 1) > 0) { ctx.fillStyle = cutPattern(ctx); k.trace(pts, smooth); ctx.fill(); }
      } else {
        ctx.fillStyle = typeof o.fill === 'string' ? o.fill : base; k.trace(pts, smooth); ctx.fill();
        if (o.edge !== false) {
          ctx.strokeStyle = STYLE.celInk || '#1b1d2c'; ctx.globalAlpha *= 0.9;
          ctx.lineWidth = STYLE.flatEdge ?? 2.4; ctx.lineJoin = 'round';
          k.trace(pts, smooth); ctx.stroke();
        }
      }
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.globalAlpha *= o.opacity ?? 1;
    ctx.fillStyle = o.fill || colAt(col, pts);
    k.trace(k.jit(pts, o.wob ?? 1.2), smooth); ctx.fill();
    if ((o.tex ?? 1) > 0) {
      ctx.save(); k.trace(pts, smooth); ctx.clip();
      if (STYLE.v2) k.paintInside(pts, smooth, k.bbox(pts), colAt(col, pts), o, col); else k.texture(k.bbox(pts), col, o);
      ctx.restore();
    }
    if (o.edge !== false) {
      ctx.strokeStyle = rgba(shade(colAt(col, pts), o.edgeShade ?? -0.32), o.edgeAlpha ?? 0.5);
      ctx.lineWidth = o.edgeW ?? 1.4; ctx.lineJoin = 'round';
      k.trace(k.jit(pts, 0.9), smooth); ctx.stroke();
    }
    ctx.restore();
  };
  k.box = (x, y, w, h, col, o = {}) => k.shape(k.rect(x, y, w, h, o.seg ?? 5), col, { smooth: false, ...o });
  k.dot = (x, y, r, col, o = {}) => k.shape(k.ellipse(x, y, r, r, Math.max(10, Math.round(r * 1.5)), 0.02), col, { tex: 0.6, ...o });
  k.clip = (pts, smooth, fn) => { ctx.save(); k.trace(pts, smooth ?? true); ctx.clip(); fn(); ctx.restore(); };

  k.line = (pts, col, w = 3, o = {}) => {
    if (STYLE.flat) {
      ctx.save(); ctx.globalAlpha *= (o.opacity ?? 1) * Math.min(1, (o.alpha ?? 0.85) + 0.15);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (STYLE.flat === 'cutout' && w > 2.5) {   // bande de papier : un peu d'ombre dessous
        ctx.save(); ctx.translate(1.5, 2); ctx.strokeStyle = 'rgba(28,18,48,0.25)'; ctx.lineWidth = w; k.trace(pts, o.smooth ?? true, o.close ?? false); ctx.stroke(); ctx.restore();
      }
      ctx.strokeStyle = col; ctx.lineWidth = w * (STYLE.flat === 'cel' ? 1 : 0.9);
      k.trace(pts, o.smooth ?? true, o.close ?? false); ctx.stroke(); ctx.restore();
      return;
    }
    const passes = o.passes ?? 3;
    ctx.save();
    ctx.globalAlpha *= o.opacity ?? 1; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const ga = ctx.globalAlpha;
    for (let i = 0; i < passes; i++) {
      ctx.strokeStyle = shadesOf(col)[1 + Math.floor(rnd() * 3)];
      ctx.globalAlpha = ga * (o.alpha ?? 0.85) * (i === 0 ? 1 : 0.5);
      ctx.lineWidth = w * R(0.6, 1.05);
      ctx.setLineDash(o.dash === false ? [] : [R(20, 60), R(0, w * 0.8)]);
      k.trace(k.jit(pts, w * 0.22), o.smooth ?? true, o.close ?? false); ctx.stroke();
    }
    ctx.setLineDash([]); ctx.restore();
  };
  k.glow = (x, y, r, hex, a = 0.5) => {
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rgba(hex, a)); gr.addColorStop(1, rgba(hex, 0));
    ctx.save(); ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
  };
  k.cloud = (x, y, w, o = {}) => {
    const n = o.n ?? 5, bumps = [];
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; bumps.push([x - w / 2 + w * t, w / n * R(0.75, 1.25) * (1.15 - Math.abs(t - 0.5) * 1.1) + w * 0.03]); }
    const xl = Math.min(...bumps.map(b => b[0] - b[1])), xr = Math.max(...bumps.map(b => b[0] + b[1])), pts = [];
    for (let s = 0; s <= 34; s++) {
      const xx = xl + (xr - xl) * s / 34; let top = y;
      for (const b of bumps) { const dx = xx - b[0]; if (Math.abs(dx) < b[1]) top = Math.min(top, y - Math.sqrt(b[1] * b[1] - dx * dx)); }
      pts.push([xx, top]);
    }
    pts.push([xr - 4, y + 9], [(xl + xr) / 2, y + 11], [xl + 4, y + 9]);
    k.shape(pts, o.col || '#ece6dc', { fill: o.fill || '#fbf7ef', angle: 0.1, tex: 0.7, edgeShade: -0.12, edgeAlpha: 0.5, ...o });
  };
  k.ridge = (base, amp, sc, col, off = 0, o = {}) => {
    const pts = [[-40, (o.bottom ?? H) + 60]], x0 = o.x0 ?? -40, x1 = o.x1 ?? W + 40;
    for (let x = x0; x <= x1; x += 14) pts.push([x, base - amp * noise1(off + x * sc)]);
    pts.push([x1, (o.bottom ?? H) + 60]);
    k.shape(pts, col, { angle: -0.3, ...o });
    return pts;
  };
  k.bird = (x, y, s, col = PAL.ink) =>
    k.line([[x - s, y - s * 0.45], [x - s * 0.4, y - s * 0.5], [x, y], [x + s * 0.4, y - s * 0.5], [x + s, y - s * 0.45]], col, 1.8, { passes: 2, dash: false });
  k.star = (x, y, r, col, o = {}) => {   // étoile à 5 branches
    const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
    k.shape(pts, col, { smooth: false, ...o });
  };
  k.sparkle = (x, y, s, col = '#fff6c8', a = 1) => {
    k.line([[x - s, y], [x + s, y]], col, 2, { passes: 1, dash: false, opacity: a });
    k.line([[x, y - s], [x, y + s]], col, 2, { passes: 1, dash: false, opacity: a });
  };
  return k;
}

/* ---------- caches : les décors sont peints une fois ---------- */
const CACHE = new Map();
function cached(key, w, h, draw, scale = 1) {
  let c = CACHE.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = Math.round(w * scale); c.height = Math.round(h * scale);
    const x = c.getContext('2d'); x.scale(scale, scale);
    draw(Kit(x, hashStr(key)), x, w, h);
    c.lw = w; c.lh = h; CACHE.set(key, c);
  }
  return c;
}
/* pose un calque mis en cache avec la caméra courante (x, y = coin haut-gauche du monde) */
function put(ctx, c, x = 0, y = 0, a = 1) {
  if (a <= 0) return;
  const g = ctx.globalAlpha; ctx.globalAlpha = g * a;
  ctx.drawImage(c, x, y, c.lw, c.lh); ctx.globalAlpha = g;
}
/* caméra : le point (cx, cy) du monde au centre de l'écran, avec un zoom */
function camera(ctx, cx, cy, z = 1, rot = 0) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(W / 2, H / 2); ctx.rotate(rot); ctx.scale(z, z); ctx.translate(-cx, -cy);
}

/* papier : grain fixe à l'écran (fixe = la vidéo reste légère) */
function paperGrain() {
  return cached('grain', W, H, (k, x) => {
    const pw = new Path2D(), pb = new Path2D();
    for (let i = 0; i < W * H / 14; i++) (k.rnd() < 0.5 ? pw : pb).rect(k.R(0, W), k.R(0, H), k.R(0.5, 1.6), k.R(0.5, 1.6));
    x.globalAlpha = 0.07; x.fillStyle = '#ffffff'; x.fill(pw);
    x.globalAlpha = 0.045; x.fillStyle = '#20160c'; x.fill(pb);
    x.globalAlpha = 1;
    for (let i = 0; i < 420; i++) {
      const px = k.R(0, W), py = k.R(0, H), a = k.R(0, TAU), l = k.R(4, 18);
      x.strokeStyle = `rgba(255,250,240,${k.R(0.03, 0.08)})`; x.lineWidth = k.R(0.4, 1);
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
    }
    const v = x.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.05);
    v.addColorStop(0, 'rgba(40,24,10,0)'); v.addColorStop(1, 'rgba(40,24,10,0.32)');
    x.fillStyle = v; x.fillRect(0, 0, W, H);
  });
}

/* ---------- textes ---------- */
const FONT = {
  book: '"Crimson Pro", Georgia, serif',
  title: '"Gloock", Georgia, serif',
  sans: '"Bricolage Grotesque", system-ui, sans-serif'
};
/* étiquette de papier déchiré derrière un texte */
function paperLabel(k, x, y, w, h, col = '#fbf6ea') {
  const pts = [], n = 18;
  for (let i = 0; i <= n; i++) pts.push([x + w * i / n, y + k.R(-2.5, 2.5)]);
  for (let i = 1; i <= 4; i++) pts.push([x + w + k.R(-3, 3), y + h * i / 5]);
  for (let i = n; i >= 0; i--) pts.push([x + w * i / n, y + h + k.R(-3, 3)]);
  for (let i = 4; i >= 1; i--) pts.push([x + k.R(-3, 3), y + h * i / 5]);
  k.ctx.save(); k.ctx.globalAlpha = 0.25; k.ctx.fillStyle = '#2a1d10';
  k.trace(pts.map(([a, b]) => [a + 4, b + 5]), false); k.ctx.fill(); k.ctx.restore();
  k.shape(pts, col, { smooth: false, angle: 0.05, len: 22, tex: 0.6, edgeShade: -0.25, wob: 0 });
}
/* sous-titre de narration / réplique, mis en cache par texte */
function captionImg(text, who) {
  return cached('cap:' + (who || '') + text, W, 160, (k, x) => {
    x.font = `italic 400 31px ${FONT.book}`;
    const lines = wrap(x, text, 1090), lw = Math.max(...lines.map(l => x.measureText(l).width));
    const bw = lw + 64, bh = 26 + lines.length * 37 + (who ? 21 : 0), bx = (W - bw) / 2, by = 160 - bh - 6;
    paperLabel(k, bx, by, bw, bh);
    let y = by + 20;
    if (who) {
      x.font = `700 15px ${FONT.sans}`; x.fillStyle = PAL.purple; x.textAlign = 'center';
      x.fillText(who.toUpperCase().split('').join(' '), W / 2, y + 8); y += 22;
    }
    x.font = `${who ? '' : 'italic '}400 31px ${FONT.book}`; x.fillStyle = '#2b2233'; x.textAlign = 'center'; x.textBaseline = 'top';
    lines.forEach((l, i) => x.fillText(l, W / 2, y - 2 + i * 37));
  });
}
function wrap(x, text, max) {
  const words = text.split(' '), out = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > max && cur) { out.push(cur); cur = w; } else cur = t; }
  out.push(cur); return out;
}
