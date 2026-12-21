// Temps 1 à 7. Tout est daté d'après temps.js : fr(n, x) = instant situé à la fraction x du temps n.
const fr = (n, x = 0) => TEMPS[n - 1].debut + TEMPS[n - 1].duree * x, du = (n) => TEMPS[n - 1].duree;
const TOURS = [], CAMK = [], LUMK = [], tourne = (n, d = 0.95, dec = 0.12) => TOURS.push({ t: fr(n) + dec, d });
const sol = (P, m, x, z, o = {}) => { const c = charniere(m, x, z, o); (x < 0 ? P.G : P.D).add(c); P.char.push(c); c.r = o.r || 0; return c; };
const leve = (P, t, n, x = 0.03, d = 0.42) => P.char.forEach((c) => c.pose(P.auto * ressort(fr(n, x) + c.r, t, d)));
// une carte dressée sur la reliure : suit le pli d'une carte en V (pour poser un objet sur l'arête)
function surArete(g, M, z = 0) { const Y = M.C.clone().normalize(), Z = V3(1, 0, 0).cross(Y).normalize(), X = Y.clone().cross(Z); g.matrixAutoUpdate = false; g.matrix.makeBasis(X, Y, Z); g.matrix.setPosition(Z.x * z, Z.y * z, M.position.z + Z.z * z); g.visible = M.visible; }

// ---------- la couverture (temps 1 et 2)
PAGES.push({});

// ---------- temps 3 : le grand sapin, l'Étoile éclate en vingt-quatre éclats
tourne(3, 1.2, 0.05);
PAGES.push({
  fond(g, w, h) { fondu2(g, w, h, '#0f2140', '#1c3a60', '#3a5f84'); etoiles(g, w, h * 0.55, 260, '#f3e6bd', 3); neigeSol(g, w, h, 0.56, '#7d9fbd', '#b9cddd', 2); neigeSol(g, w, h, 0.72, '#b4c9d9', '#8fb0c9', 5); filet(g, w, h); },
  monte(P) {
    const rd = rng(7), cielP = []; for (let i = 0; i <= 60; i++) { const a = PI * i / 60; cielP.push([Math.cos(a) * 1.62, Math.sin(a) * 1.5]); }
    const Lc = [{ p: cielP.map((q) => [q[0] * 1.025, q[1] * 1.025]), c: OR, z: -0.012, o: { mat: papOr(), dos: papOr() } }, { p: cielP, c: hex('#14294d') }];
    for (let i = 0; i < 46; i++) { const a = PI * (0.06 + 0.88 * rd()), r = 1.42 * Math.sqrt(rd()); Lc.push({ p: depl(astre(0.012 + 0.02 * rd(), 0.42), Math.cos(a) * r, Math.sin(a) * r * 0.93), c: hex('#ffe9a8'), z: 0.009, ep: 0.004, o: { p: { lum: 0.8 } } }); }
    P.plis.push(plisse(Lc, -1.0, { phi: 1.3 }));
    P.sap = [[-0.62, 1.9, 6, 0.72, 0.0], [-0.42, 2.12, 7, 0.86, 0.35], [-0.2, 1.72, 6, 0.74, 0.8]].map(([z, hh, n, l, k]) => plisse(sapinL(hh, n, { w: hh * l, a: hex('#0f3a2c').lerp(hex('#1f5f45'), k), b: hex('#1f6b4b').lerp(hex('#3d9468'), k) }), z, { phi: 1.36 })); P.plis.push(...P.sap);
    P.lum = []; const cs = ['#ffc24a', '#ff5a3a', '#5ac8ff', '#ffd98a'].map(hex); for (let i = 0; i < 26; i++) { const u = i / 26, y = lerp(0.22, 1.5, u), x = 0.6 * (1 - u * 0.78) * Math.sin(i * 2.4), f = flammeche(cs[i % 4], 0.017, 0.2, 1.3); f.position.set(x, y, 0.095); P.sap[2].children[x < 0 ? 0 : 1].add(f); P.lum.push(f); }
    [[-1.3, -0.55, 0.85], [1.32, -0.6, 0.95], [-0.98, -0.12, 0.6], [1.05, -0.08, 0.64], [-1.45, 0.2, 0.5], [1.46, 0.25, 0.46]].forEach(([x, z, k], i) => sol(P, sapin(k, 4, { a: hex('#1b4a4a'), b: hex('#4f8f86') }), x, z, { ry: x < 0 ? 0.12 : -0.12, r: 0.1 + 0.06 * i }));
    for (const [x, z, l, k] of [[-0.86, 0.46, 1.6, 0.17], [0.86, 0.54, 1.6, 0.15]]) sol(P, fusion(pile([{ p: crete(l, k, x + 3, { bord: 9 }), c: NEIGE }])), x, z, { r: 0.05 });
    P.S = V3(0, 2.38, -0.42); P.ec = eclats(0.42); P.halo = softGlow(col(1, 0.72, 0.28), 2.0, 1.1); P.halo.position.copy(P.S); P.C.add(P.halo); P.eclair = new T.PointLight(col(1, 0.72, 0.3), 0, 7, 1.5); P.eclair.position.copy(P.S).add(V3(0, 0.1, 0.4)); P.C.add(P.eclair);
    P.ec.forEach((e, i) => { P.C.add(e); const a = i * 2.39996 + 0.7, r = 0.45 + 1.15 * Math.sqrt((i + 0.6) / 24); e.sol = V3(Math.cos(a) * r * 1.12, 0.014 + 0.002 * (i % 5), 0.42 + Math.sin(a) * r * 0.62); if (Math.abs(e.sol.x) < 0.5 && e.sol.z < 0.1) e.sol.z += 0.5; e.gl = glow(col(1, 0.72, 0.3), 0.3, 0); e.gl.position.z = 0.03; e.add(e.gl); });
    P.pous = confettis(90, [2.4, 1.6, 1.6], { r: 0.008, mat: pap(hex('#ffd873'), { metal: 1 }), seed: 4, v: 1.3 }); P.C.add(P.pous); },
  anime(t, P) {
    const te = fr(3, 0.46), af = sm(te + 0.2, te + 1.6, t), nait = ressort(fr(3) + 0.35, t, 0.5), trem = t < te ? sm(te - 0.7, te, t) : 0, app = P.auto * nait;
    P.plis[0].pose(P.tl, P.tr, 1); P.sap.forEach((p, i) => p.pose(P.tl, P.tr, 1 - (0.05 + 0.012 * i) * sm(fr(3, 0.72), fr(3, 0.9), t))); leve(P, t, 3, 0.02);
    P.lum.forEach((f, i) => { const s = fr(3, 0.66) + 0.028 * (25 - i); f.regle((0.75 + 0.25 * Math.sin(t * 3 + i * 2)) * P.auto * (1 - sm(s, s + 0.16, t))); });   // elles s'éteignent, du haut vers le bas
    P.ec.forEach((e, i) => { const q = e.gr, tau = t - te - 0.02 * q[5]; e.visible = app > 0.01;
      if (tau <= 0) { const f = 1 + 0.12 * trem * (0.5 + 0.5 * Math.sin(t * 47 + i * 2)); e.position.set(P.S.x + e.maison.x * app * f, P.S.y - 0.02 + e.maison.y * app * f - (1 - app) * 0.4, P.S.z + 0.02 * trem * Math.sin(t * 61 + i * 5)); e.rotation.set(e.pli[0] * f, e.pli[1], 0); e.scale.setScalar(Math.max(app, 0.001)); e.gl.visible = false; return; }
      const b = 1 - Math.exp(-3.4 * tau), dir = Math.atan2(e.maison.y, e.maison.x) + (q[0] - 0.5) * 0.6, B0 = (0.55 + 0.75 * q[1]) * b, bx = Math.cos(dir) * B0 * 1.25, by = Math.sin(dir) * B0 * 0.9 + 0.22 * b, bz = (0.25 + 1.1 * q[2]) * b, ch = 1.25 + 0.95 * q[3], u = cl(tau / ch), w = u * u * (3 - 2 * u), sw = Math.sin(tau * (3.2 + 2 * q[4]) + i) * 0.13 * Math.sin(PI * u), r = 1 - sm(0.82, 1, u);
      e.scale.setScalar(1); e.position.set(lerp(P.S.x + e.maison.x + bx, e.sol.x, w) + sw, lerp(P.S.y + e.maison.y + by, e.sol.y, u * u * 0.35 + 0.65 * u), lerp(P.S.z + bz, e.sol.z, w)); e.rotation.set(-PI / 2 + r * (PI / 2 + tau * (4 + 5 * q[1])), r * tau * (3 + 4 * q[2]), q[3] * 6.28 + r * tau * 2);
      const s = Math.pow(Math.max(0, Math.sin(tau * (5 + 4 * q[0]) + i)), 6) * (1 - 0.75 * sm(0.9, 1, u)), v = (0.35 + 2.2 * s) * (1 - 0.6 * af) * P.auto; e.gl.visible = true; e.gl.material.color.setRGB(v, v * 0.72, v * 0.3); });
    const fl = t > te ? Math.exp(-(t - te) / 0.16) : 0, vie = t < te ? app * (0.85 + 0.15 * Math.sin(t * 5) + 0.8 * trem) : 0; P.halo.material.color.setRGB(0.8 * vie + fl * 5, 0.58 * vie + fl * 3.7, 0.23 * vie + fl * 1.7); P.halo.scale.setScalar(1.7 + 4 * fl); P.eclair.intensity = 0.9 * vie + 9 * fl; P.pous.visible = t > te; P.pous.tick(t, P.auto * (1 - sm(te + 1.2, fr(3, 1), t)), 2.2); } });

// ---------- l'archipel : la même carte au temps 4 et au temps 15 ; une route de vingt-quatre points, du sud vers le nord
const ILES = [[-1.32, 0.82, 0.24], [-0.72, 0.72, 0.2], [-1.05, 0.28, 0.27], [-0.38, 0.3, 0.17], [-1.38, -0.28, 0.2], [-0.62, -0.18, 0.22], [0.55, 0.86, 0.22], [1.25, 0.74, 0.25], [0.9, 0.3, 0.2], [1.42, 0.12, 0.17], [0.42, 0.02, 0.19], [1.12, -0.24, 0.23], [0.5, -0.5, 0.2], [-0.98, -0.72, 0.22], [1.28, -0.74, 0.18]], FORT = [0.2, -0.9];
const ROUTE = [[-1.4, 0.8], [-1.22, 0.9], [-0.78, 0.7], [-0.62, 0.8], [-0.4, 0.34], [-0.95, 0.24], [-1.16, 0.36], [-1.36, -0.26], [-0.66, -0.12], [-0.52, -0.28], [0.36, 0.0], [0.5, 0.1], [0.52, 0.84], [0.68, 0.92], [1.2, 0.66], [1.36, 0.8], [0.88, 0.32], [1.42, 0.14], [1.06, -0.2], [1.22, -0.3], [1.28, -0.74], [0.54, -0.5], [0.42, -0.58], [-0.96, -0.72]];
const ORDRE = [0, 1, 2, 3, 4, 6, 5, 7, 8, 9, 23, 10, 11, 12, 13, 15, 14, 16, 17, 19, 18, 20, 21, 22];
const ileP = (r, s) => lisse(Array.from({ length: 11 }, (_, i) => { const a = i / 11 * 2 * PI, q = r * (0.72 + 0.6 * h2(i, s * 3.3)); return [Math.cos(a) * q * 1.12, Math.sin(a) * q * 0.82]; }), 6);
function mer(g, w, h) { fondu2(g, w, h, '#0e4a5c', '#17677a', '#1b7486'); tache(g, w, h, 70, '#0a3b4d', 0.18, 170, 6); g.strokeStyle = '#7fc0c6'; g.lineWidth = 2.4; const rd = rng(5);
  for (let i = 0; i < 90; i++) { const x = rd() * w, y = rd() * h; g.globalAlpha = 0.18 + 0.3 * rd(); g.beginPath(); for (let k = 0; k < 3; k++) { g.moveTo(x + k * 26, y); g.quadraticCurveTo(x + k * 26 + 13, y - 13, x + k * 26 + 26, y); } g.stroke(); } g.globalAlpha = 1;
  g.strokeStyle = 'rgba(233,214,160,.3)'; g.lineWidth = 1.6; const cx = w * 0.925, cy = h * 0.86; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * w, cy + Math.sin(a) * w); g.stroke(); }
  g.save(); g.translate(cx, cy); for (const [r, c] of [[74, '#d8b45a'], [66, '#efe3c4']]) { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 6.3); g.fill(); } for (let i = 0; i < 8; i++) { g.save(); g.rotate(i / 8 * 6.2832); g.fillStyle = i === 0 ? '#b3292b' : i % 2 ? '#8fa8ad' : '#17294a'; const l = i % 2 ? 36 : 60; g.beginPath(); g.moveTo(0, -l); g.lineTo(9, 0); g.lineTo(-9, 0); g.fill(); g.restore(); } g.restore(); filet(g, w, h, '#d8b45a'); }
function archipel(P) {
  P.iles = ILES.map(([x, z, r], i) => { const g = new T.Group(), k = [hex('#2f8b98'), hex('#9fd0d6'), hex('#e3eff0'), hex('#fbf7ec')]; [1.22, 1.0, 0.72, 0.42].forEach((s, j) => { const m = decoupe(ileP(r * s, i + 1), { c: k[j], ep: 0.012, ct: hex('#f7f2e4') }); m.rotation.x = -PI / 2; m.position.set(j * 0.006, 0, -j * 0.01); m.userData.e = j; g.add(m); });
    const n = 1 + Math.floor(h2(i, 4) * 3); for (let q = 0; q < n; q++) { const s = sapin(0.13 + 0.07 * h2(i, q + 6), 3, { tronc: 0.05, a: hex('#1f5f55'), b: hex('#3d8f7a') }); s.position.set((h2(i, q + 20) - 0.5) * r * 0.9, 0, (h2(i, q + 30) - 0.6) * r * 0.5); s.userData.e = 4; g.add(s); } g.position.set(x, 0, z); (x < 0 ? P.G : P.D).add(g); g.ret = 0.05 + 0.25 * Math.hypot(x, z) / 1.6; return g; });
  P.pts = ORDRE.map((o) => { const [x, z] = ROUTE[o], g = new T.Group(), m = decoupe(astre(0.05, 0.5), { mat: papOr(), dos: papOr(), ep: 0.014, ct: OR }), f = glow(col(1, 0.7, 0.25), 0.34, 1.4); m.rotation.x = -PI / 2; f.position.y = 0.03; g.add(m, f); let y = 0.02; ILES.forEach(([ix, iz, r]) => { const d = Math.hypot((x - ix) / 1.12, (z - iz) / 0.82); if (d < r * 0.95) y = Math.max(y, 0.085); }); g.position.set(x, y, z); g.y0 = y; g.f = f; (x < 0 ? P.G : P.D).add(g); return g; });
  P.leveIles = (a) => P.iles.forEach((g) => { const u = a(g.ret); g.visible = u > 0.01; g.children.forEach((m) => { if (m.userData.e < 4) m.position.y = 0.008 + 0.022 * m.userData.e * u; else { m.position.y = 0.075 * u; m.rotation.x = -(PI / 2) * (1 - u); } }); }); }
tourne(4);
PAGES.push({ fond: mer, monte: archipel, anime(t, P) { P.leveIles((r) => P.auto * ressort(fr(4) + r * 0.7, t));
  P.pts.forEach((g, i) => { const u = ressort(fr(4, 0.12) + i / 23 * du(4) * 0.62, t, 0.22, 0.5) * P.auto, e = Math.max(0, u - 1); g.visible = u > 0.01; g.scale.setScalar(Math.max(u, 0.001)); g.position.y = g.y0 + 0.04 * e; g.f.material.color.setRGB(0.7 + 3 * e, 0.47 + 2.1 * e, 0.16 + 0.7 * e); g.children[0].rotation.z = 0.6 * (1 - Math.min(1, u)); }); } });

// ---------- temps 5 et 6 : Flocon et les trois pommes, puis vous tous derrière lui
tourne(5);
PAGES.push({
  fond(g, w, h) { fondu2(g, w, h, '#4f80a6', '#7fa6c1', '#a5c1d2'); tache(g, w, h, 90, '#e6f0f4', 0.2, 160, 8); tache(g, w, h, 40, '#8bb0c9', 0.16, 130, 9); filet(g, w, h, '#c9a24e'); },
  monte(P) {
    const k = 0.8, hp = TOTAL * k / 2.76; P.f = flocon({}); P.f.scale.setScalar(k); P.fc = charniere(P.f, 0.16, 0.62); P.D.add(P.fc);
    P.pom = [0, 1, 2].map((i) => { const a = pomme(hp, i), g = new T.Group(); g.add(a); a.rotation.z = [0.03, -0.09, 0.06][i]; g.position.set(-0.36 + [0, 0.02, -0.012][i], i * hp * 0.88, 0.62); P.G.add(g); g.y0 = g.position.y; return g; });
    P.rangs = []; P.gr = []; for (let r = 0; r < 6; r++) { const z = 0.2 - r * 0.255, y = r * 0.12, n = 11 + (r % 2), l = 3.2, marche = crete(l, 1, r + 2).map((q, i, a) => [q[0], i < a.length - 2 ? y + 0.05 + 0.03 * Math.sin(q[0] * 7 + r) : 0]); const c = charniere(fusion(pile([{ p: marche, c: hex('#e3eef6').lerp(hex('#86abc8'), r / 6) }])), 0, z + 0.06); P.C.add(c); P.gr.push(c);
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (l / n) + (h2(i, r) - 0.5) * 0.05, id = Math.floor(h2(i * 3 + 1, r * 7 + 2) * 10), g = new T.Group(), a = manchot(id), b = manchot(id, 1), s = 0.4 + 0.07 * h2(i, r + 9); a.scale.setScalar(s); b.scale.setScalar(s); g.add(a, b); const c2 = charniere(g, x, z, { y }); P.C.add(c2); P.rangs.push({ c: c2, g, a, b, r, x, i }); } }
    P.neige = confettis(150, [3.6, 2.6, 2.6], { seed: 6 }); P.C.add(P.neige); },
  anime(t, P) {
    P.fc.pose(ressort(fr(5, 0.22), t, 0.5) * P.auto);
    P.pom.forEach((g, i) => { const t0 = fr(5, 0.5) + i * 0.24, tb = entre(t0, t0 + 0.26, t), ch = (1 - tb * tb) * 0.9, reb = tb >= 1 ? 0.05 * Math.abs(Math.sin((t - t0 - 0.26) * 11)) * Math.exp(-(t - t0 - 0.26) * 7) : 0, s0 = fr(6, 0.06) + 0.1 * (2 - i), sort = sm(s0, s0 + 0.35, t); g.visible = tb > 0 && P.auto > 0.02 && sort < 0.99; g.scale.setScalar((0.6 + 0.4 * sm(0, 0.4, tb)) * (1 - sort)); g.position.y = (g.y0 + ch + reb) * (1 - 0.6 * sort); g.rotation.z = -0.5 * sort; });
    const re = sm(fr(5, 0.5), fr(5, 0.62), t) - sm(fr(5, 0.92), fr(5, 1), t), tv = fr(6, 0.52), vu = sm(tv + 0.9, tv + 1.5, t), sal = sm(fr(6, 0.8), fr(6, 0.88), t);
    P.f.cligne(t); P.f.tete.rotation.z = 0.12 * re + 0.03 * Math.sin(t * 1.7) - 0.05 * vu; P.f.bras(0.3 + 0.12 * Math.sin(t * 2) + 0.5 * re + 1.9 * sal, 0.3 + 0.1 * Math.sin(t * 2 + 1) + 1.9 * sal + 0.18 * sal * Math.sin(t * 13)); P.f.position.y = 0.05 * sal * Math.abs(Math.sin(t * 8));
    P.gr.forEach((c, r) => c.pose(P.auto * sm(tv - 0.12 + r * 0.2, tv + 0.3 + r * 0.2, t)));
    P.rangs.forEach((q) => { const t0 = tv + q.r * 0.2 + 0.09 * Math.abs(q.x) + 0.05 * h2(q.i, q.r), s = Math.sin(t * 8 + q.x * 2.2 + q.r); q.c.pose(P.auto * ressort(t0, t, 0.34, 0.14)); q.b.visible = sal > 0.5 && s > -0.25; q.a.visible = !q.b.visible; q.g.position.y = sal * 0.045 * Math.max(0, s); q.g.rotation.z = 0.05 * Math.sin(t * 2.4 + q.x * 3 + q.r * 2) * sm(t0 + 0.4, t0 + 0.9, t); });
    P.neige.tick(t, P.auto); } });

// ---------- temps 7 : le calendrier, dix-huit portes, neuf heures
tourne(7);
PAGES.push({
  fond(g, w, h) { fondu2(g, w, h, '#7c1f24', '#a5302f', '#8a2427'); g.fillStyle = 'rgba(255,240,215,.16)'; for (let y = 0; y < 9; y++) for (let x = 0; x < 14; x++) for (let i = 0; i < 6; i++) { g.save(); g.translate((x + 0.5 + (y % 2) * 0.5) * w / 14, (y + 0.5) * h / 9); g.rotate(i * PI / 3); g.fillRect(-1.6, 0, 3.2, 26); g.fillRect(-9, 15, 18, 2.6); g.restore(); } filet(g, w, h, '#e0b45a'); },
  monte(P) {
    const W0 = 1.36, hb = 1.52, ht = 2.28, Lm = [{ p: [[-W0, 0], [W0, 0], [W0, hb], [0, ht], [-W0, hb]], c: hex('#224a63') }, { p: [[-W0 - 0.13, hb - 0.1], [0, ht + 0.05], [W0 + 0.13, hb - 0.1], [W0 + 0.13, hb + 0.03], [0, ht + 0.2], [-W0 - 0.13, hb + 0.03]], c: BLANC, z: 0.03, ep: 0.03 }, { p: [[-W0 - 0.13, hb - 0.16], [0, ht - 0.02], [W0 + 0.13, hb - 0.16], [W0 + 0.13, hb - 0.08], [0, ht + 0.08], [-W0 - 0.13, hb - 0.08]], c: ROUGE, z: 0.018, ep: 0.014 }, { p: cadre(2 * W0 + 0.1, 0.09, 0.02), c: BLANC, z: 0.022, ep: 0.03 }];
    const cote = [-1, 1].map((s) => { const h = new T.Group(); h.add(fusion(pile(Lm, s))); return h; }); P.p = pliV(cote[0], cote[1], -0.42, { phi: 1.4 }); P.C.add(P.p); P.portes = []; const cc = ['#b3292b', '#e0a63a', '#2f7d55', '#d9e6ea', '#7a4a8c', '#c8662e'].map(hex), lw = 0.33, lh = 0.4;
    for (let i = 0; i < 18; i++) { const cx = i % 6, cy = Math.floor(i / 6), g = new T.Group(); g.position.set(-1.11 + cx * 0.444, 1.06 - cy * 0.47, 0.008); cote[cx < 3 ? 0 : 1].add(g);
      g.add(fusion(pile([{ p: cadre(lw + 0.05, lh + 0.05, 0.02, 0, -0.025), c: BLANC }]))); const lu = pap(hex('#ffc65c')).clone(); lu.emissive = hex('#ffb648'); const ni = decoupe(cadre(lw, lh, 0.015), { mat: lu, ep: 0.006 }); ni.position.z = 0.008; g.add(ni);
      const mp = new T.Group(), mq = manchot(i * 7 + 3), mr = manchot(i * 7 + 3, 1); mq.scale.setScalar(0.285); mr.scale.setScalar(0.285); mp.add(mq, mr); g.add(mp); const pv = new T.Group(); pv.position.set(-lw / 2, 0, 0.022); const po = pile([{ p: cadre(lw, lh, 0.015, lw / 2), c: cc[(i * 5 + cy) % 6] }]), no = lettres(String(i + 1), 0.17, 'Georgia, serif', { ep: 0.008 }); no.position.set(lw / 2, 0.135, 0.009); po.add(no); fusion(po); pv.add(po); g.add(pv);
      const ha = glow(col(1, 0.62, 0.22), 0.62, 0); ha.position.set(0, 0.2, 0.05); g.add(ha); P.portes.push({ pv, mp, mq, mr, ha, lu }); }
    P.hor = horloge(0.27); P.hor.position.set(0, 1.76, 0.06); P.hg = new T.Group(); P.hg.add(P.hor); P.C.add(P.hg);
    [[-1.5, 0.35, 0.7], [1.5, 0.3, 0.76], [-1.28, 0.62, 0.5], [1.3, 0.66, 0.46]].forEach(([x, z, k], i) => sol(P, sapin(k, 4, {}), x, z, { r: 0.1 * i })); [[-0.62, 0.62, 0.3, ROUGE, OR], [0.72, 0.55, 0.36, hex('#2f6f8a'), BLANC], [0.42, 0.74, 0.22, hex('#e0a63a'), ROUGE]].forEach(([x, z, k, a, b], i) => sol(P, cadeau(k, a, b), x, z, { r: 0.2 + 0.1 * i })); P.neige = confettis(110, [3.4, 2.8, 2.2], { seed: 16 }); P.C.add(P.neige); },
  anime(t, P) {
    P.p.pose(P.tl, P.tr, 1); leve(P, t, 7, 0.03); surArete(P.hg, P.p, 0.04); const t9 = fr(7, 0.24) + 0.1, dg = t - t9; P.hor.met(dg < 0 ? lerp(6.2, 9, sm(fr(7) + 0.25, t9, t)) : 9); P.hor.rotation.z = dg > 0 ? 0.07 * Math.exp(-dg * 2.2) * Math.sin(dg * 30) : 0; P.hor.scale.setScalar(1 + (dg > 0 ? 0.07 * Math.exp(-dg * 5) : 0));
    const t1 = fr(7, 0.31), t2 = fr(7, 0.86); P.portes.forEach((q, i) => { const t0 = t1 + (t2 - t1) * Math.pow(i / 17, 0.86), a = ressort(t0, t, 0.3, 0.12), l = sm(0.05, 0.6, a) * P.auto, m = ressort(t0 + 0.12, t, 0.3, 0.25), f = Math.sin(t * 9 + i * 1.9) > 0 && t > t0 + 0.4; q.pv.rotation.y = -1.98 * a; q.lu.emissiveIntensity = 0.02 + 0.42 * l; q.mp.visible = q.ha.visible = l > 0.02; q.ha.material.color.setRGB(0.24 * l, 0.14 * l, 0.05 * l); q.mp.position.set(0, 0.012, 0.016 + 0.022 * Math.min(1, m)); q.mp.scale.set(1, Math.max(0.05, Math.min(1.12, m)), 1); q.mr.visible = f; q.mq.visible = !f; }); P.neige.tick(t, P.auto); } });
