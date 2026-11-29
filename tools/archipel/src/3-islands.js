
  // ================================================================ l'île d'automne (Momiji) : son relief et ses lieux sont écrits à la main
  const PAG = [-2, 40, 15], CASTLE = [64, -6, 25], VILLAGE = [22, 88, 2.6], ISLET = [-88, 106], RICE = [-88, 4], PEAK = [-38, -42];
  const STAIR = [[19, 73], [9, 62], [2, 53.5]], STAIR_Y = [2.6, 15], STAIR_LEN = polyLen(STAIR);
  const JPATHS = [[[22, 96], [21, 84], [19, 73]], [[2, 53.5], [-1, 47]], [[7, 37], [28, 24], [44, 8], [47, -1]]];
  const riceMask = (x, z) => 1 - sm(19, 31, Math.hypot(x - RICE[0], z - RICE[1]));
  function japanH(x, z) {
    const n = fbm(x * 0.011 + 7.3, z * 0.011 - 2.1, 4, 11);
    const coast = 118 + 70 * (n - 0.5), base = 1 - Math.hypot(x, z * 1.04) / coast;
    let h = base > 0 ? Math.pow(base, 0.85) * 13 : base * 20;
    const land = sm(0, 0.22, base);
    const pk = Math.exp(-((x - PEAK[0]) ** 2 + (z - PEAK[1]) ** 2) / (2 * 36 * 36));
    h += land * (58 * pk * (0.8 + 0.4 * fbm(x * 0.03, z * 0.03, 4, 5)) + pk * 9 * (1 - Math.abs(2 * fbm(x * 0.07, z * 0.07, 3, 15) - 1)) + 5 * fbm(x * 0.045, z * 0.045, 3, 9) - 1.5);
    h += land * 22 * Math.exp(-((x - CASTLE[0]) ** 2 + (z - CASTLE[1]) ** 2) / (2 * 22 * 22));
    { const e = Math.exp(-((x - ISLET[0]) ** 2 + (z - ISLET[1]) ** 2) / (2 * 10 * 10)); h = Math.max(h, 9.5 * e - 3.5 - 10 * (1 - sm(0, 0.3, e))); }
    h = plat(h, x, z, CASTLE[0], CASTLE[1], CASTLE[2], 16.5, 26); h = plat(h, x, z, PAG[0], PAG[1], PAG[2], 13, 21); h = plat(h, x, z, VILLAGE[0], VILLAGE[1], VILLAGE[2], 19, 31);
    const m = riceMask(x, z);
    if (m > 0 && h > 2.4) { const f = h / 1.5, fl = Math.floor(f); h = lerp(h, (fl + sm(0.72, 1, f - fl)) * 1.5, m); }
    const [d, at2] = polyDist(STAIR, x, z);
    if (d < 5) h = lerp(lerp(STAIR_Y[0], STAIR_Y[1], at2 / STAIR_LEN), h, sm(1.9, 5, d));
    return Math.max(h, -14);
  }
  function buildMomiji() {
    H = japanH; I.paths = JPATHS; const P = I.P, c = new THREE.Color();
    const C = { sand: lin('#ead8aa'), wet: lin('#c9b587'), g1: lin('#74a043'), g2: lin('#4f8234'), dry: lin('#a3ab52'), rock: lin('#958b7e'), rockD: lin('#6c635a'), path: lin('#d3c19c'), riceA: lin('#d2b955'), riceB: lin('#9fb64c'), earth: lin('#6d553a'), bed: lin('#8f9a86') };
    buildTerrain((x, z, h, sl, n, n2, c) => {
      c.copy(C.g2).lerp(C.g1, n).lerp(C.dry, sm(0.55, 0.9, n2) * 0.5);
      c.lerp(C.rock, Math.max(sm(0.95, 1.45, sl + n2 * 0.3), sm(52, 62, h + n * 8))).lerp(C.rockD, sm(1.3, 2.0, sl) * 0.7);
      const m = riceMask(x, z);
      if (m > 0.02 && h > 2.4) { const f = h / 1.5, fr = f - Math.floor(f); c.lerp(fr < 0.7 ? (h2(Math.floor(f), 3, 8) > 0.45 ? C.riceA : C.riceB) : C.earth, m * (sl < 1.4 ? 1 : 0.4)); }
      let pd = 1e9; for (const L of JPATHS) pd = Math.min(pd, polyDist(L, x, z)[0]);
      const flat = Math.max(1 - sm(13, 17, Math.hypot(x - PAG[0], z - PAG[1])), 1 - sm(15, 19, Math.hypot(x - CASTLE[0], z - CASTLE[1])), (1 - sm(14, 22, Math.hypot(x - VILLAGE[0], z - VILLAGE[1]))) * 0.75);
      c.lerp(C.path, Math.max((1 - sm(1.3, 2.6, pd)) * 0.9, flat * (0.7 + 0.3 * n2)));
      c.lerp(C.sand, 1 - sm(1.1, 2.3, h + n2 * 0.8)).lerp(C.wet, 1 - sm(0.05, 0.6, h)).lerp(C.bed, 1 - sm(-3, -0.4, h));
    }, (x, z, h) => { const m = riceMask(x, z); return m > 0.45 && h > 2.4 ? 1.6 * sm(0.45, 0.8, m) : 0; });
    { // les rizières : un maillage fin posé sur le versant
      const NR = TOUCH ? 170 : 240, rg = new THREE.PlaneGeometry(66, 66, NR, NR).rotateX(-Math.PI / 2).translate(RICE[0], 0, RICE[1]), rp = rg.attributes.position, rc = new Float32Array(rp.count * 3);
      const R = { gold: lin('#d6bb52'), gold2: lin('#c2a544'), green: lin('#93b04a'), water: lin('#5f7f86'), berm: lin('#7e9a45'), earth: lin('#6a5238'), stone: lin('#8b8272') };
      for (let i = 0; i < rp.count; i++) {
        const x = rp.getX(i), z = rp.getZ(i), h = H(x, z), mk = riceMask(x, z), f = h / 1.5, fl = Math.floor(f), fr = f - fl;
        rp.setY(i, h < 2.4 ? -9 : h + 0.03 - 7 * (1 - sm(0.3, 0.45, mk)));
        const plot = h2(fl, Math.floor((Math.atan2(z - PEAK[1], x - PEAK[0]) + 4) * 9), 8), rows = 0.9 + 0.1 * Math.sin((x * 0.8 + z * 0.6) * 5);
        if (fr > 0.72) c.copy(R.earth).lerp(R.stone, h2(Math.round(x * 3), Math.round(z * 3), 2) * 0.7); else if (fr > 0.6) c.copy(R.berm);
        else { c.copy(plot < 0.4 ? R.gold : plot < 0.62 ? R.gold2 : plot < 0.84 ? R.green : R.water); if (plot < 0.84) c.multiplyScalar(rows); }
        rc[i * 3] = c.r; rc[i * 3 + 1] = c.g; rc[i * 3 + 2] = c.b;
      }
      rg.setAttribute('color', new THREE.BufferAttribute(rc, 3)); rg.computeVertexNormals();
      const rm = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })); rm.receiveShadow = rm.castShadow = true; world.add(rm);
    }
    bakeSea();
    // la terrasse de la pagode, son pavillon, ses lanternes de pierre
    at(PAG[0] + 3, PAG[2], PAG[1] + 1, 0.12, () => { P.pagTop = PAG[2] + pagoda(); cand('Au pied de la pagode', 8.6, 0.2, 6.0); });
    at(PAG[0] - 9, PAG[2], PAG[1] - 6, 0.75, () => { hall(3.6, 2.5, 3.2, 3.0); cand('Devant le pavillon du sanctuaire', 3.0, 0.2, 6.2); });
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.3; toro(PAG[0] + Math.sin(a) * 11.4, PAG[2], PAG[1] + Math.cos(a) * 11.4, 1.0); }
    torii(-1, PAG[2], 46.8, 0.25, 1.5);
    let acc = 0;
    for (let i = 0; i < STAIR.length - 1; i++) {
      const A = STAIR[i], B = STAIR[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ry = Math.atan2(B[0] - A[0], B[1] - A[1]), n = Math.round(L / 0.62);
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = lerp(A[0], B[0], t), z = lerp(A[1], B[1], t), y = lerp(STAIR_Y[0], STAIR_Y[1], (acc + t * L) / STAIR_LEN); bx('stone', x, y - 1.5, z, 3.3, 1.5, L / n + 0.1, ry);
        if (k % 2 === 0) torii(x, y, z, ry, 0.92); if (k % 6 === 3) for (const sd of [-1, 1]) toro(x + Math.cos(ry) * 2.5 * sd, y, z - Math.sin(ry) * 2.5 * sd, 0.8); }
      acc += L;
    }
    I.cands.push({ pos: new THREE.Vector3(-3.4, PAG[2] + 0.2, 50.2), clue: 'En haut de l’escalier aux torii' }, { pos: new THREE.Vector3(22.4, H(22.4, 75) + 0.2, 75), clue: 'En bas de l’escalier aux torii' });
    at(CASTLE[0] + 2, CASTLE[2], CASTLE[1] - 1, 0.3, () => { P.castleTop = CASTLE[2] + castle(); cand('Au pied du donjon', -11.5, 0.2, 13.4); });
    const NW = 18, RW = 18.6, gate = Math.atan2(47 - CASTLE[0], -1 - CASTLE[1]);
    for (let k = 0; k < NW; k++) {
      const a0 = k / NW * Math.PI * 2, a1 = (k + 1) / NW * Math.PI * 2, mid = (a0 + a1) / 2;
      let da = Math.abs(mid - gate) % (Math.PI * 2); if (da > Math.PI) da = Math.PI * 2 - da; if (da < 0.2) continue;
      const A = [CASTLE[0] + Math.sin(a0) * RW, CASTLE[2], CASTLE[1] + Math.cos(a0) * RW], B = [CASTLE[0] + Math.sin(a1) * RW, CASTLE[2], CASTLE[1] + Math.cos(a1) * RW];
      seg('stone', A, B, 1.3, 4.4, 0, -1.4); seg('plaster', A, B, 0.5, 1.9, 0, 1.75); seg('tile', A, B, 1.15, 0.22, 0, 2.8); seg('tile', A, B, 0.5, 0.2, 0, 3.0);
      if (k % 6 === 1) turret(A[0], CASTLE[2], A[2], a0);
    }
    at(CASTLE[0] + Math.sin(gate) * RW, CASTLE[2], CASTLE[1] + Math.cos(gate) * RW, gate, () => {
      for (const a of [-1, 1]) talus(a * 3.4, -3, 0, 1.3, 1.5, 1.9, 2.1, 6.2);
      bx('wood', 0, 0, 0, 4.2, 3.0, 0.4); bx('black', 0, 0, 0.22, 0.14, 3.0, 0.06); bx('plaster', 0, 3.2, 0, 9.4, 2.2, 3.2); bx('wood', 0, 3.2, 0, 9.5, 0.9, 3.3); windows(4.7, 1.6, 4.3, 3, 0.8, 0.6);
      roof('tile', 0, 5.4, 0, 3.0, 0.06, 5.9, 2.9, 1.9, 0.6); glow(-2.6, 2.6, 1.2); glow(2.6, 2.6, 1.2); cand('À la porte du château', 4.6, -0.4, 4.4);
    });
    for (let k = 0; k < 5; k++) { const t = k / 4, x = lerp(30, 45, t), z = lerp(22, 6, t); toro(x + 2.2, H(x + 2.2, z + 1.6), z + 1.6, 0.9); }
    I.cands.push({ pos: new THREE.Vector3(26, H(26, 20.5) + 0.2, 20.5), clue: 'Sur le chemin du château, au premier virage' });
    const r = rng(1234), placed = [];
    for (let tries = 0; tries < 600 && placed.length < 14; tries++) {
      const a = r() * Math.PI * 2, d = 5 + r() * 14, x = VILLAGE[0] + Math.sin(a) * d * 1.15, z = VILLAGE[1] + Math.cos(a) * d * 0.95;
      if (polyDist(JPATHS[0], x, z)[0] < 5.2 || H(x, z) < 2.2 || placed.some((q) => Math.hypot(q[0] - x, q[1] - z) < 8.4)) continue;
      placed.push([x, z]); minka(x, z, (r() > 0.5 ? 0 : Math.PI / 2) + (r() - 0.5) * 0.5 + 0.2, 5.6 + r() * 2.2, 4.3 + r() * 1.0, r() > 0.42, r());
    }
    P.houses = placed;
    for (let k = 0; k < 4; k++) { const z = 76 + k * 6; toro(24.2, H(24.2, z), z, 0.9); }
    I.cands.push({ pos: new THREE.Vector3(19.4, H(19.4, 87) + 0.2, 87), clue: 'Sur la rue du village' });
    P.pier = pier([VILLAGE[0], VILLAGE[1] + 6], -0.12, 1, 22); toro(P.pier[1][0], 1.1, P.pier[1][1], 0.8);
    I.cands.push({ pos: new THREE.Vector3(P.pier[1][0] + 0.9, 1.1, P.pier[1][1] - 2.4), clue: 'Au bout du ponton' });
    const tp = march(VILLAGE[0], VILLAGE[1], 0.62, 1, (h) => h < -1.3); P.torii = tp; torii(tp[0], -0.6, tp[1], Math.atan2(0.62, 1), 2.7);
    { const bp = march(tp[0], tp[1], -0.62, -1, (h) => h > 1.0); I.cands.push({ pos: new THREE.Vector3(bp[0] + 4, H(bp[0] + 4, bp[1]) + 0.2, bp[1]), clue: 'Sur la plage, face au grand torii' }); }
    const toC = [-ISLET[0] * 0.3 - 20, -ISLET[1] + 70], a1 = march(ISLET[0], ISLET[1], toC[0], toC[1], (h) => h < 1.3), b1 = march(a1[0], a1[1], toC[0], toC[1], (h, s) => s > 3 && h > 1.3, 90);
    const br = arcBridge(a1, b1, 2.6, 'verm'); P.bridgeLen = br.len; P.bridge = [a1, b1];
    I.cands.push({ pos: new THREE.Vector3(br.mid[0], br.mid[1] + 0.2, br.mid[2]), clue: 'Au milieu du pont en arc' });
    at(ISLET[0], H(ISLET[0], ISLET[1]), ISLET[1], Math.atan2(toC[0], toC[1]), () => { hall(1.9, 1.5, 2.3, 2.0); cand('Devant le petit sanctuaire de l’îlot', 3.4, 0.4, 3.6); });
    torii(a1[0], H(a1[0], a1[1]), a1[1], Math.atan2(toC[0], toC[1]), 1.2);
    I.cands.push({ pos: new THREE.Vector3(-63, H(-63, 22) + 0.2, 22), clue: 'Au bord des rizières' }, { pos: new THREE.Vector3(PEAK[0], H(PEAK[0], PEAK[1]) + 0.2, PEAK[1]), clue: 'Tout en haut, au sommet' });
    pickLanterns(); mergeParts();
    // la forêt : houppiers ronds, érables rouges près des temples, pins en altitude
    function blob() {
      const out = { p: [], n: [], c: [] };
      const LOBES = [[0, 0, 0, 0.9, 0.78, 1], [0.6, 0.3, 0.22, 0.6, 0.52, 1.08], [-0.55, 0.24, -0.4, 0.56, 0.5, 0.94], [0.05, 0.5, -0.45, 0.5, 0.46, 1.1], [-0.2, 0.42, 0.55, 0.5, 0.44, 1.02]].slice(0, TOUCH ? 3 : 5);
      for (const [ox, oy, oz, s, sy, tone] of LOBES) { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 0.82 + 0.36 * h2(Math.round(x * 50), Math.round(y * 50) + Math.round(z * 50) * 131, s * 100); x *= k; y *= k; z *= k;
          const wy = oy + y * sy, v = new THREE.Vector3((ox + x * s) * 0.6 + x * 0.5, wy * 0.6 + y * 0.5 + 0.45, (oz + z * s) * 0.6 + z * 0.5).normalize(), sh = (0.34 + 0.8 * sm(-0.75, 0.95, wy)) * (0.72 + 0.4 * sm(-1, 0.8, y)) * tone; out.p.push(ox + x * s, wy, oz + z * s); out.n.push(v.x, v.y, v.z); out.c.push(sh, sh, sh); } }
      return geoFrom(out);
    }
    function pine() { const out = { p: [], n: [], c: [] }; for (const [y, rr, hh] of [[0.9, 1.0, 1.7], [1.9, 0.78, 1.5], [2.8, 0.54, 1.4]]) { const g = new THREE.ConeGeometry(rr, hh, 7).toNonIndexed().translate(0, y, 0), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const sh = 0.55 + 0.5 * sm(y - hh / 2, y + hh / 2, p.getY(i)); out.p.push(p.getX(i), p.getY(i), p.getZ(i)); out.n.push(n.getX(i), n.getY(i) + 0.5, n.getZ(i)); out.c.push(sh, sh, sh); } } const g = geoFrom(out); g.normalizeNormals(); return g; }
    const r2 = rng(2026), leaf = [], pin = [], trunk = [];
    const GREEN = ['#2f5a24', '#3a6b2b', '#467a30', '#55883a', '#2a4f22', '#6a9440', '#3f6f2e', '#4d7f33'].map(lin), MAPLE = ['#b8402a', '#cf6a2c', '#d9982f', '#a03226', '#c2552a', '#e0b54a', '#8f2a26'].map(lin), PINE = ['#1f4030', '#27503a', '#1b3a2a', '#2f5a3c'].map(lin);
    const want = TOUCH ? 2800 : 5400;
    for (let tries = 0; tries < 120000 && leaf.length + pin.length < want; tries++) {
      const x = (r2() - 0.5) * 330, z = (r2() - 0.5) * 330, h = H(x, z);
      if (h < 2.3 || h > 66) continue;
      const dPag = Math.hypot(x - PAG[0], z - PAG[1]), dCas = Math.hypot(x - CASTLE[0], z - CASTLE[1]), dVil = Math.hypot(x - VILLAGE[0], z - VILLAGE[1]), dIs = Math.hypot(x - ISLET[0], z - ISLET[1]);
      if (dPag < 15.5 || dCas < 21.5 || dVil < 24 || dIs < 4.5 || riceMask(x, z) > 0.2) continue;
      if (JPATHS.some((L) => polyDist(L, x, z)[0] < 3.4) || polyDist(STAIR, x, z)[0] < 3.6 || slopeAt(x, z) > 1.5 || I.lanterns.some((L) => Math.hypot(L.pos.x - x, L.pos.z - z) < 3.4)) continue;
      const dens = fbm(x * 0.035, z * 0.035, 3, 61); if (dens < 0.3 + r2() * 0.22 && dPag > 30 && dCas > 34) continue;
      const s = 0.55 + r2() * 0.6, isPine = r2() < sm(14, 46, h) * 0.75 + 0.1, near = Math.min(dPag, dCas - 6), maple = !isPine && r2() < 0.5 * (1 - sm(18, 46, near)) + 0.06, th = (1.6 + r2() * 1.6) * s;
      trunk.push([x, h - 0.3, z, s, th + 0.6]);
      if (isPine) pin.push([x, h + th * 0.35, z, (1.5 + r2() * 0.7) * s, (2.1 + r2() * 1.2) * s, r2() * 6.28, PINE[(r2() * PINE.length) | 0]]);
      else { const w = (2.0 + r2() * 1.0) * s; leaf.push([x, h + th + w * 0.55, z, w, w * (0.8 + r2() * 0.3), r2() * 6.28, (maple ? MAPLE : GREEN)[(r2() * (maple ? MAPLE.length : GREEN.length)) | 0]]); }
    }
    const fm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
    I.foliage = [inst(blob(), leaf, fm, true), inst(pine(), pin, fm, true), inst(new THREE.CylinderGeometry(0.15, 0.24, 1, 5).translate(0, 0.5, 0), trunk, new THREE.MeshStandardMaterial({ color: lin('#5a4030'), roughness: 1 }))];
    P.trees = leaf.length + pin.length;
    const rocks = [], RC = ['#8d857a', '#a39a8c', '#6f685f'].map(lin);
    for (let tries = 0; tries < 9000 && rocks.length < 420; tries++) { const x = (r2() - 0.5) * 340, z = (r2() - 0.5) * 340, h = H(x, z); if (!((h > -0.9 && h < 1.0 && fbm(x * 0.05, z * 0.05, 2, 71) > 0.56) || (h > 48 && r2() < 0.5))) continue; if (Math.hypot(x - VILLAGE[0], z - VILLAGE[1]) < 30) continue; const s = 0.5 + r2() * r2() * 2.4; rocks.push([x, h - s * 0.2, z, s, s * (0.5 + r2() * 0.5), r2() * 6.28, RC[(r2() * 3) | 0]]); }
    const rg = new THREE.IcosahedronGeometry(1, 0); { const p = rg.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.72 + 0.5 * h2(Math.round(p.getX(i) * 40), Math.round(p.getY(i) * 40) * 7 + Math.round(p.getZ(i) * 40) * 91, 5); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } rg.computeVertexNormals(); }
    inst(rg, rocks, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }));
    const KIM = ['#d94a3a', '#2f5fa8', '#e8b23a', '#f2ede2', '#3f8a5a', '#7a4a9a', '#e07a9a', '#2a2a36', '#d97a2a'].map(lin), ppl = [];
    const person = (x, z, y) => { const yy = y == null ? H(x, z) : y; if (yy < 0.6) return; ppl.push([x, yy, z, 0.92 + r2() * 0.2, 0.9 + r2() * 0.22, 0, KIM[(r2() * KIM.length) | 0]]); };
    for (let k = 0; k < 34; k++) { const a = r2() * 6.28, d = 6.5 + r2() * 5.5; person(PAG[0] + Math.sin(a) * d, PAG[1] + Math.cos(a) * d); }
    for (let k = 0; k < 26; k++) { const a = r2() * 6.28, d = 13 + r2() * 4; person(CASTLE[0] + Math.sin(a) * d, CASTLE[1] + Math.cos(a) * d); }
    for (let k = 0; k < 16; k++) { const t = r2(), x = lerp(STAIR[0][0], STAIR[2][0], t) + (r2() - 0.5), z = lerp(STAIR[0][1], STAIR[2][1], t); person(x, z, lerp(STAIR_Y[0], STAIR_Y[1], polyDist(STAIR, x, z)[1] / STAIR_LEN)); }
    for (let k = 0; k < 40; k++) { const t = r2(); person(lerp(22, 20, t) + (r2() - 0.5) * 4, lerp(100, 74, t)); }
    for (let k = 0; k < 22; k++) { const a = r2() * 6.28, d = r2() * 17; const x = VILLAGE[0] + Math.sin(a) * d, z = VILLAGE[1] + Math.cos(a) * d; if (!placed.some((q) => Math.hypot(q[0] - x, q[1] - z) < 5)) person(x, z); }
    for (let k = 0; k < 9; k++) { const t = r2(); person(lerp(P.pier[0][0], P.pier[1][0], t) + (r2() - 0.5), lerp(P.pier[0][1], P.pier[1][1], t), 1.1); }
    for (let k = 0; k < 7; k++) { const t = 0.1 + r2() * 0.8; person(lerp(a1[0], b1[0], t), lerp(a1[1], b1[1], t), 1.4 + Math.sin(Math.PI * t) * 2.6); }
    for (let k = 0; k < 16; k++) { const t = r2(); person(lerp(7, 46, t) + (r2() - 0.5) * 2, lerp(37, 1, t) + (r2() - 0.5) * 2 + Math.sin(t * 3.14) * 4); }
    addPeople(ppl); addBoats(P.pier, 5); addMists(PEAK[0], PEAK[1], 11, 34);
    I.places = [
      { name: 'Toute l’île', view: { tx: 0, ty: 12, tz: 12, yaw: 0.32, pitch: 0.46, dist: 345 } },
      { name: 'La pagode', text: 'Cinq toits aux angles relevés sur des corps de bois vermillon.', view: { tx: PAG[0] + 3, ty: PAG[2] + 14, tz: PAG[1], yaw: 0.55, pitch: 0.2, dist: 66 } },
      { name: 'Le château', text: 'Un talus de pierre, trois étages blancs et noirs, des pignons et deux dauphins dorés au faîte.', view: { tx: CASTLE[0], ty: CASTLE[2] + 11, tz: CASTLE[1], yaw: -0.5, pitch: 0.3, dist: 88 } },
      { name: 'Les cent torii', text: 'Un tunnel de portiques vermillon monte du village à la pagode.', view: { tx: 11, ty: 9.5, tz: 63, yaw: 1.05, pitch: 0.32, dist: 40 } },
      { name: 'Le grand torii', text: 'Les pieds dans l’eau, il marque l’entrée de l’île pour qui arrive par la mer.', view: { tx: tp[0], ty: 6, tz: tp[1], yaw: 0.5, pitch: 0.1, dist: 52 } },
      { name: 'Le village', text: 'Des maisons de bois sous le chaume ou la tuile, un ponton, quatre barques.', view: { tx: VILLAGE[0], ty: 4, tz: VILLAGE[1] + 4, yaw: 0.45, pitch: 0.42, dist: 72 } },
      { name: 'Les rizières', text: 'Le versant est découpé en terrasses : le riz mûr alterne avec les parcelles moissonnées.', view: { tx: RICE[0] + 6, ty: 12, tz: RICE[1] + 18, yaw: -1.35, pitch: 0.46, dist: 112 } }];
    I.startAt = new THREE.Vector3(P.pier[1][0], 1.1, P.pier[1][1] - 1);
  }

  // ================================================================ les îles d'hiver : une description, un même constructeur
  function makeH(S) {
    const ramps = (S.ramps || []).map((R) => Object.assign({ len: polyLen(R.pts) }, R));
    const core = (x, z) => {
      const n = fbm(x * 0.011 + S.ox, z * 0.011 + S.oz, 4, S.seed);
      const coast = S.coast + S.rough * (n - 0.5), base = 1 - Math.hypot(x * (S.sx || 1), z * (S.sz || 1)) / coast;
      let h = base > 0 ? Math.pow(base, 0.85) * S.lift : base * 20;
      const land = sm(0, 0.22, base);
      for (const [px, pz, ph, ps] of S.peaks) { const pk = Math.exp(-((x - px) ** 2 + (z - pz) ** 2) / (2 * ps * ps)); h += land * (ph * pk * (0.8 + 0.4 * fbm(x * 0.03, z * 0.03, 4, S.seed + 5)) + pk * ph * 0.15 * (1 - Math.abs(2 * fbm(x * 0.07, z * 0.07, 3, S.seed + 15) - 1))); }
      h += land * (5 * fbm(x * 0.045, z * 0.045, 3, S.seed + 9) - 1.5);
      for (const [ix, iz, ir, ih] of S.islets || []) { const e = Math.exp(-((x - ix) ** 2 + (z - iz) ** 2) / (2 * ir * ir)); h = Math.max(h, (ih + 3.5) * e - 3.5 - 10 * (1 - sm(0, 0.3, e))); }
      for (const f of S.flats || []) h = plat(h, x, z, f[0], f[1], f[2], f[3], f[4]);
      for (const R of ramps) { const [d, a] = polyDist(R.pts, x, z); if (d < 5) h = lerp(lerp(R.y0, R.y1, a / R.len), h, sm(1.9, 5, d)); }
      return Math.max(h, -14);
    };
    const tops = (S.tops || []).map((t) => [t[0], t[1], t[2], t[3], core(t[0], t[1]) - 2]);   // un sommet aplani, pour pouvoir s'y tenir
    return tops.length ? (x, z) => { let h = core(x, z); for (const t of tops) h = plat(h, x, z, t[0], t[1], t[4], t[2], t[3]); return h; } : core;
  }

  const SITE = {
    lighthouse: (s) => lighthouse(s.x, s.z, s.h || 20), chapel: (s) => chapel(s.x, s.z, s.ry || 0, s.name || 'la chapelle'), hamlet: (s) => hamlet(s.x, s.z, s.r, s.n, s.seed || 1, s),
    well: (s) => well(s.x, s.z), snowman: (s) => snowman(s.x, s.z, s.clue), cairn: (s) => cairn(s.x, s.z, s.clue), bench: (s) => bench(s.x, s.z, s.ry || 0, s.clue), signpost: (s) => signpost(s.x, s.z, s.clue),
    campfire: (s) => campfire(s.x, s.z, s.clue), racks: (s) => racks(s.x, s.z, s.ry || 0), logpile: (s) => logpile(s.x, s.z, s.ry || 0, s.clue), sled: (s) => sled(s.x, s.z, s.ry || 0), mailbox: (s) => mailbox(s.x, s.z),
    spring: (s) => spring(s.x, s.z, s.r || 4.5), belltower: (s) => belltower(s.x, s.z), watchtower: (s) => watchtower(s.x, s.z), bigtree: (s) => bigTree(s.x, s.z, s.h || 30), stalls: (s) => stalls(s.x, s.z, s.r, s.n),
    gifts: (s) => gifts(s.x, s.z), workshop: (s) => workshop(s.x, s.z, s.ry || 0), boathouse: (s) => boathouse(s.x, s.z, s.ry || 0, s.clue), cabin: (s) => cabin(s.x, s.z, s.ry || 0, s.clue, s.big),
    stairs: (s) => stairsUp(s.pts, s.y0, s.y1, s.toro), igloo: (s) => igloo(s.x, s.z),
    pier: (s) => { const pe = pier([s.x, s.z], s.dx, s.dz, s.len || 22); I.P.pier = pe; I.cands.push({ pos: new THREE.Vector3(pe[1][0], 1.1, pe[1][1] - 1.2), clue: 'Au bout du ponton' }); },
    bridge: (s) => { const toC = [s.tx - s.x, s.tz - s.z], a1 = march(s.x, s.z, toC[0], toC[1], (h) => h < 1.3), b1 = march(a1[0], a1[1], toC[0], toC[1], (h, d) => d > 3 && h > 1.3, 90), br = arcBridge(a1, b1, 2.4, 'wood'); I.P.bridge = [a1, b1]; I.cands.push({ pos: new THREE.Vector3(br.mid[0], br.mid[1] + 0.2, br.mid[2]), clue: 'Au milieu du pont de bois' }); },
    hole: (s) => { at(s.x, H(s.x, s.z), s.z, 0, () => { cyl('black', 0, 0.02, 0, 0.9, 0.9, 0.04, 12); bx('woodl', 1.4, 0, 0.3, 0.6, 0.5, 0.6); seg('wood', [1.2, 0.5, 0.3], [0.2, 1.7, 0], 0.05, 0.05); cand('Au trou de pêche, sur le lac gelé', -1.8, 0.1, 1.2); }); zone(s.x, s.z, 3); }
  };
  function buildWinter(def) {
    const S = def.shape, P = I.P, c0 = new THREE.Color();
    H = makeH(S); I.paths = def.paths || [];
    const C = { snow: lin('#e9eef5'), snowB: lin('#dbe4ef'), snowS: lin('#cfd9e6'), rock: lin('#6b6d74'), rockD: lin('#4d4f56'), path: lin('#cdc7ba'), plaza: lin('#aaa69c'), shore: lin('#7f838b'), wet: lin('#5d6670'), bed: lin('#62808a'), ice: lin('#c4e2ec'), iceD: lin('#9fc9d8') };
    buildTerrain((x, z, h, sl, n, n2, c) => {
      c.copy(C.snow).lerp(C.snowB, n).lerp(C.snowS, sm(0.55, 0.9, n2) * 0.6);
      c.lerp(C.rock, sm(0.95, 1.4, sl + n2 * 0.3)).lerp(C.rockD, sm(1.35, 2.1, sl) * 0.7);
      for (const L of def.lakes || []) { const d = Math.hypot(x - L[0], z - L[1]); if (d < L[2] + 1) { c.lerp(C.ice, 1 - sm(L[2] - 1.5, L[2] + 1, d)); if (d < L[2] - 1) c.lerp(C.iceD, sm(0.5, 0.8, fbm(x * 0.5, z * 0.09, 2, 3)) * 0.6); } }
      let pd = 1e9; for (const L of I.paths) pd = Math.min(pd, polyDist(L, x, z)[0]);
      c.lerp(C.path, (1 - sm(1.2, 2.6, pd)) * 0.75);
      for (const F of def.plazas || []) c.lerp(C.plaza, (1 - sm(F[2] - 3, F[2], Math.hypot(x - F[0], z - F[1]))) * (0.45 + 0.4 * n2));
      c.lerp(C.shore, 1 - sm(0.8, 1.9, h + n2 * 0.8)).lerp(C.wet, 1 - sm(0.05, 0.5, h)).lerp(C.bed, 1 - sm(-3, -0.4, h));
    }, null, true);
    bakeSea();
    for (const s of def.sites) { if (!SITE[s.t]) { console.warn('lieu inconnu', s.t); continue; } if (s.x != null && s.t !== 'bridge' && s.t !== 'pier' && H(s.x, s.z) < 0.8) { console.warn(def.id, ': lieu dans l’eau', s.t, s.x, s.z); continue; } SITE[s.t](s); }
    pickLanterns(); mergeParts();
    // la forêt de sapins : trois teintes, plus ou moins chargées de neige
    function fir(green, snowAt) {
      const out = { p: [], n: [], c: [] }, G = lin(green);
      for (const [y, rr, hh] of [[0.9, 1.0, 1.7], [1.9, 0.8, 1.55], [2.85, 0.58, 1.4], [3.7, 0.34, 1.1]]) { const g = new THREE.ConeGeometry(rr, hh, 8, 1, true).toNonIndexed().translate(0, y, 0), p = g.attributes.position, n = g.attributes.normal;
        for (let i = 0; i < p.count; i++) { const t = (p.getY(i) - (y - hh / 2)) / hh, k = sm(snowAt, snowAt + 0.4, t + 0.25 * h2(Math.round(p.getX(i) * 30), Math.round(p.getZ(i) * 30), 3)), sh = 0.62 + 0.6 * t; out.p.push(p.getX(i), p.getY(i), p.getZ(i)); out.n.push(n.getX(i), n.getY(i) + 0.55, n.getZ(i)); out.c.push(lerp(G.r * sh, 0.86, k), lerp(G.g * sh, 0.9, k), lerp(G.b * sh, 0.95, k)); } }
      const g = geoFrom(out); g.normalizeNormals(); return g;
    }
    const r = rng(def.seed * 7 + 3), lists = [[], [], []], trunk = [], want = Math.round((TOUCH ? 2200 : 4300) * (def.forest || 1) * FORESTK);
    for (let tries = 0; tries < 140000 && trunk.length < want; tries++) {
      const x = (r() - 0.5) * 340, z = (r() - 0.5) * 340, h = H(x, z);
      if (h < 2.2 || h > (def.treeline || 60) || slopeAt(x, z) > 1.4 || inZone(x, z, 4)) continue;
      if ((def.clear || []).some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2]) || (def.lakes || []).some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + 2)) continue;
      if (I.paths.some((L) => polyDist(L, x, z)[0] < 3.2) || (S.ramps || []).some((R) => polyDist(R.pts, x, z)[0] < 3.6) || I.lanterns.some((L) => Math.hypot(L.pos.x - x, L.pos.z - z) < 7.5)) continue;
      if (fbm(x * 0.035, z * 0.035, 3, def.seed + 61) < (def.sparse || 0.42) + r() * 0.22) continue;
      const s = 0.7 + r() * 0.75, k = r() < 0.42 ? 0 : r() < 0.6 ? 1 : 2;
      lists[k].push([x, h + 0.4 * s, z, (1.95 + r() * 0.7) * s, (1.65 + r() * 0.95) * s, r() * 6.28]); trunk.push([x, h - 0.3, z, s, 1.6 * s]);
    }
    const fm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
    I.foliage = [inst(fir('#2f6e47', 0.42), lists[0], fm, true), inst(fir('#286040', 0.66), lists[1], fm, true), inst(fir('#22553a', 0.95), lists[2], fm, true), inst(new THREE.CylinderGeometry(0.15, 0.24, 1, 5).translate(0, 0.5, 0), trunk, new THREE.MeshStandardMaterial({ color: lin('#4a3628'), roughness: 1 }))];
    P.trees = trunk.length;
    // rochers coiffés de neige
    const rocks = [];
    for (let tries = 0; tries < 12000 && rocks.length < 460; tries++) { const x = (r() - 0.5) * 350, z = (r() - 0.5) * 350, h = H(x, z); if (!((h > -0.9 && h < 1.4 && fbm(x * 0.05, z * 0.05, 2, 71) > 0.5) || (h > (def.treeline || 60) - 6 && r() < 0.5) || (slopeAt(x, z) > 1.3 && h > 3 && r() < 0.4))) continue; if (inZone(x, z, 2)) continue; const s = 0.6 + r() * r() * 2.6; rocks.push([x, h - s * 0.2, z, s, s * (0.5 + r() * 0.5), r() * 6.28]); }
    const rg = new THREE.IcosahedronGeometry(1, 0).toNonIndexed(); { const p = rg.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.72 + 0.5 * h2(Math.round(p.getX(i) * 40), Math.round(p.getY(i) * 40) * 7 + Math.round(p.getZ(i) * 40) * 91, 5); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } rg.computeVertexNormals(); const nn = rg.attributes.normal, cc = []; for (let i = 0; i < p.count; i++) { const up = nn.getY(i) > 0.35; cc.push(up ? 0.9 : 0.42, up ? 0.93 : 0.43, up ? 0.97 : 0.46); } rg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); }
    inst(rg, rocks, new THREE.MeshStandardMaterial({ roughness: 0.9, vertexColors: true }));
    // les habitants, en manteau
    const COAT = ['#b8322a', '#2f5a8a', '#d9a441', '#ece7dc', '#3f6b4a', '#6a4a8a', '#c8707a', '#2a2a36', '#3c7c7c'].map(lin), ppl = [];
    const person = (x, z, y) => { const yy = y == null ? H(x, z) : y; if (yy < 0.6 || (y == null && inZone(x, z, -2.5))) return; ppl.push([x, yy, z, 0.92 + r() * 0.2, 0.9 + r() * 0.22, 0, COAT[(r() * COAT.length) | 0]]); };
    for (const Hm of def.sites.filter((s) => s.t === 'hamlet')) for (let k = 0; k < Hm.n * 3; k++) { const a = r() * 6.28, d = (Hm.ring || 0) + r() * (Hm.r - (Hm.ring || 0)); person(Hm.x + Math.sin(a) * d, Hm.z + Math.cos(a) * d); }
    for (const L of def.lakes || []) for (let k = 0; k < 26; k++) { const a = r() * 6.28, d = r() * (L[2] - 4); ppl.push([L[0] + Math.sin(a) * d, H(L[0], L[1]), L[1] + Math.cos(a) * d, 0.95, 0.95, 0, COAT[(r() * COAT.length) | 0]]); }
    for (const F of def.plazas || []) for (let k = 0; k < 44; k++) { const a = r() * 6.28, d = 6 + r() * (F[2] - 8); person(F[0] + Math.sin(a) * d, F[1] + Math.cos(a) * d); }
    for (const L of I.paths) for (let k = 0; k < 8; k++) { const i = Math.floor(r() * (L.length - 1)), t = r(); person(lerp(L[i][0], L[i + 1][0], t) + (r() - 0.5) * 2, lerp(L[i][1], L[i + 1][1], t) + (r() - 0.5) * 2); }
    if (P.pier) for (let k = 0; k < 7; k++) { const t = r(); person(lerp(P.pier[0][0], P.pier[1][0], t) + (r() - 0.5), lerp(P.pier[0][1], P.pier[1][1], t), 1.1); }
    addPeople(ppl); addBoats(P.pier, def.sails == null ? 3 : def.sails, ['#f5f0e4', '#c8452a', '#e8b23a']); iceFloes(TOUCH ? 90 : 170, def.seed);
    if (def.mist) addMists(def.mist[0], def.mist[1], 10, def.mist[2]);
    // ce qui s'allume à la fin de la tournée : la lampe du phare et son faisceau, les guirlandes et l'étoile du sapin, la cloche
    if (P.beaconAt) {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(P.beaconR, P.beaconR, 2.0, 12), new THREE.MeshBasicMaterial({ color: 0x2a3344 })); lamp.position.copy(P.beaconAt); world.add(lamp); I.beacon = { lamp, beams: new THREE.Group() }; I.beacon.beams.position.copy(P.beaconAt);
      for (const s of [0, Math.PI]) { const g = new THREE.ConeGeometry(7, 150, 20, 10, true).translate(0, -75, 0), gp = g.attributes.position, gc = [];
        for (let i = 0; i < gp.count; i++) { const k = Math.pow(1 + gp.getY(i) / 150, 2.2); gc.push(k, k * 0.93, k * 0.72); } g.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); g.rotateZ(Math.PI / 2 + 0.03).rotateY(s);
        I.beacon.beams.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }))); }
      I.beacon.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.halo, color: lin('#ffe2a0'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); I.beacon.halo.position.copy(P.beaconAt); I.beacon.halo.scale.setScalar(22); I.beacon.halo.renderOrder = 4; for (const b of I.beacon.beams.children) b.renderOrder = 4; world.add(I.beacon.halo);
      world.add(I.beacon.beams);
    }
    if (P.garland) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.garland.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(P.garland.col, 3)); I.garland = new THREE.Points(g, new THREE.PointsMaterial({ map: TX.halo, size: 4.6, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); world.add(I.garland);
      I.star = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.halo, color: lin('#ffe9a0'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); I.star.position.copy(P.starAt); I.star.scale.setScalar(16); world.add(I.star); }
    if (def.bonfire && P.fire) { I.bonfire = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.halo, color: lin('#ff8a3a'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); I.bonfire.position.copy(P.fire).y += 2.5; world.add(I.bonfire); }
    const main = def.sites.find((s) => s.t === 'hamlet');
    I.places.unshift({ name: 'Toute l’île', view: { tx: 0, ty: def.home ? 3 : 10, tz: def.home ? 4 : 10, yaw: def.yaw == null ? 0.32 : def.yaw, pitch: 0.46, dist: def.dist || 345 } });
    if (main) I.places.push({ name: def.hamletName || 'Le hameau', text: def.hamletText || 'Des maisons de bois peintes, serrées contre le vent.', view: { tx: main.x, ty: 5, tz: main.z, yaw: 0.45, pitch: 0.4, dist: 74 } });
    I.startAt = P.pier ? new THREE.Vector3(P.pier[1][0], 1.1, P.pier[1][1] - 2.6) : new THREE.Vector3(main.x, H(main.x, main.z), main.z);
    if (def.home) I.places.push({ name: 'L’igloo', text: def.story, view: { tx: 2, ty: 3, tz: 6, yaw: 0.35, pitch: 0.3, dist: 46 } });
  }

  const ISLANDS = [
    { id: 'port', name: 'L’Archipel du Tri', season: 'hiver', week: 'Épisode 3 · dès le 9 décembre', seed: 21, aurora: false, forest: 0.8, treeline: 44, clear: [[54, 59, 17]], hamletName: 'Le port', hamletText: 'Des maisons rouges, ocre et bleues autour du puits, un ponton et des séchoirs à poisson.',
      story: 'Sur l’Archipel du Tri, la Grande Trieuse s’est détraquée et le givre a soufflé les lanternes du port. Flocon les rallume avant la nuit, pour que les barques et les colis retrouvent leur route.', reward: 'Le phare se rallume : les barques retrouvent le port.',
      shape: { coast: 112, rough: 56, sx: 0.9, sz: 1.08, lift: 11, seed: 21, ox: 3.1, oz: 9.4, peaks: [[-48, -34, 40, 30]], flats: [[16, 62, 2.6, 19, 31], [-30, 34, 13, 8, 15]], islets: [[122, 60, 9, 7]] },
      paths: [[[16, 84], [16, 62], [10, 46], [-12, 38], [-22, 36]], [[16, 62], [40, 58], [66, 54]]],
      sites: [{ t: 'well', x: 17, z: 66 }, { t: 'chapel', x: -31, z: 33, ry: 0.5, name: 'la chapelle des marins' }, { t: 'lighthouse', x: 122, z: 60, h: 20 }, { t: 'bridge', x: 122, z: 60, tx: 80, tz: 52 }, { t: 'pier', x: 16, z: 70, dx: -0.1, dz: 1, len: 24 },
        { t: 'racks', x: 40, z: 68, ry: 0.3 }, { t: 'boathouse', x: -8, z: 74, ry: 0.1, clue: 'Derrière la remise, près de la barque retournée' }, { t: 'snowman', x: 30, z: 48 }, { t: 'cairn', x: -48, z: -34 }, { t: 'bench', x: -74, z: 6, ry: -1.6, clue: 'Sur le banc qui regarde le large' },
        { t: 'campfire', x: -24, z: 72, clue: 'Près du feu des pêcheurs, sur la grève' }, { t: 'signpost', x: 10, z: 46, clue: 'Au carrefour, sous le poteau indicateur' }, { t: 'cabin', x: 40, z: -38, ry: 0.6, clue: 'Devant la cabane du trappeur' }, { t: 'logpile', x: 48, z: -44, ry: 0.4, clue: 'Derrière le tas de bûches du trappeur' },
        { t: 'hamlet', x: 16, z: 62, r: 17, n: 14, seed: 5 }] },
    { id: 'sapins', name: 'Le fort du Golem', season: 'hiver', bonfire: true, week: 'Le final · dès le 15 décembre', seed: 33, aurora: true, forest: 1.25, sparse: 0.26, treeline: 46, hamletName: 'Les cabanes du lac', hamletText: 'Huit cabanes de rondins tournées vers le lac gelé, où tout le monde patine.',
      story: 'Tout au nord, sur le lac gelé, le Golem de givre vit seul dans son fort de glace. Flocon rallume le chemin du lac avant le grand final.', reward: 'Le grand feu de la veillée s’embrase, et une aurore se lève sur la forêt.',
      shape: { coast: 116, rough: 40, lift: 12, seed: 33, ox: 1.7, oz: 5.2, peaks: [[46, -48, 32, 26], [-56, -26, 22, 22]], flats: [[0, 8, 6, 28, 38], [-4, 68, 3, 13, 23]], islets: [[-116, 52, 9, 6.5]] },
      lakes: [[0, 8, 24]], paths: [[[-4, 86], [-4, 68], [-2, 40]], [[30, 10], [48, 14]]],
      sites: [{ t: 'cabin', x: 54, z: 16, ry: -1.2, clue: 'À la porte de la scierie', big: true }, { t: 'logpile', x: 62, z: 26, ry: 0.5, clue: 'Derrière le tas de bûches de la scierie' }, { t: 'logpile', x: 60, z: 6, ry: 1.2 }, { t: 'watchtower', x: 46, z: -48 }, { t: 'cairn', x: -56, z: -26, clue: 'Sur la butte de l’ouest, près du cairn' },
        { t: 'bridge', x: -116, z: 52, tx: -74, tz: 40 }, { t: 'cabin', x: -116, z: 52, ry: 1.2, clue: 'Devant la cabane de l’ermite, sur l’îlot' }, { t: 'pier', x: -4, z: 74, dx: 0.1, dz: 1, len: 20 }, { t: 'campfire', x: 16, z: 38, clue: 'Près du feu de la veillée, au bord du lac' },
        { t: 'snowman', x: -24, z: 30, clue: 'À côté du bonhomme de neige des patineurs' }, { t: 'bench', x: -27.5, z: 6, ry: 1.57, clue: 'Sur le banc de la patinoire' }, { t: 'signpost', x: -2, z: 46, clue: 'Sur le sentier du lac, au poteau indicateur' }, { t: 'sled', x: 30, z: -12, ry: 0.8 }, { t: 'well', x: -9, z: 64 }, { t: 'hole', x: 6, z: 2 },
        { t: 'hamlet', x: 0, z: 8, r: 37, ring: 30, n: 8, log: true, face: true, seed: 9 }, { t: 'hamlet', x: -4, z: 68, r: 12, n: 4, log: true, seed: 4 }] },
    { id: 'mont', name: 'Les Monts Givrés', season: 'hiver', week: 'Épisode 1 · dès le 1er décembre', seed: 47, aurora: true, forest: 0.9, treeline: 52, mist: [-10, -26, 44], hamletName: 'Le hameau du pied', hamletText: 'Sept maisons au pied du grand escalier, là où les pèlerins laissent leurs barques.',
      story: 'Dans les Monts Givrés, un éclat de givre a rendu le Yéti grognon et soufflé toutes les lanternes. Flocon grimpe les rallumer une à une, avant d’aller le trouver là-haut.', reward: 'La cloche dégèle et sonne : on l’entend de toutes les îles, sous l’aurore.',
      shape: { coast: 106, rough: 50, lift: 12, seed: 47, ox: 8.3, oz: 2.6, peaks: [[-10, -26, 76, 33]], tops: [[-6.5, -24.5, 9, 16]], flats: [[18, 10, 40, 12, 18], [18, 86, 2.6, 14, 25], [-46, 26, 16, 7, 12]], islets: [[102, -70, 8, 6.5]], ramps: [{ pts: [[18, 70], [20, 50], [19, 32], [18, 23]], y0: 2.6, y1: 40 }] },
      paths: [[[18, 102], [18, 86], [18, 70]], [[18, 70], [-10, 58], [-34, 40], [-44, 30]]],
      sites: [{ t: 'chapel', x: 14, z: 8, ry: -0.15, name: 'la chapelle du monastère' }, { t: 'belltower', x: 27, z: 15 }, { t: 'stairs', pts: [[18, 70], [20, 50], [19, 32], [18, 23]], y0: 2.6, y1: 40, toro: 9 }, { t: 'signpost', x: 21.5, z: 72, clue: 'Au pied du grand escalier' },
        { t: 'pier', x: 18, z: 94, dx: 0.05, dz: 1, len: 22 }, { t: 'spring', x: -46, z: 26, r: 4.6 }, { t: 'cairn', x: -10, z: -26, clue: 'Au sommet du mont, près du cairn' }, { t: 'bridge', x: 102, z: -70, tx: 62, tz: -42 }, { t: 'cabin', x: 102, z: -70, ry: -0.9, clue: 'Devant l’ermitage, sur l’îlot' },
        { t: 'bench', x: 27, z: 2.5, ry: 2.2, clue: 'Sur le banc du belvédère, derrière la chapelle' }, { t: 'snowman', x: 8, z: 80 }, { t: 'well', x: 24, z: 84 }, { t: 'campfire', x: -18, z: 62, clue: 'Près du feu des pèlerins, sur le sentier de la source' }, { t: 'hamlet', x: 18, z: 86, r: 13, n: 7, seed: 12 }] },
    { id: 'etoile', name: 'Le village de Noël', season: 'hiver', week: 'Épisode 2 · dès le 4 décembre', seed: 59, aurora: true, forest: 0.85, treeline: 40, hamletName: 'Le village', hamletText: 'Les maisons des lutins de l’atelier, entre le marché et le ponton.',
      story: 'Au village de Noël, le Gros Bonhomme et ses bonshommes grognons encerclent le grand sapin. Flocon rallume les lanternes du village : quand toutes brilleront, l’étoile se rallumera.', reward: 'L’étoile se rallume, les guirlandes aussi : le village reprend courage.',
      shape: { coast: 112, rough: 34, lift: 9, seed: 59, ox: 5.9, oz: 7.7, peaks: [[-58, -50, 26, 24], [60, -46, 20, 22]], flats: [[0, 16, 5, 31, 41], [-42, -4, 8, 14, 21], [34, 66, 3, 15, 25]] },
      plazas: [[0, 16, 30]], paths: [[[8, 46], [16, 58], [34, 66]], [[-28, 8], [-40, 2]], [[34, 66], [36, 88]]],
      sites: [{ t: 'bigtree', x: 0, z: 16, h: 32 }, { t: 'stalls', x: 0, z: 16, r: 20, n: 10 }, { t: 'workshop', x: -42, z: -6, ry: 0.7 }, { t: 'gifts', x: -24, z: -16 }, { t: 'pier', x: 36, z: 74, dx: 0.15, dz: 1, len: 22 }, { t: 'sled', x: 14, z: -10, ry: 0.5 }, { t: 'mailbox', x: -14, z: 40 },
        { t: 'snowman', x: 20, z: 30, clue: 'À côté du bonhomme de neige de la place' }, { t: 'snowman', x: -17, z: 2, clue: false }, { t: 'cairn', x: -58, z: -50 }, { t: 'bench', x: 60, z: -46, ry: 0.4, clue: 'Sur le banc de la colline de l’est' }, { t: 'well', x: 30, z: 62 },
        { t: 'signpost', x: 16, z: 58, clue: 'Au poteau indicateur, entre la place et le village' }, { t: 'campfire', x: -54, z: 40, clue: 'Près du feu de la grève, à l’ouest' }, { t: 'hamlet', x: 34, z: 66, r: 14, n: 9, seed: 21 }, { t: 'hamlet', x: 0, z: 16, r: 40, ring: 34, n: 6, face: true, seed: 22 }] },
    { id: 'igloo', home: true, name: 'L’igloo de Mamie', season: 'hiver', week: 'Là où tout commence', seed: 71, aurora: false, forest: 0.07, sparse: 0.3, treeline: 30, sails: 0, dist: 150, yaw: 0.4, clear: [[7, 17, 19]],
      story: 'Mamie Banquise y tricote au coin du feu. C’est d’ici que Flocon part pour sa Grande Quête.', reward: '',
      shape: { coast: 46, rough: 16, lift: 4.5, seed: 71, ox: 2.2, oz: 4.1, peaks: [[-16, -14, 7, 11]], flats: [[4, 7, 2.4, 14, 21]] },
      paths: [[[12, 26], [10, 16], [4, 10]]],
      sites: [{ t: 'igloo', x: 1, z: 2 }, { t: 'campfire', x: 10.5, z: 8.5, clue: 'Près du feu de Mamie' }, { t: 'pier', x: 12, z: 22, dx: 0.15, dz: 1, len: 14 }, { t: 'bench', x: -8, z: 10, ry: 0.5, clue: 'Sur le banc de Mamie' }, { t: 'snowman', x: -9, z: 0, clue: 'À côté du bonhomme de neige de Flocon' }] },
    { id: 'momiji', name: 'Momiji', season: 'automne', week: 'L’île d’essai, en automne', seed: 7, custom: true,
      story: 'Avant l’hiver, Flocon s’entraîne sur l’île aux érables : douze lanternes de papier à rallumer entre la pagode, le château et le village.', reward: 'Toutes les lanternes brillent sur l’île aux érables.' }
  ];
