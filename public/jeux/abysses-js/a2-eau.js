/* Sous la banquise — 2. l'eau : la surface vue du dessous, la banquise, les icebergs,
   les rayons de lumière et les poussières en suspension. */
(function () {
  'use strict';
  const T = window.THREE, AB = window.AB;

  // normales adoucies là où deux sommets occupent le même point (coutures des formes fermées)
  AB.weld = function (geo) {
    geo.computeVertexNormals();
    const p = geo.attributes.position, n = geo.attributes.normal, map = new Map();
    for (let i = 0; i < p.count; i++) {
      const k = Math.round(p.getX(i) * 500) + '_' + Math.round(p.getY(i) * 500) + '_' + Math.round(p.getZ(i) * 500);
      let e = map.get(k); if (!e) map.set(k, (e = { x: 0, y: 0, z: 0, l: [] }));
      e.x += n.getX(i); e.y += n.getY(i); e.z += n.getZ(i); e.l.push(i);
    }
    for (const e of map.values()) {
      if (e.l.length < 2) continue;
      const m = Math.hypot(e.x, e.y, e.z) || 1;
      for (const i of e.l) n.setXYZ(i, e.x / m, e.y / m, e.z / m);
    }
    return geo;
  };

  // matière de glace : elle reçoit la lumière, et laisse passer le jour (aGlow) là où elle est mince
  AB.iceMaterial = function (map, bump, o) {
    const m = new T.MeshStandardMaterial(Object.assign({ color: 0x9cc4d6, roughness: 0.42, metalness: 0, map, bumpMap: bump, bumpScale: 0.6 }, o || {}));
    m.onBeforeCompile = (s) => {
      s.vertexShader = 'attribute float aGlow; varying float vGlow;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGlow = aGlow;');
      s.fragmentShader = 'varying float vGlow;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance += mix(vec3(0.16, 0.66, 1.0), vec3(0.75, 1.0, 1.0), clamp(vGlow * 1.3, 0.0, 1.0)) * vGlow * (0.15 + 1.15 * texture2D(map, vUv).g) * abAbsorb(-vFogWorld.y * 0.6) * (0.3 + fogColor.x) * 3.4;');
    };
    return m;
  };

  AB.buildWater = function (E, o) {
    o = o || {};
    const U = AB.U, W = { floes: [] }, rnd = AB.rng(20261212), scene = E.scene;
    const RW = o.radius || 760, holes = o.holes || [{ x: 0, z: 0, r: 60 }];

    /* ----- la surface vue du dessous : fenêtre de ciel au-dessus, miroir sombre sur les côtés ----- */
    const up = AB.SUN.clone().negate(), sw = Math.hypot(up.x, up.z), sa = Math.min(0.98, sw * 1.333), ca = Math.sqrt(1 - sa * sa);
    const sunAir = new T.Vector3((up.x / sw) * sa, ca, (up.z / sw) * sa);
    // le ciel : vu sous l'eau à travers la surface (sky), et vu de la surface (skyAir : braise à l'horizon, étoiles, aurore)
    const SKY = `
        const vec3 SUN_AIR = vec3(${sunAir.x.toFixed(4)}, ${sunAir.y.toFixed(4)}, ${sunAir.z.toFixed(4)});
        float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hsh(i), hsh(i + vec2(1.0, 0.0)), f.x), mix(hsh(i + vec2(0.0, 1.0)), hsh(i + vec2(1.0, 1.0)), f.x), f.y); }
        vec3 sky(vec3 d) {
          float h = clamp(d.y, 0.0, 1.0);
          vec3 c = mix(vec3(0.56, 0.56, 0.54), vec3(0.20, 0.36, 0.86), pow(h, 0.5));          // l'horizon clair, vu au bord de la fenêtre de la surface, sans brûler l'image
          float s = max(dot(d, SUN_AIR), 0.0);
          return c + vec3(1.0, 0.80, 0.52) * (pow(s, 2600.0) * 26.0 + pow(s, 240.0) * 1.0 + pow(s, 40.0) * 0.5 + pow(s, 6.0) * 0.3);       // le soleil bas, brisé par les vagues : une tache qui danse, pas des confettis blancs
        }
        vec3 skyAir(vec3 d, float t) {
          float h = clamp(d.y, 0.0, 1.0), az = 0.5 + 0.5 * dot(normalize(d.xz + vec2(1e-5)), normalize(SUN_AIR.xz));
          vec3 c = mix(mix(vec3(0.05, 0.09, 0.20), vec3(1.15, 0.50, 0.20), pow(az, 3.0)), vec3(0.006, 0.014, 0.05), pow(h, 0.42));
          vec2 sp = d.xz / (0.35 + h) * 90.0; float st = hsh(floor(sp));
          c += vec3(0.9, 0.95, 1.0) * step(0.985, st) * (1.0 - smoothstep(0.0, 0.3, length(fract(sp) - 0.5))) * (0.5 + 0.5 * sin(t * (1.0 + st * 3.0) + st * 40.0)) * smoothstep(0.05, 0.3, h) * 1.8;
          vec2 ap = d.xz / (0.25 + h);
          float cur = sin(ap.y * 3.0 + vn(ap * 1.3 + t * 0.05) * 6.0 + t * 0.1), band = vn(vec2(ap.x * 1.6 + t * 0.03, ap.y * 0.5));
          float a = smoothstep(0.55, 1.0, 0.5 + 0.5 * cur) * smoothstep(0.30, 0.70, band) * (0.55 + 0.45 * vn(vec2(ap.x * 22.0 + ap.y * 9.0, t * 0.4)));
          a *= smoothstep(0.06, 0.32, h) * (1.0 - smoothstep(0.85, 1.0, h));
          return c + (vec3(0.10, 1.0, 0.45) * (1.0 - h * 0.6) + vec3(0.55, 0.15, 0.9) * h) * a * 1.1;
        }`;
    const surfMat = new T.ShaderMaterial({
      uniforms: { uTime: U.uTime, uDay: U.uDay }, side: T.DoubleSide, fog: false,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uTime, uDay; varying vec3 vW;\n${AB.GLSL}
${SKY}
        vec2 wg(vec2 p, float t, vec2 dir, float len, float sl, float sp) { vec2 k = normalize(dir) * (6.2831853 / len); return normalize(dir) * sl * cos(dot(k, p) + t * sp); }
        float wh(vec2 p, float t){ return vn(p * 0.31 + vec2(t * 0.22, t * 0.09)) * 1.0 + vn(p * 0.83 - vec2(t * 0.28, -t * 0.19)) * 0.36 + vn(p * 2.1 + vec2(-t * 0.37, t * 0.46)) * 0.13; }
        vec3 waveN(vec2 p, float t) {
          vec2 g = wg(p, t, vec2(1.0, 0.3), 23.0, 0.09, 0.9) + wg(p, t, vec2(-0.4, 1.0), 13.0, 0.08, 1.2) + wg(p, t, vec2(0.7, -0.7), 7.1, 0.06, 1.7);
          const float e = 0.12;
          g += vec2(wh(p + vec2(e, 0.0), t) - wh(p - vec2(e, 0.0), t), wh(p + vec2(0.0, e), t) - wh(p - vec2(0.0, e), t)) / (2.0 * e) * 0.85;
          return normalize(vec3(-g.x, 1.0, -g.y));
        }
        void main(){
          vec3 V = vW - cameraPosition; float dist = length(V); V /= dist;
          if (cameraPosition.y > 0.0) {       // la mer vue du dessus : elle reflète le ciel, l'aurore et la braise de l'horizon
            vec3 nA = normalize(mix(waveN(vW.xz, uTime), vec3(0.0, 1.0, 0.0), smoothstep(25.0, 260.0, dist) * 0.8)), R = reflect(V, nA); R.y = abs(R.y);
            float F = 0.03 + 0.97 * pow(1.0 - max(dot(-V, nA), 0.0), 5.0);
            vec3 cA = mix(vec3(0.003, 0.022, 0.05) * uDay, skyAir(R, uTime), F);
            gl_FragColor = vec4(mix(cA, skyAir(normalize(vec3(V.x, 0.02, V.z)), uTime), 1.0 - exp(-dist * 0.0007)), 1.0); return;
          }
          vec3 n = normalize(mix(waveN(vW.xz, uTime), vec3(0.0, 1.0, 0.0), smoothstep(40.0, 420.0, dist) * 0.65));
          vec3 Tr = refract(V, -n, 1.333), Rf = reflect(V, -n);
          vec3 refl = abWater(Rf, cameraPosition.y, uDay) * 0.9, col;
          if (dot(Tr, Tr) < 0.5) col = refl;
          else { float F = 0.02 + 0.98 * pow(1.0 - max(dot(Tr, n), 0.0), 5.0); col = mix(sky(Tr) * uDay, refl, F); }
          vec3 e = abExt(dist); col = col * e + abWater(V, cameraPosition.y, uDay) * (1.0 - e);
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    const surf = new T.Mesh(new T.PlaneGeometry(5000, 5000).rotateX(Math.PI / 2), surfMat); surf.frustumCulled = false; surf.renderOrder = -5;
    scene.add(surf); W.surface = surf;
    // le fond : la couleur de l'eau dans toutes les directions où il n'y a rien
    const dome = new T.Mesh(new T.SphereGeometry(900, 24, 16), new T.ShaderMaterial({
      uniforms: { uDay: U.uDay, uTime: U.uTime }, side: T.BackSide, depthWrite: false, depthTest: false, fog: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); }',
      fragmentShader: 'uniform float uDay, uTime; varying vec3 vD;\n' + AB.GLSL + SKY + 'void main(){ vec3 d = normalize(vD); gl_FragColor = vec4(cameraPosition.y > 0.0 ? skyAir(d, uTime) : abWater(d, cameraPosition.y, uDay), 1.0); }',
    }));
    dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);

    /* ----- textures de glace : veines, bulles, et le relief en écailles des icebergs ----- */
    const r2 = AB.rng(77);
    const iceTex = AB.tex(AB.canvas(512, 512, (g, w, h) => {
      const im = g.createImageData(w, h), d = im.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const u = (x / w) * 6.2831853, v = (y / h) * 6.2831853;      // bruit refermé sur lui-même (pas de raccord visible)
        const n = AB.fbm(3 + Math.cos(u) * 1.6 + Math.sin(v) * 0.7, 9 + Math.sin(u) * 1.6 + Math.cos(v) * 0.7, 5);
        const m = AB.fbm(20 + Math.cos(v) * 3.1, 5 + Math.sin(v) * 3.1 + Math.cos(u) * 2.2, 4);
        const k = 150 + n * 90 + m * 30, i = (y * w + x) * 4;
        d[i] = k * 0.86; d[i + 1] = k; d[i + 2] = Math.min(255, k * 1.05); d[i + 3] = 255;
      }
      g.putImageData(im, 0, 0);
      g.lineCap = 'round';
      for (let i = 0; i < 26; i++) {       // fissures
        let x = 40 + r2() * (w - 80), y = 40 + r2() * (h - 80), a = r2() * 6.28; g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 9; k++) { a += (r2() - 0.5) * 1.1; x += Math.cos(a) * 16; y += Math.sin(a) * 16; g.lineTo(x, y); }
        g.strokeStyle = 'rgba(30,70,95,' + (0.25 + r2() * 0.3) + ')'; g.lineWidth = 0.8 + r2() * 1.6; g.stroke();
        g.strokeStyle = 'rgba(235,250,255,0.35)'; g.lineWidth = 0.6; g.stroke();
      }
      for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(245,252,255,' + (0.15 + r2() * 0.4) + ')'; g.beginPath(); g.arc(r2() * w, r2() * h, 0.5 + r2() * 1.8, 0, 7); g.fill(); }
    }), { aniso: 8 });
    const scallop = AB.tex(AB.canvas(256, 256, (g, w, h) => {
      const pts = []; const r3 = AB.rng(5); for (let i = 0; i < 46; i++) pts.push([r3() * w, r3() * h]);
      const im = g.createImageData(w, h), d = im.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let best = 1e9;
        for (const p of pts) { let dx = Math.abs(x - p[0]), dy = Math.abs(y - p[1]); dx = Math.min(dx, w - dx); dy = Math.min(dy, h - dy); const q = dx * dx + dy * dy; if (q < best) best = q; }
        const k = Math.min(255, Math.sqrt(best) * 9), i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = k; d[i + 3] = 255;
      }
      g.putImageData(im, 0, 0);
    }), { data: true });
    W.iceTex = iceTex; W.scallop = scallop;

    /* ----- les plaques de banquise ----- */
    const grid = new Map(), CELL = 90, key = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
    const near = (x, z, fn) => { const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = grid.get(cx + i + ',' + (cz + j)); if (l) for (const f of l) if (fn(f)) return true; } return false; };
    const tries = o.studio ? 0 : 5200;
    for (let i = 0; i < tries; i++) {
      const a = rnd() * 6.2832, rr = Math.sqrt(rnd()) * RW, x = (o.cx || 0) + Math.cos(a) * rr, z = (o.cz || 0) + Math.sin(a) * rr;
      const r = 7 + Math.pow(rnd(), 2.2) * 36, gap = 1.2 + rnd() * rnd() * 9;
      if (holes.some((h) => Math.hypot(x - h.x, z - h.z) < h.r + r)) continue;
      if (AB.fbm(x * 0.0045 + 11, z * 0.0045 + 3, 3) < 0.36) continue;      // grandes zones d'eau libre
      if (near(x, z, (f) => Math.hypot(x - f.x, z - f.z) < r + f.r + gap)) continue;
      const f = { x, z, r, thick: 0.5 + r * 0.045 + rnd() * 0.8, snow: 0.14 + Math.pow(rnd(), 1.4) * 0.86, ridge: rnd() < 0.3 ? { a: rnd() * 3.14, d: 3 + rnd() * 5 } : null, seed: rnd() * 100 };
      W.floes.push(f); const k = key(x, z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(f);
    }
    W.floeAt = (x, z) => { let r = null; near(x, z, (f) => { if (Math.hypot(x - f.x, z - f.z) < f.r) r = f; return false; }); return r; };
    W.iceAt = (x, z) => near(x, z, (f) => Math.hypot(x - f.x, z - f.z) < f.r * 0.93);
    // la glace à l'aplomb : épaisseur sous l'eau (0 = eau libre), pour les collisions
    W.iceDraft = (x, z) => { let d = 0; near(x, z, (f) => { const q = Math.hypot(x - f.x, z - f.z) / f.r; if (q < 1) d = Math.max(d, f.thick * (1 - q * q * 0.6) + (f.ridge ? f.ridge.d * 0.6 : 0)); return false; }); return d; };

    const chunks = new Map();
    for (const f of W.floes) {
      const ck = Math.floor(f.x / 380) + ',' + Math.floor(f.z / 380); if (!chunks.has(ck)) chunks.set(ck, { p: [], uv: [], g: [], idx: [] });
      const c = chunks.get(ck), base = c.p.length / 3, NA = 30, rings = [0.16, 0.36, 0.56, 0.74, 0.9, 1], rad = [];
      for (let k = 0; k < NA; k++) rad.push(f.r * (0.56 + 0.30 * AB.noise(f.seed + Math.cos((k / NA) * 6.2832) * 1.3, f.seed * 1.7 + Math.sin((k / NA) * 6.2832) * 1.3) + 0.16 * AB.noise(f.seed * 3 + Math.cos((k / NA) * 6.2832) * 3.4, f.seed + Math.sin((k / NA) * 6.2832) * 3.4)));
      const under = (px, pz, q) => {
        let t = f.thick * (0.22 + 0.78 * (1 - q * q)) * (0.6 + 0.9 * AB.fbm(px * 0.16, pz * 0.16, 3)) + Math.abs(AB.noise(px * 0.45, pz * 0.45) - 0.5) * 1.5 * (1 - q * q);
        if (f.ridge) { const dl = Math.abs((px - f.x) * Math.cos(f.ridge.a) + (pz - f.z) * Math.sin(f.ridge.a)); t += Math.max(0, 1 - dl / 3.2) * f.ridge.d * (0.4 + 0.9 * AB.noise(px * 0.4, pz * 0.4)) * (1 - q * q); }
        return t;
      };
      const push = (px, py, pz, t) => { c.p.push(px, py, pz); c.uv.push(px * 0.045, pz * 0.045); c.g.push(Math.exp(-t * 1.15) * f.snow * (0.45 + 1.1 * AB.fbm(px * 0.085 + 4, pz * 0.085, 2)) + 0.04); };
      const t0 = under(f.x, f.z, 0); push(f.x, -t0, f.z, t0);
      for (let j = 0; j < rings.length; j++) for (let k = 0; k < NA; k++) {
        const a = (k / NA) * 6.2832, px = f.x + Math.cos(a) * rad[k] * rings[j], pz = f.z + Math.sin(a) * rad[k] * rings[j], t = under(px, pz, rings[j]);
        push(px, -t, pz, t);
      }
      for (let k = 0; k < NA; k++) { const a = (k / NA) * 6.2832; c.p.push(f.x + Math.cos(a) * rad[k], 0.3, f.z + Math.sin(a) * rad[k]); c.uv.push(0, 0); c.g.push(0); }
      c.p.push(f.x, 0.42, f.z); c.uv.push(0.5, 0.5); c.g.push(0);            // le dessus, enneigé : on le voit quand on fait surface
      { const rb = base + 1 + rings.length * NA, tc = rb + NA; for (let k = 0; k < NA; k++) c.idx.push(tc, rb + ((k + 1) % NA), rb + k); }
      for (let k = 0; k < NA; k++) c.idx.push(base, base + 1 + k, base + 1 + ((k + 1) % NA));
      for (let j = 0; j < rings.length; j++) for (let k = 0; k < NA; k++) {
        const a = base + 1 + j * NA + k, b = base + 1 + j * NA + ((k + 1) % NA), a2 = a + NA, b2 = b + NA;
        c.idx.push(a, a2, b, b, a2, b2);
      }
    }
    const iceMat = AB.iceMaterial(iceTex, scallop, { bumpScale: 0.25 });
    W.ice = new T.Group(); scene.add(W.ice);
    for (const c of chunks.values()) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(c.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(c.uv, 2)); g.setAttribute('aGlow', new T.Float32BufferAttribute(c.g, 1));
      g.setIndex(c.idx); g.computeVertexNormals();
      W.ice.add(new T.Mesh(g, iceMat));
    }

    /* ----- les icebergs : de grandes masses bleues qui descendent dans l'eau ----- */
    W.bergs = [];
    const bergMat = AB.iceMaterial(iceTex, scallop, { color: 0x8fbfd6, roughness: 0.3, bumpScale: 1.4 });
    for (const b of o.bergs || []) {
      const g = new T.SphereGeometry(1, 56, 40), p = g.attributes.position, gl = new Float32Array(p.count), uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const n = AB.noise3(x * 1.7 + b.seed, y * 1.7, z * 1.7 + 3) * 0.55 + AB.noise3(x * 4.3 + 9, y * 4.3 + b.seed, z * 4.3) * 0.22;
        const k = (0.62 + n) * (y < 0 ? 1 - 0.25 * y * y : 1);
        p.setXYZ(i, x * k * b.rx, y * k * b.ry + b.cy, z * k * b.rz);
        gl[i] = Math.exp(Math.min(0, y * k * b.ry + b.cy) / 14) * 0.2;
        uv.setXY(i, uv.getX(i) * 9, uv.getY(i) * 6);
      }
      g.setAttribute('aGlow', new T.BufferAttribute(gl, 1)); AB.weld(g);
      const m = new T.Mesh(g, bergMat); m.position.set(b.x, 0, b.z); scene.add(m);
      W.bergs.push({ x: b.x, z: b.z, r: Math.max(b.rx, b.rz) * 0.95, bottom: b.cy - b.ry * 0.95 });
    }

    /* ----- les rayons de lumière qui tombent entre les plaques ----- */
    const NS = o.shafts || (AB.quality === 'haut' ? 90 : 46), SR = 95;
    const sg = new T.InstancedBufferGeometry(), pl = new T.PlaneGeometry(1, 1, 1, 8);
    sg.index = pl.index; sg.setAttribute('position', pl.attributes.position); sg.setAttribute('uv', pl.attributes.uv);
    const aBase = new T.InstancedBufferAttribute(new Float32Array(NS * 2), 2), aP = new T.InstancedBufferAttribute(new Float32Array(NS * 4), 4);
    sg.setAttribute('aBase', aBase); sg.setAttribute('aP', aP); sg.instanceCount = NS;
    const shaftMat = new T.ShaderMaterial({
      uniforms: { uTime: U.uTime, uDay: U.uDay }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false,
      vertexShader: `attribute vec2 aBase; attribute vec4 aP; varying vec2 vQ; varying vec3 vW; varying vec2 vI;
        const vec3 AX = vec3(${AB.SUN.x.toFixed(4)}, ${AB.SUN.y.toFixed(4)}, ${AB.SUN.z.toFixed(4)});
        void main(){ float t = 1.0 - uv.y; vec3 P = vec3(aBase.x, 0.0, aBase.y) + AX * (t * aP.y);
          vec3 side = normalize(cross(AX, cameraPosition - P)); P += side * (uv.x - 0.5) * aP.x * (1.0 + t * 0.9);
          vQ = vec2(uv.x, t); vW = P; vI = aP.zw; gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0); }`,
      fragmentShader: `uniform float uTime, uDay; varying vec2 vQ; varying vec3 vW; varying vec2 vI;
        void main(){ float x = min(abs(vQ.x - 0.5) * 2.0, 1.0), e = pow(1.0 - x + 1e-4, 2.2);
          float st = 0.62 + 0.38 * sin(vQ.x * 23.0 + vI.x * 7.0 + uTime * 0.5) * sin(vQ.x * 9.0 - vI.x * 3.0 - uTime * 0.31);
          float d = -vW.y, dep = exp(-d / 24.0) * smoothstep(0.0, 1.2, d) * (1.0 - smoothstep(0.82, 1.0, vQ.y));
          float fl = 0.72 + 0.28 * sin(uTime * 0.7 + vI.x * 12.0), dist = length(vW - cameraPosition);
          float a = e * st * dep * fl * vI.y * smoothstep(2.0, 16.0, dist) * exp(-dist * 0.013) * 0.95;
          a *= mix(1.0, 0.25, smoothstep(40.0, 95.0, -cameraPosition.y));        // vus du fond, les rayons ne sont plus qu'un souvenir
          gl_FragColor = vec4(vec3(0.50, 0.92, 0.95) * a * (0.35 + uDay), 1.0); }`,
    });
    const shafts = new T.Mesh(sg, shaftMat); shafts.frustumCulled = false; shafts.renderOrder = 6; scene.add(shafts); W.shafts = shafts;
    // La glace vue du dessus (plaques et icebergs), en image : c'est elle qui découpe les vrais rayons du jour, calculés dans l'eau
    // par a1-moteur.js. Les anciens rayons (des bandes plaquées) ne servent plus que sans tampon de profondeur.
    { const S = 1024, HS = 720, M = AB.MAP || { cx: 0, cz: 240 }, k = S / (2 * HS), c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
      g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
      for (const f of W.floes) { const x = (f.x - M.cx + HS) * k, y = (f.z - M.cz + HS) * k, r = f.r * k * 1.05, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, '#fff'); gr.addColorStop(0.8, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.93, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      g.fillStyle = '#fff'; for (const b of W.bergs) { g.beginPath(); g.arc((b.x - M.cx + HS) * k, (b.z - M.cz + HS) * k, b.r * k, 0, 7); g.fill(); }
      const t = new T.CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true;
      E.ice = { tex: t, cx: M.cx, cz: M.cz, k: 1 / (2 * HS) }; shafts.visible = !E.R.capabilities.isWebGL2; }
    const sx = new Float32Array(NS).fill(1e9), sz = new Float32Array(NS).fill(1e9);
    const place = (i, cx, cz, R0) => {
      for (let k = 0; k < 14; k++) {
        const a = rnd() * 6.2832, r = Math.sqrt(rnd()) * R0, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
        if (k < 13 && W.iceAt(x, z)) continue;
        sx[i] = x; sz[i] = z; aBase.setXY(i, x, z);
        aP.setXYZW(i, 0.7 + rnd() * rnd() * rnd() * 11, 34 + rnd() * 56, rnd() * 10, W.iceAt(x, z) ? 0.0 : 0.25 + rnd() * rnd() * 1.3);
        aBase.needsUpdate = aP.needsUpdate = true; return;
      }
    };

    /* ----- les poussières en suspension : elles accrochent le jour, puis les phares ----- */
    const NP = AB.quality === 'haut' ? 3400 : 1500, seeds = new Float32Array(NP * 3);
    for (let i = 0; i < NP * 3; i++) seeds[i] = rnd();
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(seeds, 3));
    const snow = new T.Points(pg, new T.ShaderMaterial({
      uniforms: { uTime: U.uTime, uDay: U.uDay, uLampPos: U.uLampPos, uLampDir: U.uLampDir, uLampOn: U.uLampOn, uPx: U.uPx },
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
      vertexShader: `uniform float uTime, uDay, uLampOn, uPx; uniform vec3 uLampPos, uLampDir; varying vec3 vC;\n${AB.GLSL}
        void main(){ const vec3 B = vec3(64.0, 44.0, 64.0);
          vec3 p = position * B + vec3(sin(uTime * 0.13 + position.y * 40.0) * 0.6, -uTime * 0.07, cos(uTime * 0.11 + position.x * 37.0) * 0.6);
          vec3 wp = cameraPosition + mod(p - cameraPosition + B * 0.5, B) - B * 0.5; wp.y = min(wp.y, -0.4);
          vec4 mv = viewMatrix * vec4(wp, 1.0); gl_Position = projectionMatrix * mv; float dist = max(-mv.z, 0.4);
          float sz = 0.018 + 0.035 * fract(position.x * 91.7 + position.z * 13.3);
          gl_PointSize = clamp(uPx * sz / dist, 1.0, 14.0);
          vec3 L = wp - uLampPos; float dl = length(L); float cone = smoothstep(0.62, 0.93, dot(L / max(dl, 0.01), uLampDir));
          vec3 lamp = vec3(1.0, 0.97, 0.9) * uLampOn * cone * 16.0 / (1.0 + dl * 0.2 + dl * dl * 0.008);
          vec3 amb = abAbsorb(-wp.y) * vec3(0.55, 0.95, 1.0) * uDay * 0.55;
          // dans le noir des grands fonds, quelques poussières vivantes luisent d'elles-mêmes
          float bio = step(0.82, fract(position.z * 57.3)) * smoothstep(30.0, 95.0, -wp.y) * (0.55 + 0.45 * sin(uTime * 1.3 + position.y * 50.0));
          amb += mix(vec3(0.1, 0.9, 1.0), vec3(0.55, 0.3, 1.0), fract(position.x * 33.1)) * bio * 3.2;
          vC = (amb + lamp) * smoothstep(0.5, 2.5, dist) * exp(-dist * 0.035) * min(1.0, uPx * sz / dist); }`,
      fragmentShader: 'varying vec3 vC; void main(){ vec2 d = gl_PointCoord - 0.5; float a = 1.0 - smoothstep(0.08, 0.5, length(d)); gl_FragColor = vec4(vC * a, 1.0); }',
    }));
    snow.frustumCulled = false; snow.renderOrder = 7; scene.add(snow); W.snow = snow;

    let acc = 9;
    W.update = function (dt, cam) {
      surf.position.set(cam.x, 0, cam.z);
      acc += dt; if (acc < 0.25) return; acc = 0;
      for (let i = 0; i < NS; i++) if (Math.hypot(sx[i] - cam.x, sz[i] - cam.z) > SR) place(i, cam.x, cam.z, SR * 0.92);
    };
    return W;
  };
})();
