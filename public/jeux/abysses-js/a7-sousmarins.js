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
  // le pilote : Flocon, le manchot du site, bonnet rouge à pompon et écharpe, les ailerons sur le volant
  const pilote = (g, x, y, z, s) => {
    const p = new T.Group(); p.position.set(x, y, z); p.scale.setScalar(s); g.add(p);
    const noir = std(0x14171c, 0.55), blanc = std(0xf0f3f5, 0.5), orange = std(0xf29a1f, 0.45), rouge = std(0xc4242b, 0.85), sombre = std(0x20262c, 0.6, 0.3);
    add(p, new T.SphereGeometry(0.33, 18, 14), noir, 0, -0.16, 0).scale.set(1, 1.12, 0.95);
    add(p, new T.SphereGeometry(0.27, 16, 12), blanc, 0, -0.2, 0.12).scale.set(0.86, 1.0, 0.8);
    for (const sd of [1, -1]) add(p, new T.SphereGeometry(0.1, 10, 8), noir, sd * 0.3, -0.12, 0.2, 0.5, 0, sd * 0.5).scale.set(0.55, 1.5, 2.0);
    const tete = new T.Group(); tete.position.set(0, 0.32, 0.02); p.add(tete);
    add(tete, new T.SphereGeometry(0.25, 18, 14), noir);
    for (const sd of [1, -1]) {
      add(tete, new T.SphereGeometry(0.13, 12, 10), blanc, sd * 0.09, -0.02, 0.14).scale.set(1, 1.15, 0.8);
      add(tete, new T.SphereGeometry(0.045, 10, 8), blanc, sd * 0.1, 0.04, 0.22); add(tete, new T.SphereGeometry(0.024, 8, 6), std(0x050607, 0.1), sd * 0.1, 0.045, 0.258);
    }
    add(tete, new T.ConeGeometry(0.06, 0.17, 10).rotateX(Math.PI / 2), orange, 0, -0.045, 0.3).scale.set(1.25, 0.7, 1);
    add(tete, new T.SphereGeometry(0.262, 16, 10, 0, 6.2832, 0, 1.35), rouge, 0, 0.03, -0.01); add(tete, new T.TorusGeometry(0.245, 0.04, 8, 20), blanc, 0, 0.09, -0.01, Math.PI / 2); add(tete, new T.SphereGeometry(0.07, 8, 6), blanc, 0, 0.31, -0.03);
    add(p, new T.TorusGeometry(0.2, 0.055, 8, 18), rouge, 0, 0.12, 0.02, Math.PI / 2); add(p, new T.BoxGeometry(0.09, 0.22, 0.04), rouge, 0.13, 0.0, 0.2, 0, 0, -0.15);
    add(p, new T.TorusGeometry(0.15, 0.022, 6, 16), sombre, 0, -0.08, 0.42, 0.5); add(p, new T.CylinderGeometry(0.02, 0.02, 0.3, 5), sombre, 0, -0.22, 0.46, 0.5);       // le volant
    add(p, new T.BoxGeometry(0.62, 0.14, 0.12), sombre, 0, -0.36, 0.5, -0.5);                                                                                     // le tableau de bord et ses écrans
    for (const k of [-1, 0, 1]) add(p, new T.BoxGeometry(0.15, 0.02, 0.08), glow(k ? 0.2 : 1.6, 1.5, k ? 1.3 : 0.4), k * 0.2, -0.285, 0.47, -0.5);
    add(p, new T.BoxGeometry(0.5, 0.6, 0.08), sombre, 0, -0.15, -0.3);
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

  /* 1. L'ORQUE : un explorateur effilé, noir à ventre blanc, cerclé de cuivre, deux filets de lumière sur les flancs */
  function orque() {
    const g = new T.Group(), props = [], noir = std(0x17212b, 0.3, 0.45), blanc = std(0xb9c4cc, 0.4, 0.1), cuivre = std(0xc07a3a, 0.3, 0.85), gris = std(0x2a3138, 0.5, 0.5), trait = glow(0.25, 1.9, 2.1);
    add(g, coque([[-3.3, 0.05], [-3.0, 0.28], [-2.2, 0.62], [-1.0, 0.95], [0.3, 1.05], [1.4, 1.0], [2.0, 0.86]]), noir);
    const v = add(g, coque([[-2.7, 0.40], [-1.0, 0.96], [0.3, 1.06], [1.4, 1.01], [1.98, 0.87]]), blanc, 0, -0.45, 0); v.scale.set(0.96, 0.6, 1);
    add(g, new T.SphereGeometry(0.9, 32, 20), verre(0.2), 0, 0.05, 2.0); add(g, new T.TorusGeometry(0.88, 0.075, 8, 32), cuivre, 0, 0.05, 2.0); add(g, new T.TorusGeometry(1.0, 0.045, 8, 36), cuivre, 0, 0, -0.6);
    const pil = pilote(g, 0, -0.1, 1.95, 1.05), cab = new T.PointLight(0xffdcae, 0.9, 3.6, 1.4); cab.position.set(0, 0.55, 2.25); g.add(cab);       // l'habitacle est éclairé : on voit le pilote
    add(g, new T.CylinderGeometry(0.34, 0.42, 0.85, 18), noir, 0, 1.25, -0.2).scale.set(1, 1, 2.3);                         // le kiosque
    add(g, new T.CylinderGeometry(0.02, 0.02, 0.6, 5), gris, 0, 1.95, -0.5); const feu = add(g, new T.SphereGeometry(0.06, 8, 6), glow(5, 0.4, 0.3), 0, 2.27, -0.5);
    for (const sd of [1, -1]) {
      add(g, new T.BoxGeometry(0.03, 0.05, 2.7), trait, sd * 1.045, 0.2, 0.25);                                              // filet de lumière
      add(g, new T.BoxGeometry(0.7, 0.08, 0.5), gris, sd * 1.05, 0, -1.9); add(g, new T.CylinderGeometry(0.2, 0.27, 1.0, 12).rotateX(Math.PI / 2), noir, sd * 1.5, 0, -1.9);
      helice(g, props, sd * 1.5, 0, -2.5, 0.36, cuivre, blanc);
      add(g, new T.BoxGeometry(1.2, 0.05, 0.6), noir, sd * 0.72, 0.05, -2.95, 0, sd * -0.25, 0);                              // stabilisateurs
      add(g, new T.CylinderGeometry(0.2, 0.15, 0.3, 12).rotateX(Math.PI / 2), gris, sd * 0.62, -0.78, 1.55);                  // phares sous le nez
    }
    add(g, new T.BoxGeometry(0.05, 0.95, 0.7), noir, 0, 0.55, -2.95); add(g, new T.BoxGeometry(0.05, 0.5, 0.6), noir, 0, -0.45, -2.95);
    return Object.assign({ g, props, feu, tete: pil.tete, trait: trait }, AB.subEquip(g, [[0.62, -0.78, 1.72], [-0.62, -0.78, 1.72]]));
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
