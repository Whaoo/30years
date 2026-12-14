/* Sous la banquise — 7. trois autres sous-marins, au choix (?sub=1, 2 ou 3) : L'Orque, La Raie, Le Scaphandre.
   Chacun regarde vers +Z et rend la même chose que « La Bulle » de a5-jeu.js : { g, props, feu, lens, spots, coneMat, self }. */
(function () {
  'use strict';
  const T = window.THREE, AB = window.AB;
  const std = (c, r, m, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r === undefined ? 0.45 : r, metalness: m || 0 }, o || {}));
  const glow = (r, g, b) => new T.MeshBasicMaterial({ color: new T.Color(r, g, b) });
  const add = (g, geo, mat, x, y, z, rx, ry, rz) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.rotation.set(rx || 0, ry || 0, rz || 0); g.add(m); return m; };
  // coque de révolution le long de Z : liste de [z, rayon]
  const coque = (pts, seg) => new T.LatheGeometry(pts.map((p) => new T.Vector2(Math.max(0.01, p[1]), p[0])), seg || 36).rotateX(Math.PI / 2);
  const helice = (g, props, x, y, z, r, mRing, mBlade) => {
    add(g, new T.TorusGeometry(r, r * 0.14, 8, 24), mRing, x, y, z); const h = new T.Group();
    for (let i = 0; i < 4; i++) { const b = new T.Mesh(new T.BoxGeometry(r * 0.92, r * 0.26, 0.03), mBlade); b.position.x = r * 0.45; b.rotation.x = 0.55; const a = new T.Group(); a.add(b); a.rotation.z = (i / 4) * 6.2832; h.add(a); }
    h.position.set(x, y, z); g.add(h); props.push(h);
  };
  /* Le pilote : Flocon, le manchot du site, en vrai manchot. Corps profilé au plumage serré (dos noir bleuté, ventre blanc, joues blanches),
     bec orangé à l'arête sombre, yeux bruns, ailerons en lame posés sur les deux manettes. Il garde ce qui le fait reconnaître : son bonnet
     rouge tricoté à revers clair et pompon, et son écharpe. Autour de lui un vrai poste : siège baquet, harnais, casque radio, écrans. */
  let PIL = null;
  function pilotKit() {
    if (PIL) return PIL;
    const hi = AB.quality === 'haut', r = AB.rng(4242), sm = AB.smooth;
    // un plumage : petites plumes en écailles (rangs décalés), plus sombres sous la plume du dessus
    const plume = (u, v, nu, nv) => { const rr = v * nv + 1.3 * AB.fbm(u * nu * 0.21 + 5, v * nv * 0.21 + 9, 2), row = Math.floor(rr),       // rangs un peu ondulés : sinon ils font des cercles
      cu = ((u * nu + (row % 2) * 0.5) % 1 + 1) % 1 - 0.5, cv = rr - row; return Math.pow(cv, 0.6) * (1 - 2.4 * cu * cu); };
    const paint = (W, H, fn, bump) => {            // fn(u, v) -> [r, v, b, relief] ; rend la couleur et le relief
      const hh = new Float32Array(W * H), ca = AB.canvas(W, H, (g) => { const im = g.createImageData(W, H), d = im.data;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = fn(x / W, y / H), i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; hh[y * W + x] = c[3]; } g.putImageData(im, 0, 0); });
      const cn = AB.canvas(W, H, (g) => { const im = g.createImageData(W, H), d = im.data;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, nx = (hh[y * W + ((x + W - 1) % W)] - hh[y * W + ((x + 1) % W)]) * bump, ny = (hh[Math.max(0, y - 1) * W + x] - hh[Math.min(H - 1, y + 1) * W + x]) * bump, m = Math.hypot(nx, ny, 1);
          d[i] = (nx / m * 0.5 + 0.5) * 255; d[i + 1] = (ny / m * 0.5 + 0.5) * 255; d[i + 2] = (1 / m * 0.5 + 0.5) * 255; d[i + 3] = 255; } g.putImageData(im, 0, 0); });
      const a = AB.tex(ca, { aniso: 8 }), n = AB.tex(cn, { data: true, aniso: 8 }); a.flipY = n.flipY = false; return { map: a, normalMap: n };
    };
    const S = hi ? 512 : 256;
    // le corps : u = le tour (0,5 devant), v = du croupion (0) au cou (1)
    const corps = paint(S, S, (u, v) => {
      const f = plume(u, v, 150, 124), nz = AB.fbm(u * 9 + 3, v * 9 + 7, 3), w = L(L(0.07, 0.168, sm(0.0, 0.22, v)), 0.128, sm(0.55, 1.0, v)) + (nz - 0.5) * 0.02, e = sm(w + 0.012, w - 0.012, Math.abs(u - 0.5));
      const k = 0.955 + 0.045 * f, side = sm(0.0, w, Math.abs(u - 0.5)), wr = 236 * k * (1 - 0.16 * side * side) * (0.86 + 0.14 * sm(0, 0.3, v)), cream = 0.10 * sm(0.72, 1.0, v);
      const dk = (9 + 7 * f + 8 * nz);
      return [L(dk * 0.86, wr, e), L(dk * 0.96, wr * (1 - cream * 0.25), e), L(dk * 1.25, wr * (1 - cream), e), f * 0.5 + nz * 0.3];
    }, 0.9);
    // la tête (sphère : le devant est à u = 0,25 ; le haut de l'image est le sommet du crâne) : calotte et nuque noires, joues et gorge blanches
    const HW = S, HH = S / 2;
    const tete = paint(HW, HH, (u, vv) => {
      const v = 1 - vv, f = plume(u, v, 190, 120), nz = AB.fbm(u * 12 + 1, v * 12 + 5, 3), du = Math.abs(u - 0.25), brow = 0.66 - 0.05 * sm(0.0, 0.14, du) + (nz - 0.5) * 0.03;
      const w = L(0.165, 0.185, sm(0.62, 0.42, v)) - 0.03 * sm(0.3, 0.0, v) + (nz - 0.5) * 0.02, e = sm(w + 0.01, w - 0.01, du) * sm(brow + 0.012, brow - 0.012, v);
      let eye = 1; for (const ex of [0.125, 0.375]) { const d = Math.hypot((u - ex) * HW, (v - 0.535) * HH); eye = Math.min(eye, sm(4.5, 8, d)); }      // la peau sombre autour de l'œil
      const k = 0.94 + 0.06 * f, wr = 240 * k * (0.9 + 0.1 * sm(0.2, 0.5, v)) * eye + 22 * (1 - eye), dk = 9 + 7 * f + 8 * nz;
      return [L(dk * 0.86, wr, e), L(dk * 0.96, wr, e), L(dk * 1.25, wr * 0.985, e), f * 0.5 + nz * 0.3];
    }, 0.8);
    tete.map.flipY = tete.normalMap.flipY = true; tete.map.needsUpdate = tete.normalMap.needsUpdate = true;
    // la maille du bonnet et de l'écharpe : des rangs de V en jersey (claire : chaque matière lui donne sa couleur)
    const maille = paint(128, 128, (u, v) => { const cx = (u * 8) % 1, cy = (v * 8) % 1, d = Math.abs(Math.abs(cx - 0.5) * 2 - cy), st = sm(0.42, 0.1, Math.min(d, 1 - d)), k = 150 + 105 * st + (r() - 0.5) * 14; return [k, k, k, st]; }, 2.6);
    for (const t of [maille.map, maille.normalMap]) t.wrapS = t.wrapT = T.RepeatWrapping;
    // l'aileron : une face sombre (dehors), une face blanche à bord et bout noirs (dedans)
    const ail = AB.tex(AB.canvas(64, 128, (g) => { g.fillStyle = '#12161b'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#e9edee'; g.fillRect(35, 0, 26, 108); const gr = g.createLinearGradient(0, 84, 0, 128); gr.addColorStop(0, 'rgba(18,22,27,0)'); gr.addColorStop(1, 'rgba(18,22,27,1)'); g.fillStyle = gr; g.fillRect(32, 84, 32, 44);
      g.strokeStyle = 'rgba(210,220,224,0.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(1, 0); g.lineTo(1, 128); g.stroke(); }), {}); ail.flipY = false;
    // les écrans du poste : sonar, profondeur et assiette, état des ballasts
    const ecr = AB.tex(AB.canvas(512, 128, (g) => {
      g.fillStyle = '#02070a'; g.fillRect(0, 0, 512, 128); g.lineWidth = 1.5; g.font = '600 13px Inter, Arial, sans-serif';
      g.strokeStyle = '#2fe39a'; g.fillStyle = '#2fe39a'; for (const rr of [18, 36, 54]) { g.beginPath(); g.arc(84, 64, rr, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(84, 10); g.lineTo(84, 118); g.moveTo(30, 64); g.lineTo(138, 64); g.stroke();
      const sw = g.createLinearGradient(84, 64, 130, 30); sw.addColorStop(0, 'rgba(47,227,154,0.6)'); sw.addColorStop(1, 'rgba(47,227,154,0)'); g.fillStyle = sw; g.beginPath(); g.moveTo(84, 64); g.arc(84, 64, 54, -1.2, -0.5); g.fill();
      g.fillStyle = '#bafbe0'; for (const b of [[104, 40], [62, 82], [118, 78]]) { g.beginPath(); g.arc(b[0], b[1], 2.6, 0, 7); g.fill(); } g.fillStyle = '#2fe39a'; g.fillText('SONAR', 8, 16);
      g.strokeStyle = '#5fd6ff'; g.fillStyle = '#5fd6ff'; g.strokeRect(180, 10, 152, 108); g.beginPath(); for (let x = 0; x <= 150; x += 5) { const y = 78 + Math.sin(x * 0.06) * 10 + Math.sin(x * 0.17) * 5; x ? g.lineTo(181 + x, y) : g.moveTo(181, y); } g.stroke();
      g.font = '700 26px Inter, Arial, sans-serif'; g.fillText('−120 m', 196, 46); g.font = '600 12px Inter, Arial, sans-serif'; g.fillText('CAP 214°   ASSIETTE −4°', 190, 110);
      g.fillStyle = '#ffb649'; g.fillText('BALLASTS', 372, 20); for (let k = 0; k < 5; k++) { const h = [62, 44, 70, 30, 52][k]; g.fillStyle = k === 3 ? '#ff6a4a' : '#ffb649'; g.fillRect(372 + k * 26, 108 - h, 16, h); }
    }), {});
    const feat = (o) => new T.MeshPhysicalMaterial(Object.assign({ roughness: 0.5, metalness: 0, sheen: 0.22, sheenRoughness: 0.4, sheenColor: new T.Color(0x5f7890), normalScale: new T.Vector2(0.5, 0.5) }, o));
    const laine = (c, rx, ry) => { const m = new T.MeshPhysicalMaterial({ color: c, roughness: 0.95, sheen: 0.8, sheenRoughness: 0.6, sheenColor: new T.Color(c).lerp(new T.Color(0xffffff), 0.5), map: maille.map.clone(), normalMap: maille.normalMap.clone(), normalScale: new T.Vector2(1.1, 1.1), side: T.DoubleSide });
      m.map.repeat.set(rx, ry); m.normalMap.repeat.set(rx, ry); m.map.needsUpdate = m.normalMap.needsUpdate = true; return m; };
    // la tête, modelée à partir d'une sphère : crâne rond, museau qui s'affine vers le bec
    const shape = (x, y, z) => { const t = z > 0 ? Math.pow(z, 1.5) : 0, f = 1 - 0.30 * t; return [x * f * 0.185, (y * f - 0.05 * t) * 0.18, z * (z > 0 ? 1.14 : 1) * 0.2]; };
    const hg = new T.SphereGeometry(1, 36, 24), hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { const q = shape(hp.getX(i), hp.getY(i), hp.getZ(i)); hp.setXYZ(i, q[0], q[1], q[2]); } hg.computeVertexNormals();
    // le corps : sections du croupion au cou [y, demi-largeur, ventre, dos]
    const SEC = [[-0.53, 0.09, 0.09, 0.11], [-0.47, 0.215, 0.19, 0.19], [-0.35, 0.285, 0.265, 0.235], [-0.19, 0.305, 0.295, 0.245], [-0.03, 0.285, 0.275, 0.235], [0.09, 0.235, 0.215, 0.205], [0.17, 0.18, 0.16, 0.17], [0.27, 0.14, 0.12, 0.145]];
    const secAt = (y) => { let i = 1; while (i < SEC.length - 1 && SEC[i][0] < y) i++; const a = SEC[i - 1], b = SEC[i], t = sm(0, 1, AB.clamp((y - a[0]) / (b[0] - a[0]), 0, 1)); return a.map((v, k) => v + (b[k] - v) * t); };
    const NA = 36, NY = 26, pos = [], uv = [], idx = [];
    for (let k = 0; k <= NY; k++) { const v = k / NY, c = secAt(-0.53 + 0.80 * v); for (let j = 0; j <= NA; j++) { const th = (j / NA) * 6.2832, cs = Math.cos(th); pos.push(c[1] * Math.sin(th), c[0], -cs * (cs > 0 ? c[3] : c[2])); uv.push(j / NA, v); } }
    for (let k = 0; k < NY; k++) for (let j = 0; j < NA; j++) { const a = k * (NA + 1) + j, b = a + 1, c = a + NA + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const bc = pos.length / 3; pos.push(0, -0.545, 0.0); uv.push(0.02, 0); for (let j = 0; j < NA; j++) idx.push(bc, j, j + 1);
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); bg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); bg.setIndex(idx); bg.computeVertexNormals();
    // le bec : orangé, arête et pointe sombres, légèrement busqué
    const BL = 0.135, bk = new T.LatheGeometry([0, 0.15, 0.35, 0.55, 0.75, 0.9, 1].map((t) => new T.Vector2(0.05 * Math.pow(1 - t, 0.62) + 0.003, t * BL)), 16).rotateX(Math.PI / 2), bp = bk.attributes.position, bcol = new Float32Array(bp.count * 3);
    for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), t = AB.clamp(z / BL, 0, 1), top = sm(-0.2, 0.3, y / (0.05 * Math.pow(1 - t, 0.62) + 0.004)), tip = sm(0.62, 0.92, t), gape = 1, d = Math.max(top, tip);
      bp.setXYZ(i, x * 0.9, y * 0.86 - 0.03 * t * t * (y > 0 ? 1.5 : 0.6), z); bcol[i * 3] = L(0.80, 0.045, d) * gape; bcol[i * 3 + 1] = L(0.30, 0.04, d) * gape; bcol[i * 3 + 2] = L(0.08, 0.04, d) * gape; }
    bk.setAttribute('color', new T.BufferAttribute(bcol, 3)); bk.computeVertexNormals();
    // le pompon : une boule de brins de laine
    const brins = []; for (let i = 0; i < (hi ? 150 : 70); i++) { const b = new T.CylinderGeometry(0.004, 0.009, 0.05, 4), e = new T.Euler(r() * 6.28, r() * 6.28, r() * 6.28), m = new T.Matrix4().makeRotationFromEuler(e); b.translate(0, 0.045 + r() * 0.012, 0); b.applyMatrix4(m); brins.push(b); }
    brins.push(new T.SphereGeometry(0.05, 10, 8));
    const ab = aile;
    PIL = {
      mBody: feat(corps), mHead: feat(tete), mAil: feat({ map: ail, side: T.DoubleSide }), mBec: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.34 }),
      mOeil: new T.MeshPhysicalMaterial({ color: 0x241208, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 }), mPup: new T.MeshBasicMaterial({ color: 0x020202 }),
      mBonnet: laine(0xb81f28, 16, 5), mRevers: laine(0xe9e2d2, 20, 2), mPompon: new T.MeshStandardMaterial({ color: 0xeee8da, roughness: 1 }), mEcharpe: laine(0xb81f28, 14, 3),
      mNoir: std(0x0d0f12, 0.6, 0.1), mMetal: std(0x9aa3aa, 0.35, 0.9), mTissu: std(0x1c2228, 0.92), mSangle: std(0x2b3138, 0.85), mPatte: std(0x4a3a38, 0.7),
      mEcran: new T.MeshBasicMaterial({ map: ecr, color: new T.Color(1.7, 1.7, 1.7) }),
      hg, bg, bk, pompon: AB.merge(brins), shape, secAt, ab,
    };
    return PIL;
  }
  const pilote = (g, x, y, z, s) => {
    const K = pilotKit(), p = new T.Group(); p.position.set(x, y, z); p.scale.setScalar(s); g.add(p);
    const tube = (pts, rad, seg, rs) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(q[0], q[1], q[2]))), seg || 16, rad, rs || 6);
    // le corps, un peu penché vers les commandes ; la queue, les pattes
    const corps = new T.Group(); corps.rotation.x = 0.09; p.add(corps);
    add(corps, K.bg, K.mBody); add(corps, new T.ConeGeometry(0.07, 0.2, 8), K.mNoir, 0, -0.5, -0.15, -2.2).scale.set(1, 1, 0.45);
    for (const sd of [1, -1]) {
      add(corps, new T.SphereGeometry(0.075, 10, 8), K.mPatte, sd * 0.11, -0.54, 0.15).scale.set(0.9, 0.3, 1.5);
      // l'aileron : une lame qui descend de l'épaule jusqu'à la manette
      const a = [sd * 0.262, 0.10, 0.07], b = [sd * 0.335, -0.2, 0.33], sp = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ax = [0, -0.196, -0.98], up = [sp[1] * ax[2] - sp[2] * ax[1], sp[2] * ax[0] - sp[0] * ax[2], sp[0] * ax[1] - sp[1] * ax[0]], m = Math.hypot(up[0], up[1], up[2]) * sd;
      add(corps, K.ab({ a, b, ca: 0.14, cb: 0.07, ta: 0.17, tb: 0.1, ax, up: up.map((v) => v / m), m: 8, cl: (t) => t * t * 0.9 + 0.1 * t, sw: (t) => -0.03 * Math.sin(t * 3.14) }), K.mAil);
      // harnais : deux sangles qui se croisent sur la poitrine
      const st = []; for (let k = 0; k <= 6; k++) { const t = k / 6, yy = L(0.2, -0.3, t), c = K.secAt(yy), xx = L(sd * 0.12, -sd * 0.16, t); st.push([xx, yy, c[2] * Math.sqrt(Math.max(0.05, 1 - (xx / c[1]) * (xx / c[1]))) + 0.012]); }
      add(corps, tube(st, 0.009, 18, 4), K.mSangle);
    }
    add(corps, new T.BoxGeometry(0.055, 0.05, 0.02), K.mMetal, 0, -0.045, 0.30);
    // l'écharpe : un tour de cou et un pan qui pend, avec ses franges
    add(corps, new T.TorusGeometry(0.15, 0.052, 10, 26), K.mEcharpe, 0, 0.225, 0.0, Math.PI / 2).scale.set(1, 1.05, 0.78);
    const pan = new T.PlaneGeometry(0.105, 0.24, 2, 6), pp = pan.attributes.position; for (let i = 0; i < pp.count; i++) { const yy = pp.getY(i); pp.setZ(i, 0.02 * Math.sin((yy + 0.12) * 9) + 0.012 * Math.abs(pp.getX(i)) * 10); } pan.computeVertexNormals();
    add(corps, pan, K.mEcharpe, 0.1, 0.07, 0.245, -0.2, 0.25, -0.12);
    for (let k = 0; k < 7; k++) add(corps, new T.CylinderGeometry(0.004, 0.004, 0.035, 4), K.mEcharpe, 0.062 + k * 0.014, -0.062, 0.268 + k * 0.004);
    // la tête (elle tourne) : crâne, yeux, bec, bonnet à revers et pompon, casque radio
    const tete = new T.Group(); tete.position.set(0, 0.385, 0.075); p.add(tete);
    add(tete, K.hg, K.mHead);
    for (const sd of [1, -1]) {
      const az = sd * 0.785, el = 0.11, q = K.shape(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
      add(tete, new T.SphereGeometry(0.0205, 14, 10), K.mOeil, q[0] * 0.965, q[1], q[2] * 0.965); add(tete, new T.SphereGeometry(0.011, 8, 6), K.mPup, q[0] * 1.045, q[1] + 0.001, q[2] * 1.05);
      add(tete, new T.CylinderGeometry(0.06, 0.064, 0.04, 16), K.mNoir, sd * 0.2, -0.01, -0.01, 0, 0, Math.PI / 2); add(tete, new T.TorusGeometry(0.058, 0.012, 6, 16), K.mTissu, sd * 0.182, -0.01, -0.01, 0, Math.PI / 2);
    }
    add(tete, K.bk, K.mBec, 0, -0.028, 0.168);
    const bon = new T.LatheGeometry([[0.172, 0.085], [0.182, 0.12], [0.176, 0.158], [0.156, 0.196], [0.122, 0.228], [0.078, 0.25], [0.03, 0.262], [0.0, 0.264]].map((q) => new T.Vector2(q[0], q[1])), 30);
    const bm = add(tete, bon, K.mBonnet, 0, -0.012, -0.012, -0.1); bm.scale.set(1, 1, 1.07);
    add(tete, new T.TorusGeometry(0.168, 0.03, 10, 30), K.mRevers, 0, 0.098, -0.012, Math.PI / 2 - 0.1).scale.set(1, 1.07, 1.3);
    add(tete, K.pompon, K.mPompon, 0, 0.292, -0.045);
    add(tete, new T.TorusGeometry(0.222, 0.011, 6, 26, Math.PI), K.mNoir, 0, 0.0, -0.01, -0.12).scale.set(0.93, 1.2, 1);
    add(tete, tube([[0.2, -0.04, 0.02], [0.185, -0.085, 0.12], [0.12, -0.1, 0.21], [0.06, -0.095, 0.25]], 0.006, 14, 5), K.mNoir); add(tete, new T.SphereGeometry(0.02, 8, 6), K.mTissu, 0.055, -0.095, 0.252);
    // le poste : siège baquet et appuie-tête, accoudoirs et manettes, pupitre et ses écrans
    add(p, new T.BoxGeometry(0.56, 0.66, 0.07), K.mTissu, 0, -0.16, -0.33, 0.06); add(p, new T.BoxGeometry(0.3, 0.2, 0.08), K.mTissu, 0, 0.3, -0.3, 0.06); add(p, new T.BoxGeometry(0.5, 0.06, 0.4), K.mTissu, 0, -0.6, -0.08);
    for (const sd of [1, -1]) {
      add(p, new T.BoxGeometry(0.07, 0.05, 0.42), K.mNoir, sd * 0.36, -0.34, 0.14); add(p, new T.CylinderGeometry(0.012, 0.016, 0.13, 8), K.mMetal, sd * 0.345, -0.255, 0.31, 0.25);
      add(p, new T.SphereGeometry(0.03, 10, 8), K.mNoir, sd * 0.345, -0.19, 0.325); add(p, new T.BoxGeometry(0.05, 0.42, 0.05), K.mNoir, sd * 0.3, -0.48, 0.5);
    }
    add(p, new T.BoxGeometry(0.66, 0.17, 0.1), K.mNoir, 0, -0.36, 0.52, -0.5);
    add(p, new T.PlaneGeometry(0.6, 0.15).rotateX(-Math.PI / 2), K.mEcran, 0, -0.283, 0.492, -0.5);
    for (let k = 0; k < 6; k++) add(p, new T.SphereGeometry(0.007, 6, 4), glow(k % 3 === 0 ? 2.4 : 0.3, k % 3 === 1 ? 2.2 : 0.5, 0.3), -0.28 + k * 0.04, -0.34, 0.585);
    return { p, tete };
  };
  // phares, faisceaux et lumière propre : pareil pour tous
  AB.subEquip = function (g, lamps) {
    const lens = [], spots = [];
    const coneMat = new T.ShaderMaterial({
      uniforms: { uK: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false,
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vT; void main(){ vT = position.z / 30.0; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform float uK; varying vec3 vN; varying vec3 vV; varying float vT; void main(){ float f = pow(abs(dot(normalize(vN), vV)), 1.4); gl_FragColor = vec4(vec3(0.72, 0.9, 1.0) * f * pow(max(1.0 - vT, 0.0), 2.6) * uK, 1.0); }',
    });
    for (const p of lamps) {
      const sd = Math.sign(p[0]) || 1; lens.push(add(g, new T.CircleGeometry(0.17, 14), new T.MeshBasicMaterial({ color: 0x222222 }), p[0], p[1], p[2] + 0.02));
      const sp = new T.SpotLight(0xe8f4ff, 0, 150, 0.78, 0.6, 1.0); sp.position.set(p[0], p[1], p[2]); sp.target.position.set(sd * 2.0, -9, 42); sp.castShadow = AB.quality === 'haut' && sd > 0; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -0.0006; sp.shadow.normalBias = 0.05; sp.shadow.camera.near = 1.2;  g.add(sp, sp.target); spots.push(sp);
      const c = new T.Mesh(new T.ConeGeometry(17, 30, 26, 1, true).translate(0, -15, 0).rotateX(-Math.PI / 2), coneMat); c.position.copy(sp.position); c.lookAt(sp.target.position); c.frustumCulled = false; c.renderOrder = 8; c.visible = false; g.add(c);
    }
    const self = new T.PointLight(0xbfe0ff, 0, 11, 1.4); self.position.set(0, 3, -1.5); g.add(self);
    return { lens, spots, coneMat, self };
  };
  const verre = (op) => std(0xa8dcff, 0.05, 0.2, { transparent: true, opacity: op });

  /* 1. L'ORQUE, version réaliste : un petit sous-marin d'exploration comme on en construit vraiment (bulle d'acrylique, carénage en panneaux
     peints, tuyères, patins, ballasts, bras, rampe de phares), à la livrée d'orque : dos noir, ventre blanc, tache derrière la bulle.
     Tout est fusionné par matière (une dizaine de maillages) ; la coque porte une peinture calculée (joints, rivets, trappes, coulures, rayures). */
  const sup = (c, n) => Math.sign(c) * Math.pow(Math.abs(c), 2 / n);
  // la coque : [z, demi-largeur, demi-hauteur haut, demi-hauteur bas, carrure] ; u = le tour (0 sous la quille, 0,5 sur le dos), v = de la queue (0) au nez (1)
  const HULL = [[-3.35, 0.10, 0.12, 0.10, 2], [-3.0, 0.30, 0.33, 0.28, 2], [-2.5, 0.54, 0.55, 0.50, 2], [-1.8, 0.82, 0.80, 0.76, 2.1], [-0.9, 1.03, 0.99, 0.96, 2.3], [0.0, 1.10, 1.05, 1.02, 2.4], [0.8, 1.08, 1.04, 1.00, 2.3], [1.6, 1.00, 0.98, 0.96, 2.1], [2.0, 0.90, 0.90, 0.88, 2]];
  const hullAt = (z) => { let i = 1; while (i < HULL.length - 1 && HULL[i][0] < z) i++; const a = HULL[i - 1], b = HULL[i], t = AB.smooth(0, 1, AB.clamp((z - a[0]) / (b[0] - a[0]), 0, 1)); return a.map((v, k) => v + (b[k] - v) * t); };
  const hullX = (z, y) => { const h = hullAt(z), b = y > 0 ? h[2] : h[3]; return h[1] * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y) / b, h[4])), 1 / h[4]); };
  function hullGeo() {
    const NA = 56, NZ = 44, pos = [], uv = [], idx = [];
    for (let k = 0; k <= NZ; k++) { const v = k / NZ, z = -3.35 + 5.35 * v, h = hullAt(z);
      for (let j = 0; j <= NA; j++) { const ph = (j / NA) * 6.2832, c = -Math.cos(ph); pos.push(h[1] * sup(Math.sin(ph), h[4]), (c > 0 ? h[2] : h[3]) * sup(c, h[4]) + 0.02, z); uv.push(j / NA, v); } }
    for (let k = 0; k < NZ; k++) for (let j = 0; j < NA; j++) { const a = k * (NA + 1) + j, b = a + 1, c = a + NA + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal; for (let k = 0; k <= NZ; k++) { const a = k * (NA + 1), b = a + NA, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), m = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / m, y / m, z / m); n.setXYZ(b, x / m, y / m, z / m); }
    return g;
  }
  // aile, dérive ou pale : profil symétrique tendu de l'emplanture au saumon. o = { a, b (bords d'attaque), ca, cb (cordes), ta, tb (épaisseurs relatives), ax (sens de la corde), up (sens de l'épaisseur), sw (flèche courbe) }
  function aile(o) {
    const N = 18, M = o.m || 7, pos = [], uv = [], idx = [], ax = o.ax || [0, 0, -1], up = o.up || [0, 1, 0];
    for (let k = 0; k <= M; k++) { const s = k / M, c = L(o.ca, o.cb, o.cl ? o.cl(s) : s), th = L(o.ta, o.tb, s) * (k === M ? 0.35 : 1), sw = o.sw ? o.sw(s) : 0;
      for (let i = 0; i <= N; i++) { const t = (i % N) / N, xc = 0.5 * (1 + Math.cos(t * 6.2832)), yt = 5 * th * (0.2969 * Math.sqrt(xc) - 0.126 * xc - 0.3516 * xc * xc + 0.2843 * xc * xc * xc - 0.1036 * xc * xc * xc * xc) * (t < 0.5 ? 1 : -1);
        for (let d = 0; d < 3; d++) pos.push(L(o.a[d], o.b[d], s) + ax[d] * (xc * c + sw) + up[d] * yt * c); uv.push(t, s); } }
    for (let k = 0; k < M; k++) for (let i = 0; i < N; i++) { const a = k * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const ct = pos.length / 3, sw = o.sw ? o.sw(1) : 0; for (let d = 0; d < 3; d++) pos.push(o.b[d] + ax[d] * (0.5 * o.cb + sw)); uv.push(0.5, 1);
    for (let i = 0; i < N; i++) idx.push(M * (N + 1) + i, ct, M * (N + 1) + i + 1);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const L = AB.lerp;
  // la peinture de la coque : couleur, relief (joints, rivets) et brillance, dessinés une fois
  function hullPaint(hi) {
    const W = hi ? 2048 : 1024, H = W / 2, r = AB.rng(303), X = (u) => u * W, Y = (v) => v * H, k = W / 2048;
    const rings = [0.10, 0.22, 0.36, 0.50, 0.64, 0.78, 0.90, 0.965], longs = [0.125, 0.375, 0.625, 0.875];
    const belly = (v) => 0.155 + 0.035 * Math.sin(v * 3.1) - 0.10 * AB.smooth(0.30, 0.05, v) + 0.085 * Math.exp(-Math.pow((v - 0.40) / 0.07, 2));
    const seams = (g, col, lw) => { g.strokeStyle = col; g.lineWidth = lw * k; g.beginPath(); for (const v of rings) { g.moveTo(0, Y(v)); g.lineTo(W, Y(v)); } for (const u of longs) { g.moveTo(X(u), Y(0.10)); g.lineTo(X(u), Y(0.965)); } g.moveTo(X(0.5), Y(0.5)); g.lineTo(X(0.5), Y(0.9));
      for (const u of [0.215, 0.785]) { if (g.roundRect) g.roundRect(X(u - 0.028), Y(0.53), X(0.056), Y(0.075), 10 * k); else g.rect(X(u - 0.028), Y(0.53), X(0.056), Y(0.075)); } g.moveTo(X(0.5) + 46 * k, Y(0.71)); g.arc(X(0.5), Y(0.71), 46 * k, 0, 6.2832); g.stroke(); };
    const rivets = (g, col, rad) => { g.fillStyle = col; const dot = (x, y) => { g.beginPath(); g.arc(x, y, rad * k, 0, 7); g.fill(); };
      for (const v of rings) for (let x = 8 * k; x < W; x += 21 * k) { dot(x, Y(v) - 7 * k); dot(x, Y(v) + 7 * k); } for (const u of longs) for (let y = Y(0.10) + 10 * k; y < Y(0.965); y += 21 * k) { dot(X(u) - 7 * k, y); dot(X(u) + 7 * k, y); }
      for (let a = 0; a < 16; a++) dot(X(0.5) + Math.cos(a * 0.3927) * 38 * k, Y(0.71) + Math.sin(a * 0.3927) * 38 * k); };
    const scuffs = [], streaks = [];
    for (let i = 0; i < 340; i++) scuffs.push([r() * W, r() * H, (r() - 0.5) * 30 * k, (20 + r() * r() * 190) * k * (r() < 0.5 ? 1 : -1), 0.6 + r() * 1.6, 0.08 + r() * 0.22]);
    for (let i = 0; i < 230; i++) { const u = r(), v0 = rings[(r() * rings.length) | 0] + (r() < 0.5 ? 0 : (r() - 0.5) * 0.1); streaks.push([u, v0, (0.02 + r() * 0.09) * (u < 0.5 ? -1 : 1), (2 + r() * 9) * k, 0.05 + r() * 0.13]); }
    const alb = AB.canvas(W, H, (g) => {
      g.fillStyle = '#11171d'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,54,66' : '4,6,9'},${0.05 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * W, r() * H, (40 + r() * 190) * k, (30 + r() * 120) * k, r() * 3, 0, 7); g.fill(); }
      g.fillStyle = '#d5dcdf';                                                                 // le ventre blanc, sa pointe vers la queue et son lobe sur le flanc
      for (const sd of [0, 1]) { g.beginPath(); g.moveTo(sd ? W : 0, 0); for (let v = 0; v <= 1.001; v += 0.01) g.lineTo(sd ? W - X(belly(v)) : X(belly(v)), Y(v)); g.lineTo(sd ? W : 0, H); g.closePath(); g.fill(); }
      for (const u of [0.345, 0.655]) { g.beginPath(); g.ellipse(X(u), Y(0.845), X(0.036), Y(0.072), u < 0.5 ? 0.25 : -0.25, 0, 7); g.fill(); }          // la tache derrière la bulle
      const sg = g.createRadialGradient(X(0.5), Y(0.36), 4, X(0.5), Y(0.36), X(0.13)); sg.addColorStop(0, 'rgba(120,134,144,0.55)'); sg.addColorStop(1, 'rgba(120,134,144,0)'); g.fillStyle = sg; g.fillRect(X(0.3), Y(0.2), X(0.4), Y(0.32));   // la selle grise
      for (const u of [0.24, 0.76]) { g.save(); g.beginPath(); g.rect(X(u - 0.05), Y(0.112), X(0.10), Y(0.03)); g.clip(); g.fillStyle = '#d9a514'; g.fillRect(X(u - 0.05), Y(0.112), X(0.10), Y(0.03)); g.fillStyle = '#15181b';       // bandes de danger près des tuyères
        for (let x = -40; x < 260; x += 34) { g.beginPath(); g.moveTo(X(u - 0.05) + x * k, Y(0.112)); g.lineTo(X(u - 0.05) + (x + 16) * k, Y(0.112)); g.lineTo(X(u - 0.05) + (x - 14) * k, Y(0.142)); g.lineTo(X(u - 0.05) + (x - 30) * k, Y(0.142)); g.fill(); } g.restore(); }
      g.fillStyle = '#e9eef0'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const sd of [0, 1]) { const u = sd ? 0.672 : 0.328; g.save(); g.translate(X(u), Y(0.615)); g.rotate(sd ? -Math.PI / 2 : Math.PI / 2); g.scale(-1, 1); g.font = `700 ${66 * k}px Inter, Arial, sans-serif`; g.fillText('L’ORQUE', 0, 0);
        g.font = `600 ${24 * k}px Inter, Arial, sans-serif`; g.fillStyle = '#aeb9bf'; g.fillText('ARCHIPEL DU TRI  ·  N° 30  ·  −400 m', 0, 58 * k); g.restore(); g.fillStyle = '#e9eef0'; }
      seams(g, 'rgba(0,0,0,0.6)', 3); seams(g, 'rgba(255,255,255,0.07)', 1); rivets(g, 'rgba(0,0,0,0.45)', 3.2); rivets(g, 'rgba(190,205,214,0.35)', 1.5);
      for (const s of streaks) { const x0 = X(s[0]), y0 = Y(s[1]), x1 = x0 + X(s[2]), gr = g.createLinearGradient(x0, 0, x1, 0), wht = s[0] < belly(s[1]) || s[0] > 1 - belly(s[1]); gr.addColorStop(0, wht ? `rgba(70,58,40,${s[4] * 2.2})` : `rgba(150,170,180,${s[4]})`); gr.addColorStop(1, 'rgba(120,130,130,0)'); g.fillStyle = gr; g.fillRect(Math.min(x0, x1), y0, Math.abs(x1 - x0), s[3]); }
      for (const s of scuffs) { g.strokeStyle = `rgba(165,180,190,${s[5]})`; g.lineWidth = s[4] * k; g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(s[0] + s[2], s[1] + s[3]); g.stroke(); }
      const tg = g.createLinearGradient(X(0.36), 0, X(0.64), 0); tg.addColorStop(0, 'rgba(96,112,98,0)'); tg.addColorStop(0.5, 'rgba(96,112,98,0.16)'); tg.addColorStop(1, 'rgba(96,112,98,0)'); g.fillStyle = tg; g.fillRect(X(0.36), 0, X(0.28), H);       // voile d'algues sur le dos
    });
    const hc = AB.canvas(W, H, (g) => { g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); seams(g, '#1c1c1c', 4.5); seams(g, '#000', 1.6); rivets(g, '#c8c8c8', 3.4); rivets(g, '#f4f4f4', 1.8);
      for (const s of scuffs) { g.strokeStyle = 'rgba(40,40,40,0.5)'; g.lineWidth = s[4] * k; g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(s[0] + s[2], s[1] + s[3]); g.stroke(); } });
    const hd = hc.getContext('2d').getImageData(0, 0, W, H).data;
    const nc = AB.canvas(W, H, (g) => { const im = g.createImageData(W, H), d = im.data, S = 0.018;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, nx = (hd[(y * W + ((x + W - 1) % W)) * 4] - hd[(y * W + ((x + 1) % W)) * 4]) * S, ny = (hd[(Math.max(0, y - 1) * W + x) * 4] - hd[(Math.min(H - 1, y + 1) * W + x) * 4]) * S, m = Math.hypot(nx, ny, 1);
        d[i] = (nx / m * 0.5 + 0.5) * 255; d[i + 1] = (ny / m * 0.5 + 0.5) * 255; d[i + 2] = (1 / m * 0.5 + 0.5) * 255; d[i + 3] = 255; } g.putImageData(im, 0, 0); });
    const rc = AB.canvas(W, H, (g) => { g.fillStyle = 'rgb(255,122,0)'; g.fillRect(0, 0, W, H); seams(g, 'rgba(255,180,0,0.9)', 4);
      for (const s of streaks) { g.fillStyle = `rgba(255,200,0,${s[4] * 3})`; g.fillRect(Math.min(X(s[0]), X(s[0]) + X(s[2])), Y(s[1]), Math.abs(X(s[2])), s[3]); }
      for (const s of scuffs) { g.strokeStyle = 'rgba(255,190,0,0.7)'; g.lineWidth = (s[4] + 1) * k; g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(s[0] + s[2], s[1] + s[3]); g.stroke(); } });
    const tx = (c, data) => { const t = AB.tex(c, { data, aniso: 8 }); t.flipY = false; return t; };
    return { map: tx(alb), normalMap: tx(nc, true), roughnessMap: tx(rc, true) };
  }
  function orque() {
    const g = new T.Group(), props = [], hi = AB.quality === 'haut', env = AB.env || null, parts = {}, envMats = [];
    const m4 = new T.Matrix4(), eu = new T.Euler(), qt = new T.Quaternion(), vp = new T.Vector3(), vs = new T.Vector3();
    const put = (key, geo, x, y, z, rx, ry, rz, sx, sy, sz) => { geo.applyMatrix4(m4.compose(vp.set(x || 0, y || 0, z || 0), qt.setFromEuler(eu.set(rx || 0, ry || 0, rz || 0)), vs.set(sx || 1, sy || sx || 1, sz || sx || 1))); (parts[key] = parts[key] || []).push(geo); };
    const pm = (m) => { m.envMap = env; envMats.push(m); m.userData.e0 = m.envMapIntensity === undefined ? 1 : m.envMapIntensity; return m; };
    const paint = hullPaint(hi);
    const M = {
      coque: pm(new T.MeshPhysicalMaterial(Object.assign({ roughness: 1, metalness: 0, clearcoat: 0.15, clearcoatRoughness: 0.5, specularIntensity: 0.6, normalScale: new T.Vector2(0.9, 0.9), side: T.DoubleSide }, paint))),
      noirp: pm(new T.MeshPhysicalMaterial({ color: 0x12181e, roughness: 0.5, metalness: 0, clearcoat: 0.22, clearcoatRoughness: 0.5, side: T.DoubleSide })),
      blanc: pm(new T.MeshPhysicalMaterial({ color: 0xc9d1d5, roughness: 0.52, clearcoat: 0.2, clearcoatRoughness: 0.5, side: T.DoubleSide })),
      metal: pm(std(0x8a9197, 0.36, 0.92, { side: T.DoubleSide })), bronze: pm(std(0xb9824a, 0.48, 1.0, { side: T.DoubleSide })),
      jaune: pm(std(0xd09a12, 0.5, 0.1, { side: T.DoubleSide })), gomme: std(0x0b0d0f, 0.75, 0, { side: T.DoubleSide }),
    };
    const tube = (pts, rad, seg) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.3), seg || 24, rad, 8);
    const cyl = (r1, r2, h, n) => new T.CylinderGeometry(r1, r2, h, n || 14);
    put('coque', hullGeo());
    put('gomme', new T.CircleGeometry(0.93, 28), 0, 0.02, 1.18); put('gomme', new T.CircleGeometry(0.2, 12), 0, 0.02, -3.34, 0, Math.PI, 0);       // cloison derrière le pilote
    // la bulle : bride boulonnée, puis l'acrylique (un voile teinté et une coque qui ne garde que les reflets)
    put('metal', new T.TorusGeometry(0.905, 0.075, 10, 48), 0, 0.05, 2.0); put('metal', new T.TorusGeometry(0.95, 0.03, 8, 48), 0, 0.05, 1.9);
    for (let a = 0; a < 28; a++) put('metal', cyl(0.022, 0.022, 0.07, 6), Math.cos(a * 0.2244) * 0.905, 0.05 + Math.sin(a * 0.2244) * 0.905, 2.07, Math.PI / 2);
    const dome = new T.SphereGeometry(0.9, 40, 28);
    const voile = add(g, dome, new T.MeshBasicMaterial({ color: 0x8fd0e0, transparent: true, opacity: 0.035, depthWrite: false }), 0, 0.05, 2.0); voile.renderOrder = 3;
    const reflets = add(g, dome, pm(new T.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.04, metalness: 0, ior: 1.49, transparent: true, blending: T.AdditiveBlending, depthWrite: false, envMapIntensity: 1.6 })), 0, 0.05, 2.0); reflets.renderOrder = 4; reflets.material.defines.AB_ADD = 1;
    // la lampe du poste : une lumière du fond (AB.LUM), douce et sans reflet sur la bulle (une vraie lampe y faisait une tache blanche devant le pilote)
    const pil = pilote(g, 0, -0.1, 1.95, 1.05), cab = new T.Object3D(); cab.position.set(0, 0.42, 2.52); AB.cabLum = AB.cabLum || AB.LUM.add({ p: new T.Vector3(), c: [0.86, 0.74, 0.58], r: 3.2, src: 0.55 }); g.add(cab);
    // le kiosque : un aileron d'orque, haut et couché, avec son mât (feu à éclats, antenne)
    put('noirp', aile({ a: [0, 0.95, 0.62], b: [0, 2.3, -0.55], ca: 1.75, cb: 0.42, ta: 0.17, tb: 0.13, up: [1, 0, 0], m: 9, cl: (s) => Math.pow(s, 0.8), sw: (s) => 0.28 * s * s }));
    put('metal', cyl(0.018, 0.024, 0.75, 6), 0, 2.5, -1.02); put('metal', cyl(0.006, 0.01, 1.1, 5), 0.06, 2.6, -1.1); put('gomme', new T.SphereGeometry(0.06, 10, 8), 0, 2.2, -0.82);
    const feu = add(g, new T.SphereGeometry(0.05, 8, 6), glow(5, 0.4, 0.3), 0, 2.9, -1.02);
    // les plans avant (les nageoires), l'empennage (la caudale) et la dérive basse
    for (const sd of [1, -1]) {
      put('noirp', aile({ a: [sd * 0.98, -0.28, 1.05], b: [sd * 2.2, -0.5, 0.55], ca: 0.95, cb: 0.4, ta: 0.13, tb: 0.1, sw: (s) => 0.35 * s * s }));
      put('noirp', aile({ a: [sd * 0.2, 0.02, -2.7], b: [sd * 1.5, 0.06, -3.0], ca: 0.85, cb: 0.3, ta: 0.11, tb: 0.09, sw: (s) => 0.3 * s * s }));
      add(g, new T.SphereGeometry(0.035, 8, 6), sd > 0 ? glow(3.2, 0.15, 0.1) : glow(0.15, 2.8, 0.5), sd * 2.2, -0.5, 0.18);                       // feux de bord : rouge à bâbord, vert à tribord
      // les propulseurs : pylône, tuyère profilée, moteur, redresseurs, grille, et l'hélice à cinq pales
      const tx = sd * 1.5, ty = 0.08, tz = -1.95;
      put('noirp', aile({ a: [sd * 0.72, ty, tz + 0.42], b: [tx - sd * 0.1, ty, tz + 0.36], ca: 0.62, cb: 0.5, ta: 0.2, tb: 0.2, m: 3 }));
      put('noirp', new T.LatheGeometry([[0.40, -0.30], [0.455, -0.2], [0.47, -0.05], [0.455, 0.14], [0.425, 0.3], [0.395, 0.14], [0.385, -0.05], [0.39, -0.2], [0.40, -0.30]].map((p) => new T.Vector2(p[0], p[1])), 30), tx, ty, tz, Math.PI / 2);
      put('metal', new T.CapsuleGeometry(0.115, 0.5, 6, 14), tx, ty, tz + 0.08, Math.PI / 2);
      for (let a = 0; a < 3; a++) put('metal', new T.BoxGeometry(0.03, 0.3, 0.22), tx + Math.cos(a * 2.094 + 0.5) * 0.25, ty + Math.sin(a * 2.094 + 0.5) * 0.25, tz + 0.1, 0, 0, a * 2.094 + 0.5 - Math.PI / 2);
      for (let a = 0; a < 2; a++) put('metal', cyl(0.012, 0.012, 0.8, 5), tx, ty, tz + 0.3, 0, 0, a * 1.5708 + 0.785);
      const blades = []; for (let b = 0; b < 5; b++) { const an = (b / 5) * 6.2832, rx = Math.cos(an), ry = Math.sin(an), pa = 0.95, pb = 0.42;
        blades.push(aile({ a: [rx * 0.09 + ry * 0.06, ry * 0.09 - rx * 0.06, 0.05], b: [rx * 0.37 + ry * 0.035, ry * 0.37 - rx * 0.035, 0.02], ca: 0.13, cb: 0.1, ta: 0.1, tb: 0.06, m: 4, cl: (s) => Math.sin(s * 2.4) * 0.9,
          ax: [-ry * Math.cos(pb), rx * Math.cos(pb), -Math.sin(pa * 0.7)], up: [-ry * 0.5, rx * 0.5, 0.86] })); }
      blades.push(new T.SphereGeometry(0.1, 12, 8).scale(1, 1, 1.5));
      const h = new T.Mesh(AB.merge(blades), M.bronze); h.position.set(tx, ty, tz - 0.24); g.add(h); props.push(h);
      // ballasts, patins, mains courantes
      put('blanc', new T.CapsuleGeometry(0.25, 2.5, 8, 18), sd * 0.83, -0.74, 0.05, Math.PI / 2); for (const bz of [-0.95, 0.05, 1.05]) put('metal', new T.TorusGeometry(0.258, 0.022, 6, 22), sd * 0.83, -0.74, bz);
      put('jaune', tube([[sd * 0.66, -1.16, 1.62], [sd * 0.66, -1.34, 1.2], [sd * 0.66, -1.36, 0], [sd * 0.66, -1.34, -1.35], [sd * 0.66, -1.14, -1.8]], 0.05, 30));
      for (const bz of [1.0, -0.1, -1.2]) put('metal', cyl(0.03, 0.03, 0.42, 7), sd * 0.7, -1.16, bz, 0, 0, sd * 0.18);
      put('metal', tube([[sd * 0.44, 0.92, 1.25], [sd * 0.46, 1.16, 1.05], [sd * 0.47, 1.17, 0.2], [sd * 0.44, 1.12, -1.25], [sd * 0.4, 0.9, -1.5]], 0.022, 28));
      for (const bz of [0.75, -0.2, -1.05]) put('metal', cyl(0.016, 0.016, 0.2, 5), sd * 0.465, 1.07, bz);
      // la rampe de phares
      put('metal', cyl(0.2, 0.17, 0.34, 16), sd * 0.62, -0.78, 1.56, Math.PI / 2); put('gomme', new T.TorusGeometry(0.19, 0.03, 6, 18), sd * 0.62, -0.78, 1.73);
      put('gomme', cyl(0.07, 0.07, 0.16, 10), sd * 0.24, -0.84, 1.66, Math.PI / 2); add(g, new T.CircleGeometry(0.055, 10), glow(1.4, 1.6, 1.8), sd * 0.24, -0.84, 1.745);
      // filet de diodes le long du flanc, qui épouse la coque
      const pts = []; for (let z = -1.0; z <= 1.45; z += 0.35) pts.push([sd * (hullX(z, 0.26) + 0.012), 0.28, z]);
      (parts.trait = parts.trait || []).push(tube(pts, 0.016, 20));
    }
    put('noirp', aile({ a: [0, -0.2, -2.72], b: [0, -1.0, -3.0], ca: 0.7, cb: 0.3, ta: 0.11, tb: 0.09, up: [1, 0, 0], sw: (s) => 0.22 * s }));
    put('gomme', new T.BoxGeometry(1.7, 0.09, 0.12), 0, -0.9, 1.5); put('jaune', new T.TorusGeometry(0.09, 0.022, 6, 14), 0, 1.1, 1.35, 0, Math.PI / 2);
    // le bras de prélèvement, replié sous la bulle, et la caméra
    put('jaune', cyl(0.05, 0.05, 0.6, 8), -0.36, -1.02, 1.82, 1.25); put('metal', new T.SphereGeometry(0.07, 8, 6), -0.36, -1.11, 2.1); put('jaune', cyl(0.04, 0.04, 0.5, 8), -0.36, -0.95, 2.28, -0.75);
    for (const d of [-1, 1]) put('metal', new T.BoxGeometry(0.025, 0.05, 0.2), -0.36 + d * 0.045, -0.77, 2.5, -0.5, d * 0.18);
    put('gomme', new T.SphereGeometry(0.11, 12, 10), 0.3, -1.0, 1.9); put('metal', cyl(0.06, 0.06, 0.14, 10), 0.3, -1.0, 2.0, Math.PI / 2);
    const trait = glow(0.5, 1.7, 2.0);
    for (const k in parts) { const m = new T.Mesh(AB.merge(parts[k]), k === 'trait' ? trait : M[k]); m.castShadow = false; g.add(m); }
    return Object.assign({ g, props, feu, tete: pil.tete, trait, envMats, cabA: cab }, AB.subEquip(g, [[0.62, -0.78, 1.745], [-0.62, -0.78, 1.745]]));
  }

  /* 2. LA RAIE : un planeur aux grandes ailes en flèche, nacré à dos bleu nuit, tuyères lumineuses */
  function raie() {
    const g = new T.Group(), props = [], nacre = std(0xaebcc8, 0.32, 0.3), bleu = std(0x123a5a, 0.35, 0.4), gris = std(0x2a3138, 0.5, 0.5), trait = glow(0.2, 1.8, 1.6);
    add(g, new T.SphereGeometry(1, 36, 22), nacre).scale.set(1.5, 0.62, 3.0);
    add(g, new T.SphereGeometry(1, 30, 16, 0, 6.2832, 0, 1.25), bleu, 0, 0.05, -0.25).scale.set(1.34, 0.62, 2.7);              // le dos sombre
    for (const sd of [1, -1]) {
      const w = AB.faune.fin({ span: 3.4, n: 14, thick: 0.07, uv: [0.5, 0.5], chord: (t) => 2.6 * (1 - 0.78 * t) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 8))), sweep: (t) => 1.9 * t * t });
      w.applyMatrix4(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(sd, 0, 0), new T.Vector3(0, sd, 0)));
      add(g, w, nacre, sd * 1.0, -0.02, 1.25, 0, 0, sd * -0.07);
      add(g, new T.BoxGeometry(0.05, 0.05, 1.5), trait, sd * 2.3, -0.06, -0.45, 0, sd * -0.62, 0);                             // filet lumineux sur l'aile
      add(g, new T.SphereGeometry(0.08, 8, 6), sd > 0 ? glow(0.3, 3.2, 0.7) : glow(3.6, 0.4, 0.3), sd * 4.32, -0.26, -0.72);  // feux de bout d'aile
      add(g, new T.BoxGeometry(0.05, 0.85, 0.9), bleu, sd * 0.55, 0.55, -2.45, 0.35, 0, sd * -0.3);                            // deux dérives en V
      add(g, new T.CylinderGeometry(0.3, 0.3, 0.12, 22).rotateX(Math.PI / 2), trait, sd * 0.6, 0, -2.84); add(g, new T.TorusGeometry(0.31, 0.055, 8, 22), gris, sd * 0.6, 0, -2.9);
    }
    add(g, new T.SphereGeometry(1, 26, 16), verre(0.4), 0, 0.3, 1.25).scale.set(0.8, 0.55, 1.25); pilote(g, 0, 0.18, 1.35, 0.85);
    const feu = add(g, new T.SphereGeometry(0.06, 8, 6), glow(5, 0.4, 0.3), 0, 0.78, -1.2);
    return Object.assign({ g, props, feu }, AB.subEquip(g, [[0.55, -0.3, 2.6], [-0.55, -0.3, 2.6]]));
  }

  /* 3. LE SCAPHANDRE : une sphère de laiton rivetée, trois hublots éclairés, ballasts rouges, lanternes au bout de deux bras */
  function scaphandre() {
    const g = new T.Group(), props = [], laiton = std(0xb5872e, 0.3, 0.8), cuivre = std(0x9c5a2c, 0.4, 0.8), rouge = std(0x7c1f1b, 0.45, 0.3), gris = std(0x2a2d30, 0.5, 0.6);
    add(g, new T.SphereGeometry(1.35, 40, 26), laiton);
    pilote(g, 0, 0.0, 0.85, 0.8);
    for (const a of [0, 1.1, -1.1]) {                                                                                         // hublots : devant et de chaque côté
      const h = new T.Group(); h.rotation.y = a; g.add(h);
      add(h, new T.CylinderGeometry(0.47, 0.52, 0.3, 26, 1, true).rotateX(Math.PI / 2), cuivre, 0, 0.12, 1.3); add(h, new T.TorusGeometry(0.47, 0.08, 10, 28), cuivre, 0, 0.12, 1.45);
      add(h, new T.CircleGeometry(0.46, 26), std(0xffe2a8, 0.08, 0, { emissive: 0xffa94a, emissiveIntensity: a ? 0.7 : 0.35, transparent: true, opacity: a ? 0.85 : 0.5 }), 0, 0.12, 1.44);
      for (let k = 0; k < 8; k++) add(h, new T.SphereGeometry(0.04, 6, 5), cuivre, Math.cos(k * 0.785) * 0.47, 0.12 + Math.sin(k * 0.785) * 0.47, 1.52);
    }
    add(g, new T.TorusGeometry(1.36, 0.06, 8, 44), cuivre, 0, 0, 0, Math.PI / 2); add(g, new T.TorusGeometry(1.36, 0.06, 8, 44), cuivre, 0, 0, 0, 0, Math.PI / 2);      // cerclages
    add(g, new T.CylinderGeometry(0.5, 0.6, 0.3, 22), cuivre, 0, 1.38, 0); add(g, new T.TorusGeometry(0.3, 0.04, 8, 22), gris, 0, 1.64, 0, Math.PI / 2); add(g, new T.CylinderGeometry(0.04, 0.04, 0.22, 6), gris, 0, 1.56, 0);   // écoutille et volant
    for (const sd of [1, -1]) {
      add(g, new T.CapsuleGeometry(0.42, 1.9, 6, 18).rotateX(Math.PI / 2), rouge, sd * 1.72, -0.4, -0.3);                      // ballasts
      for (const z of [0.45, -1.05]) add(g, new T.TorusGeometry(0.43, 0.04, 6, 20), gris, sd * 1.72, -0.4, z);
      add(g, new T.BoxGeometry(0.5, 0.1, 0.3), gris, sd * 1.3, -0.3, -0.3);
      add(g, new T.CylinderGeometry(0.035, 0.035, 1.1, 6).rotateX(Math.PI / 2), gris, sd * 0.98, 0.98, 1.25, -0.3, sd * 0.25, 0);  // bras des lanternes
      add(g, new T.CylinderGeometry(0.21, 0.14, 0.34, 14).rotateX(Math.PI / 2), cuivre, sd * 1.12, 1.14, 1.75);
      add(g, new T.CylinderGeometry(0.05, 0.05, 2.4, 6).rotateX(Math.PI / 2), gris, sd * 0.8, -1.52, -0.1);                    // patins
      for (const z of [0.6, -0.8]) add(g, new T.CylinderGeometry(0.035, 0.035, 0.5, 5), gris, sd * 0.78, -1.3, z);
    }
    add(g, new T.CylinderGeometry(0.3, 0.5, 0.7, 16).rotateX(Math.PI / 2), cuivre, 0, 0, -1.55);                               // l'hélice dans sa cage
    helice(g, props, 0, 0, -2.15, 0.62, cuivre, laiton); add(g, new T.TorusGeometry(0.62, 0.035, 6, 26), cuivre, 0, 0, -2.45);
    for (let k = 0; k < 4; k++) add(g, new T.CylinderGeometry(0.02, 0.02, 0.32, 5).rotateX(Math.PI / 2), cuivre, Math.cos(k * 1.571 + 0.785) * 0.62, Math.sin(k * 1.571 + 0.785) * 0.62, -2.3);
    add(g, new T.BoxGeometry(0.05, 0.9, 0.5), rouge, 0, 0, -2.78);
    const feu = add(g, new T.SphereGeometry(0.07, 8, 6), glow(5, 0.4, 0.3), 0, 1.8, 0);
    return Object.assign({ g, props, feu }, AB.subEquip(g, [[1.12, 1.14, 1.94], [-1.12, 1.14, 1.94]]));
  }
  AB.subs = [orque, raie, scaphandre]; AB.subNoms = ['L’Orque', 'La Raie', 'Le Scaphandre'];
})();
