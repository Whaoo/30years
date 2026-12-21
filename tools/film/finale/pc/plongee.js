/* Le « one more thing » : la page de tournage. Injectée dans Sous la banquise par plongee.cjs, elle ne modifie pas le jeu :
   elle conduit le sous-marin, les animaux et la caméra sur des trajets écrits, une image après l'autre.
   window.plongee : init(), plan(nom, ips) -> durée, image(t). */
(function () {
  'use strict';
  const T = window.THREE, AB = window.AB, PL = {}, V = (x, y, z) => new T.Vector3(x, y, z);
  let ss = 1, acc = null, A, E, P, rendre, cur = null, ips = 24, der = -1, muet = false, subG = null, fondu = 1;
  const cl = (x, a, b) => Math.min(b, Math.max(a, x)), lis = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
  // des points clés [t, x, y, z] reliés par une courbe douce (tangentes de Catmull-Rom, à dates libres)
  function tr(t, K) {
    const n = K.length; if (t <= K[0][0]) t = K[0][0]; if (t >= K[n - 1][0]) t = K[n - 1][0];
    let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
    const a = K[i], b = K[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, p = K[i - 1] || a, q = K[i + 2] || b, out = [];
    for (let k = 1; k < a.length; k++) {
      const ma = p === a ? (b[k] - a[k]) / h : (b[k] - p[k]) / (b[0] - p[0]), mb = q === b ? (b[k] - a[k]) / h : (q[k] - a[k]) / (q[0] - a[0]), u2 = u * u, u3 = u2 * u;
      out.push((2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * ma + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * h * mb);
    }
    return out;
  }
  // le jour qui reste : 0,6 dans le jeu ; plus bas, l'eau est plus sombre et tout ce qui luit ressort
  function jour(j) { E.scene.fog.color.r = j; AB.U.uDay.value = j; }
  const v3 = (a) => V(a[0], a[1], a[2]);

  /* ---------- la caméra et le sous-marin, posés après la simulation et avant le rendu ---------- */
  function camera(pos, vers, fov, roulis) {
    const c = E.camera; c.position.copy(pos); c.up.set(0, 1, 0); c.lookAt(vers); if (roulis) c.rotateZ(roulis);
    if (Math.abs(c.fov - fov) > 1e-4) { c.fov = fov; c.updateProjectionMatrix(); } AB.U.uPx.value = E.H * 0.9 / Math.tan((fov * Math.PI) / 360) / 2; c.updateMatrixWorld(true);
  }
  function poseSub(s) {
    if (!subG) { subG = E.spots[0]; while (subG.parent !== E.scene) subG = subG.parent; }
    subG.visible = !!s; if (!s) { AB.U.uLampOn.value = 0; for (const q of E.spots) q.intensity = 0; if (AB.cabLum) AB.cabLum.k = 0; return; }
    const d = subG.position.clone(); subG.position.copy(s.p); subG.rotation.set(-(s.pitch || 0), s.yaw || 0, s.roll || 0, 'YXZ'); subG.updateMatrixWorld(true); d.sub(subG.position);
    if (AB.cabLum && AB.cabLum.k) AB.cabLum.p.sub(d);
    AB.U.uLampPos.value.set(0, E.spots[0].position.y, E.spots[0].position.z).applyMatrix4(subG.matrixWorld); AB.U.uLampDir.value.set(0, -0.1, 1).transformDirection(subG.matrixWorld);
    const k = s.phares === undefined ? 1 : s.phares; for (const q of E.spots) q.intensity *= k; AB.U.uLampOn.value = k;
  }
  function trajet(t, K) {       // position, cap et assiette tirés d'une courbe [t, x, y, z]
    const p = v3(tr(t, K)), a = v3(tr(t - 0.15, K)), b = v3(tr(t + 0.15, K)), v = b.sub(a);
    return { p, yaw: Math.atan2(v.x, v.z), pitch: Math.atan2(v.y, Math.hypot(v.x, v.z)) };
  }

  /* ---------- les paillettes de l'Étoile : des points dorés qui scintillent ---------- */
  function paillettes(n, dessus) {
    const g = new T.BufferGeometry(), p = new Float32Array(n * 3).fill(1e5), s = new Float32Array(n * 3);
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aS', new T.BufferAttribute(s, 3));      // aS : taille (m), éclat, étirement vertical (reflets)
    const m = new T.Points(g, new T.ShaderMaterial({ uniforms: { uPx: AB.U.uPx }, transparent: true, depthWrite: false, depthTest: !dessus, blending: T.AdditiveBlending, fog: false,
      vertexShader: 'attribute vec3 aS; uniform float uPx; varying float vK, vE, vF, vB; void main(){ vec4 mv = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float d = max(-mv.z, 0.3), s = uPx * aS.x * 7.0 / d; gl_PointSize = clamp(s, 3.0, 420.0); vF = min(1.0, s / 3.0); vB = smoothstep(9.0, 30.0, s * 1080.0 / (uPx * 2.2)); vK = aS.y; vE = aS.z; }',
      // un cœur blanc d'or, un halo, et quatre branches fines comme sur l'Étoile
      fragmentShader: `varying float vK, vE, vF, vB; void main(){ vec2 q = (gl_PointCoord - 0.5) * 2.0; float r = length(vec2(q.x * (1.0 + vE * 2.5), q.y)), bord = 1.0 - smoothstep(0.7, 1.0, length(q));
        float coeur = 1.0 - smoothstep(0.05, mix(0.34, 0.13, vB), r), halo = exp(-r * r * 16.0) * 0.22 + exp(-r * 5.0) * 0.10, br = (exp(-abs(q.x) * 60.0 - abs(q.y) * 5.5) + exp(-abs(q.y) * 60.0 - abs(q.x) * 5.5)) * 0.6 * (1.0 - vE) * vB;
        vec3 c = vec3(1.0, 0.86, 0.55) * coeur * 3.4 + vec3(1.0, 0.62, 0.16) * (halo * 2.4 + br * 2.2); gl_FragColor = vec4(c * vK * vF * vF * bord, 1.0); }` }));
    m.frustumCulled = false; m.renderOrder = 12; E.scene.add(m);
    m.met = (i, x, y, z, t, k, e) => { p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z; s[i * 3] = t; s[i * 3 + 1] = k; s[i * 3 + 2] = e || 0; };
    m.fini = () => { g.attributes.position.needsUpdate = g.attributes.aS.needsUpdate = true; }; return m;
  }
  const alea = (g) => AB.rng(g);

  /* ===== o1 · les paillettes tombent du ciel et passent dans l'eau, entre deux plaques ===== */
  PL.o1 = { dur: 7.3, expo: 0.82, soft: 0, flou: 12, sub: () => null,
    init() {
      const r = alea(11), n = (this.n = 96); this.a = paillettes(n); this.b = paillettes(n, true); this.q = [];
      this.O = V(369.4, 0, 325.1); this.dir = V(0.175, 0, 0.985).normalize(); this.cote = V(this.dir.z, 0, -this.dir.x);      // le chenal, vu vers l'aurore
      for (let i = 0; i < n; i++) { const av = -9 + r() * 24; this.q.push({ av, l: (r() - 0.5) * (4.2 + Math.max(0, av + 6) * 0.35) - 0.2, y: 1.6 + r() * 19.5, v: 1.7 + r() * 1.1, s: 0.034 + r() * r() * 0.062, w: 1 + r() * 2.2, ph: r() * 6.28, a: 0.12 + r() * 0.3 }); }
      this.lum = AB.LUM.add({ p: V(0, 1.0, -4).add(this.O), r: 14, c: [2.2, 1.3, 0.35], k: 1, src: 2.5 });
      const gr = new T.PlaneGeometry(2.4, 2.4).rotateX(-Math.PI / 2);      // les ronds dorés quand une paillette touche l'eau
      this.r = this.q.map(() => { const m = new T.Mesh(gr, new T.ShaderMaterial({ uniforms: { k: { value: 0 }, g: { value: 0 }, uTime: AB.U.uTime }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
        vertexShader: 'varying vec2 q; varying vec2 w; void main(){ q = position.xz; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xz; gl_Position = projectionMatrix * viewMatrix * p; }',
        // deux rides fines qui s'écartent, cassées par les vagues
        fragmentShader: 'varying vec2 q; varying vec2 w; uniform float k, g, uTime; void main(){ float r = length(q) + 0.05 * sin(w.x * 4.0 + uTime * 2.0) * sin(w.y * 3.1 - uTime * 1.6), a = atan(q.y, q.x), e = mix(0.05, 0.022, g); float o = exp(-pow((r - 0.95) / e, 2.0)) + 0.5 * exp(-pow((r - 0.62) / e, 2.0)); o *= 0.45 + 0.55 * sin(a * 3.0 + w.x * 2.0) * sin(a * 2.0 + w.y); gl_FragColor = vec4(vec3(1.3, 0.8, 0.24) * max(o, 0.0) * k + vec3(1.0, 0.62, 0.18) * exp(-r * r * 9.0) * k * 0.25, 1.0); }' })); m.position.y = 0.03; m.visible = false; m.renderOrder = 11; E.scene.add(m); return m; });
    },
    apres(t) {
      const O = this.O, D = this.dir, C = this.cote; let lu = 0;
      this.q.forEach((q, i) => {
        const y = q.y - q.v * t, b = Math.sin(t * q.w + q.ph) * q.a, x = O.x + D.x * q.av + C.x * (q.l + b), z = O.z + D.z * q.av + C.z * (q.l + b), mouille = !A.W.floeAt(x, z);
        const sc = 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * (4 + q.w * 2.4) + q.ph * 5), 2);
        if (y > 0) { lu += Math.exp(-y * 0.8) * q.s * 20; this.a.met(i, x, y, z, q.s, sc, 0); const bx = Math.sin(t * 3.1 + q.ph) * 0.03 * y; if (mouille) this.b.met(i, x + bx, -y, z, q.s * 1.3, sc * 0.34 * Math.exp(-y * 0.1), 0.45); else this.b.met(i, 0, 1e5, 0, 0, 0, 0); this.r[i].visible = false; }
        else {      // sous l'eau : elle ralentit, sa lueur s'élargit et s'éteint
          const u = -y / q.v, d = 1.3 * (1 - Math.exp(-u * 0.9)); this.a.met(i, 0, 1e5, 0, 0, 0, 0); this.b.met(i, x, -d, z, q.s * (1.3 + u * 1.5), (mouille ? 1 : 0) * Math.exp(-u * 0.75), 0.12);
          const m = this.r[i]; m.visible = mouille && u < 1.6; if (m.visible) { m.position.x = x; m.position.z = z; m.scale.setScalar(0.06 + u * 0.6); m.material.uniforms.k.value = 0.75 * Math.exp(-u * 2.2); m.material.uniforms.g.value = u / 1.6; }
        }
      }); this.a.fini(); this.b.fini(); this.lum.k = 0.4 + Math.min(1.6, lu * 0.5);
      const k = lis(1.1, 5.6, t), p = O.clone().addScaledVector(D, mix(-15.5, -13.6, k)).addScaledVector(C, 0.2); p.y = mix(1.9, 2.5, k);
      camera(p, p.clone().addScaledVector(D, 10).setY(p.y + mix(4.6, -2.7, k)), 50);
    } };

  /* ===== o2 · sous la surface : les rayons entre les plaques, L'Orque allume ses phares et pique vers le fond ===== */
  PL.o2 = { dur: 7.7, k: 6 / 7.7, jour: 0.25,
    K: [[-1.2, 25, -1.0, 250.5], [0, 19.5, -2.6, 251.5], [1.5, 13.0, -5.6, 253.5], [3, 6.8, -11.2, 258], [4.5, 2.2, -19, 264.5], [6, -1.2, -28.5, 272], [7.5, -4, -39, 280]],
    init() { this.cou = false; },
    avant(t) { P.ball = -1; if (t >= 0.1 && !this.cou) { this.cou = true; P.ball = 0; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyX' })); } },
    sub(t) { t *= this.k; const s = trajet(t, this.K); s.phares = t < 1.7 ? 0 : t < 1.78 ? 0.8 : t < 1.9 ? 0.12 : 1; s.pitch *= 0.8; s.roll = -0.16 * lis(1.6, 3.2, t) * (1 - lis(4.2, 6, t)) + 0.02 * Math.sin(t * 1.3); return s; },
    apres(t) {
      const s = this.sub(t); t *= this.k; const c = v3(tr(t, [[-1.2, 35.5, -3.4, 256.5], [0, 31.5, -4.4, 257], [1.5, 25.5, -6.9, 258], [3, 18.2, -9.6, 259], [4.5, 11.4, -14.8, 260.5], [6, 6.6, -22.6, 264.5], [7.5, 3, -33, 271]]));
      const d = V(Math.sin(s.yaw), 0, Math.cos(s.yaw)); camera(c, s.p.clone().addScaledVector(d, 2).add(V(0, mix(0.9, -1.6, lis(2, 5, t)), 0)), 58);
    } };

  /* ===== o3 · la vallée du carillon : on glisse sous les cloches, qui se balancent ===== */
  PL.o3 = { dur: 6, jour: 0.17, expo: 1.12, sub: () => null,
    avant(t) { const B = A.MV.bells; [[1, -0.6], [2, 0.6], [3, 1.6], [4, 2.4], [5, 3.0], [0, -2]].forEach(([i, a]) => { const T0 = AB.U.uTime.value; if (t >= a && !(B[i].son > 0)) { B[i].son = 1; B[i].t = T0; } }); },
    init() { for (const b of A.MV.bells) b.son = 0; },
    apres(t) {
      const c = v3(tr(t, [[-1, -28.5, -58.0, 232], [0, -30, -60, 238], [2, -34.5, -64.4, 254], [4, -40.5, -69.4, 271], [6, -45.5, -75.8, 288.5], [7, -48, -79, 297]])), v = v3(tr(t, [[-1, -40, -53, 262], [0, -43, -53.6, 268], [2, -49.5, -57, 288], [4, -55.5, -63.6, 309], [6, -57.6, -70.6, 324], [7, -58, -73, 328]]));
      camera(c, v, 60, 0.015 * Math.sin(t * 0.6));
    } };

  /* ===== o4 · la baleine passe au-dessus de nous, immense, devant les phares ===== */
  PL.o4 = { dur: 6, jour: 0.26, soft: 0.25, C: [40, -84, 330],
    init() { this.w = A.FA.animals.find((a) => a.nom === 'baleine'); this.w.piv.scale.setScalar(1.45); this.l = AB.LUM.add({ p: V(0, 0, 0), r: 46, c: [96, 118, 130], k: 1, a: [0, 1, 0], cos: 0.76 }); },
    // le pilote suit la baleine des yeux : le sous-marin tourne avec elle
    sub(t) { const C = this.C, p = V(C[0] - 8.6 + 0.10 * t, C[1] + 2.0 + 0.12 * Math.sin(t * 0.9), C[2] + 14.2 + 0.20 * t), v = tr(t, [[-1, 6.4, 7.6, 1], [0, 5.8, 8.0, 3.5], [2.4, 3.0, 9.4, 9.5], [4.4, -0.8, 11.4, 16], [6, -4.4, 13.6, 22], [7, -6.5, 15, 27]]), d = V(C[0] + v[0], C[1] + v[1], C[2] + v[2]).sub(p); return { p, yaw: Math.atan2(d.x, d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)), roll: 0.03 * Math.sin(t * 0.8) }; },
    apres(t) {
      const C = this.C, K = [[-1, 8.0, 7.6, -13], [0, 6.8, 7.8, -7.5], [2, 3.8, 8.8, 2.0], [4, 0.0, 10.8, 11.5], [6, -4.4, 13.8, 21.5], [8, -9.4, 17.4, 32]].map((k) => [k[0], C[0] + k[1], C[1] + k[2], C[2] + k[3]]), a = v3(tr(t, K)), b = v3(tr(t + 0.25, K)), w = this.w;
      w.piv.position.copy(a); w.piv.lookAt(b); w.piv.rotateZ(0.16 * Math.sin(t * 0.55 + 0.4)); w.piv.updateMatrixWorld(true);
      const n = V(0, -0.35, 2.9).applyMatrix4(subG.matrixWorld), d = V(0, 0.02, 1).transformDirection(subG.matrixWorld); this.l.p.copy(n); this.l.a = [d.x, d.y, d.z];
      camera(V(C[0] + 0.05 * t, C[1] - 1.2, C[2]), v3(tr(t, [[0, C[0] - 0.4, C[1] + 7.2, C[2] + 10], [3, C[0] - 1.0, C[1] + 6.4, C[2] + 11], [6, C[0] - 2.2, C[1] + 5.4, C[2] + 12]])), 66);
    } };

  /* ===== o5 · l'œil : une fente dorée dans le noir, puis l'iris ===== */
  PL.o5 = { dur: 3.5, jour: 0.05, vol: 0.10, soft: 0, sub: () => ({ p: V(120, -285, 545), yaw: 0.5, phares: 0 }), cache: true,
    init() {
      const o = A.FA.oct; o.updateMatrixWorld(true); const e = (this.e = o.ab.eyes[0]), R = e.R; this.p = e.g.getWorldPosition(V()); this.d = V(0, 0, 1).transformDirection(e.g.matrixWorld);
      e.up.visible = e.lo.visible = false;
      // l'iris : fibres irrégulières, cryptes, anneau sombre au bord ; la lumière vient du fond de l'œil
      const u = (this.u = { value: new T.Vector4(0, 0, 1, 0) });      // bord haut, bord bas (rad), pupille, éclat
      this.ref = { value: 0 }; const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.10, metalness: 0 });
      m.onBeforeCompile = (s) => { s.uniforms.uO = u; s.uniforms.uR = this.ref; s.vertexShader = 'varying vec3 vE;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vE = position;');
        s.fragmentShader = `varying vec3 vE; uniform vec4 uO; uniform float uR; vec3 oI;
          float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
          float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0);
            return mix(mix(mix(h3(i), h3(i + e.yxx), f.x), mix(h3(i + e.xyx), h3(i + e.yyx), f.x), f.y), mix(mix(h3(i + e.xxy), h3(i + e.yxy), f.x), mix(h3(i + e.xyy), h3(i + e.yyy), f.x), f.y), f.z); }\n` + s.fragmentShader
          .replace('#include <map_fragment>', `#include <map_fragment>
            { vec3 d = normalize(vE); float r = length(d.xy), d1 = length(d.xy - vec2(0.37, 0.0)), d2 = length(d.xy + vec2(0.37, 0.0)), ce = clamp((d2 - d1) / 0.74, -1.0, 1.0); vec2 c = vec2(ce, sqrt(1.0 - ce * ce) * (d.y < 0.0 ? -1.0 : 1.0)); float a = atan(c.y, c.x);
              float w0 = n3(vec3(c * 5.0, r * 7.0)) - 0.5; vec2 c1 = vec2(cos(a + w0 * 0.10), sin(a + w0 * 0.10));
              float f1 = n3(vec3(c1 * 17.0, r * 3.2)), f2 = n3(vec3(c1 * 44.0, r * 5.0 + 9.0)), f3 = n3(vec3(c1 * 96.0, r * 8.0 + 3.0)), cr = n3(vec3(c1 * 21.0, r * 5.0 + 20.0));
              float fib = pow(clamp(f1 * 0.45 + f2 * 0.38 + f3 * 0.22, 0.0, 1.0), 1.9) * 1.9;
              float w = min(abs(d.x) / 0.45, 1.0), hh = max(0.10 * uO.z * (0.42 + 0.58 * w * w), 0.003), ro = min(hh, 0.09);      // la barre, plus large aux bouts, arrondie
              float dp = length(max(vec2(abs(d.x) - 0.45 + ro, abs(d.y) - hh + ro), 0.0)) - ro + 0.004 * (f2 - 0.5), pu = 1.0 - smoothstep(-0.006, 0.014, dp), k = smoothstep(0.0, 0.62, max(dp, 0.0) * 1.15);
              vec3 col = mix(vec3(1.0, 0.62, 0.15), vec3(0.95, 0.36, 0.03), smoothstep(0.0, 0.30, k)); col = mix(col, vec3(0.42, 0.10, 0.012), smoothstep(0.35, 0.95, k));
              col *= 0.16 + fib * (1.05 - 0.45 * k); col *= 0.72 + 0.56 * n3(vec3(c1 * 9.0, r * 2.2 + 40.0)); col *= 1.0 - 0.30 * smoothstep(0.50, 0.80, cr) * smoothstep(0.15, 0.4, k); col += vec3(1.0, 0.62, 0.18) * exp(-max(dp, 0.0) * 26.0) * 0.20;
              col *= 1.0 - 0.95 * smoothstep(0.58, 0.735, r + (f1 - 0.5) * 0.03); float ir = (1.0 - smoothstep(0.735, 0.76, r)) * step(0.0, d.z);
              float ph = atan(d.y, d.z), la = asin(clamp(d.x, -1.0, 1.0)) / 1.24, cl = sqrt(max(1.0 - la * la, 0.0)), om = smoothstep(0.0, 0.34, uO.x * cl - ph) * smoothstep(0.0, 0.22, ph - uO.y * cl);
              oI = col * (1.0 - pu) * ir * (0.10 + 0.90 * om) * uO.w;
              vec3 scl = vec3(0.10, 0.035, 0.022) * (0.5 + 0.7 * f1); vec2 z1 = d.xy - vec2(-0.150, 0.010), z2 = d.xy - vec2(-0.196, 0.006); oI += vec3(0.75, 0.92, 1.0) * (exp(-dot(z1, z1) * 26000.0) + exp(-dot(z2, z2) * 26000.0) + 0.05 * exp(-dot(z1, z1) * 1500.0) + 0.05 * exp(-dot(z2, z2) * 1500.0)) * 1.6 * uR * om; diffuseColor.rgb = mix(scl, vec3(0.02, 0.008, 0.002), ir) * (0.25 + 0.75 * om); }`)
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += oI;'); };
      e.ball.material = m;
      // les paupières : deux peaux en amande, plissées, à bord charnu, recalculées à chaque image
      const NU = 72, NV = 34, src = o.ab.mats[1]; this.peau = new T.MeshStandardMaterial({ map: src.map, bumpMap: src.map, bumpScale: 0.22, roughness: 0.42, color: 0x6e6058 });
      const paup = (h) => { const g = new T.BufferGeometry(), n = (NU + 1) * (NV + 1), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), ix = []; for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const p = j * (NU + 1) + i, q = p + NU + 1; if (h > 0) ix.push(p, p + 1, q, q, p + 1, q + 1); else ix.push(p, q, p + 1, q, q + 1, p + 1); }
        g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(ix); const me = new T.Mesh(g, this.peau); me.frustumCulled = false; e.g.add(me);
        return (bord) => { for (let j = 0, k = 0; j <= NV; j++) { const v = j / NV, dv = Math.pow(v, 1.6) * 1.9; for (let i = 0; i <= NU; i++, k++) { const l = (i / NU - 0.5) * Math.PI * 0.998, cx = Math.cos(l), fe = bord * Math.sqrt(Math.max(0, 1 - (l / 1.24) * (l / 1.24))), ph = fe + h * dv;
            const pli = Math.sin(dv * 21 + 2.5 * AB.noise(i * 0.16 + (h > 0 ? 0 : 50), dv * 2.2)) * 0.016 * Math.exp(-dv * 1.5) * AB.smooth(0.07, 0.2, dv), gros = (AB.fbm(i * 0.11 + 9, dv * 5 + (h > 0 ? 3 : 30), 3) - 0.5) * 0.045 * AB.smooth(0.05, 0.3, dv);
            const Rr = R * (j === 0 ? 0.985 : 1.028 + 0.060 * Math.exp(-Math.pow((dv - 0.075) / 0.075, 2)) + pli + gros + 0.05 * AB.smooth(0.4, 1.4, dv));
            pos[k * 3] = Rr * Math.sin(l); pos[k * 3 + 1] = Rr * cx * Math.sin(ph); pos[k * 3 + 2] = Rr * cx * Math.cos(ph); uv[k * 2] = 0.1 + dv * 0.075; uv[k * 2 + 1] = 0.05 + i / NU * 0.42; } }
          g.attributes.position.needsUpdate = g.attributes.uv.needsUpdate = true; g.computeVertexNormals(); }; };
      this.h = paup(1); this.b = paup(-1);
      this.l = AB.LUM.add({ p: this.p.clone().addScaledVector(this.d, 17).add(V(0, -4, 0)), r: 40, c: [1, 1, 1], k: 1, src: 3 }); this.l2 = AB.LUM.add({ p: this.p.clone().addScaledVector(this.d, 9).add(V(0, 15, 0)), r: 40, c: [7, 15, 22], k: 1, src: 3 });
    },
    apres(t) {
      const e = this.e, ud = A.FA.oct.ab; subG.visible = false; ud.mats[0].emissiveIntensity *= 0.05; ud.mats[1].emissiveIntensity = 0.0008;
      const fr = 0.012 * Math.sin(t * 17) * lis(0.8, 1.1, t) * (1 - lis(1.4, 1.8, t)), op = 0.08 * lis(0.85, 1.35, t) + 0.92 * lis(1.35, 2.5, t) + fr, ha = mix(-0.045, 0.64, op), ba = mix(-0.055, -0.68, op); this.h(ha); this.b(ba);
      this.u.value.set(ha, ba, 0.02 + 1.85 * lis(1.35, 2.1, t) - 1.05 * lis(2.4, 3.3, t), (0.40 + 0.04 * op) * (1 + 0.05 * Math.sin(t * 2.1)));
      this.ref.value = lis(1.75, 2.35, t); this.l.k = 0.05 + 0.95 * op; this.l.c = [190, 150, 96];
      e.ball.quaternion.identity(); const D = this.d, cote = V(D.z, 0, -D.x), c = this.p.clone().addScaledVector(D, mix(13.4, 11.9, lis(0, 3.5, t))).addScaledVector(cote, mix(1.6, 0.7, t / 3.5)); c.y += mix(-0.5, 0.35, t / 3.5);
      camera(c, this.p.clone().add(V(0, 0.25, 0)), 46, 0.05);
    } };

  /* ===== o6 · L'Orque, toute petite, descend vers une lueur dorée ===== */
  PL.o6 = { dur: 5.45, jour: 0.10, soft: 0,
    init() {
      const x = 40, z = 470, y = AB.groundY(x, z); this.f = V(x, y + 3, z);
      this.l = AB.LUM.add({ p: this.f.clone().add(V(0, 3, 0)), r: 90, c: [260, 140, 34], k: 1, src: 7 });
      // la lueur elle-même : un halo calculé, sans bord
      this.h = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { k: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
        vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec2 q; uniform float k; void main(){ float r = length(q), b = pow(max(1.0 - r, 0.0), 2.0); vec3 c = vec3(1.0, 0.56, 0.14) * (exp(-r * 4.6) * 0.42 + exp(-r * 15.0) * 0.85) + vec3(1.0, 0.78, 0.40) * exp(-r * 46.0) * 2.2; gl_FragColor = vec4(c * b * k, 1.0); }' }));
      this.h.scale.setScalar(46); this.h.renderOrder = 6; E.scene.add(this.h);
      const r = alea(5), n = (this.n = 130); this.a = paillettes(n); this.q = []; for (let i = 0; i < n; i++) { const a = r() * 6.28, h = Math.pow(r(), 1.7) * 66, d = Math.sqrt(r()) * (15 + h * 0.10); this.q.push({ x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, y: y + 2 + h, s: 0.08 + r() * r() * 0.16, ph: r() * 6.28, w: 0.6 + r() }); }
    },
    sub(t) { const g = this.f; return trajet(t, [[-1, g.x - 13.5, g.y + 66, g.z - 32], [0, g.x - 12.4, g.y + 61.5, g.z - 29.5], [2.5, g.x - 9, g.y + 48, g.z - 21.5], [5, g.x - 5.8, g.y + 33, g.z - 14], [7, g.x - 4, g.y + 22, g.z - 10]]); },
    apres(t) {
      this.q.forEach((q, i) => this.a.met(i, q.x + Math.sin(t * 0.5 + q.ph) * 0.8, q.y - t * 0.7, q.z + Math.cos(t * 0.4 + q.ph) * 0.8, q.s, (0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * (2 + q.w * 2) + q.ph * 3), 2)) * 0.9, 0)); this.a.fini();
      const g = this.f; camera(v3(tr(t, [[0, g.x - 19, g.y + 82, g.z - 47], [5, g.x - 17.5, g.y + 77, g.z - 43]])), v3(tr(t, [[0, g.x - 3, g.y + 24, g.z - 7], [5, g.x - 2, g.y + 17, g.z - 5]])), 48); this.h.quaternion.copy(E.camera.quaternion); this.h.position.copy(g);
      this.h.material.uniforms.k.value = 0.9 + 0.1 * Math.sin(t * 1.7); fondu = 1 - lis(4.45, 5.38, t);
    } };

  /* ---------- repérages : caméra libre (plongee.vue = { c, v, f, s }) ---------- */
  PL.libre = { dur: 9, get q() { return window.plongee.vue[Math.min(window.plongee.vue.length - 1, Math.round(Math.max(0, der) / ips))]; },
    sub() { const q = this.q; return q.s ? { p: v3(q.s), yaw: q.s[3] || 0, pitch: q.s[4] || 0 } : null; }, apres() { const q = this.q; if (q.j) jour(q.j); camera(v3(q.c), v3(q.v), q.f || 55); } };

  function somme(j) {
    const R = E.R, w = R.domElement.width, h = R.domElement.height;
    if (!acc) { const VS = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', q = new T.Mesh(new T.PlaneGeometry(2, 2)); q.frustumCulled = false; const sc = new T.Scene(); sc.add(q);
      const im = new T.DataTexture(new Uint8Array(w * h * 4), w, h, T.RGBAFormat); im.minFilter = im.magFilter = T.LinearFilter; im.needsUpdate = true;
      acc = { q, sc, c: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), im, rt: new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, depthBuffer: false }),
        a: new T.ShaderMaterial({ uniforms: { t: { value: im }, k: { value: 1 } }, vertexShader: VS, fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 u; void main(){ gl_FragColor = vec4(texture2D(t, u).rgb * k, 1.0); }', blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, depthTest: false, depthWrite: false }),
        // le grain, qui s'use dans la somme, est remis à la fin : il évite les marches dans les dégradés sombres
        f: new T.ShaderMaterial({ uniforms: { t: { value: null }, s: { value: 0 } }, vertexShader: VS, fragmentShader: 'uniform sampler2D t; uniform float s; varying vec2 u; float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } void main(){ vec3 c = texture2D(t, u).rgb; c += (h(gl_FragCoord.xy + s) + h(gl_FragCoord.yx + s * 1.7) - 1.0) * 0.010 * smoothstep(0.0, 0.02, max(c.r, max(c.g, c.b))); gl_FragColor = vec4(c, 1.0); }', depthTest: false, depthWrite: false }) }; }
    R.copyFramebufferToTexture(new T.Vector2(0, 0), acc.im); const ac = R.autoClear; R.autoClear = false; acc.q.material = acc.a; acc.a.uniforms.k.value = 1 / ss; R.setRenderTarget(acc.rt); if (j === 0) R.clear(); R.render(acc.sc, acc.c);
    if (j === ss - 1) { acc.q.material = acc.f; acc.f.uniforms.t.value = acc.rt.texture; acc.f.uniforms.s.value = (der * 7.31) % 977; R.setRenderTarget(null); R.render(acc.sc, acc.c); } R.setRenderTarget(null); R.autoClear = ac;
  }

  /* ---------- l'horloge ---------- */
  function avance(i) {
    const t = i / ips, dt = 1 / ips, s = cur.sub(t);
    if (s) { const a = cur.sub(t - dt); P.pos.copy(a.p); P.vel.copy(s.p).sub(a.p).multiplyScalar(ips); P.yaw = s.yaw; if (P.lamp !== (s.phares !== 0)) A.lampe(s.phares !== 0, true); }
    else { P.pos.set(0, -30, -200); P.vel.set(0, 0, 0); if (P.lamp) A.lampe(false, true); }
    if (cur.avant) cur.avant(t, dt); A.step(1, dt);
  }
  window.plongee = {
    PL, tr,
    init() {
      A = window.abysses; E = A.E; P = A.P; A.freeze(true); A.start(true); E.scale = 1; window.dispatchEvent(new Event('resize'));
      for (const e of document.querySelectorAll('body > *:not(canvas)')) e.style.display = 'none';
      rendre = E.render; E.render = () => { if (!cur || muet) return; const t = Math.max(0, der) / ips; jour(cur.jour || 0.6); poseSub(cur.sub(t)); fondu = 1; if (!cur.eclats) for (const e of A.G.eclats) e.m.visible = false; cur.apres(t); const cd = -E.camera.position.y;
        E.exposure = (1.2 + 0.55 * AB.smooth(25, 140, cd)) * fondu * (cur.expo || 1); E.bloom = 0.75 + 0.3 * AB.smooth(30, 140, cd); E.dark = AB.smooth(40, 150, cd); E.vol = cur.vol === undefined ? 1 : cur.vol; E.soft = cur.soft === undefined ? 0.5 : cur.soft;      // le flou du lointain dessinait des losanges autour des points lumineux
        A.W.update(0, E.camera.position);
        rendre(); };
    },
    plan(nom, f, n) { ss = n > 1 ? PL[nom].flou || n : 1; ips = (f || 24) * (ss > 1 ? 2 * ss : 1); cur = null; A.step(1, 1 / ips); cur = PL[nom]; der = -1; muet = true; if (cur.init && !cur.pret) cur.init(); cur.pret = true; for (let i = -ips; i < 0; i++) { der = 0; avance(i); } der = -1; muet = false; return cur.dur; },
    image(t) { const n = Math.round(t * ips); for (let j = 0; j < ss; j++) { while (der < n + j) { der++; muet = der < n + j; avance(der); } if (ss > 1) somme(j); } muet = false; },
  };
})();
