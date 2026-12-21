/* Sous la banquise — 6. les merveilles du noir : le carillon englouti (de grandes cloches enguirlandées de lumière,
   suspendues à des arches dans le canyon), ses poussières d'or, et les chaînes de salpes qui luisent en pleine eau. */
(function () {
  'use strict';
  const T = window.THREE, AB = window.AB;

  AB.buildMerveilles = function (E) {
    const scene = E.scene, M = AB.MAP, rnd = AB.rng(1225), hi = AB.quality === 'haut', U = AB.U, Wd = { bells: [] };
    const OR = new T.Color(3.4, 2.1, 0.62);

    /* ----- le carillon englouti : arches de pierre et cloches de bronze (a6a-carillon.js) ----- */
    AB.buildCarillon(E, Wd, rnd);
    AB.buildGuirlande(E, Wd);      // le fil qui descend du trou jusqu'à l'antre (a6b-guirlande.js)
    const big = Wd.bells[5];
    const halo = AB.tex(AB.canvas(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,236,190,1)'); gr.addColorStop(0.22, 'rgba(255,190,90,0.5)'); gr.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }), { clamp: true });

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
      const VK = 1.35, isles = [[150, 1130, 230 * VK, 96 * VK], [-300, -660, 150, 58], [560, -540, 130, 50], [-650, -330, 110, 40], [-760, 420, 140, 62]];
      isles.forEach((q, n) => {
        const g = new T.SphereGeometry(1, 40, 14, 0, 6.2832, 0, 1.5708), p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.7 + 0.6 * AB.noise3(x * 2.1 + n * 7, y * 2.1, z * 2.1 + 3) ; p.setXYZ(i, x * q[2] * (0.8 + 0.3 * k), Math.pow(Math.max(0, y), 1.6) * q[3] * k * 1.3 - 1.5, z * q[2] * (0.8 + 0.3 * k)); }
        const m = new T.Mesh(AB.weld(g), neige); m.position.set(q[0], 0, q[1]); scene.add(m);
        if (n === 0) {      // le village : ses fenêtres sont posées sur la pente qui nous regarde, serrées près de l'eau
          const p2 = m.geometry.attributes.position, c = []; for (let i = 0; i < p2.count; i++) { const y = p2.getY(i), z = p2.getZ(i); if (z < -q[2] * 0.25 && y > 2 && y < q[3] * 0.42) c.push(i); }
          for (let i = 0; i < 110 && c.length; i++) { const a = c[Math.floor(rnd() * c.length)], b = c[Math.floor(rnd() * c.length)], k = Math.hypot(p2.getX(a) - p2.getX(b), p2.getY(a) - p2.getY(b)) < 45 ? rnd() : 0; lum.push({ x: q[0] + AB.lerp(p2.getX(a), p2.getX(b), k), y: AB.lerp(p2.getY(a), p2.getY(b), k) + 2.5, z: q[1] + AB.lerp(p2.getZ(a), p2.getZ(b), k) - 3, s: 1.5 + rnd() * 1.4 }); }
        }
        const nl = n === 0 ? 0 : 14; for (let i = 0; i < nl; i++) { const a = rnd() * 6.2832, r = q[2] * (0.35 + rnd() * 0.5); lum.push({ x: q[0] + Math.cos(a) * r, y: 3 + rnd() * q[3] * 0.28, z: q[1] + Math.sin(a) * r, s: 0.9 + rnd() * 1.3 }); }
      });
      const li = new T.InstancedMesh(new T.SphereGeometry(1, 6, 5), new T.MeshBasicMaterial({ color: new T.Color(5.0, 2.8, 0.9), fog: false }), lum.length);
      lum.forEach((b, i) => { d2.position.set(b.x, b.y, b.z); d2.scale.setScalar(b.s); d2.updateMatrix(); li.setMatrixAt(i, d2.matrix); }); li.frustumCulled = false; scene.add(li);
      // le grand sapin et son Étoile, avec sa guirlande
      const q = isles[0], ty = q[3] * 1.02, HS = 150, vert = new T.MeshStandardMaterial({ color: 0x0c2416, roughness: 0.9 }), et = new T.Sprite(new T.SpriteMaterial({ map: halo, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false, color: new T.Color(3.2, 2.6, 1.6) }));
      for (let i = 0; i < 4; i++) { const k = 1 - i * 0.22, et2 = new T.Mesh(new T.ConeGeometry(40 * k, HS * 0.42, 14), vert); et2.position.set(q[0], ty + HS * (0.16 + i * 0.205), q[1]); scene.add(et2); }
      const nb = 60, boules = new T.InstancedMesh(new T.SphereGeometry(1, 6, 5), new T.MeshBasicMaterial({ color: 0xffffff, fog: false }), nb), kb = new T.Color(), cb = [[4, 0.6, 0.3], [4, 2.4, 0.6], [0.7, 3.4, 1.0], [4, 2.4, 0.6]];
      for (let i = 0; i < nb; i++) { const u = i / nb, a = u * 6.2832 * 5.5, r = 37 * (1 - u) + 3; d2.position.set(q[0] + Math.cos(a) * r, ty + 4 + u * HS * 0.94, q[1] + Math.sin(a) * r); d2.scale.setScalar(2.2); d2.updateMatrix(); boules.setMatrixAt(i, d2.matrix); boules.setColorAt(i, kb.setRGB(cb[i % 4][0], cb[i % 4][1], cb[i % 4][2])); } boules.frustumCulled = false; scene.add(boules);
      et.scale.setScalar(74); et.position.set(q[0], ty + HS + 6, q[1]); scene.add(et);
      Wd.isle = new T.Vector3(q[0], ty + 60, q[1]);
    }

    const tmp = new T.Vector3();
    // renvoie la cloche que le sous-marin vient de frôler (pour la faire sonner), sinon rien
    Wd.update = function (dt, t, sub) {
      let rung = null; Wd.guir.update(t, sub);
      for (const b of Wd.bells) {
        const k = Math.max(0, 1 - (t - b.t) / 5);                     // elle se balance (à travers l'arche) plus fort juste après avoir sonné
        b.sw.rotation.x = Math.sin(t * (0.5 + b.i * 0.03) + b.i) * (0.035 + 0.15 * k); b.sw.rotation.z = Math.cos(t * 0.43 + b.i * 2) * (0.012 + 0.02 * k);
        const dist = tmp.set(b.x, b.y, b.z).distanceTo(sub);
        if (dist < 7 + b.H * 0.22 && t - b.t > 5) { b.t = t; rung = b; }
        b.bat.getWorldPosition(b.src.p); b.src.k = 1 + 0.05 * Math.sin(t * 1.7 + b.i * 2.4) + 0.9 * k * k;          // la lueur suit le battant, et s'avive quand la cloche sonne
      }
      return rung;
    };
    return Wd;
  };
})();
