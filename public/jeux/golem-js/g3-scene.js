// La nuit du Golem · le décor et tout ce qui bouge : la cour du fort la nuit, sous l'aurore, le Golem du film, Flocon,
// les braseros, la tablée, les annonces dorées au sol, les ondes, les glaçons, les cailloux grognons, les flammes.
// Rien ne décide ici : on recopie à chaque image l'état de la partie (g2-sim.js).
const Monde = (() => {
  const S = GolemSim, Cg = S.C, TAU = Math.PI * 2;
  // ---------- textures dessinées une fois
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
  // fissures dorées : un cercle et des éclairs qui partent du centre (annonce d'un poing, d'un piétinement)
  const CRACKS = canvasTex(512, 512, (g, w) => { const R0 = rng(5), c = w / 2; g.translate(c, c); g.lineCap = 'round'; g.lineJoin = 'round';
    for (let k = 0; k < 2; k++) { g.strokeStyle = k ? 'rgba(255,236,190,1)' : 'rgba(255,170,60,0.55)'; g.lineWidth = k ? 3 : 9;
      g.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, r = 236 + 6 * Math.sin(a * 11) + 4 * Math.sin(a * 23); i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke();
      for (let b = 0; b < 14; b++) { const R1 = rng(100 + b); let a = b / 14 * TAU + R1() * 0.3, r = 30 + R1() * 40, x = Math.cos(a) * r, y = Math.sin(a) * r; g.beginPath(); g.moveTo(x, y);
        while (r < 236) { a += (R1() - 0.5) * 0.35; r += 18 + R1() * 22; x = Math.cos(a) * Math.min(r, 236); y = Math.sin(a) * Math.min(r, 236); g.lineTo(x, y); } g.stroke(); } } });
  const SHADOW = canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
  const SPRAY = canvasTex(512, 64, (g, w, h) => { const R0 = rng(9); for (let i = 0; i < 2600; i++) { const x = R0() * w, y = h * (0.5 + 0.5 * (R0() - 0.5) * (R0() + 0.3)), r = 0.6 + R0() * 2.4; g.fillStyle = `rgba(255,255,255,${0.15 + R0() * 0.5})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } SPRAY_DONE = 1; });
  var SPRAY_DONE; SPRAY.wrapS = T.RepeatWrapping;
  const FLAME = canvasTex(64, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * 0.72, 2, w / 2, h * 0.62, h * 0.55); gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(0.25, 'rgba(255,190,80,0.95)'); gr.addColorStop(0.6, 'rgba(255,90,20,0.45)'); gr.addColorStop(1, 'rgba(120,20,0,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, 2); g.bezierCurveTo(w * 0.92, h * 0.45, w * 0.95, h * 0.95, w / 2, h - 2); g.bezierCurveTo(w * 0.05, h * 0.95, w * 0.08, h * 0.45, w / 2, 2); g.fill(); });
  const ZZ = canvasTex(64, 64, (g) => { g.fillStyle = '#dff1ff'; g.font = '700 52px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('z', 32, 34); });
  const add = (o) => { scene.add(o); return o; };
  const decalMat = (map, color, opacity = 1, additive = true) => new T.MeshBasicMaterial({ map, color, transparent: true, opacity, depthWrite: false, blending: additive ? T.AdditiveBlending : T.NormalBlending, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const flatPlane = (size) => { const g = new T.PlaneGeometry(size, size); g.rotateX(-Math.PI / 2); return g; };
  function pool(make) { const list = []; return { get(i) { while (list.length <= i) list.push(make()); return list[i]; }, hideFrom(n) { for (let i = n; i < list.length; i++) list[i].visible = false; }, list }; }

  function boxy(w, h, d, seed, k = 0.2, fin = 9) { const g = weld(new T.IcosahedronGeometry(1, fin)), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 9, r = 1 / Math.pow(Math.pow(Math.abs(x), q) + Math.pow(Math.abs(y), q) + Math.pow(Math.abs(z), q), 1 / q); p.setXYZ(i, x * r * w / 2, y * r * h / 2, z * r * d / 2); }
    g.computeVertexNormals(); return chisel(g, k, 1.1, seed); }
  // un chapeau de neige : la peau du bloc lui-même, gonflée sur le dessus et rentrée dans la glace plus bas (jamais de trou)
  function snowCap(bloc, h, seed) { const g = bloc.clone(), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), up = Math.max(0, n.getY(i)), k = sm(0.10, 0.40, y / h + 0.34 * (fbm(x * 1.7 + seed, z * 1.7 + y * 0.6 + 20, 3) - 0.5)), o = lerp(-0.14, 0.05 + 0.09 * up, k); p.setXYZ(i, x + n.getX(i) * o, y + n.getY(i) * o + 0.03 * k, z + n.getZ(i) * o); }
    g.computeVertexNormals(); return g; }
  function build(L, Q) {
    const W = {};
    // ---------- ciel, brume, lune, sol
    W.sky = makeSky({ au: 0.95, braise: 0.55, lum: 1.0 });
    scene.fog = new T.FogExp2(col(0.03, 0.055, 0.1), 0.011);
    W.moon = moon([-18, 26, -22], 1.12, { size: 21, amb: 0.26, bias: -0.00015, color: col(0.55, 0.68, 1.0) }); W.moon.shadow.mapSize.set(Q.shadow, Q.shadow); W.moon.target.position.set(0, 0, 0);
    const hf = (x, z) => { const r = Math.hypot(x, z); const inner = 0.04 * fbm(x * 0.4, z * 0.4, 3) - 0.02, outer = 1.6 * fbm(x * 0.05 + 3, z * 0.05, 4) + 0.6 * sm(19, 40, r) * fbm(x * 0.02, z * 0.02, 3) * 6;
      return lerp(inner, outer, sm(18.6, 22, r)); };
    W.ground = terrain(220, 150, hf, snowMat(48, { color: col(0.62, 0.7, 0.86) }));
    mountains({ r: 360, h: 70, seed: 7 });
    const fl = [], rd = rng(21); for (let i = 0; i < 160; i++) { const a = rd() * TAU, r = 26 + rd() * 70, x = Math.cos(a) * r, z = Math.sin(a) * r; fl.push([x, groundY(x, z), z, 3 + rd() * 6]); } forest(fl, 38);
    // ---------- le fort : remparts de glace taillée en anneau, et ses flèches aux fenêtres allumées
    // la même glace sombre que le Golem (fêlures bleues, liseré froid), sans sa lueur ; en qualité basse, une glace plus simple
    const rockIce = (rough) => { if (Q.mobile) return iceMat(1, { color: col(0.04, 0.09, 0.16), rough, env: 1.0 }); const m = iceGolemMat({}, { rough, cc: 0.5, ccr: 0.3 }); m.transmission = 0; m.color.setRGB(0.03, 0.07, 0.13); return m; };
    const iceW = rockIce(0.22), iceS = rockIce(0.16), capM = snowMat(4, { color: col(0.66, 0.74, 0.9) });
    const wallG = [], capG = []; const R1 = rng(33);
    // le rempart : deux rangs de blocs taillés, décalés, coiffés de neige ; un merlon sur deux
    for (let row = 0; row < 2; row++) for (let i = 0; i < 38; i++) { const a = (i + row * 0.5) / 38 * TAU, r = 18.9 + R1() * 0.25, w = 3.0 + R1() * 0.4, h = 1.35 + R1() * 0.3, d = 1.5, y = row * 1.3 + h / 2 - 0.1;
      if (row === 1 && i % 2) continue; const gg = boxy(w, h, d, 50 + i + row * 40, 0.22, 6), cg = snowCap(gg, h, 7 + i), tour = -a + Math.PI / 2 + (R1() - 0.5) * 0.06; gg.rotateY(tour); gg.translate(Math.cos(a) * r, y, Math.sin(a) * r); wallG.push(gg);
      cg.rotateY(tour); cg.translate(Math.cos(a) * r, y, Math.sin(a) * r); capG.push(cg); }
    W.wall = add(new T.Mesh(mergeG(wallG), iceW)); W.wall.castShadow = true; W.wall.receiveShadow = true;
    W.caps = add(new T.Mesh(mergeG(capG), capM)); W.caps.receiveShadow = true;
    const spires = []; const winGlows = [];
    for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * TAU + 0.12, r = 21 + R1() * 2.5, h = 9 + R1() * 9, w = 1.6 + R1() * 1.2;
      const gg = chisel(loft([{ y: -1, rx: w * 1.3 }, { y: h * 0.2, rx: w }, { y: h * 0.55, rx: w * 0.7 }, { y: h * 0.85, rx: w * 0.3 }, { y: h, rx: 0.04 }], { n: 28, m: 36, shape: (q) => 1 + 0.18 * Math.sin(q * 3 + i) * Math.cos(q * 5) }), 0.5, 0.35, 90 + i);
      gg.translate(Math.cos(a) * r, groundY(Math.cos(a) * r, Math.sin(a) * r) - 0.3, Math.sin(a) * r); spires.push(gg);
      for (let k = 0; k < 2; k++) { const wg = glow(col(1, 0.66, 0.3), 1.4, 1.6); wg.position.set(Math.cos(a) * (r - w * 0.7), h * (0.25 + 0.25 * k) + 1, Math.sin(a) * (r - w * 0.7)); add(wg); winGlows.push(wg); } }
    W.spires = add(new T.Mesh(mergeG(spires), iceS)); W.spires.castShadow = true;
    // ---------- les blocs de glace (abris contre le vent)
    W.blocks = L.blocks.map((b, i) => { const mt = iceS.clone(); mt.onBeforeCompile = iceS.onBeforeCompile; mt.transparent = true; const geo = boxy(b.r * 2.1, b.h, b.r * 1.8, 7 + i, 0.3, 14), m = add(new T.Mesh(geo, mt)); m.fade = 1; m.src = b; m.position.set(b.x, b.h * 0.46, b.z); m.rotation.y = b.rot; m.castShadow = m.receiveShadow = true;
      const cap = new T.Mesh(snowCap(geo, b.h, 30 + i), capM); cap.receiveShadow = true; m.add(cap); return m; });
    // ---------- la tablée (au nord) : nappe rouge, bancs, assiettes ; huit places pour les lanternes ; la grande chaise vide au bout
    const Tb = L.table, tab = new T.Group(); tab.position.set(Tb.x, 0, Tb.z); add(tab);
    const wood = matte(col(0.22, 0.12, 0.06), 0.7), cloth = matte(col(0.42, 0.05, 0.05), 0.85);
    const top = new T.Mesh(new T.BoxGeometry(Tb.hx * 2, 0.08, Tb.hz * 2), cloth); top.position.y = 0.62; top.castShadow = top.receiveShadow = true; tab.add(top);
    const drape = new T.Mesh(new T.BoxGeometry(Tb.hx * 2 + 0.04, 0.34, Tb.hz * 2 + 0.04), cloth); drape.position.y = 0.46; tab.add(drape);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const leg = new T.Mesh(new T.BoxGeometry(0.08, 0.6, 0.08), wood); leg.position.set(sx * (Tb.hx - 0.2), 0.3, sz * (Tb.hz - 0.15)); tab.add(leg); }
    for (const sz of [-1, 1]) { const b = new T.Mesh(new T.BoxGeometry(Tb.hx * 1.9, 0.06, 0.32), wood); b.position.set(0, 0.36, sz * (Tb.hz + 0.45)); b.castShadow = true; tab.add(b); }
    const plate = new T.MeshStandardMaterial({ color: col(0.85, 0.86, 0.9), roughness: 0.3 });
    for (let i = 0; i < 8; i++) for (const sz of [-1, 1]) { const p = new T.Mesh(new T.CylinderGeometry(0.11, 0.09, 0.02, 16), plate); p.position.set(-Tb.hx + 0.45 + i * (Tb.hx * 2 - 0.9) / 7, 0.67, sz * 0.42); tab.add(p); }
    W.chair = new T.Group(); const boisC = wood.clone(); boisC.transparent = true; W.chair.bois = boisC; W.chair.fade = 1; const ch = new T.Mesh(boxy(2.2, 0.5, 2.0, 71, 0.05), boisC); ch.position.y = 1.2; W.chair.add(ch); const back = new T.Mesh(boxy(2.2, 3.2, 0.34, 72, 0.05), boisC); back.position.set(0, 2.9, -0.9); W.chair.add(back);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const leg = new T.Mesh(boxy(0.24, 1.3, 0.24, 73, 0.02), boisC); leg.position.set(sx * 0.95, 0.6, sz * 0.85); W.chair.add(leg); }
    W.chair.traverse((o) => { o.castShadow = true; }); W.chair.position.set(Tb.x + Tb.hx + 2.6, 0, Tb.z); W.chair.rotation.y = -Math.PI / 2; add(W.chair);
    W.slots = []; for (let i = 0; i < Cg.LANTERNS; i++) W.slots.push(new T.Vector3(Tb.x - Tb.hx + 0.4 + i * (Tb.hx * 2 - 0.8) / (Cg.LANTERNS - 1), 0.66, Tb.z));
    // une lanterne : cage sombre, vitres qui luisent, halo
    const lanternMat = matte(col(0.08, 0.06, 0.05), 0.5), paneMat = new T.MeshStandardMaterial({ color: col(1, 0.7, 0.3), emissive: col(1, 0.55, 0.2), emissiveIntensity: 3.5, roughness: 0.4 });
    W.makeLantern = () => { const g = new T.Group(); const body = new T.Mesh(new T.BoxGeometry(0.2, 0.26, 0.2), paneMat); body.position.y = 0.17; g.add(body);
      const capT = new T.Mesh(new T.ConeGeometry(0.17, 0.12, 4), lanternMat); capT.position.y = 0.36; capT.rotation.y = Math.PI / 4; g.add(capT); const base = new T.Mesh(new T.BoxGeometry(0.24, 0.04, 0.24), lanternMat); base.position.y = 0.02; g.add(base);
      const ring = new T.Mesh(new T.TorusGeometry(0.05, 0.012, 6, 12), lanternMat); ring.position.y = 0.46; g.add(ring); g.traverse((o) => { o.castShadow = true; });
      const gl = glow(col(1, 0.62, 0.28), 1.5, 1.4); gl.position.y = 0.2; g.add(gl); g.gl = gl; return g; };
    W.placed = []; W.lantGround = W.makeLantern(); add(W.lantGround); W.lantCarry = W.makeLantern(); add(W.lantCarry);
    W.lantBeacon = glow(col(1, 0.7, 0.3), 5, 0.9); add(W.lantBeacon);
    W.tableLight = new T.PointLight(col(1, 0.62, 0.3), 0, 14, 2); W.tableLight.position.set(Tb.x, 2.2, Tb.z + 0.6); add(W.tableLight);
    // ---------- les braseros : vasque de pierre sur un fût, bûches ; éteints, ils sont froids et givrés
    const stone = matte(col(0.2, 0.2, 0.22), 0.8), logM = matte(col(0.18, 0.1, 0.05), 0.9);
    W.braz = L.braz.map((b, i) => { const g = new T.Group(); g.position.set(b.x, 0, b.z); add(g);
      const prof = [[0.34, 0], [0.46, 0.1], [0.3, 0.26], [0.24, 0.95], [0.42, 1.08], [0.78, 1.28], [0.86, 1.5], [0.78, 1.53], [0.68, 1.34], [0.05, 1.26]].map(([x, y]) => new T.Vector3(x, y, 0)); const lisse = new T.CatmullRomCurve3(prof, false, 'centripetal').getPoints(40).map((v) => new T.Vector2(Math.max(0.001, v.x), v.y));
      const stoneI = stone.clone(); stoneI.transparent = true; const bowl = new T.Mesh(new T.LatheGeometry(lisse, 56), stoneI); bowl.castShadow = bowl.receiveShadow = true; g.add(bowl);
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4, lg = new T.Mesh(new T.CylinderGeometry(0.065, 0.085, 0.82, 14), logM); lg.position.set(Math.cos(a) * 0.2, 1.62, Math.sin(a) * 0.2); lg.rotation.order = 'YXZ'; lg.rotation.set(0, -a, 0.62); lg.castShadow = true; g.add(lg); }
      const fl = []; for (let k = 0; k < 5; k++) { const s = new T.Sprite(new T.SpriteMaterial({ map: FLAME, color: col(1.7, 0.86, 0.34), blending: T.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })); s.position.set((k - 2) * 0.12, 1.8, 0); s.scale.set(0.6, 1.1, 1); g.add(s); fl.push(s); }
      const gl = softGlow(col(1, 0.55, 0.2), 6, 1.2); gl.position.y = 1.8; g.add(gl);
      const ember = glow(col(1, 0.35, 0.08), 1.2, 1.0); ember.position.y = 1.45; g.add(ember);
      const ring = new T.Mesh(flatPlane(3.6), decalMat(CRACKS, col(1, 0.65, 0.25), 0)); ring.position.y = 0.03; g.add(ring);
      const light = new T.PointLight(col(1, 0.47, 0.15), 0, 14, 1.7); light.position.y = 2.7; if (Q.brazShadow && i === 0) { light.castShadow = true; light.shadow.mapSize.set(512, 512); } g.add(light);
      const frost = glow(col(0.4, 0.7, 1.0), 1.4, 0.5); frost.position.y = 1.5; g.add(frost);
      return { g, fl, gl, ember, ring, light, frost, k: 0, bowl, fade: 1, src: b }; });
    // ---------- le Golem du film, à l'échelle de la cour
    W.golem = golem(); W.golem.scale.setScalar(0.75); add(W.golem);
    W.golemShadow = new T.Mesh(flatPlane(12), decalMat(SHADOW, col(1, 1, 1), 0.5, false)); W.golemShadow.position.y = 0.02; add(W.golemShadow);
    W.core = col(1, 0.52, 0.16);
    // les six fissures : leur place sur le corps, trouvée en lançant un rayon vers le Golem à genoux (pose de référence)
    W.cracks = []; { W.golem.position.set(0, -1.65, 0); W.golem.rotation.set(0, 0, 0); W.golem.torso.rotation.x = 0.28; W.golem.updateMatrixWorld(true);
      const ray = new T.Raycaster(), meshes = []; W.golem.traverse((o) => { if (o.isMesh) meshes.push(o); });
      L.cracks.forEach((c, i) => { const a = c.a, y = Math.min(5.2, c.y); const o = new T.Vector3(Math.cos(a) * 14, y, Math.sin(a) * 14), d = new T.Vector3(-Math.cos(a), 0, -Math.sin(a)); ray.set(o, d); const hit = ray.intersectObjects(meshes, false)[0];
        const pw = hit ? hit.point.clone().addScaledVector(d, -0.15) : new T.Vector3(Math.cos(a) * 3.6, y, Math.sin(a) * 3.6); const local = W.golem.worldToLocal(pw.clone());
        const m = glow(col(0.4, 0.7, 1.2), 1.6, 0.9); m.position.copy(local); m.scale.setScalar(1.6 / 0.75); W.golem.add(m); const ring = glow(col(1, 0.7, 0.3), 3.4, 0); ring.position.copy(local); ring.scale.setScalar(3.4 / 0.75); W.golem.add(ring); W.cracks.push({ m, ring, local }); }); }
    // ---------- Flocon, le manchot du film (bonnet turquoise, écharpe moutarde)
    W.p = penguin({ h: 0.73 }); add(W.p); W.pShadow = new T.Mesh(flatPlane(1.1), decalMat(SHADOW, col(1, 1, 1), 0.6, false)); W.pShadow.position.y = 0.025; add(W.pShadow);
    W.pFlame = new T.Sprite(new T.SpriteMaterial({ map: FLAME, color: col(1.8, 1.2, 0.7), blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); W.pFlame.scale.set(0.22, 0.4, 1); add(W.pFlame);
    W.pFlameGl = glow(col(1, 0.55, 0.2), 1.6, 1.3); add(W.pFlameGl); W.pLight = new T.PointLight(col(1, 0.6, 0.3), 0, 6, 2); add(W.pLight);
    W.ringLight = add(new T.Mesh(new T.RingGeometry(0.55, 0.68, 40).rotateX(-Math.PI / 2), decalMat(null, col(1, 0.75, 0.35), 0))); W.ringLight.position.y = 0.04;
    // ---------- ce qui apparaît et disparaît
    W.fists = pool(() => { const m = add(new T.Mesh(flatPlane(2), decalMat(CRACKS, col(1, 0.6, 0.2), 0))); m.position.y = 0.05; return m; });
    W.waves = pool(() => { const m = add(new T.Mesh(new T.RingGeometry(0.88, 1.0, 96, 1).rotateX(-Math.PI / 2), decalMat(SPRAY, col(0.85, 0.95, 1.2), 0.9))); m.position.y = 0.12; return m; });
    W.iceShadow = pool(() => { const m = add(new T.Mesh(flatPlane(2), decalMat(SHADOW, col(1, 1, 1), 0, false))); m.position.y = 0.04; return m; });
    const icicleG = new T.ConeGeometry(0.22, 1.5, 7); icicleG.rotateX(Math.PI); const icicleM = iceMat(1, { color: col(0.4, 0.6, 0.8), rough: 0.1, env: 2.4 });
    W.icicles = pool(() => { const m = add(new T.Mesh(icicleG, icicleM)); m.castShadow = true; return m; });
    const pebMat = matte(col(0.12, 0.16, 0.22), 0.6);
    W.pebs = pool(() => { const g = new T.Group(); const body = new T.Mesh(lump(0.48, 3, 0.25, 2.0, 3, [1, 0.8, 1]), pebMat); body.castShadow = true; g.add(body);
      g.eyes = [-1, 1].map((s) => { const e = glow(col(0.45, 0.8, 1.6), 0.22, 1.4); e.position.set(s * 0.15, 0.12, 0.42); g.add(e); return e; });
      g.z = new T.Sprite(new T.SpriteMaterial({ map: ZZ, transparent: true, depthWrite: false })); g.z.scale.setScalar(0.45); g.z.position.y = 0.9; g.add(g.z); add(g); return g; });
    W.sweeps = pool(() => { const m = add(new T.Mesh(new T.RingGeometry(1, 2, 48, 1, 0, 1).rotateX(-Math.PI / 2), decalMat(CRACKS, col(1, 0.6, 0.2), 0))); m.position.y = 0.06; return m; });
    W.sweepWall = pool(() => { const m = add(new T.Mesh(new T.PlaneGeometry(1, 1.6), decalMat(SPRAY, col(0.9, 0.97, 1.2), 0.9))); return m; });
    const ballG = new T.SphereGeometry(0.13, 10, 8), ballM = matte(col(0.95, 0.97, 1), 0.6);
    W.balls = pool(() => add(new T.Mesh(ballG, ballM)));
    W.flames = pool(() => { const g = new T.Group(); const f = new T.Sprite(new T.SpriteMaterial({ map: FLAME, color: col(2, 1.3, 0.7), blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); f.scale.set(0.35, 0.6, 1); g.add(f); const gl = glow(col(1, 0.55, 0.2), 2.2, 1.6); g.add(gl); add(g); return g; });
    // ---------- particules (neige soulevée, étincelles, éclats) : un seul nuage de points
    const NP = Q.particles, pp = new Float32Array(NP * 3), pc = new Float32Array(NP * 3), pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); pg.setAttribute('color', new T.BufferAttribute(pc, 3));
    W.parts = { n: NP, pp, pc, pg, list: [], obj: add(new T.Points(pg, new T.PointsMaterial({ map: GLOW, size: 0.22, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }))) }; W.parts.obj.frustumCulled = false;
    W.snow = snowfall(Q.snow, [40, 22, 40], { size: 0.08 });
    W.streaks = snowfall(Q.mobile ? 0 : 500, [36, 10, 36], { size: 0.06, op: 0 }); W.streaks.material.opacity = 0;
    W.t = 0; W.shake = 0; W.L = L; W.Q = Q;
    // un exemplaire de chaque chose qui apparaîtra : la page les dessine une fois derrière l'écran titre (sinon, à-coup en pleine partie)
    W.pools = [W.fists, W.waves, W.iceShadow, W.icicles, W.pebs, W.sweeps, W.sweepWall, W.balls, W.flames]; W.pools.forEach((q) => { q.get(0); q.hideFrom(0); });
    return W;
  }
  // ---------- particules
  function burst(W, x, y, z, n, colr, o = {}) { const P = W.parts; for (let i = 0; i < n && P.list.length < P.n; i++) { const a = Math.random() * TAU, v = (o.v || 4) * (0.3 + Math.random() * 0.7);
      P.list.push({ x, y, z, vx: Math.cos(a) * v, vy: (o.up ?? 3) * (0.4 + Math.random()), vz: Math.sin(a) * v, g: o.g ?? 9, t: 0, life: (o.life || 0.9) * (0.6 + Math.random() * 0.6), c: colr }); } }
  function tickParts(W, dt) { const P = W.parts; let k = 0; P.list = P.list.filter((q) => (q.t += dt) < q.life);
    for (const q of P.list) { q.vy -= q.g * dt; q.x += q.vx * dt; q.y = Math.max(0.03, q.y + q.vy * dt); q.z += q.vz * dt; const f = 1 - q.t / q.life; P.pp.set([q.x, q.y, q.z], k * 3); P.pc.set([q.c[0] * f, q.c[1] * f, q.c[2] * f], k * 3); k++; }
    for (; k < P.n; k++) { P.pp[k * 3 + 1] = -99; } P.pg.attributes.position.needsUpdate = true; P.pg.attributes.color.needsUpdate = true; }
  // ---------- les événements de la partie : éclats, poussière, sons (le son est branché par g4)
  function onEvent(W, s, e) {
    const SNOWC = [0.8, 0.9, 1.1], GOLDC = [1.6, 1.0, 0.4];
    if (e.type === 'fist') { burst(W, e.x, 0.3, e.z, 60, SNOWC, { v: 6, up: 5 }); W.shake = Math.max(W.shake, 0.55); }
    else if (e.type === 'stomp') { burst(W, 0, 0.3, 0, 80, SNOWC, { v: 9, up: 4 }); W.shake = Math.max(W.shake, 0.8); }
    else if (e.type === 'ice') burst(W, e.x, 0.2, e.z, 24, [0.7, 0.9, 1.3], { v: 3, up: 3, life: 0.6 });
    else if (e.type === 'hit') { burst(W, e.x, 0.5, e.z, 30, [1.2, 1.3, 1.5], { v: 3, up: 3 }); W.shake = Math.max(W.shake, 0.35); }
    else if (e.type === 'brazLit') { const b = W.L.braz[e.i]; burst(W, b.x, 1.4, b.z, 90, GOLDC, { v: 3, up: 6, g: 3, life: 1.6 }); }
    else if (e.type === 'place') { const v = W.slots[e.slot]; burst(W, v.x, 0.9, v.z, 40, GOLDC, { v: 2, up: 3, g: 2, life: 1.2 }); }
    else if (e.type === 'crackLit') { const c = W.cracks[e.i].m.getWorldPosition(new T.Vector3()); burst(W, c.x, c.y, c.z, 120, GOLDC, { v: 5, up: 3, g: 2, life: 1.6 }); }
    else if (e.type === 'sleep') burst(W, e.x, 0.6, e.z, 16, SNOWC, { v: 2, up: 2, life: 0.7 });
    else if (e.type === 'drop') burst(W, e.x, 0.4, e.z, 20, GOLDC, { v: 2, up: 2, life: 0.8 });
    else if (e.type === 'cold') burst(W, e.x, 0.5, e.z, 40, [0.6, 0.85, 1.4], { v: 2, up: 4, g: 4, life: 1.4 });
    else if (e.type === 'win') W.shake = 0.3;
  }
  // ---------- une image
  function sync(W, s, dt, alpha = 1) {
    W.t += dt; const t = W.t, p = s.p, g = s.g, L = W.L, Q = W.Q;
    W.sky.uniforms.t.value = t;
    const act = S.actNum(s), lit = s.braz.filter((b) => b.lit).length, warmK = s.phase === 'fin' ? 1 : (lit / 4) * 0.6 + (s.lant.placed / Cg.LANTERNS) * 0.25 + (s.cracks.i / Cg.CRACKS) * 0.15;
    W.warmK = warmK;
    // ----- le Golem
    const G = W.golem, kneel = g.kneel, sitK = s.phase === 'fin' ? sm(3.2, 7.5, s.phaseT) : 0;
    let yaw = Math.PI / 2 - g.face; if (s.phase === 'acte3' || s.phase === 'trans2' || s.phase === 'fin') yaw = -g.rot;
    if (s.phase === 'trans2' && s.phaseT < 0.05) W.rotRef = null;
    G.rotation.y = yaw; G.position.set(0, -1.65 * kneel + 0.0, 0);
    // la fin : d'abord il se tourne vers la caméra (on voit ses yeux devenir dorés), puis il marche vers la tablée
    if (s.phase === 'fin') { if (s.phaseT < 0.1 || W.yaw0 === undefined) W.yaw0 = yaw; const vise = Math.atan2(cam.position.x, cam.position.z), d = Math.atan2(Math.sin(vise - W.yaw0), Math.cos(vise - W.yaw0)); yaw = W.yaw0 + d * sm(0.2, 2.4, s.phaseT); G.rotation.y = yaw; }
    W.chair.scale.setScalar(s.phase === 'fin' ? 1 + 0.6 * sm(0, 2.6, s.phaseT) : 1);
    if (sitK > 0) { const Tb = L.table, cx = Tb.x + Tb.hx + 2.6, cz = Tb.z; const tr = Math.atan2(Math.sin(-Math.PI / 2 - yaw), Math.cos(-Math.PI / 2 - yaw)); G.position.set(lerp(0, cx - 0.6, sitK), lerp(-1.65, -1.2, sitK), lerp(0, cz, sitK)); G.rotation.y = yaw + tr * sm(0, 0.7, sitK); }
    const br = Math.sin(g.breath * TAU - 1.2);
    let armL = 0, armR = 0, torsoX = 0.16 + 0.12 * kneel, headX = 0.3;
    for (const f of s.fists) { const k = f.t > 0 ? 1 - f.t / f.T : 1 + f.t * 2.2; const up = f.t > 0 ? -1.8 * sm(0, 0.8, k) : -1.8 * (1 - sm(0, 0.2, -f.t)) + 0.5 * sm(0, 0.3, -f.t);
      if (f.stomp) { armL = armR = up; torsoX -= 0.15 * Math.min(1, k); } else if (f.side > 0) armL = up; else armR = up; }
    for (const w of s.sweeps) { const k = w.t > 0 ? 1 - w.t / w.T : 1; if (w.dir > 0) armR = -1.2 * k; else armL = -1.2 * k; }
    if (g.roar > 0) { headX = 0.1 - 0.25 * Math.sin(Math.min(1, g.roar) * Math.PI); torsoX -= 0.1 * Math.min(1, g.roar); }
    G.torso.rotation.x = lerp(torsoX + 0.012 * br, 0.05, sitK); G.torso.scale.set(1, 1 + 0.008 * br, 1);
    G.head.rotation.set(lerp(headX, -0.2, sitK), 0.62 * sm(0.75, 1, sitK), 0); G.arms[0].rotation.x = armL * (1 - sitK); G.arms[1].rotation.x = armR * (1 - sitK);
    const ey = g.eyes; G.eyes.forEach((e) => e.material.color.setRGB(lerp(0.15, 1.7, ey), lerp(0.45, 1.05, ey), lerp(1.4, 0.3, ey)));
    // la lueur du cœur : faible et bleue au début, elle grandit avec chaque brasero, lanterne, fissure ; elle bat ; à l'acte 3, elle s'enfle quand il inspire
    const inhale = s.phase === 'acte3' ? Math.exp(-Math.pow((g.breath - (Cg.WIN0 + Cg.WIN1) / 2) / 0.12, 2)) : 0, hb = (t * 0.7) % 1, beat = Math.exp(-Math.pow((hb - 0.15) / 0.09, 2)) + 0.6 * Math.exp(-Math.pow((hb - 0.42) / 0.1, 2));
    W.core.setRGB(1.0, 0.52, 0.16).multiplyScalar((0.18 + 0.7 * warmK + 0.9 * inhale + 0.6 * g.hitFlash) * (0.8 + 0.3 * beat));
    G.updateMatrixWorld(true); golemCore(G, W.core, lerp(1.8, 2.8, warmK + 0.3 * inhale), 0.3 + 0.7 * warmK + 0.5 * inhale);
    W.golemShadow.position.set(G.position.x, 0.02, G.position.z); W.golemShadow.scale.setScalar(1 + 0.15 * kneel);
    // les fissures : bleues et froides, la prochaine bat doucement et brille quand il inspire, les rallumées restent dorées
    W.cracks.forEach((c, i) => { const done = s.cracks.lit.includes(i), cur = s.phase === 'acte3' && i === s.cracks.i, vis = s.phase === 'acte3' || s.phase === 'trans2' || s.phase === 'fin';
      c.m.visible = vis; c.ring.visible = vis && (cur || done);
      if (done) { c.m.material.color.setRGB(1.8, 1.1, 0.4); c.ring.material.color.setRGB(0.6, 0.35, 0.12); }
      else if (cur) { const k = 0.4 + 0.6 * inhale + 0.15 * Math.sin(t * 6); c.m.material.color.setRGB(0.5 + 1.4 * inhale, 0.75 + 0.5 * inhale, 1.3 - 0.8 * inhale); c.ring.material.color.setRGB(1.2 * k, 0.75 * k, 0.3 * k); }
      else { c.m.material.color.setRGB(0.2, 0.36, 0.7); } });
    // ----- Flocon
    const P = W.p, mv = Math.hypot(p.vx, p.vz);
    P.position.set(p.x, groundY(p.x, p.z) + p.y, p.z); P.rotation.y = Math.PI / 2 - p.face;
    pengWalk(P, p.step * 1.6, Math.min(1, mv / 3) * (p.y > 0 ? 0.3 : 1));
    if (p.cold > 0) { P.rotation.z = Math.sin(t * 40) * 0.05; P.scale.setScalar(0.92); } else P.scale.setScalar(1);
    P.visible = !(p.inv > 0 && p.cold <= 0 && Math.floor(t * 14) % 2 === 0);
    W.pShadow.position.set(p.x, groundY(p.x, p.z) + 0.03, p.z); W.pShadow.scale.setScalar(1 - Math.min(0.5, p.y * 0.4));
    const head = new T.Vector3(p.x, P.position.y + 0.95, p.z);
    W.lantCarry.visible = p.carry >= 0; if (p.carry >= 0) { W.lantCarry.position.set(p.x, P.position.y + 0.82, p.z); W.lantCarry.rotation.z = Math.sin(t * 6) * 0.08 * Math.min(1, mv); }
    const fl = p.flame && s.phase === 'acte3'; W.pFlame.visible = W.pFlameGl.visible = fl; W.pLight.intensity = fl ? 2.2 + 0.4 * Math.sin(t * 23) : 0;
    if (fl) { const fx = p.x + Math.cos(p.face) * 0.28, fz = p.z + Math.sin(p.face) * 0.28; W.pFlame.position.set(fx, P.position.y + 0.72, fz); W.pFlameGl.position.copy(W.pFlame.position); W.pLight.position.copy(W.pFlame.position); }
    // anneau d'allumage autour de Flocon près d'un brasero
    W.ringLight.material.opacity = p.lightK >= 0 ? 0.9 : 0; if (p.lightK >= 0) { const b = L.braz[p.lightK], pr = s.braz[p.lightK].prog; W.ringLight.position.set(p.x, 0.05, p.z); W.ringLight.scale.setScalar(0.8 + pr); }
    // ----- braseros
    W.braz.forEach((B, i) => { const st = s.braz[i], on = st.lit, k = on ? 1 : st.prog * 0.4; B.k = lerp(B.k, k, Math.min(1, dt * 4));
      B.fl.forEach((f, j) => { f.visible = B.k > 0.02; const fk = B.k * (0.85 + 0.25 * Math.sin(t * (9 + j * 2.3) + j * 1.7)); const mil = 1 - Math.abs(j - 2) * 0.24, hf = (1.75 + 0.4 * Math.sin(t * 7 + j * 2.1)) * fk * mil; f.scale.set((0.72 + 0.1 * Math.sin(t * 6 + j)) * fk + 0.05, hf, 1); f.position.y = 1.38 + 0.44 * hf; f.position.x = (j - 2) * 0.17 + 0.05 * Math.sin(t * 5 + j); });
      B.gl.material.color.setRGB(1, 0.55, 0.2).multiplyScalar(1.2 * B.k * (0.9 + 0.1 * Math.sin(t * 11 + i))); B.ember.material.color.setRGB(1, 0.35, 0.08).multiplyScalar(0.3 + B.k);
      B.light.intensity = (Q.lights ? 3.0 : 0) * B.k * (0.85 + 0.15 * Math.sin(t * 13 + i * 2) * Math.sin(t * 7.3 + i)); B.frost.visible = !on;
      B.ring.material.opacity = (!on && s.phase === 'acte1') ? 0.25 + 0.2 * Math.sin(t * 3 + i) + st.prog * 0.6 : (s.phase === 'acte3' && on && !p.flame) ? 0.35 + 0.2 * Math.sin(t * 4) : 0; });
    // ----- lanternes
    const lg = s.lant.onGround; W.lantGround.visible = !!lg && s.phase === 'acte2'; W.lantBeacon.visible = W.lantGround.visible;
    if (lg) { W.lantGround.position.set(lg.x, groundY(lg.x, lg.z), lg.z); W.lantGround.rotation.y = t * 0.6; W.lantBeacon.position.set(lg.x, 0.5 + 0.15 * Math.sin(t * 3), lg.z); W.lantBeacon.material.color.setRGB(1, 0.7, 0.3).multiplyScalar(0.6 + 0.4 * Math.sin(t * 4)); }
    while (W.placed.length < s.lant.placed) { const l = W.makeLantern(); l.position.copy(W.slots[W.placed.length]); scene.add(l); W.placed.push(l); }
    W.tableLight.intensity = Q.lights ? 1.2 * Math.min(1, s.lant.placed / 3) + (s.phase === 'fin' ? 1.5 : 0) : 0;
    // ----- annonces au sol, ondes, glaçons, cailloux, balayages, projectiles
    let n = 0; for (const f of s.fists) { if (f.t <= 0) continue; const m = W.fists.get(n++), k = 1 - f.t / f.T; m.visible = true;
      if (f.stomp) { m.position.set(0, 0.05, 0); m.scale.setScalar(S.gR(s) * 2 + 3 + 2 * k); } else { m.position.set(f.x, groundY(f.x, f.z) + 0.05, f.z); m.scale.setScalar(f.r); }
      m.rotation.y = f.x * 3; m.material.opacity = (0.35 + 0.65 * k) * (0.75 + 0.25 * Math.sin(t * 30 * k)); } W.fists.hideFrom(n);
    n = 0; for (const w of s.waves) { const m = W.waves.get(n++); m.visible = true; m.position.set(w.x, 0.12, w.z); m.scale.setScalar(w.r + w.w * 0.5); m.material.opacity = 0.9 * (1 - sm(w.max - 3, w.max, w.r)); m.material.map.offset.x = -t * 0.4;
      if (Math.random() < dt * 30) { const a = Math.random() * TAU; burst(W, w.x + Math.cos(a) * w.r, 0.2, w.z + Math.sin(a) * w.r, 2, [0.7, 0.8, 1], { v: 1, up: 2.5, life: 0.5 }); } } W.waves.hideFrom(n);
    n = 0; let n2 = 0; for (const c of s.ices) { if (c.t > 0) { const m = W.iceShadow.get(n++), k = 1 - c.t / c.T; m.visible = true; m.position.set(c.x, 0.04, c.z); m.scale.setScalar(c.r * (0.4 + 0.8 * k)); m.material.opacity = 0.25 + 0.6 * k;
        if (c.t < 0.45) { const ic = W.icicles.get(n2++); ic.visible = true; ic.position.set(c.x, 0.75 + c.t / 0.45 * 13, c.z); ic.rotation.set(0, c.x, 0); } } } W.iceShadow.hideFrom(n); W.icicles.hideFrom(n2);
    n = 0; for (const q of s.pebs) { const m = W.pebs.get(n++); m.visible = true; m.position.set(q.x, 0.38 + (q.sleep ? -0.05 : Math.abs(Math.sin(t * 9 + n)) * 0.08), q.z);
      if (!q.sleep) { m.rotation.y = Math.atan2(q.vx, q.vz); m.children[0].rotation.x += Math.hypot(q.vx, q.vz) * dt * 2; } m.eyes.forEach((e) => { e.visible = !q.sleep; }); m.z.visible = q.sleep; if (q.sleep) { m.z.position.y = 0.8 + (t * 0.4 % 0.6); m.z.material.opacity = 1 - (t * 0.4 % 0.6) / 0.6; } } W.pebs.hideFrom(n);
    n = 0; let nw = 0; for (const w of s.sweeps) { const m = W.sweeps.get(n++); m.visible = w.t > 0; const k = 1 - Math.max(0, w.t) / w.T;
      if (w.t > 0) { m.geometry.dispose(); const th0 = w.dir > 0 ? w.a0 : w.a0 - w.span; m.geometry = new T.RingGeometry(w.r0, w.r1, 40, 1, -th0 - w.span, w.span).rotateX(-Math.PI / 2); m.position.set(0, 0.06, 0); m.material.opacity = 0.3 + 0.6 * k; }
      else if (w.run < 1) { const a = w.a0 + w.dir * w.span * w.run; const wall = W.sweepWall.get(nw++); wall.visible = true; const rm = (w.r0 + w.r1) / 2; wall.position.set(Math.cos(a) * rm, 0.7, Math.sin(a) * rm); wall.scale.set(w.r1 - w.r0, 1, 1); wall.rotation.set(0, -a, 0);
        for (let j = 0; j < 3; j++) { const r = lerp(w.r0, w.r1, Math.random()); burst(W, Math.cos(a) * r, 0.2, Math.sin(a) * r, 1, [0.8, 0.9, 1.1], { v: 2, up: 3, life: 0.6 }); } } } W.sweeps.hideFrom(n); W.sweepWall.hideFrom(nw);
    n = 0; for (const b of s.balls) { const m = W.balls.get(n++); m.visible = true; m.position.set(b.x, 0.5, b.z); } W.balls.hideFrom(n);
    n = 0; for (const f of s.flames) { const m = W.flames.get(n++); m.visible = true; const k = Math.min(1, f.t / f.T), cp = f.ok ? W.cracks[f.i].m.getWorldPosition(new T.Vector3()) : new T.Vector3(f.x1, f.y1, f.z1);
      m.position.set(lerp(f.x0, cp.x, k), lerp(0.75, cp.y, k) + Math.sin(k * Math.PI) * 2.2, lerp(f.z0, cp.z, k)); } W.flames.hideFrom(n);
    // ----- ce qui cache Flocon (bloc, brasero) devient transparent
    const cx = cam.position.x, cz = cam.position.z, sx = p.x - cx, sz = p.z - cz, sl = Math.hypot(sx, sz) || 1;
    const hides = (o, r) => { const t2 = ((o.x - cx) * sx + (o.z - cz) * sz) / (sl * sl); if (t2 < 0 || t2 > 0.98) return false; const qx = cx + sx * t2, qz = cz + sz * t2; return Math.hypot(o.x - qx, o.z - qz) < r; };
    W.blocks.forEach((m) => { m.fade = lerp(m.fade, hides(m.src, m.src.r + 0.7) ? 0.22 : 1, Math.min(1, dt * 8)); m.material.opacity = m.fade; m.material.depthWrite = m.fade > 0.9; m.children[0].visible = m.fade > 0.5; });
    W.braz.forEach((B) => { B.fade = lerp(B.fade, hides(B.src, 1.1) ? 0.25 : 1, Math.min(1, dt * 8)); B.bowl.material.opacity = B.fade; B.bowl.material.depthWrite = B.fade > 0.9; });
    { const C0 = W.chair, d = Math.hypot(C0.position.x - cx, C0.position.z - cz); C0.fade = lerp(C0.fade, s.phase !== 'fin' && (d < 5.5 || hides(C0.position, 1.6)) ? 0.0 : 1, Math.min(1, dt * 8)); C0.bois.opacity = C0.fade; C0.bois.depthWrite = C0.fade > 0.9; C0.visible = C0.fade > 0.02; }
    W.blocks.forEach((m) => { const b = m.src, pres = sitK > 0 && Math.hypot(b.x - G.position.x, b.z - G.position.z) < 4.6 + b.r; m.bas = s.phase === 'fin' ? Math.min(1, (m.bas || 0) + (pres ? dt * 1.6 : 0)) : 0; m.position.y = b.h * 0.46 - m.bas * (b.h + 0.4); if (pres && m.bas < 0.9 && Math.random() < dt * 40) burst(W, b.x, 0.2, b.z, 3, [0.8, 0.9, 1.1], { v: 3, up: 3, life: 0.8 }); });
    // ----- rafales : la neige file dans le vent
    const gust = s.gust, gOn = gust && gust.on > 0, gWarn = gust && gust.warn > 0;
    W.streaks.material.opacity = lerp(W.streaks.material.opacity, gOn ? 0.9 : gWarn ? 0.35 : 0, Math.min(1, dt * 3));
    const wind = gust ? [Math.cos(gust.a) * (gOn ? 16 : 5), -0.6, Math.sin(gust.a) * (gOn ? 16 : 5)] : [0.4, -0.9, 0.2];
    W.snow.tick(t, cam.position, s.phase === 'acte2' ? [wind[0] * 0.4, -1.1, wind[2] * 0.4] : [0.5, -1.0, 0.2]); if (W.streaks.material.opacity > 0.01) W.streaks.tick(t, cam.position, wind);
    tickParts(W, dt);
    W.shake = Math.max(0, W.shake - dt * 1.8);
    // ----- l'ambiance se réchauffe : la lune pâlit un peu, l'aurore s'allume, la brume prend une pointe dorée
    W.sky.uniforms.au.value = 0.75 + 0.5 * warmK; scene.fog.color.setRGB(lerp(0.03, 0.06, warmK), lerp(0.055, 0.06, warmK), lerp(0.1, 0.09, warmK));
  }
  return { build, sync, onEvent, burst };
})();
