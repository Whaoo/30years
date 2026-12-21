/* Sous la banquise — 6b. la guirlande tombée : le fil qui mène du trou dans la glace jusqu'à l'antre.
   Une guirlande du village a coulé avec les cloches. Ses grosses ampoules, pleines d'air, flottent au-dessus du fil ; une lueur
   court d'un bout à l'autre, toujours vers le bas : elle dit où aller. Elle passe entre les cloches, frôle le squelette et finit
   sous un bras du Kraken. Un seul fil (un maillage), des ampoules en instances, les lueurs en points, trois lampes qui éclairent
   vraiment (les ampoules les plus proches) : presque rien à calculer. */
(function () {
  'use strict';
  const T = window.THREE, AB = window.AB, PAS = 15, FIN = 5;      // une grosse ampoule tous les 15 m, une petite tous les 2,5 m
  // le trajet (y : au plus bas ; jamais à moins de 3 m du sol)
  const PTS = [[4, 0.1, 15], [6, -6, 46], [8, -20, 105], [5, -31, 165], [-2, -42, 215], [-27, -51, 255], [-41, -59, 297], [-69, -84, 323], [-75, -106, 354], [-90, -131, 388], [-80, -158, 425], [-50, -198, 470], [-14, -240, 515], [20, -262, 552], [60, -300, 574], [100, -300, 598], [132, -302, 618]];
  const COUL = [[3.4, 0.42, 0.22], [3.2, 1.75, 0.42], [0.5, 2.7, 0.75], [3.2, 1.75, 0.42]];

  AB.buildGuirlande = function (E, Wd) {
    const U = AB.U, curve = new T.CatmullRomCurve3(PTS.map((p) => new T.Vector3(p[0], p[1], p[2])), false, 'centripetal'), N = 420, raw = curve.getSpacedPoints(N), 
      sol = (p) => { let g = AB.groundY(p.x, p.z); for (const r of AB.rochers) { const d = Math.hypot(p.x - r.x, p.z - r.z); if (d < r.r * 1.3) g = Math.max(g, r.y + r.r * 1.1 * Math.sqrt(1 - Math.pow(d / (r.r * 1.3), 2))); } return g; }, sols = raw.map(sol), y = raw.map((p, i) => Math.max(p.y, Math.min(-0.5, sols[i] + 3)));
    y[0] = 0.1; for (let k = 0; k < 3; k++) for (let i = 1; i < N; i++) y[i] = Math.max((y[i - 1] + y[i] * 2 + y[i + 1]) / 4, sols[i] + 2.6);
    raw.forEach((p, i) => (p.y = y[i]));
    // la longueur le long du fil, puis un point tous les 2,5 m, avec le fil qui pend entre deux grosses ampoules
    const S = [0]; for (let i = 1; i <= N; i++) S.push(S[i - 1] + raw[i].distanceTo(raw[i - 1]));
    const L = S[N], at = (s) => { let i = 1; while (i < N && S[i] < s) i++; return raw[i - 1].clone().lerp(raw[i], AB.clamp((s - S[i - 1]) / (S[i] - S[i - 1]), 0, 1)); };
    const pend = (s) => { const u = (s % PAS) / PAS, p = at(s); if (s > 2) p.y -= 1.7 * 4 * u * (1 - u); return p; };
    const nG = Math.floor(L / PAS) + 1, gros = [], fil = [], pos = [], par = [], col = [];
    for (let i = 0; i < nG; i++) gros.push({ p: at(i * PAS).add(new T.Vector3(0, i ? 0.75 : 0.25, 0)), s: i * PAS, c: COUL[i % 4] });
    for (let s = 0; s <= (nG - 1) * PAS; s += 1.25) fil.push(pend(s));
    E.scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(fil), fil.length * 2, 0.06, 5), new T.MeshStandardMaterial({ color: 0x14201a, roughness: 0.7 })));

    /* ----- les grosses ampoules : verre et culot ----- */
    const pr = [[0, -0.62], [0.17, -0.6], [0.2, -0.36], [0.3, -0.22], [0.42, 0.02], [0.4, 0.24], [0.24, 0.5], [0.09, 0.68], [0, 0.72]].map((q) => new T.Vector2(q[0], q[1]));
    const verre = new T.InstancedMesh(new T.LatheGeometry(pr, 14), new T.MeshBasicMaterial({ color: 0xffffff }), nG), o3 = new T.Object3D(), k3 = new T.Color();
    gros.forEach((g, i) => { o3.position.copy(g.p); o3.rotation.set(Math.sin(i * 2.1) * 0.25, i, Math.cos(i * 1.7) * 0.25); o3.updateMatrix(); verre.setMatrixAt(i, o3.matrix); verre.setColorAt(i, k3.setRGB(g.c[0], g.c[1], g.c[2])); });
    verre.frustumCulled = false; E.scene.add(verre);

    /* ----- les lueurs : une par ampoule, grosse ou petite ----- */
    for (const g of gros) { pos.push(g.p.x, g.p.y, g.p.z); par.push(g.s, 3.4); col.push(g.c[0], g.c[1], g.c[2]); }
    for (let s = PAS / 6; s < (nG - 1) * PAS; s += PAS / 6) { if (s % PAS < 0.01 || PAS - (s % PAS) < 0.01) continue; const p = pend(s); pos.push(p.x, p.y, p.z); par.push(s, 0.55); col.push(3.0, 1.9, 0.8); }
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); pg.setAttribute('aP', new T.Float32BufferAttribute(par, 2)); pg.setAttribute('aC', new T.Float32BufferAttribute(col, 3));
    const ONDE = 170, VIT = 42;      // la lueur qui court : une tous les 170 m, à 42 m/s
    const lueurs = new T.Points(pg, new T.ShaderMaterial({
      uniforms: { uTime: U.uTime, uPx: U.uPx }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
      vertexShader: `attribute vec2 aP; attribute vec3 aC; uniform float uTime, uPx; varying vec3 vC;
        void main(){ vec4 mv = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float d = max(-mv.z, 0.4);
          float w = mod(aP.x - uTime * ${VIT.toFixed(1)}, ${ONDE.toFixed(1)}), on = exp(-w * w * 0.0016) + exp(-(${ONDE.toFixed(1)} - w) * (${ONDE.toFixed(1)} - w) * 0.012);
          float sz = aP.y * (1.0 + 0.5 * on); gl_PointSize = clamp(uPx * sz / d, 1.6, 90.0);
          vC = aC * (0.30 + 0.75 * on) * exp(-d * 0.0085) * min(1.0, uPx * sz / d / 1.6) * smoothstep(0.6, 4.0, d); }`,
      fragmentShader: 'varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = max(0.0, 1.0 - r); gl_FragColor = vec4(vC * (a * a * 0.55 + pow(a, 6.0) * 1.1), 1.0); }',
    })); lueurs.frustumCulled = false; lueurs.renderOrder = 7; E.scene.add(lueurs);

    /* ----- les trois ampoules les plus proches éclairent le fond et les pierres ----- */
    const lums = [0, 1, 2].map(() => AB.LUM.add({ p: new T.Vector3(), c: [0, 0, 0], r: 24, src: 0.8, k: 0 }));
    Wd.guir = { gros, L: (nG - 1) * PAS, at, update(t, sub) {
      let n = 0; for (const g of gros) { g.d = g.p.distanceTo(sub); }
      const pr4 = gros.slice().sort((a, b) => a.d - b.d).slice(0, 4), d4 = pr4[3].d;
      for (const o of lums) { const g = pr4[n++], w = (((g.s - t * VIT) % ONDE) + ONDE) % ONDE, on = Math.exp(-w * w * 0.0016), k = Math.min(1, (d4 - g.d) / 6) * AB.smooth(110, 70, g.d); o.p.copy(g.p); o.k = k; const f = 9 * (0.55 + 0.9 * on); o.c[0] = g.c[0] * f; o.c[1] = g.c[1] * f; o.c[2] = g.c[2] * f; }
    } };
    return Wd.guir;
  };
})();
