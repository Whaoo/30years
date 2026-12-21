// La caméra (un seul plan-séquence) et la lumière : des points clés datés d'après les temps.
// K(temps, fraction, position, point visé, focale en degrés, ouverture, distance de mise au point)
const K = (n, x, p, c, fov = 36, ouv = 0.02, net) => CAMK.push([fr(n, x), ...p, ...c, fov, ouv, net || Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2])]);
// L(temps, fraction, lampe du lecteur, feu, lumière du ciel, exposition)
const L = (n, x, cle, feu, dome, expo = 1) => LUMK.push([fr(n, x), cle, feu, dome, expo]);
// 1 et 2 : le feu, le fauteuil, le livre fermé ; puis la couverture
K(1, 0, [1.7, 3.1, 7.4], [-0.1, 0.25, -2.4], 40, 0.035, 7.2); K(1, 0.45, [1.0, 2.7, 5.6], [-0.05, 0.1, -1.2], 38, 0.035, 5.6); K(1, 1, [0.35, 2.75, 2.9], [0, 0, 0.0], 36, 0.03); K(2, 0.55, [0.05, 2.5, 1.35], [0, 0, -0.02], 36, 0.02); K(2, 0.9, [0.02, 2.7, 1.9], [0.02, 0.1, -0.1], 38, 0.02);
// 3 : le sapin et l'Étoile
K(3, 0.12, [0.5, 2.2, 4.3], [0, 1.05, -0.3], 40, 0.03); K(3, 0.44, [0.35, 1.85, 3.1], [0, 1.98, -0.4], 39, 0.024); K(3, 0.55, [0.2, 1.9, 4.0], [0, 1.92, -0.2], 45, 0.022); K(3, 0.7, [0.0, 1.95, 4.0], [0, 1.45, -0.1], 44, 0.024); K(3, 0.97, [-0.35, 1.75, 3.4], [0, 0.45, 0.2], 38, 0.028);
// 4 : la carte
K(4, 0.2, [-0.3, 3.0, 2.5], [0, 0, 0.05], 38, 0.02); K(4, 0.85, [0.45, 2.3, 2.3], [0.05, 0.0, -0.05], 38, 0.02);
// 5 et 6 : Flocon et les pommes, puis tout le monde
K(5, 0.25, [0.62, 0.95, 2.75], [0.05, 0.5, 0.55], 34, 0.03); K(5, 0.9, [0.3, 0.8, 2.6], [-0.08, 0.47, 0.58], 34, 0.028); K(6, 0.24, [0.32, 0.86, 1.75], [0.14, 0.68, 0.62], 32, 0.026); K(6, 0.42, [0.12, 0.88, 1.72], [0.12, 0.7, 0.62], 32, 0.026); K(6, 0.62, [-0.1, 1.15, 2.9], [0.06, 0.55, 0.3], 36, 0.026); K(6, 0.95, [0.1, 1.95, 4.1], [0, 0.55, -0.25], 37, 0.022);
// 7 : le calendrier
K(7, 0.2, [0.45, 1.6, 3.7], [0, 1.4, -0.35], 37, 0.025); K(7, 0.5, [-0.35, 1.3, 3.0], [-0.1, 1.05, -0.35], 36, 0.025); K(7, 0.95, [-0.85, 1.2, 3.4], [0, 0.95, -0.35], 38, 0.025);
// 8 : le bob, suivi de près
K(8, 0.18, [-0.6, 1.0, 2.6], [-0.5, 0.25, -0.2], 38, 0.026); K(8, 0.5, [0.35, 0.8, 2.3], [0.3, 0.25, 0.1], 38, 0.026); K(8, 0.9, [-0.1, 1.05, 2.6], [-0.1, 0.22, 0.05], 40, 0.024);
// 9 : le Yéti
K(9, 0.2, [0.85, 0.8, 3.4], [0.05, 0.78, -0.2], 38, 0.024); K(9, 0.42, [0.42, 1.05, 1.75], [0.05, 1.18, -0.3], 36, 0.02); K(9, 0.58, [0.3, 1.0, 1.9], [0.02, 1.1, -0.3], 36, 0.02); K(9, 0.92, [-0.2, 1.3, 3.0], [-0.08, 0.62, 0.0], 40, 0.02);
// 10 : le village
K(10, 0.2, [-0.5, 1.5, 3.6], [0, 0.85, -0.4], 40, 0.022); K(10, 0.9, [0.4, 1.1, 3.2], [0.05, 1.05, -0.4], 42, 0.022);
// 11 : la tour, la caméra monte avec elle
K(11, 0.12, [0.6, 0.85, 3.0], [0, 0.55, -0.1], 42, 0.024); K(11, 0.5, [0.35, 1.7, 3.2], [0, 1.75, -0.2], 46, 0.022); K(11, 0.92, [-0.2, 2.7, 3.7], [0, 2.45, -0.35], 48, 0.022);
// 12 : le sapin défendu
K(12, 0.3, [-0.45, 0.95, 3.1], [0, 0.72, -0.1], 38, 0.024); K(12, 0.88, [0.22, 0.62, 1.75], [0.03, 0.52, 0.3], 36, 0.026);
// 13 et 14 : le port et la farandole
K(13, 0.25, [-0.5, 1.15, 2.7], [-0.08, 0.4, -0.05], 40, 0.022); K(13, 0.7, [0.45, 1.25, 3.0], [0.1, 0.38, 0.0], 40, 0.022); K(14, 0.2, [0.3, 1.7, 3.4], [0, 0.55, 0.0], 40, 0.018); K(14, 0.62, [0.0, 1.75, 3.7], [0.02, 0.98, -0.3], 40, 0.016); K(14, 0.95, [-0.1, 2.1, 3.4], [0, 0.5, 0], 40, 0.018);
// 15 : au ras de la carte, derrière le chemin doré, puis le recul devant l'ombre
K(15, 0.12, [0.1, 1.5, 2.0], [0, 0.0, 0.25], 38, 0.02); K(15, 0.55, [0.2, 1.35, 1.85], [0, 0.05, 0.0], 38, 0.02); K(15, 0.78, [0.15, 1.05, 1.3], [0.08, 0.2, -0.7], 38, 0.02); K(15, 0.95, [0.08, 1.3, 2.95], [0.0, 0.72, -1.6], 44, 0.016, 3.4);
// 16 : contre-plongée sur le Golem ; 17 : gros plan, puis le recul, seul sur la page vide
K(16, 0.22, [0.5, 0.3, 2.9], [0.05, 1.25, -0.4], 50, 0.02); K(16, 0.5, [0.35, 0.45, 2.5], [0.36, 1.72, -0.35], 52, 0.018); K(16, 0.68, [0.25, 0.65, 2.95], [0.72, 1.78, -0.2], 54, 0.018); K(16, 0.88, [0.05, 1.0, 2.85], [0.4, 1.75, -0.25], 50, 0.018); K(17, 0.12, [-0.15, 1.65, 2.1], [0, 1.7, -0.35], 40, 0.018); K(17, 0.4, [-0.12, 1.3, 1.45], [0, 1.38, -0.32], 34, 0.018); K(17, 0.62, [-0.08, 1.35, 1.6], [0, 1.18, -0.3], 34, 0.018); K(17, 0.95, [0.1, 3.1, 5.2], [0, 0.45, -0.1], 37, 0.018);
// 18 : la table, le Golem qui s'assoit
K(18, 0.24, [0.25, 1.75, 3.6], [0, 0.42, -0.1], 38, 0.018); K(18, 0.55, [0.35, 1.15, 2.6], [0.05, 0.62, -0.5], 38, 0.018); K(18, 0.9, [0.08, 1.12, 1.75], [0.0, 0.98, -0.75], 38, 0.018);
// 19 : l'Étoile
K(19, 0.2, [0.0, 1.0, 2.9], [0, 1.15, -0.3], 42, 0.02); K(19, 0.42, [-0.1, 1.2, 3.2], [0, 1.65, -0.15], 42, 0.018); K(19, 0.98, [0.0, 1.9, 5.0], [0, 1.35, -0.1], 42, 0.018);
// 20 : le livre se referme, la couverture, le feu
K(20, 0.3, [0.12, 2.2, 5.0], [0, 0.95, 0.0], 41, 0.02); K(20, 0.58, [0.3, 2.5, 3.6], [0, 0.0, -0.1], 38, 0.022); K(20, 1, [0.8, 2.75, 5.9], [-0.1, 0.1, -1.6], 39, 0.03, 5.6);

L(1, 0, 0.35, 1.25, 0.2); L(1, 0.7, 0.9, 1.1, 0.26); L(2, 0.5, 1.05, 1, 0.26); L(3, 0.1, 0.95, 1.15, 0.26); L(3, 0.45, 0.8, 1.2, 0.22); L(3, 0.9, 0.7, 1.0, 0.28); L(4, 0.3, 0.9, 1.0, 0.28); L(5, 0.3, 0.85, 1.1, 0.26); L(6, 0.9, 0.92, 1.1, 0.28); L(7, 0.5, 0.85, 1.1, 0.27);
L(8, 0.4, 0.95, 1.0, 0.3); L(9, 0.4, 0.75, 1.0, 0.26); L(10, 0.4, 0.55, 0.9, 0.2);
L(11, 0.4, 0.5, 0.9, 0.2); L(12, 0.4, 0.42, 0.7, 0.16); L(13, 0.4, 0.75, 1.0, 0.24); L(14, 0.6, 0.85, 1.0, 0.26);
L(15, 0.3, 0.8, 1.0, 0.26); L(15, 0.78, 0.6, 1.0, 0.22); L(15, 0.93, 0.22, 1.7, 0.16); L(16, 0.25, 0.3, 1.5, 0.1); L(16, 0.75, 0.36, 1.3, 0.12); L(17, 0.4, 0.4, 0.6, 0.17); L(17, 0.9, 0.42, 0.45, 0.17); L(18, 0.2, 0.8, 1.0, 0.24); L(19, 0.2, 0.55, 0.9, 0.2); L(19, 0.5, 0.5, 1.2, 0.36, 1); L(20, 0.35, 0.55, 1.2, 0.36, 1); L(20, 0.6, 0.55, 1.2, 0.16); L(20, 1, 0.3, 1.5, 0.14);

v2.pret = () => {
  relie(TOURS); PAGES.forEach((p) => p.plis.forEach((q) => { if (!q.parent) p.C.add(q); }));
  // au temps 8, le regard accompagne le bob
  v2.cam = (t) => { const k = tr(t, CAMK), p = V3(k[0], k[1], k[2]), c = V3(k[3], k[4], k[5]), w = v2.bob ? sm(fr(8, 0.08), fr(8, 0.25), t) * (1 - sm(fr(8, 0.85), fr(8, 1.05), t)) : 0; let net = k[8]; if (w > 0) { c.x += w * 0.7 * (v2.bob.x - c.x); c.z += w * 0.5 * (v2.bob.z - c.z); p.x += w * 0.35 * (v2.bob.x - p.x); net = lerp(net, p.distanceTo(V3(v2.bob.x, 0.3, v2.bob.z)), w); }
    // au temps 15, il suit la tête du chemin doré
    const q = v2.tip ? sm(fr(15, 0.06), fr(15, 0.16), t) * (1 - sm(fr(15, 0.74), fr(15, 0.86), t)) : 0; if (q > 0) { c.lerp(v2.tip, 0.62 * q); p.x += 0.55 * q * v2.tip.x; p.z += 0.4 * q * v2.tip.z; net = lerp(net, p.distanceTo(v2.tip), q); } return { p, c, fov: k[6], ouv: k[7], net }; };
  const cs = LUM.dome.color.clone(), cc = LUM.cle.color.clone(); v2.monde = (t) => { const l = tr(t, LUMK), clac = livre.clac, d = t - clac, ho = d > 0 ? 0.55 * sm(0, 0.12, d) + [0.62, 0.74, 0.86].reduce((a, x) => a + 0.95 * Math.exp(-(((t - fr(20, x)) / 0.16) ** 2)), 0) : 0; posesalon(t, 1 + ho); if (v2.ombre && (t < fr(15) || t > fr(16, 0.2))) v2.ombre.visible = false;
    // la couverture : un reflet glisse sur l'or, puis elle bâille et la lumière s'échappe
    const re = cl((t - fr(1, 0.9)) / (fr(2, 0.6) - fr(1, 0.9))), fu = sm(fr(2, 0.4), fr(2, 0.8), t) * (1 - sm(fr(2, 0.96), fr(3, 0.06), t)); REFLET.position.set(lerp(-0.5, LW + 0.5, re), 0.34, lerp(0.5, -0.5, re)); REFLET.intensity = 1.5 * Math.sin(PI * re); FUITE.l.intensity = 1.5 * fu; FUITE.visible = fu > 0.002; FUITE.g.forEach((q, i) => { const v = fu * (1.05 + 0.15 * Math.sin(t * 6 + i * 2)); q.material.color.setRGB(v, v * 0.58, v * 0.17); }); FUITE.p.tick(t, fu); const or = sm(fr(19, 0.4), fr(19, 0.5), t) * (1 - livre.ferme(t)); LUM.dome.color.copy(cs).lerp(col(1, 0.78, 0.45), or); livre.position.y = d > 0 ? 0.035 * Math.exp(-d * 9) * Math.sin(d * 34) : 0; if (COUVG) { const e = d > 0 ? 0.35 + 0.9 * Math.exp(-d * 2.2) : 0; const m = COUVG.lu || (COUVG.lu = COUVG.et.material[0] = COUVG.et.material[0].clone()); m.emissive = OR; m.emissiveIntensity = e * 2.2; COUVG.gl.material.color.setRGB(e, e * 0.72, e * 0.28); } LUM.cle.intensity = l[0]; LUM.feu.intensity *= l[1]; LUM.dome.intensity = l[2]; v2.expo = l[3]; livre.position.x = -(LW / 2) * (1 - tour(TOURS[0], t) * (1 - livre.ferme(t))); if (COUVG) COUVG.et.rotation.z = 0.1 * Math.sin(t * 1.5); };
  TOURS[0].avant = (t) => (t < fr(3) ? 0.024 * sm(fr(2, 0.38), fr(2, 0.66), t) * (1 + 0.12 * Math.sin(t * 9) * sm(fr(2, 0.5), fr(2, 0.6), t)) : 0);
  const REFLET = new T.PointLight(col(1, 0.86, 0.6), 0, 2.4, 1.5); livre.add(REFLET); const FUITE = new T.Group(); livre.add(FUITE); FUITE.l = new T.PointLight(col(1, 0.66, 0.26), 0, 3.2, 1.4); FUITE.l.position.set(LW * 0.96, 0.05, 0.3); FUITE.add(FUITE.l); softGlow(col(1, 1, 1), 1, 0); FUITE.g = [[LW + 0.03, -0.012, 0, 1.5, 3.6], [LW * 0.62, -0.012, LH / 2 + 0.02, 2.4, 0.9]].map(([x, y, z, w, h]) => { const g = new T.Mesh(new T.PlaneGeometry(w, h).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: SOFT, color: col(0, 0, 0), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); g.position.set(x, y, z); FUITE.add(g); return g; }); FUITE.p = confettis(70, [1.5, 1.1, 2.4], { seed: 5, mat: pap(hex('#ffd873'), { metal: 1 }), r: 0.012, v: -0.7 }); FUITE.p.position.x = LW * 0.8; FUITE.add(FUITE.p);
  COUVG.gl = softGlow(col(1, 0.72, 0.28), 1.5, 0); COUVG.gl.position.set((LW + 0.06) / 2, 0.12, -0.56); COUVG.add(COUVG.gl);
  v2.blanc = (t) => 0.06 * Math.exp(-(((t - fr(19, 0.41)) / 0.12) ** 2)); v2.fondu = (t) => Math.min(1, t / 0.8, Math.max(0, (DUREE - 0.12 - t) / 0.42)); window.povReady = true; };
