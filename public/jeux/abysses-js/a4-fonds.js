/* Sous la banquise — 4. les fonds : le relief (plateau ensoleillé, tombant, canyon, plaine des abysses),
   les rochers, le varech, les anémones, les lampes des abysses, les cheminées, le squelette et les éclats. */
(function () {
  'use strict';
  const T = window.THREE, AB = window.AB;

  // carte du monde (x vers l'est, z vers le large) : tout le monde s'en sert
  AB.MAP = {
    cx: 0, cz: 240, R: 640, start: [0, -9, 0],
    canyon: (z) => -95 + 70 * Math.sin(z * 0.008),
    vents: [-150, 0, 610], carcasse: [38, 0, 586], antre: [190, 0, 640],
    eclats: [[34, -40, 5], [-52, 30, 6], [70, 95, 5], [-108, 150, 7], [-60, 250, 9], [60, 235, 6], [-96, 355, 10], [120, 380, 7], [-20, 470, 6], [-150, 585, 9], [26, 577, 5], [162, 612, 9]],      // x, z, hauteur au-dessus du fond
  };
  // profondeur du fond en mètres (positive)
  AB.depthAt = function (x, z) {
    const M = AB.MAP, w = (AB.fbm(x * 0.004 + 7, z * 0.004 + 3, 3) - 0.5) * 2;
    const q = z * 0.92 + x * 0.22 + 70 * w, s = AB.smooth(80, 640, q);
    let d = 27 + 258 * s * s * (3 - 2 * s) * 0.55 + 258 * s * 0.45;
    const a = Math.hypot(x - M.antre[0], z - M.antre[2]), calm = 1 - 0.92 * Math.exp(-(a * a) / (175 * 175));      // autour de l'antre, le fond s'aplanit : on voit le kraken de loin
    d += (AB.fbm(x * 0.011 + 31, z * 0.011 + 5, 5) - 0.5) * (16 + d * 0.15) * calm;
    const rg = 1 - Math.abs(2 * AB.noise(x * 0.021 + 13, z * 0.021 + 40) - 1);
    d -= Math.pow(rg, 3.2) * (9 + d * 0.16) * AB.smooth(0.25, 0.6, AB.noise(x * 0.006 + 80, z * 0.006 + 2)) * calm;
    const dc = (x - M.canyon(z)) / 30; d += 38 * Math.exp(-dc * dc) * AB.smooth(70, 230, z);
    d += 30 * Math.exp(-(a * a) / (150 * 150));
    const st = Math.hypot(x, z); d = AB.lerp(Math.max(d, 30), d, AB.smooth(25, 70, st));   // un creux de sable sous le point de départ
    return Math.max(14, d);
  };
  AB.groundY = (x, z) => -AB.depthAt(x, z);

  AB.normalMap = function (size, hf, strength) {
    return AB.canvas(size, size, (g) => {
      const im = g.createImageData(size, size), d = im.data, H = new Float32Array(size * size);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) H[y * size + x] = hf(x / size, y / size);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const l = H[y * size + ((x + size - 1) % size)], r = H[y * size + ((x + 1) % size)], u = H[((y + size - 1) % size) * size + x], b = H[((y + 1) % size) * size + x];
        let nx = (l - r) * strength, ny = (u - b) * strength, nz = 1; const m = Math.hypot(nx, ny, nz), i = (y * size + x) * 4;
        d[i] = (nx / m * 0.5 + 0.5) * 255; d[i + 1] = (ny / m * 0.5 + 0.5) * 255; d[i + 2] = (nz / m * 0.5 + 0.5) * 255; d[i + 3] = 255;
      }
      g.putImageData(im, 0, 0);
    });
  };
  // bruit qui se referme sur lui-même (pour les textures répétées)
  const tile = (u, v, f, o, s) => AB.fbm(s + Math.cos(u * 6.2832) * f + Math.sin(v * 6.2832) * f * 0.6, s * 1.7 + Math.sin(u * 6.2832) * f + Math.cos(v * 6.2832) * f * 0.6, o);

  AB.buildSeabed = function (E, W) {
    const scene = E.scene, M = AB.MAP, G = {}, rnd = AB.rng(909), hi = AB.quality === 'haut';
    const slope = (x, z) => Math.hypot(AB.depthAt(x + 2, z) - AB.depthAt(x - 2, z), AB.depthAt(x, z + 2) - AB.depthAt(x, z - 2)) / 4;

    /* ----- le relief ----- */
    const X0 = -700, X1 = 700, Z0 = -420, Z1 = 900, step = hi ? 5 : 8, nx = Math.round((X1 - X0) / step), nz = Math.round((Z1 - Z0) / step);
    const tg = new T.PlaneGeometry(X1 - X0, Z1 - Z0, nx, nz).rotateX(-Math.PI / 2).translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
    const tp = tg.attributes.position, col = new Float32Array(tp.count * 3), tuv = tg.attributes.uv;
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i), z = tp.getZ(i), d = AB.depthAt(x, z); tp.setY(i, -d); tuv.setXY(i, x / 11, z / 11);
      const sl = AB.smooth(0.35, 0.8, slope(x, z)), k = AB.smooth(40, 150, d), k2 = AB.smooth(150, 270, d), n = AB.fbm(x * 0.05, z * 0.05, 3);
      let r = AB.lerp(0.80, 0.40, k), g = AB.lerp(0.74, 0.40, k), b = AB.lerp(0.60, 0.38, k);
      r = AB.lerp(r, 0.27, k2); g = AB.lerp(g, 0.26, k2); b = AB.lerp(b, 0.28, k2);
      r = AB.lerp(r, 0.25, sl); g = AB.lerp(g, 0.26, sl); b = AB.lerp(b, 0.28, sl);
      const m = 0.8 + 0.4 * n; col[i * 3] = r * m; col[i * 3 + 1] = g * m; col[i * 3 + 2] = b * m;
    }
    tg.setAttribute('color', new T.BufferAttribute(col, 3)); tg.computeVertexNormals();
    const grain = AB.tex(AB.canvas(512, 512, (g, w, h) => {
      const im = g.createImageData(w, h), d = im.data, r4 = AB.rng(3);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const n = tile(x / w, y / h, 2.2, 5, 4), k = 150 + n * 110 + (r4() - 0.5) * 38, i = (y * w + x) * 4;
        d[i] = k; d[i + 1] = k * 0.985; d[i + 2] = k * 0.96; d[i + 3] = 255;
      }
      g.putImageData(im, 0, 0);
    }), { aniso: 8 });
    const relief = AB.tex(AB.normalMap(512, (u, v) => tile(u, v, 1.4, 5, 9) * 1.0 + 0.16 * Math.sin((u * 9 + tile(u, v, 0.8, 2, 21) * 1.5) * 6.2832) + tile(u, v, 5, 3, 30) * 0.25, 4.5), { data: true, aniso: 8 });
    const ground = new T.Mesh(tg, new T.MeshStandardMaterial({ vertexColors: true, map: grain, normalMap: relief, normalScale: new T.Vector2(0.7, 0.7), roughness: 0.95, metalness: 0 }));
    ground.frustumCulled = false; ground.receiveShadow = true; scene.add(ground); G.ground = ground;

    /* ----- semis d'objets en grand nombre ----- */
    const dummy = new T.Object3D(), c3 = new T.Color();
    const inst = (geo, mat, list, colorFn) => {
      const m = new T.InstancedMesh(geo, mat, list.length);
      list.forEach((o, i) => {
        dummy.position.set(o.x, o.y, o.z); dummy.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); dummy.scale.set(o.sx || o.s, o.sy || o.s, o.sz || o.s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
        if (colorFn) { colorFn(o, c3); m.setColorAt(i, c3); }
      });
      m.frustumCulled = false; scene.add(m); return m;
    };
    const scatter = (n, ok) => {
      const out = []; let guard = n * 60;
      while (out.length < n && guard-- > 0) {
        const a = rnd() * 6.2832, r = Math.sqrt(rnd()) * (M.R + 40), x = M.cx + Math.cos(a) * r, z = M.cz + Math.sin(a) * r, d = AB.depthAt(x, z), o = ok(x, z, d);
        if (o) { o.x = x; o.z = z; if (o.y === undefined) o.y = -d; out.push(o); }
      }
      return out;
    };

    /* ----- les rochers ----- */
    const rockGeo = (seed, f) => {
      const g = new T.SphereGeometry(1, 16, 11), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.62 + AB.noise3(x * f + seed, y * f, z * f + seed) * 0.62 + AB.noise3(x * f * 2.6, y * f * 2.6 + seed, z * f * 2.6) * 0.2;
        p.setXYZ(i, x * k, y * k * 0.8, z * k);
      }
      return AB.weld(g);
    };
    const rockMat = new T.MeshStandardMaterial({ color: 0xffffff, map: grain, normalMap: relief, normalScale: new T.Vector2(1.6, 1.6), roughness: 0.92 });
    G.rocks = AB.rochers = [];
    for (let k = 0; k < 2; k++) {
      const list = scatter(hi ? 330 : 170, (x, z, d) => {
        if (Math.hypot(x, z) < 22) return null;
        const big = rnd() < 0.12, s = big ? 5 + rnd() * 9 : 0.7 + rnd() * rnd() * 4.2, n = AB.noise(x * 0.012 + 5, z * 0.012 + k * 9);
        if (n < 0.42 && !big) return null;
        return { s, sy: s * (0.6 + rnd() * 0.9), ry: rnd() * 6.28, rx: rnd() * 0.5, y: -d + s * 0.15, tone: 0.16 + rnd() * 0.18 - AB.smooth(120, 260, d) * 0.07 };
      }).filter((o) => Math.hypot(o.x - M.carcasse[0], o.z - M.carcasse[2]) > 17 + o.s && M.eclats.every((e) => Math.hypot(o.x - e[0], o.z - e[1]) > 2.5 + o.s));      // ni sur le squelette, ni sur un éclat
      const rk = inst(rockGeo(k * 7 + 2, 1.5 + k), rockMat, list, (o, c) => c.setRGB(o.tone, o.tone * 1.02, o.tone * 1.08)); if (rk) rk.receiveShadow = true;
      for (const o of list) if (o.s > 3) G.rocks.push({ x: o.x, y: o.y, z: o.z, r: o.s * 0.85 });
    }

    /* ----- le varech du plateau : de longues lames qui ondulent dans la houle ----- */
    {
      const pos = [], cl = [], idx = [], NS = 12;
      for (let b = 0; b < 3; b++) {
        const base = pos.length / 3, ang = (b / 3) * Math.PI + 0.3, ca = Math.cos(ang), sa = Math.sin(ang), lean = (b - 1) * 0.12;
        for (let i = 0; i <= NS; i++) {
          const h = i / NS, w = (0.05 + 0.42 * Math.pow(Math.sin(Math.PI * Math.pow(h, 0.75)), 0.7)) * (b === 1 ? 1 : 0.7), ru = Math.sin(h * 31 + b * 2) * 0.07;
          for (const sd of [-1, 1]) {
            pos.push(ca * (sd * w) - sa * ru + lean * h, h, sa * (sd * w) + ca * ru + lean * h * 0.6);
            const t = 0.35 + 0.65 * h; cl.push(0.17 * t + 0.10 * h * h, 0.26 * t + 0.14 * h * h, 0.06 * t);
          }
        }
        for (let i = 0; i < NS; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      const kg = new T.BufferGeometry(); kg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); kg.setAttribute('color', new T.Float32BufferAttribute(cl, 3)); kg.setIndex(idx); kg.computeVertexNormals();
      const km = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.5, emissive: 0x2a3608, emissiveIntensity: 0.0 });
      km.onBeforeCompile = (s) => {
        s.vertexShader = 'uniform float fogDensity;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          { float kh = position.y, ph = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.27, sc = length(instanceMatrix[0].xyz);
            transformed.x += (sin(fogDensity * 0.55 + ph + kh * 3.0) * 1.1 + sin(fogDensity * 0.21 + ph * 1.7) * 0.9) * kh * kh / sc;
            transformed.z += (cos(fogDensity * 0.47 + ph * 1.3 + kh * 2.4) * 0.9) * kh * kh / sc; }`);
      };
      const list = scatter(hi ? 900 : 380, (x, z, d) => {
        if (d > 52 || d < 16 || Math.hypot(x, z) < 14) return null;
        if (AB.fbm(x * 0.02 + 3, z * 0.02 + 9, 2) < 0.5 || slope(x, z) > 0.7) return null;
        const h = 6 + rnd() * 13; return { sx: 0.8 + rnd() * 0.8, sy: Math.min(h, d - 4), sz: 0.8 + rnd() * 0.8, ry: rnd() * 6.28 };
      });
      inst(kg, km, list); G.kelp = list;
    }

    /* ----- anémones et éponges : pâles de loin, vives sous les phares ----- */
    {
      const parts = [new T.CylinderGeometry(0.22, 0.3, 0.5, 10, 1).translate(0, 0.25, 0)];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.2832, c = new T.ConeGeometry(0.045, 0.5 + (i % 3) * 0.08, 5).translate(0, 0.25, 0);
        c.rotateZ(-0.75 - (i % 2) * 0.3); c.rotateY(a); c.translate(Math.cos(a) * 0.2, 0.5, -Math.sin(a) * 0.2); parts.push(c);
      }
      const ag = AB.merge(parts.map((g) => (g.index ? g : g.toNonIndexed()))), palette = [[0.95, 0.42, 0.5], [1.0, 0.62, 0.25], [0.92, 0.9, 0.82], [0.75, 0.35, 0.85], [1.0, 0.82, 0.3]];
      const list = scatter(hi ? 520 : 240, (x, z, d) => (d > 22 && d < 200 && AB.noise(x * 0.03 + 50, z * 0.03) > 0.52 ? { s: 0.7 + rnd() * 1.6, ry: rnd() * 6.28, col: palette[(rnd() * palette.length) | 0] } : null));
      inst(ag, new T.MeshStandardMaterial({ roughness: 0.6 }), list, (o, c) => c.setRGB(o.col[0], o.col[1], o.col[2]));
      const sp = [];
      for (let i = 0; i < 4; i++) { const h = 0.8 + i * 0.35, c = new T.CylinderGeometry(0.2 + i * 0.03, 0.12, h, 9, 3, true).translate(0, h / 2, 0); c.rotateZ((i - 1.5) * 0.22); c.translate((i - 1.5) * 0.28, 0, (i % 2) * 0.25); sp.push(c); }
      const list2 = scatter(hi ? 320 : 150, (x, z, d) => (d > 30 && d < 230 && AB.noise(x * 0.025 + 9, z * 0.025 + 70) > 0.55 ? { s: 0.8 + rnd() * 1.8, ry: rnd() * 6.28, col: rnd() < 0.5 ? [0.98, 0.8, 0.22] : [0.95, 0.5, 0.2] } : null));
      inst(AB.merge(sp), new T.MeshStandardMaterial({ roughness: 0.75, side: T.DoubleSide }), list2, (o, c) => c.setRGB(o.col[0], o.col[1], o.col[2]));
    }

    /* ----- les lampes des abysses : des tiges sombres au bout qui luit ----- */
    {
      const list = scatter(hi ? 1500 : 650, (x, z, d) => {
        if (d < 58 || AB.noise(x * 0.018 + 3, z * 0.018 + 33) < 0.38) return null;
        if (z > 215 && z < 425 && Math.abs(x - M.canyon(z)) < 62) return null;          // pas dans l'allée du carillon : là, seule la lumière chaude des cloches
        const h = 0.8 + rnd() * rnd() * 5.5, hue = rnd();
        return { s: 1, h, lean: (rnd() - 0.5) * 0.5, ry: rnd() * 6.28, col: hue < 0.5 ? [0.15, 1.0, 0.95] : hue < 0.8 ? [0.45, 0.4, 1.0] : [0.5, 1.0, 0.35], k: 1.6 + rnd() * 2.6 };
      });
      const stalk = new T.CylinderGeometry(0.03, 0.07, 1, 5).translate(0, 0.5, 0);
      inst(stalk, new T.MeshStandardMaterial({ color: 0x1a2226, roughness: 0.8 }), list.map((o) => ({ x: o.x, y: o.y - 0.1, z: o.z, sx: 1, sy: o.h, sz: 1, rz: o.lean, ry: o.ry })));
      inst(new T.SphereGeometry(0.13, 7, 5), new T.MeshBasicMaterial({ color: 0xffffff }), list.map((o) => {
        const tx = -Math.sin(o.lean) * o.h, ty = Math.cos(o.lean) * o.h;
        return { x: o.x + tx * Math.cos(o.ry), y: o.y - 0.1 + ty, z: o.z - tx * Math.sin(o.ry), sx: 1, sy: 1.25, sz: 1, col: o.col, k: o.k };
      }), (o, c) => c.setRGB(o.col[0] * o.k, o.col[1] * o.k, o.col[2] * o.k));
      G.lamps = list;
    }

    /* ----- les cheminées des abysses : la roche fume, le sommet rougeoie ----- */
    G.vents = [];
    {
      const vx = M.vents[0], vz = M.vents[2], vm = new T.MeshStandardMaterial({ color: 0x23211f, roughness: 0.85, map: grain, normalMap: relief, normalScale: new T.Vector2(2, 2) });
      const fire = new T.MeshBasicMaterial({ color: new T.Color(4.5, 1.3, 0.25) });
      for (let i = 0; i < 6; i++) {
        const a = i * 1.1 + 0.4, r = i === 0 ? 0 : 9 + i * 4.5, x = vx + Math.cos(a) * r, z = vz + Math.sin(a) * r, h = i === 0 ? 19 : 6 + rnd() * 9, y = AB.groundY(x, z) - 1;
        const pts = []; for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(new T.Vector2((1 - t) * (1.9 + h * 0.09) * (0.75 + 0.5 * AB.noise(i * 9 + t * 5, 3)) + 0.5, t * h)); }
        const g = new T.LatheGeometry(pts, 14), p = g.attributes.position;
        for (let k = 0; k < p.count; k++) { const n = 0.85 + 0.3 * AB.noise3(p.getX(k) * 0.9 + i, p.getY(k) * 0.6, p.getZ(k) * 0.9); p.setX(k, p.getX(k) * n); p.setZ(k, p.getZ(k) * n); }
        const m = new T.Mesh(AB.weld(g), vm); m.position.set(x, y, z); scene.add(m);
        const f = new T.Mesh(new T.CylinderGeometry(0.75, 1.0, 1.2, 10), fire); f.position.set(x, y + h - 0.5, z); scene.add(f);
        G.vents.push({ x, y: y + h, z, h, r: 2.2 + h * 0.09 });
      }
      // la fumée : des volutes sombres qui montent
      const NV = G.vents.length * 46, sd = new Float32Array(NV * 4);
      for (let i = 0; i < NV; i++) { const v = G.vents[i % G.vents.length]; sd[i * 4] = v.x; sd[i * 4 + 1] = v.y; sd[i * 4 + 2] = v.z; sd[i * 4 + 3] = rnd(); }
      const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sd, 4));
      const smoke = new T.Points(sg, new T.ShaderMaterial({
        uniforms: { uTime: AB.U.uTime, uPx: AB.U.uPx, uLampPos: AB.U.uLampPos, uLampDir: AB.U.uLampDir, uLampOn: AB.U.uLampOn }, transparent: true, depthWrite: false, fog: false,
        vertexShader: `uniform float uTime, uPx, uLampOn; uniform vec3 uLampPos, uLampDir; varying float vA; varying float vL;
          void main(){ float s = fract(position.x * 7.31 + position.z * 3.17 + float(gl_VertexID) * 0.618);
            float life = fract(s + uTime * 0.07), up = life * 26.0;
            vec3 p = position + vec3(sin(up * 0.3 + s * 40.0) * (0.3 + life * 2.6), up, cos(up * 0.27 + s * 31.0) * (0.3 + life * 2.6));
            vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; float dist = max(-mv.z, 0.5);
            gl_PointSize = clamp(uPx * (0.5 + life * 3.2) / dist, 1.0, 220.0);
            vec3 L = p - uLampPos; float dl = length(L); vL = uLampOn * smoothstep(0.75, 0.95, dot(L / max(dl, 0.01), uLampDir)) / (1.0 + dl * 0.1);
            vA = (1.0 - life) * smoothstep(0.0, 0.08, life) * exp(-dist * 0.02) * 0.5; }`,
        fragmentShader: 'varying float vA; varying float vL; void main(){ float r = length(gl_PointCoord - 0.5); float a = (1.0 - smoothstep(0.1, 0.5, r)) * vA; gl_FragColor = vec4(vec3(0.02, 0.02, 0.025) + vec3(0.5, 0.48, 0.45) * vL, a); }',
      }));
      smoke.frustumCulled = false; smoke.renderOrder = 5; scene.add(smoke);
      G.ventLight = new T.PointLight(0xff5a1e, 0, 75, 1.2); scene.add(G.ventLight);
    }

    /* ----- le squelette de baleine, posé sur la plaine ----- */
    {
      const parts = [], bx = M.carcasse[0], bz = M.carcasse[2];
      for (let i = 0; i < 26; i++) { const v = new T.CylinderGeometry(0.32 - i * 0.008, 0.32 - i * 0.008, 0.5, 8).rotateZ(Math.PI / 2); v.translate(5 - i * 0.62, 0.55 + Math.sin(i * 0.25) * 0.15, 0); parts.push(v); }
      for (let i = 0; i < 12; i++) for (const sd of [1, -1]) {
        const r = 1.9 - Math.abs(i - 4) * 0.12, rib = new T.TorusGeometry(r, 0.085, 6, 16, Math.PI * 0.85);
        rib.rotateY(Math.PI / 2); rib.rotateX(sd > 0 ? -0.25 : Math.PI + 0.25); rib.translate(4.2 - i * 0.6, 0.55, 0); parts.push(rib);
      }
      const skull = new T.SphereGeometry(1, 12, 9); skull.scale(2.6, 0.7, 1.1); skull.translate(7.6, 0.75, 0); parts.push(skull);
      for (const sd of [1, -1]) { const jaw = new T.TorusGeometry(3.6, 0.13, 6, 14, 1.25).rotateX(Math.PI / 2); jaw.rotateY(sd * 0.25 + (sd > 0 ? 0 : 0)); jaw.scale(1, 1, sd * 0.42); jaw.translate(5.2, 0.25, 0); parts.push(jaw); }
      const bones = new T.Mesh(AB.merge(parts.map((g) => { const n = g.index ? g : g; return n; })), new T.MeshStandardMaterial({ color: 0xcfc8b2, roughness: 0.8, side: T.DoubleSide }));
      // posé à plat sur un replat, couché dans le sens de la pente
      const ry = 0.43, hx = Math.cos(ry), hz = -Math.sin(ry); bones.rotation.order = 'YXZ'; bones.rotation.y = ry; bones.rotation.z = Math.atan2(AB.groundY(bx + hx * 9, bz + hz * 9) - AB.groundY(bx - hx * 12, bz - hz * 12), 21);
      bones.position.set(bx, AB.groundY(bx, bz) - 0.1, bz); bones.scale.setScalar(1.25); scene.add(bones); G.bones = bones;
    }

    /* ----- les éclats de l'Étoile tombés à la mer ----- */
    G.eclats = [];
    {
      const halo = AB.tex(AB.canvas(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.25, 'rgba(255,200,90,0.45)'); gr.addColorStop(1, 'rgba(255,170,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }), { clamp: true });
      const eg = new T.OctahedronGeometry(0.55).scale(1, 1.7, 1), em = new T.MeshBasicMaterial({ color: new T.Color(3.4, 2.5, 0.9) });
      const spots = M.eclats;
      spots.forEach((s, i) => {
        const y = AB.groundY(s[0], s[1]) + s[2], m = new T.Mesh(eg, em); m.position.set(s[0], y, s[1]);
        const h = new T.Sprite(new T.SpriteMaterial({ map: halo, depthWrite: false, transparent: true, fog: false, color: new T.Color(2.3, 1.75, 0.55) })); h.scale.setScalar(7);      // posé sur l'eau, pas ajouté : sur le bleu, une lueur dorée additionnée vire au rose m.add(h);
        scene.add(m); G.eclats.push({ m, x: s[0], y, z: s[1], x0: s[0], y0: y, z0: s[1], pris: false, i });
      });
      G.eclatLight = new T.PointLight(0xffc860, 0, 30, 1.5); scene.add(G.eclatLight);
    }

    const tmp = new T.Vector3();
    G.update = function (dt, t, cam) {
      let best = null, bd = 1e9;
      for (const e of G.eclats) { if (e.pris) continue; e.m.rotation.y = t * 0.9 + e.i; e.m.position.y = e.y + Math.sin(t * 1.3 + e.i) * 0.35; const d = tmp.set(e.x, e.y, e.z).distanceTo(cam); if (d < bd) { bd = d; best = e; } }
      if (best && bd < 90) { G.eclatLight.position.copy(best.m.position); G.eclatLight.intensity = 2.2 + Math.sin(t * 3) * 0.3; } else G.eclatLight.intensity = 0;
      let bv = null; bd = 1e9; for (const v of G.vents) { const d = tmp.set(v.x, v.y, v.z).distanceTo(cam); if (d < bd) { bd = d; bv = v; } }
      if (bv && bd < 140) { G.ventLight.position.set(bv.x, bv.y + 0.8, bv.z); G.ventLight.intensity = 9 + Math.sin(t * 7) * 1.0 + Math.sin(t * 13.3) * 0.7; } else G.ventLight.intensity = 0;
    };
    return G;
  };
})();
