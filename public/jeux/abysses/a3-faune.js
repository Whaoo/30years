/* Sous la banquise — 3. la faune : les outils de modelage (corps, nageoires, peau, nage)
   et les grands cétacés. Chaque animal regarde vers +X, son dos vers +Y ; les tailles sont en mètres. */
(function () {
  'use strict';
  const T = window.THREE, AB = window.AB;
  const F = (AB.faune = {});

  /* ----- un corps : des sections posées le long de la colonne, reliées en douceur -----
     sections : { u (0 = museau, 1 = queue), t (hauteur au-dessus de l'axe), b (en dessous), w (demi-largeur), n (rondeur), y (décalage) }
     en fractions de la longueur L. */
  F.profile = function (S, L) {
    const val = (k, u) => {
      let i = 0; while (i < S.length - 2 && u > S[i + 1].u) i++;
      const a = S[i], b = S[i + 1], p = S[Math.max(0, i - 1)], q = S[Math.min(S.length - 1, i + 2)], h = b.u - a.u, t = AB.clamp((u - a.u) / h, 0, 1);
      const g = (s) => (s[k] === undefined ? (k === 'n' ? 2 : 0) : s[k]);
      const m0 = ((g(b) - g(p)) / (b.u - p.u || 1)) * h, m1 = ((g(q) - g(a)) / (q.u - a.u || 1)) * h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * g(a) + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * g(b) + (t3 - t2) * m1;
    };
    // point de la peau : u le long du corps, v autour (0 = dos, 0.25 = flanc gauche (+Z), 0.5 = ventre)
    const at = (u, v, out) => {
      const a = v * 6.2831853, c = Math.cos(a), s = Math.sin(a), n = Math.max(1.4, val('n', u)), e = 2 / n;
      const t = Math.max(0, val('t', u)), b = Math.max(0, val('b', u)), w = Math.max(0, val('w', u));
      const y = Math.sign(c) * Math.pow(Math.abs(c), e) * (c >= 0 ? t : b) + val('y', u), z = Math.sign(s) * Math.pow(Math.abs(s), e) * w;
      return (out || new T.Vector3()).set((0.5 - u) * L, y * L, z * L);
    };
    return { at, val, L };
  };
  F.loft = function (P, nu, nv) {
    const pos = [], uv = [], idx = [], v3 = new T.Vector3();
    for (let i = 0; i <= nu; i++) {
      const k = i / nu, u = 0.5 - 0.5 * Math.cos(k * Math.PI) * (0.35) - (0.5 - k) * 0.65;      // plus de sections près du museau et de la queue
      for (let j = 0; j <= nv; j++) { P.at(u, j / nv, v3); pos.push(v3.x, v3.y, v3.z); uv.push(u, j / nv); }
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return AB.weld(g);
  };

  /* ----- une nageoire : une lame qui part de la base (y = 0) vers sa pointe (+Y), bord d'attaque vers +X -----
     o : { span, n, chord(t), sweep(t) (recul du bord d'attaque), thick, bend(t) (courbure hors du plan), uv: [u, v] (couleur prise sur la peau) } */
  F.fin = function (o) {
    const n = o.n || 18, nv = 12, pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, c = Math.max(0.004, o.chord(t)), sw = o.sweep ? o.sweep(t) : 0, bd = o.bend ? o.bend(t) : 0;
      for (let j = 0; j <= nv; j++) {
        const a = (j / nv) * 6.2831853, q = (1 - Math.cos(a)) / 2;
        pos.push(-sw - c * q, t * o.span, Math.sin(a) * c * (o.thick || 0.1) * (0.62 + 0.38 * Math.cos(a)) + bd);
        if (o.uv) uv.push(o.uv[0], o.uv[1]); else { let k = 0.25 + 0.25 * (j <= nv / 2 ? q : 2 - q); if (o.flip) k = 1 - k; uv.push(t, o.dark && k < 0.5 ? 0.08 : k); }
      }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return AB.weld(g);
  };
  // pose une nageoire : base au point p, pointe vers dir, bord d'attaque au plus près de « avant »
  F.place = function (g, p, dir, avant, twist) {
    const y = dir.clone().normalize(), f = (avant || new T.Vector3(1, 0, 0)).clone();
    const x = f.sub(y.clone().multiplyScalar(f.dot(y))).normalize(), z = new T.Vector3().crossVectors(x, y);
    const m = new T.Matrix4().makeBasis(x, y, z); if (twist) m.multiply(new T.Matrix4().makeRotationY(twist));
    m.setPosition(p); g.applyMatrix4(m); return g;
  };

  /* ----- la nage : l'arrière du corps ondule (de haut en bas pour un cétacé, de côté pour un poisson) -----
     uSwim = (phase, amplitude en mètres, longueur, 0 vertical / 1 latéral) */
  F.swim = function (mat, uni) {
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (s, r) => {
      if (prev) prev(s, r);
      s.uniforms.uSwim = uni;
      s.vertexShader = 'uniform vec4 uSwim;\n' + s.vertexShader
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          float abPh = uSwim.x;
          #ifdef USE_INSTANCING
            abPh += instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23 + instanceMatrix[3].y * 0.31;
          #endif
          float abS = clamp((uSwim.z * 0.22 - position.x) / (uSwim.z * 0.72), 0.0, 1.0);
          float abW = abPh - 2.4 * abS;
          float abF = uSwim.y * (abS * abS * sin(abW) + 0.10 * sin(abPh + 1.2) * clamp(position.x / uSwim.z * 2.0, -0.2, 1.0));
          float abG = uSwim.y * (2.0 * abS * sin(abW) - 2.4 * abS * abS * cos(abW)) * (-1.0 / (uSwim.z * 0.72));
          if (uSwim.w < 0.5) objectNormal.x -= abG * objectNormal.y; else objectNormal.x -= abG * objectNormal.z;`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n if (uSwim.w < 0.5) transformed.y += abF; else transformed.z += abF;');
    };
    return mat;
  };

  /* ----- la peau peinte : couleur et relief calculés point par point (u le long du corps, a = 0 au dos, 1 au ventre) ----- */
  F.skin = function (w, h, fn) {
    const cc = AB.canvas(w, h, () => {}), cb = AB.canvas(w, h, () => {}), gc = cc.getContext('2d'), gb = cb.getContext('2d');
    const ic = gc.createImageData(w, h), ib = gb.createImageData(w, h), o = [0, 0, 0, 0];
    for (let y = 0; y < h; y++) {
      const v = (y + 0.5) / h, a = v < 0.5 ? v * 2 : (1 - v) * 2;
      for (let x = 0; x < w; x++) {
        fn((x + 0.5) / w, a, o, v < 0.5 ? 1 : -1);
        const i = (y * w + x) * 4;
        ic.data[i] = o[0]; ic.data[i + 1] = o[1]; ic.data[i + 2] = o[2]; ic.data[i + 3] = 255;
        ib.data[i] = ib.data[i + 1] = ib.data[i + 2] = o[3]; ib.data[i + 3] = 255;
      }
    }
    gc.putImageData(ic, 0, 0); gb.putImageData(ib, 0, 0);
    return { cc, cb, gc, gb, w, h };
  };

  /* =====================  LA BALEINE À BOSSE  ===================== */
  F.baleine = function (o) {
    o = o || {};
    const L = o.L || 13.5, rnd = AB.rng(o.seed || 4);
    const P = F.profile([
      { u: 0.0, t: 0.004, b: 0.006, w: 0.006, n: 2.0, y: -0.014 },
      { u: 0.012, t: 0.015, b: 0.030, w: 0.028, n: 2.2, y: -0.014 },
      { u: 0.05, t: 0.029, b: 0.064, w: 0.056, n: 2.5, y: -0.012 },
      { u: 0.11, t: 0.044, b: 0.096, w: 0.080, n: 2.6, y: -0.007 },
      { u: 0.17, t: 0.060, b: 0.116, w: 0.096, n: 2.5, y: -0.003 },
      { u: 0.205, t: 0.073, b: 0.123, w: 0.103, n: 2.4, y: -0.001 },
      { u: 0.25, t: 0.074, b: 0.127, w: 0.109, n: 2.3, y: 0.0 },
      { u: 0.32, t: 0.088, b: 0.124, w: 0.113, n: 2.2, y: 0.002 },
      { u: 0.40, t: 0.099, b: 0.114, w: 0.110, n: 2.15, y: 0.004 },
      { u: 0.49, t: 0.101, b: 0.099, w: 0.100, n: 2.1, y: 0.005 },
      { u: 0.58, t: 0.094, b: 0.082, w: 0.083, n: 2.05, y: 0.006 },
      { u: 0.66, t: 0.083, b: 0.066, w: 0.064, n: 2.0, y: 0.007 },
      { u: 0.74, t: 0.064, b: 0.052, w: 0.045, n: 2.0, y: 0.007 },
      { u: 0.82, t: 0.050, b: 0.041, w: 0.029, n: 2.0, y: 0.006 },
      { u: 0.89, t: 0.038, b: 0.032, w: 0.019, n: 2.0, y: 0.005 },
      { u: 0.94, t: 0.027, b: 0.024, w: 0.014, n: 2.0, y: 0.004 },
      { u: 0.975, t: 0.014, b: 0.013, w: 0.013, n: 2.0, y: 0.003 },
      { u: 1.0, t: 0.003, b: 0.003, w: 0.004, n: 2.0, y: 0.003 },
    ], L);

    // la ligne de la bouche (angle a selon u) et la limite du ventre clair
    const gape = (u) => 0.40 + 0.13 * Math.pow(AB.clamp(u / 0.265, 0, 1), 2.2) - 0.07 * Math.sin(AB.clamp(u / 0.265, 0, 1) * Math.PI);
    const EYE = { u: 0.268, a: 0.52 };
    const sk = F.skin(1024, 512, (u, a, out, side) => {
      const n1 = AB.fbm(u * 26 + 3, a * 9 + side * 5, 4), n2 = AB.fbm(u * 90, a * 38 + side * 9, 3), n3 = AB.fbm(u * 7 + 40, a * 3 + side, 3);
      let edge = 0.60 + 0.13 * (n3 - 0.5) + 0.20 * AB.smooth(0.46, 0.78, u) + 0.5 * AB.smooth(0.8, 0.95, u);
      let white = AB.smooth(edge - 0.035, edge + 0.045, a + (n1 - 0.5) * 0.10);
      white *= 0.86 + 0.14 * n2;
      // dos : ardoise sombre, un peu plus claire sur les flancs
      const mo = AB.fbm(u * 60 + 7, a * 22 + side * 3, 4), pa = AB.smooth(0.52, 0.7, AB.fbm(u * 9 + 2, a * 4 + side * 7, 3));
      let r = 24 + 16 * a + 22 * (n1 - 0.4) + 16 * (mo - 0.5) + 14 * pa, g = 31 + 20 * a + 24 * (n1 - 0.4) + 17 * (mo - 0.5) + 15 * pa, b = 40 + 26 * a + 26 * (n1 - 0.4) + 18 * (mo - 0.5) + 16 * pa, bump = 128 + (n2 - 0.5) * 30 + (n1 - 0.5) * 22 + (mo - 0.5) * 20;
      const wr = 180 + 30 * n2, wg = 185 + 28 * n2, wb = 182 + 26 * n2;
      r += (wr - r) * white; g += (wg - g) * white; b += (wb - b) * white;
      // sillons de la gorge, du menton au nombril
      const lower = a - gape(Math.min(u, 0.265));
      if (u < 0.56 && lower > 0.035) {
        const k = AB.smooth(0.035, 0.10, lower) * (1 - AB.smooth(0.44, 0.56, u)) * AB.smooth(0.0, 0.03, u);
        const st = Math.abs(Math.sin((a + 0.012 * Math.sin(u * 22)) * Math.PI * 15.5)), gr = (1 - AB.smooth(0.0, 0.34, st)) * k;
        r *= 1 - 0.50 * gr; g *= 1 - 0.52 * gr; b *= 1 - 0.48 * gr; r += 14 * gr * white; bump -= 70 * gr; bump += 16 * k * AB.smooth(0.34, 1, st);
      }
      // la bouche : un trait sombre, la lèvre claire juste dessous
      if (u < 0.272) {
        const dm = (a - gape(u)) * 512;
        const line = Math.exp(-dm * dm / 5) * AB.smooth(0.0, 0.012, u), lip = Math.exp(-(dm - 5) * (dm - 5) / 14) * 0.35;
        r = r * (1 - 0.8 * line) + 40 * lip; g = g * (1 - 0.8 * line) + 42 * lip; b = b * (1 - 0.8 * line) + 44 * lip; bump -= 90 * line; bump += 30 * lip;
      }
      // taches blanches (balanes, cicatrices) sur le menton et le bout du museau
      if (u < 0.2) { const sp = AB.noise(u * 240, a * 120 + side * 30); if (sp > 0.82 && n1 > 0.42) { const k = (sp - 0.82) * 5 * (1 - u / 0.2); r += (225 - r) * k; g += (228 - g) * k; b += (222 - b) * k; bump += 50 * k; } }
      // l'œil : paupière sombre cerclée de clair
      const du = (u - EYE.u) * 1024, da = (a - EYE.a) * 256, de = Math.sqrt(du * du + da * da);
      if (de < 9) { const k = AB.smooth(9, 5, de); r += (70 - r) * k * 0.5; g += (76 - g) * k * 0.5; b += (84 - b) * k * 0.5; bump += 40 * k; }
      out[0] = r; out[1] = g; out[2] = b; out[3] = AB.clamp(bump, 0, 255);
    });
    // griffures claires sur le dos et les flancs
    const g2 = sk.gc; g2.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const x = rnd() * 1024, y = (rnd() < 0.5 ? rnd() * 150 : 512 - rnd() * 150), len = 10 + rnd() * 60, an = (rnd() - 0.5) * 0.9;
      g2.strokeStyle = 'rgba(190,205,215,' + (0.05 + rnd() * 0.13) + ')'; g2.lineWidth = 0.6 + rnd() * 1.2;
      g2.beginPath(); g2.moveTo(x, y); g2.quadraticCurveTo(x + Math.cos(an) * len * 0.5, y + Math.sin(an) * len * 0.5 + (rnd() - 0.5) * 8, x + Math.cos(an) * len, y + Math.sin(an) * len); g2.stroke();
    }
    const map = AB.tex(sk.cc, { clamp: true, aniso: 8 }), bump = AB.tex(sk.cb, { clamp: true, data: true });
    const uni = { value: new T.Vector4(0, L * 0.085, L, 0) };
    const mat = F.swim(new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 0.07, roughness: 0.62, metalness: 0.0 }), uni);

    const parts = [F.loft(P, 150, 72)];
    // tubercules du museau et de la mâchoire : de petites bosses, chacune de la couleur de la peau à cet endroit
    const knob = (u, a, side, r) => {
      const v = side > 0 ? a / 2 : 1 - a / 2, p = P.at(u, v), q = P.at(u, v + 0.004), q2 = P.at(u + 0.004, v);
      const nrm = new T.Vector3().crossVectors(q.sub(p), q2.sub(p)).normalize(); if (nrm.dot(new T.Vector3(0, p.y, p.z)) < 0) nrm.negate();
      const s = new T.SphereGeometry(r, 9, 7); s.scale(1.25, 1.25, 0.62);
      s.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), nrm)); s.translate(p.x + nrm.x * r * 0.1, p.y + nrm.y * r * 0.1, p.z + nrm.z * r * 0.1);
      const uvA = s.attributes.uv; for (let i = 0; i < uvA.count; i++) uvA.setXY(i, u, v);
      parts.push(s);
    };
    for (let i = 0; i < 7; i++) knob(0.022 + i * 0.026, 0.0, 1, 0.065 + rnd() * 0.025);
    for (const sd of [1, -1]) {
      for (let i = 0; i < 8; i++) knob(0.018 + i * 0.027 + rnd() * 0.006, 0.16 + i * 0.012, sd, 0.06 + rnd() * 0.03);
      for (let i = 0; i < 6; i++) knob(0.03 + i * 0.032 + rnd() * 0.006, 0.30 + i * 0.008, sd, 0.05 + rnd() * 0.02);
      for (let i = 0; i < 7; i++) knob(0.015 + i * 0.028 + rnd() * 0.008, 0.60 + rnd() * 0.06 + i * 0.004, sd, 0.055 + rnd() * 0.03);
    }
    // aileron dorsal, posé sur sa bosse
    const dp = P.at(0.665, 0);
    parts.push(F.place(F.fin({ span: L * 0.034, n: 10, thick: 0.16, uv: [0.66, 0.02], chord: (t) => L * 0.075 * (1 - t * 0.82) * Math.sqrt(1 - Math.pow(t, 5)), sweep: (t) => L * 0.045 * Math.pow(t, 1.5) }),
      new T.Vector3(dp.x + L * 0.035, dp.y - L * 0.006, 0), new T.Vector3(-0.15, 1, 0)));
    const body = new T.Mesh(AB.merge(parts), mat);

    // les nageoires : peau à part (dessus sombre moucheté, dessous blanc)
    const fsk = AB.tex(AB.canvas(256, 256, (g, w, h) => {
      const im = g.createImageData(w, h), d = im.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const u = x / w, v = y / h, n = AB.fbm(u * 14, v * 14, 4), n2 = AB.fbm(u * 50 + 9, v * 50, 3);
        let k = AB.smooth(0.40, 0.56, v + (n - 0.5) * 0.25);                         // v < 0.5 : dessus ; au-delà : dessous, blanc
        k = Math.max(k, AB.smooth(0.30, 0.52, n + u * 0.25) * 0.92 * AB.smooth(0.14, 0.24, v));                 // le dessus est blanc lui aussi, taché de sombre vers la base
        const dk = 30 + 26 * n, i = (y * w + x) * 4, wh = 176 + 28 * n2;
        d[i] = dk + (wh - dk) * k; d[i + 1] = dk + 8 + (wh + 3 - dk - 8) * k; d[i + 2] = dk + 16 + (wh - 2 - dk - 16) * k; d[i + 3] = 255;
      }
      g.putImageData(im, 0, 0);
    }), { clamp: true });
    const fmat = F.swim(new T.MeshStandardMaterial({ map: fsk, roughness: 0.5, metalness: 0 }), uni);
    const fins = [];
    for (const sd of [1, -1]) {
      // pectorale : un tiers du corps, bord d'attaque bosselé
      const pp = P.at(0.335, sd > 0 ? 0.355 : 0.645), span = L * 0.31;
      fins.push(F.place(F.fin({
        span, n: 30, thick: 0.085, flip: sd < 0,
        chord: (t) => L * 0.088 * (1 - 0.46 * t) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 7))) * (0.55 + 0.45 * AB.smooth(0, 0.07, t)) + L * 0.0026 * Math.sin(t * 24),
        sweep: (t) => L * 0.045 * t * t - L * 0.0026 * Math.sin(t * 24) - L * 0.0012 * Math.sin(t * 53),
        bend: (t) => -sd * L * 0.028 * t * t,
      }), new T.Vector3(pp.x, pp.y + L * 0.004, pp.z * 0.90), new T.Vector3(-0.38, -0.46, sd * 0.80), new T.Vector3(1, 0.2, 0), sd * 0.3));
      // demi-queue : large, en flèche, le bord de fuite dentelé
      const fl = F.fin({
        span: L * 0.172, n: 22, thick: 0.07, flip: sd < 0, dark: true,
        chord: (t) => L * 0.098 * (1 - 0.78 * Math.pow(t, 0.9)) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 9))) * (0.60 + 0.40 * AB.smooth(-0.02, 0.16, t)) + L * 0.0028 * Math.sin(t * 46) * (1 - t),
        sweep: (t) => L * 0.062 * Math.pow(t, 1.35), bend: (t) => 0,
      });
      fl.rotateX(Math.PI / 2 * sd);            // la lame se couche à l'horizontale, vers +Z ou -Z
      fl.translate(-L * 0.5 + L * 0.085, L * 0.003, 0); fins.push(fl);
    }
    const finMesh = new T.Mesh(AB.weld(AB.merge(fins)), fmat);
    // les yeux
    const eyes = new T.Group();
    for (const sd of [1, -1]) {
      const e = new T.Mesh(new T.SphereGeometry(L * 0.0042, 14, 10), new T.MeshStandardMaterial({ color: 0x07090c, roughness: 0.12 }));
      const ep = P.at(EYE.u, sd > 0 ? EYE.a / 2 : 1 - EYE.a / 2); e.position.set(ep.x, ep.y, ep.z * 0.992); eyes.add(e);
    }
    const G = new T.Group(); G.add(body, finMesh, eyes);
    G.ab = { L, uni, nom: 'baleine' };
    return G;
  };
})();
