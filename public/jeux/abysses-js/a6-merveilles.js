/* Sous la banquise — 6. les merveilles du noir : le carillon englouti (de grandes cloches enguirlandées de lumière,
   suspendues à des arches dans le canyon), ses poussières d'or, et les chaînes de salpes qui luisent en pleine eau. */
(function () {
  'use strict';
  const T = window.THREE, AB = window.AB;

  AB.buildMerveilles = function (E) {
    const scene = E.scene, M = AB.MAP, rnd = AB.rng(1225), hi = AB.quality === 'haut', U = AB.U, Wd = { bells: [] };
    const OR = new T.Color(3.4, 2.1, 0.62);

    /* ----- la cloche : bronze sombre, gravures qui luisent (anneaux, flocons, traits du bord) ----- */
    const prof = [[0.0, 1.0], [0.10, 0.99], [0.20, 0.95], [0.27, 0.86], [0.30, 0.70], [0.33, 0.50], [0.38, 0.30], [0.47, 0.13], [0.60, 0.02], [0.64, 0.0], [0.60, -0.01], [0.50, 0.03]].map((p) => new T.Vector2(p[0], p[1]));
    const bellGeo = new T.LatheGeometry(prof, 44).translate(0, -1, 0);
    const grav = AB.tex(AB.canvas(1024, 512, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd27a'; g.fillStyle = '#ffd27a'; g.shadowColor = '#ff9a2e'; g.shadowBlur = 10; g.lineCap = 'round';
      const ring = (v, lw) => { g.lineWidth = lw; g.beginPath(); g.moveTo(0, v * h); g.lineTo(w, v * h); g.stroke(); };
      ring(0.10, 3); ring(0.19, 5); ring(0.53, 3); ring(0.60, 3); ring(0.73, 7); ring(0.80, 4);
      for (let i = 0; i < 8; i++) {                       // huit flocons autour de la robe
        const cx = ((i + 0.5) / 8) * w, cy = 0.365 * h, R = 44; g.lineWidth = 3.2;
        for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.2832, x = Math.cos(a), y = Math.sin(a); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + x * R, cy + y * R); g.stroke();
          for (const s of [0.5, 0.75]) for (const d of [-1, 1]) { g.beginPath(); g.moveTo(cx + x * R * s, cy + y * R * s); g.lineTo(cx + x * R * s + Math.cos(a + d * 1.0) * R * 0.26, cy + y * R * s + Math.sin(a + d * 1.0) * R * 0.26); g.stroke(); } }
        g.beginPath(); g.arc(cx + w / 16, cy, 4, 0, 7); g.fill();
      }
      g.lineWidth = 2.6; for (let i = 0; i < 64; i++) { const x = ((i + 0.5) / 64) * w; g.beginPath(); g.moveTo(x, 0.63 * h); g.lineTo(x, 0.70 * h); g.stroke(); }
      for (let i = 0; i < 32; i++) { g.beginPath(); g.arc(((i + 0.5) / 32) * w, 0.145 * h, 3.2, 0, 7); g.fill(); }
    }), { aniso: 8 }); grav.flipY = false;
    const bellMat = new T.MeshStandardMaterial({ color: 0x2e2418, metalness: 0.55, roughness: 0.5, side: T.DoubleSide, emissive: new T.Color(1.0, 0.62, 0.2), emissiveMap: grav, emissiveIntensity: 3.0 });
    const halo = AB.tex(AB.canvas(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,236,190,1)'); gr.addColorStop(0.22, 'rgba(255,190,90,0.5)'); gr.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }), { clamp: true });
    const archMat = new T.MeshStandardMaterial({ color: 0x1b2026, roughness: 0.75, metalness: 0.2 }), lineMat = new T.MeshBasicMaterial({ color: new T.Color(1.5, 0.95, 0.3) }), eclMat = new T.MeshBasicMaterial({ color: new T.Color(4.2, 3.2, 1.6) });
    const arches = [], lines = [], beads = [];
    const NB = 11;
    for (let i = 0; i < NB; i++) {
      const big = i === 5, z = 244 + i * 15 + (rnd() - 0.5) * 6, side = i % 2 ? 1 : -1, x = M.canyon(z) + (big ? 0 : side * (9 + rnd() * 20)), H = big ? 42 : 14 + rnd() * rnd() * 22, w = H * 0.30, ry = rnd() * 3.14, y = AB.groundY(x, z) - 1.2;
      const grp = new T.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; scene.add(grp);
      for (const sd of [1, -1]) {                         // deux jambes courbes qui se rejoignent en ogive
        const curve = new T.CatmullRomCurve3([new T.Vector3(sd * w, 0, 0), new T.Vector3(sd * w * 1.06, H * 0.42, 0), new T.Vector3(sd * w * 0.62, H * 0.82, 0), new T.Vector3(0, H * 1.02, 0)]);
        const leg = new T.TubeGeometry(curve, 22, 0.16 + H * 0.014, 7); leg.applyMatrix4(grp.matrixWorld.makeRotationY(ry).setPosition(x, y, z)); arches.push(leg);
        const off = new T.CatmullRomCurve3(curve.points.map((p) => new T.Vector3(p.x + sd * (0.2 + H * 0.016), p.y, p.z)));
        const ln = new T.TubeGeometry(off, 22, 0.035 + H * 0.0022, 5); ln.applyMatrix4(grp.matrixWorld); lines.push(ln);
        const nb = Math.round(H * 0.9); for (let k = 1; k < nb; k++) { const p = off.getPoint(k / nb).applyMatrix4(grp.matrixWorld); beads.push({ x: p.x, y: p.y, z: p.z, s: 0.10 + H * 0.004 + (k % 4 === 0 ? 0.07 : 0) }); }
      }
      grp.matrixWorld.identity(); grp.updateMatrixWorld(true);
      const hB = H * 0.36, sw = new T.Group(); sw.position.set(0, H * 0.96, 0); grp.add(sw);
      const chain = new T.Mesh(new T.CylinderGeometry(0.05 + H * 0.003, 0.05 + H * 0.003, H * 0.08, 6), archMat); chain.position.y = -H * 0.04; sw.add(chain);
      const bell = new T.Mesh(bellGeo, bellMat); bell.scale.setScalar(hB); bell.position.y = -H * 0.07; sw.add(bell);
      const bat = new T.Mesh(new T.OctahedronGeometry(1), eclMat); bat.scale.set(hB * 0.07, hB * 0.2, hB * 0.07); bat.position.y = -H * 0.07 - hB * 0.86; sw.add(bat);
      const hl = new T.Sprite(new T.SpriteMaterial({ map: halo, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false, color: new T.Color(0.9, 0.62, 0.3) })); hl.scale.setScalar(hB * 0.95); hl.position.copy(bat.position); sw.add(hl);
      Wd.bells.push({ sw, bat, x, z, y: y + H * 0.96 - H * 0.07 - hB * 0.86, H, i, t: -9 });
    }
    scene.add(new T.Mesh(AB.merge(arches), archMat)); scene.add(new T.Mesh(AB.merge(lines), lineMat));
    const bd = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ color: OR }), beads.length), d = new T.Object3D();
    beads.forEach((b, i) => { d.position.set(b.x, b.y, b.z); d.scale.setScalar(b.s); d.updateMatrix(); bd.setMatrixAt(i, d.matrix); }); bd.frustumCulled = false; scene.add(bd);
    Wd.light = new T.PointLight(0xffb860, 0, 70, 1.3); scene.add(Wd.light);
    const big = Wd.bells[5]; Wd.centre = new T.Vector3(big.x, big.y, big.z);

    /* ----- les poussières d'or du carillon ----- */
    const NG = hi ? 1100 : 500, gs = new Float32Array(NG * 3); for (let i = 0; i < NG * 3; i++) gs[i] = rnd();
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.BufferAttribute(gs, 3));
    const gold = new T.Points(gg, new T.ShaderMaterial({
      uniforms: { uTime: U.uTime, uPx: U.uPx, uC: { value: new T.Vector3(big.x, big.y + 6, big.z) } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
      vertexShader: `uniform float uTime, uPx; uniform vec3 uC; varying vec3 vC;
        void main(){ vec3 p = uC + (position - 0.5) * vec3(120.0, 64.0, 230.0) + vec3(sin(uTime * 0.21 + position.y * 30.0), sin(uTime * 0.17 + position.x * 23.0) * 1.6, cos(uTime * 0.19 + position.z * 27.0)) * 1.8;
          vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; float dist = max(-mv.z, 0.5), sz = 0.05 + 0.10 * fract(position.x * 71.3 + position.y * 13.7);
          gl_PointSize = clamp(uPx * sz / dist, 1.0, 22.0);
          float tw = 0.45 + 0.55 * sin(uTime * (1.0 + fract(position.z * 19.0) * 2.0) + position.x * 60.0);
          vC = vec3(2.8, 1.75, 0.5) * tw * exp(-dist * 0.016) * smoothstep(0.6, 3.0, dist) * min(1.0, uPx * sz / dist); }`,
      fragmentShader: 'varying vec3 vC; void main(){ float a = 1.0 - smoothstep(0.05, 0.5, length(gl_PointCoord - 0.5)); gl_FragColor = vec4(vC * a, 1.0); }',
    })); gold.frustumCulled = false; gold.renderOrder = 7; scene.add(gold);

    /* ----- les salpes : de longues chaînes de perles vivantes, dont la lueur court d'un bout à l'autre ----- */
    const NC = hi ? 120 : 55, PB = 34, sp = new Float32Array(NC * PB * 3), st = new Float32Array(NC * PB * 2);
    for (let c = 0, k = 0; c < NC; c++) {
      let x = 0, z = 0, dd = 0; for (let tr = 0; tr < 30 && dd < 62; tr++) { const a = rnd() * 6.2832, r = Math.sqrt(rnd()) * M.R * 0.92; x = M.cx + Math.cos(a) * r; z = M.cz + Math.sin(a) * r; dd = AB.depthAt(x, z); }
      const y = -(46 + rnd() * Math.max(4, dd - 62)), sd = rnd();
      for (let i = 0; i < PB; i++, k++) { sp[k * 3] = x; sp[k * 3 + 1] = y; sp[k * 3 + 2] = z; st[k * 2] = i / (PB - 1); st[k * 2 + 1] = sd; }
    }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.setAttribute('aT', new T.BufferAttribute(st, 2));
    const salps = new T.Points(sg, new T.ShaderMaterial({
      uniforms: { uTime: U.uTime, uPx: U.uPx }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
      vertexShader: `attribute vec2 aT; uniform float uTime, uPx; varying vec3 vC;
        void main(){ float t = aT.x, s = aT.y, L = 9.0 + s * 15.0;
          vec3 p = position + vec3(sin(t * 5.0 + s * 40.0 + uTime * 0.13) * 1.7 * (0.3 + t), -t * L + sin(uTime * 0.2 + s * 20.0) * 1.5, cos(t * 4.3 + s * 31.0 + uTime * 0.11) * 1.7 * (0.3 + t));
          vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; float dist = max(-mv.z, 0.5), sz = 0.13 * (1.0 - 0.5 * t);
          gl_PointSize = clamp(uPx * sz / dist, 1.0, 26.0);
          float pulse = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * 1.6 - t * 9.0 + s * 30.0), 3.0);
          vC = mix(vec3(0.15, 1.6, 2.2), vec3(0.9, 0.5, 2.4), fract(s * 7.3)) * pulse * exp(-dist * 0.015) * smoothstep(0.6, 3.0, dist) * min(1.0, uPx * sz / dist); }`,
      fragmentShader: 'varying vec3 vC; void main(){ float a = 1.0 - smoothstep(0.05, 0.5, length(gl_PointCoord - 0.5)); gl_FragColor = vec4(vC * a, 1.0); }',
    })); salps.frustumCulled = false; salps.renderOrder = 7; scene.add(salps);

    /* ----- au-dessus de l'eau : l'archipel au loin, ses fenêtres allumées, le grand sapin et son Étoile ----- */
    {
      const neige = new T.MeshStandardMaterial({ color: 0xc9d8ea, roughness: 0.9 }), lum = [], d2 = new T.Object3D();
      const isles = [[120, -790, 230, 96], [-300, -660, 150, 58], [560, -540, 130, 50], [-650, -330, 110, 40], [-760, 420, 140, 62]];
      isles.forEach((q, n) => {
        const g = new T.SphereGeometry(1, 40, 14, 0, 6.2832, 0, 1.5708), p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.7 + 0.6 * AB.noise3(x * 2.1 + n * 7, y * 2.1, z * 2.1 + 3) ; p.setXYZ(i, x * q[2] * (0.8 + 0.3 * k), Math.pow(Math.max(0, y), 1.6) * q[3] * k * 1.3 - 1.5, z * q[2] * (0.8 + 0.3 * k)); }
        const m = new T.Mesh(AB.weld(g), neige); m.position.set(q[0], 0, q[1]); scene.add(m);
        const nl = n === 0 ? 70 : 14; for (let i = 0; i < nl; i++) { const a = rnd() * 6.2832, r = q[2] * (0.35 + rnd() * 0.5); lum.push({ x: q[0] + Math.cos(a) * r, y: 3 + rnd() * q[3] * 0.28, z: q[1] + Math.sin(a) * r, s: 0.9 + rnd() * 1.3 }); }
      });
      const li = new T.InstancedMesh(new T.SphereGeometry(1, 6, 5), new T.MeshBasicMaterial({ color: new T.Color(5.0, 2.8, 0.9) }), lum.length);
      lum.forEach((b, i) => { d2.position.set(b.x, b.y, b.z); d2.scale.setScalar(b.s); d2.updateMatrix(); li.setMatrixAt(i, d2.matrix); }); li.frustumCulled = false; scene.add(li);
      const q = isles[0], ty = q[3] * 1.05, sap = new T.Mesh(new T.ConeGeometry(17, 62, 12), new T.MeshStandardMaterial({ color: 0x12301f, roughness: 0.9 })); sap.position.set(q[0], ty + 28, q[1]); scene.add(sap);
      const et = new T.Sprite(new T.SpriteMaterial({ map: halo, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false, color: new T.Color(3.2, 2.6, 1.6) })); et.scale.setScalar(70); et.position.set(q[0], ty + 62, q[1]); scene.add(et);
      Wd.isle = new T.Vector3(q[0], ty + 40, q[1]);
    }

    const tmp = new T.Vector3();
    // renvoie la cloche que le sous-marin vient de frôler (pour la faire sonner), sinon rien
    Wd.update = function (dt, t, sub) {
      let best = null, bdist = 1e9, rung = null;
      for (const b of Wd.bells) {
        const k = Math.max(0, 1 - (t - b.t) / 5);                     // elle se balance plus fort juste après avoir sonné
        b.sw.rotation.z = Math.sin(t * (0.5 + b.i * 0.03) + b.i) * (0.05 + 0.16 * k); b.sw.rotation.x = Math.cos(t * 0.43 + b.i * 2) * (0.035 + 0.08 * k);
        b.bat.rotation.y = t * 0.8 + b.i;
        const dist = tmp.set(b.x, b.y, b.z).distanceTo(sub); if (dist < bdist) { bdist = dist; best = b; }
        if (dist < 7 + b.H * 0.22 && t - b.t > 5) { b.t = t; rung = b; }
      }
      if (best && bdist < 150) { Wd.light.position.set(best.x, best.y - 1, best.z); Wd.light.intensity = 2.0 + Math.sin(t * 2.1) * 0.25; Wd.light.distance = 26 + best.H * 0.7; } else Wd.light.intensity = 0;
      return rung;
    };
    return Wd;
  };
})();
