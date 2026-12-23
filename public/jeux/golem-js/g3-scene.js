// La nuit du Golem · le décor et tout ce qui bouge : le grand fort la nuit, sous l'aurore, ses cinq lieux, le Golem du film, Flocon,
// les braseros, la tablée, les tas de neige, les lanternes, les paillettes, les gravures, les annonces dorées, les ondes, les flammes.
// Rien ne décide ici : on recopie à chaque image l'état de la partie (g2-sim.js).
const Monde = (() => {
  const S = GolemSim, Cg = S.C, TAU = Math.PI * 2;
  // ---------- textures dessinées une fois
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
  // fissures dorées : un cercle et des éclairs qui partent du centre (annonce d'un poing, d'un piétinement)
  const CRACKS = canvasTex(512, 512, (g, w) => { const c = w / 2; g.translate(c, c); g.lineCap = 'round'; g.lineJoin = 'round';
    for (let k = 0; k < 2; k++) { g.strokeStyle = k ? 'rgba(255,236,190,1)' : 'rgba(255,170,60,0.55)'; g.lineWidth = k ? 3 : 9;
      g.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, r = 236 + 6 * Math.sin(a * 11) + 4 * Math.sin(a * 23); i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke();
      for (let b = 0; b < 14; b++) { const R1 = rng(100 + b); let a = b / 14 * TAU + R1() * 0.3, r = 30 + R1() * 40, x = Math.cos(a) * r, y = Math.sin(a) * r; g.beginPath(); g.moveTo(x, y);
        while (r < 236) { a += (R1() - 0.5) * 0.35; r += 18 + R1() * 22; x = Math.cos(a) * Math.min(r, 236); y = Math.sin(a) * Math.min(r, 236); g.lineTo(x, y); } g.stroke(); } } });
  const SHADOW = canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
  // la crête d'une onde : une bande d'embruns
  const SPRAY = canvasTex(512, 64, (g, w, h) => { const im = g.createImageData(w, h), d = im.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = y / h, n = fbm(x / 22, y / 9 + 4, 4), k = sm(0, 0.35, v) * sm(1, 0.55, v) * sm(0.32, 0.62, n + 0.18 * (1 - v)); const i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = 255 * k; } g.putImageData(im, 0, 0); }); SPRAY.wrapS = T.RepeatWrapping;
  // une flamme : large au pied, effilée et penchée en haut, le cœur presque blanc
  const FLAME = canvasTex(64, 128, (g, w, h) => { const im = g.createImageData(w, h), d = im.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 1 - (y + 0.5) / h, l = 0.62 * Math.pow(v + 0.015, 0.42) * Math.pow(1 - v, 0.95), c = 0.5 + 0.05 * Math.sin(v * 8), u = Math.abs((x + 0.5) / w - c) / Math.max(0.02, l), n = fbm(x / 14, y / 26 + 3, 3) - 0.5, k = sm(1.05, 0.15, u + n * 0.5) * sm(0, 0.07, v) * sm(1, 0.72, v), q = k * (1 - 0.65 * v), b = sm(0.35, 0.9, q), i = (y * w + x) * 4; d[i] = 255; d[i + 1] = lerp(lerp(88, 196, sm(0, 0.6, q)), 246, b); d[i + 2] = lerp(lerp(14, 60, sm(0, 0.6, q)), 214, b); d[i + 3] = 255 * Math.pow(k, 1.15); } g.putImageData(im, 0, 0); });
  const ZZ = canvasTex(64, 64, (g) => { g.fillStyle = '#dff1ff'; g.font = '700 52px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('z', 32, 34); });
  // ---------- les quatre gravures : l'histoire du Golem en traits d'or
  function golemTrait(g, x, y, k, o = {}) { g.save(); g.translate(x, y); g.scale(k * (o.miroir ? -1 : 1), k); const l = (f) => { g.beginPath(); f(); g.stroke(); };
    l(() => { g.moveTo(-34, 0); g.bezierCurveTo(-56, -40, -52, -92, -22, -104); g.bezierCurveTo(-4, -112, 18, -110, 32, -98); g.bezierCurveTo(56, -80, 52, -34, 34, 0); });                       // le dos et le ventre
    l(() => { g.ellipse(4, -84, 17, 14, 0, 0, TAU); }); l(() => { g.moveTo(-4, -84); g.lineTo(-1, -82); g.moveTo(8, -82); g.lineTo(11, -84); });                                         // la tête, les yeux tristes
    if (o.assis) l(() => { g.moveTo(-34, 0); g.lineTo(46, 0); g.moveTo(34, 0); g.lineTo(44, 26); }); else l(() => { g.moveTo(-30, -4); g.lineTo(-30, 26); g.lineTo(-8, 26); g.lineTo(-6, 0); g.lineTo(8, 0); g.lineTo(10, 26); g.lineTo(32, 26); g.lineTo(32, -4); });
    l(() => { g.moveTo(-44, -78); g.bezierCurveTo(-74, -52, -70, -24, -62, -10); g.moveTo(-72, -8); g.arc(-62, -4, 11, 0, TAU); });
    if (o.frappe) l(() => { g.moveTo(44, -78); g.bezierCurveTo(62, -76, 74, -70, 84, -58); g.moveTo(103, -54); g.arc(92, -54, 11, 0, TAU); }); else l(() => { g.moveTo(46, -78); g.bezierCurveTo(74, -52, 70, -24, 62, -10); g.moveTo(73, -4); g.arc(62, -4, 11, 0, TAU); });
    g.restore(); }
  const etoile = (g, x, y, r) => { g.beginPath(); for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU - Math.PI / 2, q = i % 2 ? r * 0.42 : r; i ? g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.stroke(); };
  const maison = (g, x, y, w, lum) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - w * 0.7); g.lineTo(x + w / 2, y - w * 1.2); g.lineTo(x + w, y - w * 0.7); g.lineTo(x + w, y); g.closePath(); g.stroke(); if (lum) { g.fillRect(x + w * 0.2, y - w * 0.55, w * 0.2, w * 0.22); g.fillRect(x + w * 0.58, y - w * 0.55, w * 0.2, w * 0.22); } };
  const GRAV = [0, 1, 2, 3].map((n) => canvasTex(384, 512, (g, w, h) => { g.lineCap = g.lineJoin = 'round';
    for (let k = 0; k < 2; k++) { g.strokeStyle = g.fillStyle = k ? 'rgba(255,240,205,1)' : 'rgba(255,165,60,0.4)'; g.lineWidth = k ? 4 : 13; g.save();
      if (n === 0) { golemTrait(g, 192, 380, 1.75); etoile(g, 192, 118, 46); for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.08 + 0.84 * i / 8); g.beginPath(); g.moveTo(192 + Math.cos(a) * 64, 118 + Math.sin(a) * 64); g.lineTo(192 + Math.cos(a) * 84, 118 + Math.sin(a) * 84); g.stroke(); } }
      if (n === 1) { golemTrait(g, 118, 236, 1.05); g.beginPath(); g.moveTo(10, 268); g.bezierCurveTo(120, 252, 220, 276, 262, 372); g.stroke(); maison(g, 210, 448, 52, 1); maison(g, 276, 462, 60, 1); maison(g, 140, 470, 48, 1); etoile(g, 300, 86, 20); }
      if (n === 2) { golemTrait(g, 118, 396, 1.45, { frappe: true }); g.strokeRect(272, 260, 78, 176); g.beginPath(); g.arc(338, 350, 4, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(246, 262); g.lineTo(312, 196); g.lineTo(378, 262); g.stroke(); for (const [x, y] of [[262, 214], [284, 190], [240, 240]]) { g.beginPath(); g.moveTo(x - 20, y - 14); g.lineTo(x - 8, y - 6); g.stroke(); } }
      if (n === 3) { golemTrait(g, 118, 380, 1.3, { assis: true }); g.beginPath(); g.moveTo(206, 336); g.lineTo(360, 336); g.moveTo(222, 336); g.lineTo(222, 412); g.moveTo(344, 336); g.lineTo(344, 412); g.stroke(); g.beginPath(); g.ellipse(254, 328, 17, 5, 0, 0, TAU); g.stroke(); for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(284 + i * 30, 328, 7, 3, 0, 0, TAU); g.stroke(); } etoile(g, 300, 110, 26); }
      g.restore(); } }));
  // ---------- petits outils
  const add = (o) => { scene.add(o); return o; };
  const decalMat = (map, color, opacity = 1, additive = true) => new T.MeshBasicMaterial({ map, color, transparent: true, opacity, depthWrite: false, blending: additive ? T.AdditiveBlending : T.NormalBlending, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const flatPlane = (size) => { const g = new T.PlaneGeometry(size, size); g.rotateX(-Math.PI / 2); return g; };
  const place = (g, x, y, z, ry = 0) => { if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };
  function pool(make) { const list = []; return { get(i) { while (list.length <= i) list.push(make()); return list[i]; }, hideFrom(n) { for (let i = n; i < list.length; i++) list[i].visible = false; }, list }; }
  // ce qui se dresse entre la caméra et Flocon s'ouvre en rond autour de lui (points tramés) : murs, abris, sapins, chaise…
  const TROU = { p: { value: new T.Vector3(0, 0, -1) }, k: { value: 1.5 } };
  function perce(m) { const av = m.onBeforeCompile, cle = 'perce|' + (m.userData.cle || '') + av.toString(); m.onBeforeCompile = function (sh, r) { av.call(m, sh, r); sh.uniforms.trouP = TROU.p; sh.uniforms.trouK = TROU.k;
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', `uniform vec3 trouP; uniform float trouK;
void main() {
  { vec3 q = -vViewPosition; float u = dot(q, trouP) / dot(trouP, trouP); if (u > .03 && u < .93) { vec3 e = q - trouP * u; e.y *= e.y < 0. ? 1.9 : 1.; float d = length(e); if (d < trouK * mix(.45, 1., u)) discard; } }
`); }; m.customProgramCacheKey = () => cle; return m; }

  function boxy(w, h, d, seed, k = 0.2, fin = 9) { const g = weld(new T.IcosahedronGeometry(1, fin)), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 9, r = 1 / Math.pow(Math.pow(Math.abs(x), q) + Math.pow(Math.abs(y), q) + Math.pow(Math.abs(z), q), 1 / q); p.setXYZ(i, x * r * w / 2, y * r * h / 2, z * r * d / 2); }
    g.computeVertexNormals(); return k ? chisel(g, k, 1.1, seed) : g; }
  // un chapeau de neige : la peau du bloc lui-même, gonflée sur le dessus et rentrée dans la glace plus bas (jamais de trou)
  function snowCap(bloc, h, seed) { const g = bloc.clone(), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), up = Math.max(0, n.getY(i)), k = sm(0.10, 0.40, y / h + 0.34 * (fbm(x * 1.7 + seed, z * 1.7 + y * 0.6 + 20, 3) - 0.5)), o = lerp(-0.14, 0.05 + 0.09 * up, k); p.setXYZ(i, x + n.getX(i) * o, y + n.getY(i) * o + 0.03 * k, z + n.getZ(i) * o); }
    g.computeVertexNormals(); return g; }
  // un tour : un profil lissé qui tourne autour de l'axe
  function tour(prof, seg = 40, pas = 36) { const l = new T.CatmullRomCurve3(prof.map(([x, y]) => new T.Vector3(x, y, 0)), false, 'centripetal').getPoints(pas).map((v) => new T.Vector2(Math.max(0.001, v.x), v.y)); return new T.LatheGeometry(l, seg); }
  // réunir un groupe d'objets en une seule peau (les manchots de glace du jardin)
  function fonte(groupe) { groupe.updateMatrixWorld(true); const l = []; groupe.traverse((o) => { if (!o.isMesh || o.material.transparent) return; const g = o.geometry.clone(); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); g.applyMatrix4(o.matrixWorld); l.push(g); }); return mergeG(l); }

  // alléger une peau trop fine : les sommets d'une même case se rejoignent
  function allege(g, pas) { const p = g.attributes.position, idx = g.index.array, cases = new Map(), de = new Int32Array(p.count), S1 = [], N = [];
    for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) / pas) + ',' + Math.round(p.getY(i) / pas) + ',' + Math.round(p.getZ(i) / pas); let j = cases.get(k); if (j === undefined) { j = N.length; cases.set(k, j); N.push(0); S1.push(0, 0, 0); } de[i] = j; N[j]++; S1[j * 3] += p.getX(i); S1[j * 3 + 1] += p.getY(i); S1[j * 3 + 2] += p.getZ(i); }
    for (let j = 0; j < N.length; j++) for (let a = 0; a < 3; a++) S1[j * 3 + a] /= N[j]; const t = []; for (let i = 0; i < idx.length; i += 3) { const a = de[idx[i]], b = de[idx[i + 1]], c = de[idx[i + 2]]; if (a !== b && b !== c && a !== c) t.push(a, b, c); }
    const r = new T.BufferGeometry(); r.setAttribute('position', new T.Float32BufferAttribute(S1, 3)); r.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(N.length * 2), 2)); r.setIndex(t); r.computeVertexNormals(); return r; }

  function build(L, Q) {
    const W = { tps: [], halos: [] }, fin = Q.mobile ? 4 : 6, top = (n) => W.tps.push([n, Math.round(performance.now())]); top('debut');
    // ---------- ciel, brume, lune, sol
    W.sky = makeSky({ au: 0.95, braise: 0.55, lum: 1.0 }); scene.children.forEach((o) => { if (o.isMesh && o.material === W.sky) o.renderOrder = 6; });   // le ciel en dernier : on ne le calcule que là où on le voit
    scene.fog = new T.FogExp2(col(0.03, 0.055, 0.1), 0.011);
    W.moon = moon([-18, 26, -22], 1.12, { size: Q.mobile ? 20 : 25, amb: 0.26, bias: -0.00015, color: col(0.55, 0.68, 1.0) }); W.moon.shadow.mapSize.set(Q.shadow, Q.shadow);
    // la neige s'amoncelle au pied des murs ; au-delà du rempart, des dunes
    const hf = (x, z) => { const r = Math.hypot(x, z), inner = 0.05 * fbm(x * 0.4, z * 0.4, 3) - 0.025 + 0.02 * Math.sin(x * 0.31 + z * 0.17) + (r < 38 ? 0.26 * Math.exp(-Math.max(0, S.distMurs(x, z)) / 0.7) : 0), outer = 1.6 * fbm(x * 0.05 + 3, z * 0.05, 4) + 0.6 * sm(38, 60, r) * fbm(x * 0.02, z * 0.02, 3) * 6; return lerp(inner, outer, sm(37.8, 42, r)); };
    W.ground = terrain(230, Q.mobile ? 190 : 250, hf, snowMat(60, { color: col(0.62, 0.7, 0.86) })); W.ground.renderOrder = 4;
    mountains({ r: 360, h: 70, seed: 7 }); { const loin = add(new T.Mesh(new T.RingGeometry(96, 520, 64, 1).rotateX(-Math.PI / 2), snowMat(60, { color: col(0.62, 0.7, 0.86) }))); loin.position.y = 0.4; loin.receiveShadow = false; }
    top('sol'); const fl = [], rd = rng(21); L.decor.forEach((o) => { if (o.t === 'sapin') fl.push([o.x, 0, o.z, 4.6]); if (o.t === 'haie') fl.push([o.x, 0, o.z, 2.3]); });
    for (let i = 0; i < 170; i++) { const a = rd() * TAU, r = 45 + rd() * 65, x = Math.cos(a) * r, z = Math.sin(a) * r; fl.push([x, groundY(x, z), z, 3.5 + rd() * 6.5]); } perce(FIRM); forest(fl, 40);
    top('foret');
    // ---------- matières du fort : la glace sombre du Golem (fêlures bleues, liseré froid), sans sa lueur ; en qualité basse, une glace plus simple
    const rockIce = (rough) => { if (Q.mobile) return perce(iceMat(1, { color: col(0.04, 0.09, 0.16), rough, env: 1.0 })); const m = iceGolemMat({}, { rough, cc: 0, leger: true }); m.transmission = 0; m.color.setRGB(0.03, 0.07, 0.13); return perce(m); };
    const iceW = rockIce(0.22), iceS = rockIce(0.16), capM = perce(snowMat(4, { color: col(0.66, 0.74, 0.9) })), wood = perce(matte(col(0.22, 0.12, 0.06), 0.7)), bois2 = perce(matte(col(0.3, 0.17, 0.08), 0.75)), fer = perce(new T.MeshStandardMaterial({ color: col(0.05, 0.055, 0.07), roughness: 0.42, metalness: 0.7 })), pierre = perce(matte(col(0.13, 0.135, 0.16), 0.85));
    const mesh = (geo, mat, ombre = true) => { const m = add(new T.Mesh(geo, mat)); m.castShadow = ombre; m.receiveShadow = true; return m; };
    // ---------- les murs : des blocs taillés coiffés de neige, réunis par secteur (on ne dessine que ceux qu'on voit)
    const sect = {}, R1 = rng(33); let nb = 0;
    const modeles = [[2.45, 1.45, 1.5], [3.3, 1.6, 1.6], [1.7, 3.5, 1.7]].map(([w, h, d], k) => Array.from({ length: k === 2 ? 4 : 8 }, (_, i) => { const g = boxy(w, h, d, 50 + i + k * 20, 0.22, fin + (k === 2 ? 3 : 0)); return { g, c: snowCap(g, h, 7 + i + k * 9), w, h, d }; }));
    const bloc = (x, y, z, ry, w, h, d, mod = 0) => { const k = 'm' + Math.floor(((Math.atan2(z, x) + TAU) % TAU) / TAU * 8) + (Math.hypot(x, z) < 20 ? 'c' : ''), q = sect[k] = sect[k] || { g: [], c: [] }, i = nb++, m = modeles[mod][(i * 5) % modeles[mod].length], t = (g) => { g = g.clone(); g.scale(w / m.w, h / m.h, d / m.d); return place(g, x, y, z, ry + (i % 3 ? 0 : Math.PI)); }; q.g.push(t(m.g)); q.c.push(t(m.c)); };
    for (const w of L.murs) { const arc = w.k === 'arc', lg = arc ? (w.a1 - w.a0) * w.r : Math.hypot(w.x1 - w.x0, w.z1 - w.z0), n = Math.max(2, Math.round(lg / 2.35));
      for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) { if (row && i % 2 === 0) continue; const u = (i + 0.5) / n; let x, z, ry; if (arc) { const a = lerp(w.a0, w.a1, u); x = Math.cos(a) * w.r; z = Math.sin(a) * w.r; ry = Math.PI / 2 - a; } else { x = lerp(w.x0, w.x1, u); z = lerp(w.z0, w.z1, u); ry = -Math.atan2(w.z1 - w.z0, w.x1 - w.x0); }
        const h = (row ? 0.85 : 1.35) + R1() * 0.25; bloc(x, (row ? 1.55 : 0.6) + (row ? 0 : R1() * 0.06), z, ry + (R1() - 0.5) * 0.06, lg / n + 0.18, h, 1.5 - row * 0.25); } }
    // le rempart : trois rangs, un créneau sur deux ; la grande porte s'ouvre au sud
    const nR = 74; for (let row = 0; row < 3; row++) for (let i = 0; i < nR; i++) { const a = (i + (row % 2) * 0.5) / nR * TAU; if (row === 2 && i % 2) continue; if (Math.abs(S.angDiff(a, Math.PI / 2)) < 0.115) continue; const r = Cg.RO + 0.85 + R1() * 0.15, h = 1.5 + R1() * 0.25; bloc(Math.cos(a) * r, row * 1.38 + h / 2 - 0.15, Math.sin(a) * r, Math.PI / 2 - a + (R1() - 0.5) * 0.05, 3.3, h, 1.6, 1); }
    // les piliers des quatre portes de la cour : de gros montants coiffés de neige, une lampe au sommet
    for (let k = 0; k < 4; k++) for (const sg of [-1, 1]) { const a = k * Math.PI / 2 + sg * (Cg.PORTE + 0.015); bloc(Math.cos(a) * Cg.RI, 1.45, Math.sin(a) * Cg.RI, Math.PI / 2 - a, 1.7, 3.5, 1.7, 2); }
    top('blocs');
    W.murs = Object.values(sect).map((q) => { const m = mesh(mergeG(q.g), iceW), c = mesh(mergeG(q.c), capM, false); return [m, c]; });
    // les piliers des quatre portes de la cour et les arches des passages
    const tours = [], lampes = [], lueurs = []; const lueur = (x, y, z, s = 1.5, p = 1.4) => { const g = add(glow(col(1, 0.66, 0.3), s, p)); g.position.set(x, y, z); lueurs.push(g); return g; };
    const fleche = (x, z, h, w, seed) => { const g = chisel(loft([{ y: -1, rx: w * 1.3 }, { y: h * 0.2, rx: w }, { y: h * 0.55, rx: w * 0.7 }, { y: h * 0.85, rx: w * 0.3 }, { y: h, rx: 0.04 }], { n: Q.mobile ? 16 : 26, m: Q.mobile ? 20 : 32, shape: (q) => 1 + 0.18 * Math.sin(q * 3 + seed) * Math.cos(q * 5) }), 0.16 + 0.17 * w, 0.35, 90 + seed); tours.push(place(g, x, groundY(x, z) - 0.3, z)); };
    for (let k = 0; k < 4; k++) for (const sg of [-1, 1]) { const a = k * Math.PI / 2 + sg * (Cg.PORTE + 0.01); lampes.push([Math.cos(a) * Cg.RI, 3.32, Math.sin(a) * Cg.RI]); }
    for (let k = 0; k < 4; k++) { const a = (k + 0.5) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), r0 = Cg.PASS0 - 0.35, r1 = Cg.PASS1 + 0.35, pt = (u, y) => [c * lerp(r0, r1, u), y, s * lerp(r0, r1, u)];
      tours.push(chisel(sweep([pt(0, -0.4), pt(0.02, 1.4), pt(0.16, 2.9), pt(0.5, 3.75), pt(0.84, 2.9), pt(0.98, 1.4), pt(1, -0.4)], () => 0.55, { n: 40, m: 18 }), 0.2, 0.7, 130 + k)); lueur(...pt(0.5, 3.0), 1.4, 1.2); }
    // les flèches du rempart, aux fenêtres allumées, et les deux tours de la grande porte
    for (let i = 0; i < 13; i++) { const a = Math.PI / 2 + (i + 1) / 14 * TAU, r = 39.6 + R1() * 2.4, h = 11 + R1() * 11, w = 1.7 + R1() * 1.3, x = Math.cos(a) * r, z = Math.sin(a) * r; fleche(x, z, h, w, i); for (let k = 0; k < 2; k++) { const y = h * (0.25 + 0.22 * k) + 1.4, q = r - w * (1.42 - 0.75 * y / h) - 0.25; lueur(Math.cos(a) * q, y, Math.sin(a) * q); } }
    for (const sg of [-1, 1]) { fleche(sg * 4.7, 37.4, 12, 2.0, 40 + sg); lueur(sg * 4.6, 5.6, 34.7); lueur(sg * 4.6, 8.2, 35.3, 1.2); } top('fleches');
    W.spires = mesh(mergeG(tours), iceS);
    { const pl = []; for (const sg of [-1, 1]) for (let i = 0; i < 4; i++) pl.push(place(boxy(0.74, 5.0 - 0.18 * i, 0.3, 5 + i, 0.03, 5), sg * (0.42 + i * 0.76), 2.45 - 0.09 * i, 36.5)); mesh(mergeG(pl), wood); const br = []; for (const y of [1.0, 2.6, 4.0]) br.push(place(boxy(6.2, 0.2, 0.1, 3, 0, 4), 0, y, 36.3)); for (const sg of [-1, 1]) br.push(place(new T.TorusGeometry(0.24, 0.045, 10, 24), sg * 0.55, 2.15, 36.2)); mesh(mergeG(br), fer); }
    top('fusion');
    // ---------- le décor de chaque lieu
    const D = (t) => L.decor.filter((o) => o.t === t);
    // les abris : gros blocs de glace
    { const g = [], c = []; L.blocks.forEach((b, i) => { const q = boxy(b.r * 2.1, b.h, b.r * 1.8, 7 + i, 0.3, Q.mobile ? 8 : 13); c.push(place(snowCap(q, b.h, 30 + i), b.x, b.h * 0.46, b.z, b.rot)); g.push(place(q, b.x, b.h * 0.46, b.z, b.rot)); }); mesh(mergeG(g), iceS); mesh(mergeG(c), capM, false); }
    // l'esplanade : le traîneau et ses sacs, les caisses
    for (const o of D('traineau')) { const g = new T.Group(); g.position.set(o.x, 0, o.z); g.rotation.y = o.a; add(g); const rouge = perce(matte(col(0.4, 0.045, 0.05), 0.5)), or = perce(new T.MeshStandardMaterial({ color: col(0.8, 0.5, 0.16), roughness: 0.35, metalness: 0.6 })), jute = perce(matte(col(0.3, 0.2, 0.11), 0.95)); const M = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
      for (const s of [-1, 1]) { M(sweep([[-1.5, 0.1, s * 0.62], [0.9, 0.08, s * 0.62], [1.55, 0.2, s * 0.62], [1.78, 0.62, s * 0.62], [1.5, 0.86, s * 0.62]], () => 0.045, { n: 40, m: 10 }), or); for (const x of [-0.9, 0.6]) M(sweep([[x, 0.1, s * 0.62], [x, 0.42, s * 0.56]], () => 0.04, { n: 6, m: 8 }), or); }
      M(loft([{ y: 0.38, rx: 0.02 }, { y: 0.4, rx: 1.2, rz: 0.6 }, { y: 0.7, rx: 1.42, rz: 0.72 }, { y: 1.05, rx: 1.5, rz: 0.78 }, { y: 1.07, rx: 1.42, rz: 0.7 }, { y: 0.75, rx: 1.3, rz: 0.62 }], { n: 26, m: 44, shape: (a) => sq(a, 5) * 0.86 }), rouge); M(lump(0.62, 5, 0.12, 1.4, 4, [1, 0.95, 0.9]), jute, -0.55, 1.12, 0); M(lump(0.45, 5, 0.12, 1.5, 8, [1, 1, 0.9]), jute, 0.4, 1.05, 0.12); M(lump(0.72, 5, 0.2, 1.2, 9, [1.1, 0.24, 0.9]), capM, -0.5, 1.68, 0); }
    { const g = [], c = [], f = []; for (const o of D('caisses')) for (const [x, y, z, s, a] of [[-0.55, 0.45, 0.1, 0.95, 0.1], [0.55, 0.42, -0.15, 0.85, 0.4], [-0.1, 1.28, 0, 0.75, 0.7]]) { const ry = o.a + a, q = boxy(s, s, s, 60 + x * 9, 0.03, 6), X = o.x + x, Z = o.z + z; c.push(place(snowCap(boxy(s, s, s, 60, 0.03, 8), s, 9 + x), X, y, Z, ry)); g.push(place(q, X, y, Z, ry)); for (const e of [-0.36, 0.36]) f.push(place(boxy(s * 1.03, s * 0.12, s * 1.03, 3, 0, 4), X, y + e * s, Z, ry)); } mesh(mergeG(g), bois2); mesh(mergeG(f), wood); mesh(mergeG(c), capM, false); }
    // le jardin : la fontaine gelée, ses jets figés, et les manchots de glace
    const glaceC = iceMat(2, { color: col(0.16, 0.34, 0.5), rough: 0.12, env: 1.9 });
    for (const o of D('fontaine')) { mesh(place(tour([[1.2, 0], [2.25, 0.02], [2.3, 0.5], [2.12, 0.62], [2.0, 0.5], [1.95, 0.3], [0.5, 0.28], [0.34, 0.6], [0.3, 1.5], [1.05, 1.86], [1.12, 2.02], [1.0, 2.02], [0.3, 1.8], [0.2, 2.1], [0.16, 2.7], [0.02, 2.9]], 64, 90), o.x, 0, o.z), pierre);
      const j = [place(tour([[0.02, 0.45], [1.2, 0.44], [1.9, 0.42], [1.98, 0.36]], 48, 16), o.x, 0, o.z)]; const RJ = rng(9); for (let k = 0; k < 11; k++) { const a = k / 11 * TAU + RJ() * 0.2, r = 1.06, b = 1.38 + RJ() * 0.25, P0 = (r, y) => [o.x + Math.cos(a) * r, y, o.z + Math.sin(a) * r]; j.push(sweep([P0(r * 0.9, 2.02), P0(r + 0.14, 1.98), P0(b, 1.35), P0(b + 0.06, 0.44)], (u) => 0.05 + 0.07 * u + 0.03 * Math.sin(u * 14 + k), { n: 26, m: 9 })); }
      for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, P0 = (r, y) => [o.x + Math.cos(a) * r, y, o.z + Math.sin(a) * r]; j.push(sweep([P0(0.03, 2.75), P0(0.2, 3.25), P0(0.5, 3.0), P0(0.62, 2.0)], (u) => 0.045 + 0.05 * u, { n: 20, m: 8 })); } mesh(mergeG(j), glaceC); lueur(o.x, 1.1, o.z, 3.2, 0.25).material.color.setRGB(0.18, 0.4, 0.7); }
    { const st = [], so = [], p = penguin({ h: 1.25 }); pengWalk(p, 0.9, 1.1); const M0 = allege(fonte(p), 0.045); D('statue').forEach((o) => { st.push(place(M0.clone(), o.x, 0.62, o.z, Math.PI / 2 - o.a)); so.push(place(tour([[0.02, 0], [0.66, 0], [0.7, 0.14], [0.56, 0.24], [0.54, 0.5], [0.62, 0.62], [0.02, 0.64]], 36, 30), o.x, 0, o.z)); }); mesh(mergeG(st), glaceC); mesh(mergeG(so), pierre); }
    // la forge : l'âtre et sa cheminée coiffée de neige, ses braises, l'enclume, les bûches, les tonneaux
    W.atre = []; for (const o of D('atre')) { const c = chisel(loft([{ y: -0.4, rx: 2.5, rz: 2.3 }, { y: 0.8, rx: 2.45, rz: 2.3 }, { y: 1.9, rx: 2.2, rz: 2.1 }, { y: 2.9, rx: 1.3, rz: 1.25 }, { y: 4.4, rx: 0.86, rz: 0.86 }, { y: 6.0, rx: 0.8, rz: 0.8 }, { y: 6.05, rx: 0.6, rz: 0.6 }, { y: 5.6, rx: 0.5 }], { n: 48, m: 56, shape: (a) => sq(a, 5) * 0.88 }), 0.24, 0.8, 77); mesh(place(c, o.x, 0, o.z), pierre);
      mesh(place(snowCap(boxy(3.4, 0.5, 3.2, 12, 0.1, 10), 0.5, 5), o.x - 0.1, 2.35, o.z), capM, false); const ar = new T.Mesh(new T.TorusGeometry(0.95, 0.24, 14, 36, Math.PI), pierre); ar.position.set(o.x + 2.12, 0.72, o.z); ar.rotation.y = Math.PI / 2; add(ar); const noir = new T.Mesh(new T.CircleGeometry(0.95, 32), new T.MeshBasicMaterial({ color: col(0.012, 0.006, 0.004) })); noir.position.set(o.x + 2.2, 0.72, o.z); noir.rotation.y = Math.PI / 2; add(noir);
      for (let k = 0; k < 4; k++) { const e = add(glow(col(1, 0.36, 0.1), 0.9 - k * 0.1, 1.1)); e.position.set(o.x + 2.35, 0.25 + 0.08 * k, o.z + (k - 1.5) * 0.36); W.atre.push(e); } const h = add(softGlow(col(1, 0.4, 0.12), 5, 0.5)); h.position.set(o.x + 2.6, 0.8, o.z); W.atre.push(h); }
    for (const o of D('enclume')) { const g = []; g.push(place(tour([[0.02, 0], [0.42, 0], [0.44, 0.5], [0.4, 0.55], [0.02, 0.56]], 30, 24), 0, 0, 0)); const bloc0 = mesh(place(g[0], o.x, 0, o.z), bois2); void bloc0; const e = mergeG([place(boxy(0.6, 0.16, 0.42, 1, 0, 6), 0, 0.64, 0), place(boxy(0.3, 0.26, 0.24, 1, 0, 6), 0, 0.8, 0), place(boxy(0.86, 0.24, 0.32, 1, 0, 6), 0, 1.02, 0), sweep([[0.36, 1.06, 0], [0.62, 1.08, 0], [0.92, 1.12, 0]], (u) => 0.12 * (1 - u) + 0.012, { n: 14, m: 14 })]); mesh(place(e, o.x, 0, o.z, o.a), fer); }
    { const tr = [], bt = []; for (const o of D('buches')) for (let r = 0; r < 4; r++) for (let i = 0; i < 5 - r; i++) { const x = (i - (4 - r) / 2) * 0.5, y = 0.24 + r * 0.42, c = new T.CylinderGeometry(0.235, 0.245, 2.0 + 0.2 * h2(i, r), 18); c.rotateX(Math.PI / 2); c.translate(x, y, 0.1 * (h2(r, i) - 0.5)); place(c, o.x, 0, o.z, o.a); tr.push(c); for (const sg of [-1, 1]) { const b = new T.CylinderGeometry(0.19, 0.19, 0.03, 16); b.rotateX(Math.PI / 2); b.translate(x, y, 0.1 * (h2(r, i) - 0.5) + sg * (1.0 + 0.1 * h2(i, r))); place(b, o.x, 0, o.z, o.a); bt.push(b); } } mesh(mergeG(tr), wood); mesh(mergeG(bt), perce(matte(col(0.5, 0.32, 0.16), 0.8))); for (const o of D('buches')) mesh(place(lump(1, 6, 0.16, 1.6, 6, [1.05, 0.3, 1.02]), o.x, 1.74, o.z, o.a), capM, false); }
    { const t = [], f = [], c = []; for (const o of D('tonneau')) { t.push(place(tour([[0.02, 0], [0.4, 0], [0.5, 0.3], [0.54, 0.55], [0.5, 0.82], [0.4, 1.08], [0.36, 1.08], [0.02, 1.02]], 32, 36), o.x, 0, o.z)); for (const [y, r] of [[0.26, 0.5], [0.84, 0.5]]) { const b = new T.TorusGeometry(r, 0.03, 8, 40); b.rotateX(Math.PI / 2); f.push(place(b, o.x, y, o.z)); } c.push(place(lump(0.42, 5, 0.1, 2, 3, [1, 0.35, 1]), o.x, 1.08, o.z)); } mesh(mergeG(t), bois2); mesh(mergeG(f), fer); mesh(mergeG(c), capM, false); }
    top('decor');
    // ---------- la tablée (au nord) : nappe rouge, bancs, assiettes ; huit places pour les lanternes ; la grande chaise vide au bout ; les guirlandes
    const Tb = L.table, tab = new T.Group(); tab.position.set(Tb.x, 0, Tb.z); add(tab);
    const cloth = matte(col(0.42, 0.05, 0.05), 0.85), M2 = (geo, mat, x = 0, y = 0, z = 0, om = true) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = om; m.receiveShadow = true; tab.add(m); return m; };
    M2(boxy(Tb.hx * 2, 0.1, Tb.hz * 2, 1, 0, 9), cloth, 0, 0.61, 0); M2(loft([{ y: 0.26, rx: Tb.hx + 0.06, rz: Tb.hz + 0.06 }, { y: 0.45, rx: Tb.hx + 0.04, rz: Tb.hz + 0.04 }, { y: 0.63, rx: Tb.hx, rz: Tb.hz }], { n: 8, m: 180, shape: (a, v) => sq(a, 14) * 0.955 * (1 + (1 - v) * 0.012 * Math.sin(a * 46)) }), cloth); cloth.side = T.DoubleSide;
    { const l = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) l.push(place(boxy(0.1, 0.62, 0.1, 1, 0, 4), sx * (Tb.hx - 0.25), 0.3, sz * (Tb.hz - 0.18))); for (const sz of [-1, 1]) { l.push(place(boxy(Tb.hx * 1.9, 0.08, 0.34, 1, 0, 7), 0, 0.36, sz * (Tb.hz + 0.45))); for (const sx of [-1, 1]) l.push(place(boxy(0.1, 0.36, 0.3, 1, 0, 4), sx * Tb.hx * 0.8, 0.17, sz * (Tb.hz + 0.45))); } M2(mergeG(l), wood); }
    { const p = []; for (let i = 0; i < 8; i++) for (const sz of [-1, 1]) p.push(place(tour([[0.02, 0], [0.09, 0], [0.14, 0.02], [0.13, 0.026], [0.02, 0.012]], 24, 12), -Tb.hx + 0.45 + i * (Tb.hx * 2 - 0.9) / 7, 0.665, sz * 0.44)); M2(mergeG(p), new T.MeshStandardMaterial({ color: col(0.85, 0.86, 0.9), roughness: 0.3 }), 0, 0, 0, false); }
    W.chair = new T.Group(); { const c = [place(boxy(2.2, 0.5, 2.0, 71, 0.05), 0, 1.2, 0), place(boxy(2.2, 3.2, 0.34, 72, 0.05), 0, 2.9, -0.9)]; for (const sx of [-1, 1]) for (const sz of [-1, 1]) c.push(place(boxy(0.24, 1.3, 0.24, 73, 0.02, 5), sx * 0.95, 0.6, sz * 0.85)); const m = new T.Mesh(mergeG(c), wood); m.castShadow = m.receiveShadow = true; W.chair.add(m); } const ch = D('chaise')[0]; W.chair.position.set(ch.x, 0, ch.z); W.chair.rotation.y = -Math.PI / 2; add(W.chair);
    { const m = [], P = D('mat'), H = 3.9; P.forEach((o) => m.push(place(tour([[0.02, -0.2], [0.11, -0.2], [0.08, 1.5], [0.06, H], [0.12, H + 0.08], [0.02, H + 0.2]], 18, 30), o.x, 0, o.z))); const fil = (a, b, creux) => [0, 0.25, 0.5, 0.75, 1].map((u) => [lerp(a.x, b.x, u), H - creux * 4 * u * (1 - u), lerp(a.z, b.z, u)]); const amp = [], lig = [[P[2], P[3], 1.3], [P[2], P[3], 0.5], [P[0], P[2], 0.6], [P[1], P[3], 0.6], [P[0], P[3], 1.0], [P[1], P[2], 1.0]]; for (const [a, b, c] of lig) { const pts = fil(a, b, c); m.push(sweep(pts, () => 0.016, { n: 40, m: 5 })); const cv = new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(...q))), n = Math.round(cv.getLength() / 0.85); for (let i = 1; i < n; i++) amp.push(cv.getPointAt(i / n)); } mesh(mergeG(m), wood);
      // les ampoules : éteintes au début, une guirlande de plus à chaque lanterne rapportée
      const teintes = [[1, 0.62, 0.22], [1, 0.3, 0.16], [0.35, 0.85, 0.5], [0.4, 0.65, 1.0]]; W.amp = add(new T.InstancedMesh(new T.SphereGeometry(0.075, 12, 10), new T.MeshBasicMaterial({ toneMapped: false }), amp.length)); const d = new T.Object3D(); amp.forEach((p, i) => { d.position.copy(p); d.position.y -= 0.09; d.updateMatrix(); W.amp.setMatrixAt(i, d.matrix); W.amp.setColorAt(i, col(0.012, 0.014, 0.02)); }); W.amp.src = amp.map((_, i) => teintes[i % 4]); W.amp.ord = amp.map((_, i) => h2(i, 3)); W.amp.eclat = -1; }
    W.slots = []; for (let i = 0; i < Cg.LANTERNS; i++) W.slots.push(new T.Vector3(Tb.x - Tb.hx + 0.4 + i * (Tb.hx * 2 - 0.8) / (Cg.LANTERNS - 1), 0.66, Tb.z));
    // ---------- les huit lanternes : cage sombre, vitres qui luisent, halo ; chacune garde son objet toute la partie
    const lanternMat = perce(matte(col(0.08, 0.06, 0.05), 0.5)), vitre = () => perce(new T.MeshStandardMaterial({ color: col(1, 0.7, 0.3), emissive: col(1, 0.55, 0.2), emissiveIntensity: 3.5, roughness: 0.4 })), paneMat = vitre();
    const cage = mergeG([place(tour([[0.02, 0], [0.13, 0], [0.135, 0.035], [0.02, 0.04]], 20, 10), 0, 0, 0), place(tour([[0.17, 0], [0.12, 0.05], [0.05, 0.11], [0.02, 0.13]], 20, 12), 0, 0.3, 0), place(new T.TorusGeometry(0.05, 0.012, 8, 18), 0, 0.47, 0), ...[0, 1, 2, 3].map((k) => { const c = new T.CylinderGeometry(0.011, 0.011, 0.28, 8); return place(c, Math.cos(k * TAU / 4 + 0.78) * 0.115, 0.17, Math.sin(k * TAU / 4 + 0.78) * 0.115); })]), verre = place(tour([[0.02, 0.03], [0.09, 0.04], [0.102, 0.15], [0.09, 0.28], [0.02, 0.3]], 20, 16), 0, 0, 0), neigeL = lump(0.42, 5, 0.22, 1.7, 12, [1, 0.42, 1]);
    W.lamps = L.lant.map((q, i) => { const g = new T.Group(), a = new T.Mesh(cage, lanternMat), v = new T.Mesh(verre, vitre()); a.castShadow = true; g.add(a, v); const gl = glow(col(1, 0.62, 0.28), 1.5, 1.4); gl.position.y = 0.2; g.add(gl); add(g); g.gl = gl; g.v = v; const n = add(new T.Mesh(neigeL, capM)); n.position.set(q.x + 0.16, groundY(q.x, q.z) + 0.02, q.z + 0.1); n.rotation.y = i * 2; n.receiveShadow = true; n.visible = false; g.tas = n; return g; });
    const LUEUR = canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 12; i++) { const u = i / 12, a = Math.pow(1 - u, 2) / (1 + 3.5 * u); gr.addColorStop(u, `rgba(255,255,255,${a.toFixed(3)})`); } g.fillStyle = gr; g.fillRect(0, 0, w, w); });
    W.feux = [{ x: Tb.x, y: 2.4, z: Tb.z + 0.6, r: 16, d: 1.8, k: 0, c: [1, 0.62, 0.3] }, ...L.braz.map((b) => ({ x: b.x, y: 2.7, z: b.z, r: 15, d: 1.7, k: 0, c: [1, 0.47, 0.15] }))]; W.feux.forEach((f, i) => { f.sol = add(new T.Mesh(flatPlane(i ? 17 : 19), decalMat(LUEUR, col(...f.c), 0))); f.sol.position.set(f.x, 0.09, f.z); }); W.lum = [0, 1, 2].map(() => add(new T.PointLight(0xffffff, 0, 16, 1.75)));
    // les lampes des piliers : la même cage, plus grande
    { const c = [], v = []; for (const [x, y, z] of lampes) { const s = 1.75; c.push(place(cage.clone().scale(s, s, s), x, y, z)); v.push(place(verre.clone().scale(s, s, s), x, y, z)); W.halos.push(lueur(x, y + 0.32, z, 2.3, 1.25)); } mesh(mergeG(c), lanternMat); mesh(mergeG(v), paneMat, false); }
    top('tablee');
    // ---------- les braseros : vasque de pierre sur un fût, bûches ; éteints, ils sont froids et givrés
    const stone = perce(matte(col(0.2, 0.2, 0.22), 0.8)), logM = matte(col(0.18, 0.1, 0.05), 0.9), vasque = tour([[0.34, 0], [0.46, 0.1], [0.3, 0.26], [0.24, 0.95], [0.42, 1.08], [0.78, 1.28], [0.86, 1.5], [0.78, 1.53], [0.68, 1.34], [0.05, 1.26]], 56, 40);
    W.braz = L.braz.map((b) => { const g = new T.Group(); g.position.set(b.x, 0, b.z); add(g); const bowl = new T.Mesh(vasque, stone); bowl.castShadow = bowl.receiveShadow = true; g.add(bowl);
      const lg = []; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4, c = new T.CylinderGeometry(0.065, 0.085, 0.82, 14); c.rotateX(0.62); c.rotateY(-a); lg.push(place(c, Math.cos(a) * 0.2, 1.62, Math.sin(a) * 0.2)); } const logs = new T.Mesh(mergeG(lg), logM); logs.castShadow = true; g.add(logs);
      const fl = []; for (let k = 0; k < 5; k++) { const s = new T.Sprite(new T.SpriteMaterial({ map: FLAME, color: col(2.1, 0.95, 0.34), blending: T.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); s.position.set((k - 2) * 0.12, 1.8, 0); s.scale.set(0.6, 1.1, 1); g.add(s); fl.push(s); }
      const gl = softGlow(col(1, 0.55, 0.2), 6, 1.2); gl.position.y = 1.8; g.add(gl); const ember = glow(col(1, 0.35, 0.08), 1.2, 1.0); ember.position.y = 1.45; g.add(ember);
      const ring = new T.Mesh(flatPlane(3.8), decalMat(CRACKS, col(1, 0.65, 0.25), 0)); ring.position.y = 0.05; g.add(ring);
      const frost = glow(col(0.4, 0.7, 1.0), 1.4, 0.5); frost.position.y = 1.5; g.add(frost);
      return { g, fl, gl, ember, ring, frost, logs, k: 0 }; });
    // ---------- les fagots : cinq branches liées
    const fagot = mergeG([[0, 0], [0.09, 0.03], [-0.09, 0.03], [0.045, 0.1], [-0.045, 0.1]].map(([x, y], i) => { const c = new T.CylinderGeometry(0.042, 0.052, 0.72 + 0.06 * (i % 3), 12); c.rotateZ(Math.PI / 2); c.rotateY((i - 2) * 0.05); return place(c, 0, y + 0.05, x); })), lien = new T.TorusGeometry(0.13, 0.018, 8, 24); lien.scale(1, 0.75, 1); lien.rotateY(Math.PI / 2); lien.translate(0.0, 0.09, 0);
    const corde = matte(col(0.55, 0.42, 0.22), 0.9), brun = matte(col(0.26, 0.14, 0.065), 0.85); W.makeBois = () => { const g = new T.Group(), a = new T.Mesh(fagot, brun), b = new T.Mesh(lien, corde); a.castShadow = true; g.add(a, b); const gl = glow(col(1, 0.62, 0.25), 1.6, 0.55); gl.position.y = 0.1; g.add(gl); g.gl = gl; add(g); return g; }; W.bois = L.tas.filter((q) => q.quoi === 'bois').map(() => W.makeBois());
    // ---------- les tas de neige à fouiller
    { const g = lump(1, 8, 0.2, 1.5, 21, [0.92, 0.6, 0.92]); W.tas = add(new T.InstancedMesh(g, snowMat(3, { color: col(0.72, 0.8, 0.97) }), L.tas.length)); W.tas.castShadow = W.tas.receiveShadow = true; W.tas.frustumCulled = false; W.tasK = L.tas.map(() => 1); }
    // ---------- les paillettes de l'Étoile
    W.stars = add(new T.InstancedMesh(starGeo(0.17), goldMat(1.5), Cg.PAILLETTES)); W.stars.frustumCulled = false; W.stars.castShadow = true; W.starGl = []; for (let i = 0; i < Cg.PAILLETTES; i++) W.starGl.push(add(glow(col(1, 0.72, 0.3), 1.0, 0.7)));
    // ---------- les gravures : une dalle de glace claire sous la neige ; le dessin s'allume quand on s'en approche
    W.grav = L.steles.map((q, i) => { const g = new T.Group(); g.position.set(q.x, groundY(q.x, q.z), q.z); g.rotation.y = Math.PI / 2 - q.a; add(g); const b = boxy(1.5, 2.3, 0.46, 300 + i, 0.09, 13), m = new T.Mesh(b, glaceC), c = new T.Mesh(snowCap(b, 2.3, 60 + i), capM); m.position.y = c.position.y = 1.0; m.castShadow = m.receiveShadow = true; g.add(m, c);
      const d = new T.Mesh(new T.PlaneGeometry(1.18, 1.57), decalMat(GRAV[0], col(0.2, 0.4, 0.8), 0.3)); d.position.set(0, 1.0, 0.29); g.add(d); const gl = softGlow(col(1, 0.6, 0.25), 3.4, 0); gl.position.set(0, 1.0, 0.7); g.add(gl); return { g, d, gl, k: 0 }; });
    // ---------- les herses de l'acte 3 : des pointes de glace ferment les quatre portes de la cour
    W.herses = [0, 1, 2, 3].map((k) => { const l = []; for (let i = 0; i < 9; i++) { const a = k * Math.PI / 2 + lerp(-Cg.PORTE, Cg.PORTE, (i + 0.5) / 9), h = 2.6 + 0.9 * h2(i, k); l.push(place(chisel(loft([{ y: -0.5, rx: 0.62 }, { y: 0.4, rx: 0.56 }, { y: h * 0.6, rx: 0.34 }, { y: h, rx: 0.02 }], { n: 16, m: 18 }), 0.1, 0.9, i + k * 9), Math.cos(a) * Cg.RI, 0, Math.sin(a) * Cg.RI, i)); } const m = mesh(mergeG(l), iceS); m.visible = false; return m; });
    top('petites choses');
    // ---------- le Golem du film, à l'échelle du fort
    // le Golem du livre animé : bleu clair, couronne de pics (demande du commanditaire, 21/12)
    W.golem = golem({ clair: true, pics: true }); W.golem.scale.setScalar(0.75); add(W.golem); W.jambes = [W.golem.children[0], W.golem.children[1]]; { const vus = new Set(); W.golem.traverse((o) => { if (o.isMesh && !vus.has(o.material)) { vus.add(o.material); perce(o.material); } }); }
    top('golem'); W.golemShadow = new T.Mesh(flatPlane(12), decalMat(SHADOW, col(1, 1, 1), 0.5, false)); W.golemShadow.position.y = 0.02; add(W.golemShadow);
    W.core = col(1, 0.52, 0.16);
    // les six fissures : leur place sur le corps, trouvée en lançant un rayon vers le Golem à genoux (pose de référence)
    W.cracks = []; { W.golem.position.set(0, -1.65, 0); W.golem.rotation.set(0, 0, 0); W.golem.torso.rotation.x = 0.28; W.golem.updateMatrixWorld(true);
      const ray = new T.Raycaster(), meshes = []; W.golem.traverse((o) => { if (o.isMesh) meshes.push(o); });
      L.cracks.forEach((c) => { const a = c.a, y = Math.min(5.2, c.y); const o = new T.Vector3(Math.cos(a) * 14, y, Math.sin(a) * 14), d = new T.Vector3(-Math.cos(a), 0, -Math.sin(a)); ray.set(o, d); const hit = ray.intersectObjects(meshes, false)[0];
        const pw = hit ? hit.point.clone().addScaledVector(d, -0.15) : new T.Vector3(Math.cos(a) * 3.6, y, Math.sin(a) * 3.6); const local = W.golem.worldToLocal(pw.clone());
        const m = glow(col(0.4, 0.7, 1.2), 1.6, 0.9); m.position.copy(local); m.scale.setScalar(1.6 / 0.75); W.golem.add(m); const ring = glow(col(1, 0.7, 0.3), 3.4, 0); ring.position.copy(local); ring.scale.setScalar(3.4 / 0.75); W.golem.add(ring); W.cracks.push({ m, ring, local }); }); W.fis = W.golem.coreU.fis; W.fisC = W.golem.coreU.fisC; }
    // ses traces de pas dans la neige
    W.traces = []; for (let i = 0; i < 14; i++) { const m = add(new T.Mesh(flatPlane(3.4), decalMat(SHADOW, col(0.5, 0.7, 1.2), 0, false))); m.visible = false; W.traces.push({ m, t: 99 }); } W.iTrace = 0;
    // ---------- Flocon, le manchot du film (bonnet turquoise, écharpe moutarde), la boussole d'étincelles à ses pieds
    W.p = penguin({ h: 0.73 }); add(W.p); W.pShadow = new T.Mesh(flatPlane(1.1), decalMat(SHADOW, col(1, 1, 1), 0.6, false)); add(W.pShadow);
    W.pFlame = new T.Sprite(new T.SpriteMaterial({ map: FLAME, color: col(1.8, 1.2, 0.7), blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); W.pFlame.scale.set(0.22, 0.4, 1); add(W.pFlame);
    W.pFlameGl = glow(col(1, 0.55, 0.2), 1.6, 1.3); add(W.pFlameGl); W.pLight = new T.PointLight(col(1, 0.6, 0.3), 0, 9, 1.8); add(W.pLight);
    W.ringLight = add(new T.Mesh(new T.RingGeometry(0.55, 0.68, 40).rotateX(-Math.PI / 2), decalMat(null, col(1, 0.75, 0.35), 0)));
    W.boussole = add(new T.Mesh(new T.RingGeometry(0.72, 0.8, 32, 1, -0.42, 0.84).rotateX(-Math.PI / 2), decalMat(null, col(1.2, 0.8, 0.35), 0)));
    // ---------- ce qui apparaît et disparaît
    // l'aide de l'acte 3 (après 40 s, voir g4-jeu.js) : une lueur douce et un rai de lumière là où se placer ; jamais un cercle, qui voudrait dire « danger »
    const HALO = canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.35, 'rgba(255,255,255,.8)'); gr.addColorStop(0.7, 'rgba(255,255,255,.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
    W.place = add(new T.Mesh(flatPlane(5), decalMat(HALO, col(1, 0.36, 0.03), 0, false))); W.rai = glow(col(1, 0.46, 0.08), 1, 1.3); W.rai.material.blending = T.NormalBlending; W.rai.scale.set(2.4, 11, 1); W.rai.material.opacity = 0; add(W.rai);
    W.fists = pool(() => { const m = add(new T.Mesh(flatPlane(2), decalMat(CRACKS, col(1, 0.6, 0.2), 0))); return m; });
    W.waves = pool(() => add(new T.Mesh(new T.RingGeometry(0.88, 1.0, 96, 1).rotateX(-Math.PI / 2), decalMat(SPRAY, col(0.85, 0.95, 1.2), 0.9))));
    W.iceShadow = pool(() => add(new T.Mesh(flatPlane(2), decalMat(SHADOW, col(1, 1, 1), 0, false))));
    const icicleG = loft([{ y: -0.75, rx: 0.01 }, { y: -0.3, rx: 0.1 }, { y: 0.3, rx: 0.19 }, { y: 0.7, rx: 0.2 }, { y: 0.75, rx: 0.02 }], { n: 14, m: 14, shape: (a) => 1 + 0.12 * Math.sin(a * 5) }), icicleM = iceMat(1, { color: col(0.4, 0.6, 0.8), rough: 0.1, env: 2.4 });
    W.icicles = pool(() => { const m = add(new T.Mesh(icicleG, icicleM)); m.castShadow = true; return m; });
    const pebMat = matte(col(0.12, 0.16, 0.22), 0.6), pebG = lump(0.48, 7, 0.25, 2.0, 3, [1, 0.8, 1]);
    W.pebs = pool(() => { const g = new T.Group(); const body = new T.Mesh(pebG, pebMat); body.castShadow = true; g.add(body);
      g.eyes = [-1, 1].map((s) => { const e = glow(col(0.45, 0.8, 1.6), 0.22, 1.4); e.position.set(s * 0.15, 0.12, 0.42); g.add(e); return e; });
      g.z = new T.Sprite(new T.SpriteMaterial({ map: ZZ, transparent: true, depthWrite: false })); g.z.scale.setScalar(0.45); g.z.position.y = 0.9; g.add(g.z); add(g); return g; });
    W.sweeps = pool(() => { const m = add(new T.Mesh(new T.RingGeometry(1, 2, 48, 1, 0, 1).rotateX(-Math.PI / 2), decalMat(CRACKS, col(1, 0.6, 0.2), 0))); return m; });
    W.sweepWall = pool(() => add(new T.Mesh(new T.PlaneGeometry(1, 1.6), decalMat(SPRAY, col(0.9, 0.97, 1.2), 0.9))));
    const ballG = new T.SphereGeometry(0.13, 16, 12), ballM = matte(col(0.95, 0.97, 1), 0.6);
    W.balls = pool(() => add(new T.Mesh(ballG, ballM)));
    W.flames = pool(() => { const g = new T.Group(); const f = new T.Sprite(new T.SpriteMaterial({ map: FLAME, color: col(2, 1.3, 0.7), blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); f.scale.set(0.35, 0.6, 1); g.add(f); const gl = glow(col(1, 0.55, 0.2), 2.2, 1.6); g.add(gl); add(g); return g; });
    // ---------- particules (neige soulevée, étincelles, éclats) : un seul nuage de points
    const NP = Q.particles, pp = new Float32Array(NP * 3), pc = new Float32Array(NP * 3), pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); pg.setAttribute('color', new T.BufferAttribute(pc, 3));
    W.parts = { n: NP, pp, pc, pg, list: [], obj: add(new T.Points(pg, new T.PointsMaterial({ map: GLOW, size: 0.22, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }))) }; W.parts.obj.frustumCulled = false;
    W.snow = snowfall(Q.snow, [40, 22, 40], { size: 0.08 });
    { const n = Q.mobile ? 140 : 320, b = new Float32Array(n * 4), p = new Float32Array(n * 6), rv = rng(8), g = new T.BufferGeometry(); for (let i = 0; i < n; i++) { b[i * 4] = rv() * 40; b[i * 4 + 1] = 0.15 + rv() * rv() * 6; b[i * 4 + 2] = rv() * 40; b[i * 4 + 3] = 0.6 + rv() * 0.8; } g.setAttribute('position', new T.BufferAttribute(p, 3)); const cl0 = new Float32Array(n * 6); for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { cl0[i * 6 + a] = 0; cl0[i * 6 + 3 + a] = [0.8, 0.9, 1.1][a]; } g.setAttribute('color', new T.BufferAttribute(cl0, 3));
      W.vent = add(new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }))); W.vent.frustumCulled = false; W.vent.d = 0; W.vent.tick = (dt, c, wx, wz, v) => { W.vent.d += v * dt; const w = (x, o) => (((x - o) % 40) + 60) % 40 - 20 + o; for (let i = 0; i < n; i++) { const s = b[i * 4 + 3], x = w(b[i * 4] + wx * W.vent.d * s, c.x), z = w(b[i * 4 + 2] + wz * W.vent.d * s, c.z), y = b[i * 4 + 1] + 0.18 * Math.sin(W.vent.d * 0.3 + i), l = 0.075 * v * s; p[i * 6] = x; p[i * 6 + 1] = y; p[i * 6 + 2] = z; p[i * 6 + 3] = x + wx * l; p[i * 6 + 4] = y; p[i * 6 + 5] = z + wz * l; } g.attributes.position.needsUpdate = true; }; }
    W.t = 0; W.shake = 0; W.L = L; W.Q = Q;
    // un exemplaire de chaque chose qui apparaîtra : la page les dessine une fois derrière l'écran titre (sinon, à-coup en pleine partie)
    top('fin'); W.pools = [W.fists, W.waves, W.iceShadow, W.icicles, W.pebs, W.sweeps, W.sweepWall, W.balls, W.flames]; W.pools.forEach((q) => { q.get(0); q.hideFrom(0); });
    return W;
  }
  // ---------- particules
  function burst(W, x, y, z, n, colr, o = {}) { const P = W.parts; for (let i = 0; i < n && P.list.length < P.n; i++) { const a = Math.random() * TAU, v = (o.v || 4) * (0.3 + Math.random() * 0.7);
      P.list.push({ x, y, z, vx: Math.cos(a) * v, vy: (o.up ?? 3) * (0.4 + Math.random()), vz: Math.sin(a) * v, g: o.g ?? 9, t: 0, life: (o.life || 0.9) * (0.6 + Math.random() * 0.6), c: colr }); } }
  function tickParts(W, dt) { const P = W.parts; let k = 0; P.list = P.list.filter((q) => (q.t += dt) < q.life);
    for (const q of P.list) { q.vy -= q.g * dt; q.x += q.vx * dt; q.y = Math.max(0.03, q.y + q.vy * dt); q.z += q.vz * dt; const f = 1 - q.t / q.life; P.pp[k * 3] = q.x; P.pp[k * 3 + 1] = q.y; P.pp[k * 3 + 2] = q.z; P.pc[k * 3] = q.c[0] * f; P.pc[k * 3 + 1] = q.c[1] * f; P.pc[k * 3 + 2] = q.c[2] * f; k++; }
    P.pg.setDrawRange(0, k); P.pg.attributes.position.needsUpdate = true; P.pg.attributes.color.needsUpdate = true; }
  // ---------- les événements de la partie : éclats, poussière (le son est branché par g4)
  const SNOWC = [0.8, 0.9, 1.1], GOLDC = [1.6, 1.0, 0.4];
  function onEvent(W, s, e) {
    const pres = e.d === undefined ? 1 : Math.max(0, 1 - e.d / 34), secoue = (k) => { W.shake = Math.max(W.shake, k); };
    if (e.type === 'fist') { burst(W, e.x, 0.3, e.z, 60, SNOWC, { v: 6, up: 5 }); secoue(0.6 * pres); }
    else if (e.type === 'stomp' || e.type === 'genou') { burst(W, e.x, 0.3, e.z, 80, SNOWC, { v: 9, up: 4 }); secoue(0.9 * pres); }
    else if (e.type === 'pas') { const g = s.g, k = W.iTrace++, T1 = W.traces[k % W.traces.length], c = k % 2 ? 1.5 : -1.5, x = e.x - Math.sin(g.face) * c, z = e.z + Math.cos(g.face) * c; T1.t = 0; T1.m.visible = true; T1.m.position.set(x, groundY(x, z) + 0.05, z); burst(W, x, 0.15, z, 14, SNOWC, { v: 3.5, up: 2, life: 0.7 }); secoue(0.42 * Math.max(0, 1 - e.d / 24)); }
    else if (e.type === 'ice') burst(W, e.x, 0.2, e.z, 24, [0.7, 0.9, 1.3], { v: 3, up: 3, life: 0.6 });
    else if (e.type === 'hit') { burst(W, e.x, 0.5, e.z, 30, [1.2, 1.3, 1.5], { v: 3, up: 3 }); secoue(0.4); }
    else if (e.type === 'tas') { burst(W, e.x, 0.4, e.z, 55, SNOWC, { v: 4, up: 5, life: 1.0 }); if (e.quoi === 'bois' || e.quoi === 'pail') burst(W, e.x, 0.5, e.z, 24, GOLDC, { v: 1.6, up: 4, g: 4, life: 1.2 }); }
    else if (e.type === 'plouf') burst(W, e.x, 0.6, e.z, 14, SNOWC, { v: 2.5, up: 2.5, life: 0.5 });
    else if (e.type === 'pail') burst(W, e.x, 0.6, e.z, 30, GOLDC, { v: 2.2, up: 3.5, g: 3, life: 1.0 });
    else if (e.type === 'bois' || e.type === 'pick') burst(W, s.p.x, 0.6, s.p.z, 18, GOLDC, { v: 1.6, up: 3, g: 4, life: 0.8 });
    else if (e.type === 'grav') { const d = W.grav[e.i]; d.d.material.map = GRAV[(e.n - 1) % 4]; burst(W, e.x, 1.2, e.z, 60, GOLDC, { v: 2.4, up: 4, g: 3, life: 1.5 }); }
    else if (e.type === 'peb') burst(W, e.x, 0.3, e.z, 26, SNOWC, { v: 3, up: 4 });
    else if (e.type === 'souffle') W.shake = 0.5;
    else if (e.type === 'brazLit') { const b = W.L.braz[e.i]; burst(W, b.x, 1.4, b.z, 90, GOLDC, { v: 3, up: 6, g: 3, life: 1.6 }); }
    else if (e.type === 'place') { const v = W.slots[e.slot]; burst(W, v.x, 0.9, v.z, 40, GOLDC, { v: 2, up: 3, g: 2, life: 1.2 }); }
    else if (e.type === 'crackLit') { const c = W.cracks[e.i].m.getWorldPosition(new T.Vector3()); burst(W, c.x, c.y, c.z, 120, GOLDC, { v: 5, up: 3, g: 2, life: 1.6 }); }
    else if (e.type === 'sleep') burst(W, e.x, 0.6, e.z, 16, SNOWC, { v: 2, up: 2, life: 0.7 });
    else if (e.type === 'drop') burst(W, e.x, 0.4, e.z, 20, GOLDC, { v: 2, up: 2, life: 0.8 });
    else if (e.type === 'cold') burst(W, e.x, 0.5, e.z, 40, [0.6, 0.85, 1.4], { v: 2, up: 4, g: 4, life: 1.4 });
    else if (e.type === 'win') W.shake = 0.3;
  }
  // ---------- une image
  const O = new T.Object3D(), V0 = new T.Vector3(), V1 = new T.Vector3(), LZ = new T.Vector3(-18, 26, -22), LN = LZ.clone().normalize(), LX = new T.Vector3(0, 1, 0).cross(LN).normalize(), LY = LN.clone().cross(LX);
  function sync(W, s, dt) {
    W.t += dt; const t = W.t, p = s.p, g = s.g, L = W.L, Q = W.Q, fin = s.phase === 'fin';
    W.sky.uniforms.t.value = t;
    const lit = s.stats.braz, warmK = fin ? 1 : (lit / 4) * 0.6 + (s.lant.placed / Cg.LANTERNS) * 0.25 + (s.cracks.i / Cg.CRACKS) * 0.15; W.warmK = warmK;
    // ----- le Golem : il marche en se balançant, frappe, tombe à genoux, puis va s'asseoir à la tablée
    const G = W.golem, kneel = g.kneel, ph = t * 3.3, bal = Math.sin(ph) * g.marche;
    let yaw = Math.PI / 2 - g.face, gx = g.x, gz = g.z, gy = -1.65 * kneel + 0.16 * Math.abs(Math.cos(ph)) * g.marche, sitK = 0, marche = g.marche; if (s.phase === 'acte3') yaw = -g.rot; if (s.phase === 'trans2' && kneel > 0) yaw = lerp(yaw, 0, sm(0, 1, kneel)); if (s.phase === 'acte1' && s.phaseT < 0.05) W.yaw0 = undefined;
    // la fin, premier plan : il se tourne vers la caméra, ses yeux deviennent dorés ; second plan : il arrive à la tablée et s'assoit
    if (fin) { if (W.yaw0 === undefined) W.yaw0 = -g.rot; if (s.phaseT < 4) { const vise = Math.atan2(cam.position.x, cam.position.z), d = Math.atan2(Math.sin(vise - W.yaw0), Math.cos(vise - W.yaw0)); yaw = W.yaw0 + d * sm(0.2, 2.2, s.phaseT); }
      else { const u = sm(4, 9.2, s.phaseT) * 0.999, P = [[0, -14.5], [2.2, -19.0], [5.6, -23.4], [6.0, -27.9]], q = u * 3, i = Math.floor(q), f = q - i, c = (k) => P[cl(k, 0, 3)], cr = (a) => crv(c(i - 1)[a], c(i)[a], c(i + 1)[a], c(i + 2)[a], f), dx = crv(c(i - 1)[0], c(i)[0], c(i + 1)[0], c(i + 2)[0], Math.min(1, f + 0.02)) - cr(0), dz = crv(c(i - 1)[1], c(i)[1], c(i + 1)[1], c(i + 2)[1], Math.min(1, f + 0.02)) - cr(1); sitK = sm(8.4, 10.2, s.phaseT); marche = sm(4, 4.4, s.phaseT) * (1 - sm(8.4, 9.2, s.phaseT)); gx = cr(0) - 0.0; gz = cr(1); gy = lerp(0.16 * Math.abs(Math.cos(ph)) * marche, -1.15, sitK); const y1 = Math.atan2(dx, dz); yaw = y1 + Math.atan2(Math.sin(-Math.PI / 2 - y1), Math.cos(-Math.PI / 2 - y1)) * sm(8.0, 9.6, s.phaseT); if (s.phaseT > 4.3 && s.phaseT < 8.6 && Math.floor(ph / Math.PI) !== W.dernierPas) { W.dernierPas = Math.floor(ph / Math.PI); W.shake = Math.max(W.shake, 0.3); burst(W, gx, 0.15, gz, 14, SNOWC, { v: 4, up: 2, life: 0.7 }); } } }
    const kk = s.phaseT < 4 && fin ? 1 - 0.0 : 1; G.rotation.set(0, yaw, 0.05 * Math.sin(ph) * marche); G.position.set(gx, gy * kk, gz); W.chair.scale.setScalar(fin && s.phaseT > 4 ? 1.6 : 1);
    W.jambes.forEach((j, i) => { const q = Math.max(0, Math.sin(ph + i * Math.PI)) * marche; j.position.y = 0.9 * q; j.position.z = -0.2 + 0.9 * Math.cos(ph + i * Math.PI) * marche; });
    const br = Math.sin(g.breath * TAU - 1.2); let armL = 0.22 * bal, armR = -0.22 * bal, torsoX = 0.16 + 0.12 * (fin && s.phaseT > 4 ? 0 : kneel), headX = 0.3;
    for (const f of s.fists) { const k = f.t > 0 ? 1 - f.t / f.T : 1 + f.t * 2.2, up = f.t > 0 ? -1.8 * sm(0, 0.8, k) : -1.8 * (1 - sm(0, 0.2, -f.t)) + 0.5 * sm(0, 0.3, -f.t); if (f.stomp) { armL = armR = up; torsoX -= 0.15 * Math.min(1, k); } else if (f.side > 0) armL = up; else armR = up; }
    for (const w of s.sweeps) { const k = w.t > 0 ? 1 - w.t / w.T : 1; if (w.dir > 0) armR = -1.2 * k; else armL = -1.2 * k; }
    if (g.roar > 0) { headX = 0.1 - 0.25 * Math.sin(Math.min(1, g.roar) * Math.PI); torsoX -= 0.1 * Math.min(1, g.roar); }
    G.torso.rotation.x = lerp(torsoX + 0.012 * br, 0.05, sitK); G.torso.scale.set(1, 1 + 0.008 * br, 1); G.head.rotation.set(lerp(headX, -0.2, sitK), 0.62 * sm(0.3, 1, sitK), 0); G.arms[0].rotation.x = armL * (1 - sitK); G.arms[1].rotation.x = armR * (1 - sitK);
    const ey = g.eyes; G.eyes.forEach((e) => e.material.color.setRGB(lerp(0.15, 1.7, ey), lerp(0.45, 1.05, ey), lerp(1.4, 0.3, ey)));
    // la lueur du cœur : faible et bleue au début, elle grandit avec chaque brasero, lanterne, fissure ; elle bat ; à l'acte 3, elle s'enfle quand il inspire
    const inhale = s.phase === 'acte3' ? Math.exp(-Math.pow((g.breath - (Cg.WIN0 + Cg.WIN1) / 2) / 0.12, 2)) : 0, hb = (t * 0.7) % 1, beat = Math.exp(-Math.pow((hb - 0.15) / 0.09, 2)) + 0.6 * Math.exp(-Math.pow((hb - 0.42) / 0.1, 2));
    W.core.setRGB(1.0, 0.52, 0.16).multiplyScalar((0.18 + 0.7 * warmK + 0.9 * inhale + 0.6 * g.hitFlash) * (0.8 + 0.3 * beat));
    G.updateMatrixWorld(true); W.coreR = lerp(1.8, 2.8, warmK + 0.3 * inhale); W.veinK = fin ? 1 : s.phase === 'acte3' || s.phase === 'trans2' ? 0.16 + 0.11 * s.cracks.i + 0.12 * inhale : 0.2 + 0.4 * warmK;
    W.golemShadow.position.set(gx, 0.04, gz); W.golemShadow.scale.setScalar(1 + 0.15 * kneel);
    for (const q of W.traces) { if (!q.m.visible) continue; q.t += dt; q.m.material.opacity = 0.42 * (1 - sm(6, 14, q.t)); if (q.t > 14) q.m.visible = false; }
    // les fissures : bleues et froides, la prochaine bat doucement et brille quand il inspire, les rallumées restent dorées
    { const on = W.aide && s.phase === 'acte3' ? 1 : 0, a = S.crackPos(s, Math.min(s.cracks.i, Cg.CRACKS - 1)).a, x = Math.cos(a) * 7.2, z = Math.sin(a) * 7.2, y = groundY(x, z), k = 0.82 + 0.18 * Math.sin(t * 3.2); W.aideK = lerp(W.aideK || 0, on, Math.min(1, dt * 2.5)); W.place.visible = W.rai.visible = W.aideK > 0.01; W.place.position.set(x, y + 0.16, z); W.rai.position.set(x, y + 2.2, z); W.place.material.opacity = k * W.aideK; W.rai.material.opacity = 0.85 * k * W.aideK; }
    W.cracks.forEach((c, i) => { const done = s.cracks.lit.includes(i), cur = s.phase === 'acte3' && i === s.cracks.i, vis = s.phase === 'acte3' || (s.phase === 'trans2' && kneel > 0.4) || fin; c.m.visible = vis && !(fin && s.phaseT > 2.5 + i * 0.1); c.ring.visible = vis && cur; const F = W.fis.value[i]; F.w = lerp(F.w, !vis ? 0 : done ? 1.25 : cur ? 0.55 + 0.7 * inhale : 0.12, Math.min(1, dt * 4)); W.fisC.value[i].setRGB(...(done ? [1.7, 0.95, 0.3] : cur ? [lerp(0.35, 1.7, inhale), lerp(0.7, 1.0, inhale), lerp(1.5, 0.35, inhale)] : [0.25, 0.5, 1.2]));
      if (done) c.m.material.color.setRGB(0.9, 0.5, 0.17);
      else if (cur) { const k = 0.25 + 0.4 * inhale + 0.08 * Math.sin(t * 6); c.m.material.color.setRGB(0.4 + 1.0 * inhale, 0.6 + 0.3 * inhale, 1.1 - 0.7 * inhale); c.ring.material.color.setRGB(1.1 * k, 0.65 * k, 0.25 * k); }
      else c.m.material.color.setRGB(0.12, 0.22, 0.45); });
    W.herses.forEach((m) => { m.visible = s.herse > 0.01; m.position.y = -3.6 * (1 - sm(0, 1, s.herse)); });
    // ----- Flocon, ce qu'il porte, sa petite lumière
    const P = W.p, mv = Math.hypot(p.vx, p.vz), y0 = groundY(p.x, p.z) + p.y; P.position.set(p.x, y0, p.z); { const d = Math.PI / 2 - p.face - P.rotation.y; P.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * (dt > 0.2 ? 1 : 1 - Math.exp(-dt * 16)); }
    pengWalk(P, p.step * 1.6, Math.min(1, mv / 3) * (p.y > 0 ? 0.3 : 1)); if (p.cold > 0) { P.rotation.z = Math.sin(t * 40) * 0.05; P.scale.setScalar(0.92); } else P.scale.setScalar(1);
    P.visible = !(p.inv > 0 && p.cold <= 0 && Math.floor(t * 14) % 2 === 0); W.pShadow.position.set(p.x, y0 - p.y + 0.03, p.z); W.pShadow.scale.setScalar(1 - Math.min(0.5, p.y * 0.4));
    const nl = p.lan.length, fl = p.flame && s.phase === 'acte3'; W.pFlame.visible = W.pFlameGl.visible = fl; if (fl) { const fx = p.x + Math.cos(p.face) * 0.28, fz = p.z + Math.sin(p.face) * 0.28; W.pFlame.position.set(fx, y0 + 0.72, fz); W.pFlameGl.position.copy(W.pFlame.position); }
    W.pLight.position.set(p.x, y0 + 1.3, p.z); W.pLight.intensity = Q.lights ? (fl ? 1.5 : nl ? 0.5 + 0.25 * nl : 0) * (0.92 + 0.08 * Math.sin(t * 23)) : 0;
    W.ringLight.material.opacity = p.lightK >= 0 ? 0.9 : 0; if (p.lightK >= 0) { const pr = s.braz[p.lightK].prog; W.ringLight.position.set(p.x, 0.07, p.z); W.ringLight.scale.setScalar(0.8 + pr); }
    // la boussole : un petit arc doré à ses pieds et des étincelles, d'autant plus nets que la chose est proche
    const h = s.hint, hk = h ? (h.sur ? 0.4 : h.k * 0.75) : 0; W.boussole.material.opacity = lerp(W.boussole.material.opacity, hk, Math.min(1, dt * 5)); if (h) { const a = Math.atan2(h.z - p.z, h.x - p.x); W.boussole.position.set(p.x, y0 - p.y + 0.06, p.z); W.boussole.rotation.y = -a;
      if (h.k > 0.05 && Math.random() < dt * (h.sur ? 5 : 4 + 12 * h.k)) { const v = 2.2 + Math.random() * 2, e = (Math.random() - 0.5) * (h.sur ? 0.5 : 1.3 - 0.8 * h.k); if (W.parts.list.length < W.parts.n) W.parts.list.push({ x: p.x + Math.cos(a) * 0.5, y: y0 + 0.5 + Math.random() * 0.4, z: p.z + Math.sin(a) * 0.5, vx: Math.cos(a + e) * v, vy: 0.5 + Math.random() * 0.7, vz: Math.sin(a + e) * v, g: 0.8, t: 0, life: 0.9 + Math.random() * 0.5, c: [1.5, 0.95, 0.35] }); } }
    // ----- braseros
    W.braz.forEach((B, i) => { const st = s.braz[i], on = st.lit, k = on ? 1 : st.prog * 0.4; B.k = lerp(B.k, k, Math.min(1, dt * 4)); B.logs.visible = on || st.prog > 0;
      B.fl.forEach((f, j) => { f.visible = B.k > 0.02; const fk = B.k * (0.85 + 0.25 * Math.sin(t * (9 + j * 2.3) + j * 1.7)), mil = 1 - Math.abs(j - 2) * 0.24, hf = (2.5 + 0.5 * Math.sin(t * 7 + j * 2.1)) * fk * mil; f.scale.set((1.05 + 0.14 * Math.sin(t * 6 + j)) * fk + 0.05, hf, 1); f.position.y = 1.3 + 0.42 * hf; f.position.x = (j - 2) * 0.2 + 0.05 * Math.sin(t * 5 + j); });
      B.gl.material.color.setRGB(1, 0.55, 0.2).multiplyScalar(1.2 * B.k * (0.9 + 0.1 * Math.sin(t * 11 + i))); B.ember.material.color.setRGB(1, 0.35, 0.08).multiplyScalar(0.12 + 1.1 * B.k);
      W.feux[i + 1].k = 2.1 * B.k * (0.85 + 0.15 * Math.sin(t * 13 + i * 2) * Math.sin(t * 7.3 + i)); B.frost.visible = !on;
      B.ring.material.opacity = (!on && s.phase === 'acte1' && p.bois) ? 0.35 + 0.2 * Math.sin(t * 3 + i) + st.prog * 0.5 : (s.phase === 'acte3' && on && !p.flame) ? 0.35 + 0.2 * Math.sin(t * 4) : 0; });
    W.atre.forEach((e, i) => { e.material.opacity = 0.75 + 0.25 * Math.sin(t * (2 + i * 0.7) + i); });
    // ----- lanternes : sur la table, emportées par le vent, à demi enfouies, sur la tête de Flocon, rapportées
    s.lamps.forEach((l, i) => { const m = W.lamps[i], q = L.lant[i]; let k = 1; m.rotation.set(0, 0, 0); m.tas.visible = false; m.visible = true;
      if (l.st === 'table') { const sl = W.slots[i], u = s.souffle ? cl((s.phaseT - 1.6 - i * 0.13) / 2.5) : 0; if (u > 0) { const e = u * u * (1.6 - 0.6 * u); m.position.set(lerp(sl.x, q.x, e) + Math.sin(u * 9 + i) * 0.6, sl.y + Math.sin(Math.min(1, u * 1.05) * Math.PI * 0.62) * 8.5, lerp(sl.z, q.z, e)); m.rotation.set(u * 9, u * 7 + i, u * 6); k = 1 - 0.55 * u; if (Math.random() < dt * 16) burst(W, m.position.x, m.position.y, m.position.z, 1, GOLDC, { v: 0.8, up: 0.4, g: 2, life: 0.9 }); } else { m.position.copy(sl); k = s.phase === 'trans1' ? 0.8 + 0.35 * Math.sin(t * 17 + i * 2) : 0.9; } if (s.phase === 'intro') k = 0.9; }
      else if (l.st === 'sol') { const cache = Math.hypot(l.x - q.x, l.z - q.z) < 0.01, d = Math.hypot(l.x - p.x, l.z - p.z), pr = sm(17, 4, d); k = cache ? 0.35 + 0.75 * pr : 1; m.position.set(l.x, groundY(l.x, l.z) - (cache ? 0.1 : 0), l.z); m.rotation.set(cache ? 0.35 : 0, i * 1.3, cache ? -0.3 : 0); m.tas.visible = cache; k *= 0.9 + 0.12 * Math.sin(t * 3 + i * 2); if (pr > 0.3 && Math.random() < dt * 3 * pr) burst(W, l.x, 0.4, l.z, 1, GOLDC, { v: 0.4, up: 1.4, g: -0.3, life: 1.5 }); }
      else if (l.st === 'porte') { const j = p.lan.indexOf(i), bl = Math.sin(t * 7 - j * 0.8) * 0.035 * Math.min(1, mv / 2) * (j + 1), cf = Math.cos(p.face), sf = Math.sin(p.face); m.position.set(p.x - sf * bl, y0 + 1.1 + j * 0.42, p.z + cf * bl); m.rotation.set(0, Math.PI / 2 - p.face, bl * 1.4); }
      else { m.position.copy(W.slots[l.slot]); k = fin ? 1.25 : 1; }
      m.gl.material.color.setRGB(1, 0.62, 0.28).multiplyScalar(1.4 * k); m.gl.scale.setScalar(0.9 + 0.8 * k); m.v.material.emissiveIntensity = 3.4 * k; });
    W.feux[0].k = Q.lights ? (s.phase === 'acte1' || s.phase === 'intro' ? 1.0 : s.phase === 'trans1' ? 1.0 * (1 - sm(1.6, 2.6, s.phaseT)) : 1.3 * Math.min(1, s.lant.placed / 3)) + (fin ? 1.4 : 0) : 0;
    { const n = fin ? 8 : s.lant.placed, cle = n * 10 + (n ? Math.floor(t * 3) % 10 : 0); if (cle !== W.amp.eclat) { W.amp.eclat = cle; const c = new T.Color(); W.amp.src.forEach((q, i) => { const on = W.amp.ord[i] < n / 8 ? 1.5 + 0.5 * Math.sin(t * 2.2 + i * 1.9) : 0; on ? c.setRGB(q[0] * on, q[1] * on, q[2] * on) : c.setRGB(0.012, 0.014, 0.02); W.amp.setColorAt(i, c); }); W.amp.instanceColor.needsUpdate = true; } }
    // ----- fagots, tas de neige, paillettes, gravures
    s.bois.forEach((b, i) => { const m = W.bois[i]; m.visible = b.st === 'sol' || b.st === 'porte'; if (!m.visible) return; if (b.st === 'sol') { m.position.set(b.x, groundY(b.x, b.z) + 0.16 + 0.07 * Math.sin(t * 3), b.z); m.rotation.set(0, t * 0.8, 0.12); m.gl.visible = true; } else { m.position.set(p.x - Math.cos(p.face) * 0.03, y0 + 1.12, p.z - Math.sin(p.face) * 0.03); m.rotation.set(Math.sin(t * 7) * 0.05 * Math.min(1, mv), -p.face + Math.PI / 2, 0); m.gl.visible = false; } });
    L.tas.forEach((q, i) => { const k = W.tasK[i] = lerp(W.tasK[i], s.tas[i].ouvert ? 0 : 1, s.tas[i].ouvert ? Math.min(1, dt * 11) : 1), a = h2(i, 7) * TAU, e = 0.85 + 0.35 * h2(i, 9); O.position.set(q.x, groundY(q.x, q.z) - 0.12, q.z); O.rotation.set(0, a, 0); O.scale.set(e * (1.25 - 0.25 * k), e * k + 0.001, e * (1.25 - 0.25 * k)); O.updateMatrix(); W.tas.setMatrixAt(i, O.matrix);
      // un tas qui cache quelque chose de bon scintille un peu quand Flocon n'est pas loin
      if (!s.tas[i].ouvert && (q.quoi === 'pail' || (q.quoi === 'bois' && s.phase === 'acte1')) && Math.random() < dt * 1.1 && Math.hypot(q.x - p.x, q.z - p.z) < 13) burst(W, q.x + (Math.random() - 0.5) * 0.9, 0.5, q.z + (Math.random() - 0.5) * 0.9, 1, [1.4, 1.1, 0.6], { v: 0.15, up: 0.9, g: 0.4, life: 1.1 }); }); W.tas.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < Cg.PAILLETTES; i++) { const q = s.pail[i], v = q && !q.pris, d = v ? Math.hypot(q.x - cam.position.x, q.z - cam.position.z) : 99; if (v) { const y = groundY(q.x, q.z) + 0.55 + 0.08 * Math.sin(t * 2.4 + i); O.position.set(q.x, y, q.z); O.rotation.set(0, t * 1.6 + i, 0); O.scale.setScalar(1); const G1 = W.starGl[i]; G1.position.set(q.x, y, q.z); G1.material.color.setRGB(1, 0.72, 0.3).multiplyScalar(0.5 + 0.25 * Math.sin(t * 3 + i * 2)); } else { O.position.set(0, -9, 0); O.scale.setScalar(0.001); } W.starGl[i].visible = v && d < 34; O.updateMatrix(); W.stars.setMatrixAt(i, O.matrix); } W.stars.instanceMatrix.needsUpdate = true;
    W.grav.forEach((q, i) => { const v = s.grav[i], d = Math.hypot(L.steles[i].x - p.x, L.steles[i].z - p.z); q.k = lerp(q.k, v.lue ? 1 : 0, Math.min(1, dt * 2.5)); q.d.material.opacity = v.lue ? 0.25 + 0.75 * q.k : 0.1 + 0.16 * sm(9, 2, d); q.d.material.color.setRGB(lerp(0.3, 1.5, q.k), lerp(0.55, 0.95, q.k), lerp(1.0, 0.42, q.k)); q.gl.material.color.setRGB(1, 0.6, 0.25).multiplyScalar(0.5 * q.k * (0.85 + 0.15 * Math.sin(t * 2 + i))); });
    // ----- annonces au sol, ondes, glaçons, cailloux, balayages, projectiles
    let n = 0; for (const f of s.fists) { if (f.t <= 0) continue; const m = W.fists.get(n++), k = 1 - f.t / f.T; m.visible = true; m.position.set(f.x, groundY(f.x, f.z) + 0.07, f.z); m.scale.setScalar(f.stomp ? S.gR(s) * 2 + 3 + 2 * k : f.r); m.rotation.y = f.x * 3; m.material.opacity = (0.35 + 0.65 * k) * (0.75 + 0.25 * Math.sin(t * 30 * k)); } W.fists.hideFrom(n);
    n = 0; for (const w of s.waves) { const m = W.waves.get(n++); m.visible = true; m.position.set(w.x, 0.16, w.z); m.scale.setScalar(w.r + w.w * 0.5); m.material.opacity = 0.9 * (1 - sm(w.max - 3, w.max, w.r)); m.material.map.offset.x = -t * 0.4;
      if (Math.random() < dt * 30) { const a = Math.random() * TAU; burst(W, w.x + Math.cos(a) * w.r, 0.2, w.z + Math.sin(a) * w.r, 2, [0.7, 0.8, 1], { v: 1, up: 2.5, life: 0.5 }); } } W.waves.hideFrom(n);
    n = 0; let n2 = 0; for (const c of s.ices) { if (c.t > 0) { const m = W.iceShadow.get(n++), k = 1 - c.t / c.T; m.visible = true; m.position.set(c.x, groundY(c.x, c.z) + 0.05, c.z); m.scale.setScalar(c.r * (0.4 + 0.8 * k)); m.material.opacity = 0.25 + 0.6 * k;
        if (c.t < 0.45) { const ic = W.icicles.get(n2++); ic.visible = true; ic.position.set(c.x, 0.75 + c.t / 0.45 * 13, c.z); ic.rotation.set(0, c.x, 0); } } } W.iceShadow.hideFrom(n); W.icicles.hideFrom(n2);
    n = 0; for (const q of s.pebs) { const m = W.pebs.get(n++); m.visible = true; m.position.set(q.x, 0.38 + (q.sleep ? -0.05 : Math.abs(Math.sin(t * 9 + n)) * 0.08), q.z);
      if (!q.sleep) { m.rotation.y = Math.atan2(q.vx, q.vz); m.children[0].rotation.x += Math.hypot(q.vx, q.vz) * dt * 2; } m.eyes.forEach((e) => { e.visible = !q.sleep; }); m.z.visible = q.sleep; if (q.sleep) { m.z.position.y = 0.8 + (t * 0.4 % 0.6); m.z.material.opacity = 1 - (t * 0.4 % 0.6) / 0.6; } } W.pebs.hideFrom(n);
    n = 0; let nw = 0; for (const w of s.sweeps) { const m = W.sweeps.get(n++); m.visible = w.t > 0; const k = 1 - Math.max(0, w.t) / w.T;
      if (w.t > 0) { m.geometry.dispose(); const th0 = w.dir > 0 ? w.a0 : w.a0 - w.span; m.geometry = new T.RingGeometry(w.r0, w.r1, 40, 1, -th0 - w.span, w.span).rotateX(-Math.PI / 2); m.position.set(0, 0.08, 0); m.material.opacity = 0.3 + 0.6 * k; }
      else if (w.run < 1) { const a = w.a0 + w.dir * w.span * w.run, wall = W.sweepWall.get(nw++), rm = (w.r0 + w.r1) / 2; wall.visible = true; wall.position.set(Math.cos(a) * rm, 0.7, Math.sin(a) * rm); wall.scale.set(w.r1 - w.r0, 1, 1); wall.rotation.set(0, -a, 0);
        for (let j = 0; j < 3; j++) { const r = lerp(w.r0, w.r1, Math.random()); burst(W, Math.cos(a) * r, 0.2, Math.sin(a) * r, 1, [0.8, 0.9, 1.1], { v: 2, up: 3, life: 0.6 }); } } } W.sweeps.hideFrom(n); W.sweepWall.hideFrom(nw);
    n = 0; for (const b of s.balls) { const m = W.balls.get(n++); m.visible = true; m.position.set(b.x, 0.5, b.z); } W.balls.hideFrom(n);
    n = 0; for (const f of s.flames) { const m = W.flames.get(n++); m.visible = true; const k = Math.min(1, f.t / f.T); f.ok ? W.cracks[f.i].m.getWorldPosition(V1) : V1.set(f.x1, f.y1, f.z1); m.position.set(lerp(f.x0, V1.x, k), lerp(0.75, V1.y, k) + Math.sin(k * Math.PI) * 2.2, lerp(f.z0, V1.z, k)); } W.flames.hideFrom(n);
    // ----- rafales : la neige file dans le vent ; la tempête épaissit la brume
    const gust = s.gust, gOn = gust && gust.on > 0, gWarn = gust && gust.warn > 0, temp = s.phase === 'acte2' ? 1 : s.phase === 'trans1' && s.souffle ? 1 : 0; W.temp = lerp(W.temp || 0, temp, Math.min(1, dt * 0.8));
    const wa = gust ? gust.a : 0.6, wv = gOn ? 16 : gWarn ? 5 : 7, vm = W.vent.material; vm.opacity = lerp(vm.opacity, gOn || (s.phase === 'trans1' && s.souffle) ? 0.75 : gWarn ? 0.3 : 0, Math.min(1, dt * 3)); W.vent.visible = vm.opacity > 0.01; if (W.vent.visible) W.vent.tick(dt, cam.position, Math.cos(wa), Math.sin(wa), gOn ? 17 : 11);
    const wind = [Math.cos(wa) * wv, -0.6, Math.sin(wa) * wv];
    W.snow.tick(t, cam.position, W.temp > 0.5 && gust ? [wind[0] * 0.4, -1.1, wind[2] * 0.4] : [0.5, -1.0, 0.2]);
    tickParts(W, dt); W.shake = Math.max(0, W.shake - dt * 1.8);
    // ----- l'ambiance se réchauffe : l'aurore s'allume, la brume prend une pointe dorée
    W.sky.uniforms.au.value = 0.75 + 0.5 * warmK - 0.3 * W.temp; scene.fog.color.setRGB(lerp(0.03, 0.06, warmK), lerp(0.055, 0.06, warmK), lerp(0.1, 0.09, warmK)); scene.fog.density = lerp(0.0105, 0.02, W.temp);
  }
  // juste avant de dessiner (la caméra est placée) : le trou autour de Flocon et l'ombre de la lune, calée sur sa grille pour ne pas trembler
  function vue(W, s, montre, foyer) {
    const p = s.p; cam.updateMatrixWorld(); { V1.set(p.x, groundY(p.x, p.z) + 0.6, p.z).sub(cam.position); const L2 = V1.lengthSq(); for (const h of W.halos) { V0.copy(h.position).sub(cam.position); const u = V0.dot(V1) / L2; h.visible = V0.lengthSq() > 36 && !(montre && u > 0 && u < 0.96 && V0.addScaledVector(V1, -u).lengthSq() < 4.4); } }   // (jamais un halo entre la caméra et Flocon)
    // les trois feux les plus proches éclairent vraiment (ils s'effacent en douceur quand un autre prend leur place) ; les autres gardent leur lueur au sol
    { const l = W.feux.map((f) => ({ f, d: f.k > 0.01 ? Math.hypot(f.x - cam.position.x, f.z - cam.position.z) + (montre ? 1.2 * Math.hypot(f.x - p.x, f.z - p.z) : 0) : 1e6 })).sort((a, b) => a.d - b.d), lim = l[3].d; W.feux.forEach((f) => { f.vrai = 0; }); W.lum.forEach((q, i) => { const { f, d } = l[i], k = d < 1e5 ? sm(0, 5, lim - d) : 0; q.position.set(f.x, f.y, f.z); q.color.setRGB(...f.c); q.intensity = f.k * k; f.vrai = k; }); W.feux.forEach((f) => { f.sol.visible = f.k > 0.01 && f.vrai < 0.99; f.sol.material.opacity = 0.33 * f.k * (1 - f.vrai); }); }
    golemCore(W.golem, W.core, W.coreR, W.veinK); W.cracks.forEach((c, i) => { V1.copy(c.local).applyMatrix4(W.golem.matrixWorld).applyMatrix4(cam.matrixWorldInverse); const F = W.fis.value[i]; F.x = V1.x; F.y = V1.y; F.z = V1.z; }); if (montre) { TROU.p.value.set(p.x, groundY(p.x, p.z) + p.y + 0.55, p.z).applyMatrix4(cam.matrixWorldInverse); TROU.k.value = cam.aspect < 1 ? 1.7 : 1.15; } else { TROU.p.value.set(0, 0, -1); TROU.k.value = 0; }
    V0.copy(foyer); const l = W.moon, d = l.shadow.camera, pas = (d.right - d.left) / l.shadow.mapSize.x, a = V0.dot(LX), b = V0.dot(LY); V0.addScaledVector(LX, Math.round(a / pas) * pas - a).addScaledVector(LY, Math.round(b / pas) * pas - b); l.target.position.copy(V0); l.position.copy(V0).add(LZ); l.target.updateMatrixWorld(); l.updateMatrixWorld();
  }
  return { build, sync, vue, onEvent, burst, GRAV };
})();
