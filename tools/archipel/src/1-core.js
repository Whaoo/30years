  'use strict';
  const $ = (id) => document.getElementById(id);
  const TOUCH = matchMedia('(pointer: coarse)').matches;
  const lin = (hex) => new THREE.Color(hex).convertSRGBToLinear();

  // ================================================================ bruit et hasard reproductibles
  function h2(ix, iz, s) { let n = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul((s | 0) + 1, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
  function vn(x, z, s) { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz); const a = h2(ix, iz, s), b = h2(ix + 1, iz, s), c = h2(ix, iz + 1, s), d = h2(ix + 1, iz + 1, s); return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz; }
  function fbm(x, z, o, s) { let v = 0, a = 0.5, f = 1, t = 0; for (let i = 0; i < o; i++) { v += a * vn(x * f, z * f, s + i); t += a; a *= 0.5; f *= 2.03; } return v / t; }
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function polyDist(P, x, z) { // distance à une ligne brisée, et abscisse du point le plus proche
    let best = 1e9, at = 0, acc = 0;
    for (let i = 0; i < P.length - 1; i++) {
      const ax = P[i][0], az = P[i][1], bx = P[i + 1][0], bz = P[i + 1][1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (L * L))), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < best) { best = d; at = acc + t * L; }
      acc += L;
    }
    return [best, at];
  }
  const polyLen = (P) => { let L = 0; for (let i = 0; i < P.length - 1; i++) L += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); return L; };
  const plat = (h, x, z, cx, cz, y, r0, r1) => { const k = 1 - sm(r0, r1, Math.hypot(x - cx, z - cz)); return h + (y - h) * k; };

  // ================================================================ l'île en cours : son relief H, et tout ce que sa construction note au passage
  let H = () => -14;
  let LIVE = [], STORM = 0, FORESTK = 1;   // les îles présentes dans la scène (une seule, ou les quatre de l'archipel), la tempête, la densité de forêt
  let I = null;   // { def, cands, places, zones, chim, paths, P, ... }
  const slopeAt = (x, z) => Math.hypot(H(x + 0.8, z) - H(x - 0.8, z), H(x, z + 0.8) - H(x, z - 0.8)) / 1.6;
  function march(x, z, dx, dz, test, max) { const L = Math.hypot(dx, dz); dx /= L; dz /= L; for (let s = 0; s < (max || 120); s += 0.5) if (test(H(x + dx * s, z + dz * s), s)) return [x + dx * s, z + dz * s, s]; return [x + dx * (max || 120), z + dz * (max || 120), max || 120]; }

  // ================================================================ textures dessinées
  function tex(w, h, draw, rep) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (rep) t.repeat.set(rep, rep); return t;
  }
  const speck = (g, w, h, n, cols, s) => { const r = rng(n * 7 + w); for (let i = 0; i < n; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; g.globalAlpha = 0.25 + r() * 0.5; const k = 1 + r() * (s || 2); g.fillRect(r() * w, r() * h, k, k); } g.globalAlpha = 1; };
  const TX = {
    tile: tex(64, 64, (g) => { g.fillStyle = '#56606b'; g.fillRect(0, 0, 64, 64); for (let x = 0; x < 64; x += 16) { g.fillStyle = '#6d7884'; g.fillRect(x + 2, 0, 5, 64); g.fillStyle = '#39424c'; g.fillRect(x + 11, 0, 4, 64); } g.fillStyle = 'rgba(20,26,34,0.5)'; for (let y = 0; y < 64; y += 16) g.fillRect(0, y, 64, 2); speck(g, 64, 64, 120, ['#7d8894', '#333c46'], 1); }),
    thatch: tex(64, 64, (g) => { g.fillStyle = '#8a744c'; g.fillRect(0, 0, 64, 64); const r = rng(5); for (let i = 0; i < 420; i++) { g.fillStyle = ['#a08a5c', '#6f5c3a', '#b29c6c', '#5c4a2e'][(r() * 4) | 0]; g.fillRect(r() * 64, r() * 64, 1, 4 + r() * 8); } g.fillStyle = 'rgba(40,30,16,0.35)'; for (let y = 0; y < 64; y += 21) g.fillRect(0, y, 64, 2); }),
    plaster: tex(64, 64, (g) => { g.fillStyle = '#f1ece0'; g.fillRect(0, 0, 64, 64); speck(g, 64, 64, 260, ['#e4dccb', '#fbf8f0', '#d9d0bc'], 2); }),
    plank: tex(64, 64, (g) => { g.fillStyle = '#e9e6e0'; g.fillRect(0, 0, 64, 64); const r = rng(11); for (let x = 0; x < 64; x += 8) { const v = 214 + r() * 34; g.fillStyle = `rgb(${v | 0},${v | 0},${(v * 0.98) | 0})`; g.fillRect(x, 0, 7, 64); g.fillStyle = 'rgba(60,50,40,0.55)'; g.fillRect(x + 7, 0, 1, 64); } speck(g, 64, 64, 90, ['#c9c4ba', '#ffffff'], 1); }),
    log: tex(64, 64, (g) => { g.fillStyle = '#7a5638'; g.fillRect(0, 0, 64, 64); const r = rng(13); for (let y = 0; y < 64; y += 10) { g.fillStyle = r() > 0.5 ? '#86603f' : '#6f4d31'; g.fillRect(0, y, 64, 8); g.fillStyle = '#3d2a1b'; g.fillRect(0, y + 8, 64, 2); g.fillStyle = 'rgba(255,230,190,0.14)'; g.fillRect(0, y, 64, 2); } }),
    wood: tex(64, 64, (g) => { g.fillStyle = '#4c3626'; g.fillRect(0, 0, 64, 64); const r = rng(9); for (let x = 0; x < 64; x += 8) { g.fillStyle = r() > 0.5 ? '#553d2b' : '#432f21'; g.fillRect(x, 0, 7, 64); g.fillStyle = '#2c1e15'; g.fillRect(x + 7, 0, 1, 64); } for (let i = 0; i < 160; i++) { g.fillStyle = r() > 0.5 ? '#614734' : '#382619'; g.fillRect(r() * 64, r() * 64, 1, 3 + r() * 9); } }),
    woodl: tex(64, 64, (g) => { g.fillStyle = '#a98560'; g.fillRect(0, 0, 64, 64); const r = rng(3); for (let y = 0; y < 64; y += 8) { g.fillStyle = r() > 0.5 ? '#b08c66' : '#9b7854'; g.fillRect(0, y, 64, 7); g.fillStyle = '#6f5338'; g.fillRect(0, y + 7, 64, 1); } }),
    slate: tex(64, 64, (g) => { g.fillStyle = '#3c4048'; g.fillRect(0, 0, 64, 64); const r = rng(17); for (let y = 0; y < 64; y += 8) for (let x = (y / 8 % 2) * 6; x < 64; x += 12) { const v = 52 + r() * 26; g.fillStyle = `rgb(${v | 0},${(v * 1.04) | 0},${(v * 1.14) | 0})`; g.fillRect(x, y, 11, 7); } }),
    brick: tex(64, 64, (g) => { g.fillStyle = '#6b6058'; g.fillRect(0, 0, 64, 64); const r = rng(19); for (let y = 0; y < 64; y += 8) for (let x = (y / 8 % 2) * 8 - 8; x < 64; x += 16) { g.fillStyle = ['#9a4a38', '#a8553e', '#8a4030'][(r() * 3) | 0]; g.fillRect(x + 1, y + 1, 14, 6); } }),
    stone: tex(128, 128, (g) => { g.fillStyle = '#4d4a46'; g.fillRect(0, 0, 128, 128); const r = rng(21); for (let y = 0; y < 128; y += 16) { let x = -(r() * 14); while (x < 128) { const w = 14 + r() * 20, v = 118 + r() * 46; g.fillStyle = `rgb(${v | 0},${(v * 0.97) | 0},${(v * 0.9) | 0})`; g.beginPath(); g.roundRect(x + 1, y + 1, w - 2, 14, 3); g.fill(); x += w; } } speck(g, 128, 128, 500, ['#8d8779', '#b5ae9f', '#5d5952'], 1); }),
    ground: tex(128, 128, (g) => { g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 128, 128); const r = rng(77); for (let i = 0; i < 2600; i++) { const v = 170 + r() * 85; g.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`; const k = 1 + r() * 3; g.fillRect(r() * 128, r() * 128, k, k); } }, 70),
    snowg: tex(128, 128, (g) => { g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, 128, 128); const r = rng(78); for (let i = 0; i < 1800; i++) { const v = 222 + r() * 33; g.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`; const k = 1 + r() * 3; g.fillRect(r() * 128, r() * 128, k, k); } }, 60),
    halo: tex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,0.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }),
    cloud: tex(128, 128, (g) => { const r = rng(40); for (let i = 0; i < 26; i++) { const x = 30 + r() * 68, y = 44 + r() * 40, s = 14 + r() * 26, gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } })
  };
  TX.halo.encoding = TX.cloud.encoding = THREE.LinearEncoding;

  // ================================================================ moteur
  const canvas = $('gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0xffffff, 0.001);
  const camera = new THREE.PerspectiveCamera(38, 1, 1, 5000);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2); sun.castShadow = true; scene.add(sun, sun.target);
  Object.assign(sun.shadow.camera, { left: -175, right: 175, top: 175, bottom: -175, near: 20, far: 800 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.55;
  const Q = { mode: 'auto', dpr: 1, low: false };
  let world = new THREE.Group(); scene.add(world);

  // ================================================================ pièces de construction : versées dans des listes par matière, puis fusionnées
  let parts = {}, BASE = new THREE.Matrix4();
  const M4 = () => new THREE.Matrix4();
  const T = (x, y, z, ry, sx, sy, sz) => M4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)), new THREE.Vector3(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy, sz == null ? (sx == null ? 1 : sx) : sz));
  const add = (key, geo, m, col) => (parts[key] || (parts[key] = [])).push({ geo, m: BASE.clone().multiply(m), col });
  const at = (x, y, z, ry, fn) => { const old = BASE; BASE = old.clone().multiply(T(x, y, z, ry)); fn(); BASE = old; };
  const world3 = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(BASE);
  const UVS = 2.4;
  function boxG(w, h, d) { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dm = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dm[f][0] / UVS, uv.getY(k) * dm[f][1] / UVS); } return g; }
  const bx = (key, x, y, z, w, h, d, ry, col) => add(key, boxG(w, h, d), T(x, y + h / 2, z, ry), col);
  const cyl = (key, x, y, z, rt, rb, h, sg, col) => add(key, new THREE.CylinderGeometry(rt, rb, h, sg || 8), T(x, y + h / 2, z), col);
  const ball = (key, x, y, z, r, col, sy) => add(key, new THREE.SphereGeometry(1, 10, 8), T(x, y, z, 0, r, sy == null ? r : sy, r), col);
  const cone = (key, x, y, z, r, h, sg, col, ry) => add(key, new THREE.ConeGeometry(r, h, sg || 8), T(x, y + h / 2, z, ry || 0), col);
  function seg(key, A, B, w, hgt, lx, ly, col) {   // une poutre d'un point à un autre
    const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], hl = Math.hypot(dx, dz), len = Math.hypot(hl, dy);
    const m = M4().makeRotationFromEuler(new THREE.Euler(-Math.atan2(dy, hl), Math.atan2(dx, dz), 0, 'YXZ')); m.setPosition((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2);
    m.multiply(M4().makeTranslation(lx || 0, ly || 0, 0)); add(key, boxG(w, hgt, len), m, col);
  }
  // un toit à quatre pans, creusé, aux angles relevés ; sert aussi aux talus de pierre
  function roofG(ix, iz, ox, oz, h, lift, ex, uvs) {
    uvs = uvs || 1.3;
    const NU = 10, NV = 6, pos = [], uv = [], idx = [];
    for (let s = 0; s < 4; s++) {
      const o = pos.length / 3;
      for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
        const u = i / NU * 2 - 1, v = j / NV, rx = lerp(ix, ox, v), rz = lerp(iz, oz, v), y = h * Math.pow(1 - v, ex) + lift * Math.pow(Math.abs(u), 3) * v * v;
        if (s === 0) pos.push(u * rx, y, rz); else if (s === 1) pos.push(rx, y, -u * rz); else if (s === 2) pos.push(-u * rx, y, -rz); else pos.push(-rx, y, u * rz);
        uv.push(u * (s % 2 ? rz : rx) / uvs, v * Math.hypot(h, (s % 2 ? ox - ix : oz - iz)) / uvs);
      }
      for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = o + j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; idx.push(c, d, b, c, b, a); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function roof(key, x, y, z, ix, iz, ox, oz, h, lift, ry) { add(key, roofG(ix, iz, ox, oz, h, lift, 1.6), T(x, y, z, ry)); add('wood', boxG(ox * 2 - 0.5, 0.26, oz * 2 - 0.5), T(x, y - 0.1, z, ry)); }
  const talus = (x, y, z, tx, tz, bxx, bzz, h, ry) => add('stone', roofG(tx, tz, bxx, bzz, h, 0, 1.35, 5.5), T(x, y, z, ry));
  // un toit à deux pans (faîte le long de x), avec sa couche de neige si demandé, et les deux pignons
  function triG(d, h) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, d / 2, 0, 0, -d / 2, 0, h, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([1, 0, 0, 1, 0, 0, 1, 0, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([d / UVS, 0, 0, 0, d / 2 / UVS, h / UVS], 2)); return g; }
  function gable(key, w, d, h, over, y, snow, wallKey, wallCol) {
    const half = d / 2 + over, len = Math.hypot(half, h), ang = Math.atan2(h, half);
    for (const s of [-1, 1]) {
      const R = M4().makeRotationX(s * ang); R.setPosition(0, y + h / 2, s * half / 2);
      add(key, boxG(w + over * 2, 0.18, len + 0.1), R);
      if (snow) { const S = M4().makeRotationX(s * ang); S.setPosition(0, y + h / 2 + 0.2, s * half / 2); add('snow', boxG(w + over * 2 + 0.16, 0.3, len + 0.2), S); }
    }
    if (snow) bx('snow', 0, y + h - 0.02, 0, w + over * 2 + 0.2, 0.36, 0.7);
    if (wallKey) { add(wallKey, triG(d, h), T(w / 2, y, 0), wallCol); add(wallKey, triG(d, h), T(-w / 2, y, 0, Math.PI), wallCol); }
  }

  // points lumineux à la tombée du jour (fenêtres, lanternes de pierre), cheminées qui fument, lieux à visiter, lanternes à allumer
  let glows = [];
  const glow = (x, y, z) => { const v = world3(x, y, z); glows.push(v.x, v.y, v.z); };
  const chimney = (x, y, z, steam) => { const v = world3(x, y, z); I.chim.push({ p: v, steam: !!steam }); };
  const cand = (clue, x, y, z) => { const v = world3(x, y, z); I.cands.push({ pos: v, clue }); };
  const zone = (x, z, r) => I.zones.push([x, z, r]);
  const inZone = (x, z, pad) => I.zones.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + (pad || 0));
  const place = (name, text, view) => I.places.push({ name, text, view });

  // ================================================================ fusion des pièces et matières
  let winMat, haloMat, MATS;
  function makeMats() {
    const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.9, metalness: 0 }, o));
    winMat = new THREE.MeshBasicMaterial({ color: 0x222a3a });
    MATS = { stone: std({ map: TX.stone }), plaster: std({ map: TX.plaster, roughness: 0.85 }), plank: std({ map: TX.plank, roughness: 0.85 }), log: std({ map: TX.log }), wood: std({ map: TX.wood }), woodl: std({ map: TX.woodl }),
      tile: std({ map: TX.tile, roughness: 0.62, side: THREE.DoubleSide }), thatch: std({ map: TX.thatch, roughness: 1, side: THREE.DoubleSide }), slate: std({ map: TX.slate, roughness: 0.7, side: THREE.DoubleSide }), brick: std({ map: TX.brick }),
      verm: std({ map: TX.plaster, color: lin('#cf3a1f'), roughness: 0.7 }), black: std({ color: lin('#221f22'), roughness: 0.6 }), gold: std({ color: lin('#e0b244'), roughness: 0.35, metalness: 0.75 }),
      snow: std({ color: lin('#eef3f8'), roughness: 0.75 }), paint: std({ roughness: 0.75, side: THREE.DoubleSide }), fir: std({ roughness: 0.95 }), pool: new THREE.MeshStandardMaterial({ color: lin('#3fc0c0'), roughness: 0.15, metalness: 0.1, emissive: lin('#0f5560'), emissiveIntensity: 0.5 }), win: winMat };
  }
  function mergeParts() {
    for (const key of Object.keys(parts)) {
      const gs = parts[key].map((p) => { const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone(); g.applyMatrix4(p.m); return [g, p.col]; });
      const n = gs.reduce((s, [g]) => s + g.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3).fill(1);
      let o = 0;
      for (const [g, c] of gs) { const k = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); if (c) for (let i = 0; i < k; i++) col.set([c.r, c.g, c.b], (o + i) * 3); o += k; g.dispose(); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const m = new THREE.Mesh(g, key === 'win' ? (I.winMat = winMat.clone()) : MATS[key]); if (key !== 'win') m.castShadow = m.receiveShadow = true; world.add(m);
    }
    parts = {};
    haloMat = new THREE.PointsMaterial({ map: TX.halo, color: lin('#ffb866'), size: 13, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(glows, 3)); world.add(new THREE.Points(hg, haloMat)); glows = []; I.haloMat = haloMat;
  }
  function inst(geo, list, mat, soft) {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)), d = new THREE.Object3D(); m.count = list.length;
    list.forEach((t, i) => { d.position.set(t[0], t[1], t[2]); d.rotation.set(0, t[5] || 0, 0); d.scale.set(t[3], t[4], t[3]); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (t[6]) m.setColorAt(i, t[6]); });
    m.castShadow = true; m.receiveShadow = !soft; m.frustumCulled = false; world.add(m); return m;
  }
  const geoFrom = (out) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(out.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(out.c, 3)); return g; };

  // ================================================================ relief, mer, ciel : les mêmes pour toutes les îles
  function buildTerrain(paint, sink, snowy) {
    const N = FORESTK < 1 ? 168 : TOUCH ? 256 : 320, g = new THREE.PlaneGeometry(400, 400, N, N)   /* dans l'archipel, cinq îles à la fois : un relief moins fin suffit */.rotateX(-Math.PI / 2), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = H(x, z); p.setY(i, h - (sink ? sink(x, z, h) : 0));
      paint(x, z, h, slopeAt(x, z), fbm(x * 0.06, z * 0.06, 3, 31), fbm(x * 0.21, z * 0.21, 2, 47), c);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map: snowy ? TX.snowg : TX.ground, roughness: snowy ? 0.82 : 0.96, metalness: 0 })); m.receiveShadow = m.castShadow = true; world.add(m);
  }
  let waterU, skyU, heightTex;
  function buildSea() {
    const N = 512; heightTex = new THREE.DataTexture(new Uint8Array(N * N * 4), N, N, THREE.RGBAFormat); heightTex.magFilter = heightTex.minFilter = THREE.LinearFilter;
    waterU = { uT: { value: 0 }, uH: { value: heightTex }, uSun: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() }, uShal: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uZen: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uFogD: { value: 0.001 }, uFoam: { value: new THREE.Color() } };
    const mat = new THREE.ShaderMaterial({ uniforms: waterU, transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uT, uFogD; uniform sampler2D uH; uniform vec3 uSun, uSunC, uDeep, uShal, uHor, uZen, uFog, uFoam; varying vec3 vW;
        float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
        float wave(vec2 p){ return noise(p * 0.35 + vec2(uT * 0.3, uT * 0.2)) * 0.5 + noise(p * 1.1 - vec2(uT * 0.45, -uT * 0.3)) * 0.3 + noise(p * 2.9 + vec2(-uT * 0.7, uT * 0.6)) * 0.14 + noise(p * 7.3 + vec2(uT * 0.9, uT * 0.8)) * 0.05; }
        void main(){
          vec2 uvh = vW.xz / 400.0 + 0.5; float inside = step(0.0, uvh.x) * step(uvh.x, 1.0) * step(0.0, uvh.y) * step(uvh.y, 1.0);
          float depth = mix(8.0, 8.0 - texture2D(uH, uvh).r * 10.0, inside);
          float dist = length(cameraPosition - vW); vec3 V = (cameraPosition - vW) / dist;
          float amp = 1.0 / (1.0 + dist * dist * 0.00004), e = 0.35;
          float w0 = wave(vW.xz), wx = wave(vW.xz + vec2(e, 0.0)), wz = wave(vW.xz + vec2(0.0, e));
          vec3 n = normalize(vec3(-(wx - w0) / e * 0.75 * amp, 1.0, -(wz - w0) / e * 0.75 * amp));
          vec3 col = mix(uShal, uDeep, 1.0 - exp(-max(depth, 0.0) * 0.42));
          float fres = 0.03 + 0.72 * pow(1.0 - max(dot(n, V), 0.0), 4.0);
          vec3 R = reflect(-V, n); col = mix(col, mix(uHor, uZen, clamp(R.y * 0.9, 0.0, 1.0)), fres);
          float sd = max(dot(R, uSun), 0.0); col += uSunC * (pow(sd, 260.0) * 2.4 * amp + pow(sd, 28.0) * 0.1);
          float band = 0.5 + 0.5 * sin(depth * 7.0 - uT * 1.3 + noise(vW.xz * 0.25) * 6.0);
          float foam = smoothstep(1.05, 0.0, depth) * smoothstep(0.4, 0.95, band * (0.7 + 0.4 * noise(vW.xz * 0.9 + uT * 0.2))) * 0.8 + smoothstep(0.3, 0.02, depth);
          foam = clamp(foam, 0.0, 1.0) * inside; col = mix(col, uFoam, foam);
          float alpha = clamp(smoothstep(-0.05, 0.75, depth) + foam, 0.0, 1.0);
          float fg = 1.0 - exp(-pow(dist * uFogD, 2.0)); col = mix(col, uFog, fg);
          gl_FragColor = vec4(col, alpha);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), mat); m.renderOrder = 2; scene.add(m);
    skyU = { uT: { value: 0 }, uSun: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uZen: { value: new THREE.Color() }, uCl: { value: new THREE.Color() }, uClS: { value: new THREE.Color() }, uNight: { value: 0 }, uGlow: { value: 1 }, uAur: { value: 0 } };
    const sky = new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `uniform float uT, uNight, uGlow, uAur; uniform vec3 uSun, uSunC, uHor, uZen, uCl, uClS; varying vec3 vD;
        float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
        float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return v; }
        void main(){
          vec3 d = normalize(vD); float up = max(d.y, 0.0);
          vec3 col = mix(uHor, uZen, pow(up, 0.55));
          float sd = max(dot(d, uSun), 0.0);
          col += uSunC * (pow(sd, 900.0) * 6.0 + pow(sd, 10.0) * 0.22 * uGlow + pow(sd, 3.0) * 0.08 * uGlow);
          vec2 p = d.xz / (d.y + 0.14) * 1.25 + vec2(uT * 0.006, uT * 0.003);
          float c = smoothstep(0.43, 0.72, fbm(p)) * smoothstep(0.015, 0.2, d.y);
          float lit = smoothstep(0.45, 0.9, fbm(p + uSun.xz * 0.18));
          if (uAur > 0.001) {
            float a = atan(d.x, -d.z), y0 = 0.04 + 0.2 * fbm(vec2(a * 2.6 + uT * 0.02, uT * 0.03));
            float curtain = smoothstep(-0.07, 0.03, d.y - y0) * exp(-max(d.y - y0, 0.0) * 4.2);
            float rays = 0.45 + 0.75 * fbm(vec2(a * 34.0 + uT * 0.05, d.y * 1.5 + uT * 0.04));
            float au = curtain * rays * smoothstep(0.22, 0.55, fbm(vec2(a * 1.1 - uT * 0.012, 3.0)));
            col += 0.8 * (vec3(0.12, 1.0, 0.55) * au + vec3(0.55, 0.2, 0.9) * au * smoothstep(0.0, 0.22, d.y - y0)) * uAur * (1.0 - c * 0.7);
          }
          col = mix(col, mix(uCl, uClS, lit * 0.65), c * 0.9);
          vec2 sp = d.xz / (d.y + 0.3) * 90.0; float st = step(0.9985, hash(floor(sp))) * uNight * (1.0 - c) * smoothstep(0.05, 0.4, d.y); col += vec3(st);
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }` });
    const sm2 = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), sky); sm2.frustumCulled = false; sm2.renderOrder = -10; scene.add(sm2);
  }
  function bakeSea() { const N = 512, d = heightTex.image.data; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = Math.min(1, Math.max(0, (H((i / (N - 1) - 0.5) * 400, (j / (N - 1) - 0.5) * 400) + 8) / 10)) * 255, k = (j * N + i) * 4; d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255; } heightTex.needsUpdate = true; }

  // ================================================================ l'heure : valeurs à quelques heures clés, mélangées entre deux ; une palette par saison
  const K = (t, sun, si, hs, hg, hi, zen, hor, deep, shal, cl, cls, fog, lamp, glowv, ex, foam) => ({ t, sun: lin(sun), si, hs: lin(hs), hg: lin(hg), hi, zen: lin(zen), hor: lin(hor), deep: lin(deep), shal: lin(shal), cl: lin(cl), cls: lin(cls), fog, lamp, glow: glowv, ex, foam: lin(foam) });
  const PAL = {
    automne: [
      K(5.0, '#93a7ff', 0.34, '#3c4d80', '#10162a', 0.42, '#0a1130', '#27335f', '#050d24', '#123456', '#39456e', '#5a6796', 0.0013, 1, 0.3, 1.05, '#9aa8d0'),
      K(6.3, '#ffab72', 1.5, '#9a97c8', '#3e2e2c', 0.5, '#3b5ca6', '#f7b596', '#102c56', '#3d8898', '#c9a0a8', '#ffd4b4', 0.0019, 0.55, 1.6, 1.0, '#ffe6d6'),
      K(8.6, '#fff1da', 2.0, '#bcd6ff', '#5c5242', 0.62, '#2c70cc', '#bde0f6', '#0b3d86', '#2ab4c6', '#e3ecf6', '#ffffff', 0.0007, 0, 1, 1.0, '#ffffff'),
      K(13.0, '#fffaf0', 2.15, '#c4dcff', '#6a6048', 0.66, '#2266c6', '#b6dbf6', '#093a86', '#27bfce', '#e6eef8', '#ffffff', 0.00055, 0, 1, 1.0, '#ffffff'),
      K(16.6, '#ffe8c0', 2.05, '#c0d4f6', '#665842', 0.6, '#2a69c2', '#cbe0ee', '#0b3a80', '#2bb4c4', '#e9e6ea', '#fff6e6', 0.0006, 0, 1.1, 1.0, '#fffaf0'),
      K(18.7, '#ff964e', 1.9, '#b6a2c8', '#4c3229', 0.48, '#4b60a8', '#ffb388', '#172c5a', '#577d96', '#a88a9c', '#ffc49c', 0.001, 0.4, 1.8, 1.0, '#ffd9c0'),
      K(19.8, '#d96078', 0.7, '#6c6ca8', '#241b28', 0.42, '#19224f', '#c8768a', '#0b1736', '#294868', '#5c5278', '#b98098', 0.0016, 1, 1.3, 1.05, '#c9b6d0'),
      K(21.0, '#93a7ff', 0.34, '#3c4d80', '#10162a', 0.42, '#0a1130', '#27335f', '#050d24', '#123456', '#39456e', '#5a6796', 0.0013, 1, 0.3, 1.05, '#9aa8d0')],
    hiver: [
      K(5.0, '#9db0ff', 0.36, '#46588c', '#1a2238', 0.5, '#080f2c', '#1f2c58', '#040b20', '#0f2c48', '#34406a', '#56628e', 0.0013, 1, 0.3, 1.0, '#a8b6da'),
      K(6.6, '#ffb48a', 1.1, '#a8a4d0', '#4a4458', 0.5, '#41609e', '#f4b9a6', '#0f2a4c', '#3a7c8a', '#c8a4b0', '#ffd8c0', 0.0018, 0.6, 1.5, 0.95, '#ffe9e0'),
      K(9.0, '#fff0e0', 1.45, '#c6dcff', '#8a8c98', 0.6, '#3a78c4', '#cfe3f2', '#0c3458', '#3a94a2', '#e6eef6', '#ffffff', 0.0008, 0, 1, 0.9, '#ffffff'),
      K(13.0, '#fff6ea', 1.55, '#cfe2ff', '#9092a0', 0.62, '#3274c2', '#c9e0f2', '#0b3256', '#3a9aa6', '#e8f0f8', '#ffffff', 0.0007, 0, 1, 0.9, '#ffffff'),
      K(15.6, '#ffe2bc', 1.5, '#c8d6f4', '#8a8690', 0.58, '#3a6ebc', '#d8dcec', '#0c3052', '#3c8e9c', '#ecdfe2', '#fff0e2', 0.0008, 0, 1.2, 0.9, '#fff6ee'),
      K(17.6, '#ff8e56', 1.35, '#c0a6cc', '#5a4658', 0.5, '#4c5ea6', '#ffb090', '#152a4c', '#4f7088', '#b08ca0', '#ffc4a4', 0.0011, 0.45, 1.9, 0.95, '#ffdccc'),
      K(18.9, '#c85c84', 0.55, '#6a6eae', '#2a2640', 0.46, '#161f4c', '#b8708e', '#0a1530', '#234262', '#544c78', '#a87898', 0.0015, 1, 1.2, 1.0, '#c6b4d4'),
      K(20.0, '#9db0ff', 0.4, '#46588c', '#1a2238', 0.5, '#080f2c', '#1f2c58', '#040b20', '#0f2c48', '#34406a', '#56628e', 0.0013, 1, 0.3, 1.0, '#a8b6da'),
      K(21.0, '#9db0ff', 0.36, '#46588c', '#1a2238', 0.5, '#080f2c', '#1f2c58', '#040b20', '#0f2c48', '#34406a', '#56628e', 0.0013, 1, 0.3, 1.0, '#a8b6da')]
  };
  const tc = new THREE.Color(), warm = lin('#ffc878'), dark = lin('#1c2434');
  let hour = 15.5, lampNow = 0, FX = { aurora: 0, beacon: 0 }, shadowStep = 0.012, shadowAt = -9;   // les ombres ne sont recalculées que si le soleil a bougé
  function setTime(t) {
    hour = t;
    const KEYS = PAL[I ? I.def.season : 'hiver'], winter = !I || I.def.season === 'hiver';
    let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
    const A = KEYS[i], B = KEYS[i + 1], k = sm(0, 1, (t - A.t) / (B.t - A.t)), L = (f) => lerp(A[f], B[f], k), Cc = (f, out) => out.copy(A[f]).lerp(B[f], k);
    const rise = winter ? 7.2 : 5.9, set = winter ? 19.0 : 20.1, day = t > rise && t < set, a = (t - rise) / (set - rise) * Math.PI;
    const dir = day ? new THREE.Vector3(Math.cos(a) * 0.95, Math.sin(a) * (winter ? 0.62 : 1.05) + 0.07, winter ? 0.62 : 0.5) : new THREE.Vector3(-0.45, 0.72, 0.5);
    dir.normalize(); const edge = Math.min(1, Math.min(Math.abs(t - rise), Math.abs(t - set)) / 0.35);
    sun.position.copy(dir).multiplyScalar(420); sun.target.position.set(0, 0, 0); Cc('sun', sun.color); sun.intensity = L('si') * (0.25 + 0.75 * edge) * (1 - 0.3 * STORM);
    Cc('hs', hemi.color); Cc('hg', hemi.groundColor); hemi.intensity = L('hi') * (1 - 0.25 * STORM);
    renderer.toneMappingExposure = L('ex');
    Cc('hor', tc); scene.fog.color.copy(tc).lerp(A.zen.clone().lerp(B.zen, k), 0.18); scene.fog.density = L('fog') * (I && I.arch ? 0.5 * (1 + 1.3 * STORM) : 1 + 2.4 * STORM);
    for (const U of [waterU, skyU]) { U.uSun.value.copy(dir); Cc('sun', U.uSunC.value); if (!day) U.uSunC.value.multiplyScalar(0.5); Cc('hor', U.uHor.value); Cc('zen', U.uZen.value); }
    Cc('deep', waterU.uDeep.value); Cc('shal', waterU.uShal.value); Cc('foam', waterU.uFoam.value); waterU.uFog.value.copy(scene.fog.color); waterU.uFogD.value = scene.fog.density;
    Cc('cl', skyU.uCl.value); Cc('cls', skyU.uClS.value); const lamp = L('lamp'); lampNow = lamp;
    skyU.uNight.value = sm(0.6, 1, lamp) * (day ? 0.5 : 1); skyU.uGlow.value = L('glow'); skyU.uAur.value = sm(0.75, 1, lamp) * (day ? 0 : 1) * Math.max(FX.aurora, I && I.def.aurora ? 0.35 : 0);
    for (const S of LIVE) { const on = lamp * (S.on == null ? 1 : S.on); if (S.winMat) S.winMat.color.copy(dark).lerp(warm, on).multiplyScalar(1 + on * 2.2); if (S.haloMat) S.haloMat.opacity = on * 0.95; for (const m of S.mists) m.sp.material.color.copy(skyU.uClS.value).lerp(skyU.uCl.value, 0.35); }
    if (Math.abs(t - shadowAt) >= shadowStep) { shadowAt = t; renderer.shadowMap.needsUpdate = true; }
    const hh = Math.floor(t), mm = Math.floor((t - hh) * 60); $('clock').textContent = hh + ':' + String(mm).padStart(2, '0');
    if (+$('time').value !== t) $('time').value = t;
  }
