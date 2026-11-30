
  // ================================================================ les personnages : faits de boules et de blocs, comme le reste
  // les trois pingouins : Flocon (bonnet, écharpe, perche à feu), Mamie Banquise (châle, lunettes, tricot), Monsieur le Maire (haut-de-forme, écharpe d'élu, lettre)
  function makeHero(scale, o) {
    o = o || {}; const kind = o.kind || 'flocon';
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const M = (c, q) => new THREE.MeshStandardMaterial(Object.assign({ color: lin(c), roughness: 0.75 }, q));
    const ink = M(kind === 'mamie' ? '#4a5384' : kind === 'maire' ? '#252d40' : '#3554c9'), cream = M('#f3efe6'), amber = M('#f0962c'), knit = M('#2f7f86', { roughness: 0.95 }), wool = M('#f2c230', { roughness: 0.95 }), wood = M('#5a4030'), black = M('#0e1016', { roughness: 0.25 });
    const S = (par, r, m, x, y, z, sx, sy, sz) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), m); s.position.set(x, y, z); s.scale.set(sx || 1, sy || 1, sz || 1); s.castShadow = true; par.add(s); return s; };
    const wide = kind === 'mamie' ? 1.14 : 1;
    S(body, 0.62, ink, 0, 0.86, 0, wide, 1.28, 0.95 * wide); S(body, 0.5, cream, 0, 0.8, 0.2 * wide, 0.9 * wide, 1.2, 0.8);
    for (const s of [-1, 1]) S(g, 0.2, amber, s * 0.24, 0.08, 0.2, 1, 0.42, 1.5);
    const head = new THREE.Group(); head.position.set(0, 1.8, 0); body.add(head);
    S(head, 0.44, ink, 0, 0, 0); S(head, 0.33, cream, 0, -0.05, 0.19, 1, 0.9, 0.72);
    for (const s of [-1, 1]) { S(head, 0.058, black, s * 0.15, 0.07, 0.4); S(head, 0.018, new THREE.MeshBasicMaterial({ color: 0xffffff }), s * 0.15 + 0.02, 0.1, 0.447).castShadow = false; }
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.36, 8).rotateX(Math.PI / 2), amber); beak.position.set(0, -0.07, 0.5); head.add(beak);
    const scarf = new THREE.Group(); body.add(scarf);
    if (kind === 'flocon') {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.47, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), knit); dome.position.y = 0.1; dome.castShadow = true; head.add(dome);
      const brim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.1, 8, 18).rotateX(Math.PI / 2), cream); brim.position.y = 0.14; head.add(brim); S(head, 0.15, cream, 0, 0.62, 0);
      const sc = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.12, 8, 16).rotateX(Math.PI / 2), wool); sc.position.y = 1.46; scarf.add(sc);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.09), wool); tail.position.set(-0.3, 1.16, 0.4); tail.rotation.z = 0.2; scarf.add(tail); for (const y of [0.16, -0.12]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.09, 0.1), M('#6d2fa8', { roughness: 0.95 })); st.position.y = y; tail.add(st); }
      scarf.visible = o.scarf !== false;
    } else if (kind === 'mamie') {
      const shawl = new THREE.Mesh(new THREE.ConeGeometry(0.98, 1.05, 16, 1, true), M('#2aa39b', { roughness: 0.95, side: THREE.DoubleSide })); shawl.position.y = 1.22; shawl.castShadow = true; body.add(shawl);
      const gold = M('#d8b04a', { roughness: 0.3, metalness: 0.7 }); for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.02, 6, 16), gold); r.position.set(s * 0.15, 0.07, 0.455); head.add(r); }
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.02), gold); br.position.set(0, 0.07, 0.47); head.add(br);
      S(head, 0.2, M('#e9e6ee'), 0, 0.42, -0.14);   // le chignon
      const steel = M('#c9ccd4', { metalness: 0.6, roughness: 0.3 }); for (const s of [-1, 1]) { const n = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.95, 5), steel); n.position.set(s * 0.08, 1.02, 0.66); n.rotation.z = s * 0.75; n.rotation.x = 0.3; body.add(n); }
      const piece = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.6, 0.06), wool); piece.position.set(0, 0.72, 0.68); piece.castShadow = true; body.add(piece); g.knit = piece;
    } else {
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.62, 14), black); hat.position.y = 0.66; hat.castShadow = true; head.add(hat);
      const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 16), black); hb.position.y = 0.36; head.add(hb);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.12, 14), M('#b8322a')); band.position.y = 0.45; head.add(band);
      for (const s of [-1, 1]) S(head, 0.1, cream, s * 0.14, -0.19, 0.43, 1.6, 0.5, 0.6);   // la moustache
      const sash = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.075, 6, 22).rotateX(Math.PI / 2), M('#c8352a')); sash.position.y = 0.95; sash.rotation.z = 0.62; sash.scale.z = 0.95; body.add(sash);
      S(body, 0.09, M('#e0b244', { metalness: 0.7, roughness: 0.3 }), -0.2, 0.75, 0.6);
    }
    const fl = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 0.58 * wide, 1.3, 0); a.rotation.z = s * 0.32; S(a, 0.2, ink, 0, -0.34, 0, 0.34, 1.55, 0.8); body.add(a); return a; });
    if (kind === 'maire') { const letter = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.03), new THREE.MeshStandardMaterial({ color: lin('#fbf7ec'), roughness: 0.9 })); letter.position.set(0, -0.82, 0.12); fl[1].add(letter); const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 8).rotateX(Math.PI / 2), M('#b8322a')); seal.position.set(0, -0.82, 0.14); fl[1].add(seal); }
    const pole = new THREE.Group(); pole.position.set(0.76, 0.95, 0.14); body.add(pole);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 4.0, 6).translate(0, 1.4, 0), wood); stick.castShadow = true; pole.add(stick);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: lin('#ffd27a').multiplyScalar(1.6) })); flame.position.y = 3.5; flame.scale.y = 1.4; pole.add(flame);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.halo, color: lin('#ffb060'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); halo.position.y = 3.5; halo.scale.setScalar(3.2); halo.renderOrder = 4; pole.add(halo);
    pole.visible = kind === 'flocon' && o.pole !== false;
    g.parts = { body, head, beak, flL: fl[0], flR: fl[1], pole, halo, scarf }; g.scale.setScalar(scale); return g;
  }
  function poseHero(g, o) {
    const p = g.parts, w = o.walk || 0, ph = o.phase || 0, r = o.raise || 0; if (o.scarf != null) p.scarf.visible = !!o.scarf; if (o.pole != null) p.pole.visible = !!o.pole; p.body.rotation.x = o.lean || 0;
    p.body.rotation.z = Math.sin(ph) * 0.15 * w; p.body.position.y = Math.abs(Math.sin(ph)) * 0.08 * w;
    p.flL.rotation.z = -0.32 - Math.max(0, Math.sin(ph)) * 0.25 * w - (o.wave || 0) * (1.6 + 0.5 * Math.sin(ph * 2)); p.flR.rotation.z = 0.32 + Math.max(0, -Math.sin(ph)) * 0.2 * w; p.flR.rotation.x = -r * 0.9;
    p.pole.rotation.x = 0.08 + r * 0.56; p.pole.rotation.z = -Math.sin(ph) * 0.05 * w;
    const tk = o.talk || 0, T = o.t || 0; p.head.rotation.set(-(o.up || 0) + tk * 0.07 * Math.sin(T * 15), (o.look || 0) + tk * 0.05 * Math.sin(T * 6.1), Math.sin(ph) * -0.06 * w + tk * 0.04 * Math.sin(T * 9.3)); p.beak.rotation.x = tk * 0.3 * Math.abs(Math.sin(T * 13)); p.beak.scale.y = 1 + tk * 0.5 * Math.abs(Math.sin(T * 13));
    p.halo.scale.setScalar(3.2 + 0.5 * Math.sin((o.t || 0) * 11) * Math.sin((o.t || 0) * 6.3)); p.halo.material.opacity = o.flame == null ? 1 : o.flame;
  }
  function makeGolem() {   // le Golem de givre : des blocs de glace, de la neige sur les épaules, deux yeux qui luisent
    const g = new THREE.Group(), ice = new THREE.MeshStandardMaterial({ color: lin('#a8d2ea'), roughness: 0.3, metalness: 0.05, flatShading: true, emissive: lin('#14405c'), emissiveIntensity: 0.45 }), frost = new THREE.MeshStandardMaterial({ color: lin('#eef4fa'), roughness: 0.85, flatShading: true });
    const C = (par, r, m, x, y, z, sx, sy, sz) => { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), m); s.position.set(x, y, z); s.scale.set(sx || 1, sy || 1, sz || 1); s.rotation.set(x * 1.3 + 0.2, y * 0.7, z * 0.9 + 0.3); s.castShadow = true; par.add(s); return s; };
    const spike = (par, m, x, y, z, r, h, down) => { const s = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), m); s.position.set(x, y, z); if (down) s.rotation.x = Math.PI; s.castShadow = true; par.add(s); return s; };
    for (const s of [-1, 1]) { C(g, 1.0, ice, s * 1.15, 1.5, 0, 1.0, 1.7, 1.1); C(g, 0.9, frost, s * 1.2, 0.35, 0.35, 1.2, 0.5, 1.5); }
    const torso = new THREE.Group(); torso.position.y = 3.0; g.add(torso);
    C(torso, 1.9, ice, 0, 0.8, 0, 1.2, 0.95, 0.95); C(torso, 2.3, ice, 0, 2.9, 0, 1.3, 1.1, 1.0); C(torso, 1.4, frost, 0, 4.4, -0.9, 1.4, 0.5, 0.9);
    for (const s of [-1, 1]) { C(torso, 1.15, frost, s * 2.5, 4.35, -0.1, 1.2, 0.6, 1.1); for (let k = 0; k < 3; k++) spike(torso, ice, s * (1.2 + k * 0.7), 1.55 - k * 0.1, 1.5 - k * 0.25, 0.14, 0.7 + (k % 2) * 0.4, true); }
    const head = new THREE.Group(); head.position.set(0, 5.55, 0.3); torso.add(head);
    C(head, 1.15, ice, 0, 0, 0, 1.12, 1, 1); const brow = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 1.0), frost); brow.position.set(0, 0.56, 0.55); brow.rotation.x = 0.28; brow.castShadow = true; head.add(brow);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + 0.4; spike(head, ice, Math.sin(a) * 0.62, 1.15 + (k % 2) * 0.2, Math.cos(a) * 0.55 - 0.1, 0.2, 0.9 + (k % 3) * 0.35); }
    for (let k = 0; k < 4; k++) spike(head, ice, -0.5 + k * 0.33, -1.05, 0.72, 0.11, 0.5 + (k % 2) * 0.3, true);
    const gem = new THREE.MeshStandardMaterial({ color: lin('#7fe9ff'), roughness: 0.12, metalness: 0.1, flatShading: true, emissive: lin('#27b6f2'), emissiveIntensity: 1.15 });
    const crown = [-1, 0, 1].map((k) => { const c = new THREE.Group(); c.position.set(k * 0.74, 1.82 + (k ? 0 : 0.34), 0.42); c.rotation.z = -k * 0.3; const m = new THREE.Mesh(OCT, gem); m.scale.set(0.3, 0.86, 0.3); c.add(m); c.halo = glowSprite('#5fd6ff', 2); c.add(c.halo); head.add(c); return c; });   // sa couronne : les trois éclats de givre
    const eyeM = new THREE.MeshBasicMaterial({ color: lin('#9ff3ff').multiplyScalar(1.4) }), halos = [];
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), eyeM); e.position.set(s * 0.45, 0.12, 0.96); head.add(e); const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.halo, color: lin('#7fe6ff'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); h.position.set(s * 0.45, 0.12, 1.1); h.scale.setScalar(1.5); head.add(h); halos.push(h); }
    const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 3.0, 4.0, 0); a.rotation.z = s * 0.1; C(a, 0.9, ice, 0, -1.3, 0, 0.95, 1.6, 0.95); C(a, 1.0, ice, 0, -3.7, 0.1, 1.0, 1.5, 1.0); C(a, 1.1, ice, 0, -5.3, 0.2, 1.1, 0.95, 1.1); spike(a, ice, 0.3, -2.4, 0.5, 0.12, 0.7, true); torso.add(a); return a; });
    g.parts = { torso, head, brow, crown, armL: arms[0], armR: arms[1], halos }; g.scale.setScalar(0.85); return g;
  }
  function poseGolem(g, o) {
    const p = g.parts, t = o.t || 0, sit = o.sit || 0, ang = o.angry || 0, n = o.crown || 0, cg = o.crownGlow == null ? 1 : o.crownGlow; p.torso.scale.y = 1 + 0.012 * Math.sin(t * 1.3); p.torso.position.y = 3.0 - 1.15 * sit; p.torso.rotation.x = (o.bend || 0) + 0.16 * sit; p.head.rotation.set((o.nod || 0), o.look || 0, 0);
    p.brow.rotation.x = 0.28 + 0.34 * ang; p.brow.position.y = 0.56 - 0.13 * ang;
    p.crown.forEach((c, i) => { c.visible = i < n; c.rotation.y = t * 0.7 + i * 2; c.halo.scale.setScalar((1.5 + 1.3 * cg) * (1 + 0.1 * Math.sin(t * 3 + i * 2))); c.halo.material.opacity = 0.16 + 0.3 * cg; });
    p.armL.rotation.x = Math.sin(t * 0.9) * 0.04 - (o.reachL || 0); p.armR.rotation.x = -Math.sin(t * 0.9) * 0.04 - (o.reachR || 0);
    for (const h of p.halos) { h.material.opacity = 0.7 * (o.eyes == null ? 1 : o.eyes) * (0.75 + 0.25 * Math.sin(t * 2.1)); h.scale.setScalar(1.5 + 0.2 * Math.sin(t * 2.1)); }
  }
  function makeDinghy() {   // la barque de Flocon, avec son fanal à la proue
    const g = makeBoat(false, '#2f7f86'); g.scale.setScalar(0.62);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 5), new THREE.MeshStandardMaterial({ color: lin('#221f22') })); post.position.set(0, 1.3, 2.6); g.add(post);
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: lin('#ffd27a').multiplyScalar(1.5) })); l.position.set(0, 2.1, 2.6); g.add(l);
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.halo, color: lin('#ffb060'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); h.position.set(0, 2.1, 2.6); h.scale.setScalar(7); h.renderOrder = 4; g.add(h);
    return g;
  }
  // ================================================================ les méchants et les monstres de Noël, repris de la première version de la quête
  const Mt = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: lin(c), roughness: 0.8 }, o));
  const SPH = new THREE.SphereGeometry(1, 16, 12), ICO1 = new THREE.IcosahedronGeometry(1, 1), BOX = new THREE.BoxGeometry(1, 1, 1), CONE = new THREE.ConeGeometry(1, 1, 8), CYL = new THREE.CylinderGeometry(1, 1, 1, 12), OCT = new THREE.OctahedronGeometry(1, 0);
  const P3 = (par, geo, m, x, y, z, sx, sy, sz) => { const s = new THREE.Mesh(geo, m); s.position.set(x, y, z); s.scale.set(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy, sz == null ? (sx == null ? 1 : sx) : sz); s.castShadow = true; par.add(s); return s; };
  const EYE_W = new THREE.MeshBasicMaterial({ color: 0xf2f2f2 }), EYE_Y = new THREE.MeshBasicMaterial({ color: lin('#ffe066') }), COAL = Mt('#0e1016', { roughness: 0.3 }), ICE = Mt('#a8d2ea', { roughness: 0.3, metalness: 0.05, flatShading: true, emissive: lin('#14405c'), emissiveIntensity: 0.4 }), SHARD_M = new THREE.MeshBasicMaterial({ color: lin('#8ff1ff').multiplyScalar(1.5) });
  const glowSprite = (col, size) => { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.halo, color: lin(col), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); h.scale.setScalar(size); h.renderOrder = 4; return h; };   // dessiné après la mer, sinon l'eau le recouvre
  // deux yeux, et des sourcils froncés si le personnage est grognon
  function eyes(par, x, y, z, r, angry, white) { for (const s of [-1, 1]) { if (white) P3(par, SPH, white, s * x, y, z, r).castShadow = false; P3(par, SPH, COAL, s * x * (white ? 0.96 : 1), y, z + (white ? r * 0.62 : 0), white ? r * 0.5 : r); if (angry) { const b = P3(par, BOX, COAL, s * x, y + r * 1.25, z + r * 0.5, r * 2.4, r * 0.5, r * 0.6); b.rotation.z = s * 0.45 * angry; } } }
  // un éclat de givre : c'est lui qui dérègle celui qui le porte
  function shard(par, x, y, z, s, rz) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.z = rz || 0; P3(g, OCT, SHARD_M, 0, 0, 0, 0.42 * s, 1.15 * s, 0.42 * s).castShadow = false; g.halo = glowSprite('#6fe0ff', 4.6 * s); g.add(g.halo); par.add(g); return g; }
  function makeYeti() {   // le Yéti grognon des Monts Givrés
    const g = new THREE.Group(), fur = Mt('#eef2f6', { flatShading: true, roughness: 0.95 }), fur2 = Mt('#dfe7ef', { flatShading: true, roughness: 0.95 }), skin = Mt('#7f9bb8', { roughness: 0.7 }), body = new THREE.Group(); g.add(body);
    P3(body, ICO1, fur, 0, 3.0, 0, 2.3, 2.7, 2.0); P3(body, ICO1, fur2, 0, 2.7, 0.9, 1.6, 1.9, 1.4);
    for (const s of [-1, 1]) { P3(g, ICO1, fur, s * 1.1, 0.9, 0, 0.9, 1.1, 1.0); P3(g, SPH, skin, s * 1.15, 0.25, 0.5, 0.85, 0.35, 1.2); }
    const head = new THREE.Group(); head.position.set(0, 5.6, 0.3); body.add(head);
    P3(head, ICO1, fur, 0, 0, 0, 1.35, 1.25, 1.25); P3(head, SPH, skin, 0, -0.15, 0.75, 0.85, 0.7, 0.6); eyes(head, 0.36, 0.1, 1.22, 0.17, 1, EYE_Y);
    P3(head, BOX, COAL, 0, -0.52, 1.24, 0.7, 0.24, 0.2); for (const s of [-1, 1]) { P3(head, CONE, EYE_W, s * 0.24, -0.4, 1.32, 0.09, 0.26, 0.09); P3(head, CONE, Mt('#c9cdd6'), s * 0.98, 0.95, 0, 0.22, 0.75, 0.22).rotation.z = -s * 0.5; }
    g.shard = shard(head, 0.3, 1.45, 0.15, 0.8, -0.35);
    const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 2.2, 4.6, 0.2); P3(a, ICO1, fur, 0, -1.3, 0, 0.75, 1.5, 0.75); P3(a, ICO1, fur, 0, -3.2, 0.2, 0.7, 1.3, 0.7); P3(a, SPH, skin, 0, -4.5, 0.3, 0.75, 0.6, 0.75); body.add(a); return a; });
    g.parts = { body, head, armL: arms[0], armR: arms[1] }; g.scale.setScalar(0.9); return g;
  }
  function poseYeti(g, o) { const p = g.parts, t = o.t || 0, up = o.up || 0; p.body.rotation.z = Math.sin(t * 2.2) * 0.05 * (1 + up); p.body.position.y = Math.abs(Math.sin(t * 4.4)) * 0.25 * up; p.head.rotation.set(-(o.roar || 0) * 0.45, o.look || 0, Math.sin(t * 3.1) * 0.1 * up);
    p.armL.rotation.z = -0.15 - up * (2.5 + 0.25 * Math.sin(t * 9)); p.armR.rotation.z = 0.15 + up * (2.5 + 0.25 * Math.sin(t * 9 + 1)); g.shard.halo.material.opacity = 0.7 + 0.3 * Math.sin(t * 5); }
  function makeSnowBoss(scale, mini) {   // le Gros Bonhomme, et ses bonshommes grognons en plus petit
    const g = new THREE.Group(), sn = Mt('#f2f5f9', { roughness: 0.9 }), tw = Mt('#5a4030'), body = new THREE.Group(); g.add(body);
    P3(body, SPH, sn, 0, 1.9, 0, 2.2); P3(body, SPH, sn, 0, 4.9, 0, 1.65); for (let k = 0; k < 3; k++) P3(body, SPH, COAL, 0, 4.2 + k * 0.7, 1.62 - Math.abs(k - 1) * 0.12, 0.16);
    const head = new THREE.Group(); head.position.set(0, 7.2, 0); body.add(head); P3(head, SPH, sn, 0, 0, 0, 1.15); eyes(head, 0.42, 0.22, 1.02, 0.17, 1.2);
    P3(head, CONE, Mt('#ee7d22'), 0, 0, 1.5, 0.17, 0.9, 0.17).rotation.x = Math.PI / 2; for (let k = 0; k < 5; k++) { const x = -0.4 + k * 0.2; P3(head, SPH, COAL, x, -0.42 - 0.2 * (x / 0.4) * (x / 0.4), 1.02, 0.07); }
    P3(head, CYL, COAL, 0, 1.45, 0, 0.75, 0.9, 0.75); P3(head, CYL, COAL, 0, 0.98, 0, 1.15, 0.08, 1.15); P3(head, CYL, Mt('#b8322a'), 0, 1.12, 0, 0.77, 0.2, 0.77);
    const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 1.5, 5.3, 0); a.rotation.z = -s * 1.1; P3(a, CYL, tw, 0, 1.3, 0, 0.09, 2.6, 0.09); P3(a, CYL, tw, 0.3, 2.3, 0, 0.05, 0.8, 0.05).rotation.z = -0.7; P3(a, CYL, tw, -0.3, 2.1, 0, 0.05, 0.7, 0.05).rotation.z = 0.7; body.add(a); return a; });
    if (!mini) g.shard = shard(body, 0.6, 5.0, 1.6, 0.75, 0.5);
    g.parts = { body, head, armL: arms[0], armR: arms[1] }; g.scale.setScalar(scale); return g;
  }
  function poseSnow(g, o) { const p = g.parts, t = o.t || 0; p.body.rotation.z = Math.sin(t * 2.6 + (o.ph || 0)) * 0.06; p.body.position.y = Math.abs(Math.sin(t * 5 + (o.ph || 0))) * (o.hop || 0); p.head.rotation.y = o.look || 0; p.armL.rotation.z = 1.1 + Math.sin(t * 4) * 0.25 * (o.wave || 0); p.armR.rotation.z = -1.1 - Math.sin(t * 4 + 1) * 0.25 * (o.wave || 0); if (g.shard) g.shard.halo.material.opacity = 0.7 + 0.3 * Math.sin(t * 5); }
  function makeMinion(kind) {   // les monstres de Noël
    const g = new THREE.Group();
    if (kind === 'boule') { P3(g, SPH, Mt('#c62f2f', { roughness: 0.22, metalness: 0.35 }), 0, 0.72, 0, 0.6); P3(g, CYL, Mt('#e0b244', { metalness: 0.7, roughness: 0.3 }), 0, 1.36, 0, 0.16, 0.16, 0.16); eyes(g, 0.2, 0.85, 0.52, 0.1, 1, EYE_W); for (const s of [-1, 1]) P3(g, SPH, COAL, s * 0.22, 0.08, 0.1, 0.14, 0.09, 0.2); }
    else if (kind === 'cadeau') { const pur = Mt('#7c5cff'), gold = Mt('#f2b84b'); P3(g, BOX, pur, 0, 0.45, 0, 0.95, 0.9, 0.95); P3(g, BOX, gold, 0, 0.45, 0, 0.2, 0.92, 0.97); P3(g, BOX, COAL, 0, 0.93, 0.2, 0.8, 0.12, 0.5);
      const lid = new THREE.Group(); lid.position.set(0, 0.9, -0.5); lid.rotation.x = -0.6; P3(lid, BOX, pur, 0, 0.12, 0.52, 1.05, 0.24, 1.05); P3(lid, BOX, gold, 0, 0.13, 0.52, 0.22, 0.26, 1.07); eyes(lid, 0.22, 0.32, 0.92, 0.1, 1, EYE_W); g.add(lid); g.lid = lid;
      for (let k = 0; k < 4; k++) P3(g, CONE, EYE_W, -0.3 + k * 0.2, 1.0, 0.44, 0.06, 0.2, 0.06); }
    else if (kind === 'biscuit') { const br = Mt('#a8642c', { roughness: 0.9 }); P3(g, CYL, br, 0, 1.3, 0, 0.32, 0.14, 0.32).rotation.x = Math.PI / 2; P3(g, BOX, br, 0, 0.78, 0, 0.5, 0.6, 0.14); for (const s of [-1, 1]) { P3(g, BOX, br, s * 0.42, 0.9, 0, 0.42, 0.16, 0.14).rotation.z = s * 0.4; P3(g, BOX, br, s * 0.16, 0.24, 0, 0.18, 0.5, 0.14); }
      eyes(g, 0.11, 1.34, 0.08, 0.045, 1.2); for (let k = 0; k < 3; k++) P3(g, SPH, EYE_W, 0, 0.6 + k * 0.17, 0.08, 0.04); }
    else if (kind === 'sapin') { const gr = Mt('#2f6e47', { flatShading: true }); P3(g, CYL, Mt('#4a3628'), 0, 0.2, 0, 0.12, 0.4, 0.12); P3(g, CONE, gr, 0, 0.85, 0, 0.62, 1.0, 0.62); P3(g, CONE, gr, 0, 1.45, 0, 0.45, 0.85, 0.45); P3(g, CONE, Mt('#eef3f8'), 0, 1.72, 0, 0.2, 0.36, 0.2); eyes(g, 0.17, 0.82, 0.42, 0.085, 1.3, EYE_W); }
    else if (kind === 'glacon') { const c = P3(g, CONE, ICE, 0, 1.9, 0, 0.3, 1.4, 0.3); c.rotation.x = Math.PI; eyes(g, 0.12, 2.25, 0.24, 0.06, 1, EYE_W); const h = glowSprite('#6fe0ff', 1.6); h.position.y = 1.9; h.material.opacity = 0.5; g.add(h); }
    else { const dk = Mt('#3a2f52'); P3(g, SPH, dk, 0, 2.6, 0, 0.3, 0.36, 0.28); eyes(g, 0.11, 2.68, 0.24, 0.06, 0, EYE_Y); for (const s of [-1, 1]) { P3(g, CONE, dk, s * 0.14, 2.98, 0, 0.07, 0.2, 0.07); const w = new THREE.Group(); w.position.set(s * 0.2, 2.62, 0); const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.1, 0, s * 1.1, 0.35, 0, s * 0.9, -0.3, 0, 0, 0.1, 0, s * 0.9, -0.3, 0, 0, -0.2, 0], 3)); wg.computeVertexNormals(); const wm = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: lin('#3a2f52'), side: THREE.DoubleSide })); wm.castShadow = true; w.add(wm); g.add(w); (g.wings = g.wings || []).push([w, s]); } }
    g.kind = kind; g.scale.setScalar(1.35); return g;
  }
  function poseMinion(g, t, ph, y) { const k = g.kind; g.position.y = y + (k === 'glacon' || k === 'chauve' ? Math.sin(t * 3 + ph) * 0.35 : Math.abs(Math.sin(t * 6 + ph)) * 0.45); if (g.lid) g.lid.rotation.x = -0.35 - 0.4 * Math.abs(Math.sin(t * 5 + ph)); if (g.wings) for (const [w, s] of g.wings) w.rotation.z = s * Math.sin(t * 14 + ph) * 0.7; if (k === 'boule' || k === 'biscuit') g.rotation.z = Math.sin(t * 6 + ph) * 0.14; }
  function makeSorter() {   // la Grande Trieuse de l'Archipel du Tri, détraquée
    const g = new THREE.Group(), steel = Mt('#3f6672', { roughness: 0.5, metalness: 0.4 }), dark = Mt('#27323a', { roughness: 0.6, metalness: 0.3 }), brass = Mt('#c9a04a', { roughness: 0.35, metalness: 0.7 }), belt = Mt('#1d2228'), body = new THREE.Group(); g.add(body);
    P3(body, BOX, dark, 0, 0.5, 0, 9.4, 1.0, 6); P3(body, BOX, steel, 0, 3.3, 0, 7, 4.6, 4.6); P3(body, new THREE.CylinderGeometry(1.9, 0.8, 2.2, 12), brass, 0, 6.7, 0); P3(body, CYL, dark, 2.6, 7.2, -1.2, 0.42, 3.2, 0.42); P3(body, CYL, brass, 2.6, 8.8, -1.2, 0.5, 0.25, 0.5);
    g.needles = [-1, 1].map((s) => { P3(body, CYL, Mt('#f3efe6'), s * 1.45, 4.3, 2.32, 0.78, 0.1, 0.78).rotation.x = Math.PI / 2; P3(body, new THREE.TorusGeometry(0.8, 0.07, 6, 18), brass, s * 1.45, 4.3, 2.38); const n = new THREE.Group(); n.position.set(s * 1.45, 4.3, 2.42); P3(n, BOX, Mt('#c62f2f'), 0, 0.3, 0, 0.07, 0.6, 0.03); P3(body, BOX, COAL, s * 1.45, 5.32, 2.42, 1.7, 0.2, 0.12).rotation.z = s * 0.3; body.add(n); return n; });
    P3(body, BOX, belt, 0, 2.2, 2.32, 3.4, 0.95, 0.1); for (let k = 0; k < 6; k++) P3(body, BOX, brass, -1.5 + k * 0.6, 2.2, 2.4, 0.12, 0.95, 0.1);
    for (const s of [-1, 1]) { P3(body, BOX, belt, s * 5.7, 1.7, 0.4, 5.2, 0.22, 1.7).rotation.z = -s * 0.2; P3(body, BOX, dark, s * 7.6, 0.75, 0.4, 0.3, 1.5, 1.5); }
    g.gears = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(s * 3.0, 1.55, 2.5); P3(w, CYL, brass, 0, 0, 0, 0.95, 0.3, 0.95).rotation.x = Math.PI / 2; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; P3(w, BOX, brass, Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0, 0.36, 0.3, 0.3).rotation.z = a; } body.add(w); return w; });
    g.lamp = P3(body, SPH, new THREE.MeshBasicMaterial({ color: lin('#ff4a3a') }), -2.5, 6.0, 1.4, 0.35); g.lampH = glowSprite('#ff5a40', 6); g.lampH.position.set(-2.5, 6.0, 1.4); body.add(g.lampH);
    g.shard = shard(body, 0, 1.45, 2.95, 0.75, 1.2);
    const COLS = ['#c8352a', '#3f6a8a', '#e0b244', '#3f6b4a', '#7c5cff', '#f3efe6']; g.parcels = []; for (let k = 0; k < 12; k++) { const b = P3(g, BOX, Mt(COLS[k % COLS.length]), 0, 0, 0, 0.8, 0.6, 0.7); P3(b, BOX, Mt('#f2b84b'), 0, 0, 0, 0.18, 1.03, 1.03); g.parcels.push(b); }
    g.body = body; return g;
  }
  function poseSorter(g, t) { g.body.position.x = Math.sin(t * 31) * 0.06; g.body.rotation.z = Math.sin(t * 23) * 0.012; g.gears.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (t * 3 + Math.sin(t * 9) * 0.6); }); g.needles.forEach((n, i) => { n.rotation.z = Math.sin(t * 13 + i * 2) * 1.2; });
    const on = Math.sin(t * 9) > 0 ? 1 : 0.15; g.lampH.material.opacity = on; g.lamp.material.color.setRGB(on, 0.12 * on, 0.1 * on); g.shard.halo.material.opacity = 0.7 + 0.3 * Math.sin(t * 5);
    g.parcels.forEach((b, i) => { const ph = (t * 0.5 + i / g.parcels.length) % 1, a = i * 2.4, r = 5 + (i % 4) * 2; b.position.set(Math.cos(a) * r * ph, Math.max(0.3, 7.6 + 12 * ph - 19.5 * ph * ph), Math.sin(a) * r * 0.7 * ph + 1.5 * ph); b.rotation.set(t * 3 + i, t * 2.3 + i, 0); }); }
  function makeFort() {   // le fort de glace du Golem : une enceinte de blocs bruts, une porte, trois encoches vides
    const g = new THREE.Group(), R = 9.5;
    for (let k = 0; k < 15; k++) { const a = k / 15 * 6.283; if (k === 0) continue; const h = 5 + 2.8 * h2(k, 3, 9), s = P3(g, BOX, ICE, Math.sin(a) * R, h / 2 - 0.4, Math.cos(a) * R, 4.2, h, 1.6); s.rotation.set((h2(k, 7, 9) - 0.5) * 0.14, a, (h2(k, 5, 9) - 0.5) * 0.18); P3(g, new THREE.ConeGeometry(1, 1, 5), ICE, Math.sin(a) * R, h + 0.5, Math.cos(a) * R, 0.75, 2.4, 0.75); }
    for (const s of [-1, 1]) P3(g, BOX, ICE, s * 2.9, 3.8, R, 1.7, 8.4, 1.9); P3(g, BOX, ICE, 0, 8.6, R, 7.6, 1.9, 1.7);
    g.notches = [-1, 0, 1].map((k) => { const n = P3(g, new THREE.CylinderGeometry(1, 1, 1, 6), new THREE.MeshBasicMaterial({ color: lin('#07131f') }), k * 2.0, 8.6, R + 0.88, 0.5, 0.1, 0.5); n.rotation.x = Math.PI / 2; n.castShadow = false; return n; });
    return g;
  }
  function makeComet() { const g = new THREE.Group(); g.tail = []; for (let k = 0; k < 7; k++) { const s = glowSprite(k ? '#6fe0ff' : '#d8fbff', 1); g.add(s); g.tail.push(s); } return g; }   // un éclat qui tombe du ciel
  function poseComet(g, from, to, k, sc) { sc = sc || 1; const e = clamp01(k), x = lerp(from[0], to[0], e), y = lerp(from[1], to[1], e), z = lerp(from[2], to[2], e), L = Math.hypot(from[0] - to[0], from[1] - to[1], from[2] - to[2]), d = [(from[0] - to[0]) / L, (from[1] - to[1]) / L, (from[2] - to[2]) / L]; g.position.set(x, y, z); const hit = k >= 1 ? Math.max(0, 1 - (k - 1) * 2.5) : 0;
    g.tail.forEach((s, i) => { s.position.set(d[0] * i * 7 * sc, d[1] * i * 7 * sc, d[2] * i * 7 * sc); s.scale.setScalar(sc * (k >= 1 ? (i ? 0.01 : 24 + 70 * hit) : (i ? 11 - i : 18))); s.material.opacity = k < 0 ? 0 : k >= 1 ? (i ? 0 : 0.4 + 0.6 * hit) : 1 - i * 0.13; }); }

  function makeEnvelope() { const g = new THREE.Group(); g.scale.setScalar(1.35); P3(g, BOX, Mt('#fbf7ec', { roughness: 0.9 }), 0, 0, 0, 0.62, 0.42, 0.04); const s = P3(g, CYL, Mt('#b8322a'), 0, -0.02, 0.03, 0.075, 0.02, 0.075); s.rotation.x = Math.PI / 2; for (const k of [-1, 1]) { const f = P3(g, BOX, Mt('#e3d8bd', { roughness: 0.9 }), k * 0.15, 0.09, 0.022, 0.36, 0.012, 0.01); f.rotation.z = -k * 0.52; } return g; }   // la lettre du Maire, cachetée de rouge
  function makeMug() { const g = new THREE.Group(); P3(g, CYL, Mt('#c8352a'), 0, 0.12, 0, 0.12, 0.24, 0.12); P3(g, CYL, Mt('#4a2c1a'), 0, 0.236, 0, 0.1, 0.02, 0.1).castShadow = false; g.steam = glowSprite('#ffffff', 0.55); g.steam.material.opacity = 0.3; g.steam.position.y = 0.55; g.add(g.steam); return g; }   // le chocolat chaud
  // les acteurs d'un film : fabriqués à la demande, une fois par scène, et cachés au début de chaque image
  const A = { root: null, c: {} };
  const MAKERS = { hero: () => makeHero(0.5), mamie: () => makeHero(0.56, { kind: 'mamie' }), maire: () => makeHero(0.56, { kind: 'maire' }), golem: () => makeGolem(), dinghy: () => makeDinghy(), yeti: () => makeYeti(), boss: () => makeSnowBoss(1, false), mini: () => makeSnowBoss(0.27, true),
    boule: () => makeMinion('boule'), cadeau: () => makeMinion('cadeau'), biscuit: () => makeMinion('biscuit'), sapin: () => makeMinion('sapin'), glacon: () => makeMinion('glacon'), chauve: () => makeMinion('chauve'), sorter: () => makeSorter(), fort: () => makeFort(), comet: () => makeComet(), envelope: () => makeEnvelope(), mug: () => makeMug(), puff: () => glowSprite('#e4f8ff', 1) };
  function act(name) { if (A.root !== world) { A.root = world; A.c = {}; } let o = A.c[name]; if (!o) { o = MAKERS[name.split('#')[0]](); A.c[name] = o; world.add(o); } o.visible = true; return o; }
  const hideActors = () => { if (A.root === world) for (const k in A.c) A.c[k].visible = false; };

  // ================================================================ les films : des plans écrits d'avance. Tout ne dépend que de l'instant demandé, pour pouvoir être joué en direct ou enregistré image par image
  const V = (tx, ty, tz, yaw, pitch, dist) => ({ tx, ty, tz, yaw, pitch, dist });
  const yawOf = (dx, dz) => Math.atan2(dx, dz), clamp01 = (x) => Math.min(1, Math.max(0, x));
  const val = (v, k, S, d) => v == null ? d : typeof v === 'function' ? v(k, S) : Array.isArray(v) ? lerp(v[0], v[1], k) : v;
  const seg01 = (k, a, b) => clamp01((k - a) / (b - a));
  function along(pts, k) { let L = 0; const ls = []; for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); ls.push(l); L += l; } let d = clamp01(k) * L; for (let i = 0; i < ls.length; i++) { if (d <= ls[i] || i === ls.length - 1) { const t = ls[i] ? Math.min(1, d / ls[i]) : 0; return { x: lerp(pts[i][0], pts[i + 1][0], t), z: lerp(pts[i][1], pts[i + 1][1], t), ang: yawOf(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), len: L }; } d -= ls[i]; } }
  const lanternNear = (S, x, z) => { let b = -1, bd = 1e9; S.lanterns.forEach((L, i) => { const d = Math.hypot(L.pos.x - x, L.pos.z - z); if (d < bd) { bd = d; b = i; } }); return b; };
  // le ponton de Port-Givre : son bout, sa direction, son travers, la lanterne du bout
  function portGeo() { clearPeople(I, I.P.pier[1][0], I.P.pier[1][1], 26); const [s0, e0] = I.P.pier, L = Math.hypot(e0[0] - s0[0], e0[1] - s0[1]), d = [(e0[0] - s0[0]) / L, (e0[1] - s0[1]) / L], n = [d[1], -d[0]], li = lanternNear(I, e0[0], e0[1]), lp = I.lanterns[li].body; return { s0, e0, d, n, L, li, lp, P: (a, b) => [e0[0] + d[0] * a + n[0] * b, e0[1] + d[1] * a + n[1] * b] }; }
  // le sommet du Mont-Cloche : le cairn, la lanterne du sommet, la place du Golem
  function montGeo() { const pk = I.def.shape.peaks[0], px = pk[0], pz = pk[1], li = lanternNear(I, px, pz), lp = I.lanterns[li].body, gx = px + 7.5, gz = pz + 1.5; return { px, pz, li, lp, gx, gz, gy: H(gx, gz) - 0.15, top: H(px, pz) }; }
  // pour un plan rapproché, on écarte les habitants qui se tiendraient dans le champ
  function clearPeople(S, x, z, r) { const m = S.people; if (!m) return; const M = new THREE.Matrix4(), p = new THREE.Vector3(); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); p.setFromMatrixPosition(M); if (Math.hypot(p.x - x, p.z - z) < r) { M.makeScale(0, 0, 0); m.setMatrixAt(i, M); } } m.instanceMatrix.needsUpdate = true; }
  // dans les films, les lanternes sont ramenées à une taille plus juste à côté des personnages
  function lanternSize(S, f) { if (!S.lanMesh || S.lanF === f) return; S.lanF = f; const d = new THREE.Object3D(); S.lanterns.forEach((L, i) => { d.position.set(L.body.x, L.body.y + (1 - f) * 0.39 * LS, L.body.z); d.scale.setScalar(f); d.updateMatrix(); S.lanMesh.setMatrixAt(i, d.matrix); }); S.lanMesh.instanceMatrix.needsUpdate = true; }
  const penguinAt = (name, x, y, z, ang, pose) => { const h = act(name); h.position.set(x, y, z); h.rotation.y = ang; poseHero(h, pose || {}); return h; };
  // l'igloo de Mamie : où elle se tient, et le ponton d'où part la barque
  function igGeo() { const f = I.P.fire, mx = f.x - 2.6, mz = f.z + 1.0, [s0, e0] = I.P.pier, L = Math.hypot(e0[0] - s0[0], e0[1] - s0[1]); clearPeople(I, 0, 0, 80); return { mx, mz, my: H(mx, mz), e0, d: [(e0[0] - s0[0]) / L, (e0[1] - s0[1]) / L] }; }
  // le village de Noël : le grand sapin, la place, la boîte aux lettres
  function etoileGeo() { const t = I.def.sites.find((s) => s.t === 'bigtree'), b = I.def.sites.find((s) => s.t === 'mailbox'); clearPeople(I, t.x, t.z, 34); clearPeople(I, b.x, b.z, 12); return { tx: t.x, tz: t.z, ty: H(t.x, t.z), bx: b.x, bz: b.z, by: H(b.x, b.z) }; }
  const MONSTERS = ['boule', 'cadeau', 'biscuit', 'sapin', 'glacon', 'chauve', 'boule', 'biscuit', 'cadeau', 'sapin', 'glacon', 'chauve'];
  function villageMonsters(t, D, on) {
    const b = act('boss'); b.position.set(D.tx + 3, D.ty, D.tz + 12.5); b.rotation.y = 0.15 + 0.3 * Math.sin(t * 0.7); poseSnow(b, { t, wave: 1, look: 0.4 * Math.sin(t * 0.9) });
    for (let i = 0; i < 6; i++) { const a = t * 0.32 + i / 6 * 6.283, m = act('mini#' + i), x = D.tx + Math.sin(a) * 9.5, z = D.tz + Math.cos(a) * 9.5; m.position.set(x, H(x, z), z); m.rotation.y = a + Math.PI / 2; poseSnow(m, { t, ph: i * 1.7, hop: 1.1, wave: 1 }); }
    MONSTERS.forEach((kind, i) => { const a = -t * 0.26 + i / MONSTERS.length * 6.283, r = 14.5 + (i % 3) * 1.6, m = act(kind + '#' + i), x = D.tx + Math.sin(a) * r, z = D.tz + Math.cos(a) * r; m.position.x = x; m.position.z = z; m.rotation.y = a - Math.PI / 2; poseMinion(m, t, i * 1.3, H(x, z)); });
  }
  // la Grande Trieuse : posée au premier endroit assez plat près du port
  function sorterGeo() { const c = I.def.clear[0], x = c[0], z = c[1]; clearPeople(I, x, z, 16); return { x, z, y: Math.min(H(x, z), H(x + 3, z), H(x - 3, z), H(x, z + 2.5)), yaw: 0.25 }; }
  // le fort du Golem : au milieu du lac gelé
  function fortGeo() { const L = I.def.lakes[0]; clearPeople(I, L[0], L[1], L[2] + 4); return { x: L[0], z: L[1], y: H(L[0], L[1]) }; }
  // l'archipel : où est l'igloo, où est le village, et le fort du Golem posé en petit sur le lac de son île
  const HITS = { mont: 0.42, etoile: 0.58, port: 0.74 };
  function archGeo() { const g = (id) => LIVE.find((x) => x.def.id === id), ig = g('igloo'), v = g('etoile'), f = g('sapins'), L = f.def.lakes[0], fx = f.at[0] + L[0] * ARCH_S, fz = f.at[1] + L[1] * ARCH_S, fy = f.H(L[0], L[1]) * ARCH_S, dx = fx - v.at[0], dz = fz - v.at[1]; return { ig: ig.at, vil: v.at, port: g('port').at, mont: g('mont').at, fort: [fx, fy, fz], yawN: yawOf(dx, dz), far: Math.hypot(dx, dz) }; }
  function archFort(D, t, eyes, crown) { const f = act('fort'); f.position.set(D.fort[0], D.fort[1], D.fort[2]); f.scale.setScalar(ARCH_S); f.rotation.y = Math.PI; const g = act('golem'); g.position.set(D.fort[0], D.fort[1], D.fort[2] + 0.5); g.scale.setScalar(0.85 * ARCH_S); g.rotation.y = Math.PI + (D.yawN - Math.PI) * 0; poseGolem(g, { t, eyes: eyes ? 1 : 0.6, look: 0.2 * Math.sin(t * 0.5), crown: crown || 0, crownGlow: 1 }); for (const h of g.parts.halos) h.scale.setScalar(eyes || 1.5); }
  const QUETE = { mont: ['Les Monts Givrés', 'Épisode 1 · 1er déc.'], etoile: ['Le village de Noël', 'Épisode 2 · 4 déc.'], port: ['L’Archipel du Tri', 'Épisode 3 · 9 déc.'], sapins: ['Le fort du Golem', 'Le final · 15 déc.'], igloo: ['L’igloo de Mamie', ''] };
  const heroAt = (x, y, z, ang, pose) => penguinAt('hero', x, y, z, ang, Object.assign({ scarf: true, pole: true }, pose));
  const WEEK = { port: '1er – 6 déc.', sapins: '7 – 13 déc.', mont: '14 – 20 déc.', etoile: '21 – 24 déc.' };

  // les répliques : [instant, qui, texte, durée]. Une voix en babillage les dit, un sous-titre les écrit
  const SPEAK = { m: 'Mamie Banquise', f: 'Flocon' }, CPS = 0.036, TALK = { m: 0, f: 0 }, BLOW = [0.44, 0.58, 0.72];
  const lineEnd = (L) => L[0] + (L[3] || Math.max(2.4, L[2].length * CPS + 1.2));
  const LETTER = 'Chère Mamie Banquise,\n\nLe grand sapin du village de Noël est en danger. Depuis que des éclats de givre sont tombés du ciel, les monstres de Noël rôdent tout autour.\n\nIl nous faut quelqu’un de courageux.';
  const caps = (...L) => (k, tt) => { const c = L.find((x) => tt >= x[0] && tt < x[1]); return c ? Object.assign({ a: Math.min(1, (tt - c[0]) / 0.5, (c[1] - tt) / 0.4) }, c[2]) : null; };
  // Mamie et Flocon face à face, près du feu
  function duo(D, tt, o) { o = o || {}; const fx = D.mx - 2.3, fz = D.mz + 0.9, fy = H(fx, fz), am = yawOf(fx - D.mx, fz - D.mz), af = yawOf(D.mx - fx, D.mz - fz);
    const m = penguinAt('mamie', D.mx, D.my, D.mz, am, Object.assign({ t: tt, talk: TALK.m }, o.mamie)); m.knit.visible = o.knit !== false; m.knit.scale.y = 1;
    const h = penguinAt('hero', fx, fy + Math.abs(Math.sin(tt * 9)) * 0.22 * (o.hop || 0), fz, af + (o.fturn || 0), Object.assign({ t: tt, talk: TALK.f, scarf: false, pole: false, up: 0.25 }, o.hero));
    if (o.mug) { const g = act('mug'); g.position.set(fx + Math.sin(af + 0.55) * 0.36, h.position.y + 0.4, fz + Math.cos(af + 0.55) * 0.36); g.steam.position.y = 0.5 + 0.06 * Math.sin(tt * 2.2); g.steam.scale.setScalar(0.5 + 0.1 * Math.sin(tt * 1.7)); }
    return { m, h, fx, fy, fz, am, af }; }
  const holdLetter = (D, d) => { const e = act('envelope'); e.position.set(D.mx + Math.sin(d.am) * 0.44, D.my + 0.6, D.mz + Math.cos(d.am) * 0.44); e.rotation.set(-0.55, d.am, 0); };
  function golemAtFort(D, tt, o) { const f = act('fort'); f.position.set(D.x, D.y, D.z); f.scale.setScalar(1); f.rotation.y = 0; const g = act('golem'); g.position.set(D.x, D.y, D.z - 1); g.scale.setScalar(0.85); g.rotation.y = 0; poseGolem(g, Object.assign({ t: tt }, o)); return g; }
  // la voix : un babillage fait de petites voyelles, grave pour Mamie, aigu pour Flocon
  const VOW = [[700, 1200], [400, 2000], [300, 2300], [500, 900], [350, 800], [600, 1700]];
  function babble(who, text, skip, vol) {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
      if (!film.bus) { film.bus = actx.createGain(); film.bus.connect(actx.destination); } film.bus.gain.value = 1;
      const base = who === 'm' ? 210 : 380, ask = /\?\s*$/.test(text), t0 = actx.currentTime + 0.04;
      for (let i = 0; i < text.length; i += 3) { const at = i * CPS - skip; if (at < 0 || ' ,.!?…’;:\n'.includes(text[i])) continue;
        const v = VOW[Math.floor(h2(i, text.length, 11) * VOW.length) % VOW.length], f = base * (1 + 0.25 * h2(i, text.length, 7)) * (ask && i > text.length - 8 ? 1.25 : 1), t = t0 + at, o = actx.createOscillator(), g = actx.createGain(); o.type = 'sawtooth'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5 * vol, t + 0.035); g.gain.linearRampToValueAtTime(0.0001, t + 0.09);
        for (const [F, q, a] of [[v[0], 5, 1], [v[1], 8, 0.6]]) { const b = actx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = F; b.Q.value = q; const ga = actx.createGain(); ga.gain.value = a; o.connect(b); b.connect(ga); ga.connect(g); }
        g.connect(film.bus); o.start(t); o.stop(t + 0.11); }
    } catch { /* pas de son sur cet appareil */ }
  }
  // pour la bande-son du film enregistré : les plans, leurs repères et les répliques, avec leurs instants
  function filmCues(id) { const F = FILMS[id], out = { len: filmLen(F), shots: [], lines: [] }; let t = 0; for (const s of F.shots) { out.shots.push({ t, dur: s.dur, tag: s.tag || '', marks: (s.marks || []).map((m) => t + m) }); for (const L of s.say || []) out.lines.push({ t: t + L[0], who: L[1], text: L[2], vol: 1 }); if (s.letter) out.lines.push({ t: t + s.letter.at, who: 'm', text: s.letter.text, vol: 0.55 }); t += s.dur; } return out; }

  const FILMS = {
    prologue: { name: 'Le prologue : la Grande Quête de Flocon', shots: [
      // ---- le Royaume du Pôle
      { tag: 'royaume', scene: 'archipel', dur: 8.5, hour: [15.2, 15.9], lit: 1, fx: 1, fadeIn: 0.9, init: () => archGeo(),
        cam: (k, tt, D) => { const e = sm(0, 1, k); return V(lerp(10, D.ig[0], e), 2 + e, lerp(4, D.ig[1], e), 0.5 - 0.2 * e, 0.52 - 0.12 * e, 500 - 285 * e); },
        act: (k, tt, D) => archFort(D, tt, 0, 3),
        cap: { day: 'Un conte de Noël', title: 'La Grande Quête de Flocon', text: 'Il était une fois le Royaume du Pôle, tout en neige et en glace.' } },
      { tag: 'carte', scene: 'archipel', dur: 13, hour: [15.9, 16.9], lit: 1, fx: 1, fadeOut: 0.4, names: 'tour', init: () => archGeo(),
        labels: (k, S) => sm(0, 0.06, k - ({ igloo: 0.02, mont: 0.2, etoile: 0.2, port: 0.45, sapins: 0.72 })[S.def.id]),
        cam: (k, tt, D) => { const P = [D.ig, D.vil, D.port, [D.fort[0], D.fort[2]]], u = Math.min(2.999, k * 3), i = Math.floor(u), e = sm(0.12, 0.88, u - i); return V(lerp(P[i][0], P[i + 1][0], e), 3, lerp(P[i][1], P[i + 1][1], e), 0.3 - 0.3 * k, 0.4, 215); },
        act: (k, tt, D) => archFort(D, tt, 0, 3),
        cap: caps([0.2, 4.5, { day: 'Au sud et au centre', text: 'Au sud vivait Mamie Banquise ; au centre, le village de Noël et son grand sapin.' }], [4.5, 8.7, { day: 'À l’est', text: 'À l’est, l’Archipel du Tri expédiait les cadeaux de tout le royaume.' }], [8.7, 13, { day: 'Tout au nord', text: 'Et tout au nord se dressait le fort du Golem…' }]) },
      // ---- un soir chez Mamie Banquise
      { tag: 'igloo', scene: 'igloo', dur: 7, hour: [17.2, 17.7], lit: 1, fadeIn: 0.4, init: () => igGeo(),
        cam: (k, tt, D) => V(D.mx - 0.9, D.my + 1.15, D.mz + 0.8, 0.6 - 0.4 * k, 0.1, 11.5 - 4.5 * sm(0, 1, k)),
        act: (k, tt, D) => { const m = penguinAt('mamie', D.mx, D.my, D.mz, 0.35, { t: tt, look: 0.25 * Math.sin(tt * 0.9), walk: 0.25, phase: tt * 2.2 }); m.knit.visible = true; m.knit.scale.y = 1 + 0.25 * Math.sin(tt * 6); const a = tt * 1.1 + 2.2, fx = D.mx - 3.2 + Math.sin(a) * 2.2, fz = D.mz + 2.4 + Math.cos(a) * 1.4; penguinAt('hero', fx, H(fx, fz), fz, a + Math.PI / 2, { walk: 1, phase: tt * 9, t: tt, scarf: false, pole: false }); },
        cap: { day: 'L’igloo de Mamie', title: 'Mamie Banquise', text: 'Chaque décembre, on y attendait Noël… au chaud, chez Mamie Banquise.' } },
      { tag: 'igloo', scene: 'igloo', dur: 6, hour: [17.7, 18.0], lit: 1, init: () => igGeo(),
        cam: (k, tt, D) => { const x = D.mx - 9 + 7 * sm(0.05, 0.95, k); return V(x, D.my + 0.9, D.mz + 4.5, 0.15, 0.1, 8.5); },
        act: (k, tt, D) => { penguinAt('mamie', D.mx, D.my, D.mz, -0.5, { t: tt, look: -0.3 }).knit.visible = true; const sl = sm(0.25, 0.4, k) * (1 - sm(0.8, 0.92, k)), x = D.mx - 9.5 + 8.5 * sm(0.05, 0.95, k), z = D.mz + 4.5; const h = penguinAt('hero', x, H(x, z) + 0.25 * sl, z, Math.PI / 2, { walk: 1 - sl, phase: tt * 9, t: tt, scarf: false, pole: false, lean: 1.35 * sl, wave: 0.4 * sm(0.9, 1, k) }); h.rotation.y = Math.PI / 2 - 1.2 * sm(0.86, 1, k); },
        cap: { day: 'Son petit-fils', title: 'Flocon', text: 'Son petit-fils, Flocon, était le meilleur glisseur de toute la banquise.' } },
      { tag: 'igloo', scene: 'igloo', dur: 5.5, hour: [18.0, 18.3], lit: 1, init: () => igGeo(),
        cam: (k, tt, D) => V(D.mx, D.my + 1.0, D.mz + 0.2, 0.75 - 0.5 * k, 0.12, 5.6 - 1.2 * k),
        act: (k, tt, D) => { const m = penguinAt('mamie', D.mx, D.my, D.mz, 0.45, { t: tt, look: 0.3 * Math.sin(tt * 0.8), up: -0.15, walk: 0.3, phase: tt * 2.4 }); m.knit.visible = true; m.knit.scale.y = 1 + 0.5 * k + 0.2 * Math.sin(tt * 7); },
        cap: { day: '', title: '', text: 'Mamie, elle, tricotait. Toujours. Et pour tout le monde.' } },
      { tag: 'igloo', scene: 'igloo', dur: 6, hour: [18.3, 18.6], lit: 1, fadeOut: 0.4, init: () => igGeo(), say: [[0.8, 'm', 'Encore un peu de chocolat chaud, Flocon ?', 3.3]],
        cam: (k, tt, D) => V(D.mx - 1.2, D.my + 1.1, D.mz + 0.45, 0.5 - 0.15 * k, 0.1, 7.2 - 0.9 * k),
        act: (k, tt, D) => duo(D, tt, { mug: true, hop: sm(0.62, 0.66, k) * (1 - sm(0.86, 0.94, k)), mamie: { wave: 0.3 * TALK.m }, hero: { wave: 0.5 * sm(0.64, 0.7, k) } }) },
      // ---- tout au nord : le Golem et sa couronne
      { tag: 'golem', scene: 'sapins', dur: 9, hour: [17.4, 18.0], power: 0.08, lit: 0, fadeIn: 0.4, init: () => fortGeo(),
        cam: (k, tt, D) => V(D.x, D.y + 5, D.z + 3, 0.5 - 0.47 * k, 0.34 - 0.32 * k, 50 - 21 * sm(0, 1, k)),
        act: (k, tt, D) => golemAtFort(D, tt, { sit: 1, nod: 0.16, look: 0.3 * Math.sin(tt * 0.6), eyes: 0.9, crown: 3, crownGlow: 0.6, reachL: 0.45, reachR: 0.45 }),
        cap: { day: 'Tout au nord', title: 'Le Golem de givre', text: 'Tout au nord, dans son fort de glace, vivait le Golem de givre.' } },
      { tag: 'golem', scene: 'sapins', dur: 6, hour: [18.0, 18.3], power: 0.08, lit: 0, fadeOut: 0.4, init: () => fortGeo(),
        cam: (k, tt, D) => V(D.x, D.y + 7.0, D.z - 0.3, 0.6 - 0.5 * k, 0.03, 8.4 - 1.6 * sm(0, 1, k)),
        act: (k, tt, D) => golemAtFort(D, tt + 9, { sit: 1, nod: 0.16, look: 0.3 * Math.sin((tt + 9) * 0.6), eyes: 0.9, crown: 3, crownGlow: 0.6 + 0.4 * sm(0.15, 0.7, k), reachL: 0.45, reachR: 0.45 }),
        cap: { day: 'Sa couronne', title: '', text: 'Sur sa couronne brillaient trois éclats de givre.' } },
      { tag: 'seul', scene: 'archipel', dur: 7, hour: [19.3, 19.7], lit: (k, S) => S.def.id === 'sapins' ? 0 : 1, fx: 1, power: (k, S) => S.def.id === 'sapins' ? 0.08 : 1, fadeIn: 0.4, fadeOut: 0.4, init: () => archGeo(),
        cam: (k, tt, D) => V((D.vil[0] + D.fort[0]) / 2, 4, (D.vil[1] + D.fort[2]) / 2, D.yawN + 0.12 - 0.2 * k, 0.44 - 0.05 * k, 205 - 20 * k),
        act: (k, tt, D) => archFort(D, tt, 3.9, 3),
        cap: { day: '', title: '', text: 'Chaque soir, il regardait de loin les lumières du village… tout seul.' } },
      { tag: 'souffle', scene: 'sapins', dur: 10, hour: [19.9, 20.3], power: 0.08, lit: 0, fadeIn: 0.4, fadeOut: 0.3, marks: BLOW.map((b) => b * 10), init: () => fortGeo(),
        cam: (k, tt, D) => V(D.x + 0.2, D.y + 5.9 + 1.2 * sm(0.05, 0.3, k), D.z - 0.8, 0.62 - 0.42 * k, -0.27 - 0.04 * k, 8.6),
        act: (k, tt, D) => { const up = sm(0.06, 0.26, k); let nod = 0.16 * (1 - up);
          for (const b of BLOW) nod += -0.32 * sm(b - 0.09, b - 0.015, k) * (1 - sm(b - 0.01, b + 0.02, k)) + 0.24 * sm(b - 0.01, b + 0.02, k) * (1 - sm(b + 0.04, b + 0.1, k));
          const g = golemAtFort(D, tt, { sit: 1 - up, nod, angry: sm(0.2, 0.36, k), eyes: 1, crown: 3, crownGlow: 1, reachL: 0.45 * (1 - up), reachR: 0.45 * (1 - up) }); g.updateMatrixWorld(true);
          BLOW.forEach((b, j) => { const c = g.parts.crown[2 - j], u = (k - b) / 0.24, s = 1 - j; c.visible = u < 0; if (u < 0 || u > 1.5) return; c.getWorldPosition(pv); if (u < 1) poseComet(act('comet#' + j), [pv.x, pv.y, pv.z], [D.x + s * 15, D.y + 22 + 4 * j, D.z + 70], u, 0.085);
            for (let q = 0; q < 4; q++) { const w = u * 1.7 - q * 0.13; if (w <= 0 || w >= 1) continue; const p = act('puff#' + (j * 4 + q)); p.position.set(D.x + s * 0.6 * w, D.y + 6.5 + 0.7 * w, D.z + 0.4 + w * 5.5); p.scale.setScalar(0.8 + 2.8 * w); p.material.opacity = 0.45 * (1 - w); } }); },
        cap: { day: 'Une nuit', title: '', text: 'Une nuit, il souffla trois éclats de givre vers le sud.' } },
      { tag: 'eclats', scene: 'archipel', dur: 9.5, hour: [20.3, 20.7], fadeIn: 0.3, fadeOut: 0.4, cam: [V(0, 0, 0, -0.16, 0.37, 440), V(0, 0, 0, 0.06, 0.31, 405)], marks: Object.values(HITS).map((h) => h * 9.5), init: () => archGeo(),
        power: (k, S) => { const h = HITS[S.def.id]; return S.def.id === 'sapins' ? 0.08 : h == null ? 1 : 1 - 0.9 * sm(h, h + 0.08, k); }, lit: (k, S) => { const h = HITS[S.def.id]; return S.def.id === 'sapins' ? 0 : h == null || k < h ? 1 : 0; }, fx: (k) => 1 - sm(0.3, 0.55, k),
        act: (k, tt, D) => { archFort(D, tt, 0, 0); Object.keys(HITS).forEach((id, i) => { const S = LIVE.find((x) => x.def.id === id), h = HITS[id]; if (S) poseComet(act('comet#' + i), [D.fort[0], D.fort[1] + 7 + 60 * Math.sin(Math.PI * clamp01((k - (h - 0.26)) / 0.26)), D.fort[2]], [S.at[0], 12, S.at[1]], (k - (h - 0.26)) / 0.26); }); },
        cap: { day: '', title: '', text: 'Mais là où les éclats tombaient, tout se détraquait.' } },
      // ---- les trois éclats, les trois gardiens
      { tag: 'yeti', scene: 'mont', dur: 6.5, hour: [16.3, 16.8], storm: 0.2, power: 0.1, lit: 0, fadeIn: 0.4, fadeOut: 0.4, init: () => montGeo(),
        cam: (k, tt, D) => V(D.gx - 0.5, D.gy + 4.3, D.gz, 0.7 - 0.5 * k, 0.03, 25 - 7 * sm(0, 1, k)),
        act: (k, tt, D) => { const y = act('yeti'); y.position.set(D.gx, D.gy, D.gz); y.rotation.y = 0.9 - 0.6 * sm(0.1, 0.8, k); const up = sm(0.3, 0.45, k) * (1 - sm(0.85, 1, k)); poseYeti(y, { t: tt, up, roar: up, look: 0.3 * Math.sin(tt * 1.2) * (1 - up) }); },
        cap: { day: 'Le premier éclat · les Monts Givrés', title: 'Le Yéti gronda,', text: '' } },
      { tag: 'village', scene: 'etoile', dur: 7.5, hour: [16.2, 16.6], power: 0.12, lit: 0, fadeIn: 0.4, init: () => etoileGeo(),
        cam: (k, tt, D) => V(D.tx + 3, D.ty + 4.6, D.tz + 9, 0.4 - 0.45 * k, 0.42 - 0.17 * k, 33 - 9 * sm(0, 1, k)),
        act: (k, tt, D) => villageMonsters(tt, D, 1),
        cap: { day: 'Le deuxième éclat · le village de Noël', title: 'les bonshommes boudèrent,', text: 'Le Gros Bonhomme et ses bonshommes grognons encerclent le grand sapin.' } },
      { tag: 'village', scene: 'etoile', dur: 5.5, hour: [16.6, 16.9], power: 0.12, lit: 0, fadeOut: 0.4, init: () => etoileGeo(),
        cam: (k, tt, D) => { const a = -0.25 + 0.2 * k; return V(D.tx + Math.sin(a) * 15.5, D.ty + 1.3, D.tz + Math.cos(a) * 15.5, a + 0.2, 0.36 - 0.06 * k, 13.5 - 2 * k); },
        act: (k, tt, D) => villageMonsters(tt + 7.5, D, 1),
        cap: { day: 'Les monstres de Noël', title: '', text: 'Boules de givre, cadeaux mimiques, biscuits, sapins grincheux, glaçons volants et chauves-souris rôdent tout autour.' } },
      { tag: 'trieuse', scene: 'port', dur: 7, hour: [15.2, 15.7], power: 0.1, lit: 0, fadeIn: 0.4, fadeOut: 0.4, init: () => sorterGeo(),
        cam: (k, tt, D) => V(D.x, D.y + 4, D.z, D.yaw + 0.5 - 0.55 * k, 0.3 - 0.1 * k, 38 - 13 * sm(0, 1, k)),
        act: (k, tt, D) => { const m = act('sorter'); m.position.set(D.x, D.y - 0.3, D.z); m.rotation.y = D.yaw; poseSorter(m, tt); },
        cap: { day: 'Le troisième éclat · l’Archipel du Tri', title: 'et la Grande Trieuse s’emballa.', text: '' } },
      // ---- la lettre du Maire
      { tag: 'maire', scene: 'etoile', dur: 6, hour: [8.4, 8.8], power: 0.12, lit: 0, fadeIn: 0.4, fadeOut: 0.4, init: () => etoileGeo(),
        cam: (k, tt, D) => V(D.bx + 1.0, D.by + 1.2, D.bz + 0.8, -0.62 - 0.3 * k, 0.14, 6.4 - 1.2 * sm(0, 1, k)),
        act: (k, tt, D) => { const w = sm(0, 0.4, k), x = lerp(D.bx + 4.5, D.bx + 1.25, w), z = lerp(D.bz + 3.5, D.bz + 0.9, w); penguinAt('maire', x, H(x, z), z, yawOf(D.bx - x, D.bz - z), { walk: w < 1 ? 1 : 0, phase: tt * 8, t: tt, raise: sm(0.5, 0.7, k) * (1 - sm(0.82, 0.92, k)) * 1.4 }).rotation.y += 1.25 * sm(0.84, 0.96, k); },
        cap: { day: 'Au village de Noël', title: 'Monsieur le Maire', text: 'Alors le Maire prit sa plume, et posta une lettre pour le sud.' } },
      { tag: 'lettre', scene: 'igloo', dur: 10, hour: [8.5, 8.9], lit: 1, fadeIn: 0.5, init: () => igGeo(), say: [[5.7, 'f', 'Une lettre ! Elle est pour toi, Mamie.', 3.4]],
        cam: (k, tt, D) => V(D.mx - 3.3, D.my + 1.3, D.mz + 1.7, 0.35 + 0.15 * k, 0.13, 13.5 - 4 * sm(0, 1, k)),
        act: (k, tt, D) => { const hx = D.mx - 2.3, hz = D.mz + 0.9, ex = D.mx - 5.0, ez = D.mz + 4.2, ey = H(ex, ez), fall = sm(0, 0.3, k), go = sm(0.27, 0.42, k), back = sm(0.5, 0.66, k), w = go - back, x = lerp(hx, ex + 0.55, w), z = lerp(hz, ez - 0.2, w), y = H(x, z), got = go >= 1;
          const run = (go > 0 && go < 1) || (back > 0 && back < 1), hop = got && back <= 0 ? 1 : sm(0.66, 0.7, k) * (1 - sm(0.8, 0.86, k)), ang = back > 0 ? yawOf(D.mx - x, D.mz - z) : yawOf(ex - hx, ez - hz);
          const h = penguinAt('hero', x, y + Math.abs(Math.sin(tt * 9)) * 0.2 * hop, z, ang, { walk: run ? 1 : 0, phase: tt * 10, t: tt, scarf: false, pole: false, up: got ? 0.2 : 0.55 * (1 - go), talk: TALK.f, wave: got ? 0.75 : 0 });
          const e = act('envelope'); if (got) { e.position.set(x + Math.sin(ang) * 0.1, h.position.y + 1.5, z + Math.cos(ang) * 0.1); e.rotation.set(0, 0.5 + 0.3 * Math.sin(tt * 3), 0.15 * Math.sin(tt * 7)); } else { e.position.set(ex + Math.sin(tt * 2.6) * 1.3 * (1 - fall), ey + 0.14 + 13 * (1 - fall), ez + Math.cos(tt * 1.9) * 0.6 * (1 - fall)); e.rotation.set(-1.3 * fall + Math.sin(tt * 3.1) * (1 - fall), 0.6 + tt * (1 - fall), Math.sin(tt * 2.6) * 0.7 * (1 - fall)); }
          const m = penguinAt('mamie', D.mx, D.my, D.mz, yawOf(hx - D.mx, hz - D.mz), { t: tt, walk: 0.25 * (1 - back), phase: tt * 2.2, look: -0.3 * (1 - back) }); m.knit.visible = true; m.knit.scale.y = 1.5; },
        cap: caps([0.3, 4.6, { day: 'Au petit matin', text: 'Au petit matin, une lettre du Maire arriva.' }]) },
      { tag: 'lettre', scene: 'igloo', dur: 11.5, hour: [8.9, 9.2], lit: 1, init: () => igGeo(), letter: { at: 0.9, text: LETTER, sign: 'Le Maire du village de Noël' },
        cam: (k, tt, D) => V(D.mx - 0.6, D.my + 1.05, D.mz + 0.3, -0.3 + 0.25 * k, 0.1, 5.4 - 0.7 * k),
        act: (k, tt, D) => { const d = duo(D, tt, { knit: false, mamie: { look: 0.16 * Math.sin(tt * 1.7), up: -0.28 }, hero: { up: 0.35, look: 0.1 * Math.sin(tt * 0.9) } }); holdLetter(D, d); } },
      { tag: 'mission', scene: 'igloo', dur: 11.8, hour: [9.2, 9.5], lit: 1, init: () => igGeo(),
        say: [[0.5, 'm', 'Quelqu’un de courageux… Toi, Flocon.', 3.2], [4.0, 'f', 'Moi ?! Je ne suis jamais allé plus loin que le lac !', 3.7], [8.0, 'm', 'Tu es le meilleur glisseur de la banquise.', 3.4]],
        cam: (k, tt, D) => tt < 3.9 ? V(D.mx - 0.15, D.my + 1.0, D.mz + 0.1, -0.42 + 0.04 * tt, 0.07, 4.5 - 0.1 * tt) : tt < 7.9 ? V(D.mx - 2.3, D.my + 0.82, D.mz + 0.9, 1.22 - 0.03 * (tt - 3.9), 0.07, 4.2 - 0.08 * (tt - 3.9)) : V(D.mx - 1.2, D.my + 1.1, D.mz + 0.45, 0.42 - 0.03 * (tt - 7.9), 0.1, 6.6 - 0.12 * (tt - 7.9)),
        act: (k, tt, D) => { const sh = sm(4.0, 4.15, tt) * (1 - sm(4.9, 5.3, tt)); const d = duo(D, tt, { knit: false, hop: sh, mamie: { wave: 0.4 * sm(1.9, 2.2, tt) * (1 - sm(3.3, 3.7, tt)) + 0.3 * sm(8.2, 8.5, tt) * (1 - sm(10.8, 11.2, tt)), up: -0.05 }, hero: { up: 0.3, wave: 0.6 * sm(4.0, 4.2, tt) * (1 - sm(7.2, 7.6, tt)), look: 0.5 * Math.sin(tt * 5) * sm(5.4, 5.6, tt) * (1 - sm(7.0, 7.4, tt)) } }); holdLetter(D, d); } },
      { tag: 'echarpe', scene: 'igloo', dur: 9.8, hour: [9.5, 9.8], lit: 1, init: () => igGeo(),
        say: [[0.4, 'm', 'Je l’ai tricotée pour ton premier grand voyage.', 3.5], [5.3, 'm', 'Pingouin qui glisse n’amasse pas de bleus. File !', 3.8]],
        cam: (k, tt, D) => V(D.mx - 1.3, D.my + 1.25, D.mz + 0.4, 0.25 + 0.3 * k, 0.1, 8.6 - 2.2 * sm(0, 1, k)),
        act: (k, tt, D) => { const got = tt > 4.1, d = duo(D, tt, { knit: !got, hop: sm(4.1, 4.2, tt) * (1 - sm(5.0, 5.3, tt)), fturn: 1.7 * sm(8.7, 9.4, tt), mamie: { wave: 0.6 * sm(2.6, 3.4, tt) * (1 - sm(4.2, 4.8, tt)) + 0.5 * sm(8.0, 8.4, tt) }, hero: { scarf: got, up: 0.3 * (1 - sm(8.6, 9.2, tt)), wave: 0.5 * sm(8.9, 9.5, tt) } }); d.m.knit.scale.y = 1.5; } },
      // ---- le départ
      { tag: 'depart', scene: 'igloo', dur: 7, hour: [9.8, 10.2], lit: 1, fadeOut: 0.5, init: () => igGeo(),
        cam: (k, tt, D) => V(D.e0[0], 2, D.e0[1] + 4, 0.75 - 0.3 * k, 0.2 + 0.16 * k, 26 + 34 * sm(0, 1, k)),
        act: (k, tt, D) => { const p = [D.e0[0] + D.d[0] * (3 + 46 * k * k) + 6 * k, D.e0[1] + D.d[1] * (3 + 46 * k * k)], b = act('dinghy'), bob = Math.sin(tt * 1.6) * 0.08, a = yawOf(D.d[0] + 0.13 * k, D.d[1]); b.position.set(p[0], bob, p[1]); b.rotation.set(0, a, Math.sin(tt * 1.3) * 0.04); heroAt(p[0], 0.32 + bob, p[1], a, { t: tt, pole: false });
          penguinAt('mamie', D.e0[0] - D.d[0] * 1.2, 1.1, D.e0[1] - D.d[1] * 1.2, yawOf(D.d[0], D.d[1]), { t: tt, wave: 1, phase: tt * 5 }).knit.visible = false; },
        cap: { day: '1er décembre, à l’aube', title: '', text: 'Et Flocon partit, l’écharpe au vent.' } },
      { tag: 'quete', scene: 'archipel', dur: 12.5, hour: [10.2, 11.4], lit: 0, power: (k, S) => S.def.home ? 1 : 0.1, fadeIn: 0.5, fadeOut: 1.2, labels: (k) => sm(0.08, 0.2, k), names: 'quete', init: () => archGeo(),
        cam: (k, tt, D) => { const e = sm(0, 0.5, k), z = sm(0.52, 1, k); return V(lerp(0, D.mont[0] * 0.75, z), 0, lerp(lerp(6, 2, e), D.mont[1] * 0.5 + 24, z), 0.1 + 0.2 * e - 0.12 * z, 0.4 + 0.1 * e - 0.1 * z, lerp(lerp(330, 450, e), 235, z)); },
        act: (k, tt, D) => { archFort(D, tt, 0, 0); const a = LIVE.find((x) => x.def.id === 'igloo'), b = LIVE.find((x) => x.def.id === 'mont'); if (!a || !b) return; const e = sm(0, 1, k) * 0.8, x = lerp(a.at[0] + 8, b.at[0] - 4, e), z = lerp(a.at[1] - 4, b.at[1] + 40, e), d = act('dinghy'); d.position.set(x, 0, z); d.rotation.y = yawOf(b.at[0] - a.at[0], b.at[1] + 30 - a.at[1]); d.scale.setScalar(1.6); },
        cap: caps([0, 6.4, { day: 'Dès le 1er décembre, à 9 h', title: 'Quatre étapes. Quatre dates.', text: 'Une seule quête.' }], [6.4, 12.5, { day: 'Épisode 1 · 1er décembre', title: 'Les Monts Givrés', text: 'Pour rejoindre le village, il faut d’abord franchir… les Monts Givrés.' }]) }] },

    jour1: { name: '1er décembre · Port-Givre', hidden: true, shots: [
      { scene: 'port', dur: 4.8, hour: [15.0, 15.5], storm: [0.3, 0.12], power: 0, lit: 0, fadeIn: 0.7, init: () => portGeo(),
        cam: (k, tt, D) => { const e = sm(0, 1, k); return V(D.e0[0], 4, D.e0[1] - 14, 0.75 - 0.25 * e, 0.5 - 0.1 * e, 330 - 150 * e); },
        act: (k, tt, D) => { const p = D.P(86 - 60 * k, 10 - 8 * k), b = act('dinghy'); b.position.set(p[0], Math.sin(tt * 1.6) * 0.1, p[1]); b.rotation.set(0, yawOf(-D.d[0], -D.d[1]) + 0.1, Math.sin(tt * 1.3) * 0.05); heroAt(p[0], 0.32 + Math.sin(tt * 1.6) * 0.1, p[1], yawOf(-D.d[0], -D.d[1]), { t: tt }); },
        cap: { day: '1er décembre', title: 'Port-Givre', text: 'La tempête a tout éteint. Sans le phare, les barques n’osent plus sortir.' } },
      { scene: 'port', dur: 7.0, hour: [16.9, 17.5], storm: 0.08, power: (k) => 0.12 * sm(0.72, 1, k), lit: (k, S) => (i) => i === S.film.li && k > 0.72, init: () => { const D = portGeo(); I.film = D; return D; },
        cam: (k, tt, D) => { const c = [D.d[0] * 0.72 - D.n[0] * 0.69, D.d[1] * 0.72 - D.n[1] * 0.69], t = D.P(-0.6, -0.2); return V(t[0], 1.9, t[1], yawOf(c[0], c[1]) + 0.3 * k, 0.13, 15 - 5.2 * sm(0.1, 0.8, k)); },
        act: (k, tt, D) => {
          const dock = D.P(3.0, -0.4), from = D.P(12, 1.5), g = sm(0, 0.24, k), bp = [lerp(from[0], dock[0], g), lerp(from[1], dock[1], g)], b = act('dinghy'), bob = Math.sin(tt * 1.6) * 0.07;
          b.position.set(bp[0], bob, bp[1]); b.rotation.set(0, yawOf(-D.d[0], -D.d[1]), Math.sin(tt * 1.3) * 0.04);
          const land = D.P(-0.3, -0.95), under = [D.lp.x - D.n[0] * 1.05 + D.d[0] * 0.38, D.lp.z - D.n[1] * 1.05 + D.d[1] * 0.38], face = yawOf(D.lp.x - under[0], D.lp.z - under[1]);
          if (k < 0.26) heroAt(bp[0], 0.32 + bob, bp[1], yawOf(-D.d[0], -D.d[1]), { t: tt });
          else if (k < 0.4) { const j = seg01(k, 0.26, 0.4); heroAt(lerp(dock[0], land[0], j), lerp(0.32, 1.1, j) + Math.sin(Math.PI * j) * 1.3, lerp(dock[1], land[1], j), yawOf(-D.d[0], -D.d[1]), { t: tt, wave: 0.3 * Math.sin(Math.PI * j) }); }
          else { const j = sm(0.42, 0.56, k), r = sm(0.58, 0.72, k) * (1 - sm(0.8, 0.92, k)), joy = sm(0.86, 0.92, k); heroAt(lerp(land[0], under[0], j), 1.1 + Math.abs(Math.sin(tt * 9)) * 0.22 * joy, lerp(land[1], under[1], j), lerp(yawOf(-D.d[0], -D.d[1]), face, sm(0.4, 0.55, k)) + 2.5 * sm(0.84, 0.93, k), { walk: (j > 0 && j < 1) ? 1 : 0, phase: tt * 8, t: tt, raise: r, up: 0.45 * r, wave: joy * 0.5, look: 0 }); }
        },
        cap: { day: 'Le ponton', title: 'Une première lanterne', text: 'Flocon accoste avec sa perche à feu. Il en reste onze, cachées dans tout le port.' } },
      { scene: 'port', dur: 4.6, hour: [17.6, 18.0], power: [0.12, 0.6], lit: (k, S) => (i) => i === S.film.li, init: () => { const D = portGeo(); I.film = D; return D; },
        cam: (k, tt, D) => { const p = D.P(-3 - (D.L - 6) * 0.62 * k, 0); return V(p[0], 2.4, p[1], yawOf(D.d[0] - D.n[0] * 0.5, D.d[1] - D.n[1] * 0.5), 0.2, 13 + 3 * k); },
        act: (k, tt, D) => { const p = D.P(-3 - (D.L - 6) * 0.62 * k, 0.15); heroAt(p[0], 1.1, p[1], yawOf(-D.d[0], -D.d[1]), { walk: 1, phase: tt * 7.5, t: tt, look: 0.3 * Math.sin(tt * 1.4) }); },
        cap: { day: 'Le port', title: '', text: 'Une à une, les fenêtres se rallument. Les habitants sortent voir qui arrive.' } },
      { scene: 'port', dur: 5.2, hour: [18.4, 19.4], power: 0.55, lit: (k, S) => (i) => i === S.film.li, fadeOut: 0.9, init: () => { const D = portGeo(); I.film = D; return D; },
        cam: [V(12, 8, 56, 0.2, 0.2, 150), V(8, 12, 30, 0.42, 0.33, 300)],
        cap: { day: 'À toi de jouer', title: 'La tournée des lanternes', text: 'Rallume Port-Givre avant la nuit, et le phare repartira.' } }] },

    golem: { name: '17 décembre · Le sommet', hidden: true, shots: [
      { scene: 'mont', dur: 4.2, hour: [16.2, 16.8], power: 0.7, lit: 0.6, fadeIn: 0.7, cam: [V(6, 26, 20, 0.5, 0.2, 330), V(2, 34, 6, 0.24, 0.24, 215)],
        cap: { day: '17 décembre', title: 'Le Mont-Cloche', text: 'La grande ombre blanche qui souffle les lanternes vit là-haut.' } },
      { scene: 'mont', dur: 4.8, hour: [17.5, 17.9], power: 0.7, lit: 0.6, init: () => montGeo(),
        cam: (k, tt, D) => V(D.px + 3.5, D.top + 0.8 + 1.2 * k, D.pz + 12 - 6 * k, 0.12 + 0.1 * k, 0.17 - 0.05 * k, 27 - 6 * k),
        act: (k, tt, D) => { const pts = [[D.px + 5, D.pz + 21], [D.px + 2, D.pz + 12], [D.px - 0.6, D.pz + 5.2]], a = along(pts, sm(0, 1, k) * 0.94); heroAt(a.x, H(a.x, a.z), a.z, a.ang, { walk: 1, phase: tt * 7, t: tt, up: 0.3 });
          const g = act('golem'); g.position.set(D.gx, D.gy, D.gz); g.rotation.y = 2.5; poseGolem(g, { t: tt, look: -0.2, eyes: 0.5 }); },
        cap: { day: 'Le sommet', title: '', text: 'Flocon monte, sa flamme au bout de la perche.' } },
      { scene: 'mont', dur: 5.8, hour: [18.2, 18.7], power: 0.7, lit: 0.6, init: () => montGeo(),
        cam: (k, tt, D) => V(D.px + 3.2, D.top + 3.6, D.pz + 3, 1.02 - 0.25 * k, 0.03, 26 - 3 * k),
        act: (k, tt, D) => { const fx = D.px - 0.6, fz = D.pz + 5.2, g = act('golem'), turn = sm(0.08, 0.5, k);
          g.position.set(D.gx, D.gy, D.gz); g.rotation.y = lerp(2.5, yawOf(fx - D.gx, fz - D.gz), turn); poseGolem(g, { t: tt, bend: 0.3 * sm(0.5, 0.85, k), nod: 0.25 * sm(0.5, 0.85, k), eyes: 1 - 0.45 * sm(0.5, 0.9, k) });
          heroAt(fx, H(fx, fz) + Math.abs(Math.sin(tt * 10)) * 0.25 * (sm(0.12, 0.2, k) - sm(0.3, 0.4, k)), fz, yawOf(D.gx - fx, D.gz - fz), { t: tt, up: 0.55, raise: 0.3 * sm(0.6, 0.9, k), wave: 0.5 * sm(0.62, 0.8, k) }); },
        cap: { day: 'Le Golem de givre', title: '', text: 'Il n’est pas méchant. Il est seul : personne ne l’invite jamais à la veillée.' } },
      { scene: 'mont', dur: 5.4, hour: [19.5, 20.2], power: [0.7, 1], lit: (k, S) => (i) => i === S.film.li ? k > 0.42 : i % 5 !== 0, fx: (k) => sm(0.5, 0.9, k), fadeOut: 0.9, init: () => { const D = montGeo(); I.film = D; return D; },
        cam: (k, tt, D) => V(D.px + 3, D.top + 5.2, D.pz + 2, 0.5 - 0.3 * k, 0.0, 21 + 8 * k),
        act: (k, tt, D) => { const sx = D.lp.x + 0.5, sz = D.lp.z + 1.0, g = act('golem'), r = sm(0.2, 0.4, k) * (1 - sm(0.5, 0.65, k));
          g.position.set(D.gx, D.gy, D.gz); g.rotation.y = yawOf(sx - D.gx, sz - D.gz); poseGolem(g, { t: tt, bend: 0.3 - 0.3 * sm(0.5, 0.8, k), nod: 0.25 - 0.5 * sm(0.55, 0.9, k), eyes: 0.6 + 0.4 * sm(0.45, 0.6, k), reachR: 0.5 * sm(0.6, 0.9, k) });
          heroAt(sx, H(sx, sz), sz, yawOf(D.lp.x - sx, D.lp.z - sz), { t: tt, raise: r, up: 0.4 * r + 0.5 * sm(0.6, 0.8, k), wave: 0.6 * sm(0.7, 0.85, k), phase: tt * 8 }); },
        cap: { day: 'Alors Flocon l’invite', title: '', text: 'Demain, la cloche sonnera. Et il y aura une place de plus à la veillée.' } }] },

    survol: { name: 'Survol de cette île', build: () => {
      const id = sceneId, d = I.def, ov = I.places[0].view, stops = I.places.slice(1, 4), O = (o) => Object.assign({}, ov, o), n = stops.length + 1;
      return [{ scene: id, dur: 4.6, hour: [14.6, 15.8], lit: 0, power: 1, cam: [O({ dist: 430, pitch: 0.66, yaw: ov.yaw - 0.55 }), O({ dist: 330, yaw: ov.yaw - 0.12 })], cap: { day: d.week, title: d.name, text: d.story }, fadeIn: 0.6 },
        ...stops.map((s, i) => { const v = Object.assign({}, s.view, { pitch: Math.max(s.view.pitch, 0.52), dist: Math.max(s.view.dist, 64) }); return { scene: id, dur: 3.6, hour: [16.4 + i * 0.95, 17.0 + i * 0.95], lit: [i / n, (i + 1) / n], cam: [Object.assign({}, v, { yaw: v.yaw - 0.3, dist: v.dist * 1.2 }), v], cap: { day: d.name, title: s.name, text: s.text || '' } }; }),
        { scene: id, dur: 5.0, hour: [19.8, 20.5], lit: 1, fx: (k) => sm(0.1, 0.4, k), cam: [O({ dist: 290, ty: 30, pitch: 0.13, yaw: ov.yaw + 0.3 }), O({ dist: 310, ty: 34, pitch: 0.1, yaw: ov.yaw + 0.5 })], cap: { day: 'La tournée des lanternes', title: '', text: d.reward }, fadeOut: 0.8 }];
    } }
  };
  const filmLen = (F) => (F.shots || []).reduce((s, x) => s + x.dur, 0);
  const film = { t: 0, len: 0, shots: [], id: '' };
  function startFilm(id) {
    const F = FILMS[id] || FILMS.survol; film.id = id; film.shots = F.build ? F.build() : F.shots; let t = 0; for (const s of film.shots) { s.t0 = t; t += s.dur; s.t1 = t; s._w = null; }
    film.len = t; film.t = 0; film.cue = null; G.mode = 'film'; fly = null; setPlay(false); uiMode(); $('film').classList.toggle('capture', frozen); filmFrame(0);
  }
  function endFilm() { if (film.bus) film.bus.gain.value = 0; $('filmSay').style.opacity = $('filmLetter').style.opacity = 0; for (const S of LIVE) if (S.lanF) lanternSize(S, 1); $('filmLabels').innerHTML = ''; $('filmFade').style.opacity = 0; hideActors(); if (I.arch) { showStart(); try { history.replaceState(null, '', '#archipel'); } catch { /* rien */ } } else showStart(); }
  $('filmSkip').addEventListener('click', () => { if (G.mode === 'film') endFilm(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && G.mode === 'film') endFilm(); });
  const pv = new THREE.Vector3();
  function filmFrame(t) {
    const s = film.shots.find((x) => t < x.t1) || film.shots[film.shots.length - 1], tt = Math.max(0, t - s.t0), k = clamp01(tt / s.dur);
    if (sceneId !== s.scene) { loadScene(s.scene); $('isleName').textContent = I.def.name; }
    if (!I.arch) lanternSize(I, 0.62);
    hideActors(); if (flocon) flocon.visible = false;
    if (s._w !== world) { s._w = world; s.D = s.init ? s.init() : null; }
    const v = typeof s.cam === 'function' ? s.cam(k, tt, s.D) : null, e = sm(0, 1, k);
    if (v) Object.assign(cam, v); else { const a = s.cam[0], b = s.cam[1]; for (const f of ['tx', 'ty', 'tz', 'pitch', 'dist']) cam[f] = lerp(a[f], b[f], e); cam.yaw = lerp(a.yaw, nearYaw(a.yaw, b.yaw), e); }
    STORM = val(s.storm, k, null, 0);
    const fx = val(s.fx, k, null, 0); FX.beacon = FX.star = fx; FX.aurora = I.def.season === 'hiver' ? fx : 0;
    for (const S of LIVE) { S.on = typeof s.power === 'function' ? s.power(k, S, s.D) : val(s.power, k, S, 1); const l = val(s.lit, k, S, 0), n = S.lanterns.length; S.lanterns.forEach((L, i) => setLitOn(S, i, typeof l === 'function' ? !!l(i) : (i * 7 % n) < Math.round(l * n))); }
    const ln = (s.say || []).find((L) => tt >= L[0] && tt < lineEnd(L)), le = s.letter, lt = le ? tt - le.at : -1, body = le ? le.text : '';
    TALK.m = TALK.f = 0; if (ln && tt - ln[0] < ln[2].length * CPS + 0.1) TALK[ln[1]] = 1; if (le && lt > 0 && lt < body.length * CPS) TALK.m = 0.6;
    if (!frozen) { const cue = ln || (le && lt >= 0 ? le : null); if (cue && film.cue !== cue) { film.cue = cue; if (ln) babble(ln[1], ln[2], tt - ln[0], 1); else babble('m', body, lt, 0.55); } }
    if (s.act) s.act(k, tt, s.D);
    setTime(val(s.hour, k, null, 16));
    const sa = ln ? Math.max(0, Math.min(1, (tt - ln[0]) / 0.15, (lineEnd(ln) - tt) / 0.25)) : 0, LE = $('filmLetter');
    if (ln && $('filmLine').textContent !== ln[2]) { $('filmLine').textContent = ln[2]; $('filmWho').textContent = SPEAK[ln[1]]; $('filmSay').dataset.who = ln[1]; } $('filmSay').style.opacity = sa;
    if (le && lt > -0.5) { const n = Math.max(0, Math.min(body.length, Math.floor(lt / CPS))), done = clamp01((lt - body.length * CPS - 0.2) / 0.4); if (LE._n !== n || LE._t !== body) { LE._n = n; LE._t = body; $('filmLetterOn').textContent = body.slice(0, n); $('filmLetterOff').textContent = body.slice(n); $('filmLetterSign').textContent = le.sign; }
      $('filmLetterSign').style.opacity = $('filmSeal').style.opacity = done; $('filmSeal').style.transform = `scale(${1.6 - 0.6 * done}) rotate(-12deg)`; LE.style.opacity = Math.max(0, Math.min(1, (lt + 0.5) / 0.5, (s.dur - tt) / 0.5)); } else LE.style.opacity = 0;
    const c = (typeof s.cap === 'function' ? s.cap(k, tt) : s.cap) || {}, ca = (c.a != null ? c.a : Math.min(1, tt / 0.5, (s.dur - tt) / 0.4)) * (1 - sa) * (le ? 0 : 1);
    if ($('filmDay').textContent !== (c.day || '')) $('filmDay').textContent = c.day || ''; if ($('filmTitle').textContent !== (c.title || '')) $('filmTitle').textContent = c.title || ''; if ($('filmText').textContent !== (c.text || '')) $('filmText').textContent = c.text || '';
    for (const id of ['filmDay', 'filmTitle', 'filmText']) $(id).style.opacity = Math.max(0, ca);
    $('filmFade').style.opacity = Math.max(0, s.fadeIn ? 1 - tt / s.fadeIn : 0, s.fadeOut ? 1 - (s.dur - tt) / s.fadeOut : 0);
    const box = $('filmLabels'); if (box._s !== s) { box._s = s; box.innerHTML = ''; }
    if (s.labels && I.arch) { applyCam(); camera.updateMatrixWorld(); const w = box.clientWidth, h = box.clientHeight;
      LIVE.filter((S) => s.names === 'tour' || s.names === 'eclats' || !S.def.home).forEach((S, i) => { const la = typeof s.labels === 'function' ? s.labels(k, S) : s.labels; let el = box.children[i]; if (!el) { el = document.createElement('div'); const nm = s.names === 'eclats' ? ECLATS[S.def.id] || [S.def.name, ''] : s.names === 'quete' ? QUETE[S.def.id] || [S.def.name, ''] : s.names === 'tour' ? [(QUETE[S.def.id] || [S.def.name])[0], ''] : [S.def.name, WEEK[S.def.id] || '']; el.innerHTML = `${esc(nm[0])}<small>${esc(nm[1])}</small>`; box.appendChild(el); }
        const top = S.def.home ? 12 : Math.max(34, ...S.def.shape.peaks.map((q) => q[2])); pv.set(S.at[0], (top + 22) * ARCH_S, S.at[1]).project(camera); el.style.left = ((pv.x * 0.5 + 0.5) * w) + 'px'; el.style.top = ((-pv.y * 0.5 + 0.5) * h) + 'px'; el.style.opacity = la; });
    }
  }
