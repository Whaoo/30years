// Les personnages et les décors en carton. Les personnages sont photographiés d'après les modèles du kit (livre.js, photo), puis articulés comme des pantins.
function pantin(card, x, y, z = 0) { const g = new T.Group(); g.position.set(x, y, z); card.position.set(-x, -y, 0); g.add(card); return g; }
// regroupe un décor immobile en un seul maillage par papier
function fusion(G) {
  G.updateMatrixWorld(true); const inv = G.matrixWorld.clone().invert(), by = new Map(), v = V3(0, 0, 0), nm = new T.Matrix3(), M = new T.Matrix4(), rm = [];
  G.traverse((m) => { if (!m.isMesh || m.userData.libre) return; let q = m.parent; while (q && q !== G) { if (q.userData.libre) return; q = q.parent; }
    rm.push(m); const g = m.geometry, mats = Array.isArray(m.material) ? m.material : [m.material], gr = g.groups.length && Array.isArray(m.material) ? g.groups : [{ start: 0, count: g.index ? g.index.count : g.attributes.position.count, materialIndex: 0 }]; M.multiplyMatrices(inv, m.matrixWorld); nm.getNormalMatrix(M);
    for (const r of gr) { const mt = mats[r.materialIndex]; if (!by.has(mt)) by.set(mt, { p: [], n: [], u: [] }); const B = by.get(mt);
      for (let i = r.start; i < r.start + r.count; i++) { const k = g.index ? g.index.getX(i) : i; v.fromBufferAttribute(g.attributes.position, k).applyMatrix4(M); B.p.push(v.x, v.y, v.z); v.fromBufferAttribute(g.attributes.normal, k).applyMatrix3(nm).normalize(); B.n.push(v.x, v.y, v.z); B.u.push(g.attributes.uv ? g.attributes.uv.getX(k) : 0, g.attributes.uv ? g.attributes.uv.getY(k) : 0); } } });
  rm.forEach((m) => m.parent.remove(m));
  for (const [mt, B] of by) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(B.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(B.u, 2)); const m = new T.Mesh(g, mt); m.castShadow = m.receiveShadow = true; G.add(m); }
  return G; }
// un empilement de papiers : liste de { p: contour, c: couleur, z, t: trous, o } ; demi = -1 / 1 pour ne garder qu'une moitié (carte pliée à la reliure)
function pile(L, demi = 0) { const G = new T.Group(); for (const f of L) { let p = f.p, t = f.t || []; if (demi) { p = coupe(p, 0, demi); t = t.map((q) => coupe(q, 0, demi)).filter((q) => q.length > 2); if (p.length < 3) continue; } const m = decoupe(p, { c: f.c, trous: t, ep: f.ep || 0.01, ct: f.ct, ...(f.o || {}) }); m.position.z = f.z || 0; G.add(m); } return G; }
const plisse = (L, z, o = {}) => pliV(fusion(pile(L, -1)), fusion(pile(L, 1)), z, o);
const depl = (P, x, y, k = 1, r = 0, sx = 1) => { const c = Math.cos(r) * k, s = Math.sin(r) * k; return P.map((p) => [x + sx * p[0] * c - p[1] * s, y + sx * p[0] * s + p[1] * c]); };

// ---------- Flocon et les autres
const TOTAL = 1.19;   // hauteur du manchot du kit, pompon compris
function flocon(o = {}) {
  const p = penguin(); if (o.bonnet) pengHat(p, o.bonnet); if (o.echarpe === false) p.scarf.visible = p.tail.visible = false; p.fl.rotation.z = -1.45; p.fr.rotation.z = 1.45;
  const inH = new Set(), inF = [new Set(), new Set()]; p.headG.traverse((m) => inH.add(m)); p.fl.traverse((m) => inF[0].add(m)); p.fr.traverse((m) => inF[1].add(m));
  const op = { bord: 0.02, res: 720, gain: 1.02, pose: 6, force: 0.35, ...(o.photo || {}) }, g = new T.Group(), corps = carte(p, { ...op, vis: (m) => !inH.has(m) && !inF[0].has(m) && !inF[1].has(m) }), tete = pantin(carte(p, { ...op, vis: (m) => inH.has(m) }), 0, 0.72, 0.017); g.add(corps, tete); g.tete = tete; g.corps = corps;
  g.ail = [0, 1].map((i) => { const s = i ? 1 : -1, a = pantin(carte(p, { ...op, res: 400, vis: (m) => inF[i].has(m) }), s * 0.15, 0.6, o.devant ? 0.034 : -0.017); g.add(a); return a; });
  g.yeux = [-1, 1].map((s) => { const q = new T.Group(); q.position.set(s * 0.104, EYE_Y - 0.72, 0.012); q.add(decoupe(rond(0.031, 28), { c: hex('#20140e'), ct: hex('#20140e'), ep: 0.005 })); const b = decoupe(rond(0.0105, 16), { c: hex('#ffffff'), ct: hex('#ffffff'), ep: 0.003 }); b.position.set(-0.009, 0.011, 0.004); q.add(b); tete.add(q); return q; }); g.cligne = (t) => { const u = (t + 0.6) % 3.1, k = u < 0.16 ? Math.abs(u / 0.08 - 1) : 1; g.yeux.forEach((q) => { q.scale.y = Math.max(0.12, k); }); };
  g.bras = (l, r) => { g.ail[0].rotation.z = 1.45 - l; g.ail[1].rotation.z = r - 1.45; }; g.bras(0.3, 0.3); return g; }
const BONNETS = ['#c0392f', '#e08a1e', '#6b3fa0', '#2f6fb5', '#2f8f57', '#d85a8a', '#1f9a9a', '#e6c23a', '#8c2f3f', '#4a4f9a'].map(hex);
let VAR = null;   // des manchots de toutes les couleurs, en une seule carte chacun (deux poses : ailerons le long du corps, ailerons levés)
function variantes() { if (VAR) return VAR; VAR = [];
  for (let i = 0; i < 20; i++) { const p = penguin(), lev = i >= 10, ech = i % 10 % 3 === 1; pengHat(p, BONNETS[i % 10]); p.scarf.visible = p.tail.visible = ech; if (ech) { const m = knitMat(BONNETS[(i + 4) % 10]); p.scarf.material = p.tail.material = m; }
    p.fl.rotation.z = -(lev ? 2.15 : 0.35 + 0.2 * h2(i, 3)); p.fr.rotation.z = lev ? 2.3 : 0.35 + 0.2 * h2(i, 5); p.headG.rotation.z = (h2(i, 8) - 0.5) * 0.16; VAR.push(carte(p, { bord: 0.024, res: 420, gain: 1.0, pose: 6, force: 0.35 })); }
  return VAR; }
const manchot = (i, lev) => variantes()[(i % 10) + (lev ? 10 : 0)].clone();
// ailerons tendus de chaque côté : la pose de la farandole
let FARA = null;
function farandoleur(i) { if (!FARA) FARA = Array.from({ length: 10 }, (_, k) => { const p = penguin(); if (k) pengHat(p, BONNETS[k]); p.scarf.visible = p.tail.visible = k % 3 === 0; p.fl.rotation.z = -1.35; p.fr.rotation.z = 1.35; p.footL.position.y += k % 2 ? 0.05 : 0; p.footR.position.y += k % 2 ? 0 : 0.05; return carte(p, { bord: 0.024, res: 420, gain: 1.0, pose: 6, force: 0.35 }); }); return FARA[i % 10].clone(); }

// ---------- décors
// un étage de sapin : pointe en haut, bord festonné en bas ; base à y = 0
function etage(w, h, n = 7, cr = 0.18) { const p = []; for (let i = 0; i <= 8; i++) { const u = i / 8; p.push([w / 2 * Math.pow(u, 1 + cr), h * (1 - u)]); }
  for (let i = 1; i <= n * 6; i++) { const u = i / (n * 6), x = w / 2 - w * u; p.push([x, -0.055 * w * Math.abs(Math.sin(u * n * PI)) + 0.05 * w * Math.pow(Math.abs(x / w * 2), 2)]); }
  for (let i = 7; i >= 1; i--) { const u = i / 8; p.push([-w / 2 * Math.pow(u, 1 + cr), h * (1 - u)]); } return p; }
// les papiers d'un sapin : hauteur h, n étages ; a, b = verts du bas et du haut ; un filet blanc de neige sous chaque étage
function sapinL(h, n = 5, o = {}) { const L_ = [], a = o.a || hex('#174a36'), b = o.b || hex('#2f7d55'), w0 = o.w || h * 0.62, tc = o.tronc ?? 0.08; if (tc) L_.push({ p: cadre(w0 * 0.12, h * (tc + 0.08), 0.004), c: BOIS, z: -0.012 });
  for (let k = 0; k < n; k++) { const u = k / Math.max(1, n - 1), y = h * lerp(tc, 0.7, u), w = w0 * lerp(1, 0.4, Math.pow(u, 0.9)), hh = h * lerp(0.36, 0.3, u), nl = 9 - Math.round(3 * u);
    if (o.neige !== false) L_.push({ p: depl(etage(w, hh * 0.9, nl), 0, y - 0.018 * h, 1.02), c: o.cn || NEIGE, z: k * 0.013 + (o.z || 0) }); L_.push({ p: depl(etage(w, hh, nl), 0, y), c: a.clone().lerp(b, u), z: k * 0.013 + 0.0065 + (o.z || 0) }); } return L_; }
const sapin = (h, n, o) => fusion(pile(sapinL(h, n, o)));
// une crête de papier : bande de largeur w au bord ondulé
const crete = (w, h, seed, o = {}) => { const n = o.n || 60, p = []; for (let i = 0; i <= n; i++) { const u = i / n, e = o.bord ? Math.min(1, Math.min(u, 1 - u) * o.bord) : 1; p.push([(u - 0.5) * w, Math.max(0.01, h * Math.sqrt(e) * (0.45 + 0.9 * (fbm(u * (o.f || 3) + seed * 7.3, seed * 3.1, 3) - 0.15)))]); } p.push([w / 2, 0], [-w / 2, 0]); return p; };
// une petite lumière : point lumineux et halo ; regle(k) = intensité
function flammeche(c, r = 0.02, g = 0.22, p = 1.5) { const G = new T.Group(), m = new T.Mesh(new T.SphereGeometry(r, 12, 8), new T.MeshBasicMaterial({ color: col(c.r * 1.8, c.g * 1.8, c.b * 1.8) })), s = glow(c, g, p); G.add(m, s); G.userData.libre = 1; m.userData.libre = 1; G.regle = (k) => { G.visible = k > 0.01; m.material.color.setRGB(c.r * 1.8 * k, c.g * 1.8 * k, c.b * 1.8 * k); s.material.color.setRGB(c.r * p * k, c.g * p * k, c.b * p * k); }; return G; }
// la pomme : des papiers collés
const pommeP = lisse([[0, 0.02], [0.2, -0.0], [0.4, 0.12], [0.47, 0.42], [0.38, 0.72], [0.17, 0.8], [0, 0.73], [-0.17, 0.8], [-0.38, 0.72], [-0.47, 0.42], [-0.4, 0.12], [-0.2, 0.0]], 6);
function pomme(h, i = 0) { const c = [hex('#c22f2c'), hex('#d8472f'), hex('#a9b43c')][i % 3], G = pile([{ p: depl(pommeP, 0, -0.02, 1.05), c: BLANC, z: -0.012 }, { p: pommeP, c },
    { p: lisse([[0.05, 0.03], [0.26, 0.05], [0.43, 0.2], [0.455, 0.42], [0.37, 0.69], [0.3, 0.72], [0.36, 0.45], [0.27, 0.2]], 6), c: c.clone().multiplyScalar(0.62), z: 0.01 }, { p: lisse([[-0.36, 0.34], [-0.32, 0.55], [-0.22, 0.66], [-0.19, 0.6], [-0.27, 0.5], [-0.3, 0.36]], 6), c: c.clone().lerp(BLANC, 0.55), z: 0.01 },
    { p: [[-0.02, 0.7], [0.025, 0.7], [0.06, 0.97], [0.02, 0.98]], c: hex('#5a3a22'), z: 0.012 }, { p: lisse([[0.03, 0.82], [0.16, 0.98], [0.34, 0.96], [0.22, 0.83]], 6), c: hex('#4f9a4a'), z: 0.018 }]); G.scale.setScalar(h); const H_ = new T.Group(); H_.add(G); return fusion(H_); }
// une horloge de carton : cadran crème, aiguilles bleu nuit ; g.met(heures)
function horloge(r) { const marque = (i) => { const gr = i % 3 === 0, a = i / 12 * 2 * PI; return cadre(r * (gr ? 0.07 : 0.035), r * (gr ? 0.17 : 0.1), r * 0.012).map(([x, y]) => { const q = y + r * (gr ? 0.76 : 0.83); return [x * Math.cos(a) + q * Math.sin(a), -x * Math.sin(a) + q * Math.cos(a)]; }); };
  const g = fusion(pile([{ p: rond(r * 1.12, 56), c: OR, o: { mat: papOr(), dos: papOr() } }, { p: rond(r, 56), c: hex('#fbf5e6'), z: 0.011 }, ...Array.from({ length: 12 }, (_, i) => ({ p: marque(i), c: NUIT, z: 0.02, ep: 0.005 }))]));
  const aig = (l, w, z) => { const a = new T.Group(); a.add(decoupe([[-w, -l * 0.16], [w, -l * 0.16], [w * 1.25, l * 0.55], [0, l], [-w * 1.25, l * 0.55]], { c: NUIT, ct: NUIT, ep: 0.007 })); a.position.z = z; g.add(a); return a; };
  g.h = aig(r * 0.55, r * 0.05, 0.03); g.m = aig(r * 0.82, r * 0.035, 0.04); const b = decoupe(rond(r * 0.09, 20), { mat: papOr(), ep: 0.012 }); b.position.z = 0.046; g.add(b); g.met = (h) => { g.h.rotation.z = -(h % 12) / 12 * 2 * PI; g.m.rotation.z = -(h % 1) * 2 * PI; }; return g; }
// un paquet cadeau : boîte, ruban, nœud
function cadeau(k, a, b) { const G = pile([{ p: cadre(1.04, 0.84, 0.05, 0, -0.02), c: BLANC, z: -0.01 }, { p: cadre(1, 0.8, 0.04), c: a }, { p: cadre(0.16, 0.8, 0.005), c: b, z: 0.01 }, { p: cadre(1, 0.13, 0.005, 0, 0.34), c: b, z: 0.012 }, { p: cadre(1.08, 0.2, 0.03, 0, 0.74), c: a.clone().multiplyScalar(0.75), z: 0.014 }, { p: cadre(0.17, 0.2, 0.005, 0, 0.74), c: b, z: 0.022 },
    ...[-1, 1].map((s) => ({ p: lisse([[0, 0.94], [s * 0.1, 1.1], [s * 0.3, 1.16], [s * 0.33, 1.02], [s * 0.18, 0.95]], 6), c: b, z: 0.03 })), { p: rond(0.07, 18, 0, 0.98), c: b.clone().multiplyScalar(0.8), z: 0.04 }]); G.scale.setScalar(k); const H_ = new T.Group(); H_.add(G); return fusion(H_); }
// l'Étoile, en vingt-quatre morceaux de papier doré : les mêmes éclats éclatent (temps 3) et se recollent (temps 19)
function eclats(R0) {
  const S = astre(R0, 0.46), rd = rng(24), pts = []; while (pts.length < 900) { const q = [(rd() * 2 - 1) * R0, (rd() * 2 - 1) * R0]; if (dedans(S, q)) pts.push(q); }
  let C = pts.slice(0, 24); for (let it = 0; it < 14; it++) { const s = C.map(() => [0, 0, 0]); for (const q of pts) { let b = 0, bd = 9; C.forEach((c, i) => { const d = Math.hypot(c[0] - q[0], c[1] - q[1]); if (d < bd) { bd = d; b = i; } }); s[b][0] += q[0]; s[b][1] += q[1]; s[b][2]++; } C = C.map((c, i) => (s[i][2] ? [s[i][0] / s[i][2], s[i][1] / s[i][2]] : c)); }
  return C.map((c, i) => { let P = S;
    C.forEach((d, j) => { if (j === i || P.length < 3) return; const mx = (c[0] + d[0]) / 2, my = (c[1] + d[1]) / 2, nx = c[0] - d[0], ny = c[1] - d[1], f = (q) => (q[0] - mx) * nx + (q[1] - my) * ny, o = []; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], fa = f(a), fb = f(b); if (fa >= 0) o.push(a); if ((fa >= 0) !== (fb >= 0)) { const u = fa / (fa - fb); o.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); } } P = o; });
    const m = decoupe(P.map((q) => [q[0] - c[0], q[1] - c[1]]), { mat: pap(OR.clone().lerp(hex('#fff0b8'), 0.35 * h2(i, 5)), { metal: 1 }), dos: papOr(), ct: hex('#fff1c4'), ep: 0.013 }), g = new T.Group(); g.add(m);
    g.maison = V3(c[0], c[1], 0); g.pli = [0.16 * (h2(i, 1) - 0.5), 0.16 * (h2(i, 2) - 0.5)]; g.gr = [11, 12, 13, 14, 15, 16].map((k) => h2(i, k)); return g; }); }
// des confettis de papier qui tombent (la neige du livre)
function confettis(n, boite, o = {}) {
  const g = new T.CircleGeometry(o.r || 0.016, 10), m = new T.InstancedMesh(g, o.mat || new T.MeshStandardMaterial({ color: o.c || BLANC, emissive: o.c || BLANC, emissiveIntensity: 0.28, roughness: 0.9, side: T.DoubleSide, envMapIntensity: 0.6 }), n); m.castShadow = !!o.ombre; m.frustumCulled = false; const d = new T.Object3D(), rd = rng(o.seed || 9), Q = Array.from({ length: n }, () => [rd(), rd(), rd(), rd(), rd(), rd()]);
  m.tick = (t, k = 1, h = boite[1]) => { m.count = Math.round(n * cl(k));
    for (let i = 0; i < m.count; i++) { const q = Q[i], v = (0.32 + 0.2 * q[3]) * (o.v || 1), y = (((q[1] * h - t * v) % h) + h) % h, s = Math.sin(t * (1.2 + q[4]) + q[5] * 6.3); d.position.set((((q[0] + (o.vent || 0) * t) % 1 + 1) % 1 - 0.5) * boite[0] + 0.09 * s, Math.max(0.006, y), (q[2] - 0.5) * boite[2] + 0.06 * Math.cos(t * 1.1 + q[4] * 6)); d.rotation.set(t * (1 + q[3] * 2) + q[5] * 6, t * (0.7 + q[4]), 0); d.scale.setScalar(0.7 + 0.7 * q[4]); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }
    m.instanceMatrix.needsUpdate = true; }; m.tick(0); return m; }

// ---------- les fonds imprimés
const fondu2 = (g, w, h, a, b, c) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, a); if (c) { q.addColorStop(0.5, b); q.addColorStop(1, c); } else q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, w, h); };
function tache(g, w, h, n, c, a, r, seed) { const rd = rng(seed); g.save(); g.filter = `blur(${Math.round(r * 0.28)}px)`; g.fillStyle = c; for (let i = 0; i < n; i++) { g.globalAlpha = a * (0.3 + 0.7 * rd()); g.beginPath(); g.ellipse(rd() * w, rd() * h, r * (0.4 + rd()), r * (0.2 + 0.5 * rd()), rd() * 3, 0, 6.3); g.fill(); } g.restore(); }
function etoiles(g, w, h, n, c, seed) { const rd = rng(seed); g.fillStyle = c; for (let i = 0; i < n; i++) { const x = rd() * w, y = rd() * h, r = 1.5 + 3.5 * rd() * rd(); g.globalAlpha = 0.35 + 0.65 * rd(); g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); } g.globalAlpha = 1; }
function filet(g, w, h, c = '#c9973a') { g.strokeStyle = c; for (const x0 of [0, w / 2]) { g.lineWidth = 5; g.strokeRect(x0 + 34, 34, w / 2 - 68, h - 68); g.lineWidth = 2; g.strokeRect(x0 + 48, 48, w / 2 - 96, h - 96); } }
function neigeSol(g, w, h, y, c1, c2, seed) { g.fillStyle = c1; g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 80; i++) g.lineTo(i / 80 * w, y * h - 120 * (fbm(i / 80 * 4 + seed, 2, 3) - 0.5)); g.lineTo(w, h); g.fill(); g.save(); g.beginPath(); g.rect(0, y * h + 60, w, h); g.clip(); tache(g, w, h, 60, c2, 0.16, 150, seed); g.restore(); }
