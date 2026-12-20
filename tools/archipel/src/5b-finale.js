  // ===================================================================== le film final du 25 (rendu hors ligne)
  // Seulement dans l'archipel assemblé par `FINALE=1 node tools/archipel/build.mjs` : jamais dans la page du site.
  // Rendu image par image (archipel.film('finale') puis archipel.shot(t)) ; le montage, les titres, la voix et la musique
  // se font ensuite en Python. Demande du commanditaire (20/12) : un vol en 3D, et des souvenirs de toutes les portes,
  // tantôt vus par les yeux de Flocon (vue subjective), tantôt Flocon vu de dos ou de côté.

  // La caméra des films : l'orbite habituelle, ou une position directe (px, py, pz → regard vers tx, ty, tz),
  // plus un roulis (roll), un champ (fov) et un plan proche (near, pour voir la perche de Flocon en vue subjective).
  applyCam = ((orbit) => function () {
    if (cam.px == null) orbit(); else { camera.position.set(cam.px, cam.py, cam.pz); camera.lookAt(cam.tx, cam.ty, cam.tz); }
    if (cam.roll) camera.rotateZ(cam.roll);
    const fov = cam.fov || 38, near = cam.near || 1;
    if (camera.fov !== fov || camera.near !== near) { camera.fov = fov; camera.near = near; camera.updateProjectionMatrix(); }
  })(applyCam);
  window.__finaleH = (x, z) => H(x, z);
  const OV = (tx, ty, tz, yaw, pitch, dist, o) => Object.assign({ px: null, tx, ty, tz, yaw, pitch, dist, roll: 0, fov: 38, near: 1 }, o);
  const PV = (px, py, pz, tx, ty, tz, o) => Object.assign({ px, py, pz, tx, ty, tz, yaw: 0, pitch: 0, dist: 1, roll: 0, fov: 54, near: 0.05 }, o);
  const fwd = (a, d) => [Math.sin(a) * d, Math.cos(a) * d];

  // les acteurs en plus : les petits du village (tenues de couleur), la grosse boule de neige, l'éclat sur lequel vole Flocon
  const TENUES = [['#c8352a', '#f3efe6'], ['#2f7f86', '#f2c230'], ['#7b4bb0', '#9fd8ff'], ['#e08a1e', '#2f7f86'], ['#3a8f4a', '#e8d9b0'], ['#d0507a', '#f2c230']];
  MAKERS.petit = () => makeHero(0.34);
  MAKERS.neige = () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 4), Mt('#f4f8ff', { roughness: 0.95, flatShading: false })); m.castShadow = true; m.receiveShadow = true; const g = new THREE.Group(); g.add(m); g.ball = m; return g; };
  MAKERS.eclat = () => { const g = new THREE.Group(); const c = new THREE.Group(); c.rotation.z = Math.PI / 2; g.add(c); shard(c, 0, 0, 0, 1.25, 0); g.halo = glowSprite('#ffd98a', 7); g.add(g.halo); return g; };
  MAKERS.trace = () => glowSprite('#ffe3a6', 1);
  MAKERS.colis = () => { const g = new THREE.Group(); P3(g, BOX, Mt('#b8322a', { roughness: 0.8 }), 0, 0.3, 0, 0.6, 0.6, 0.6); P3(g, BOX, Mt('#f2c230'), 0, 0.3, 0, 0.62, 0.62, 0.12); P3(g, BOX, Mt('#f2c230'), 0, 0.3, 0, 0.12, 0.62, 0.62); return g; };
  function tenue(h, i) {   // le bonnet et l'écharpe d'un petit, à ses couleurs (ses matières sont à lui : makeHero les crée à chaque fois)
    if (h._tenue === i) return h; h._tenue = i; const [a, b] = TENUES[i % TENUES.length], K = lin('#2f7f86').getHexString(), W = lin('#f2c230').getHexString();
    h.traverse((o) => { if (!o.isMesh || !o.material || !o.material.color) return; if (o._c == null) o._c = o.material.color.getHexString(); if (o._c === K) o.material.color = lin(a); else if (o._c === W) o.material.color = lin(b); });
    return h;
  }
  const petitAt = (i, x, y, z, ang, pose) => { const h = penguinAt('petit#' + i, x, y, z, ang, Object.assign({ scarf: true, pole: false }, pose)); tenue(h, i); h.parts.head.visible = true; return h; };
  const floconAt = (x, y, z, ang, pose) => { const h = heroAt(x, y, z, ang, pose); h.parts.head.visible = true; h.scale.setScalar(0.5); return h; };
  // vue subjective : Flocon est là, tête cachée, la caméra à ses yeux ; on voit sa perche et sa flamme
  function pov(x, z, ang, o) {
    o = o || {}; const y = (o.y != null ? o.y : H(x, z)) + (o.dy || 0), h = heroAt(x, y, z, ang, Object.assign({ raise: 0.55 }, o.pose)); h.scale.setScalar(0.5); h.parts.head.visible = false; h.parts.scarf.visible = false;
    const bob = o.bob || 0, t = o.t || 0, [ex, ez] = fwd(ang, 0.22), [lx, lz] = fwd(ang + (o.look || 0), 12), at = o.at || [x + lx, y + 0.98 + (o.up || 0) * 12 - 1.2, z + lz];
    return PV(x + ex + Math.cos(ang) * Math.sin(t * 7) * 0.03 * bob, y + 0.98 + Math.abs(Math.sin(t * 7)) * 0.05 * bob, z + ez, at[0], at[1], at[2], { roll: (o.roll || 0) + Math.sin(t * 3.5) * 0.012 * bob, fov: o.fov || 62 });
  }

  // le parcours du vol au-dessus de l'archipel : d'île en île, dans l'ordre des portes
  function volGeo() {
    const D = archGeo(), g = (id) => LIVE.find((x) => x.def.id === id), et = g('etoile'), tr = et.def.sites.find((s) => s.t === 'bigtree');
    D.tree = [et.at[0] + tr.x * ARCH_S, et.H(tr.x, tr.z) * ARCH_S, et.at[1] + tr.z * ARCH_S];
    if (et.star) { et.star.updateMatrixWorld(true); const v = new THREE.Vector3(); et.star.getWorldPosition(v); D.star = [v.x, v.y, v.z]; } else D.star = [D.tree[0], D.tree[1] + 15, D.tree[2]];
    const P = [[D.ig[0] - 30, 26, D.ig[1] + 40], [D.ig[0] + 6, 20, D.ig[1] - 4], [D.fort[0] - 50, 30, D.fort[2] + 40], [D.mont[0] + 10, 36, D.mont[1] + 30], [D.mont[0] + 30, 30, D.mont[1] - 25],
      [D.vil[0] - 10, 16, D.vil[1] - 6], [D.vil[0] + 40, 22, D.vil[1] + 30], [D.port[0] - 10, 20, D.port[1] + 26], [D.port[0] + 20, 24, D.port[1] - 30], [D.fort[0] + 30, 28, D.fort[2] + 20], [D.fort[0] - 6, 22, D.fort[2] - 18], [D.star[0] + 30, D.star[1] + 26, D.star[2] - 40], [D.star[0], D.star[1] + 8, D.star[2] + 2]];
    D.curve = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'centripetal', 0.5);
    return D;
  }
  // Flocon sur son éclat, à l'instant u (0 → 1) du parcours ; la caméra le suit (side : décalage sur le côté)
  function vol(D, u, tt, o) {
    o = o || {}; const c = D.curve, p = c.getPointAt(Math.min(0.999, u)), q = c.getPointAt(Math.min(1, u + 0.004)), r = c.getPointAt(Math.max(0, u - 0.004)),
      a = yawOf(q.x - p.x, q.z - p.z), a0 = yawOf(p.x - r.x, p.z - r.z), turn = Math.atan2(Math.sin(a - a0), Math.cos(a - a0)), bank = Math.max(-0.5, Math.min(0.5, turn * 40));
    const e = act('eclat'); e.position.set(p.x, p.y - 0.55, p.z); e.rotation.set(0, a + Math.PI / 2, -bank * 0.8); e.halo.material.opacity = 0.75 + 0.2 * Math.sin(tt * 9);
    const h = floconAt(p.x, p.y - 0.12, p.z, a, { t: tt, lean: -0.15, up: 0.2, raise: 0.3, scarf: true, pole: false, wave: o.wave || 0 }); h.rotation.z = -bank * 0.7;
    for (let i = 0; i < 14; i++) { const s = act('trace#' + i), w = c.getPointAt(Math.max(0, u - (i + 1) * 0.0022)); s.position.set(w.x, w.y - 0.5, w.z); s.scale.setScalar((1.9 - i * 0.11) * (0.9 + 0.2 * Math.sin(tt * 20 + i))); s.material.opacity = 0.55 * (1 - i / 14); }
    const back = o.back || 7, up = o.up || 2.2, side = o.side || 0, [bx, bz] = fwd(a, -back), [sx, sz] = fwd(a + Math.PI / 2, side);
    return PV(p.x + bx + sx, p.y + up, p.z + bz + sz, p.x + Math.sin(a) * 6, p.y + 0.4, p.z + Math.cos(a) * 6, { roll: -bank * 0.35 + (o.roll || 0), fov: o.fov || 52, near: 0.2 });
  }

  const DARK = (k, S) => (S.def.home ? 1 : 1);
  FILMS.finale = { name: 'Le film final du 25', hidden: true, shots: [
    // ---- l'ouverture : les vingt-quatre éclats volent vers le grand sapin, l'Étoile se rallume (10 s)
    { tag: 'ouverture', scene: 'archipel', dur: 10, hour: [21.4, 21.6], lit: 1, power: 1, fx: (k) => sm(0.72, 0.8, k), init: () => volGeo(),
      cam: (k, tt, D) => OV(D.star[0], D.star[1] - 6, D.star[2], 0.9 - 0.25 * k, 0.32 - 0.12 * k, 150 - 75 * sm(0, 1, k)),
      act: (k, tt, D) => { for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283 + 0.3 * Math.sin(i * 7.1), rr = 220 + 60 * Math.sin(i * 3.3), from = [D.star[0] + Math.sin(a) * rr, D.star[1] + 60 + 40 * Math.sin(i * 1.7), D.star[2] + Math.cos(a) * rr];
        const t0 = 0.05 + (i % 12) * 0.045 + 0.02 * Math.sin(i * 5), u = (k - t0) / 0.2; if (u > -0.05 && u < 1.6) poseComet(act('comet#' + i), from, D.star, u, 1.2); } } },
    // ---- le vol : un seul parcours, coupé en morceaux au montage (40 s)
    { tag: 'vol', scene: 'archipel', dur: 40, hour: [21.6, 22.2], lit: 1, power: 1, fx: 1, init: () => volGeo(),
      cam: (k, tt, D) => vol(D, k, tt, { side: 2.4 * Math.sin(k * 9), up: 2.0 + 1.2 * Math.sin(k * 5), back: 6.5 + 2 * Math.sin(k * 7) }),
      act: () => {} },

    // ---- les souvenirs, une porte après l'autre (5 s chacun ; le montage en garde 3 à 4)
    // 1 · La nuit où l'Étoile s'est brisée : chez Mamie, les éclats tombent du ciel (Flocon de dos)
    { tag: 's01', scene: 'igloo', dur: 5, hour: [21.0, 21.1], lit: 1, power: 1, fx: 0, init: () => { const D = igGeo(); D.fx = D.mx - 2.3; D.fz = D.mz + 0.9; D.a = yawOf(D.e0[0] - D.fx, D.e0[1] - D.fz); return D; },
      cam: (k, tt, D) => { const [ax, az] = fwd(D.a, 5); return OV(D.fx + ax, H(D.fx, D.fz) + 1.0 + 1.6 * k, D.fz + az, D.a + Math.PI + 0.12, 0.13, 8.5 - 1.2 * k, { fov: 54 }); },
      act: (k, tt, D) => { floconAt(D.fx, H(D.fx, D.fz), D.fz, D.a, { t: tt, up: 0.7, raise: 0.25, pole: true });
        for (let i = 0; i < 7; i++) { const u = (k - i * 0.1) / 0.45, [ox, oz] = fwd(D.a + (i - 3) * 0.12, 160), [tx, tz] = fwd(D.a + (i - 3) * 0.2, 60 + i * 8); if (u > -0.1 && u < 1.5) poseComet(act('comet#' + i), [D.fx + ox, 70 + i * 8, D.fz + oz], [D.fx + tx, 0, D.fz + tz], u, 0.7); } } },
    // 2 · L'éclat du lac gelé : à fond sur la glace (vue subjective)
    { tag: 's02', scene: 'sapins', dur: 5, hour: [16.4, 16.6], lit: 0.5, power: 0.6, fx: 0, init: () => fortGeo(),
      cam: (k, tt, D) => { const a = 0.6 + 0.5 * Math.sin(k * 3), d = -15 + 30 * k, x = D.x + Math.sin(0.6) * d + Math.cos(0.6) * 3 * Math.sin(k * 6), z = D.z + Math.cos(0.6) * d; return pov(x, z, a, { t: tt, bob: 0.6, y: D.y, dy: 0.05, roll: -0.12 * Math.cos(k * 3), fov: 74, pose: { lean: 0.5, raise: 0.3 } }); },
      act: () => {} },
    // 3 · L'écharpe de Mamie : au coin du feu (Flocon et Mamie)
    { tag: 's03', scene: 'igloo', dur: 5, hour: [18.2, 18.3], lit: 1, power: 1, fx: 0, init: () => igGeo(),
      cam: (k, tt, D) => OV(D.mx - 1.1, D.my + 1.0, D.mz + 0.3, 0.75 - 0.45 * k, 0.12, 5.4 - 1.0 * k),
      act: (k, tt, D) => duo(D, tt, { knit: true, hero: { up: 0.35, wave: 0.4 * sm(0.5, 0.7, k) }, hop: sm(0.55, 0.7, k) * (1 - sm(0.8, 0.95, k)) }) },
    // 4 · Les Monts Givrés : on grimpe, le Yéti se dresse (vue subjective)
    { tag: 's04', scene: 'mont', dur: 5, hour: [16.5, 16.7], storm: 0.25, power: 0.2, lit: 0.3, init: () => { const D = montGeo(); D.yx = D.px + 0.5; D.yz = D.pz + 6; D.yy = H(D.yx, D.yz); return D; },
      cam: (k, tt, D) => { const pts = [[D.px + 5, D.pz + 20], [D.px + 1.5, D.pz + 10.5]], a = along(pts, sm(0, 1, k)), up = sm(0.35, 0.55, k); return pov(a.x, a.z, a.ang, { t: tt, bob: 1, fov: 62, at: [D.yx, D.yy + 2.2 + 1.2 * up, D.yz] }); },
      act: (k, tt, D) => { const y = act('yeti'); y.position.set(D.yx, D.yy, D.yz); y.rotation.y = yawOf(D.px + 5 - D.yx, D.pz + 21 - D.yz); const up = sm(0.35, 0.55, k); poseYeti(y, { t: tt, up, roar: up, look: 0 }); } },
    // 7 · Le village grognon : Flocon file entre les grincheux (de dos)
    { tag: 's07', scene: 'etoile', dur: 5, hour: [16.4, 16.6], power: 0.15, lit: 0.2, init: () => etoileGeo(),
      cam: (k, tt, D) => { const a = 0.4 + 1.1 * k, x = D.tx + Math.sin(a) * 12, z = D.tz + Math.cos(a) * 12; return OV(x, H(x, z) + 1.2, z, a - Math.PI / 2 - 0.5, 0.22, 7, { fov: 46 }); },
      act: (k, tt, D) => { villageMonsters(tt, D, 1); const a = 0.4 + 1.1 * k, x = D.tx + Math.sin(a) * 12, z = D.tz + Math.cos(a) * 12; floconAt(x, H(x, z), z, a + Math.PI / 2, { walk: 1, phase: tt * 11, t: tt, pole: true, raise: 0.4 }); } },
    // 8 · La Tour des bonshommes : tout en haut, sous l'aurore (contre-plongée)
    { tag: 's08', scene: 'etoile', dur: 5, hour: [22.0, 22.1], power: 1, lit: 1, fx: 1, init: () => { const D = etoileGeo(); D.x = D.tx + 9; D.z = D.tz + 7; D.y = H(D.x, D.z); return D; },
      cam: (k, tt, D) => OV(D.x, D.y + 4.5 + 1.5 * k, D.z, yawOf(D.tx - D.x, D.tz - D.z) + 1.7 + 0.25 * k, -0.28 + 0.1 * k, 12 - 2 * k, { fov: 50 }),
      act: (k, tt, D) => { let y = D.y; for (let i = 0; i < 5; i++) { const m = act('mini#' + i); m.position.set(D.x + 0.12 * Math.sin(i * 2.3 + tt), y, D.z); m.rotation.y = 0.8 + i * 0.4; poseSnow(m, { t: tt, ph: i, wave: 0.4 }); y += 1.32; }
        floconAt(D.x, y, D.z, 0.9, { t: tt, up: 0.9, raise: 1, pole: true, wave: 0.6 * sm(0.4, 0.7, k) }); } },
    // 9 · La chorale sans voix : les petits chantent au pied du grand sapin (Flocon dirige)
    { tag: 's09', scene: 'etoile', dur: 5, hour: [19.6, 19.7], power: 1, lit: 1, fx: 1, init: () => etoileGeo(),
      cam: (k, tt, D) => OV(D.tx, D.ty + 1.2, D.tz + 8.5, 0.2 - 0.35 * k, 0.2, 11 - 1.5 * k, { fov: 42 }),
      act: (k, tt, D) => { for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3, x = D.tx + Math.sin(a) * 6.5, z = D.tz + 9 + Math.cos(a) * 1.8 - 3; petitAt(i, x, H(x, z), z, Math.PI + a * 0.4, { t: tt + i, talk: 1, up: 0.35 + 0.1 * Math.sin(tt * 3 + i) }); }
        const fx = D.tx, fz = D.tz + 10.5; floconAt(fx, H(fx, fz), fz, 0, { t: tt, raise: 0.6 + 0.4 * Math.sin(tt * 4), pole: true, phase: tt * 4, wave: 0.8 }); } },
    // 10 · La grande boule : Flocon pousse une boule qui grossit (de côté)
    { tag: 's10', scene: 'etoile', dur: 5, hour: [15.3, 15.5], power: 0.6, lit: 0, init: () => { const D = etoileGeo(); D.p = [[D.tx - 15, D.tz + 11], [D.tx + 13, D.tz + 11]]; return D; },
      cam: (k, tt, D) => { const a = along(D.p, k), r = 1 + 1.4 * k; return OV(a.x, H(a.x, a.z) + r * 0.8, a.z, a.ang - Math.PI / 2 + 0.35, 0.16, 9 + 3 * k, { fov: 44 }); },
      act: (k, tt, D) => { const a = along(D.p, k), r = 0.8 + 1.4 * k, [bx, bz] = fwd(a.ang, r + 0.5), b = act('neige'); b.position.set(a.x + bx, H(a.x + bx, a.z + bz) + r * 0.92, a.z + bz); b.scale.setScalar(r); b.ball.rotation.x = k * 14;
        floconAt(a.x, H(a.x, a.z), a.z, a.ang, { walk: 1, phase: tt * 9, t: tt, lean: 0.35, raise: 0.9, pole: false }); } },
    // 11 · Le siège du sapin : les monstres de Noël tournent autour, Flocon brandit sa flamme
    { tag: 's11', scene: 'etoile', dur: 5, hour: [20.6, 20.7], power: 0.25, lit: 0.3, fx: (k) => sm(0.6, 0.8, k), init: () => etoileGeo(),
      cam: (k, tt, D) => OV(D.tx, D.ty + 1.0, D.tz + 9, -0.5 + 0.4 * k, 0.36, 15, { fov: 46 }),
      act: (k, tt, D) => { MONSTERS.forEach((kind, i) => { const a = -tt * 0.4 + i / MONSTERS.length * 6.283, r = 7 + (i % 3) * 1.3 + 4 * sm(0.6, 0.9, k), m = act(kind + '#' + i), x = D.tx + Math.sin(a) * r, z = D.tz + Math.cos(a) * r; m.position.x = x; m.position.z = z; m.rotation.y = a - Math.PI / 2; poseMinion(m, tt, i * 1.3, H(x, z)); });
        const fx = D.tx + 0.5, fz = D.tz + 12; floconAt(fx, H(fx, fz), fz, Math.PI, { t: tt, raise: sm(0.4, 0.6, k), up: 0.4, pole: true, flame: 1 }); } },
    // 14 · Les grincheux du port : les gerbes de poudreuse endorment les bonshommes grognons
    { tag: 's14', scene: 'port', dur: 5, hour: [17.0, 17.1], power: 0.4, lit: 0.6, init: () => portGeo(),
      cam: (k, tt, D) => { const p = D.P(-4, 0); return OV(p[0], 1.4, p[1], yawOf(D.d[0], D.d[1]) + 2.4, 0.3, 11 - 2 * k, { fov: 44 }); },
      act: (k, tt, D) => { for (let i = 0; i < 4; i++) { const p = D.P(-2 - i * 2.4, (i % 2 ? 1 : -1) * 1.6), m = act('mini#' + i), z = sm(0.35 + i * 0.1, 0.45 + i * 0.1, k); m.position.set(p[0], 0.3, p[1]); m.rotation.y = 0.5 * i; poseSnow(m, { t: tt * (1 - z), ph: i, hop: 1 - z, wave: 1 - z }); m.rotation.z = 0.25 * z * (i % 2 ? 1 : -1);
          for (let q = 0; q < 3; q++) { const w = (k - (0.3 + i * 0.1)) * 3 - q * 0.15; if (w <= 0 || w >= 1) continue; const s = act('puff#' + (i * 3 + q)); s.position.set(p[0] + (q - 1) * 0.6 * w, 1 + w, p[1]); s.scale.setScalar(1 + 3 * w); s.material.opacity = 0.5 * (1 - w); } }
        const f = D.P(1.5, 0); floconAt(f[0], 0.3, f[1], yawOf(-D.d[0], -D.d[1]), { t: tt, walk: 0.3, phase: tt * 6, pole: true, raise: 0.3 }); } },
    // 15 · Le relais du port : colis à porter le long de la jetée (vue subjective)
    { tag: 's15', scene: 'port', dur: 5, hour: [9.6, 9.8], power: 1, lit: 0, init: () => portGeo(),
      cam: (k, tt, D) => { const p = D.P(-14 + 12 * k, 0.6 * Math.sin(k * 5)); return pov(p[0], p[1], yawOf(D.d[0], D.d[1]) + 0.15 * Math.sin(k * 4), { t: tt, bob: 1, y: 0.3, up: -0.05, fov: 60, pose: { raise: 0.1 } }); },
      act: (k, tt, D) => { for (let i = 0; i < 8; i++) { const p = D.P(-6 + (i % 4) * 0.7, 1.5 + Math.floor(i / 4) * 0.7), c = act('colis#' + i); c.position.set(p[0], 0.3 + (i > 5 ? 0.6 : 0), p[1]); c.rotation.y = i * 0.7; } } },
    // 16 · Le village en devinettes : la Grande Trieuse, la nuit, les lanternes du quai
    { tag: 's16', scene: 'port', dur: 5, hour: [17.6, 17.7], power: 0.6, lit: 1, init: () => sorterGeo(),
      cam: (k, tt, D) => OV(D.x, D.y + 2.2, D.z, D.yaw + 0.7 - 0.35 * k, 0.16, 19 - 3 * k, { fov: 42 }),
      act: (k, tt, D) => { const g = act('sorter'); g.position.set(D.x, D.y, D.z); g.rotation.y = D.yaw; poseSorter(g, tt); const [fx, fz] = [D.x + Math.sin(D.yaw + 0.6) * 4.5, D.z + Math.cos(D.yaw + 0.6) * 4.5];
        floconAt(fx, H(fx, fz), fz, yawOf(D.x - fx, D.z - fz), { t: tt, up: 0.4, pole: true, raise: 0.5, look: 0.3 * Math.sin(tt * 2) }); } },
    // 17 · La farandole des quais : une file de petits derrière Flocon (vue d'en haut)
    { tag: 's17', scene: 'etoile', dur: 5, hour: [15.6, 15.8], power: 1, lit: 0, init: () => etoileGeo(),
      cam: (k, tt, D) => OV(D.tx, D.ty + 0.5, D.tz, 2.2 + 0.5 * k, 0.5, 30, { fov: 40 }),
      act: (k, tt, D) => { const L = (s) => { const a = 1.2 + k * 2.2 - s * 0.085, r = 12.5 + 0.8 * Math.sin(a * 5), x = D.tx + Math.sin(a) * r, z = D.tz + Math.cos(a) * r; return [x, H(x, z), z, a + Math.PI / 2]; };
        const f = L(0); floconAt(f[0], f[1], f[2], f[3], { walk: 1, phase: tt * 10, t: tt, pole: false, wave: 0.6 });
        for (let i = 1; i < 13; i++) { const p = L(i); petitAt(i, p[0], p[1], p[2], p[3], { walk: 1, phase: tt * 11 + i, t: tt }); } } },
    // 18 · La grande tournée : barques et lanternes entre les îles (vue d'avion)
    { tag: 's18', scene: 'archipel', dur: 5, hour: [16.9, 17.1], lit: 0.5, power: 1, fx: 0, init: () => volGeo(),
      cam: (k, tt, D) => OV(lerp(D.vil[0], D.port[0], 0.5) + 10 * k, 4, lerp(D.vil[1], D.port[1], 0.5), -0.9 + 0.2 * k, 0.55, 120 - 15 * k, { fov: 38 }),
      act: (k, tt, D) => { for (let i = 0; i < 4; i++) { const b = act('dinghy#' + i), u = (k * 0.5 + i * 0.25) % 1, x = lerp(D.vil[0] + 30, D.port[0] - 30, u), z = lerp(D.vil[1] + 10 + i * 6, D.port[1] - 6 + i * 4, u); b.position.set(x, 0.1, z); b.scale.setScalar(2.2); b.rotation.y = yawOf(D.port[0] - D.vil[0], D.port[1] - D.vil[1]); } } },
    // 21 · La Grande Glissade : à plat ventre sur la glace, ça tourne (vue subjective très basse)
    { tag: 's21', scene: 'sapins', dur: 5, hour: [15.0, 15.2], lit: 0, power: 1, init: () => fortGeo(),
      cam: (k, tt, D) => { const d = -16 + 30 * k, a = 2.2 + 0.25 * k, x = D.x + Math.sin(2.2) * d, z = D.z + Math.cos(2.2) * d; return pov(x, z, a, { t: tt, y: D.y, dy: -0.62, bob: 0.2, roll: 0.08 * Math.sin(tt * 2), fov: 80, up: -0.04, pose: { lean: 1.2, raise: 0 } }); },
      act: () => {} },
    // 22 · La descente du fort : la pente, droit vers le fort (vue subjective)
    { tag: 's22', scene: 'sapins', dur: 5, hour: [17.3, 17.5], lit: 0.5, power: 0.5, init: () => fortGeo(),
      cam: (k, tt, D) => { const pts = [[-4, 64], [-3, 46], [-1, 30], [0, 18]], a = along(pts, sm(0, 1, k) * 0.7 + k * 0.3); return pov(a.x, a.z, a.ang, { t: tt, bob: 0.4, dy: 0.5, roll: -0.08 * Math.sin(k * 9), fov: 72, at: [D.x, D.y + 5, D.z] }); },
      act: (k, tt, D) => { const f = act('fort'); f.position.set(D.x, D.y, D.z); f.scale.setScalar(1); f.rotation.y = 0; } },
    // 23 · À la queue leu leu : les petits de l'école entrent dans le fort de glace
    { tag: 's23', scene: 'sapins', dur: 5, hour: [16.0, 16.2], lit: 0.5, power: 0.8, init: () => fortGeo(),
      cam: (k, tt, D) => OV(D.x + 1, D.y + 1.2, D.z + 13, 0.75 - 0.25 * k, 0.28, 12, { fov: 44 }),
      act: (k, tt, D) => { const f = act('fort'); f.position.set(D.x, D.y, D.z); f.scale.setScalar(1); f.rotation.y = 0;
        for (let i = 0; i < 8; i++) { const s = 16 - 18 * k + i * 1.3, x = D.x + 0.8 * Math.sin(i), z = D.z + 6 + s * 0.8; petitAt(i, x, H(x, z), z, Math.PI, { walk: 1, phase: tt * 11 + i, t: tt }); } } },
    // 24 · La nuit de Noël : le Golem, ses yeux qui luisent ; Flocon lève sa flamme
    { tag: 's24', scene: 'sapins', dur: 5, hour: [18.6, 18.7], lit: 0.4, power: 0.4, init: () => fortGeo(),
      cam: (k, tt, D) => PV(D.x + 2.6 - 0.6 * k, D.y + 1.9, D.z + 6.4 - 0.8 * k, D.x, D.y + 5.2, D.z - 1, { fov: 50, near: 0.2 }),
      act: (k, tt, D) => { golemAtFort(D, tt, { eyes: 1, look: 0.15 * Math.sin(tt), bend: 0.3 * sm(0.6, 0.9, k), nod: 0.3 * sm(0.6, 0.9, k) }); const fx = D.x + 1.3, fz = D.z + 3.6;
        floconAt(fx, H(fx, fz), fz, yawOf(D.x - fx, D.z - 1 - fz), { t: tt, raise: sm(0.2, 0.5, k), up: 0.6, pole: true }); } },
  ] };
