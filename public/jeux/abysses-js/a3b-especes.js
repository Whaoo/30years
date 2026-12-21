/* Sous la banquise — 3 bis. les autres espèces et leur vie : cachalots, orques, narvals, manchots,
   bancs de poissons, méduses et la pieuvre géante. Tous les animaux sont dessinés ici, d'après nature. */
(function () {
  'use strict';
  const T = window.THREE, AB = window.AB, F = AB.faune;

  /* ----- un cétacé (ou tout animal en fuseau) décrit par ses sections, sa peau et ses nageoires ----- */
  F.cetace = function (o) {
    const L = o.L, P = F.profile(o.sections, L), sk = F.skin(o.tw || 512, o.th || 256, o.skin);
    if (o.paint) o.paint(sk.gc, sk.w, sk.h);
    const map = AB.tex(sk.cc, { clamp: true }), bump = AB.tex(sk.cb, { clamp: true, data: true });
    const uni = { value: new T.Vector4(0, L * (o.amp || 0.075), L, o.lateral ? 1 : 0) };
    const mat = F.swim(new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: o.bump || 0.03, roughness: o.rough || 0.55, metalness: o.metal || 0 }), uni);
    const parts = [F.loft(P, o.nu || 80, o.nv || 36)];
    for (const f of o.fins || []) for (const sd of f.pair || f.fluke ? [1, -1] : [1]) {
      const g = F.fin({ span: f.span * L, n: f.n || 12, thick: f.thick || 0.1, uv: f.uv, chord: (t) => L * f.chord(t), sweep: (t) => L * (f.sweep ? f.sweep(t) : 0), bend: f.bend ? (t) => -sd * L * f.bend(t) : null });
      if (f.fluke) { g.rotateX((Math.PI / 2) * sd); if (f.vertical) g.rotateX(Math.PI / 2); g.translate(-L * 0.5 + L * f.x, L * (f.y || 0), 0); }
      else {
        const p = P.at(f.u, f.pair ? (sd > 0 ? f.v : 1 - f.v) : 0);
        F.place(g, new T.Vector3(p.x + L * (f.dx || 0), p.y + L * (f.dy || 0), p.z * 0.9), new T.Vector3(f.dir[0], f.dir[1], f.dir[2] * sd), null, sd * (f.twist || 0));
      }
      parts.push(g);
    }
    if (o.extra) o.extra(P, parts, L);
    const G = new T.Group(), body = new T.Mesh(AB.merge(parts), mat); G.add(body);
    if (o.eye) for (const sd of [1, -1]) {
      const e = new T.Mesh(new T.SphereGeometry(L * (o.eye.r || 0.005), 10, 8), new T.MeshStandardMaterial({ color: 0x06080a, roughness: 0.15 }));
      const ep = P.at(o.eye.u, sd > 0 ? o.eye.a / 2 : 1 - o.eye.a / 2); e.position.set(ep.x, ep.y, ep.z * 0.99); G.add(e);
    }
    G.ab = { L, uni, P, geo: body.geometry, mat };
    return G;
  };
  const S = (u, t, b, w, n, y) => ({ u, t, b, w, n: n || 2, y: y || 0 });
  const setuv = (g, u, v) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, u, v); return g; };

  /* =====================  LE CACHALOT  ===================== */
  F.cachalot = function () {
    const rnd = AB.rng(31);
    return F.cetace({
      L: 18.5, amp: 0.07, bump: 0.09, rough: 0.6, nu: 110, nv: 48, tw: 1024, th: 512, eye: { u: 0.262, a: 0.60, r: 0.0036 },
      sections: [S(0, 0.02, 0.016, 0.018, 2.6, 0.02), S(0.008, 0.058, 0.040, 0.048, 3.2, 0.018), S(0.035, 0.078, 0.056, 0.061, 3.5, 0.014), S(0.12, 0.087, 0.070, 0.067, 3.3, 0.010),
        S(0.22, 0.089, 0.082, 0.071, 2.9, 0.006), S(0.32, 0.091, 0.092, 0.078, 2.4, 0.002), S(0.44, 0.091, 0.091, 0.079, 2.2), S(0.56, 0.084, 0.078, 0.068, 2.1, 0.002),
        S(0.68, 0.070, 0.058, 0.050, 2, 0.004), S(0.78, 0.054, 0.043, 0.034, 2, 0.005), S(0.87, 0.039, 0.032, 0.021, 2, 0.005), S(0.94, 0.026, 0.022, 0.014, 2, 0.004), S(0.98, 0.013, 0.012, 0.012, 2, 0.004), S(1, 0.003, 0.003, 0.004, 2, 0.004)],
      skin: (u, a, out, side) => {
        const n1 = AB.fbm(u * 22 + 3, a * 8 + side * 4, 4), n2 = AB.fbm(u * 80, a * 30 + side * 7, 3);
        let k = 52 + 26 * n1 + 14 * a, bump = 128 + (n2 - 0.5) * 26;
        // la peau plissée comme un pruneau, derrière la tête
        const wr = AB.smooth(0.27, 0.36, u) * (1 - AB.smooth(0.86, 0.95, u)), st = Math.sin((a * 30 + AB.fbm(u * 14, a * 4 + side, 3) * 11) * Math.PI);
        bump += st * 34 * wr * (0.5 + AB.noise(u * 30, a * 9 + side)); k *= 1 + st * 0.06 * wr;
        let r = k * 0.98, g = k, b = k * 1.06;
        const wm = AB.smooth(0.80, 0.93, a + (n1 - 0.5) * 0.12) * (1 - AB.smooth(0.24, 0.36, u));       // le blanc autour de la bouche
        r += (205 - r) * wm; g += (205 - g) * wm; b += (198 - b) * wm;
        out[0] = r; out[1] = g; out[2] = b; out[3] = AB.clamp(bump, 0, 255);
      },
      paint: (g, w, h) => {     // les cicatrices laissées par les calmars sur la tête : traits et ronds clairs
        g.lineCap = 'round';
        for (let i = 0; i < 90; i++) {
          const x = rnd() * w * 0.36, y = rnd() * h, len = 6 + rnd() * 40, an = rnd() * 6.28; g.strokeStyle = 'rgba(215,220,225,' + (0.08 + rnd() * 0.2) + ')'; g.lineWidth = 0.7 + rnd() * 1.4;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * len, y + Math.sin(an) * len * 0.5); g.stroke();
          if (rnd() < 0.35) { g.beginPath(); g.arc(rnd() * w * 0.3, rnd() * h, 2 + rnd() * 4, 0, 7); g.stroke(); }
        }
      },
      fins: [
        { pair: true, u: 0.30, v: 0.345, span: 0.075, thick: 0.12, uv: [0.5, 0.2], dir: [-0.45, -0.5, 0.74], twist: 0.3, chord: (t) => 0.050 * (0.6 + 0.4 * AB.smooth(0, 0.15, t)) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 4))) },
        { u: 0.655, v: 0, span: 0.022, thick: 0.3, uv: [0.6, 0.02], dir: [-0.3, 1, 0], dx: 0.03, dy: -0.006, chord: (t) => 0.085 * (1 - t * 0.85), sweep: (t) => 0.04 * t },
        { fluke: true, x: 0.075, span: 0.135, thick: 0.07, uv: [0.9, 0.1], chord: (t) => 0.088 * (1 - 0.88 * Math.pow(t, 1.15)) * (0.62 + 0.38 * AB.smooth(-0.02, 0.14, t)), sweep: (t) => 0.035 * Math.pow(t, 1.3) },
      ],
      extra: (P, parts, L) => {      // la mâchoire du bas : une baguette claire sous l'énorme tête ; les bosses du dos
        const j = new T.CylinderGeometry(L * 0.019, L * 0.011, L * 0.215, 8).rotateZ(Math.PI / 2); j.scale(1, 0.8, 1); j.rotateZ(-0.05); j.translate(L * 0.335, -L * 0.064, 0); parts.push(setuv(j, 0.1, 0.5));
        for (let i = 0; i < 5; i++) { const p = P.at(0.70 + i * 0.045, 0), k = new T.SphereGeometry(L * (0.012 - i * 0.0015), 7, 5); k.scale(1.8, 0.8, 0.7); k.translate(p.x, p.y - L * 0.004, 0); parts.push(setuv(k, 0.7, 0.02)); }
      },
    });
  };

  /* =====================  LE RORQUAL BLEU : le plus grand animal qui ait jamais vécu  ===================== */
  F.rorqual = function () {
    const gape = (u) => 0.43 + 0.10 * Math.pow(AB.clamp(u / 0.24, 0, 1), 2) - 0.05 * Math.sin(AB.clamp(u / 0.24, 0, 1) * Math.PI);
    return F.cetace({
      L: 28, amp: 0.06, bump: 0.05, rough: 0.55, nu: 130, nv: 56, tw: 1024, th: 512, eye: { u: 0.235, a: 0.545, r: 0.0026 },
      sections: [S(0, 0.004, 0.006, 0.006, 2, -0.012), S(0.02, 0.016, 0.027, 0.027, 2.2, -0.011), S(0.08, 0.030, 0.054, 0.051, 2.4, -0.008), S(0.16, 0.044, 0.072, 0.065, 2.4, -0.004), S(0.25, 0.055, 0.078, 0.071, 2.2),
        S(0.36, 0.064, 0.073, 0.071), S(0.48, 0.066, 0.064, 0.064), S(0.60, 0.060, 0.054, 0.052), S(0.72, 0.048, 0.042, 0.036), S(0.82, 0.036, 0.031, 0.022), S(0.90, 0.026, 0.022, 0.014), S(0.96, 0.014, 0.013, 0.011), S(1, 0.003, 0.003, 0.004)],
      skin: (u, a, out, side) => {
        const n1 = AB.fbm(u * 30 + 3, a * 9 + side * 5, 4), n2 = AB.fbm(u * 110, a * 40 + side * 9, 3), sp = AB.smooth(0.50, 0.66, AB.fbm(u * 70 + 9, a * 24 + side * 4, 3));
        let r = 44 + 22 * n1 + 26 * sp, g = 66 + 26 * n1 + 30 * sp, b = 88 + 30 * n1 + 32 * sp, bump = 128 + (n2 - 0.5) * 24;
        const w = AB.smooth(0.70, 0.86, a + (n1 - 0.5) * 0.1) * (1 - AB.smooth(0.62, 0.8, u)); r += (150 - r) * w * 0.7; g += (160 - g) * w * 0.7; b += (150 - b) * w * 0.7;
        const lower = a - gape(Math.min(u, 0.24));
        if (u < 0.58 && lower > 0.03) { const k = AB.smooth(0.03, 0.09, lower) * (1 - AB.smooth(0.46, 0.58, u)) * AB.smooth(0, 0.03, u), st = Math.abs(Math.sin(a * Math.PI * 28)), gr = (1 - AB.smooth(0, 0.3, st)) * k; r *= 1 - 0.45 * gr; g *= 1 - 0.45 * gr; b *= 1 - 0.42 * gr; bump -= 60 * gr; }
        if (u < 0.245) { const dm = (a - gape(u)) * 512, line = Math.exp(-dm * dm / 5) * AB.smooth(0, 0.012, u); r *= 1 - 0.8 * line; g *= 1 - 0.8 * line; b *= 1 - 0.8 * line; bump -= 90 * line; }
        out[0] = r; out[1] = g; out[2] = b; out[3] = AB.clamp(bump, 0, 255);
      },
      fins: [
        { pair: true, u: 0.275, v: 0.36, span: 0.105, n: 16, thick: 0.1, uv: [0.5, 0.15], dir: [-0.55, -0.42, 0.72], twist: 0.3, chord: (t) => 0.036 * (0.6 + 0.4 * AB.smooth(0, 0.15, t)) * (1 - 0.55 * t) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 6))), sweep: (t) => 0.02 * t * t },
        { u: 0.755, v: 0, span: 0.013, thick: 0.2, uv: [0.7, 0.02], dir: [-0.4, 1, 0], dx: 0.012, dy: -0.004, chord: (t) => 0.03 * (1 - t * 0.8), sweep: (t) => 0.02 * t },
        { fluke: true, x: 0.07, span: 0.118, thick: 0.07, uv: [0.9, 0.1], chord: (t) => 0.066 * (1 - 0.84 * Math.pow(t, 1.1)) * (0.62 + 0.38 * AB.smooth(-0.02, 0.14, t)), sweep: (t) => 0.04 * Math.pow(t, 1.35) },
      ],
    });
  };

  /* =====================  L'ORQUE  ===================== */
  F.orque = function () {
    return F.cetace({
      L: 7, amp: 0.085, bump: 0.012, rough: 0.38, nu: 80, nv: 40, tw: 1024, th: 512, eye: { u: 0.098, a: 0.535, r: 0.004 },
      sections: [S(0, 0.006, 0.008, 0.008, 2, -0.012), S(0.03, 0.036, 0.040, 0.040, 2.1, -0.010), S(0.09, 0.070, 0.068, 0.068, 2.1, -0.004), S(0.19, 0.098, 0.094, 0.092), S(0.31, 0.113, 0.108, 0.104), S(0.44, 0.112, 0.105, 0.100),
        S(0.57, 0.096, 0.086, 0.080), S(0.69, 0.073, 0.063, 0.055), S(0.79, 0.053, 0.045, 0.034), S(0.89, 0.035, 0.031, 0.020), S(0.955, 0.021, 0.020, 0.015), S(1, 0.004, 0.004, 0.004)],
      skin: (u, a, out, side) => {
        const n = AB.fbm(u * 40, a * 14 + side * 3, 3), e = (AB.fbm(u * 12 + 5, a * 4 + side, 2) - 0.5) * 0.03;
        let w = AB.smooth(0.76 + e, 0.80 + e, a) * (1 - AB.smooth(0.70, 0.76, u));                                             // ventre et gorge
        const fx = (u - 0.635) / 0.105, fa = (a - 0.70) / 0.17; w = Math.max(w, 1 - AB.smooth(0.8, 1.0, fx * fx + fa * fa + e * 6));   // tache du flanc
        const ex = (u - 0.135) / 0.045, ea = (a - 0.445) / 0.05; w = Math.max(w, 1 - AB.smooth(0.8, 1.0, ex * ex + ea * ea));             // tache de l'œil
        const sx = (u - 0.56) / 0.09, sa = a / 0.33, saddle = (1 - AB.smooth(0.5, 1.0, sx * sx + sa * sa)) * 0.55;                        // selle grise derrière l'aileron
        let k = 14 + 8 * n + saddle * 70, r = k, g = k + 1, b = k + 4;
        r += (228 - r) * w; g += (230 - g) * w; b += (226 - b) * w;
        out[0] = r; out[1] = g; out[2] = b; out[3] = 128 + (n - 0.5) * 20;
      },
      fins: [
        { pair: true, u: 0.235, v: 0.36, span: 0.15, thick: 0.1, uv: [0.3, 0.1], dir: [-0.42, -0.5, 0.76], twist: 0.3, chord: (t) => 0.092 * (0.55 + 0.45 * AB.smooth(0, 0.2, t)) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 3.2))), sweep: (t) => 0.02 * t },
        { u: 0.415, v: 0, span: 0.19, n: 16, thick: 0.1, uv: [0.3, 0.02], dir: [-0.12, 1, 0], dx: 0.05, dy: -0.01, chord: (t) => 0.125 * (1 - 0.72 * Math.pow(t, 0.85)) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 6))), sweep: (t) => 0.035 * t * t },
        { fluke: true, x: 0.08, span: 0.15, thick: 0.07, uv: [0.9, 0.1], chord: (t) => 0.095 * (1 - 0.84 * Math.pow(t, 1.1)) * (0.62 + 0.38 * AB.smooth(-0.02, 0.14, t)), sweep: (t) => 0.05 * Math.pow(t, 1.4) },
      ],
    });
  };

  /* =====================  LE NARVAL  ===================== */
  F.narval = function () {
    return F.cetace({
      L: 4.6, amp: 0.08, bump: 0.012, rough: 0.5, nu: 60, nv: 32, eye: { u: 0.085, a: 0.56, r: 0.0045 },
      sections: [S(0, 0.008, 0.008, 0.008, 2, -0.004), S(0.02, 0.045, 0.040, 0.042, 2.2), S(0.07, 0.080, 0.062, 0.068, 2.2, 0.004), S(0.15, 0.094, 0.086, 0.086), S(0.29, 0.114, 0.110, 0.106), S(0.44, 0.115, 0.110, 0.104),
        S(0.59, 0.096, 0.090, 0.084), S(0.71, 0.071, 0.064, 0.055), S(0.82, 0.049, 0.043, 0.031), S(0.91, 0.031, 0.028, 0.018), S(0.965, 0.018, 0.017, 0.014), S(1, 0.004, 0.004, 0.004)],
      skin: (u, a, out, side) => {       // gris pâle, moucheté de sombre sur le dos, ventre blanc
        const sp = AB.fbm(u * 46 + 2, a * 20 + side * 9, 3), sp2 = AB.noise(u * 130, a * 60 + side * 11), dark = AB.smooth(0.47, 0.6, sp + (0.5 - a) * 0.35) * (0.6 + 0.4 * sp2);
        const base = 178 + 34 * a, k = base * (1 - 0.72 * dark);
        out[0] = k * 0.97; out[1] = k; out[2] = k * 1.03; out[3] = 128 + (sp - 0.5) * 20;
      },
      fins: [
        { pair: true, u: 0.22, v: 0.37, span: 0.085, thick: 0.12, uv: [0.3, 0.1], dir: [-0.5, -0.45, 0.74], twist: 0.3, chord: (t) => 0.06 * (0.6 + 0.4 * AB.smooth(0, 0.2, t)) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 3))) },
        { fluke: true, x: 0.075, span: 0.125, thick: 0.08, uv: [0.9, 0.1], chord: (t) => 0.085 * (1 - 0.8 * Math.pow(t, 1.3)) * (0.62 + 0.38 * AB.smooth(-0.02, 0.14, t)), sweep: (t) => 0.02 * t },
      ],
      extra: (P, parts, L) => {         // la dent torsadée, longue comme la moitié du corps
        const g = new T.CylinderGeometry(L * 0.0015, L * 0.0085, L * 0.5, 7, 24), p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = y * 7; const x = p.getX(i), z = p.getZ(i), k = 1 + 0.18 * Math.sin(Math.atan2(z, x) * 2 + a * 3); p.setX(i, x * k); p.setZ(i, z * k); }
        g.rotateZ(-Math.PI / 2); g.translate(L * 0.5 + L * 0.235, -L * 0.004, L * 0.012); parts.push(setuv(g, 0.5, 0.5));
      },
    });
  };

  /* =====================  LE MANCHOT (bonnet et écharpe, comme au village)  ===================== */
  F.manchot = function () {
    return F.cetace({
      L: 0.95, amp: 0.03, bump: 0.004, rough: 0.5, nu: 44, nv: 20, tw: 256, th: 128, eye: { u: 0.14, a: 0.42, r: 0.012 },
      sections: [S(0, 0.004, 0.004, 0.004), S(0.06, 0.022, 0.020, 0.018), S(0.105, 0.070, 0.058, 0.062), S(0.18, 0.090, 0.078, 0.080), S(0.255, 0.082, 0.080, 0.078), S(0.38, 0.130, 0.150, 0.140), S(0.54, 0.140, 0.170, 0.150),
        S(0.71, 0.110, 0.130, 0.110), S(0.86, 0.060, 0.070, 0.060), S(0.95, 0.025, 0.030, 0.030), S(1, 0.004, 0.004, 0.004)],
      skin: (u, a, out) => {
        let r = 18, g = 20, b = 26; const w = AB.smooth(0.50, 0.56, a) * AB.smooth(0.16, 0.2, u);
        r += (238 - r) * w; g += (238 - g) * w; b += (232 - b) * w;
        if (u < 0.075) { r = 240; g = 150; b = 40; }                                                  // le bec
        else if (u < 0.2 && a < 0.36 && u > 0.1) { r = 200; g = 40; b = 44; if (u > 0.18) { r = 240; g = 236; b = 228; } }    // le bonnet rouge et son bord blanc
        if (u > 0.235 && u < 0.29) { r = 205; g = 42; b = 46; if (Math.sin(a * 40) > 0.5) { r = 236; g = 232; b = 224; } }    // l'écharpe rayée
        out[0] = r; out[1] = g; out[2] = b; out[3] = 128;
      },
      fins: [
        { pair: true, u: 0.37, v: 0.27, span: 0.40, thick: 0.1, uv: [0.5, 0.1], dir: [-0.35, -0.12, 0.93], twist: 0.2, chord: (t) => 0.105 * (0.6 + 0.4 * AB.smooth(0, 0.2, t)) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 2.6))), sweep: (t) => 0.06 * t * t },
        { fluke: true, x: 0.07, span: 0.10, thick: 0.12, uv: [0.03, 0.5], chord: (t) => 0.085 * (1 - 0.5 * t), sweep: (t) => 0.02 * t },
      ],
      extra: (P, parts, L) => { const p = P.at(0.115, 0), k = new T.SphereGeometry(L * 0.032, 8, 6); k.translate(p.x + L * 0.01, p.y + L * 0.02, 0); parts.push(setuv(k, 0.19, 0.1)); },   // le pompon
    });
  };

  /* =====================  LE POISSON DES BANCS (morue polaire)  ===================== */
  F.poisson = function () {
    return F.cetace({
      L: 0.42, amp: 0.11, lateral: true, bump: 0.002, rough: 0.32, metal: 0.35, nu: 10, nv: 8, tw: 128, th: 64,        // 960 poissons à l'écran : un maillage léger
      sections: [S(0, 0.006, 0.006, 0.006), S(0.08, 0.06, 0.06, 0.04), S(0.3, 0.11, 0.12, 0.062), S(0.55, 0.095, 0.10, 0.05), S(0.8, 0.04, 0.04, 0.02), S(0.93, 0.022, 0.022, 0.01), S(1, 0.004, 0.004, 0.003)],
      skin: (u, a, out) => { const k = AB.smooth(0.25, 0.5, a), n = AB.noise(u * 30, a * 12); out[0] = 60 + 150 * k + 20 * n; out[1] = 84 + 140 * k + 20 * n; out[2] = 104 + 126 * k + 20 * n; out[3] = 128; },
      fins: [
        { fluke: true, vertical: true, n: 3, x: 0.09, span: 0.13, thick: 0.05, uv: [0.9, 0.05], chord: (t) => 0.11 * (1 - 0.6 * t), sweep: (t) => 0.10 * t },
        { u: 0.42, v: 0, n: 3, span: 0.09, thick: 0.05, uv: [0.5, 0.02], dir: [-0.5, 1, 0], chord: (t) => 0.16 * (1 - t), sweep: (t) => 0.05 * t },
      ],
    });
  };

  /* =====================  LA MÉDUSE  ===================== */
  F.meduses = function (list) {
    const parts = [], pts = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new T.Vector2(Math.sin(t * 1.62) * (1 + 0.06 * Math.sin(t * 9)), 0.62 * Math.cos(t * 1.5) - 0.02)); }
    parts.push(new T.LatheGeometry(pts, 20));
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * 6.2832, wide = k % 3 === 0, len = wide ? 2.4 : 4.2 + (k % 4) * 0.5, w = wide ? 0.24 : 0.055, r = wide ? 0.25 : 0.86;
      const g = new T.PlaneGeometry(w, len, 1, 30).translate(0, -len / 2, 0); g.rotateY(a); g.translate(Math.cos(a) * r, 0, -Math.sin(a) * r); parts.push(g);
    }
    const geo = AB.merge(parts), U = AB.U;
    const mat = new T.ShaderMaterial({
      uniforms: { uTime: U.uTime, uDay: U.uDay, uLampPos: U.uLampPos, uLampDir: U.uLampDir, uLampOn: U.uLampOn },
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false,
      vertexShader: `uniform float uTime; varying vec3 vN; varying vec3 vW; varying vec3 vCol; varying float vY;
        void main(){ vec3 p = position; float ph = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.9, pu = sin(uTime * 1.5 + ph);
          if (p.y > -0.03) { p.xz *= 1.0 + 0.16 * pu * (1.0 - p.y * 1.2); p.y *= 1.0 - 0.10 * pu; }
          else { float d = -p.y; p.x += sin(uTime * 0.9 + ph + d * 0.9) * 0.10 * d; p.z += cos(uTime * 0.7 + ph * 1.3 + d * 0.8) * 0.10 * d; p.xz *= 1.0 + 0.10 * pu; }
          p.y += sin(uTime * 0.75 + ph) * 0.5;
          vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix * instanceMatrix) * normal); vY = position.y; vCol = instanceColor;
          gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uTime, uDay, uLampOn; uniform vec3 uLampPos, uLampDir; varying vec3 vN; varying vec3 vW; varying vec3 vCol; varying float vY;\n${AB.GLSL}
        void main(){ vec3 V = cameraPosition - vW; float dist = length(V); V /= dist;
          float fr = pow(1.0 - abs(dot(normalize(vN), V)), 1.6);
          float body = vY > -0.03 ? 0.22 + 0.9 * fr + 0.25 * step(0.82, fract(atan(vN.z, vN.x) * 2.546)) : 0.22;
          vec3 L = vW - uLampPos; float dl = length(L);
          vec3 lit = abAbsorb(-vW.y) * uDay * 0.55 + vec3(1.0, 0.97, 0.9) * uLampOn * smoothstep(0.75, 0.95, dot(L / max(dl, 0.01), uLampDir)) * 5.0 / (1.0 + dl * 0.15 + dl * dl * 0.01);
          float glow = (0.12 + smoothstep(20.0, 90.0, -vW.y)) * (0.7 + 0.3 * sin(uTime * 1.5 + vW.x));
          vec3 c = vCol * body * (lit * 0.55 + glow * 2.4);
          gl_FragColor = vec4(c * abExt(dist), 1.0); }`,
    });
    const m = new T.InstancedMesh(geo, mat, list.length), d = new T.Object3D(), c = new T.Color();
    list.forEach((o, i) => { d.position.set(o.x, o.y, o.z); d.scale.setScalar(o.s); d.rotation.set(o.tilt || 0, o.ry || 0, 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); c.setRGB(o.col[0], o.col[1], o.col[2]); m.setColorAt(i, c); });
    m.frustumCulled = false; m.renderOrder = 4; return m;
  };

  /* =====================  UN ŒIL DE CÉPHALOPODE : iris doré, pupille en barre, paupières  ===================== */
  F.oeil = function (R, skin) {
    const g = new T.Group(), uni = { value: new T.Vector3(1, 1.4, 0.15) };
    const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.07, metalness: 0 });
    m.onBeforeCompile = (s) => {
      s.uniforms.uEye = uni;
      s.vertexShader = 'varying vec3 vEyeP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vEyeP = position;');
      s.fragmentShader = 'varying vec3 vEyeP; uniform vec3 uEye; vec3 abIris; float abIrisM;\n' + s.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>
          { vec3 d = normalize(vEyeP); float r = length(d.xy), ang = atan(d.y, d.x), front = step(0.0, d.z);
            float fib = 0.5 + 0.5 * sin(ang * 46.0 + 3.0 * sin(r * 17.0 + ang * 3.0)), fib2 = 0.5 + 0.5 * sin(ang * 113.0 + r * 9.0), fib3 = 0.5 + 0.5 * sin(r * 60.0 + sin(ang * 9.0) * 2.0);
            vec3 iris = mix(vec3(1.0, 0.64, 0.12), vec3(0.46, 0.15, 0.02), clamp(fib * 0.5 + fib2 * 0.22 + fib3 * 0.12 + r * 0.42, 0.0, 1.0));
            iris = mix(iris, vec3(1.0, 0.88, 0.48), (1.0 - smoothstep(0.0, 0.32, r)) * 0.55);
            iris *= 1.0 - smoothstep(0.56, 0.74, r) * 0.92;
            abIrisM = (1.0 - smoothstep(0.72, 0.76, r)) * front;
            float w = abs(d.x) / 0.46, hh = 0.105 * uEye.y * (0.38 + 0.62 * w * w) * sqrt(max(1.0 - pow(min(w, 1.0), 6.0), 0.0));
            float pm = (1.0 - smoothstep(hh - 0.012, hh + 0.012, abs(d.y))) * step(w, 1.0) * front;
            abIris = iris * (1.0 - pm);
            vec3 scl = vec3(0.13, 0.045, 0.035) * (0.65 + 0.35 * fib2);
            diffuseColor.rgb = mix(mix(scl, iris * 0.5, abIrisM), vec3(0.003), pm); }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += abIris * abIrisM * uEye.z;');
    };
    const ball = new T.Mesh(new T.SphereGeometry(R, 44, 30), m); g.add(ball);
    const cap = new T.SphereGeometry(R * 1.05, 32, 12, 0, 6.2832, 0, 1.45);
    const up = new T.Mesh(cap, skin), lo = new T.Mesh(cap, skin); lo.rotation.z = Math.PI; g.add(up, lo);
    const rim = new T.Mesh(new T.TorusGeometry(R * 1.0, R * 0.2, 10, 36), skin); rim.position.z = R * 0.12; g.add(rim);
    return { g, ball, up, lo, uni, R };
  };

  /* =====================  LA PIEUVRE GÉANTE  ===================== */
  F.pieuvre = function () {
    const ARM = 34, NS = 46, NR = 10, pos = [], uv = [], arm = [], idx = [], G = new T.Group();
    for (let a = 0; a < 8; a++) {
      const base = pos.length / 3;
      for (let i = 0; i <= NS; i++) for (let j = 0; j <= NR; j++) { pos.push(0, 0, 0); uv.push(i / NS, j / NR); arm.push(a, i / NS, (j / NR) * 6.2832); }
      for (let i = 0; i < NS; i++) for (let j = 0; j < NR; j++) { const p = base + i * (NR + 1) + j, q = p + NR + 1; idx.push(p, q, p + 1, q, q + 1, p + 1); }
    }
    const ag = new T.BufferGeometry();
    ag.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); ag.setAttribute('normal', new T.Float32BufferAttribute(pos.slice(), 3)); ag.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); ag.setAttribute('aArm', new T.Float32BufferAttribute(arm, 3)); ag.setIndex(idx);
    // la peau : brun-rouge marbré dessus ; dessous pâle, deux rangs de ventouses
    const sk = AB.canvas(512, 256, (g, w, h) => {
      const im = g.createImageData(w, h), d = im.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const u = x / w, v = y / h, n = AB.fbm(u * 60, v * 14, 4), n2 = AB.noise(u * 240, v * 60), under = 1 - AB.smooth(0.10, 0.17, Math.abs(v - 0.75));
        let r = 120 + 70 * n + 30 * n2, gg = 38 + 34 * n + 10 * n2, b = 30 + 22 * n;
        const pr = 205 + 20 * n, pg = 160 + 20 * n, pb = 150 + 20 * n;
        r += (pr - r) * under; gg += (pg - gg) * under; b += (pb - b) * under;
        const su = (u * 46) % 1 - 0.5, sv = (Math.abs(v - 0.75) - 0.045) / 0.03, dsk = su * su * 4 + sv * sv;
        if (under > 0.5 && dsk < 1) { const k = dsk < 0.35 ? 0.55 : 1.12; r *= k; gg *= k; b *= k; }
        const i = (y * w + x) * 4; d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
      }
      g.putImageData(im, 0, 0);
    });
    // uOct = x : son temps, y : son éveil, z : longueur des bras, w : ses ventouses allumées
    const tex = AB.tex(sk), uni = { value: new T.Vector4(0, 0, ARM, 0) }; tex.flipY = false;
    // dans le noir, ses ventouses luisent (comme chez certaines pieuvres des grands fonds)
    const glow = AB.tex(AB.canvas(512, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) for (const dv of [-0.045, 0.045]) { const x = ((i + 0.5) / 46) * w, y = (0.75 + dv) * h, r = 3.2 * (1 - i / 60), gr = g.createRadialGradient(x, y, 0, x, y, r * 1.8); gr.addColorStop(0, 'rgba(120,255,235,1)'); gr.addColorStop(1, 'rgba(0,80,90,0)'); g.fillStyle = gr; g.fillRect(x - 8, y - 8, 16, 16); } })); glow.flipY = false;
    const mat = new T.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 0.12, roughness: 0.42, emissive: 0xffffff, emissiveMap: glow, emissiveIntensity: 1.5 });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uOct = uni;
      s.vertexShader = `attribute vec3 aArm; uniform vec4 uOct; vec3 abArmP;
        vec3 abArm(float i, float t, float tm) {
          float a = i * 0.7854 + 0.25 + 0.22 * sin(tm * 0.13 + i * 1.3), L = uOct.z * (0.80 + 0.20 * sin(i * 2.1 + 1.0));
          vec2 d = vec2(cos(a), sin(a)); float r = L * t * (1.0 - 0.12 * t);
          float sway = sin(t * 5.2 - tm * 0.42 + i * 2.3) * t * L * 0.085 + sin(t * 2.1 + tm * 0.21 + i) * t * t * L * 0.13;
          float lift = (0.5 + 0.5 * sin(t * 4.2 - tm * 0.5 + i * 1.7)) * t * (1.0 - 0.45 * t) * L * 0.17 + pow(t, 3.0) * L * 0.13 * sin(tm * 0.31 + i * 0.9) + (1.0 - t) * (1.0 - t) * 2.2;
          return vec3(d.x * r - d.y * sway, lift, d.y * r + d.x * sway); }\n` + s.vertexShader
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          { vec3 c0 = abArm(aArm.x, aArm.y, uOct.x), c1 = abArm(aArm.x, aArm.y + 0.012, uOct.x);
            vec3 tg = normalize(c1 - c0), sd = normalize(cross(tg, vec3(0.0, 1.0, 0.0))), bn = cross(sd, tg);
            float rad = 1.55 * pow(1.0 - aArm.y, 0.8) + 0.05;
            objectNormal = sd * cos(aArm.z) + bn * sin(aArm.z); abArmP = c0 + objectNormal * rad; }`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = abArmP;').replace('void main() {', 'varying float abT; void main() { abT = aArm.y;');
      // ses ventouses s'allument du bout des bras jusqu'à la tête (uOct.w : 0 à 1), puis des vagues les parcourent
      s.fragmentShader = 'uniform vec4 uOct; varying float abT;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float fr = 1.0 - uOct.w * 1.25, on = smoothstep(fr, fr + 0.22, abT), bord = on * (1.0 - smoothstep(fr + 0.1, fr + 0.4, abT)); totalEmissiveRadiance *= 0.22 + on * (0.8 + 0.9 * pow(0.5 + 0.5 * sin(abT * 9.0 + uOct.x * 1.6), 3.0)) + bord * 2.2; }`);
    };
    const arms = new T.Mesh(ag, mat); arms.frustumCulled = false; G.add(arms);
    // le manteau et la tête
    const mg = new T.SphereGeometry(1, 36, 26), p = mg.attributes.position, muv = mg.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 0.86 + 0.28 * AB.noise3(x * 2.2 + 4, y * 2.2, z * 2.2) + 0.08 * AB.noise3(x * 7, y * 7, z * 7);
      const back = AB.smooth(-0.2, 1, -z); p.setXYZ(i, x * n * (5.2 + 2.4 * back), y * n * (4.2 + 2.0 * back) + 4.2 + back * 3.0, z * n * 8.0 - 4.6);
      muv.setXY(i, muv.getX(i) * 0.6, 0.05 + muv.getY(i) * 0.4);
    }
    const mat2 = new T.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 0.2, roughness: 0.42, emissive: 0xff3b1e, emissiveIntensity: 0 });
    const mantle = new T.Mesh(AB.weld(mg), mat2); G.add(mantle);
    // les yeux : énormes, dorés, à la pupille en barre ; ils s'ouvrent et suivent ce qui approche
    const eyes = [];
    for (const sd of [1, -1]) { const e = F.oeil(1.75, mat2); e.g.position.set(sd * 4.25, 5.5, 1.3); e.g.rotation.y = sd * 1.32; G.add(e.g); eyes.push(e); }
    tex.repeat.set(3, 1); glow.repeat.set(3, 1);
    G.ab = { uni, mats: [mat, mat2], mantle, ARM, eyes, open: 0, blink: 0, next: 6 };
    return G;
  };

  /* =====================  LA VIE DE TOUT CE MONDE  ===================== */
  AB.buildFauna = function (E, W, G) {
    const scene = E.scene, M = AB.MAP, rnd = AB.rng(4242), hi = AB.quality === 'haut', FA = { animals: [], targets: [] };
    const fwd = new T.Vector3(), pA = new T.Vector3(), pB = new T.Vector3(), qA = new T.Quaternion(), qB = new T.Quaternion(), qI = new T.Quaternion();
    // un animal qui suit une boucle : centre, rayons, profondeur, vitesse
    const add = (model, o) => {
      const piv = new T.Group(); model.rotation.y = -Math.PI / 2; piv.add(model); if (o.scale) piv.scale.setScalar(o.scale); scene.add(piv);
      const a = Object.assign({ piv, model, th: rnd() * 6.28, ph: rnd() * 6 }, o); a.L = model.ab.L * (o.scale || 1); FA.animals.push(a); return a;
    };
    const posOn = (a, th, out) => {
      const wob = 1 + 0.12 * Math.sin(th * 3 + a.ph);
      out.set(a.cx + Math.cos(th) * a.rx * wob, 0, a.cz + Math.sin(th) * a.rz * wob);
      out.y = -(a.d0 + a.d1 * (0.5 + 0.5 * Math.sin(th * (a.dn || 1) + a.ph)));
      if (a.off) { out.x += a.off[0]; out.y += a.off[1]; out.z += a.off[2]; }
      const gy = AB.groundY(out.x, out.z) + (a.clear || 6); if (out.y < gy) out.y = gy;
      return out;
    };
    const cache = {}, get = (k) => (cache[k] = cache[k] || F[k]());
    const clone = (k) => clone2(get(k));

    // baleines à bosse : une mère et son petit, et un adulte plus au large
    const b0 = F.baleine({});
    add(b0, { nom: 'baleine', cx: 40, cz: 70, rx: 135, rz: 105, d0: 9, d1: 16, v: 2.1, freq: 0.9 });
    add(clone2(b0), { nom: 'baleine', cx: 40, cz: 70, rx: 135, rz: 105, d0: 9, d1: 16, v: 2.1, freq: 1.3, scale: 0.52, off: [5, 3.2, -4], link: 0, lag: 0.07 });
    add(clone2(b0), { nom: 'baleine', cx: -120, cz: 260, rx: 190, rz: 150, d0: 22, d1: 30, v: 2.4, freq: 0.9 });
    function clone2(src) { const g = src.clone(true); g.ab = src.ab; return g; }
    // le rorqual bleu : il croise lentement au-dessus du carillon
    add(get('rorqual'), { nom: 'rorqual', cx: -30, cz: 300, rx: 215, rz: 160, d0: 40, d1: 46, v: 3.1, freq: 0.6, clear: 20 });
    // cachalots : ils plongent du crépuscule vers les abysses
    add(get('cachalot'), { nom: 'cachalot', cx: 30, cz: 430, rx: 170, rz: 150, d0: 70, d1: 150, v: 2.6, freq: 0.8, clear: 14 });
    add(clone('cachalot'), { nom: 'cachalot', cx: -60, cz: 520, rx: 150, rz: 110, d0: 120, d1: 120, v: 2.3, freq: 0.8, clear: 14, scale: 0.86 });
    // orques : une troupe rapide le long de la banquise (ronde déplacée le 21/12 : elle traversait trois icebergs)
    for (let i = 0; i < 5; i++) add(i ? clone('orque') : get('orque'), { nom: 'orque', cx: -70, cz: 190, rx: 200, rz: 170, d0: 7, d1: 16, dn: 3, v: 5.2, freq: 2.2, scale: 0.8 + ((i * 7) % 5) * 0.07, off: [(i % 2 ? 1 : -1) * (3 + i * 2.2), -i * 0.8, -i * 4.5], link: i ? FA.animals.length - i : undefined, lag: i * 0.012 });
    // narvals : sous la glace, près des trous
    for (let i = 0; i < 6; i++) add(i ? clone('narval') : get('narval'), { nom: 'narval', cx: 150, cz: -110, rx: 60, rz: 64, d0: 5, d1: 12, dn: 2, v: 2.6, freq: 1.8, scale: 0.9 + (i % 3) * 0.08, off: [(i % 2 ? 1 : -1) * (1.5 + i), -i * 0.5, -i * 2.6], link: i ? FA.animals.length - i : undefined, lag: i * 0.02 });
    // sans ombre portée, mais les grands animaux masquent bien la lumière : rien à faire de plus

    /* ----- en grand nombre : manchots et poissons ----- */
    const mk = (k, n) => { const src = get(k), body = src.children[0], m = new T.InstancedMesh(body.geometry, body.material, n); m.frustumCulled = false; m.ab = src.ab; scene.add(m); return m; };
    const mat4 = new T.Matrix4(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
    const vEch = new T.Vector3();      // l'échelle a son propre vecteur : avec pA, elle écrasait la position (tous les manchots et les poissons au même point, jusqu'au 21/12)
    const setI = (m, i, p, f, s) => { X.copy(f).normalize(); Z.crossVectors(X, UP).normalize(); Y.crossVectors(Z, X); mat4.makeBasis(X, Y, Z); mat4.scale(vEch.set(s, s, s)); mat4.setPosition(p); m.setMatrixAt(i, mat4); };
    const NPg = 16, peng = mk('manchot', NPg), pengs = [];
    for (let i = 0; i < NPg; i++) pengs.push({ r: 9 + rnd() * 22, th: rnd() * 6.28, w: (rnd() < 0.5 ? 1 : -1) * (0.22 + rnd() * 0.2), d: 2.5 + rnd() * 9, ph: rnd() * 6, s: 1.3 + rnd() * 0.35 });
    const schools = [[-34, -24, 55], [95, -46, 185], [-120, -74, 330], [40, -110, 420]].map((c, k) => {
      const n = hi ? 240 : 110, m = mk('poisson', n), fish = [];
      for (let i = 0; i < n; i++) fish.push({ r: 1.5 + Math.pow(rnd(), 0.7) * 8.5, th: rnd() * 6.28, h: (rnd() - 0.5) * 9, w: 0.5 + rnd() * 0.4, s: 0.8 + rnd() * 0.6, ph: rnd() * 6 });
      return { m, fish, cx: c[0], y: c[1], cz: c[2], k, sc: 0, c: new T.Vector3(c[0], c[1], c[2]) };
    });

    /* ----- les méduses ----- */
    const jl = [];
    for (let i = 0; i < (hi ? 70 : 36); i++) {
      const a = rnd() * 6.28, r = Math.sqrt(rnd()) * M.R * 0.9, x = M.cx + Math.cos(a) * r, z = M.cz + Math.sin(a) * r, gd = AB.depthAt(x, z), d = 12 + rnd() * Math.max(10, gd - 24), hue = rnd();
      jl.push({ x, y: -d, z, s: 0.5 + rnd() * rnd() * 2.2, ry: rnd() * 6.28, tilt: (rnd() - 0.5) * 0.4, col: hue < 0.4 ? [0.55, 0.85, 1.0] : hue < 0.7 ? [1.0, 0.5, 0.75] : [0.7, 0.55, 1.0] });
    }
    for (let i = 0; i < 9; i++) jl.push({ x: 18 + Math.cos(i * 2.2) * (12 + i * 2), y: -16 - (i % 4) * 4, z: 46 + Math.sin(i * 2.2) * (12 + i * 2), s: 0.7 + (i % 3) * 0.4, ry: i, col: i % 2 ? [0.55, 0.85, 1.0] : [1.0, 0.55, 0.78] });
    for (const g of [[-60, -52, 205, 6], [20, -78, 285, 8.5], [-130, -95, 330, 7], [40, -120, 400, 10], [-70, -150, 470, 8], [110, -190, 560, 11], [150, -230, 600, 9]]) jl.push({ x: g[0], y: g[1], z: g[2], s: g[3], ry: g[0], col: g[3] > 8.2 ? [1.0, 0.45, 0.8] : [0.45, 0.85, 1.0] });
    scene.add(F.meduses(jl)); FA.jellies = jl;

    /* ----- la pieuvre géante, au fond de son antre ----- */
    const oct = F.pieuvre(); oct.scale.setScalar(3.2); oct.position.set(M.antre[0], AB.groundY(M.antre[0], M.antre[2]) + 1.5, M.antre[2]); oct.rotation.y = 2.356; scene.add(oct); FA.oct = oct;

    /* ----- ce que l'on peut observer : où c'est, de quelle distance ----- */
    const T_ = (id, r, get) => FA.targets.push({ id, r, get });
    T_('rorqual', 70, (o) => { for (const a of FA.animals) if (a.nom === 'rorqual') o.p.copy(a.piv.position); });
    T_('baleine', 46, (o) => { let b = 1e9; for (const a of FA.animals) if (a.nom === 'baleine') { const d = a.piv.position.distanceTo(o.ref); if (d < b) { b = d; o.p.copy(a.piv.position); } } });
    T_('cachalot', 50, (o) => { let b = 1e9; for (const a of FA.animals) if (a.nom === 'cachalot') { const d = a.piv.position.distanceTo(o.ref); if (d < b) { b = d; o.p.copy(a.piv.position); } } });
    T_('orque', 34, (o) => { let b = 1e9; for (const a of FA.animals) if (a.nom === 'orque') { const d = a.piv.position.distanceTo(o.ref); if (d < b) { b = d; o.p.copy(a.piv.position); } } });
    T_('narval', 28, (o) => { let b = 1e9; for (const a of FA.animals) if (a.nom === 'narval') { const d = a.piv.position.distanceTo(o.ref); if (d < b) { b = d; o.p.copy(a.piv.position); } } });
    T_('manchot', 22, (o) => { let b = 1e9; for (const q of pengP) { const d = q.distanceTo(o.ref); if (d < b) { b = d; o.p.copy(q); } } });   // le plus proche (avant le 21/12 : toujours le premier)
    T_('poisson', 24, (o) => { let b = 1e9; for (const s of schools) { const d = pB.copy(s.c).distanceTo(o.ref); if (d < b) { b = d; o.p.copy(pB); } } });
    T_('meduse', 16, (o) => { let b = 1e9; for (const j of jl) { const d = pB.set(j.x, j.y, j.z).distanceTo(o.ref); if (d < b) { b = d; o.p.copy(pB); o.k = (0.8 + 2 * j.s) / 3; } } });      // k : sa taille (de la petite méduse du départ aux géantes des abysses)
    T_('pieuvre', 150, (o) => { o.p.copy(oct.position); o.p.y += 17; });
    T_('cheminees', 48, (o) => { const v = G.vents[0]; o.p.set(v.x, v.y - 6, v.z); });
    T_('squelette', 30, (o) => { o.p.copy(G.bones.position); o.p.y += 1.5; });
    const pengP = Array.from({ length: NPg }, () => new T.Vector3(0, -6, 0));

    FA.update = function (dt, t, sub) {
      for (const a of FA.animals) {
        if (a.link !== undefined) a.th = FA.animals[a.link].th - a.lag; else a.th += (a.v * dt) / ((a.rx + a.rz) * 0.5);
        posOn(a, a.th, pA); posOn(a, a.th + 0.02, pB);
        a.piv.position.copy(pA); a.piv.lookAt(pB);
        a.model.ab.uni.value.x = t * a.freq * 1.6 + a.ph;       // même matière pour tout le groupe : même battement
      }
      // manchots : ils filent en rond sous le trou du départ, en bonds
      peng.ab.uni.value.x = t * 9;
      for (let i = 0; i < NPg; i++) {
        const q = pengs[i]; q.th += q.w * dt;
        pA.set(Math.cos(q.th) * q.r, -q.d - 2.2 * Math.sin(q.th * 5 + q.ph), Math.sin(q.th) * q.r);
        fwd.set(-Math.sin(q.th) * q.w, -2.2 * Math.cos(q.th * 5 + q.ph) * 5 * q.w / q.r, Math.cos(q.th) * q.w);
        setI(peng, i, pA, fwd, q.s); pengP[i].copy(pA);
      }
      peng.instanceMatrix.needsUpdate = true;
      // bancs : une ronde serrée, qui s'écarte quand le sous-marin approche
      for (const s of schools) {
        const cx = s.cx + Math.sin(t * 0.05 + s.k) * 14, cz = s.cz + Math.cos(t * 0.04 + s.k * 2) * 14, cy = Math.min(-8, Math.max(s.y, AB.groundY(cx, cz) + 8)) + Math.sin(t * 0.07 + s.k) * 2;      // jamais dans le sol
        s.c.set(cx, cy, cz);
        const near = AB.clamp(1 - pB.set(cx, cy, cz).distanceTo(sub) / 16, 0, 1); s.sc += (near - s.sc) * Math.min(1, dt * 3);
        s.m.ab.uni.value.x = t * 11;
        for (let i = 0; i < s.fish.length; i++) {
          const q = s.fish[i]; q.th += (q.w / Math.sqrt(q.r)) * dt * (1 + s.sc * 2.5); const r = q.r * (1 + s.sc * 1.6);
          pA.set(cx + Math.cos(q.th) * r, cy + q.h * (1 + s.sc * 0.5) + Math.sin(t * 0.8 + q.ph) * 0.4, cz + Math.sin(q.th) * r);
          fwd.set(-Math.sin(q.th), Math.cos(t * 0.8 + q.ph) * 0.08, Math.cos(q.th)); setI(s.m, i, pA, fwd, q.s);
        }
        s.m.instanceMatrix.needsUpdate = true;
      }
      // la pieuvre : lente, puis elle s'anime et rougit quand on approche
      const od = oct.position.distanceTo(sub), ex = AB.clamp(1 - (od - 50) / 120, 0, 1), ud = oct.ab;
      ud.uni.value.x += dt * (0.7 + ex * 2.4); ud.uni.value.y = ex; ud.uni.value.w += (AB.clamp((150 - od) / 60, 0, 1) - ud.uni.value.w) * Math.min(1, dt * 0.7); FA.eveil = ex;
      ud.mats[0].emissiveIntensity = 3.0 + 1.8 * Math.sin(t * 1.1) + ex * 3.0; ud.mats[1].emissiveIntensity = 0.012 + ex * (0.03 + 0.012 * Math.sin(t * 2.3));
      ud.mantle.scale.set(1 + 0.03 * Math.sin(t * 0.9), 1 + 0.05 * Math.sin(t * 0.9 + 1), 1 + 0.04 * Math.sin(t * 0.9 + 2));
      // les yeux : clos au loin ; ils s'ouvrent lentement quand on approche, clignent, suivent le sous-marin
      ud.open += (AB.smooth(200, 125, od) - ud.open) * Math.min(1, dt * 0.8);
      if (t > ud.next) { ud.blink = 0.3; ud.next = t + 4 + rnd() * 7; } ud.blink = Math.max(0, ud.blink - dt);
      const op = ud.open * (1 - (ud.blink > 0 ? Math.sin(Math.PI * (1 - ud.blink / 0.3)) : 0)), lampK = AB.U.uLampOn.value * AB.smooth(150, 40, od);
      for (const e of ud.eyes) {
        e.up.rotation.x = AB.lerp(0.17, -0.74, op); e.lo.rotation.x = AB.lerp(-0.17, 0.52, op);
        qA.copy(e.ball.quaternion); e.ball.lookAt(sub); e.ball.quaternion.slerp(qI, 0.3); qB.copy(e.ball.quaternion); e.ball.quaternion.copy(qA).slerp(qB, Math.min(1, dt * 2.2));
        e.uni.value.y = AB.lerp(1.7, 0.5, lampK); e.uni.value.z = 0.06 + 1.25 * ud.open * (0.75 + 0.25 * Math.sin(t * 1.3)) * (1 - 0.75 * lampK);
      }
      FA.eyeOpen = ud.open;
    };
    return FA;
  };
})();
