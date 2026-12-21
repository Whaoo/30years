/* Sous la banquise — 6a. le carillon englouti : des arches de pierre de taille en ruine, montées bloc par bloc, et leurs grandes cloches
   de bronze vert-de-grisé dont le battant luit. Tout est calculé ici (aucun modèle ni texture importés).
   Chaque cloche est une vraie source de lumière (AB.LUM) : elle éclaire la pierre et le fond sous son bord, et l'eau autour d'elle. */
(function () {
  'use strict';
  const T = window.THREE, AB = window.AB, L = AB.lerp;

  /* ----- un bloc de pierre : boîte aux arêtes adoucies et ébréchées, posée dans le monde par map(p, n) (droit pour les murs, courbe pour les claveaux) ----- */
  function block(B, h, map, o) {
    const r = Math.min(o.r, h[0] * 0.45, h[1] * 0.45, h[2] * 0.45), base = B.pos.length / 3, ti = o.tint, q = [0, 0, 0], n = [0, 0, 0];
    const g = (i, hh) => (i === 0 ? -hh : i === 3 ? hh : i === 1 ? -(hh - r) : hh - r);
    let vi = 0;
    for (let a = 0; a < 3; a++) for (let s = -1; s <= 1; s += 2) {
      const b = (a + 1) % 3, c = (a + 2) % 3, f0 = base + vi;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++, vi++) {
        q[a] = s * h[a]; q[b] = g(i, h[b]); q[c] = g(j, h[c]);
        let m = 0;
        for (let k = 0; k < 3; k++) { const inn = h[k] - r, cl = Math.max(-inn, Math.min(inn, q[k])); n[k] = q[k] - cl; m += n[k] * n[k]; q[k] = cl; }
        m = Math.sqrt(m) || 1; for (let k = 0; k < 3; k++) { n[k] /= m; q[k] += n[k] * r; }
        const edge = i === 0 || i === 3 || j === 0 || j === 3, u = q[b] / 3.4 + o.uo, v = q[c] / 3.4 + o.vo;
        map(q, n);
        const nz = AB.noise3(q[0] * 1.3 + o.seed, q[1] * 1.3, q[2] * 1.3), dsp = edge ? o.chip * (0.2 + nz) : o.chip * 0.4 * (nz - 0.5);
        q[0] -= n[0] * dsp; q[1] -= n[1] * dsp; q[2] -= n[2] * dsp;
        B.pos.push(q[0], q[1], q[2]); B.nor.push(n[0], n[1], n[2]); B.uv.push(u, v);
        // teinte du bloc, joints sombres, pied dans l'ombre, dépôt clair sur le dessus
        const k = (edge ? 0.34 : 1) * (0.5 + 0.5 * AB.smooth(0, 3.5, q[1] - o.y0)), up = Math.max(0, n[1]), sed = up * up * o.sed * (0.5 + nz);
        B.col.push(L(ti[0] * k, 0.60, sed), L(ti[1] * k, 0.62, sed), L(ti[2] * k, 0.56, sed));
      }
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
        const p0 = f0 + j * 4 + i, p1 = p0 + 1, p2 = p0 + 4, p3 = p0 + 5;
        if (s > 0) B.idx.push(p0, p1, p3, p0, p3, p2); else B.idx.push(p0, p3, p1, p0, p2, p3);
      }
    }
  }
  function toGeo(B) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(B.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(B.nor, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(B.uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(B.col, 3));
    g.setIndex(B.idx); g.computeBoundingSphere(); return g;
  }

  /* ----- les matières ----- */
  function stoneMaterial(hi) {
    const S = hi ? 512 : 256, r = AB.rng(77);
    const alb = AB.tex(AB.canvas(S, S, (g) => {
      const im = g.createImageData(S, S), d = im.data;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = x / S, v = y / S, a = AB.fbm(u * 5 + 3, v * 5 + 9, 5), b = AB.fbm(u * 19 + 40, v * 19 + 7, 3), st = AB.smooth(0.52, 0.72, AB.fbm(u * 2.4 + 70, v * 2.4 + 20, 4));
        let k = 150 + a * 70 + b * 40 + (r() - 0.5) * 26; k *= 1 - 0.45 * st;                 // taches sombres (algues mortes, suie des fonds)
        const i = (y * S + x) * 4; d[i] = k * (1.0 - 0.06 * st); d[i + 1] = k * (0.99 + 0.03 * st); d[i + 2] = k * 0.95; d[i + 3] = 255;
      }
      g.putImageData(im, 0, 0);
    }), { aniso: 8 });
    const nor = AB.tex(AB.normalMap(S, (u, v) => {
      const pit = AB.fbm(u * 26 + 5, v * 26 + 2, 4), big = AB.fbm(u * 6 + 11, v * 6 + 31, 3), tool = Math.sin((u * 0.8 + v + big * 0.12) * 150) * 0.5 + 0.5;       // piqûres + traces d'outil en biais
      return big * 1.1 + Math.min(pit, 0.55) * 1.5 + tool * 0.035;
    }, 5.5), { data: true, aniso: 8 });
    alb.wrapS = alb.wrapT = nor.wrapS = nor.wrapT = T.MirroredRepeatWrapping;
    return new T.MeshStandardMaterial({ vertexColors: true, map: alb, normalMap: nor, normalScale: new T.Vector2(1.1, 1.1), roughness: 0.9, metalness: 0 });
  }

  // la robe de la cloche : u = le tour, v = du bord (0) à la tête (1)
  function bellTextures(hi) {
    const W = hi ? 1024 : 512, H = W / 2, k = W / 1024;
    const draw = (g, core, glow, blur) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.strokeStyle = g.fillStyle = core; g.lineCap = 'round'; if (blur) { g.shadowColor = glow; g.shadowBlur = blur * k; }
      const line = (v, lw) => { g.lineWidth = lw * k; g.beginPath(); g.moveTo(0, v * H); g.lineTo(W, v * H); g.stroke(); };
      line(0.612, 1.3); line(0.682, 1.3);
      const N = 12, cy = 0.647 * H, R = 15 * k;
      for (let i = 0; i < N; i++) {                                // frise : douze flocons fins, une petite étoile entre chacun
        const cx = ((i + 0.5) / N) * W; g.save(); g.translate(cx, cy); g.scale(0.78, 1); g.lineWidth = 1.5 * k;
        for (let b = 0; b < 6; b++) {
          const a = (b / 6) * 6.2832 + 0.5236, x = Math.cos(a), y = Math.sin(a); g.beginPath(); g.moveTo(0, 0); g.lineTo(x * R, y * R); g.stroke();
          for (const s of [0.45, 0.72]) for (const d of [-1, 1]) { g.beginPath(); g.moveTo(x * R * s, y * R * s); g.lineTo(x * R * s + Math.cos(a + d) * R * 0.27, y * R * s + Math.sin(a + d) * R * 0.27); g.stroke(); }
        }
        g.restore();
        const sx = (i / N) * W; g.save(); g.translate(sx, cy); g.scale(0.78, 1); g.beginPath(); g.moveTo(0, -5 * k); g.lineTo(2 * k, 0); g.lineTo(0, 5 * k); g.lineTo(-2 * k, 0); g.closePath(); g.fill(); g.restore();
      }
      g.lineWidth = 1.3 * k;
      for (let i = 0; i < 48; i++) {                               // pendentifs sous la frise, un long, un court
        const x = ((i + 0.5) / 48) * W, l = (i % 2 ? 0.030 : 0.052) * H; g.beginPath(); g.moveTo(x, 0.600 * H); g.lineTo(x, 0.600 * H - l); g.stroke(); g.beginPath(); g.arc(x, 0.600 * H - l - 3 * k, 1.7 * k, 0, 7); g.fill();
      }
      for (let i = 0; i < 64; i++) { g.beginPath(); g.arc(((i + 0.5) / 64) * W, 0.200 * H, 1.6 * k, 0, 7); g.fill(); }     // rang de perles au-dessus de la pince
    };
    const orn = AB.canvas(W, H, (g) => draw(g, '#fff', null, 0)), od = orn.getContext('2d').getImageData(0, 0, W, H).data;
    const emi = AB.tex(AB.canvas(W, H, (g) => draw(g, '#fff0cf', '#ff8a24', 7)), { aniso: 8 }); emi.flipY = false;
    const f3 = (x, y, z) => (AB.noise3(x, y, z) * 0.5 + AB.noise3(x * 2.03 + 9, y * 2.03 + 4, z * 2.03 + 7) * 0.25 + AB.noise3(x * 4.1 + 3, y * 4.1 + 8, z * 4.1 + 1) * 0.125) / 0.875;
    const Hh = new Float32Array(W * H), ca = AB.canvas(W, H, () => {}), co = AB.canvas(W, H, () => {}), ga = ca.getContext('2d'), go = co.getContext('2d');
    const ia = ga.createImageData(W, H), io = go.createImageData(W, H), da = ia.data, dor = io.data, r = AB.rng(31);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H, cx = Math.cos(u * 6.2832) * 2.3, cz = Math.sin(u * 6.2832) * 2.3, i = (y * W + x) * 4, o = od[i] / 255;
      const n1 = f3(cx * 1.2 + 5, v * 1.7, cz * 1.2 + 2), n2 = f3(cx * 4.5 + 20, v * 12, cz * 4.5 + 3), st = AB.noise3(cx * 7 + 40, v * 0.9 + 3, cz * 7 + 11), sp = AB.noise3(cx * 22 + 7, v * 60, cz * 22 + 5);
      // le vert-de-gris : par plaques, en coulures, davantage vers la tête (où le dépôt se pose) et dans le creux de la pince
      let p = AB.smooth(0.36, 0.64, 0.52 * n1 + 0.26 * st + 0.22 * n2 + 0.16 * AB.smooth(0.72, 1.0, v) + 0.08 * AB.smooth(0.2, 0.05, v) - 0.10 * o);
      const crust = AB.smooth(0.62, 0.80, 0.5 * n2 + 0.5 * sp + 0.25 * AB.smooth(0.78, 1.0, v) - 0.1);      // croûte claire : balanes, vers tubicoles
      const bz = 0.80 + 0.45 * n2, pt = n2 * 0.9 + sp * 0.2;
      let cr = L(124 * bz, L(52, 150, pt), p), cg = L(88 * bz, L(118, 198, pt), p), cb = L(50 * bz, L(104, 176, pt), p);
      cr = L(cr, 176, crust); cg = L(cg, 178, crust); cb = L(cb, 160, crust); const dk = 1 - 0.35 * AB.smooth(0.55, 0.8, st) * (1 - p);
      da[i] = cr * dk + (r() - 0.5) * 8; da[i + 1] = cg * dk + (r() - 0.5) * 8; da[i + 2] = cb * dk + (r() - 0.5) * 8; da[i + 3] = 255;
      dor[i] = 255; dor[i + 1] = 255 * L(L(0.36 + 0.22 * n2, 0.92, p), 0.95, crust); dor[i + 2] = 255 * L(L(0.72, 0.06, p), 0.0, crust); dor[i + 3] = 255;
      Hh[y * W + x] = o * 0.55 + p * 0.22 * (0.4 + n2) + crust * 0.5 * sp + sp * 0.10;
    }
    ga.putImageData(ia, 0, 0); go.putImageData(io, 0, 0);
    const cn = AB.canvas(W, H, (g) => {
      const im = g.createImageData(W, H), d = im.data, S = 4.2;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const l = Hh[y * W + ((x + W - 1) % W)], rr = Hh[y * W + ((x + 1) % W)], up = Hh[Math.max(0, y - 1) * W + x], b = Hh[Math.min(H - 1, y + 1) * W + x];
        const nx = (l - rr) * S, ny = (up - b) * S, m = Math.hypot(nx, ny, 1), i = (y * W + x) * 4;
        d[i] = (nx / m * 0.5 + 0.5) * 255; d[i + 1] = (ny / m * 0.5 + 0.5) * 255; d[i + 2] = (1 / m * 0.5 + 0.5) * 255; d[i + 3] = 255;
      }
      g.putImageData(im, 0, 0);
    });
    const alb = AB.tex(ca, { aniso: 8 }), orm = AB.tex(co, { data: true, aniso: 8 }), nor = AB.tex(cn, { data: true, aniso: 8 });
    alb.flipY = orm.flipY = nor.flipY = false;
    return { alb, orm, nor, emi };
  }

  /* ----- la cloche (hauteur 1 de la pince à la tête, bord en y = 0) : robe épaisse, filets, anses ; l'intérieur à part ----- */
  function bellGeometry() {
    const spline = (pts) => new T.SplineCurve(pts.map((p) => new T.Vector2(p[0], p[1]))).getPoints(400);
    const rOf = (S, y) => { let i = 1; while (i < S.length - 1 && S[i].y < y) i++; const a = S[i - 1], b = S[i]; return a.x + (b.x - a.x) * AB.clamp((y - a.y) / Math.max(1e-5, b.y - a.y), 0, 1); };
    const out = spline([[0.632, 0.012], [0.628, 0.035], [0.605, 0.075], [0.560, 0.125], [0.505, 0.19], [0.455, 0.28], [0.415, 0.38], [0.385, 0.50], [0.362, 0.62], [0.345, 0.72], [0.335, 0.79], [0.325, 0.84], [0.300, 0.885], [0.255, 0.92], [0.19, 0.945], [0.10, 0.957], [0.0, 0.96]]);
    const inn = spline([[0.552, 0.0], [0.545, 0.03], [0.50, 0.09], [0.455, 0.16], [0.41, 0.26], [0.375, 0.37], [0.35, 0.50], [0.33, 0.62], [0.312, 0.74], [0.29, 0.83], [0.24, 0.89], [0.15, 0.915], [0.0, 0.92]]);
    const wires = [0.150, 0.172, 0.60, 0.69, 0.835, 0.855].map((v) => v * 0.96), ys = [];
    for (let i = 0; i <= 46; i++) ys.push(0.012 + (0.96 - 0.012) * Math.pow(i / 46, 0.92));
    for (const w of wires) for (const d of [-0.011, 0, 0.011]) ys.push(w + d);
    ys.sort((a, b) => a - b);
    const prof = [new T.Vector2(0.552, 0.002), new T.Vector2(0.578, -0.010), new T.Vector2(0.612, -0.008)];      // la lèvre, sous le bord
    for (const y of ys) { let rr = rOf(out, y); for (const w of wires) { const d = (y - w) / 0.0058; rr += 0.0085 * Math.exp(-d * d); } prof.push(new T.Vector2(Math.max(rr, 0.0001), y)); }
    const robe = new T.LatheGeometry(prof, 56), uv = robe.attributes.uv, pp = robe.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setY(i, AB.clamp(pp.getY(i) / 0.96, 0, 1));
    const parts = [robe], cuv = (g) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * 0.3 + 0.1, 0.975); return g; };
    parts.push(cuv(new T.CylinderGeometry(0.105, 0.125, 0.07, 20).translate(0, 0.985, 0)));
    for (let k = 0; k < 4; k++) parts.push(cuv(new T.TorusGeometry(0.088, 0.027, 8, 18, Math.PI).rotateY((k * Math.PI) / 4).translate(0, 1.012, 0)));     // les anses
    const outer = AB.merge(parts.map((g) => (g.index ? g : g.toNonIndexed())));
    // l'intérieur : éclairé par le battant, peint une fois (plus clair près de la boule)
    const ip = []; for (let i = 0; i <= 22; i++) { const y = 0.92 * Math.pow(i / 22, 0.9); ip.push(new T.Vector2(Math.max(rOf(inn, y), 0.0001), y)); }
    const inner = new T.LatheGeometry(ip, 36), q = inner.attributes.position, col = new Float32Array(q.count * 3);
    for (let i = 0; i < q.count; i++) {
      const x = q.getX(i), y = q.getY(i), z = q.getZ(i), rr = Math.hypot(x, z), d2 = rr * rr + (y - 0.13) * (y - 0.13), e = 0.13 / (d2 + 0.05) * (0.7 + 0.6 * AB.noise3(x * 9, y * 9, z * 9)) * (1 - 0.72 * AB.smooth(0.25, 0.92, y));
      col[i * 3] = 1.0 * e; col[i * 3 + 1] = 0.56 * e; col[i * 3 + 2] = 0.22 * e;
    }
    inner.setAttribute('color', new T.BufferAttribute(col, 3));
    return { outer, inner, top: 1.10 };
  }

  AB.buildCarillon = function (E, Wd, rnd) {
    const scene = E.scene, M = AB.MAP, hi = AB.quality === 'haut';
    const stone = stoneMaterial(hi), BT = bellTextures(hi), BG = bellGeometry();
    const bellMat = new T.MeshStandardMaterial({ map: BT.alb, normalMap: BT.nor, normalScale: new T.Vector2(1.3, 1.3), roughnessMap: BT.orm, metalnessMap: BT.orm, roughness: 1, metalness: 1,
      emissive: new T.Color(1.0, 0.74, 0.40), emissiveMap: BT.emi, emissiveIntensity: 3.4, side: T.DoubleSide });
    const warm = (m) => { m.defines = { AB_WARM: 1 }; return m; }, innerMat = warm(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
    const ballMat = warm(new T.MeshBasicMaterial({ color: new T.Color(7.5, 5.0, 2.3) })), ironMat = new T.MeshStandardMaterial({ color: 0x15130f, roughness: 0.7, metalness: 0.5 });
    const woodMat = new T.MeshStandardMaterial({ color: 0x241a12, roughness: 0.85, map: stone.map, normalMap: stone.normalMap });
    const B = { pos: [], nor: [], uv: [], col: [], idx: [] }, beams = [], cables = [], bulbs = [];
    Wd.bells = []; Wd.piers = [];
    const NB = 11, HS = [15, 17, 20, 23, 27, 42, 25, 21, 18, 17, 15];
    for (let i = 0; i < NB; i++) {
      // une allée qui descend le canyon : les arches bordent le passage, tournées vers qui arrive d'en haut, de plus en plus hautes
      // jusqu'à la grande arche, plantée au milieu ; les dernières s'enfoncent derrière elle
      const big = i === 5, zc = 244 + i * 15 + (big ? 2 : (rnd() - 0.5) * 5), side = i % 2 ? 1 : -1, H = HS[i] * (big ? 1 : 0.92 + rnd() * 0.18);
      const tx = (M.canyon(zc + 4) - M.canyon(zc - 4)) / 8, tl = Math.hypot(tx, 1), ux = tx / tl, uz = 1 / tl, off = big ? 0 : side * (H * 0.42 + 9 + rnd() * 5);
      const x = M.canyon(zc) + uz * off, z = zc - ux * off, ang = big ? 0 : side * (0.5 + rnd() * 0.3), nxw = -(ux * Math.cos(ang) + uz * Math.sin(ang)), nzw = -(uz * Math.cos(ang) - ux * Math.sin(ang));
      const ry = Math.atan2(nxw, nzw), cs = Math.cos(ry), sn = Math.sin(ry), wq = H * 0.3525;
      // posée sur le plus haut des trois appuis : sur la pente, le pilier d'aval descend plus bas que l'autre
      const y = Math.max(AB.groundY(x, z), AB.groundY(x + wq * cs, z - wq * sn), AB.groundY(x - wq * cs, z + wq * sn)) - 1.0;
      const world = (q, n) => { const px = q[0] * cs + q[2] * sn, pz = -q[0] * sn + q[2] * cs; q[0] = px + x; q[1] += y; q[2] = pz + z; const nx = n[0] * cs + n[2] * sn, nz = -n[0] * sn + n[2] * cs; n[0] = nx; n[2] = nz; };
      const w = H * 0.30, tp = H * 0.105, dz = H * 0.13, hs = H * 0.48, Ri = 2 * w, tv = tp * 0.78, ch = AB.clamp(H * 0.036, 0.6, 1.35), rr = ch * 0.085, chip = ch * 0.055;
      const tone = 0.40 + rnd() * 0.10, opt = (y0) => { const t = tone * (0.72 + rnd() * 0.5), wm = (rnd() - 0.5) * 0.05; return { tint: [t * (1 + wm), t * 1.02, t * (1.04 - wm)], r: rr, chip, seed: i * 13 + rnd() * 50, uo: rnd() * 8, vo: rnd() * 8, sed: 0.75, y0 }; };
      const straight = (cx, cy, cz) => (q, n) => { q[0] += cx; q[1] += cy; q[2] += cz; world(q, n); };
      // les deux piliers : des assises, un bloc entier puis deux demi-blocs, jusqu'à l'imposte
      for (const sd of [-1, 1]) {
        const pxl = sd * (w + tp / 2), gx = pxl * cs + x, gz = -pxl * sn + z, g0 = AB.groundY(gx, gz), yb = g0 - y - 2.2, nc = Math.max(3, Math.round((hs - yb) / ch)), hc = (hs - yb) / nc;
        for (let k = 0; k < nc; k++) {
          const cy = yb + (k + 0.5) * hc, top = k === nc - 1, wd = top ? 1.16 : k < 2 ? 1.12 : 1, j = () => (rnd() - 0.5) * tp * 0.03;
          if (k % 2 === 0 || top) block(B, [tp * 0.5 * wd, hc * 0.5, dz * 0.5 * wd], straight(pxl + j(), cy, j()), opt(g0));
          else for (const s2 of [-1, 1]) block(B, [tp * 0.5 * wd, hc * 0.5, dz * 0.25 * wd], straight(pxl + j(), cy, s2 * dz * 0.25 * wd + j()), opt(g0));
        }
        for (const hh of [0.08, 0.22, 0.36, 0.47]) Wd.piers.push({ x: gx, y: y + hh * H, z: gz, r: Math.max(tp, dz) * 0.62 });
      }
      // le mur au-dessus des reins de l'arc, éboulé par endroits
      const g0 = AB.groundY(x, z), ruin = rnd() < 0.5 ? -1 : 1, ra = 0.10 + rnd() * 0.30, wt = w + tp, dw = dz * 0.42;
      const ytop = (bx) => H * (1.13 + 0.05 * AB.noise(bx * 0.4 + i * 7, i * 3.1)) - H * ra * AB.smooth(-0.1, 1.0, (bx * ruin) / wt) - H * 0.10 * AB.smooth(0.55, 1.0, Math.abs(bx) / wt);
      for (let k = 0, cy = hs + ch * 0.5; cy < H * 1.2; k++, cy += ch) {
        const bl = ch * (2.3 + rnd() * 0.6), off = (k % 2) * bl * 0.5 + rnd() * 0.2;
        for (let bx = -wt + off * 0.5; bx < wt - 0.05; ) {
          const len = Math.min(bl * (0.8 + rnd() * 0.4), wt - bx), cx = bx + len / 2; bx += len;
          if (len < ch * 0.5 || cy + ch * 0.5 > ytop(cx)) continue;
          const nx = AB.clamp(0, cx - len / 2, cx + len / 2), ax = nx <= 0 ? w : -w;                // le coin du bloc le plus près de l'ouverture
          if (Math.hypot(nx - ax, cy - ch * 0.5 - hs) < Ri + tv * 0.55) continue;                  // dans l'ouverture ou sous les claveaux
          if (cy + ch * 1.5 > ytop(cx) && rnd() < 0.3) continue;                                   // pierres tombées de la crête
          block(B, [len * 0.5, ch * 0.5, dw], straight(cx, cy, (rnd() - 0.5) * dz * 0.02), opt(g0));
        }
      }
      // l'arc brisé : huit claveaux de chaque côté, qui dépassent un peu du mur
      const NV = 8, dphi = Math.PI / 3 / NV, Rm = Ri + tv / 2;
      for (const sd of [-1, 1]) for (let k = 0; k < NV; k++) {
        const ax = sd < 0 ? w : -w, phm = sd < 0 ? Math.PI - (k + 0.5) * dphi : (k + 0.5) * dphi;
        block(B, [Rm * dphi * 0.5, tv * 0.5, dz * 0.5], (q, n) => {
          const ph = phm - q[0] / Rm, rho = Rm + q[1], c = Math.cos(ph), s = Math.sin(ph), nt = -n[0], nr = n[1];
          q[0] = ax + rho * c; q[1] = hs + rho * s; n[0] = nt * -s + nr * c; n[1] = nt * c + nr * s; world(q, n);
        }, opt(g0));
      }
      // pierres tombées au pied
      const nf = big ? 16 : 7 + ((rnd() * 6) | 0), e = new T.Euler(), m4 = new T.Matrix4(), v3 = new T.Vector3();
      for (let k = 0; k < nf; k++) {
        const a = rnd() * 6.2832, d = w * (0.5 + rnd() * 2.2), fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d, fy = AB.groundY(fx, fz), s = ch * (0.5 + rnd() * 0.5);
        m4.makeRotationFromEuler(e.set(rnd() * 6.28, rnd() * 6.28, rnd() * 6.28));
        block(B, [s * (0.9 + rnd() * 0.9), s * 0.5, s * (0.6 + rnd() * 0.5)], (q, n) => { v3.set(q[0], q[1], q[2]).applyMatrix4(m4); q[0] = v3.x + fx; q[1] = v3.y + fy + s * 0.15; q[2] = v3.z + fz; v3.set(n[0], n[1], n[2]).applyMatrix4(m4); n[0] = v3.x; n[1] = v3.y; n[2] = v3.z; }, opt(fy));
      }

      // les guirlandes, jamais éteintes : deux festons de lampions tendus devant l'arche, d'un pilier à l'autre
      for (const [ya, sag] of [[0.455, 0.10], [0.30, 0.13]]) {
        const pts = [], zf = dz * 0.62, n = 24;
        for (let k = 0; k <= n; k++) { const t = k / n, q = [L(-w - tp * 0.25, w + tp * 0.25, t), H * (ya - sag * 4 * t * (1 - t)), zf + H * 0.03 * Math.sin(t * Math.PI)], nn = [0, 0, 1]; world(q, nn); pts.push(new T.Vector3(q[0], q[1], q[2])); }
        const curve = new T.CatmullRomCurve3(pts); cables.push(new T.TubeGeometry(curve, 30, 0.018 + H * 0.0012, 5));
        const nb = Math.round(13 + H * 0.2); for (let k = 0; k < nb; k++) { const pt = curve.getPoint((k + 0.5) / nb); bulbs.push({ p: pt, s: (0.055 + H * 0.0035) * (0.8 + rnd() * 0.5), c: rnd() }); }
      }
      { const q = [0, H * 0.30, dz * 1.3], nn = [0, 0, 1]; world(q, nn); AB.LUM.add({ p: new T.Vector3(q[0], q[1], q[2]), c: [1.0, 0.76, 0.46].map((c) => c * 0.085 * H * H), r: AB.clamp(H * 2.4, 34, 90), src: H * 0.2 }); }

      // le mouton (la poutre qui porte la cloche) et ses ferrures, puis la cloche et son battant
      const grp = new T.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; scene.add(grp);
      const yB = H * 0.905, half = Math.sqrt(Ri * Ri - (yB - hs) * (yB - hs)) - w + tv * 0.4, bh = H * 0.034;
      const beam = new T.Mesh(new T.BoxGeometry(half * 2, bh, bh * 1.25), woodMat); beam.position.set(0, yB + bh * 0.5, 0); grp.add(beam); beams.push(beam);
      for (const sx of [-0.55, 0.55]) { const st = new T.Mesh(new T.BoxGeometry(bh * 0.5, bh * 1.16, bh * 1.42), ironMat); st.position.set(sx * half, yB + bh * 0.5, 0); grp.add(st); beams.push(st); }
      const hB = H * 0.36 / BG.top * 1.06, sw = new T.Group(); sw.position.set(0, yB, 0); grp.add(sw);
      const bell = new T.Mesh(BG.outer, bellMat); bell.scale.setScalar(hB); bell.position.y = -BG.top * hB; bell.rotation.y = rnd() * 6.28; sw.add(bell);
      const inner = new T.Mesh(BG.inner, innerMat); inner.scale.setScalar(hB); inner.position.y = -BG.top * hB; sw.add(inner);
      const rod = new T.Mesh(new T.CylinderGeometry(0.014 * hB, 0.022 * hB, 0.80 * hB, 8), ironMat); rod.position.y = (-BG.top + 0.53) * hB; sw.add(rod);
      const bat = new T.Mesh(new T.SphereGeometry(0.078 * hB, 20, 14), ballMat); bat.position.y = (-BG.top + 0.12) * hB; sw.add(bat);
      beams.push(bell);
      const by = y + yB + bat.position.y, src = AB.LUM.add({ p: new T.Vector3(x, by, z), c: [1.0, 0.76, 0.44].map((c) => c * 1.3 * hB * hB), r: AB.clamp(hB * 8, 42, 115), a: [0, -1, 0], cos: 0.05 });
      Wd.bells.push({ sw, bat, x, z, y: by, H, hB, i, t: -9, src, ry });
    }
    const wall = new T.Mesh(toGeo(B), stone); wall.castShadow = wall.receiveShadow = true; scene.add(wall); Wd.wall = wall;
    for (const m of beams) { m.castShadow = true; m.receiveShadow = true; }
    scene.add(new T.Mesh(AB.merge(cables), ironMat));
    const bm = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5), warm(new T.MeshBasicMaterial({ color: 0xffffff })), bulbs.length), dm = new T.Object3D(), c3 = new T.Color();
    bulbs.forEach((b, k) => { dm.position.copy(b.p); dm.position.y -= b.s * 1.2; dm.scale.set(b.s, b.s * 1.25, b.s); dm.updateMatrix(); bm.setMatrixAt(k, dm.matrix); const e = 3.2 + b.c * 3.0; bm.setColorAt(k, c3.setRGB(e, e * (0.62 + 0.12 * b.c), e * (0.26 + 0.16 * b.c))); });
    bm.frustumCulled = false; scene.add(bm); Wd.bulbs = bm;
    const big = Wd.bells[5]; Wd.centre = new T.Vector3(big.x, big.y, big.z);
    Wd.blocks = B.pos.length / 3 / 96;
  };
})();
