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
  \n#endif`;
  C.fog_fragment = `#ifdef USE_FOG
    { vec3 abV = vFogWorld - cameraPosition; float abD = length(abV);
      if (cameraPosition.y > 0.0) gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.07, 0.10, 0.20) * fogColor.x, 1.0 - exp(-abD * 0.0007));      // caméra sortie de l'eau : une simple brume d'air
      else { vec3 abE = abExt(abD); gl_FragColor.rgb = gl_FragColor.rgb * abE + abWater(abV / max(abD, 1e-4), cameraPosition.y, fogColor.x) * (1.0 - abE); } }
  #endif`;
  const rep = (name, a, b) => {
    if (C[name].indexOf(a) < 0) console.error('abysses : morceau de shader introuvable', name, a);
    C[name] = C[name].replace(a, b);
  };
  rep('lights_fragment_begin', 'getDirectionalLightInfo( directionalLight, geometry, directLight );',
    'getDirectionalLightInfo( directionalLight, geometry, directLight );\n#ifdef USE_FOG\n directLight.color *= abSun(vFogWorld);\n#endif');
  rep('lights_fragment_begin', 'irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometry.normal );',
    'irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometry.normal )\n#ifdef USE_FOG\n * abAmb(vFogWorld)\n#endif\n;');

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
    const scene = new T.Scene();
    scene.fog = new T.FogExp2(0xffffff, 0); scene.fog.color.setRGB(1, 1, 0);
    const camera = new T.PerspectiveCamera(58, 1, 0.3, 1400);
    const hdr = R.capabilities.isWebGL2 && (R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float'));
    const type = hdr ? T.HalfFloatType : T.UnsignedByteType;
    const E = { R, scene, camera, exposure: 1, bloom: 0.55, scale: 1, W: 2, H: 2, hdr };

    const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), ocam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), qscene = new T.Scene();
    qscene.add(quad); quad.frustumCulled = false;
    const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const mat = (fs, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, fog: false });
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
    const mFinal = mat(`uniform sampler2D t, b; uniform float exposure, bloom, time, dark; varying vec2 vUv;
      vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 d = vUv - 0.5; float r2 = dot(d, d);
        // très légère aberration du hublot vers les bords
        vec3 c = vec3(texture2D(t, clamp(vUv - d * r2 * 0.012, 0.002, 0.998)).r, texture2D(t, vUv).g, texture2D(t, clamp(vUv + d * r2 * 0.012, 0.002, 0.998)).b);
        c += texture2D(b, vUv).rgb * bloom;
        c *= exposure * (1.0 - r2 * (0.85 + dark * 0.5));
        c = aces(c);
        c = pow(c, vec3(1.0 / 2.2));
        c = mix(c, c * c * (3.0 - 2.0 * c), 0.25);
        c += (hash(vUv * 917.0 + time) - 0.5) * 0.018;
        gl_FragColor = vec4(c, 1.0); }`, { t: { value: null }, b: { value: null }, exposure: { value: 1 }, bloom: { value: 0.5 }, time: { value: 0 }, dark: { value: 0 } });

    let rtScene = null, downs = [], ups = [];
    const mk = (w, h, o) => new T.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), Object.assign({ type, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false }, o || {}));
    E.resize = function (w, h, pr) {
      const s = E.scale * (pr || 1); E.W = Math.max(2, Math.round(w * s)); E.H = Math.max(2, Math.round(h * s));
      R.setPixelRatio(1); R.setSize(w * (pr || 1), h * (pr || 1), false);
      [rtScene].concat(downs, ups).forEach((r) => r && r.dispose());
      rtScene = mk(E.W, E.H, { depthBuffer: true, samples: AB.quality === 'haut' && hdr ? 4 : 0 });
      downs = []; ups = [];
      let bw = E.W / 2, bh = E.H / 2;
      for (let i = 0; i < 5; i++) { downs.push(mk(bw, bh)); if (i < 4) ups.push(mk(bw, bh)); bw /= 2; bh /= 2; }
      camera.aspect = w / h; camera.updateProjectionMatrix();
      AB.U.uPx.value = E.H * 0.9 / Math.tan((camera.fov * Math.PI) / 360) / 2;
    };
    const pass = (m, target) => { quad.material = m; R.setRenderTarget(target); R.render(qscene, ocam); };
    E.render = function () {
      R.setRenderTarget(rtScene); R.render(scene, camera);
      mBright.uniforms.t.value = rtScene.texture; mBright.uniforms.px.value.set(0.5 / downs[0].width, 0.5 / downs[0].height); pass(mBright, downs[0]);
      for (let i = 1; i < downs.length; i++) { mDown.uniforms.t.value = downs[i - 1].texture; mDown.uniforms.px.value.set(0.5 / downs[i].width, 0.5 / downs[i].height); pass(mDown, downs[i]); }
      let prev = downs[downs.length - 1];
      for (let i = ups.length - 1; i >= 0; i--) { mUp.uniforms.t.value = prev.texture; mUp.uniforms.a.value = downs[i].texture; mUp.uniforms.px.value.set(1 / prev.width, 1 / prev.height); pass(mUp, ups[i]); prev = ups[i]; }
      mFinal.uniforms.t.value = rtScene.texture; mFinal.uniforms.b.value = prev.texture;
      mFinal.uniforms.exposure.value = E.exposure; mFinal.uniforms.bloom.value = E.bloom; mFinal.uniforms.time.value = AB.U.uTime.value % 10; mFinal.uniforms.dark.value = E.dark || 0;
      pass(mFinal, null);
    };
    return E;
  };
})();
