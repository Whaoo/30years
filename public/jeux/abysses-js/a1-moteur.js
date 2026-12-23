/* Sous la banquise — 1. le moteur : l'eau, la lumière, l'image finale.
   Tout est original (aucun modèle ni texture repris) : formes et matières sont calculées ici.
   La surface est à y = 0, la profondeur est -y (en mètres). */
(function () {
  'use strict';
  const T = window.THREE;
  const AB = (window.AB = {});
  const Q = (AB.Q = new URLSearchParams(location.search));
  AB.mobile = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 520;
  AB.quality = Q.get('q') || (AB.mobile ? 'bas' : 'haut');

  /* ---------- hasard et bruit (toujours les mêmes : le monde est fixe) ---------- */
  AB.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const h2 = (x, y) => {
    let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const sm = (t) => t * t * (3 - 2 * t);
  AB.noise = function (x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), u = sm(x - xi), v = sm(y - yi);
    const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  AB.fbm = function (x, y, o) {
    let s = 0, a = 0.5, f = 1;
    for (let i = 0; i < (o || 4); i++) { s += a * AB.noise(x * f, y * f); f *= 2.03; a *= 0.5; }
    return s;
  };
  AB.noise3 = function (x, y, z) {
    const zi = Math.floor(z), w = sm(z - zi);
    return AB.noise(x + zi * 37.7, y + zi * 17.3) * (1 - w) + AB.noise(x + (zi + 1) * 37.7, y + (zi + 1) * 17.3) * w;
  };
  AB.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  AB.lerp = (a, b, t) => a + (b - a) * t;
  AB.smooth = (a, b, v) => { const t = AB.clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ---------- le soleil sous l'eau ---------- */
  // direction dans laquelle la lumière descend (soleil bas du pôle, redressé par la réfraction)
  AB.SUN = new T.Vector3(0.5, -1, 0.28).normalize();
  const SL = [AB.SUN.x / -AB.SUN.y, AB.SUN.z / -AB.SUN.y];

  /* ---------- le modèle de l'eau, commun à toutes les matières ---------- */
  AB.GLSL = `
    #define AB_SUN_UP vec3(${(-AB.SUN.x).toFixed(4)}, ${(-AB.SUN.y).toFixed(4)}, ${(-AB.SUN.z).toFixed(4)})
    #define AB_SLOPE vec2(${SL[0].toFixed(4)}, ${SL[1].toFixed(4)})
    // ce qu'il reste de la lumière du jour à la profondeur d : le rouge part d'abord, le bleu en dernier
    vec3 abAbsorb(float d) { return exp(-max(d, 0.0) * vec3(0.11, 0.050, 0.032)); }
    // couleur de l'eau quand on regarde dans la direction dir depuis la hauteur camY
    vec3 abWater(vec3 dir, float camY, float day) {
      float d = max(-camY, 0.0);
      float de = max(d - dir.y * 34.0, 0.0);
      vec3 c = vec3(0.008, 0.21, 0.42) * abAbsorb(de);
      float s = max(dot(dir, AB_SUN_UP), 0.0);
      c += vec3(0.08, 0.36, 0.42) * (pow(s, 5.0) * 0.8 + pow(s, 40.0) * 1.2) * abAbsorb(d * 1.15);
      return c * day;
    }
    // ce que l'eau éteint sur la distance dist
    vec3 abExt(float dist) { return exp(-dist * vec3(0.036, 0.0165, 0.013)); }
    // la lumière chaude des cloches porte un peu plus loin, et reste dorée (parti pris d'image : sinon elle vire au vert en quelques mètres)
    vec3 abExtL(float dist) { return exp(-dist * vec3(0.020, 0.0215, 0.038)); }
    float abCaustic(vec2 uv, float t) {
      vec2 p = mod(uv * 6.2831853, 6.2831853) - 250.0;
      vec2 i = p; float c = 1.0;
      for (int n = 0; n < 4; n++) {
        float tt = t * (1.0 - (3.5 / float(n + 1)));
        i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
        c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / 0.005), p.y / (cos(i.y + tt) / 0.005)));
      }
      c = 1.17 - pow(c / 4.0, 1.4);
      return pow(abs(c), 8.0);
    }
  `;

  /* Les matières de three.js reçoivent ce modèle par leur « brouillard » :
     fogColor = (jour, force des caustiques, libre) et fogDensity = le temps en secondes. */
  const C = T.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogWorld;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\n vFogDepth = -mvPosition.z; vFogWorld = cameraPosition + (mvPosition.xyz * mat3(viewMatrix));\n#endif';
  C.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; uniform float fogDensity; varying float vFogDepth; varying vec3 vFogWorld;\n' + AB.GLSL + `
    vec3 abSun(vec3 wp) {
      float d = -wp.y; float c = 0.0;
      if (d > 0.0 && d < 75.0 && fogColor.y > 0.0) { vec2 q = wp.xz + wp.y * AB_SLOPE; c = (abCaustic(q * 0.23, fogDensity * 0.45) + 0.6 * abCaustic(q * 0.11 + 0.37, fogDensity * 0.33)) * exp(-d / 26.0) * fogColor.y; }
      return abAbsorb(d) * fogColor.x * (0.62 + c * 3.4);
    }
    vec3 abAmb(vec3 wp) { return abAbsorb(-wp.y * 0.9) * fogColor.x; }
    // les lumières du fond (cloches, lanternes) : fogColor.z en donne le nombre ; chacune éclaire sous son abat-jour (axe, cosinus)
    uniform vec4 abLP[16]; uniform vec3 abLC[16]; uniform vec4 abLA[16];
    vec3 abLocal(vec3 wp, vec3 wn) {
      vec3 s = vec3(0.0); int n = int(fogColor.z + 0.5);
      for (int i = 0; i < 16; i++) {
        if (i >= n) break;
        vec3 L = abLP[i].xyz - wp; float d2 = dot(L, L), r2 = abLP[i].w * abLP[i].w;
        if (d2 > r2) continue;
        float d = sqrt(d2); vec3 l = L / max(d, 1e-3);
        float nl = max(dot(wn, l) * 0.82 + 0.18, 0.0), sh = abLA[i].w < -0.5 ? 1.0 : smoothstep(abLA[i].w - 0.25, abLA[i].w + 0.25, dot(-l, abLA[i].xyz)), w = 1.0 - d2 / r2;       // sans abat-jour, la source éclaire partout (abLA.x porte alors sa taille, pas un axe)
        float sr = abLA[i].w < -0.5 ? abLA[i].x : 1.2;                 // une source étendue (guirlande) n'a pas de point brûlant
        s += abLC[i] * abExtL(d) * (nl * sh * w * w / (d2 + sr * sr));
      }
      return s;
    }
  \n#endif`;
  C.fog_fragment = `#ifdef USE_FOG
    { vec3 abV = vFogWorld - cameraPosition; float abD = length(abV);
      if (cameraPosition.y > 0.0) gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.07, 0.10, 0.20) * fogColor.x, 1.0 - exp(-abD * 0.0007));      // caméra sortie de l'eau : une simple brume d'air
      else {
        #ifdef AB_WARM
          vec3 abE = abExtL(abD);            // lampions et braises : leur lumière chaude reste chaude de loin
        #else
          vec3 abE = abExt(abD);
        #endif
        #ifdef AB_ADD
          gl_FragColor.rgb *= abE;           // matière qui s'ajoute (reflets d'une vitre) : l'eau l'éteint, sans y remettre sa couleur
        #else
          gl_FragColor.rgb = gl_FragColor.rgb * abE + abWater(abV / max(abD, 1e-4), cameraPosition.y, fogColor.x) * (1.0 - abE);
        #endif
      } }
  #endif`;
  const rep = (name, a, b) => {
    if (C[name].indexOf(a) < 0) console.error('abysses : morceau de shader introuvable', name, a);
    C[name] = C[name].replace(a, b);
  };
  rep('lights_fragment_begin', 'getDirectionalLightInfo( directionalLight, geometry, directLight );',
    'getDirectionalLightInfo( directionalLight, geometry, directLight );\n#ifdef USE_FOG\n directLight.color *= abSun(vFogWorld);\n#endif');
  rep('lights_fragment_begin', 'irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometry.normal );',
    'irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometry.normal )\n#ifdef USE_FOG\n * abAmb(vFogWorld)\n#endif\n;');
  rep('lights_fragment_begin', 'vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );',
    'vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );\n#ifdef USE_FOG\n irradiance += abLocal(vFogWorld, inverseTransformDirection(geometry.normal, viewMatrix));\n#endif');
  // l'eau éteint aussi la lumière des phares et des lampes : le rouge d'abord ; les phares faiblissent comme le carré de la distance
  rep('lights_fragment_begin', 'getSpotLightInfo( spotLight, geometry, directLight );',
    'getSpotLightInfo( spotLight, geometry, directLight );\n#ifdef USE_FOG\n { float abd = length(spotLight.position - geometry.position); directLight.color *= abExt(abd) / (1.0 + abd * abd * 0.02); }\n#endif');
  rep('lights_fragment_begin', 'getPointLightInfo( pointLight, geometry, directLight );',
    'getPointLightInfo( pointLight, geometry, directLight );\n#ifdef USE_FOG\n directLight.color *= abExt(length(pointLight.position - geometry.position));\n#endif');

  /* ---------- les lumières du fond : jusqu'à 16 à la fois (les plus proches de la caméra), pour toutes les matières et pour l'eau ---------- */
  const NL = 16, LUM = (AB.LUM = { list: [], P: [], C: [], A: [], n: 0, max: AB.quality === 'haut' ? NL : 7 });
  for (let i = 0; i < NL; i++) { LUM.P.push(new T.Vector4()); LUM.C.push(new T.Vector3()); LUM.A.push(new T.Vector4(0, -1, 0, -1)); }
  for (const k in T.ShaderLib) { const u = T.ShaderLib[k].uniforms; if (u && u.fogColor) { u.abLP = { value: LUM.P }; u.abLC = { value: LUM.C }; u.abLA = { value: LUM.A }; } }
  // o = { p: Vector3 (monde), c: [r, v, b] (peut dépasser 1), r: portée en mètres, k: 0 à 1, et soit a: [x, y, z] + cos (axe et demi-angle de l'abat-jour), soit src (taille d'une source qui éclaire partout) }
  LUM.add = function (o) { o.k = o.k === undefined ? 1 : o.k; LUM.list.push(o); return o; };
  LUM.update = function (cam) {
    const L = LUM.list; for (const o of L) o.s = o.k > 0 ? o.p.distanceTo(cam) - o.r : 1e9;
    // une lampe « nv » éclaire les choses sans blanchir l'eau (la lumière de la photo) : toujours la dernière du tableau, que le calcul du halo ne lit pas
    const nv = L.find((o) => o.nv && o.k > 0), max = LUM.max - (nv ? 1 : 0); L.sort((a, b) => (a === nv) - (b === nv) || a.s - b.s); let n = 0;
    const pose = (o) => { LUM.P[n].set(o.p.x, o.p.y, o.p.z, o.r); LUM.C[n].set(o.c[0] * o.k, o.c[1] * o.k, o.c[2] * o.k); if (o.a) LUM.A[n].set(o.a[0], o.a[1], o.a[2], o.cos); else LUM.A[n].set(o.src || 1.2, 0, 0, -1); n++; };
    for (const o of L) { if (o === nv || n >= max || o.s >= 420) break; pose(o); }
    LUM.nv = n; if (nv) pose(nv); LUM.n = n;
  };

  /* ---------- petites aides ---------- */
  AB.canvas = function (w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  AB.tex = function (canvas, o) {
    const t = new T.CanvasTexture(canvas); o = o || {};
    t.encoding = o.data ? T.LinearEncoding : T.sRGBEncoding;
    t.wrapS = t.wrapT = o.clamp ? T.ClampToEdgeWrapping : T.RepeatWrapping;
    if (o.repeat) t.repeat.set(o.repeat[0], o.repeat[1]);
    t.anisotropy = o.aniso || 4; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
    return t;
  };
  // réunit des géométries indexées (position, normal, uv + attributs en plus s'ils sont partout)
  AB.merge = function (list) {
    const names = Object.keys(list[0].attributes).filter((n) => list.every((g) => g.attributes[n]));
    let nv = 0, ni = 0;
    for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const out = new T.BufferGeometry(), idx = new Uint32Array(ni);
    for (const n of names) {
      const sz = list[0].attributes[n].itemSize, arr = new Float32Array(nv * sz); let o = 0;
      for (const g of list) { arr.set(g.attributes[n].array, o); o += g.attributes[n].count * sz; }
      out.setAttribute(n, new T.BufferAttribute(arr, sz));
    }
    let vo = 0, io = 0;
    for (const g of list) {
      const c = g.attributes.position.count;
      if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) idx[io++] = a[i] + vo; } else for (let i = 0; i < c; i++) idx[io++] = i + vo;
      vo += c;
    }
    out.setIndex(new T.BufferAttribute(idx, 1));
    return out;
  };

  /* ---------- le rendu : image en haute dynamique, halo des lumières, tons de film ---------- */
  AB.U = {
    uTime: { value: 0 }, uDay: { value: 1 }, uLampPos: { value: new T.Vector3() }, uLampDir: { value: new T.Vector3(0, 0, -1) },
    uLampOn: { value: 0 }, uPx: { value: 600 },
  };
  AB.engine = function (canvas) {
    const R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
    R.outputEncoding = T.LinearEncoding; R.toneMapping = T.NoToneMapping; R.autoClear = true;
    // ce que reflètent la coque et la bulle du sous-marin : la lumière qui tombe de la surface, l'horizon bleu, le noir du fond
    // (une petite scène rendue une fois ; chaque matière règle sa force selon la profondeur : envMapIntensity)
    if (!AB.env) {
      const es = new T.Scene(), sg = new T.SphereGeometry(10, 32, 20), p = sg.attributes.position, col = new Float32Array(p.count * 3), su = AB.SUN.clone().negate();
      for (let i = 0; i < p.count; i++) {
        const d = new T.Vector3(p.getX(i), p.getY(i), p.getZ(i)).normalize(), up = AB.smooth(-0.15, 1, d.y), s = Math.max(0, d.dot(su));
        const k = 0.012 + 0.30 * Math.pow(up, 1.6) + 1.1 * Math.pow(s, 10) + 0.5 * Math.pow(s, 3) * up;
        col[i * 3] = k * (0.30 + 0.5 * Math.pow(s, 14)); col[i * 3 + 1] = k * 0.82; col[i * 3 + 2] = k;
      }
      sg.setAttribute('color', new T.BufferAttribute(col, 3)); es.add(new T.Mesh(sg, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
      const pg = new T.PMREMGenerator(R); AB.env = pg.fromScene(es, 0.03).texture; pg.dispose(); sg.dispose();
    }
    const scene = new T.Scene();
    scene.fog = new T.FogExp2(0xffffff, 0); scene.fog.color.setRGB(1, 1, 0);
    const camera = new T.PerspectiveCamera(58, 1, 0.3, 1800);
    const hdr = R.capabilities.isWebGL2 && (R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float'));
    const type = hdr ? T.HalfFloatType : T.UnsignedByteType;
    const hi = AB.quality === 'haut';
    R.shadowMap.enabled = hi; R.shadowMap.type = T.PCFShadowMap;       // ombres portées des phares (qualité haute)
    const E = { R, scene, camera, exposure: 1, bloom: 0.55, scale: 1, W: 2, H: 2, hdr, vol: 1, soft: hi ? 1 : 0, spots: [] };

    const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), ocam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), qscene = new T.Scene();
    qscene.add(quad); quad.frustumCulled = false;
    const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const mat = (fs, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, fog: false });
    // deux bruits « en crêtes » qui se raccordent bord à bord (rouge et vert) : la trame des nappes de lumière sous les vagues
    function ridges() {
      const S = 256, d = new Uint8Array(S * S * 4), r = AB.rng(909), lat = (P) => { const a = new Float32Array(P * P); for (let i = 0; i < a.length; i++) a[i] = r(); return (u, v) => { const x = u * P, y = v * P, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), g = (i, j) => a[((j % P + P) % P) * P + ((i % P + P) % P)];
        return (g(x0, y0) * (1 - sx) + g(x0 + 1, y0) * sx) * (1 - sy) + (g(x0, y0 + 1) * (1 - sx) + g(x0 + 1, y0 + 1) * sx) * sy; }; };
      const a1 = lat(8), a2 = lat(19), b1 = lat(11), b2 = lat(23), rg = (n) => { const q = 1 - Math.abs(2 * n - 1); return q * q; };
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S, i = (y * S + x) * 4; d[i] = 255 * rg(a1(u, v) * 0.7 + a2(u, v) * 0.3); d[i + 1] = 255 * rg(b1(u, v) * 0.7 + b2(u, v) * 0.3); d[i + 3] = 255; }
      const t = new T.DataTexture(d, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
    }
    const DEPTH = 'uniform sampler2D tD; uniform float uNear, uFar; float abLin(vec2 uv){ float z = texture2D(tD, uv).x * 2.0 - 1.0; return 2.0 * uNear * uFar / (uFar + uNear - z * (uFar - uNear)); }';
    /* La lumière que l'eau renvoie vers l'œil autour de chaque source : calculée exactement (pas de particules ni d'images plaquées).
       Le long du rayon de chaque pixel, de la caméra jusqu'au premier objet, une source en p éclaire l'eau en 1/d² : la somme a une
       forme fermée (deux arcs tangents). Les cloches n'éclairent que sous leur bord, les phares dans leur cône : on ne garde que
       la partie du rayon qui traverse ce cône. Ce que cache un objet (rayon plus court) disparaît tout seul. */
    const mVol = new T.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false,
      uniforms: { tD: { value: null }, uNear: { value: 0.3 }, uFar: { value: 1400 }, uIP: { value: new T.Matrix4() }, uCW: { value: new T.Matrix4() }, uN: { value: 0 }, uK: { value: 1 },
        abLP: { value: LUM.P }, abLC: { value: LUM.C }, abLA: { value: LUM.A },
        uSP: { value: [new T.Vector3(), new T.Vector3()] }, uSA: { value: [new T.Vector3(0, 0, 1), new T.Vector3(0, 0, 1)] }, uSC: { value: new T.Vector3() },
        tIce: { value: null }, tRid: { value: ridges() }, uIce: { value: new T.Vector4(0, 0, 0, 0) }, uTime: { value: 0 }, uShaft: { value: 0 } },
      vertexShader: 'uniform mat4 uIP, uCW; varying vec2 vUv; varying vec3 vRay; void main(){ vUv = uv; vec4 q = uIP * vec4(position.xy, 1.0, 1.0); vRay = mat3(uCW) * (q.xyz / -q.z); gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: DEPTH + AB.GLSL + `
        uniform mat4 uCW; uniform int uN; uniform float uK; uniform vec4 abLP[16]; uniform vec3 abLC[16]; uniform vec4 abLA[16]; uniform vec3 uSP[2], uSA[2], uSC;
        uniform sampler2D tIce, tRid; uniform vec4 uIce; uniform float uTime, uShaft;
        #define NS ${hi ? 16 : 7}
        // ce que la surface laisse passer au point q : la glace fait de l'ombre, et les vagues concentrent le jour en nappes qui bougent
        float trans(vec2 q) {
          float ice = texture2D(tIce, (q - uIce.xy) * uIce.z + 0.5).r;
          float a = texture2D(tRid, q * 0.021 + uTime * vec2(0.006, 0.004)).r, b = texture2D(tRid, q * 0.047 - uTime * vec2(0.005, 0.009)).g;
          return (1.0 - 0.93 * ice) * (0.03 + 12.0 * a * b);
        }
        varying vec2 vUv; varying vec3 vRay;
        // partie [t0, t1] du rayon co + t d (t de 0 à T) à l'intérieur du cône de sommet 0, d'axe a, de cosinus c (c < -0.5 : pas de cône)
        bool cone(vec3 co, vec3 d, vec3 a, float c, float T, out float t0, out float t1) {
          t0 = 0.0; t1 = T; if (c < -0.5) return T > 0.0;
          float da = dot(d, a), ca = dot(co, a), dc = dot(d, co), cc = dot(co, co), c2 = c * c;
          float A = da * da - c2, B = 2.0 * (da * ca - c2 * dc), C = ca * ca - c2 * cc;
          if (abs(A) < 1e-5) A = 1e-5;
          float disc = B * B - 4.0 * A * C, r1 = 0.0, r2 = 0.0;
          if (disc > 0.0) { float s = sqrt(disc); r1 = (-B - s) / (2.0 * A); r2 = (-B + s) / (2.0 * A); if (r1 > r2) { float x = r1; r1 = r2; r2 = x; } }
          r1 = clamp(r1, 0.0, T); r2 = clamp(r2, 0.0, T); t0 = 1e9; t1 = -1e9; vec3 v;
          v = co + d * (0.5 * r1); if (r1 > 1e-3 && dot(v, a) >= c * length(v)) { t0 = 0.0; t1 = r1; }
          v = co + d * (0.5 * (r1 + r2)); if (r2 - r1 > 1e-3 && dot(v, a) >= c * length(v)) { t0 = min(t0, r1); t1 = max(t1, r2); }
          v = co + d * (0.5 * (r2 + T)); if (T - r2 > 1e-3 && dot(v, a) >= c * length(v)) { t0 = min(t0, r2); t1 = max(t1, T); }
          return t1 > t0;
        }
        // src : taille de la source (adoucit le cœur) ; g : part de lumière renvoyée vers l'avant (0 = dans toutes les directions)
        vec3 halo(vec3 p, vec3 a, float c, float range, vec3 col, vec3 o, vec3 d, float T, float src, float g) {
          bool warm = g <= 0.0;
          vec3 co = o - p; float tc = -dot(co, d), h2 = max(dot(co, co) - tc * tc, 0.0);
          if (h2 > range * range || tc < -range) return vec3(0.0);
          float t0, t1; if (!cone(co, d, a, c, min(T, tc + range), t0, t1)) return vec3(0.0);
          t0 = max(t0, tc - range); if (t1 <= t0) return vec3(0.0);
          float h = sqrt(h2 + src * src), I = (atan((t1 - tc) / h) - atan((t0 - tc) / h)) / h;
          float tm = clamp(tc, t0, t1), rm = sqrt(h2 + (tm - tc) * (tm - tc)), w = 1.0 - h2 / (range * range), ph = 1.0;
          if (g > 0.0) { float cs = dot(normalize(co + d * tm + vec3(1e-3, 2e-3, 1e-3)), -d); ph = pow((1.0 + g * g) / (1.0 + g * g - 2.0 * g * cs), 1.5); }
          return col * (warm ? abExtL(rm + tm) : abExt(rm + tm)) * (I * w * w * ph);
        }
        void main(){
          float lin = abLin(vUv), len = length(vRay), T = lin * len; vec3 d = vRay / len, o = uCW[3].xyz, s = vec3(0.0);
          if (o.y < 0.5) {
            for (int i = 0; i < 16; i++) { if (i >= uN) break; s += halo(abLP[i].xyz, abLA[i].xyz, abLA[i].w, abLP[i].w, abLC[i], o, d, T, abLA[i].w < -0.5 ? abLA[i].x : 1.0 + abLP[i].w * 0.03, 0.0); }
            s *= 0.0013;
            if (uSC.x + uSC.y + uSC.z > 0.0) for (int i = 0; i < 2; i++) {      // les phares : un cœur étroit et une nappe plus large
              s += halo(uSP[i], uSA[i], 0.955, 75.0, uSC, o, d, T, 1.3, 0.42) * 0.0030 + halo(uSP[i], uSA[i], 0.86, 60.0, uSC, o, d, T, 1.9, 0.42) * 0.0012;
            }
          }
          // Les rayons du jour. Chaque point de l'eau reçoit la lumière entrée par la surface au-dessus de lui, dans l'axe du soleil :
          // on avance le long du regard dans la tranche d'eau éclairée (0 à −78 m) et on additionne. Les rayons naissent donc tout seuls
          // entre les plaques et sous les vagues, s'inclinent comme le soleil et s'éteignent avec la profondeur.
          if (uShaft > 0.0 && o.y < 0.5) {
            float tA = 0.0, tB = min(T, 110.0);
            if (d.y > 1e-3) { tB = min(tB, -o.y / d.y); tA = max(tA, (-78.0 - o.y) / d.y); }
            else if (d.y < -1e-3) tB = min(tB, (-78.0 - o.y) / d.y);
            else if (o.y < -78.0) tB = 0.0;
            if (tB > tA + 0.01) {
              float dt = (tB - tA) / float(NS), jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), kd = 0.9 / AB_SUN_UP.y;
              vec3 p = o + d * (tA + jit * dt), ab = abAbsorb(max(-p.y, 0.0) * kd) * abExt(tA + jit * dt), st = exp(-dt * (vec3(0.036, 0.0165, 0.013) - vec3(0.11, 0.050, 0.032) * d.y * kd)), acc = vec3(0.0);
              vec2 sl = AB_SUN_UP.xz / AB_SUN_UP.y;
              for (int i = 0; i < NS; i++) { acc += ab * trans(p.xz + sl * max(-p.y, 0.0)); p += d * dt; ab *= st; }
              float cs = max(dot(d, AB_SUN_UP), 0.0);
              s += vec3(0.40, 0.86, 0.96) * acc * (dt * uShaft * 0.0058 * (0.4 + 0.6 * cs * cs + 2.2 * pow(cs, 8.0)));
            }
          }
          gl_FragColor = vec4(s * uK, lin);          // la profondeur est gardée à côté : elle sert à remonter proprement en pleine définition
        }` });
    // la lumière de l'eau est lissée avec ses voisins de même profondeur : le tirage au sort des pas du calcul ne se voit plus
    const mVolB = mat(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
      void main(){ vec4 c = texture2D(t, vUv); vec3 s = c.rgb; float w = 1.0;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { if (i == 0 && j == 0) continue;
          vec4 q = texture2D(t, vUv + vec2(float(i), float(j)) * px); float k = 1.0 / (1.0 + abs(q.a - c.a) * 4.0 / (0.05 * c.a + 0.2)); s += q.rgb * k; w += k; }
        gl_FragColor = vec4(s / w, c.a); }`, { t: { value: null }, px: { value: new T.Vector2() } });
    const mSoft = mat(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
      void main(){ vec3 c = texture2D(t, vUv).rgb * 0.25; vec2 a = px * 1.6, b = px * 3.2;
        c += (texture2D(t, vUv + vec2(a.x, a.y)).rgb + texture2D(t, vUv + vec2(-a.x, a.y)).rgb + texture2D(t, vUv + vec2(a.x, -a.y)).rgb + texture2D(t, vUv - a).rgb) * 0.125;
        c += (texture2D(t, vUv + vec2(b.x, 0.0)).rgb + texture2D(t, vUv - vec2(b.x, 0.0)).rgb + texture2D(t, vUv + vec2(0.0, b.y)).rgb + texture2D(t, vUv - vec2(0.0, b.y)).rgb) * 0.0625;
        gl_FragColor = vec4(c, 1.0); }`, { t: { value: null }, px: { value: new T.Vector2() } });
    const mBright = mat(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
      void main(){ vec3 c = (texture2D(t, vUv + px * vec2(-1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(-1.0, 1.0)).rgb + texture2D(t, vUv + px).rgb) * 0.25;
        float b = max(c.r, max(c.g, c.b)); float k = clamp((b - 0.8) / 1.4, 0.0, 1.0);
        gl_FragColor = vec4(min(c * k * k * (3.0 - 2.0 * k), vec3(24.0)), 1.0); }`, { t: { value: null }, px: { value: new T.Vector2() } });
    const mDown = mat(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
      void main(){ gl_FragColor = vec4((texture2D(t, vUv + px * vec2(-1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(-1.0, 1.0)).rgb + texture2D(t, vUv + px).rgb) * 0.25, 1.0); }`, { t: { value: null }, px: { value: new T.Vector2() } });
    const mUp = mat(`uniform sampler2D t, a; uniform vec2 px; varying vec2 vUv;
      void main(){ vec3 s = texture2D(t, vUv).rgb * 4.0;
        s += (texture2D(t, vUv + px * vec2(1.0, 0.0)).rgb + texture2D(t, vUv - px * vec2(1.0, 0.0)).rgb + texture2D(t, vUv + px * vec2(0.0, 1.0)).rgb + texture2D(t, vUv - px * vec2(0.0, 1.0)).rgb) * 2.0;
        s += texture2D(t, vUv + px).rgb + texture2D(t, vUv - px).rgb + texture2D(t, vUv + px * vec2(1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(-1.0, 1.0)).rgb;
        gl_FragColor = vec4(s / 16.0 + texture2D(a, vUv).rgb, 1.0); }`, { t: { value: null }, a: { value: null }, px: { value: new T.Vector2() } });
    const mFinal = mat(DEPTH + `uniform sampler2D t, b, v, sf; uniform float exposure, bloom, time, dark, soft; uniform vec2 vsz; varying vec2 vUv;
      // la lumière de l'eau est calculée en demi-définition : chaque pixel reprend celle de ses voisins qui sont à la même profondeur (pas de frange autour des silhouettes)
      vec3 volUp(vec2 uv, float dz) {
        vec2 p = uv * vsz - 0.5, f = fract(p), q = (floor(p) + 0.5) / vsz, e = 1.0 / vsz;
        vec4 a = texture2D(v, q), b2 = texture2D(v, q + vec2(e.x, 0.0)), c = texture2D(v, q + vec2(0.0, e.y)), d = texture2D(v, q + e);
        vec4 w = vec4((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y) + 0.02;
        w /= 0.03 * dz + abs(vec4(a.a, b2.a, c.a, d.a) - dz) + 0.01;
        return (a.rgb * w.x + b2.rgb * w.y + c.rgb * w.z + d.rgb * w.w) / (w.x + w.y + w.z + w.w);
      }
      vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 d = vUv - 0.5; float r2 = dot(d, d);
        // très légère aberration du hublot vers les bords
        vec3 c = vec3(texture2D(t, clamp(vUv - d * r2 * 0.012, 0.002, 0.998)).r, texture2D(t, vUv).g, texture2D(t, clamp(vUv + d * r2 * 0.012, 0.002, 0.998)).b);
        // l'eau trouble le lointain : plus c'est loin, plus l'image est douce (seul le premier plan reste net)
        float dz = abLin(vUv);
        if (soft > 0.0) c = mix(c, texture2D(sf, vUv).rgb, soft * smoothstep(14.0, 120.0, dz) * 0.9);
        c += volUp(vUv, dz);
        c += texture2D(b, vUv).rgb * bloom;
        c *= exposure * (1.0 - r2 * (0.85 + dark * 0.5));
        c = aces(c);
        c = pow(c, vec3(1.0 / 2.2));
        c = mix(c, c * c * (3.0 - 2.0 * c), 0.25);
        // les couleurs : les teintes pâles s'avivent, les ombres tirent vers le bleu canard, les lumières vers l'or
        float lu = dot(c, vec3(0.299, 0.587, 0.114)), sa = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
        c = mix(vec3(lu), c, 1.0 + 0.22 * (1.0 - sa));
        c += vec3(-0.010, 0.006, 0.016) * (1.0 - smoothstep(0.0, 0.45, lu)) + vec3(0.026, 0.012, -0.016) * smoothstep(0.55, 1.0, lu);
        c = clamp(c, 0.0, 1.0);
        c += (hash(vUv * 917.0 + time) - 0.5) * 0.018;
        gl_FragColor = vec4(c, 1.0); }`, { t: { value: null }, b: { value: null }, v: { value: null }, sf: { value: null }, tD: { value: null }, uNear: { value: 0.3 }, uFar: { value: 1400 }, soft: { value: 0 }, vsz: { value: new T.Vector2(2, 2) }, exposure: { value: 1 }, bloom: { value: 0.5 }, time: { value: 0 }, dark: { value: 0 } });

    let rtScene = null, rtVol = null, rtVol2 = null, rtSoft = null, downs = [], ups = [];
    const mk = (w, h, o) => new T.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), Object.assign({ type, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false }, o || {}));
    E.resize = function (w, h, pr) {
      const s = E.scale * (pr || 1); E.W = Math.max(2, Math.round(w * s)); E.H = Math.max(2, Math.round(h * s));
      R.setPixelRatio(1); R.setSize(w * (pr || 1), h * (pr || 1), false);
      [rtScene, rtVol, rtVol2, rtSoft].concat(downs, ups).forEach((r) => r && r.dispose()); if (rtScene && rtScene.depthTexture) rtScene.depthTexture.dispose();
      rtScene = mk(E.W, E.H, { depthBuffer: true, samples: hi && hdr ? 4 : 0, depthTexture: R.capabilities.isWebGL2 ? new T.DepthTexture(E.W, E.H) : undefined });
      if (rtScene.depthTexture) { rtScene.depthTexture.minFilter = rtScene.depthTexture.magFilter = T.NearestFilter; }
      const vs = hi ? 2 : 3; rtVol = mk(E.W / vs, E.H / vs); rtVol2 = mk(E.W / vs, E.H / vs); rtSoft = hi ? mk(E.W / 2, E.H / 2) : null;
      downs = []; ups = [];
      let bw = E.W / 2, bh = E.H / 2;
      for (let i = 0; i < 5; i++) { downs.push(mk(bw, bh)); if (i < 4) ups.push(mk(bw, bh)); bw /= 2; bh /= 2; }
      camera.aspect = w / h; camera.updateProjectionMatrix();
      AB.U.uPx.value = E.H * 0.9 / Math.tan((camera.fov * Math.PI) / 360) / 2;
    };
    const pass = (m, target) => { quad.material = m; R.setRenderTarget(target); R.render(qscene, ocam); };
    E.render = function () {
      LUM.update(camera.position); scene.fog.color.b = LUM.n;
      R.setRenderTarget(rtScene); R.render(scene, camera);
      const dT = rtScene.depthTexture;
      if (dT) {
        const u = mVol.uniforms; u.tD.value = dT; u.uNear.value = camera.near; u.uFar.value = camera.far; u.uIP.value.copy(camera.projectionMatrixInverse); u.uCW.value.copy(camera.matrixWorld); u.uN.value = LUM.nv; u.uK.value = E.vol;
        u.uSC.value.set(0, 0, 0);
        if (E.ice) { u.tIce.value = E.ice.tex; u.uIce.value.set(E.ice.cx, E.ice.cz, E.ice.k, 0); u.uTime.value = AB.U.uTime.value; const cd = -camera.position.y; u.uShaft.value = cd < -0.4 ? 0 : (E.shaft === undefined ? 1 : E.shaft) * AB.U.uDay.value * (1 - AB.smooth(70, 125, cd)); }
        for (let i = 0; i < 2 && i < E.spots.length; i++) { const sp = E.spots[i]; sp.getWorldPosition(u.uSP.value[i]); sp.target.getWorldPosition(u.uSA.value[i]).sub(u.uSP.value[i]).normalize(); if (i === 0) u.uSC.value.set(0.91, 0.96, 1.0).multiplyScalar(sp.intensity * 26 * (E.spotK || 1)); }
        pass(mVol, rtVol); mVolB.uniforms.t.value = rtVol.texture; mVolB.uniforms.px.value.set(1 / rtVol.width, 1 / rtVol.height); pass(mVolB, rtVol2);
        if (rtSoft) { mSoft.uniforms.t.value = rtScene.texture; mSoft.uniforms.px.value.set(1 / rtSoft.width, 1 / rtSoft.height); pass(mSoft, rtSoft); }
      }
      mBright.uniforms.t.value = rtScene.texture; mBright.uniforms.px.value.set(0.5 / downs[0].width, 0.5 / downs[0].height); pass(mBright, downs[0]);
      for (let i = 1; i < downs.length; i++) { mDown.uniforms.t.value = downs[i - 1].texture; mDown.uniforms.px.value.set(0.5 / downs[i].width, 0.5 / downs[i].height); pass(mDown, downs[i]); }
      let prev = downs[downs.length - 1];
      for (let i = ups.length - 1; i >= 0; i--) { mUp.uniforms.t.value = prev.texture; mUp.uniforms.a.value = downs[i].texture; mUp.uniforms.px.value.set(1 / prev.width, 1 / prev.height); pass(mUp, ups[i]); prev = ups[i]; }
      mFinal.uniforms.t.value = rtScene.texture; mFinal.uniforms.b.value = prev.texture; mFinal.uniforms.v.value = dT ? rtVol2.texture : null; mFinal.uniforms.sf.value = rtSoft ? rtSoft.texture : null;
      mFinal.uniforms.vsz.value.set(rtVol.width, rtVol.height); mFinal.uniforms.tD.value = dT || null; mFinal.uniforms.uNear.value = camera.near; mFinal.uniforms.uFar.value = camera.far; mFinal.uniforms.soft.value = dT && rtSoft ? E.soft : 0;
      mFinal.uniforms.exposure.value = E.exposure; mFinal.uniforms.bloom.value = E.bloom; mFinal.uniforms.time.value = AB.U.uTime.value % 10; mFinal.uniforms.dark.value = E.dark || 0;
      pass(mFinal, null);
    };
    return E;
  };
})();
