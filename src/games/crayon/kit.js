/* eslint-disable */
// FICHIER GÉNÉRÉ par tools/film/crayon/build-game-kit.mjs à partir de engine.js et cast.js : ne pas modifier à la main.
// Outils de dessin « crayon sur papier » partagés entre les films et les jeux de décembre.
// Dans les jeux, on ne s'en sert que pour peindre des sprites une fois (hors écran), jamais dans la boucle de jeu.
/* engine.js — moteur « crayon sur papier » du film.
   Tout est déterministe : chaque image ne dépend que du temps t (window.renderAt(t)).
   Les formes = un aplat un peu tremblé + des centaines de petits traits de crayon
   découpés dans la forme + du grain + un contour plus sombre. */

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

/* cast.js — les personnages et accessoires du film, dessinés au crayon.
   Convention : (x, y) = le point au sol entre les pieds, s = échelle, o = options.
   Chaque personnage « tremble » à 6 images/s (k.boil) pour l'effet dessin animé fait main. */

const INK = '#1d2440', CREAM = '#fbf8f1';
let HIDE_CAST = false;   // vrai pendant qu'on peint un décor sans ses personnages
/* fard des joues : un dégradé doux plutôt qu'une pastille */
function blush(k, x, y, r, a = 0.55) {
  const c = k.ctx, g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(240,120,140,${a})`); g.addColorStop(1, 'rgba(240,120,140,0)');
  c.save(); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r, r * 0.7, 0, 0, TAU); c.fill(); c.restore();
}

/* ---------- éclat de givre ---------- */
function shard(k, x, y, s = 1, glow = 1, rot = 0) {
  const c = k.ctx;
  if (glow > 0) k.glow(x, y, 34 * s * (0.8 + glow * 0.5), '#9fe8ff', 0.55 * glow);
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  k.shape([[0, -20], [8, -3], [3, 18], [-7, 4]], '#bfeefc', { fill: '#e6fbff', smooth: false, tex: 0.5, edgeShade: -0.45, edgeAlpha: 0.7, wob: 0.6 });
  k.line([[0, -18], [-1, 2], [3, 16]], '#8fd6ef', 1.2, { passes: 1, dash: false });
  c.restore();
  if (glow > 0.6) k.sparkle(x + 12 * s, y - 14 * s, 5 * s * glow, '#ffffff', glow);
}

/* ---------- écharpe tricotée par Mamie (jaune à rayures violettes) ---------- */
function scarfTail(k, x, y, len, wid, ang, t, wind, col = PAL.yellow, stripe = PAL.purple) {
  const A = [], B = [], n = 9;
  let px = x, py = y, a = ang;
  for (let i = 0; i <= n; i++) {
    const u = i / n, w = wid * (1 - u * 0.25);
    const wav = Math.sin(t * (6 + wind * 6) - i * 0.9) * (0.12 + wind * 0.35) * u;
    const aa = a + wav, nx = -Math.sin(aa), ny = Math.cos(aa);
    A.push([px + nx * w / 2, py + ny * w / 2]); B.push([px - nx * w / 2, py - ny * w / 2]);
    px += Math.cos(aa) * len / n; py += Math.sin(aa) * len / n;
  }
  const pts = A.concat(B.reverse());
  k.shape(pts, col, { angle: ang + 1.4, tex: 0.6, edgeAlpha: 0.6 });
  k.clip(pts, true, () => {
    for (let i = 2; i < n; i += 3) {
      const p = A[i], q = B[B.length - 1 - i];
      k.line([[p[0], p[1]], [q[0], q[1]]], stripe, wid * 0.32, { dash: false, passes: 2 });
    }
  });
  // franges
  const e1 = A[n], e2 = B[0];
  for (let i = 0; i <= 3; i++) {
    const fx = lerp(e1[0], e2[0], i / 3), fy = lerp(e1[1], e2[1], i / 3);
    k.line([[fx, fy], [fx + Math.cos(a) * 7, fy + Math.sin(a) * 7]], col, 2, { passes: 1, dash: false });
  }
}
function scarfBand(k, cx, cy, rx, ry, col = PAL.yellow, stripe = PAL.purple, shards = 0, shardGlow = 1, t = 0) {
  const band = k.ellipse(cx, cy, rx, ry, 22, 0.03);
  k.shape(band, col, { angle: 1.4, tex: 0.7, edgeAlpha: 0.6 });
  k.clip(band, true, () => {
    for (let i = -3; i <= 3; i++) k.line([[cx + i * rx * 0.3, cy - ry], [cx + i * rx * 0.3 + 3, cy + ry]], stripe, rx * 0.09, { dash: false, passes: 2 });
  });
  for (let i = 0; i < shards; i++) shard(k, cx - rx * 0.45 + i * rx * 0.45, cy + 1, 0.42 * rx / 40, shardGlow * (0.75 + 0.25 * Math.sin(t * 3 + i * 2)));
}

/* ---------- Flocon (et les autres pingouins) ---------- */
function penguin(k, x, y, s, o = {}) {
  if (HIDE_CAST) return;
  const c = k.ctx, t = o.t || 0;
  k.boil(o.id || 'flocon', t);
  const body = o.body || INK, face = o.face ?? 1, lie = o.lie || 0;
  const walking = !!o.walking, ph = o.walk || 0;
  const bob = walking ? Math.abs(Math.sin(ph)) * 5 : Math.sin(t * 2.2 + (o.phase || 0)) * 1.2;
  if (o.shadow !== false) k.shape(k.ellipse(x + lie * 50 * s * face, y + 2, (42 + lie * 40) * s, 8 * s, 18), '#1b2a5e', { opacity: 0.16, edge: false, tex: 0 });
  c.save();
  c.translate(x, y - (o.jump || 0)); c.scale(s * face, s);
  c.rotate((o.tilt || 0) + (walking ? Math.sin(ph) * 0.07 : 0));
  if (lie) { c.translate(0, -44 * lie); c.rotate(lie * Math.PI / 2); }
  c.translate(0, -bob);

  // pieds
  const fl = walking ? Math.max(0, Math.sin(ph)) * 7 : 0, fr = walking ? Math.max(0, -Math.sin(ph)) * 7 : 0;
  k.shape([[-28, -3 - fl], [-6, -7 - fl], [2, 1 - fl], [-30, 3 - fl]], PAL.orange, { tex: 0.5 });
  k.shape([[2, -3 - fr], [26, -7 - fr], [34, 1 - fr], [2, 3 - fr]], PAL.orange, { tex: 0.5 });

  const wind = o.wind ?? 0.2;
  if (o.scarf) scarfTail(k, -24, -86, 46 * o.scarf + 10, 15, lerp(Math.PI / 2 + 0.35, Math.PI - 0.12, wind), t, wind, o.scarfCol, o.stripeCol);

  // corps
  const bodyPts = k.ellipse(0, -60, 44, 60, 30, 0.02);
  k.shape(bodyPts, body, { angle: -1.2 });
  k.clip(bodyPts, true, () => k.texture(k.bbox(bodyPts), mixHex(body, '#3554c9', 0.6), { tex: 0.35, alpha: 1.2, angle: -1.25 }));
  k.shape(k.ellipse(9, -50, 29, 44, 26, 0.03), '#e6e1d6', { fill: CREAM, angle: -1.3 });
  if (o.belly) o.belly(k);
  // ailerons
  const fL = o.flapL || 0, fR = o.flapR || 0;
  k.shape(k.leaf(-33, -82, Math.PI / 2 + 0.32 + fL, 54, 22, 12, 0.7), body, { angle: -1.2 });
  // tête
  const hy = -112;
  const head = k.ellipse(4, hy, 37, 34, 28, 0.02);
  k.shape(head, body, { angle: -1.1 });
  k.clip(head, true, () => k.texture(k.bbox(head), mixHex(body, '#3554c9', 0.6), { tex: 0.3, alpha: 1.2, angle: -1.1 }));
  k.shape(k.ellipse(13, hy + 4, 26, 24, 24, 0.03), '#e6e1d6', { fill: CREAM, angle: -1 });
  // mèche (comme le macareux du chapeau)
  for (let i = 0; i < 3; i++) k.line([[-2 + i * 7, hy - 31], [-6 + i * 9, hy - 44 - (i === 1 ? 6 : 0)], [-1 + i * 10, hy - 50 - (i === 1 ? 6 : 0)]], body, 2.2, { passes: 1, dash: false });
  // yeux (ronds et blancs, pupilles noires)
  const lx = o.look ? o.look[0] : 1.5, ly = o.look ? o.look[1] : 0;
  const blink = o.blink ?? (((t + (o.phase || 0)) % 3.7) < 0.12);
  for (const ex of [3, 23]) {
    if (blink) k.line([[ex - 7, hy - 6], [ex, hy - 3], [ex + 7, hy - 6]], INK, 2.4, { dash: false, passes: 2 });
    else {
      k.shape(k.ellipse(ex, hy - 6, 8.5, 9.5, 16), '#ffffff', { fill: '#ffffff', tex: 0, edgeShade: -0.6, edgeAlpha: 0.8 });
      k.dot(ex + lx * 2.4, hy - 6 + ly * 2.4, 4.2, INK, { tex: 0, edge: false });
      k.dot(ex + lx * 2.4 + 1.6, hy - 8.2 + ly * 2.4, 1.5, '#ffffff', { tex: 0, edge: false });
      k.dot(ex + lx * 2.4 - 1.4, hy - 4 + ly * 2.4, 0.7, '#ffffff', { tex: 0, edge: false });
      if (o.lid) k.shape([[ex - 9.5, hy - 6], [ex - 7, hy - 14.5], [ex, hy - 16.5], [ex + 7, hy - 14.5], [ex + 9.5, hy - 6], [ex + 9.5, hy - 16 + 10 * (1 - o.lid)], [ex - 9.5, hy - 16 + 10 * (1 - o.lid)]], body, { tex: 0.4, edge: false });
    }
  }
  if (o.brows) for (const [ex, sgn] of [[3, 1], [23, -1]]) k.line([[ex - 8, hy - 19 + o.brows * sgn * 3], [ex + 7, hy - 19 - o.brows * sgn * 3]], INK, 2.4, { dash: false, passes: 2 });
  // bec
  const open = o.talk ? Math.max(0, Math.sin(t * 16)) * 5 : (o.open || 0);
  k.shape([[30, hy + 1], [53, hy + 7 + open * 0.2], [30, hy + 11]], PAL.orange, { smooth: false, tex: 0.5 });
  if (open > 0.5) k.shape([[31, hy + 11], [48, hy + 10 + open], [31, hy + 13 + open]], '#e2552c', { smooth: false, tex: 0.3 });
  blush(k, -2, hy + 12, 9, o.blush ?? 0.55); blush(k, 28, hy + 15, 7, o.blush ?? 0.55);
  if (o.hat) o.hat(k, hy);
  // écharpe (anneau autour du cou)
  if (o.scarf) scarfBand(k, 4, -82, 40 * Math.min(1, o.scarf * 1.4), 10, o.scarfCol, o.stripeCol, o.shards || 0, o.shardGlow ?? 1, t);
  // aileron avant
  k.shape(k.leaf(30, -80, Math.PI / 2 - 0.3 - fR, 50, 20, 12, 0.7), body, { angle: -1.2 });
  if (o.hold) o.hold(k);
  c.restore();
}
const flocon = (k, x, y, s, o = {}) => penguin(k, x, y, s, { id: 'flocon', ...o });

/* ---------- Mamie Banquise ---------- */
function mamie(k, x, y, s, o = {}) {
  if (HIDE_CAST) return;
  const c = k.ctx, t = o.t || 0;
  k.boil('mamie', t);
  const face = o.face ?? 1, body = '#4a5384';
  const bob = Math.sin(t * 1.8) * 1.2;
  k.shape(k.ellipse(x, y + 2, 52 * s, 9 * s, 18), '#1b2a5e', { opacity: 0.16, edge: false, tex: 0 });
  c.save(); c.translate(x, y); c.scale(s * face, s); c.translate(0, -bob);
  c.rotate(o.walking ? Math.sin(o.walk || 0) * 0.06 : 0);
  k.shape([[-30, -3], [-8, -7], [0, 1], [-32, 3]], PAL.orange, { tex: 0.5 });
  k.shape([[2, -3], [26, -7], [34, 1], [2, 3]], PAL.orange, { tex: 0.5 });
  const bp = k.ellipse(0, -68, 52, 68, 30, 0.02);
  k.shape(bp, body, { angle: -1.2 });
  k.shape(k.ellipse(8, -58, 35, 50, 26, 0.03), '#e9dfca', { fill: '#f6eedd', angle: -1.3 });
  // châle turquoise
  k.shape([[-50, -102], [0, -92], [50, -102], [30, -62], [0, -50], [-30, -62]], PAL.teal, { angle: 0.5 });
  k.clip([[-50, -102], [0, -92], [50, -102], [30, -62], [0, -50], [-30, -62]], true, () => {
    for (let i = 0; i < 4; i++) k.line([[-46 + i * 4, -96 + i * 10], [46 - i * 4, -96 + i * 10]], '#0f7564', 1.4, { passes: 1, alpha: 0.6 });
  });
  for (let i = 0; i < 5; i++) k.line([[-22 + i * 11, -55], [-23 + i * 11, -44]], PAL.teal, 2, { passes: 1, dash: false });
  // tricot : aiguilles + pelote
  const kn = o.knit ? Math.sin(t * 9) * 0.25 : 0;
  if (o.knit !== undefined && o.knit !== null) {
    k.dot(40, -10, 14, PAL.yellow, { tex: 0.7 });
    k.line([[34, -18], [20, -44], [8, -52]], PAL.yellow, 2, { passes: 1, dash: false });
    k.line([[-6, -40 + kn * 10], [34, -70 - kn * 10]], '#9c6b3e', 3, { passes: 1, dash: false });
    k.line([[-2, -70 - kn * 10], [38, -40 + kn * 10]], '#9c6b3e', 3, { passes: 1, dash: false });
    k.box(0, -62, 26, 14, PAL.purple, { seg: 2, tex: 0.6 });
  }
  // ailerons
  const wave = o.wave ? (0.9 + Math.sin(t * 8) * 0.35) : 0;
  k.shape(k.leaf(-40, -94, Math.PI / 2 + 0.3 + (o.armL || 0), 58, 24, 12, 0.7), body, { angle: -1.2 });
  // tête
  const hy = -126;
  k.shape(k.ellipse(4, hy, 40, 36, 28, 0.02), body, { angle: -1.1 });
  k.shape(k.ellipse(12, hy + 5, 28, 25, 24, 0.03), '#e9dfca', { fill: '#f6eedd', angle: -1 });
  // lunettes rondes
  for (const ex of [3, 25]) {
    if (o.happy) k.line([[ex - 5, hy - 1], [ex, hy - 5], [ex + 5, hy - 1]], INK, 2, { dash: false, passes: 2 });
    else k.dot(ex, hy - 2, 2.6, INK, { tex: 0, edge: false });
    k.line(k.ellipse(ex, hy - 2, 9, 9, 16, 0.01).concat([]), '#6b4b2a', 1.8, { passes: 1, dash: false, close: true });
  }
  k.line([[12, hy - 2], [16, hy - 2]], '#6b4b2a', 1.6, { passes: 1, dash: false });
  k.line([[6, hy + 12], [14, hy + 16], [22, hy + 12]], INK, 1.8, { passes: 1, dash: false });
  k.shape([[33, hy + 3], [50, hy + 8], [33, hy + 12]], PAL.orange, { smooth: false, tex: 0.5 });
  blush(k, -4, hy + 12, 10, 0.6); blush(k, 30, hy + 14, 7, 0.5);
  // bonnet violet à pompon
  const hat = [[-36, hy - 16], [-30, hy - 40], [0, hy - 52], [30, hy - 42], [44, hy - 16]];
  k.shape(hat.concat([[4, hy - 10]]), PAL.purple, { angle: 0.3 });
  k.box(-38, hy - 22, 84, 12, '#6d2fa8', { seg: 4, tex: 0.7 });
  k.dot(4 + Math.sin(t * 2) * 2, hy - 56, 11, PAL.yellow);
  k.shape(k.leaf(34, -92, Math.PI / 2 - 0.3 - (o.armR || 0) - wave, 54, 22, 12, 0.7), body, { angle: -1.2 });
  if (o.hold) o.hold(k);
  c.restore();
}

/* ---------- le Golem de givre ---------- */
function golem(k, x, y, s, o = {}) {
  const c = k.ctx, t = o.t || 0;
  k.boil('golem', t, 5);
  const ice = o.col || '#a9c0ec', mood = o.mood || 'sad', pose = o.pose || 'stand';
  const low = pose === 'sit' ? 70 : pose === 'kneel' ? 55 : 0;
  k.shape(k.ellipse(x, y + 4, 150 * s, 18 * s, 20), '#1b2a5e', { opacity: 0.2, edge: false, tex: 0 });
  c.save(); c.translate(x, y); c.scale(s * (o.face ?? 1), s);
  const breath = Math.sin(t * 1.3) * 3;
  // jambes
  if (pose === 'sit') {
    k.shape(k.ellipse(-30, -38, 80, 40, 20, 0.08), shade(ice, -0.12), { angle: -0.3 });
    k.shape(k.ellipse(70, -32, 74, 36, 20, 0.08), shade(ice, -0.06), { angle: -0.3 });
  } else if (pose === 'kneel') {
    k.shape(k.ellipse(-60, -45, 46, 48, 18, 0.08), shade(ice, -0.12), { angle: -0.3 });
    k.shape(k.ellipse(70, -28, 72, 32, 18, 0.08), shade(ice, -0.06), { angle: -0.3 });
  } else {
    k.shape(k.ellipse(-58, -55, 46, 58, 18, 0.08), shade(ice, -0.12), { angle: -0.3 });
    k.shape(k.ellipse(58, -55, 46, 58, 18, 0.08), shade(ice, -0.06), { angle: -0.3 });
  }
  c.translate(0, low - breath);
  // bras arrière
  const armL = o.armL ?? 0.25, armR = o.armR ?? 0.25;
  const arm = (sx, sy, ang, side) => {
    const ex = sx + Math.cos(ang) * 120, ey = sy + Math.sin(ang) * 120;
    k.shape(k.leaf(sx, sy, ang, 130, 74, 12, 0.5), shade(ice, -0.08), { angle: ang });
    k.shape(k.ellipse(ex, ey, 34, 30, 16, 0.12), shade(ice, 0.05), { angle: -0.5 });
  };
  arm(-118, -268, Math.PI / 2 + armL, -1);
  // torse
  const torso = [[-125, -100], [-140, -200], [-112, -298], [0, -322], [112, -298], [140, -200], [125, -100], [0, -86]];
  k.shape(torso, ice, { angle: -0.6, len: 18 });
  k.clip(torso, true, () => {
    for (let i = 0; i < 7; i++) {
      const fx = k.R(-120, 110), fy = k.R(-300, -110);
      k.shape([[fx, fy], [fx + k.R(30, 70), fy + k.R(-20, 10)], [fx + k.R(20, 60), fy + k.R(40, 80)], [fx - k.R(0, 20), fy + k.R(30, 60)]],
        k.rnd() < 0.5 ? '#d4e3fa' : '#8ba6dc', { smooth: false, opacity: 0.55, edge: false, tex: 0.5 });
    }
    k.line([[-60, -280], [-40, -230], [-55, -190]], '#ffffff', 2, { alpha: 0.6, passes: 1 });
    k.line([[70, -250], [50, -200], [64, -150]], '#ffffff', 2, { alpha: 0.6, passes: 1 });
  });
  // tête
  const hy = -372;
  const head = k.ellipse(0, hy, 74, 60, 24, 0.06);
  k.shape(head, shade(ice, 0.18), { angle: -0.6 });
  // couronne de pointes de glace (avec 3 emplacements d'éclats)
  const crown = o.crown ?? 3;
  [[-62, 0.6], [-34, 1], [0, 1.25], [34, 1], [62, 0.6]].forEach(([cx, hgt], i) => {
    const slot = i === 1 ? 0 : i === 2 ? 1 : i === 3 ? 2 : -1;
    const empty = slot >= 0 && slot >= crown;
    const h = (empty ? 12 : 44) * hgt;
    k.shape([[cx - 14, hy - 46], [cx, hy - 46 - h], [cx + 14, hy - 46]], slot >= 0 && !empty ? '#dff7ff' : shade(ice, 0.25), { smooth: false, tex: 0.5, edgeShade: -0.4 });
    if (slot >= 0 && !empty && (o.crownGlow ?? 0.4) > 0) k.glow(cx, hy - 46 - h * 0.5, 30, '#9fe8ff', o.crownGlow ?? 0.4);
  });
  // visage
  const eg = o.eyeCol || '#7ff7ff';
  for (const ex of [-27, 27]) {
    k.glow(ex, hy - 4, 34, eg, 0.6);
    if (o.closed) k.line([[ex - 12, hy - 2], [ex, hy + 3], [ex + 12, hy - 2]], '#2a4a8a', 3, { dash: false });
    else k.shape(k.ellipse(ex, hy - 4, 12, mood === 'angry' ? 7 : 10, 14), eg, { fill: '#e8ffff', tex: 0.3, edgeShade: -0.5 });
  }
  const bro = { sad: [[-42, hy - 18], [-14, hy - 26], [14, hy - 26], [42, hy - 18]], angry: [[-42, hy - 28], [-12, hy - 16], [12, hy - 16], [42, hy - 28]],
    soft: [[-42, hy - 22], [-14, hy - 26], [14, hy - 26], [42, hy - 22]], happy: [[-42, hy - 24], [-14, hy - 30], [14, hy - 30], [42, hy - 24]] }[mood];
  k.line([bro[0], bro[1]], '#3f5d9f', 5, { dash: false }); k.line([bro[2], bro[3]], '#3f5d9f', 5, { dash: false });
  const mouth = { sad: [[-22, hy + 30], [0, hy + 22], [22, hy + 30]], angry: [[-24, hy + 26], [-8, hy + 30], [8, hy + 26], [24, hy + 30]],
    soft: [[-16, hy + 26], [0, hy + 28], [16, hy + 26]], happy: [[-26, hy + 20], [0, hy + 34], [26, hy + 20]] }[mood];
  k.line(mouth, '#3f5d9f', 4, { dash: false });
  if (o.tear) { k.shape([[30, hy + 8 + o.tear * 40], [36, hy + 20 + o.tear * 40], [30, hy + 24 + o.tear * 40], [24, hy + 20 + o.tear * 40]], '#bfeefc', { tex: 0.3 }); }
  if (o.scarf) {
    scarfTail(k, -70, -312, 120 * o.scarf, 34, Math.PI / 2 + 0.25, t, 0.25);
    scarfBand(k, 0, -312, 110 * Math.min(1, o.scarf * 1.5), 22, PAL.yellow, PAL.purple, 0, 0, t);
  }
  arm(118, -268, Math.PI / 2 - armR, 1);
  c.restore();
}

/* ---------- le Yéti des Monts Givrés ---------- */
function yeti(k, x, y, s, o = {}) {
  const c = k.ctx, t = o.t || 0;
  k.boil('yeti', t);
  const mood = o.mood || 'calm', frozen = o.frozen || 0;
  k.shape(k.ellipse(x, y + 3, 100 * s, 12 * s, 18), '#1b2a5e', { opacity: 0.18, edge: false, tex: 0 });
  c.save(); c.translate(x, y); c.scale(s * (o.face ?? 1), s);
  c.translate(0, -Math.sin(t * 1.6) * 2);
  const fur = '#f2f4fa';
  k.shape(k.ellipse(-36, -14, 30, 16, 14), '#9aa6c4', { tex: 0.5 });
  k.shape(k.ellipse(36, -14, 30, 16, 14), '#9aa6c4', { tex: 0.5 });
  const armUp = o.raise ?? (o.hold ? 1 : 0);
  k.shape(k.leaf(-74, -150, Math.PI / 2 + 0.25, 110, 50, 12, 0.6), fur, { angle: 1.2, len: 10 });
  const bodyPts = k.ellipse(0, -112, 86, 106, 34, 0.08);
  k.shape(bodyPts, fur, { angle: 1.2, len: 10, edgeShade: -0.25 });
  // fourrure : petits traits sur le bord
  for (let i = 0; i < 70; i++) {
    const a = i / 70 * TAU, px = Math.cos(a) * 86, py = -112 + Math.sin(a) * 106;
    k.line([[px, py], [px + Math.cos(a) * k.R(6, 13), py + Math.sin(a) * k.R(6, 13)]], '#c6cfe6', 1.6, { passes: 1, dash: false });
  }
  // cornes
  k.shape([[-46, -196], [-62, -232], [-30, -204]], '#e9dcc2', { smooth: false, tex: 0.5 });
  k.shape([[46, -196], [62, -232], [30, -204]], '#e9dcc2', { smooth: false, tex: 0.5 });
  // visage bleu
  const fy = -150;
  k.shape(k.ellipse(6, fy, 46, 38, 24, 0.04), '#7f96cf', { angle: -0.8 });
  for (const ex of [-10, 24]) {
    k.dot(ex, fy - 8, 6.5, '#ffffff', { tex: 0, edgeShade: -0.5 });
    k.dot(ex + 1.5, fy - 7, 3.4, INK, { tex: 0, edge: false });
  }
  if (mood === 'angry') {
    k.line([[-22, fy - 26], [-2, fy - 16]], INK, 4, { dash: false }); k.line([[34, fy - 26], [14, fy - 16]], INK, 4, { dash: false });
    k.shape([[-16, fy + 14], [28, fy + 14], [24, fy + 26], [-12, fy + 26]], '#3b2a4a', { smooth: false, tex: 0.3 });
    for (let i = 0; i < 4; i++) k.shape([[-12 + i * 10, fy + 14], [-7 + i * 10, fy + 22], [-2 + i * 10, fy + 14]], '#ffffff', { smooth: false, tex: 0, edge: false });
  } else {
    k.line([[-20, fy - 22], [-2, fy - 24]], INK, 3, { dash: false }); k.line([[14, fy - 24], [32, fy - 22]], INK, 3, { dash: false });
    k.line([[-10, fy + 14], [6, fy + 24], [24, fy + 14]], INK, 3, { dash: false });
    k.shape(k.ellipse(-24, fy + 8, 8, 5, 12), PAL.pink, { opacity: 0.6, edge: false, tex: 0.3 });
    k.shape(k.ellipse(38, fy + 8, 8, 5, 12), PAL.pink, { opacity: 0.6, edge: false, tex: 0.3 });
  }
  k.shape([[0, fy + 2], [12, fy + 2], [6, fy + 9]], INK, { smooth: false, tex: 0 });
  // bras avant (levé s'il tend l'éclat)
  const aa = lerp(Math.PI / 2 - 0.3, -0.35, armUp);
  k.shape(k.leaf(66, -150, aa, 108, 50, 12, 0.6), fur, { angle: 1.2, len: 10 });
  if (o.hold) o.hold(k, 66 + Math.cos(aa) * 100, -150 + Math.sin(aa) * 100);
  if (frozen > 0) {
    c.globalAlpha = frozen * 0.45; k.shape(bodyPts, '#9fd6f5', { edge: false, tex: 0.4 }); c.globalAlpha = 1;
    for (let i = 0; i < 6; i++) { const a = -Math.PI * (0.15 + i * 0.14), px = Math.cos(a) * 88, py = -112 + Math.sin(a) * 104; k.shape([[px - 6, py], [px + Math.cos(a) * 26 * frozen, py + Math.sin(a) * 26 * frozen], [px + 6, py]], '#dff7ff', { smooth: false, tex: 0.3 }); }
  }
  c.restore();
}

/* ---------- bonshommes de neige ---------- */
function snowman(k, x, y, s, o = {}) {
  const c = k.ctx, t = o.t || 0;
  k.boil('snow' + (o.id || x), t);
  const mood = o.mood || 'grumpy', sn = '#f8f9fc';
  k.shape(k.ellipse(x, y + 3, 52 * s, 9 * s, 16), '#1b2a5e', { opacity: 0.16, edge: false, tex: 0 });
  c.save(); c.translate(x, y); c.scale(s * (o.face ?? 1), s);
  c.rotate((o.sway ?? 0) * Math.sin(t * 3 + x));
  const shadeCol = '#c9d3ee';
  const ball = (cy, r) => { const p = k.ellipse(0, cy, r, r * 0.95, 22, 0.04); k.shape(p, shadeCol, { fill: sn, angle: 0.8, tex: 0.6, edgeShade: -0.15 }); };
  ball(-46, 48); ball(-120, 36); ball(-176, 27);
  // bras en bois
  const crossed = mood === 'grumpy';
  if (crossed) {
    k.line([[-34, -126], [-6, -112], [24, -122]], '#7a4a24', 4, { dash: false });
    k.line([[34, -126], [6, -110], [-22, -120]], '#7a4a24', 4, { dash: false });
  } else {
    const wv = o.wave ? Math.sin(t * 8) * 10 : 0;
    k.line([[-32, -128], [-70, -150], [-80, -164 - wv]], '#7a4a24', 4, { dash: false });
    k.line([[32, -128], [70, -152], [84, -168 + wv]], '#7a4a24', 4, { dash: false });
  }
  for (let i = 0; i < 3; i++) k.dot(0, -134 + i * 16 + (i === 2 ? 24 : 0), 3.6, INK, { tex: 0, edge: false });
  // visage
  const hy = -178;
  for (const ex of [-9, 9]) k.dot(ex, hy - 4, 3.6, INK, { tex: 0, edge: false });
  if (mood === 'grumpy') {
    k.line([[-16, hy - 16], [-3, hy - 10]], INK, 3, { dash: false }); k.line([[16, hy - 16], [3, hy - 10]], INK, 3, { dash: false });
    [[-10, 14], [-4, 11], [4, 11], [10, 14]].forEach(([mx, my]) => k.dot(mx, hy + my, 2, INK, { tex: 0, edge: false }));
  } else {
    [[-11, 9], [-5, 13], [1, 14], [7, 13], [12, 9]].forEach(([mx, my]) => k.dot(mx, hy + my, 2, INK, { tex: 0, edge: false }));
    k.shape(k.ellipse(-16, hy + 4, 5, 3.5, 10), PAL.pink, { opacity: 0.6, edge: false, tex: 0.3 });
    k.shape(k.ellipse(18, hy + 4, 5, 3.5, 10), PAL.pink, { opacity: 0.6, edge: false, tex: 0.3 });
  }
  k.shape([[0, hy], [26, hy + 5], [0, hy + 8]], PAL.orange, { smooth: false, tex: 0.5 });
  if (o.hat) {
    k.box(-30, hy - 30, 60, 8, INK, { seg: 3, tex: 0.5 });
    k.box(-20, hy - 70, 40, 42, INK, { seg: 3, tex: 0.5 });
    k.box(-20, hy - 40, 40, 8, PAL.red, { seg: 3, tex: 0.5 });
    if (o.hatShard) shard(k, 0, hy - 84, 0.8, o.hatShard);
  } else if (o.bucket) {
    k.shape([[-18, hy - 22], [18, hy - 22], [13, hy - 46], [-13, hy - 46]], o.bucket, { smooth: false, tex: 0.6 });
  }
  if (o.scarfCol) k.shape(k.ellipse(0, -150, 30, 8, 16), o.scarfCol, { tex: 0.5 });
  c.restore();
}

/* ---------- la Grande Trieuse (une machine qui a une tête) ---------- */
function parcel(k, x, y, s, col, rot = 0) {
  const c = k.ctx;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  k.box(-14, -12, 28, 24, col, { seg: 2, tex: 0.5 });
  k.box(-3, -12, 6, 24, PAL.yellow === col ? PAL.red : PAL.yellow, { seg: 1, tex: 0, edge: false, wob: 0.4 });
  k.box(-14, -3, 28, 6, PAL.yellow === col ? PAL.red : PAL.yellow, { seg: 1, tex: 0, edge: false, wob: 0.4 });
  c.restore();
}
function gear(k, x, y, r, rot, col) {
  const pts = [], n = 10;
  for (let i = 0; i < n * 4; i++) {
    const a = rot + i / (n * 4) * TAU, rr = (i % 4 < 2) ? r : r * 0.78;
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
  }
  k.shape(pts, col, { smooth: false, tex: 0.6 });
  k.dot(x, y, r * 0.3, shade(col, -0.3), { tex: 0 });
}
const PARCEL_COLS = [PAL.red, PAL.blue, PAL.teal, PAL.orange, PAL.pink, PAL.yellow];
function trieuse(k, x, y, s, o = {}) {
  const c = k.ctx, t = o.t || 0, hw = o.haywire || 0;
  k.boil('trieuse', t);
  c.save();
  const shx = hw * (noise1(t * 9) - 0.5) * 12, shy = hw * (noise1(t * 11 + 5) - 0.5) * 8;
  c.translate(x + shx, y + shy); c.scale(s, s); c.rotate(hw * (noise1(t * 4 + 9) - 0.5) * 0.06);
  // tapis roulants
  for (const side of [-1, 1]) {
    const bx = side * 150;
    k.box(side < 0 ? bx - 200 : bx, -70, 200, 18, '#3a3f5c', { seg: 4, tex: 0.5 });
    for (let i = 0; i < 6; i++) k.dot((side < 0 ? bx - 190 : bx + 10) + i * 36, -52, 7, '#8a90b0', { tex: 0 });
    if (hw < 0.5) for (let i = 0; i < 3; i++) {
      const u = ((t * 0.25 + i / 3) % 1), px = side < 0 ? bx - u * 200 : bx + u * 200;
      parcel(k, px, -84, 0.9, PARCEL_COLS[(i + (side > 0 ? 3 : 0)) % 6]);
    }
  }
  // corps
  const body = k.rect(-150, -280, 300, 230, 6);
  k.shape(body, PAL.purple, { smooth: true, angle: -1.2 });
  k.box(-120, -230, 240, 150, PAL.yellow, { seg: 4, angle: -1.1 });
  // trémie
  k.shape([[-80, -262], [80, -262], [122, -318], [-122, -318]], PAL.teal, { smooth: false });
  k.shape([[-134, -332], [134, -332], [124, -314], [-124, -314]], '#127a68', { smooth: false });
  // cheminée + fumée
  k.box(84, -404, 30, 140, '#3a3f5c', { seg: 3 });
  k.box(78, -410, 42, 12, '#b8902a', { seg: 2 });
  for (let i = 0; i < 4; i++) {
    const u = (t * 0.45 + i / 4) % 1, r = 10 + u * 22;
    if (o.heart && i % 2 === 0) heart(k, 97 + Math.sin(u * 6 + i) * 10, -430 - u * 130, r * 0.9, '#f6c1d0', 1 - u);
    else k.shape(k.ellipse(97 + Math.sin(u * 6 + i) * 10 + hw * (i - 2) * 8, -430 - u * 130, r, r * 0.85, 14), hw > 0.5 ? '#7b7f99' : '#eef0f6', { opacity: 1 - u, tex: 0.5, edgeShade: -0.15 });
  }
  // yeux-cadrans
  for (const [ex, ph] of [[-55, 0], [55, 2]]) {
    k.dot(ex, -175, 36, '#fbf8f1', { tex: 0.4, edgeShade: -0.5 });
    const ang = hw > 0.3 ? t * (7 + ph) : -Math.PI / 2 + (o.calm ? 0 : Math.sin(t * 2 + ph) * 0.3);
    k.line([[ex, -175], [ex + Math.cos(ang) * 26, -175 + Math.sin(ang) * 26]], PAL.red, 3.5, { dash: false });
    k.dot(ex, -175, 5, INK, { tex: 0, edge: false });
  }
  // bouche : une grille d'aération
  for (let i = 0; i < 5; i++) k.line([[-40 + i * 20, hw > 0.3 ? -118 : -112 + Math.abs(i - 2) * 3], [-40 + i * 20, -100]], INK, 3, { dash: false, passes: 1 });
  // engrenages
  gear(k, -150, -160, 40, t * (0.8 + hw * 6), '#9c6b3e');
  gear(k, 150, -200, 32, -t * (1 + hw * 7), '#9c6b3e');
  // gyrophare
  const blink = hw > 0.3 && Math.sin(t * 14) > 0;
  if (blink) k.glow(-100, -350, 80, '#ff4a3a', 0.6);
  k.dot(-100, -344, 14, blink ? '#ff5a4a' : '#9c2a20', { tex: 0.3 });
  // colis qui s'envolent
  if (hw > 0) for (let i = 0; i < 9; i++) {
    const u = ((t * 0.7 + i * 0.37) % 1), dir = i % 2 ? 1 : -1, sp = 120 + (i * 53) % 220;
    const px = dir * u * sp * 1.8, py = -330 - Math.sin(u * Math.PI) * (180 + (i * 37) % 120) + u * 260;
    c.globalAlpha = hw; parcel(k, px, py, 0.9, PARCEL_COLS[i % 6], u * 8 * dir); c.globalAlpha = 1;
  }
  c.restore();
}
function heart(k, x, y, r, col, a = 1) {
  const pts = [];
  for (let i = 0; i < 24; i++) { const th = i / 24 * TAU; pts.push([x + r * 0.06 * 16 * Math.pow(Math.sin(th), 3), y - r * 0.06 * (13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th))]); }
  k.shape(pts, col, { opacity: a, tex: 0.4 });
}

/* ---------- décors réutilisables ---------- */
function igloo(k, x, y, s, warm = 1) {
  const c = k.ctx;
  c.save(); c.translate(x, y); c.scale(s, s);
  const dome = []; for (let i = 0; i <= 24; i++) { const a = Math.PI + i / 24 * Math.PI; dome.push([Math.cos(a) * 170, Math.sin(a) * 135]); }
  dome.push([170, 6], [-170, 6]);
  k.shape(dome, '#d7e0f4', { fill: '#f7f9fd', angle: 0.9, tex: 0.8 });
  k.clip(dome, true, () => {
    for (let r = 0; r < 5; r++) {
      const yy = -20 - r * 27, half = Math.sqrt(Math.max(0, 1 - Math.pow(yy / 135, 2))) * 170;
      k.line(k.seg(-half, yy, half, yy, 8), '#b9c6e6', 2, { alpha: 0.7 });
      for (let j = 0; j < 7 - r; j++) { const bx = -half + (j + (r % 2) * 0.5) * (2 * half / (7 - r)); k.line([[bx, yy], [bx, yy + 27]], '#b9c6e6', 1.8, { alpha: 0.6, passes: 1 }); }
    }
    k.shape(k.ellipse(70, -40, 120, 110, 20), '#8f9fd0', { opacity: 0.25, edge: false, tex: 0.3 });
  });
  // tunnel d'entrée
  const tun = []; for (let i = 0; i <= 12; i++) { const a = Math.PI + i / 12 * Math.PI; tun.push([90 + Math.cos(a) * 62, 4 + Math.sin(a) * 62]); }
  k.shape(tun, '#d7e0f4', { fill: '#f7f9fd', angle: 0.9 });
  if (warm > 0) k.glow(90, -20, 90, '#ffcf6a', 0.55 * warm);
  const door = []; for (let i = 0; i <= 12; i++) { const a = Math.PI + i / 12 * Math.PI; door.push([90 + Math.cos(a) * 34, 6 + Math.sin(a) * 40]); }
  k.shape(door, warm > 0 ? '#f2a63c' : '#4a4f74', { fill: warm > 0 ? '#ffd27a' : '#3a3f5c', tex: 0.5 });
  c.restore();
}
function tree(k, x, y, h, o = {}) {
  const c = k.ctx, t = o.t || 0, lit = o.lit ?? 0;
  k.box(x - h * 0.04, y - h * 0.12, h * 0.08, h * 0.13, '#6d4530', { seg: 2 });
  const tiers = 5, bulbs = [];
  for (let i = 0; i < tiers; i++) {
    const tb = y - h * 0.1 - i * h * 0.16, tw = h * 0.62 * (1 - i * 0.17), th = h * 0.3;
    k.shape([[x, tb - th], [x + tw * 0.5, tb], [x + tw * 0.25, tb + h * 0.025], [x, tb], [x - tw * 0.25, tb + h * 0.025], [x - tw * 0.5, tb]],
      o.col || '#1f7a64', { smooth: false, angle: -1.2, wob: 1.5 });
    k.shape([[x - tw * 0.45, tb - 2], [x - tw * 0.2, tb - 8], [x + tw * 0.2, tb - 6], [x + tw * 0.45, tb - 2], [x + tw * 0.3, tb + 4], [x - tw * 0.3, tb + 4]], '#e3e8f4', { fill: PAL.snow, tex: 0.3, opacity: o.snow ?? 1 });
    // guirlande : une courbe le long du rang
    const gp = []; for (let j = 0; j <= 8; j++) { const u = j / 8; gp.push([x - tw * 0.42 + tw * 0.84 * u, tb - th * 0.35 + Math.sin(u * Math.PI) * th * 0.18]); }
    k.line(gp, '#b8902a', 1.4, { passes: 1, alpha: 0.7 });
    gp.forEach((q, j) => { if (j % 2 === 1) bulbs.push(q); });
  }
  const cols = [PAL.red, PAL.gold, '#7ff7ff', PAL.pink, '#ffffff'];
  bulbs.forEach((q, i) => {
    const on = lit * bulbs.length > i;
    const tw = on ? 0.75 + 0.25 * Math.sin(t * 5 + i * 1.7) : 0;
    const col = cols[i % cols.length];
    if (on) k.glow(q[0], q[1], 16, col, 0.5 * tw);
    k.dot(q[0], q[1], 4.2, on ? col : '#59606f', { tex: 0, edgeAlpha: 0.3 });
  });
  if (o.noStar) return;
  // étoile
  const sOn = lit >= 1 ? 1 : 0;
  if (sOn) k.glow(x, y - h * 0.1 - 4 * h * 0.16 - h * 0.3, 60, '#ffe58a', 0.6);
  k.star(x, y - h * 0.1 - 4 * h * 0.16 - h * 0.3 - 4, h * 0.05, sOn ? PAL.gold : '#9a9ab0', { tex: 0.4 });
}
function pine(k, x, by, h, col = '#1f7a64', snow = 1) {
  k.box(x - h * 0.03, by - h * 0.2, h * 0.06, h * 0.22, '#6d4530', { tex: 0.6, seg: 2 });
  for (let i = 0; i < 4; i++) {
    const tb = by - h * 0.12 - i * h * 0.2, tw = h * 0.5 * (1 - i * 0.2), th = h * 0.36, apex = [x + k.R(-2, 2), tb - th];
    k.shape([apex, [x + tw * 0.5, tb], [x + tw * 0.25, tb + h * 0.03], [x, tb], [x - tw * 0.25, tb + h * 0.03], [x - tw * 0.5, tb]], col, { smooth: false, angle: -1.2, wob: 1.5 });
    if (snow) {
      const sy = tb - th * 0.5, s = [[apex[0], apex[1] - 2], [x + tw * 0.25, sy]];
      for (let j = 1; j < 6; j++) s.push([x + tw * 0.25 - tw * 0.5 * j / 6, sy + (j % 2 ? k.R(5, 12) : k.R(-4, 0))]);
      s.push([x - tw * 0.25, sy]);
      k.shape(s, '#e3e8f4', { fill: PAL.snow, tex: 0.5, edgeShade: -0.15 });
    }
  }
}
function house(k, x, y, w, h, wall, roof, lit = 1) {
  k.box(x, y - h, w, h, wall, { seg: 3, angle: -1.3 });
  k.shape([[x - 10, y - h + 2], [x + w / 2, y - h - w * 0.55], [x + w + 10, y - h + 2]], roof, { smooth: false });
  k.shape([[x - 12, y - h + 2], [x + w / 2, y - h - w * 0.55 - 4], [x + w + 12, y - h + 2], [x + w / 2, y - h - w * 0.55 + 10]], '#e3e8f4', { fill: PAL.snow, smooth: false, tex: 0.4 });
  const wc = lit ? '#ffd75e' : '#4a4f74';
  if (lit) k.glow(x + w * 0.3, y - h * 0.55, w * 0.5, '#ffcf6a', 0.4 * lit);
  k.box(x + w * 0.18, y - h * 0.7, w * 0.24, h * 0.28, wc, { seg: 2, tex: 0.3 });
  k.box(x + w * 0.58, y - h * 0.5, w * 0.24, h * 0.5, '#6d4530', { seg: 2, tex: 0.4 });
}
function envelope(k, x, y, s, rot = 0, open = 0) {
  const c = k.ctx;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  k.box(-60, -38, 120, 76, '#f3e6c8', { seg: 3, angle: 0.3 });
  k.line([[-60, -38], [0, open > 0 ? -38 - open * 40 : 6], [60, -38]], '#b89a64', 2, { smooth: false, dash: false });
  k.line([[-60, 38], [-8, 0]], '#c9ad78', 1.5, { passes: 1, dash: false });
  k.line([[60, 38], [8, 0]], '#c9ad78', 1.5, { passes: 1, dash: false });
  k.dot(0, 4, 11, PAL.red, { tex: 0.4 });
  k.star(0, 4, 6, '#f9c4b8', { tex: 0, edge: false });
  c.restore();
}

export { Kit, PAL, STYLE, STYLE_DEFAULT, TAU, clamp, lerp, EASE, mulberry, hashStr, h2, noise1, noise2, rgba, shade, mixHex, shadesOf, paperLabel, penguin, flocon, mamie, golem, yeti, snowman, trieuse, parcel, gear, heart, igloo, tree, pine, house, envelope, shard, scarfTail, scarfBand, blush };
