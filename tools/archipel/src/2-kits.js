
  // ================================================================ pièces communes : portique, lanterne de pierre, fenêtres, pont, ponton, bateaux
  function torii(x, y, z, ry, s) {
    at(x, y, z, ry, () => {
      for (const sx of [-1, 1]) { cyl('black', sx * 1.3 * s, -0.6 * s, 0, 0.26 * s, 0.3 * s, 1.0 * s, 8); cyl('verm', sx * 1.3 * s, 0.2 * s, 0, 0.15 * s, 0.19 * s, 3.5 * s, 10); }
      bx('verm', 0, 2.62 * s, 0, 3.3 * s, 0.24 * s, 0.2 * s); bx('verm', 0, 2.86 * s, 0, 0.2 * s, 0.6 * s, 0.14 * s);
      bx('verm', 0, 3.5 * s, 0, 3.7 * s, 0.26 * s, 0.34 * s);
      seg('black', [-2.25 * s, 3.98 * s, 0], [-1.2 * s, 3.84 * s, 0], 0.46 * s, 0.17 * s); seg('black', [-1.2 * s, 3.84 * s, 0], [1.2 * s, 3.84 * s, 0], 0.46 * s, 0.17 * s); seg('black', [1.2 * s, 3.84 * s, 0], [2.25 * s, 3.98 * s, 0], 0.46 * s, 0.17 * s);
    });
  }
  function toro(x, y, z, s) {
    at(x, y, z, 0, () => { bx('stone', 0, -0.6, 0, 0.62 * s, 0.85, 0.62 * s); cyl('stone', 0, 0.25, 0, 0.13 * s, 0.17 * s, 1.0 * s, 6); bx('stone', 0, 0.25 + s, 0, 0.66 * s, 0.12 * s, 0.66 * s); bx('win', 0, 0.37 + s, 0, 0.4 * s, 0.38 * s, 0.4 * s);
      add('stone', new THREE.ConeGeometry(0.62 * s, 0.36 * s, 4), T(0, 0.93 + s * 1.0, 0, Math.PI / 4)); ball('stone', 0, 1.14 + s, 0, 0.09 * s); glow(0, 0.55 + s, 0); });
  }
  function windows(hx, hz, y, n, w, h) {
    for (let s = 0; s < 4; s++) { const L = s % 2 ? hz : hx, off = s % 2 ? hx : hz; for (let i = 0; i < n; i++) { const p = (i + 0.5) / n * 2 * L - L; const [x, z] = s === 0 ? [p, off] : s === 1 ? [off, p] : s === 2 ? [p, -off] : [-off, p]; bx('win', x, y, z, s % 2 ? 0.12 : w, h, s % 2 ? w : 0.12); bx('wood', x, y - 0.1, z, s % 2 ? 0.2 : w + 0.24, 0.1, s % 2 ? w + 0.24 : 0.2); } }
  }
  // un pont en arc d'une rive à l'autre ; rend sa longueur et son milieu
  function arcBridge(a1, b1, rise, rail) {
    const NB = 16, bp = (t) => [lerp(a1[0], b1[0], t), 1.3 + Math.sin(Math.PI * t) * rise, lerp(a1[1], b1[1], t)], ry = Math.atan2(b1[0] - a1[0], b1[1] - a1[1]);
    for (let k = 0; k < NB; k++) { const A = bp(k / NB), B = bp((k + 1) / NB); seg('woodl', A, B, 2.6, 0.2); for (const sd of [-1, 1]) { seg(rail, A, B, 0.12, 0.12, sd * 1.25, 0.95); seg(rail, A, B, 0.09, 0.09, sd * 1.25, 0.55); seg(rail, [A[0] + Math.cos(ry) * 1.25 * sd, A[1], A[2] - Math.sin(ry) * 1.25 * sd], [A[0] + Math.cos(ry) * 1.25 * sd, A[1] + 1.05, A[2] - Math.sin(ry) * 1.25 * sd], 0.14, 0.14); } }
    for (let k = 1; k < NB; k += 3) for (const sd of [-1, 1]) { const A = bp(k / NB); cyl(rail === 'verm' ? 'verm' : 'wood', A[0] + Math.cos(ry) * 1.25 * sd, -3.5, A[2] - Math.sin(ry) * 1.25 * sd, 0.16, 0.18, A[1] + 3.5, 8); }
    return { len: Math.hypot(b1[0] - a1[0], b1[1] - a1[1]), mid: bp(0.5), at: bp };
  }
  function pier(from, dx, dz, len) {
    const s0 = march(from[0], from[1], dx, dz, (h) => h < 0.7), L = Math.hypot(dx, dz), dir = [dx / L, dz / L], e0 = [s0[0] + dir[0] * len, s0[1] + dir[1] * len];
    seg('woodl', [s0[0] - dir[0] * 2, 1.0, s0[1] - dir[1] * 2], [e0[0], 1.0, e0[1]], 2.6, 0.18);
    for (let k = 0; k <= 7; k++) for (const sd of [-1, 1]) cyl('wood', lerp(s0[0], e0[0], k / 7) + dir[1] * 1.2 * sd, -4, lerp(s0[1], e0[1], k / 7) - dir[0] * 1.2 * sd, 0.14, 0.16, 5.5, 6);
    return [s0, e0];
  }
  function makeBoat(withSail, cabCol) {
    const hullC = lin('#6a4630'), g = new THREE.Group(), hull = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: hullC, roughness: 0.8, side: THREE.DoubleSide }));
    hull.scale.set(1.1, 0.9, 3.6); hull.position.y = 0.55; hull.castShadow = true; g.add(hull);
    const deck = new THREE.Mesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: lin('#b08c66') })); deck.scale.set(1.05, 1, 3.5); deck.position.y = 0.5; g.add(deck);
    if (withSail) { const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 6.4, 5), new THREE.MeshStandardMaterial({ color: hullC })); mast.position.set(0, 3.6, 0.3); g.add(mast);
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([0, 6.6, 0.25, 0, 1.2, 0.25, 0.5, 1.2, -2.7, 0, 6.2, 0.4, 0.35, 1.4, 2.6, 0, 1.4, 0.4], 3)); sg.computeVertexNormals();
      const s = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: lin(cabCol || '#f5f0e4'), side: THREE.DoubleSide, roughness: 0.9 })); s.castShadow = true; g.add(s); }
    else { const cab = new THREE.Mesh(boxG(1.3, 0.9, 1.6), new THREE.MeshStandardMaterial({ color: lin(cabCol || '#e9e2d2'), map: TX.plaster })); cab.position.set(0, 1.0, -0.6); cab.castShadow = true; g.add(cab); }
    return g;
  }
  function addBoats(pierEnds, sails, cols) {
    for (let k = 0; k < sails; k++) { const b = makeBoat(true, cols && cols[k % cols.length]); world.add(b); const wake = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 13).rotateX(-Math.PI / 2).translate(0, 0.06, -9), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false })); wake.renderOrder = 3; b.add(wake); (I.wakes = I.wakes || []).push(wake.material); I.boats.push({ g: b, r: 175 + k * 17 + (k % 2) * 30, a: k * 1.37 + 0.5, v: (k % 2 ? -1 : 1) * (0.012 + k * 0.002), ph: k * 2.1 }); }
    if (!pierEnds) return;
    const pd = [pierEnds[1][0] - pierEnds[0][0], pierEnds[1][1] - pierEnds[0][1]], pl = Math.hypot(pd[0], pd[1]), CC = ['#e9e2d2', '#c8452a', '#3f6a8a', '#d9a441'];
    for (let k = 0; k < 4; k++) { const b = makeBoat(false, CC[k]), t = 0.45 + k * 0.17, sd = k % 2 ? 1 : -1; b.position.set(lerp(pierEnds[0][0], pierEnds[1][0], t) + pd[1] / pl * 3.2 * sd, 0, lerp(pierEnds[0][1], pierEnds[1][1], t) - pd[0] / pl * 3.2 * sd); b.rotation.y = Math.atan2(pd[0], pd[1]) + (k % 2 ? 0.1 : -0.08); b.scale.setScalar(0.8); world.add(b); I.boats.push({ g: b, moored: true, ph: k * 1.7 }); }
  }
  function addMists(cx, cz, n, y0) { for (let k = 0; k < n; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.cloud, transparent: true, opacity: 0.5, depthWrite: false, fog: false })); sp.scale.set(52 + (k % 3) * 22, 26 + (k % 2) * 10, 1); world.add(sp); I.mists.push({ sp, a: k * 0.83, r: 26 + (k % 4) * 9, y: y0 + (k % 5) * 6.5, v: 0.012 + (k % 3) * 0.006, cx, cz }); } }
  // les habitants : de petites silhouettes, une couleur de manteau chacune
  const personGeo = (() => { const out = { p: [], n: [], c: [] }; const pushG = (g, c) => { g = g.toNonIndexed(); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { out.p.push(p.getX(i), p.getY(i), p.getZ(i)); out.n.push(n.getX(i), n.getY(i), n.getZ(i)); out.c.push(c[0], c[1], c[2]); } };
    pushG(new THREE.CylinderGeometry(0.2, 0.3, 1.25, 7).translate(0, 0.62, 0), [1, 1, 1]); pushG(new THREE.SphereGeometry(0.19, 8, 6).translate(0, 1.44, 0), [0.75, 0.55, 0.42]); return geoFrom(out); })();
  function addPeople(list) { if (list.length) I.people = inst(personGeo, list, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })); I.P.people = list.length; }

  // ================================================================ kit japonais (l'île d'automne)
  function pagoda() {
    talus(0, -2.5, 0, 6.6, 6.6, 8.2, 8.2, 3.6); bx('stone', 0, 0.9, 0, 13.2, 0.3, 13.2);
    for (let i = 0; i < 4; i++) at(0, 0, 0, i * Math.PI / 2, () => { for (let k = 0; k < 4; k++) bx('stone', 0, 0.9 - k * 0.3, 6.9 + k * 0.45, 3.4, 0.3, 0.5); });
    let y = 1.2, w = 7.2;
    for (let i = 0; i < 5; i++) {
      const nw = w - 0.75, hw = w / 2;
      bx('plaster', 0, y, 0, w - 0.3, 3, w - 0.3);
      for (const a of [-1, -0.34, 0.34, 1]) for (const b of [-1, 1]) { bx('verm', a * hw, y, b * hw, 0.3, 3, 0.3); if (Math.abs(a) < 1) bx('verm', b * hw, y, a * hw, 0.3, 3, 0.3); }
      for (const yy of [y, y + 1.9, y + 2.72]) for (const b of [-1, 1]) { bx('verm', 0, yy, b * hw, w + 0.3, 0.26, 0.24); bx('verm', b * hw, yy, 0, 0.24, 0.26, w + 0.3); }
      for (let s = 0; s < 4; s++) at(0, 0, 0, s * Math.PI / 2, () => { bx('wood', 0, y + 0.26, hw + 0.02, hw * 0.6, 1.64, 0.08); for (const a of [-0.67, 0.67]) bx('win', a * hw, y + 2.16, hw + 0.02, hw * 0.5, 0.5, 0.06); });
      bx('wood', 0, y - 0.2, 0, w + 2.3, 0.2, w + 2.3);
      const rr = hw + 1.05;
      for (let s = 0; s < 4; s++) at(0, 0, 0, s * Math.PI / 2, () => { bx('verm', 0, y + 0.72, rr, rr * 2, 0.1, 0.1); bx('verm', 0, y + 0.4, rr, rr * 2, 0.07, 0.07); for (let k = -3; k <= 3; k++) bx('verm', k / 3 * rr, y, rr, 0.1, 0.78, 0.1); });
      bx('wood', 0, y + 3, 0, w + 1.3, 0.4, w + 1.3); bx('wood', 0, y + 3.4, 0, w + 2.7, 0.3, w + 2.7);
      for (let s = 0; s < 4; s++) at(0, 0, 0, s * Math.PI / 2, () => { for (let k = -4; k <= 4; k++) bx('verm', k / 4 * (hw + 0.9), y + 3.1, hw + 1.0, 0.2, 0.3, 0.9); });
      roof('tile', 0, y + 3.8, 0, i < 4 ? nw / 2 + 0.1 : 0.18, i < 4 ? nw / 2 + 0.1 : 0.18, hw + 3.1, hw + 3.1, i < 4 ? 1.5 : 3.3, 1.0);
      for (const a of [-1, 1]) for (const b of [-1, 1]) glow(a * (hw + 2.6), y + 3.6, b * (hw + 2.6));
      y += i < 4 ? 4.55 : 7.1; w = nw;
    }
    ball('gold', 0, y + 0.1, 0, 0.55, null, 0.3); cyl('gold', 0, y, 0, 0.1, 0.13, 6.6, 6);
    for (let k = 0; k < 9; k++) cyl('gold', 0, y + 0.9 + k * 0.52, 0, 0.62 - k * 0.045, 0.66 - k * 0.045, 0.1, 12);
    ball('gold', 0, y + 6.2, 0, 0.22); ball('gold', 0, y + 6.7, 0, 0.14, null, 0.34);
    return y + 7;
  }
  function hall(hx, hz, hh, rh, mat) {
    talus(0, -2.4, 0, hx + 1.0, hz + 1.0, hx + 1.9, hz + 1.9, 3.2); bx('stone', 0, 0.6, 0, hx * 2 + 2, 0.2, hz * 2 + 2);
    for (let k = 0; k < 3; k++) bx('stone', 0, 0.5 - k * 0.27, hz + 1.3 + k * 0.42, 3.6, 0.27, 0.46);
    bx('plaster', 0, 0.8, 0, hx * 2, hh, hz * 2); bx('wood', 0, 0.8, 0, hx * 2 + 0.06, hh * 0.3, hz * 2 + 0.06);
    const n = Math.round(hx / 1.1);
    for (let k = -n; k <= n; k++) for (const b of [-1, 1]) bx('verm', k / n * hx, 0.8, b * hz, 0.3, hh, 0.3);
    for (const b of [-1, 1]) for (const a of [-1, 1]) bx('verm', b * hx, 0.8, a * hz * 0.4, 0.3, hh, 0.3);
    for (const b of [-1, 1]) { bx('verm', 0, 0.8 + hh - 0.3, b * hz, hx * 2 + 0.4, 0.3, 0.3); bx('verm', b * hx, 0.8 + hh - 0.3, 0, 0.3, 0.3, hz * 2 + 0.4); }
    bx('wood', 0, 0.9, hz + 0.03, 2.4, hh - 0.6, 0.1); for (const a of [-0.62, 0.62]) bx('win', a * hx, 1.6, hz + 0.04, hx * 0.36, hh - 1.6, 0.06);
    bx('wood', 0, 0.8 + hh, 0, hx * 2 + 1.6, 0.4, hz * 2 + 1.6);
    roof(mat || 'tile', 0, 1.3 + hh, 0, hx * 0.5, 0.06, hx + 2.3, hz + 2.3, rh, 0.9);
    bx('black', 0, 1.3 + hh + rh - 0.12, 0, hx + 0.5, 0.36, 0.42); for (const a of [-1, 1]) cone('gold', a * (hx * 0.5 + 0.2), 1.55 + hh + rh, 0, 0.2, 0.7, 5);
    for (const a of [-1, 1]) glow(a * (hx + 1.8), 1.0 + hh, hz + 1.8);
  }
  function tier(y, hx, hz, hh, nx, nz) {
    bx('plaster', 0, y, 0, hx * 2, hh, hz * 2); bx('wood', 0, y, 0, hx * 2 + 0.1, hh * 0.46, hz * 2 + 0.1);
    for (let s = 0; s < 4; s++) { const L = s % 2 ? hz : hx, off = s % 2 ? hx : hz, n = s % 2 ? nz : nx; for (let i = 0; i < n; i++) { const p = (i + 0.5) / n * 2 * L - L; const [x, z] = s === 0 ? [p, off] : s === 1 ? [off, p] : s === 2 ? [p, -off] : [-off, p]; bx('win', x, y + hh * 0.56, z, s % 2 ? 0.14 : 0.9, hh * 0.26, s % 2 ? 0.9 : 0.14); } }
  }
  const dormer = (x, y, z, ry, w, h, d) => { at(x, y, z, ry, () => { add('tile', new THREE.ConeGeometry(1, 1, 4), M4().compose(new THREE.Vector3(0, h / 2, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 4, 0)), new THREE.Vector3(w, h, d))); bx('plaster', 0, 0.1, d * 0.56, w * 0.5, h * 0.36, 0.12); bx('win', 0, 0.16, d * 0.6, w * 0.16, h * 0.2, 0.1); }); };
  function castle() {
    talus(0, -3, 0, 9.4, 8.2, 12.6, 11.4, 10.6);
    let y = 7.6;
    tier(y, 8.8, 7.6, 4.2, 6, 5); roof('tile', 0, y + 4.2, 0, 6.5, 5.4, 11.4, 10.2, 2.3, 1.0);
    dormer(0, y + 4.5, 7.4, 0, 4.6, 3.0, 3.6); dormer(0, y + 4.5, -7.4, Math.PI, 4.6, 3.0, 3.6);
    y += 5.6; tier(y, 6.4, 5.3, 3.8, 5, 4); roof('tile', 0, y + 3.8, 0, 4.7, 3.7, 8.8, 7.7, 2.1, 0.9);
    dormer(5.6, y + 4.0, 0, Math.PI / 2, 3.6, 2.5, 3.0); dormer(-5.6, y + 4.0, 0, -Math.PI / 2, 3.6, 2.5, 3.0);
    y += 5.1; tier(y, 4.5, 3.5, 3.5, 4, 3);
    for (let s = 0; s < 4; s++) at(0, 0, 0, s * Math.PI / 2, () => { const L = s % 2 ? 3.5 : 4.5, o = (s % 2 ? 4.5 : 3.5) + 0.7; bx('wood', 0, y + 1.55, o - 0.35, L * 2 + 1.4, 0.14, 0.9); bx('verm', 0, y + 2.3, o, L * 2 + 1.4, 0.1, 0.1); for (let k = -4; k <= 4; k++) bx('verm', k / 4 * (L + 0.7), y + 1.6, o, 0.1, 0.72, 0.1); });
    roof('tile', 0, y + 3.5, 0, 2.7, 0.06, 7.0, 6.0, 3.5, 1.1);
    bx('black', 0, y + 6.85, 0, 5.6, 0.4, 0.5);
    for (const a of [-1, 1]) { cone('gold', a * 2.7, y + 7.2, 0, 0.3, 1.0, 5); ball('gold', a * 2.5, y + 7.3, 0, 0.26); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { glow(a * 10.5, 12, b * 9.4); glow(a * 8, 17, b * 7); }
    return y + 8;
  }
  function turret(x, y, z, ry) { at(x, y, z, ry, () => { talus(0, -3, 0, 3.4, 3.4, 4.6, 4.6, 4.6); bx('plaster', 0, 1.6, 0, 6, 2.8, 6); bx('wood', 0, 1.6, 0, 6.1, 1.2, 6.1); windows(3, 3, 3.1, 2, 0.8, 0.7); roof('tile', 0, 4.4, 0, 1.9, 1.9, 4.6, 4.6, 1.5, 0.6); bx('plaster', 0, 5.2, 0, 3.6, 2.2, 3.6); windows(1.8, 1.8, 6.1, 1, 0.8, 0.6); roof('tile', 0, 7.4, 0, 0.9, 0.06, 3.3, 3.3, 2.1, 0.7); glow(0, 4.2, 4.4); }); }
  function minka(x, z, ry, w, d, thatch, r) {
    at(x, H(x, z), z, ry, () => {
      bx('stone', 0, -1.6, 0, w + 0.7, 1.9, d + 0.7);
      bx('plaster', 0, 0.3, 0, w, 2.7, d); bx('wood', 0, 0.3, 0, w + 0.06, 0.9, d + 0.06);
      for (let k = 0; k <= 4; k++) for (const b of [-1, 1]) bx('wood', (k / 4 - 0.5) * w, 0.3, b * d / 2, 0.2, 2.7, 0.2);
      for (const b of [-1, 1]) bx('wood', 0, 2.8, b * d / 2, w + 0.2, 0.2, 0.2);
      bx('wood', -w * 0.18, 0.4, d / 2 + 0.03, 1.2, 1.9, 0.08); bx('win', w * 0.24, 1.3, d / 2 + 0.03, 1.3, 0.9, 0.06); bx('win', 0, 1.3, -d / 2 - 0.03, 1.5, 0.9, 0.06);
      bx('woodl', 0, 0.3, d / 2 + 0.7, w * 0.9, 0.16, 1.3);
      roof(thatch ? 'thatch' : 'tile', 0, 3.1, 0, w * 0.28, 0.05, w / 2 + 1.0, d / 2 + 1.0, thatch ? 2.9 : 2.1, thatch ? 0.2 : 0.55);
      bx(thatch ? 'wood' : 'black', 0, 3.1 + (thatch ? 2.8 : 2.0), 0, w * 0.56 + 0.5, 0.26, 0.4);
      if (r > 0.45) glow(w * 0.24, 1.8, d / 2 + 0.6);
    });
  }

  // ================================================================ kit nordique (les îles d'hiver)
  const NC = { red: lin('#a8382c'), ochre: lin('#d9a441'), blue: lin('#3f6a8a'), white: lin('#ece7dc'), green: lin('#4f6b4a'), tar: lin('#4a3c34'), teal: lin('#3c7c7c'), rose: lin('#c8707a') };
  const HOUSE_COLS = ['red', 'ochre', 'blue', 'white', 'green', 'red', 'teal', 'ochre', 'tar', 'rose'];
  // une maison de bois : planches peintes, encadrements blancs, toit à deux pans enneigé, cheminée
  function nhouse(x, z, ry, w, d, wh, colName, o) {
    o = o || {}; const col = NC[colName] || NC.red, key = o.log ? 'log' : 'plank', rh = d * 0.42 + 0.5;
    at(x, o.y == null ? H(x, z) : o.y, z, ry, () => {
      bx('stone', 0, -1.8, 0, w + 0.5, 2.1, d + 0.5);
      bx(key, 0, 0.3, 0, w, wh, d, 0, o.log ? null : col);
      if (!o.log) for (const a of [-1, 1]) for (const b of [-1, 1]) bx('plank', a * w / 2, 0.3, b * d / 2, 0.24, wh, 0.24);
      bx('wood', -w * 0.2, 0.3, d / 2 + 0.04, 1.1, 2.0, 0.1); bx('plank', -w * 0.2, 2.3, d / 2 + 0.05, 1.4, 0.14, 0.1); bx('stone', -w * 0.2, 0.05, d / 2 + 0.7, 1.6, 0.26, 1.0);
      const nwz = Math.max(1, Math.round(w / 3.2));
      for (let i = 0; i < nwz; i++) { const px = (i + 0.5) / nwz * w - w / 2; if (Math.abs(px + w * 0.2) > 1.3) { bx('win', px, 1.25, d / 2 + 0.04, 0.9, 1.0, 0.08); bx('plank', px, 1.15, d / 2 + 0.03, 1.14, 1.2, 0.05); } bx('win', px, 1.25, -d / 2 - 0.04, 0.9, 1.0, 0.08); bx('plank', px, 1.15, -d / 2 - 0.03, 1.14, 1.2, 0.05); }
      for (const a of [-1, 1]) { bx('win', a * (w / 2 + 0.04), 1.25, 0, 0.08, 1.0, 0.9); bx('plank', a * (w / 2 + 0.03), 1.15, 0, 0.05, 1.2, 1.14); if (wh > 3.4 || rh > 2.4) bx('win', a * (w / 2 + 0.04), 0.5 + wh, 0, 0.08, 0.8, 0.7); }
      gable(o.roof || 'slate', w, d, rh, 0.55, 0.3 + wh, o.snow !== false, key, o.log ? null : col);
      const cx = w * 0.26, cy = 0.3 + wh + rh * 0.55; bx('brick', cx, cy, -d * 0.12, 0.7, rh * 0.75 + 0.5, 0.7); bx('snow', cx, cy + rh * 0.75 + 0.5, -d * 0.12, 0.8, 0.14, 0.8); chimney(cx, cy + rh * 0.75 + 0.8, -d * 0.12);
      glow(-w * 0.2 + 1.0, 2.2, d / 2 + 0.5);
    });
  }
  function lighthouse(x, z, hgt) {
    const y0 = H(x, z);
    at(x, y0, z, 0, () => {
      talus(0, -3, 0, 3.4, 3.4, 4.8, 4.8, 4.2);
      const N = 5, r0 = 2.7, r1 = 1.75;
      for (let k = 0; k < N; k++) { const a = k / N, b = (k + 1) / N; cyl('paint', 0, 1.2 + a * hgt, 0, lerp(r0, r1, b), lerp(r0, r1, a), hgt / N + 0.02, 16, k % 2 ? lin('#f0ebe0') : lin('#c23a2b')); }
      bx('wood', 0, 1.2, r0 - 0.1, 1.0, 2.0, 0.3); for (let k = 1; k < N; k++) bx('win', 0, 1.2 + (k + 0.3) / N * hgt, lerp(r0, r1, (k + 0.3) / N) - 0.05, 0.5, 0.8, 0.12);
      const gy = 1.2 + hgt; cyl('black', 0, gy, 0, r1 + 0.9, r1 + 0.7, 0.24, 16); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; cyl('black', Math.sin(a) * (r1 + 0.8), gy + 0.2, Math.cos(a) * (r1 + 0.8), 0.04, 0.04, 0.9, 5); }
      add('black', new THREE.TorusGeometry(r1 + 0.8, 0.05, 5, 24).rotateX(Math.PI / 2), T(0, gy + 1.1, 0));
      cyl('black', 0, gy + 0.24, 0, r1 * 0.72, r1 * 0.72, 0.3, 12); I.P.beaconAt = world3(0, gy + 1.5, 0); I.P.beaconR = r1 * 0.66;
      cyl('black', 0, gy + 2.5, 0, r1 * 0.8, r1 * 0.8, 0.16, 12); cone('paint', 0, gy + 2.66, 0, r1 * 0.95, 1.5, 12, lin('#c23a2b')); ball('gold', 0, gy + 4.3, 0, 0.2);
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; cyl('black', Math.sin(a) * r1 * 0.7, gy + 0.5, Math.cos(a) * r1 * 0.7, 0.05, 0.05, 2.0, 4); }
      cand('Au pied du phare', 3.6, 0.9, 3.0);
    });
    nhouse(x - 6.5, z + 1.5, 0.2, 5.2, 4.2, 2.6, 'white', { y: y0 });
    zone(x, z, 9);
    place('Le phare', 'Rouge et blanc sur son rocher, il ne se rallume que lorsque toutes les lanternes de l’île brillent.', { tx: x, ty: y0 + hgt * 0.55, tz: z, yaw: 0.9, pitch: 0.2, dist: 62 });
  }
  function chapel(x, z, ry, name) {
    const y0 = H(x, z);
    at(x, y0, z, ry, () => {
      bx('stone', 0, -2, 0, 12.6, 2.4, 7.2); bx('plank', 0, 0.4, 0, 11, 4.6, 6, 0, NC.white);
      gable('slate', 11, 6, 4.4, 0.5, 5.0, true, 'plank', NC.white);
      for (let i = 0; i < 4; i++) for (const b of [-1, 1]) { bx('win', -3.9 + i * 2.5, 1.6, b * 3.03, 0.8, 2.4, 0.08); bx('plank', -3.9 + i * 2.5, 1.5, b * 3.02, 1.04, 2.6, 0.05); }
      bx('plank', 6.6, 0.4, 0, 3.4, 10.5, 3.4, 0, NC.white); bx('wood', 8.33, 0.4, 0, 0.1, 2.8, 1.5); bx('win', 8.33, 5.4, 0, 0.1, 1.4, 0.8); for (const b of [-1, 1]) bx('win', 6.6, 8.2, b * 1.72, 1.0, 1.3, 0.08);
      bx('slate', 6.6, 10.9, 0, 4.0, 0.3, 4.0); cone('slate', 6.6, 11.2, 0, 2.6, 6.4, 4, null, Math.PI / 4); cone('snow', 6.6, 14.0, 0, 1.52, 3.7, 4, null, Math.PI / 4);
      bx('gold', 6.6, 17.6, 0, 0.14, 1.5, 0.14); bx('gold', 6.6, 18.5, 0, 0.14, 0.14, 0.9);
      bx('stone', 9.2, -0.1, 0, 1.6, 0.5, 2.6); glow(8.9, 3.4, 1.4); glow(8.9, 3.4, -1.4); glow(6.6, 9, 0);
      cand('Devant la porte de ' + name, 10.6, 0.3, 2.2);
    });
    zone(x, z, 11);
    place(name.replace(/^la /, 'La ').replace(/^le /, 'Le '), 'Bois peint en blanc, toit d’ardoise sous la neige, flèche à quatre pans et croix dorée.', { tx: x, ty: y0 + 6, tz: z, yaw: ry + 1.1, pitch: 0.22, dist: 56 });
  }
  function bigTree(x, z, hgt) {
    const y0 = H(x, z), lights = [], cols = [];
    at(x, y0, z, 0, () => {
      cyl('wood', 0, 0, 0, 0.9, 1.1, hgt * 0.14, 10); bx('stone', 0, -0.4, 0, 5, 0.8, 5); bx('snow', 0, 0.4, 0, 4.6, 0.16, 4.6);
      const NT = 8, GC = ['#1f4a32', '#27573a', '#1b402c'].map(lin), LC = ['#ffd27a', '#ff6a5a', '#7ad0ff', '#ffe9a8', '#9cff9a'].map(lin);
      for (let k = 0; k < NT; k++) { const a = k / NT, r = lerp(hgt * 0.34, hgt * 0.06, a), y = hgt * 0.1 + a * hgt * 0.8, hh = hgt * 0.22; cone('fir', 0, y, 0, r, hh, 14, GC[k % 3]); cone('snow', 0, y + hh * 0.42, 0, r * 0.62, hh * 0.62, 14);
        const n = Math.round(r * 3.2); for (let i = 0; i < n; i++) { const an = i / n * Math.PI * 2 + k; const v = world3(Math.sin(an) * r * 0.98, y + hh * 0.07, Math.cos(an) * r * 0.98); lights.push(v.x, v.y, v.z); const c = LC[(i + k) % LC.length]; cols.push(c.r, c.g, c.b); } }
      add('gold', new THREE.OctahedronGeometry(1.5, 0), T(0, hgt * 1.08, 0, 0.3, 1, 1.5, 0.5)); add('gold', new THREE.OctahedronGeometry(1.5, 0), T(0, hgt * 1.08, 0, 0.3 + Math.PI / 2, 1, 1.5, 0.5)); I.P.starAt = world3(0, hgt * 1.08, 0);
      cand('Au pied du grand sapin', 4.2, 0.5, 3.4);
    });
    I.P.garland = { pos: lights, col: cols }; zone(x, z, hgt * 0.4);
    place('Le grand sapin', 'Huit étages de branches, des guirlandes et une étoile qui ne s’allume qu’à la fin de la tournée.', { tx: x, ty: y0 + hgt * 0.5, tz: z, yaw: 0.5, pitch: 0.24, dist: hgt * 2.5 });
  }
  function stalls(x, z, r, n) {
    const y0 = H(x, z), AW = [['#c8352a', '#f2ede2'], ['#2f6a8a', '#f2ede2'], ['#3f7a4a', '#f2ede2'], ['#d9a441', '#f2ede2']];
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + 0.3, sx = x + Math.sin(a) * r, sz = z + Math.cos(a) * r; if (k === 0) continue;
      at(sx, H(sx, sz), sz, a + Math.PI, () => { bx('woodl', 0, 0, 0, 3.4, 1.0, 1.6); bx('wood', 0, 0, -0.9, 3.4, 2.6, 0.14); for (const s of [-1, 1]) { bx('wood', s * 1.65, 0, 0.75, 0.14, 2.3, 0.14); bx('wood', s * 1.65, 0, -0.85, 0.14, 2.7, 0.14); }
        for (let i = 0; i < 6; i++) { const c = lin(AW[k % 4][i % 2]); seg('paint', [-1.5 + i * 0.6, 2.75, -0.95], [-1.5 + i * 0.6, 2.2, 1.25], 0.6, 0.08, 0, 0, c); } seg('snow', [0, 2.9, -0.95], [0, 2.5, 0.2], 3.7, 0.14);
        for (let i = 0; i < 5; i++) bx('paint', -1.2 + i * 0.6, 1.0, 0.1, 0.4, 0.3 + (i % 2) * 0.2, 0.4, 0, lin(['#d94a3a', '#e8b23a', '#3f8a5a', '#f2ede2', '#7a4a9a'][i])); glow(0, 2.0, 0.6); }); }
    at(x, y0, z, 0, () => cand('Au marché, sous les auvents rayés', Math.sin(0.3) * r, 0.2, Math.cos(0.3) * r));
    zone(x, z, r + 3);
  }
  function gifts(x, z) {
    const r = rng(Math.round(x * 31 + z * 17)), GC = ['#d94a3a', '#2f6a8a', '#3f8a5a', '#e8b23a', '#7a4a9a', '#f2ede2'];
    at(x, H(x, z), z, 0, () => { for (let k = 0; k < 8; k++) { const s = 1.1 + r() * 1.8, a = k * 0.9, d = k ? 1.6 + r() * 2.6 : 0, px = Math.sin(a) * d, pz = Math.cos(a) * d, ry = r() * 1.5, c = lin(GC[k % GC.length]); bx('paint', px, 0, pz, s, s * 0.8, s, ry, c); bx('gold', px, 0.01, pz, s * 0.18, s * 0.8 + 0.02, s + 0.04, ry); bx('gold', px, 0.01, pz, s + 0.04, s * 0.8 + 0.02, s * 0.18, ry); bx('snow', px, s * 0.8, pz, s * 0.9, 0.12, s * 0.9, ry); }
      cand('Derrière les cadeaux géants', -3.6, 0.3, -2.4); });
    zone(x, z, 6);
  }
  function snowman(x, z, clue) {
    at(x, H(x, z), z, 0.4, () => { ball('snow', 0, 0.8, 0, 0.95); ball('snow', 0, 2.05, 0, 0.7); ball('snow', 0, 3.05, 0, 0.5); add('paint', new THREE.ConeGeometry(0.1, 0.6, 6).rotateX(Math.PI / 2), T(0, 3.05, 0.7), lin('#e8822a'));
      cyl('black', 0, 3.42, 0, 0.36, 0.36, 0.5, 10); cyl('black', 0, 3.4, 0, 0.56, 0.56, 0.06, 10); for (const s of [-1, 1]) { ball('black', s * 0.18, 3.18, 0.44, 0.06); seg('wood', [s * 0.6, 2.2, 0], [s * 1.5, 2.8, 0.2], 0.07, 0.07); } add('paint', new THREE.TorusGeometry(0.5, 0.12, 6, 14).rotateX(Math.PI / 2), T(0, 2.62, 0), lin('#c8352a'));
      if (clue !== false) cand(clue || 'À côté du bonhomme de neige', 1.8, 0.2, 0.8); });
    zone(x, z, 3);
  }
  function well(x, z) { at(x, H(x, z), z, 0.3, () => { cyl('stone', 0, -0.4, 0, 1.2, 1.3, 1.5, 12); cyl('black', 0, 1.0, 0, 0.9, 0.9, 0.06, 12); for (const s of [-1, 1]) bx('wood', s * 1.05, 0, 0, 0.18, 2.9, 0.18); at(0, 0, 0, Math.PI / 2, () => gable('slate', 1.2, 2.4, 0.9, 0.3, 2.8, true)); cyl('wood', 0, 2.3, 0, 0.1, 0.1, 2.0, 6); cand('Près du puits', 1.9, 0.2, 1.2); }); zone(x, z, 3.5); }
  function watchtower(x, z) {
    const y0 = H(x, z);
    at(x, y0, z, 0.3, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) seg('wood', [a * 2.4, -1, b * 2.4], [a * 1.5, 9, b * 1.5], 0.3, 0.3); for (const yy of [3, 6]) for (let s = 0; s < 4; s++) at(0, 0, 0, s * Math.PI / 2, () => seg('wood', [-2.0 + yy * 0.08, yy, 2.0 - yy * 0.08], [2.0 - yy * 0.08, yy + 2.6, 2.0 - yy * 0.08], 0.14, 0.14));
      bx('woodl', 0, 9, 0, 4.6, 0.2, 4.6); for (let s = 0; s < 4; s++) at(0, 0, 0, s * Math.PI / 2, () => { bx('wood', 0, 10.1, 2.2, 4.6, 0.12, 0.12); for (let k = -2; k <= 2; k++) bx('wood', k * 1.1, 9.2, 2.2, 0.12, 1.0, 0.12); });
      for (const a of [-1, 1]) for (const b of [-1, 1]) bx('wood', a * 2.0, 9.2, b * 2.0, 0.18, 2.6, 0.18); cone('slate', 0, 11.8, 0, 3.6, 2.0, 4, null, Math.PI / 4); cone('snow', 0, 12.6, 0, 2.2, 1.26, 4, null, Math.PI / 4); seg('woodl', [0, 0, 2.6], [0, 9, 1.7], 0.7, 0.1); glow(0, 10.6, 0);
      cand('Au pied de la tour de guet', 3.2, 0.2, 2.6); });
    zone(x, z, 5);
    place('La tour de guet', 'Quatre poutres, une plateforme et un toit : d’ici, les bûcherons surveillent la forêt et le large.', { tx: x, ty: y0 + 6, tz: z, yaw: 0.7, pitch: 0.3, dist: 48 });
  }
  function cairn(x, z, clue) { at(x, H(x, z), z, 0, () => { for (let k = 0; k < 5; k++) ball('stone', (k % 2) * 0.12, 0.3 + k * 0.5, 0, 0.75 - k * 0.12, null, 0.34); ball('snow', 0, 2.72, 0, 0.26, null, 0.14); cyl('wood', 0.9, 0, 0, 0.06, 0.06, 4.2, 5); seg('paint', [0.9, 4.0, 0], [2.3, 3.75, 0.1], 0.04, 0.7, 0, 0, lin('#c8352a')); cand(clue || 'Tout en haut, près du cairn', -1.6, 0.2, 1.2); }); zone(x, z, 3); }
  function bench(x, z, ry, clue) { at(x, H(x, z), z, ry, () => { bx('woodl', 0, 0.5, 0, 2.4, 0.12, 0.7); bx('woodl', 0, 0.9, -0.32, 2.4, 0.6, 0.1); for (const s of [-1, 1]) bx('black', s * 1.0, 0, 0, 0.12, 0.5, 0.6); bx('snow', 0, 0.62, 0, 2.3, 0.08, 0.6); cand(clue, 1.9, 0.2, 0.2); }); zone(x, z, 2.5); }
  function signpost(x, z, clue) { at(x, H(x, z), z, 0.5, () => { cyl('wood', 0, 0, 0, 0.1, 0.12, 3.2, 6); for (let k = 0; k < 3; k++) at(0, 2.2 + k * 0.4, 0, k * 1.9, () => bx('woodl', 0.7, 0, 0, 1.4, 0.3, 0.06)); ball('snow', 0, 3.25, 0, 0.18, null, 0.1); cand(clue || 'Au poteau indicateur', 1.4, 0.2, 0.9); }); zone(x, z, 2.5); }
  function campfire(x, z, clue) { at(x, H(x, z), z, 0, () => { for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; ball('stone', Math.sin(a) * 1.1, 0.15, Math.cos(a) * 1.1, 0.3, null, 0.22); } for (let k = 0; k < 3; k++) seg('log', [Math.sin(k * 2.1) * 0.8, 0.1, Math.cos(k * 2.1) * 0.8], [-Math.sin(k * 2.1) * 0.3, 0.9, -Math.cos(k * 2.1) * 0.3], 0.22, 0.22); cone('paint', 0, 0.2, 0, 0.42, 1.1, 6, lin('#ff9a3a')); for (const a of [0.8, 2.9, 5]) seg('log', [Math.sin(a) * 2.6, 0.3, Math.cos(a) * 2.6 - 0.9], [Math.sin(a) * 2.6, 0.3, Math.cos(a) * 2.6 + 0.9], 0.5, 0.5); glow(0, 0.9, 0); glow(0, 1.4, 0); chimney(0, 1.6, 0); cand(clue || 'Près du feu de camp', 2.6, 0.2, -1.6); }); I.P.fire = world3(x, H(x, z) + 1.2, z); zone(x, z, 4.5); }
  function racks(x, z, ry) { at(x, H(x, z), z, ry, () => { for (let k = 0; k < 3; k++) { for (const s of [-1, 1]) { seg('wood', [k * 2.6 - 2.6, 0, s * 1.3], [k * 2.6 - 2.6, 3.4, 0], 0.14, 0.14); } } seg('wood', [-3, 3.4, 0], [3, 3.4, 0], 0.12, 0.12); seg('wood', [-3, 2.2, 0.47], [3, 2.2, 0.47], 0.1, 0.1); seg('wood', [-3, 2.2, -0.47], [3, 2.2, -0.47], 0.1, 0.1); for (let k = 0; k < 14; k++) bx('paint', -2.7 + k * 0.42, 2.5, (k % 2 ? 0.02 : -0.02), 0.12, 0.8, 0.3, 0, lin(k % 3 ? '#c9b68a' : '#b09868')); bx('snow', 0, 3.46, 0, 6.2, 0.1, 0.24); cand('Sous les séchoirs à poisson', 0, 0.2, 2.2); }); zone(x, z, 4.5); }
  function logpile(x, z, ry, clue) { at(x, H(x, z), z, ry, () => { for (let row = 0; row < 3; row++) for (let k = 0; k < 5 - row; k++) add('log', new THREE.CylinderGeometry(0.34, 0.34, 4.2, 8).rotateX(Math.PI / 2), T((k - (4 - row) / 2) * 0.72, 0.34 + row * 0.6, 0)); bx('snow', 0, 1.82, 0, 2.6, 0.14, 4.0); if (clue) cand(clue, 2.6, 0.2, 1.0); }); zone(x, z, 3.5); }
  function sled(x, z, ry) { at(x, H(x, z), z, ry, () => { for (const s of [-1, 1]) { seg('wood', [s * 0.6, 0.12, -1.5], [s * 0.6, 0.12, 1.3], 0.1, 0.12); seg('wood', [s * 0.6, 0.12, 1.3], [s * 0.6, 0.7, 1.9], 0.1, 0.12); } bx('paint', 0, 0.35, -0.1, 1.5, 0.5, 2.5, 0, lin('#b8322a')); bx('gold', 0, 0.85, -0.1, 1.56, 0.08, 2.56); bx('paint', 0, 0.85, -1.2, 1.5, 0.8, 0.14, 0, lin('#b8322a')); for (let k = 0; k < 3; k++) bx('paint', -0.4 + k * 0.4, 0.9, 0.2 - k * 0.3, 0.5, 0.45, 0.5, k, lin(['#3f8a5a', '#e8b23a', '#2f6a8a'][k])); cand('Près du traîneau chargé de cadeaux', 1.9, 0.2, 0.6); }); zone(x, z, 3.5); }
  function mailbox(x, z) { at(x, H(x, z), z, 0.2, () => { cyl('black', 0, 0, 0, 0.14, 0.18, 1.6, 6); bx('paint', 0, 1.5, 0, 1.3, 1.5, 1.0, 0, lin('#c8352a')); add('paint', new THREE.CylinderGeometry(0.65, 0.65, 1.0, 12, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), T(0, 3.0, 0), lin('#c8352a')); bx('gold', 0, 2.3, 0.51, 0.9, 0.12, 0.04); bx('snow', 0, 3.6, 0, 1.1, 0.12, 0.9); cand('À la boîte aux lettres rouge', 1.5, 0.2, 0.9); }); zone(x, z, 2.5); }
  function igloo(x, z) {   // l'igloo de Mamie : un dôme de neige, un tunnel, une fenêtre éclairée, une cheminée
    at(x, H(x, z), z, 0.25, () => { ball('snow', 0, -0.2, 0, 4.6, null, 4.3); for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; if (Math.abs(Math.sin(a)) < 0.34 && Math.cos(a) > 0) continue; bx('snow', Math.sin(a) * 4.55, -0.1, Math.cos(a) * 4.55, 1.5, 0.9, 0.7, a, lin('#cfdbe8')); }
      add('snow', new THREE.SphereGeometry(1, 12, 8), T(0, -0.1, 4.6, 0, 1.75, 1.9, 2.3)); add('black', new THREE.SphereGeometry(1, 12, 8), T(0, 0.1, 6.75, 0, 1.05, 1.3, 0.18)); add('win', new THREE.SphereGeometry(1, 10, 8), T(0, 0.15, 6.84, 0, 0.8, 1.05, 0.12));
      add('win', new THREE.SphereGeometry(1, 10, 8), T(3.0, 2.3, 2.6, 0.85, 0.62, 0.62, 0.2)); glow(0, 1.0, 7.4); glow(3.3, 2.4, 2.9); cyl('stone', -1.2, 3.6, -1.0, 0.36, 0.42, 1.5, 8); chimney(-1.2, 5.2, -1.0);
      cyl('wood', 4.6, 0, 5.4, 0.5, 0.6, 0.7, 10); ball('paint', 4.6, 0.85, 5.4, 0.4, lin('#e3a43a')); ball('paint', 4.9, 0.8, 5.1, 0.3, lin('#2f7f86')); cand('Devant l’igloo de Mamie', -3.4, 0.2, 6.6); }); zone(x, z, 9);
  }
  function spring(x, z, r) {
    const y0 = H(x, z);
    at(x, y0, z, 0, () => { add('pool', new THREE.CylinderGeometry(r, r, 0.2, 20), T(0, 0.12, 0)); for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283 + 0.2; ball('stone', Math.sin(a) * (r + 0.4), 0.25, Math.cos(a) * (r + 0.4), 0.7 + (k % 3) * 0.2, null, 0.5); if (k % 2) ball('snow', Math.sin(a) * (r + 0.4), 0.62, Math.cos(a) * (r + 0.4), 0.5, null, 0.16); }
      for (let k = 0; k < 4; k++) chimney(Math.sin(k * 1.7) * r * 0.5, 0.4, Math.cos(k * 1.7) * r * 0.5, true); cand('Au bord de la source chaude', r + 1.8, 0.2, 0.6); });
    zone(x, z, r + 3);
    place('La source chaude', 'L’eau turquoise fume dans l’air glacé : la neige ne tient pas sur ses bords.', { tx: x, ty: y0 + 2, tz: z, yaw: 0.4, pitch: 0.5, dist: 44 });
  }
  function belltower(x, z) {
    const y0 = H(x, z);
    at(x, y0, z, 0.2, () => { talus(0, -2.5, 0, 2.4, 2.4, 3.2, 3.2, 3.4); bx('stone', 0, 0.9, 0, 4.4, 6.5, 4.4); for (let s = 0; s < 4; s++) at(0, 0, 0, s * Math.PI / 2, () => { bx('win', 0, 4.4, 2.21, 0.7, 1.4, 0.06); for (const a of [-1, 1]) bx('stone', a * 1.8, 7.4, 1.8, 0.7, 3.2, 0.7); });
      bx('stone', 0, 10.6, 0, 4.6, 0.4, 4.6); cone('slate', 0, 11.0, 0, 3.5, 4.2, 4, null, Math.PI / 4); cone('snow', 0, 12.9, 0, 1.96, 2.36, 4, null, Math.PI / 4); bx('gold', 0, 15.2, 0, 0.12, 1.2, 0.12); bx('gold', 0, 15.9, 0, 0.7, 0.12, 0.12);
      add('gold', new THREE.CylinderGeometry(0.5, 1.0, 1.4, 12, 1, true), T(0, 8.6, 0)); ball('gold', 0, 9.3, 0, 0.5, null, 0.3); ball('black', 0, 7.7, 0, 0.2); I.P.bellAt = world3(0, 8.6, 0); glow(0, 8.6, 0);
      cand('Sous la cloche du monastère', 3.4, 0.9, 2.4); });
    zone(x, z, 5);
  }
  function stairsUp(pts, y0, y1, lanternsEvery) {
    const L = polyLen(pts); let acc = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const A = pts[i], B = pts[i + 1], sl = Math.hypot(B[0] - A[0], B[1] - A[1]), ry = Math.atan2(B[0] - A[0], B[1] - A[1]), n = Math.round(sl / 0.62);
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = lerp(A[0], B[0], t), z = lerp(A[1], B[1], t), y = lerp(y0, y1, (acc + t * sl) / L); bx('stone', x, y - 1.5, z, 3.0, 1.5, sl / n + 0.12, ry); if (k % 3 === 0) bx('snow', x + Math.cos(ry) * 1.2, y, z - Math.sin(ry) * 1.2, 0.6, 0.1, sl / n, ry);
        if (lanternsEvery && k % lanternsEvery === 2) for (const sd of [-1, 1]) toro(x + Math.cos(ry) * 2.3 * sd, y, z - Math.sin(ry) * 2.3 * sd, 0.8); }
      acc += sl;
    }
    const mid = Math.floor(pts.length / 2), mx = (pts[mid - 1][0] + pts[mid][0]) / 2, mz = (pts[mid - 1][1] + pts[mid][1]) / 2; I.cands.push({ pos: new THREE.Vector3(mx + 2.6, H(mx + 2.6, mz) + 0.2, mz), clue: 'À mi-hauteur du grand escalier' });
  }
  function hamlet(x, z, r, n, seed, o) {
    o = o || {}; const rr = rng(seed), placed = [];
    for (let tries = 0; tries < 900 && placed.length < n; tries++) {
      const a = rr() * Math.PI * 2, d = (o.ring ? o.ring : 4) + rr() * (r - (o.ring || 4)), px = x + Math.sin(a) * d * 1.1, pz = z + Math.cos(a) * d * 0.95;
      if (H(px, pz) < 2.0 || slopeAt(px, pz) > 0.5 || inZone(px, pz, 4.6) || I.paths.some((L) => polyDist(L, px, pz)[0] < 4.6) || placed.some((q) => Math.hypot(q[0] - px, q[1] - pz) < 8.2)) continue;
      placed.push([px, pz]); const big = rr() > 0.7, col = HOUSE_COLS[placed.length % HOUSE_COLS.length];
      nhouse(px, pz, o.face ? Math.atan2(x - px, z - pz) + (rr() - 0.5) * 0.3 : (rr() > 0.5 ? 0 : Math.PI / 2) + (rr() - 0.5) * 0.5 + 0.2, (big ? 7.4 : 5.4) + rr() * 1.4, 4.4 + rr() * 0.9, big ? 3.6 : 2.7, col, { log: o.log });
    }
    for (const q of placed) zone(q[0], q[1], 5); I.P.houses = (I.P.houses || []).concat(placed); return placed;
  }
  function workshop(x, z, ry) {
    const y0 = H(x, z);
    nhouse(x, z, ry, 17, 9, 5.2, 'red', {});
    at(x, y0, z, ry, () => { bx('plank', -5, 5.5, 0, 3.4, 6.2, 3.4, 0, NC.white); bx('win', -5, 9.2, 1.72, 1.5, 1.5, 0.08); cyl('gold', -5, 9.95, 1.75, 0.04, 0.04, 0.02, 4); at(-5, 0, 0, Math.PI / 2, () => gable('slate', 3.4, 3.4, 2.4, 0.5, 11.7, true, 'plank', NC.white));
      bx('wood', 3, 0.3, 4.56, 3.6, 3.6, 0.14); bx('gold', 3, 2.0, 4.6, 3.7, 0.1, 0.1); for (let k = 0; k < 4; k++) { bx('win', -6.5 + k * 1.2, 3.4, 4.55, 0.8, 1.4, 0.08); } bx('brick', 6.5, 8.2, -1, 1.1, 4.4, 1.1); chimney(6.5, 12.9, -1); glow(3, 3.6, 5.4); glow(-5, 9.2, 2.2);
      cand('Devant la grande porte de l’atelier', 6.4, 0.2, 6.2); });
    zone(x, z, 12);
    place('L’atelier', 'La grande maison rouge où se préparent les cadeaux : ses fenêtres restent allumées toute la nuit.', { tx: x, ty: y0 + 5, tz: z, yaw: ry + 0.5, pitch: 0.28, dist: 60 });
  }
  function boathouse(x, z, ry, clue) { nhouse(x, z, ry, 7.6, 5, 2.8, 'tar', {}); at(x, H(x, z), z, ry, () => { bx('wood', 2.2, 0.3, 2.55, 2.6, 2.3, 0.1); add('woodl', new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), T(-1.5, 0, 5.2, 0.4, 1.0, 0.9, 2.8)); bx('snow', -1.5, 0.82, 5.2, 0.9, 0.1, 2.2, 0.4); cand(clue, -3.4, 0.2, 5.6); }); zone(x, z, 7); }
  function cabin(x, z, ry, clue, big) { nhouse(x, z, ry, big ? 9 : 5.6, big ? 5.6 : 4.6, big ? 3.2 : 2.6, 'tar', { log: true }); at(x, H(x, z), z, ry, () => cand(clue, 2.6, 0.2, (big ? 2.8 : 2.3) + 2.0)); zone(x, z, big ? 8 : 6); }
  function iceFloes(n, seed) {
    const r = rng(seed), list = [], g = new THREE.CylinderGeometry(1, 0.9, 0.3, 6);
    for (let tries = 0; tries < 6000 && list.length < n; tries++) { const x = (r() - 0.5) * 390, z = (r() - 0.5) * 390, h = H(x, z); if (h > -1.2 || h < -9 || fbm(x * 0.03, z * 0.03, 2, 91) < 0.5) continue; const s = 1 + r() * r() * 5; list.push([x, 0.02, z, s, 1, r() * 6.28]); }
    const m = inst(g, list, new THREE.MeshStandardMaterial({ color: lin('#e4eef4'), roughness: 0.6 })); m.castShadow = false;
  }

  // ================================================================ la lanterne à allumer, et Flocon
  const LS = 1.5;   // échelle des lanternes : assez grosses pour être trouvées, assez petites pour qu'il faille chercher
  function lanternPost(v) { at(v.x, v.y, v.z, 0, () => { cyl('black', 0, -0.8, 0, 0.09 * LS, 0.12 * LS, 0.8 + 1.75 * LS, 6); bx('black', 0.22 * LS, 1.68 * LS, 0, 0.5 * LS, 0.06 * LS, 0.06 * LS); cyl('black', 0.44 * LS, 1.5 * LS, 0, 0.1 * LS, 0.1 * LS, 0.06 * LS, 8); cyl('black', 0.44 * LS, 0.92 * LS, 0, 0.1 * LS, 0.1 * LS, 0.06 * LS, 8); }); }
