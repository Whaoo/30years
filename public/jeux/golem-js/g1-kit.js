// La nuit du Golem · le kit 3D, repris du film du 25 (v1) : bruits, ciel d'aurore, neige, glace, sapins, manchots,
// et le Golem lui-même. Copié de tools/film/finale/plans/film/kit.js et plans.js (branche film-pc), sans la chaîne d'image du film.
// Globales partagées avec les autres scripts de la page : T, R (rendu), scene, cam.
const T = THREE;
// un reflet peut valoir mille fois le blanc sur un seul pixel : le halo en ferait un carré ; on plafonne toutes les matières
T.ShaderChunk.dithering_fragment += '\ngl_FragColor.rgb = min(gl_FragColor.rgb, vec3(7.));\n';
const lerp = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const h2 = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return lerp(lerp(h2(xi, yi), h2(xi + 1, yi), u), lerp(h2(xi, yi + 1), h2(xi + 1, yi + 1), u), v); };
const fbm = (x, y, o = 4) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * vn(x, y); x *= 2.03; y *= 2.03; a *= 0.5; } return s; };
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const col = (r, g, b) => new T.Color(r, g, b);
// le rendu : créé par la page (g4-jeu.js choisit la qualité avant), ici seulement déclaré
const R = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: /[?&](film|capture)/.test(location.search) });
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping; R.outputEncoding = T.LinearEncoding;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(46, innerWidth / innerHeight, 0.1, 9000);
const look = (px, py, pz, tx, ty, tz, fov) => { cam.position.set(px, py, pz); cam.up.set(0, 1, 0); cam.lookAt(tx, ty, tz); if (fov) cam.fov = fov; };
const sq = (a, k = 6) => 1 / Math.pow(Math.pow(Math.abs(Math.sin(a)), k) + Math.pow(Math.abs(Math.cos(a)), k), 1 / k);


// ---------- textures calculées
function nmap(n, hf, k, rx = 1, ry = 1) { const d = new Uint8Array(n * n * 4), hh = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) hh[y * n + x] = hf(x / n, y / n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = (hh[y * n + (x + 1) % n] - hh[y * n + (x + n - 1) % n]) * k, dy = (hh[((y + 1) % n) * n + x] - hh[((y + n - 1) % n) * n + x]) * k, l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4; d[i] = (-dx / l * 0.5 + 0.5) * 255; d[i + 1] = (-dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255; }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; }
const tile = (f) => (x, y) => { const a = f(x, y), b = f(x - 1, y), c = f(x, y - 1), d = f(x - 1, y - 1); return lerp(lerp(a, b, x), lerp(c, d, x), y); };
function glowTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.55)'); gr.addColorStop(0.45, 'rgba(255,255,255,.13)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); }
const GLOW = glowTex();
let SOFT = null;
function softGlow(color, size, power = 1) { if (!SOFT) { const n = 256, d = new Uint16Array(n * n * 4), hf = T.DataUtils.toHalfFloat; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2), v = Math.pow(Math.max(0, 1 - r), 2) / (1 + 14 * r * r), i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = hf(1); d[i + 3] = hf(v); } SOFT = new T.DataTexture(d, n, n, T.RGBAFormat, T.HalfFloatType); SOFT.magFilter = SOFT.minFilter = T.LinearFilter; SOFT.needsUpdate = true; } const s = glow(color, size, power); s.material.map = SOFT; return s; }
function glow(color, size, power = 1) { const s = new T.Sprite(new T.SpriteMaterial({ map: GLOW, color: col(color.r * power, color.g * power, color.b * power), blending: T.AdditiveBlending, depthWrite: false, fog: true, toneMapped: false })); s.scale.setScalar(size); return s; }

// ---------- le ciel : heure bleue polaire, étoiles, aurore (au = force de l'aurore, braise = lueur à l'horizon nord)
function makeSky(o = {}) { const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, au: { value: o.au ?? 1 }, braise: { value: o.braise ?? 1 }, lum: { value: o.lum ?? 1 }, hor: { value: o.hor || col(0.05, 0.105, 0.19) } }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec3 d; uniform float t, au, braise, lum; uniform vec3 hor;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fb(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * n(p); p *= 2.03; a *= .5; } return s; }
  void main(){ vec3 v = normalize(d); float y = max(v.y, 0.);
    vec3 c = mix(hor, vec3(.004, .008, .022), pow(y, .42));
    c += braise * vec3(.2, .085, .035) * exp(-y * 8.) * (0.4 + 0.6 * smoothstep(-.2, .9, -v.z));
    vec2 sp = v.xz / (abs(v.y) + .35) * 240.; vec2 ci = floor(sp); float st = h(ci);
    float r = length(fract(sp) - .5 - (vec2(h(ci + 3.), h(ci + 7.)) - .5) * .6); c += smoothstep(.11, .0, r) * step(.955, st) * (0.6 + 2.4 * h(ci + 11.)) * smoothstep(.02, .3, y) * vec3(.9, .95, 1.);
    vec2 a = v.xz / (y + .22);
    float band = 0.; for (int k = 0; k < 3; k++){ float fk = float(k); float w = a.x * (1.3 + fk * .5) + fb(a * (.8 + fk * .4) + vec2(t * .03, fk * 7.)) * 3.2; band += pow(.5 + .5 * sin(w * 2.1 + fk * 2.), 22.) * (.5 + .5 * fb(a * 3. + fk)); }
    float ray = .25 + .75 * pow(n(vec2(a.x * 34. + fb(a * 2.) * 6., t * .12)), 1.6);
    float aur = band * ray * smoothstep(.04, .32, y) * smoothstep(1., .35, y) * smoothstep(.35, -.75, v.z);
    c += au * aur * mix(vec3(.05, .95, .42), vec3(.32, .2, .9), smoothstep(.25, .8, y)) * 0.42;
    gl_FragColor = vec4(c * lum, 1.); }` });
  const sky = new T.Mesh(new T.SphereGeometry(6000, 48, 24), m); scene.add(sky);
  const pm = new T.PMREMGenerator(R), es = new T.Scene(); es.add(new T.Mesh(sky.geometry, m)); scene.environment = pm.fromScene(es, 0.03).texture; return m; }

// ---------- matières
const SNOW_N = nmap(256, tile((x, y) => fbm(x * 7, y * 7, 5) + 0.25 * fbm(x * 40, y * 40, 2)), 5, 1, 1);
const ICE_N = nmap(256, tile((x, y) => 0.6 * fbm(x * 3, y * 3, 3) + 0.4 * Math.pow(Math.abs(Math.sin((x * 9 + fbm(x * 4, y * 4) * 2) * 3.14)), 24)), 1.6, 1, 1);
function snowMat(rep = 30, o = {}) { const n = SNOW_N.clone(); n.needsUpdate = true; n.repeat.set(rep, rep); return new T.MeshStandardMaterial({ color: o.color || col(0.78, 0.84, 0.96), roughness: 0.92, metalness: 0, normalMap: n, normalScale: new T.Vector2(0.55, 0.55), envMapIntensity: 0.9, vertexColors: !!o.vc }); }
function iceMat(rep = 8, o = {}) { const n = ICE_N.clone(); n.needsUpdate = true; n.repeat.set(rep, rep); return new T.MeshPhysicalMaterial({ color: o.color || col(0.05, 0.14, 0.24), roughness: o.rough ?? 0.13, metalness: 0, normalMap: n, normalScale: new T.Vector2(0.25, 0.25), envMapIntensity: o.env ?? 2.2, clearcoat: 0.6, clearcoatRoughness: 0.2, vertexColors: !!o.vc }); }
const matte = (c, rough = 0.85, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: rough, metalness: 0, envMapIntensity: 0.6 }, o));

// liseré : un contre-jour bleuté sur les bords de la forme (lit les silhouettes sombres dans la nuit)
function rimmed(m, c = [0.25, 0.42, 0.8], pw = 3.0) { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `gl_FragColor.rgb += vec3(${c.map((v) => v.toFixed(3)).join(',')}) * pow(1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), ${pw.toFixed(1)}) * (0.35 + 0.65 * clamp(normalize(vNormal).y * .5 + .6, 0., 1.));\n#include <dithering_fragment>`); }; return m; }
// ---------- formes lissées
// cr : courbe de Catmull-Rom sur une liste de sections { y, rx, rz, cx, cz } -> n sections régulières
function crSecs(ctrl, n) { const keys = ['y', 'rx', 'rz', 'cx', 'cz'], P = ctrl.map((c) => ({ y: c.y, rx: c.rx, rz: c.rz ?? c.rx, cx: c.cx || 0, cz: c.cz || 0 })), out = [];
  for (let i = 0; i < n; i++) { const u = i / (n - 1) * (P.length - 1), k = Math.min(P.length - 2, Math.floor(u)), f = u - k, p0 = P[Math.max(0, k - 1)], p1 = P[k], p2 = P[k + 1], p3 = P[Math.min(P.length - 1, k + 2)], s = {};
    for (const q of keys) s[q] = 0.5 * ((2 * p1[q]) + (-p0[q] + p2[q]) * f + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * f * f + (-p0[q] + 3 * p1[q] - 3 * p2[q] + p3[q]) * f * f * f);
    s.rx = Math.max(0, s.rx); s.rz = Math.max(0, s.rz); out.push(s); } return out; }
// loft : peau fermée sur des sections elliptiques empilées ; colorFn(a, v, x, y, z) -> [r, g, b] ; l'avant est +z (a = 0)
function loft(ctrl, o = {}) { const n = o.n || 40, M = o.m || 40, S = crSecs(ctrl, n), pos = [], colr = [], idx = [], shape = o.shape || (() => 1);
  for (let i = 0; i < n; i++) for (let j = 0; j < M; j++) { const a = j / M * Math.PI * 2, s = S[i], k = shape(a, i / (n - 1)), x = s.cx + s.rx * Math.sin(a) * k, z = s.cz + s.rz * Math.cos(a) * k; pos.push(x, s.y, z); if (o.color) colr.push(...o.color(a > Math.PI ? a - Math.PI * 2 : a, i / (n - 1), x, s.y, z)); }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c = a + M, d = b + M; idx.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); if (o.color) g.setAttribute('color', new T.Float32BufferAttribute(colr, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
// balayage : un tube lisse le long de points 3D, rayon variable, aplati (flat = rapport d'épaisseur)
function sweep(pts, rad, o = {}) { const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), n = o.n || 32, M = o.m || 14, fr = curve.computeFrenetFrames(n, false), pos = [], idx = [], colr = [];
  for (let i = 0; i <= n; i++) { const u = i / n, p = curve.getPointAt(u), N = fr.normals[i], B = fr.binormals[i], r = rad(u), fl = o.flat ? o.flat(u) : 1;
    for (let j = 0; j < M; j++) { const a = j / M * Math.PI * 2, cx = Math.cos(a) * r, cy = Math.sin(a) * r * fl; pos.push(p.x + N.x * cx + B.x * cy, p.y + N.y * cx + B.y * cy, p.z + N.z * cx + B.z * cy); if (o.color) colr.push(...o.color(u, a)); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c = a + M, d = b + M; idx.push(a, c, b, b, c, d); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); if (o.color) g.setAttribute('color', new T.Float32BufferAttribute(colr, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
function blob(r, detail, amp, freq, seed = 0, sq = [1, 1, 1]) { const g = new T.IcosahedronGeometry(r, detail), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = Math.hypot(x, y, z), k = 1 + amp * (fbm(x / r * freq + seed, y / r * freq + z / r * freq * 1.3 + seed * 2, 3) - 0.5) * 2; p.setXYZ(i, x * k * sq[0], y * k * sq[1], z * k * sq[2]); } const m = T.BufferGeometryUtils ? T.BufferGeometryUtils.mergeVertices(g) : g; m.computeVertexNormals(); return m; }
function weld(g) { // icosaèdre sans index : on soude les sommets pour un lissage continu
  const p = g.attributes.position, map = new Map(), np = [], idx = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e4)).join(','); if (!map.has(k)) { map.set(k, np.length / 3); np.push(p.getX(i), p.getY(i), p.getZ(i)); } idx.push(map.get(k)); }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(np, 3)); o.setIndex(idx); o.computeVertexNormals(); return o; }
function lump(r, detail, amp, freq, seed = 0, sq = [1, 1, 1]) { const g = weld(new T.IcosahedronGeometry(r, detail)), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + amp * (fbm(x / r * freq + seed, y / r * freq + z / r * freq * 1.3 + seed * 2, 3) - 0.5) * 2; p.setXYZ(i, x * k * sq[0], y * k * sq[1], z * k * sq[2]); } g.computeVertexNormals(); return g; }

// ---------- le terrain : une nappe de neige au relief doux
let TER = null;
function groundY(x, z) { const c = TER.size / TER.seg, X = (x + TER.size / 2) / c, Z = (z + TER.size / 2) / c, i = Math.floor(X), j = Math.floor(Z), fx = X - i, fz = Z - j, H_ = (a, b) => TER.hf(a * c - TER.size / 2, b * c - TER.size / 2), hb = H_(i, j + 1), hd = H_(i + 1, j); if (fx + fz < 1) { const ha = H_(i, j); return ha + fx * (hd - ha) + fz * (hb - ha); } const hc = H_(i + 1, j + 1); return hc + (1 - fx) * (hb - hc) + (1 - fz) * (hd - hc); }
function terrain(size, seg, hf, mat) { TER = { size, seg, hf }; const g = new T.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hf(p.getX(i), p.getZ(i))); g.computeVertexNormals(); const m = new T.Mesh(g, mat || snowMat(size / 6)); m.receiveShadow = true; scene.add(m); return m; }

// ---------- Flocon : un vrai manchot d'une seule peau (croupion, ventre, cou, joues, crâne), au plumage peint.
// D'après le pilote de « Sous la banquise » (pilotKit) : dos noir bleuté, ventre blanc qui remonte jusqu'aux joues, bec orange effilé,
// ailerons en nageoire plaqués au corps, pattes palmées ; bonnet turquoise et écharpe moutarde, tricotés.
const NAVY = [0.035, 0.05, 0.085], WHITE = [0.9, 0.92, 0.95], ORANGE = col(0.95, 0.42, 0.06), TEAL = col(0.04, 0.42, 0.42), MUST = col(0.95, 0.6, 0.1);
// sections : [hauteur, demi-largeur, ventre, dos, décalage vers l'avant]
const FSEC = [[0.052, 0.004, 0.004, 0.004, 0], [0.056, 0.09, 0.08, 0.09, 0], [0.085, 0.182, 0.165, 0.165, 0], [0.16, 0.248, 0.23, 0.205, 0.004], [0.27, 0.272, 0.262, 0.218, 0.006], [0.39, 0.264, 0.256, 0.212, 0.004], [0.5, 0.234, 0.224, 0.195, 0],
  [0.59, 0.192, 0.18, 0.172, -0.002], [0.66, 0.152, 0.142, 0.15, 0], [0.715, 0.134, 0.128, 0.136, 0.006], [0.765, 0.141, 0.146, 0.138, 0.014], [0.82, 0.161, 0.172, 0.152, 0.02], [0.875, 0.17, 0.174, 0.163, 0.02], [0.93, 0.163, 0.16, 0.161, 0.014], [0.985, 0.132, 0.126, 0.134, 0.006], [1.02, 0.082, 0.078, 0.084, 0], [1.034, 0.004, 0.004, 0.004, 0]];
const FH = 1.04, crv = (p0, p1, p2, p3, f) => 0.5 * ((2 * p1) + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f);
function fSec(v) { const u = cl(v) * (FSEC.length - 1), k = Math.min(FSEC.length - 2, Math.floor(u)), f = u - k, P = (i) => FSEC[cl(i, 0, FSEC.length - 1)]; return [0, 1, 2, 3, 4].map((q) => crv(P(k - 1)[q], P(k)[q], P(k + 1)[q], P(k + 2)[q], f)); }
// un point de la peau : a = le tour (0 devant, +x à droite de l'image quand il nous regarde), v = du croupion au crâne
function fSkin(a, v) { const s = fSec(v), c = Math.cos(a), b = Math.PI - Math.abs(a), q = Math.exp(-((b / 0.34) ** 2) - (((s[0] - 0.135) / 0.05) ** 2)); // la queue : une petite pointe tirée de la peau
  return [s[1] * Math.sin(a), s[0] - 0.035 * q, s[4] + c * (c > 0 ? s[2] : s[3]) - 0.085 * q]; }
function vAtY(y) { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; fSec(m)[0] < y ? lo = m : hi = m; } return (lo + hi) / 2; }
const grid = (n, m, f, uvf, cf) => { const pos = [], uv = [], colr = [], idx = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const p = f(i / n, j / m); pos.push(...p); uv.push(...(uvf ? uvf(i / n, j / m, p) : [j / m, i / n])); colr.push(...(cf ? cf(i / n, j / m, p) : [1, 1, 1])); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + 1, c = a + m + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(colr, 3)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i <= n; i++) { const a = i * (m + 1), b = a + m, v = [N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)], l = Math.hypot(...v) || 1; N.setXYZ(a, v[0] / l, v[1] / l, v[2] / l); N.setXYZ(b, v[0] / l, v[1] / l, v[2] / l); } return g; };   // la couture ne se voit pas
const mergeG = (list) => { const pos = [], nor = [], colr = [], uv = [], idx = []; let o = 0; for (const g of list) { const p = g.attributes; for (let i = 0; i < p.position.count; i++) { pos.push(p.position.getX(i), p.position.getY(i), p.position.getZ(i)); nor.push(p.normal.getX(i), p.normal.getY(i), p.normal.getZ(i)); p.color ? colr.push(p.color.getX(i), p.color.getY(i), p.color.getZ(i)) : colr.push(1, 1, 1); p.uv ? uv.push(p.uv.getX(i), p.uv.getY(i)) : uv.push(0, 0); } for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + o); o += p.position.count; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(colr, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; };
// petites plumes en écailles, rangs décalés et un peu ondulés
const plume = (u, v, nu, nv) => { const rr = v * nv + 3.2 * fbm(u * nu * 0.16 + 5, v * nv * 0.16 + 9, 2) + 0.35 * Math.cos(u * nu * Math.PI * 2), row = Math.floor(rr), cu = ((u * nu + (row % 2) * 0.5 + 0.5 * h2(row, 3)) % 1 + 1) % 1 - 0.5, cv = rr - row; return Math.pow(cv, 0.6) * (1 - 2.4 * cu * cu); };
function cmap(w, h, f) { const d = new Uint8Array(w * h * 4), e = (x) => Math.round(255 * Math.pow(cl(x), 1 / 2.2)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f((x + 0.5) / w, (y + 0.5) / h), i = (y * w + x) * 4; d[i] = e(c[0]); d[i + 1] = e(c[1]); d[i + 2] = e(c[2]); d[i + 3] = 255; }
  const t = new T.DataTexture(d, w, h); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; }
// la robe : blanc du ventre aux joues, calotte, nuque et dos noirs, une pointe noire vers le bec, l'œil cerné de sombre
const EYE_A = 0.66, EYE_Y = 0.873;
function robe(u, vv) { const y = vv * FH, a = (u - 0.5) * 2 * Math.PI, aa = Math.abs(a), f = plume(u, vv, 104, 74), nz = fbm(u * 26 + 3, vv * 26 + 7, 3) - 0.5;
  let w = lerp(0.55, 1.02, sm(0.07, 0.2, y)); w = lerp(w, 0.86, sm(0.42, 0.62, y)); w = lerp(w, 0.8, sm(0.62, 0.72, y)); w = lerp(w, 1.2, sm(0.74, 0.82, y)); w = lerp(w, 1.05, sm(0.86, 0.91, y));
  const brow = 0.915 - 0.05 * Math.exp(-((a / 0.2) ** 2)) - 0.03 * sm(0.75, 1.15, aa); let e = sm(w + 0.05, w - 0.05, aa + nz * 0.07) * sm(brow + 0.008, brow - 0.008, y + nz * 0.018) * sm(0.05, 0.075, y);
  e *= sm(0.026, 0.037, Math.hypot((aa - EYE_A) * 0.17, y - EYE_Y));
  const cream = 0.16 * sm(0.5, 0.72, y) * sm(0.84, 0.74, y), wh = 0.84 * (0.86 + 0.14 * f) * (0.9 + 0.1 * sm(0.05, 0.3, y)), dk = 0.55 + 0.75 * f + 0.6 * nz;
  return [lerp(0.0115 * dk, wh, e), lerp(0.0145 * dk, wh * (1 - cream * 0.3), e), lerp(0.024 * dk, wh * (0.985 - cream), e)]; }
// la maille : des rangs de V en jersey, 8 x 8 mailles par motif
const vst = (x, y) => { const cx = (x * 8) % 1, cy = (y * 8) % 1, d = Math.abs(Math.abs(cx - 0.5) * 2 - cy); return sm(0.45, 0.08, Math.min(d, 1 - d)) * sm(0, 0.12, Math.min(cx, 1 - cx)); };
let KNIT = null; const KMATS = new Map();
function knitMat(c) { const id = c.getHexString(); if (KMATS.has(id)) return KMATS.get(id); if (!KNIT) KNIT = { map: cmap(256, 256, (x, y) => { const k = 0.34 + 0.66 * vst(x, y); return [k, k, k]; }), nor: nmap(256, vst, 2.6) };
  const m = new T.MeshPhysicalMaterial({ color: c, map: KNIT.map, normalMap: KNIT.nor, normalScale: new T.Vector2(1.2, 1.2), roughness: 1, metalness: 0, sheen: 0.35, sheenRoughness: 0.7, sheenColor: c.clone().lerp(col(1, 1, 1), 0.4), envMapIntensity: 0.55, vertexColors: true, side: T.DoubleSide }); KMATS.set(id, m); return m; }
const STX = 0.021, STY = 0.017;   // taille d'une maille (largeur, hauteur) pour un manchot de hauteur 1
// un tour d'écharpe : une bande plate et souple autour du cou, avec quelques plis (yc = hauteur, tl = dévers, hh = demi-hauteur, th = épaisseur)
function wrapGeo(yc, tl, hh, th, out, seed) { const cir = 2 * Math.PI * (0.15 + out); return grid(28, 128, (b, u) => { const a = (u - 0.5) * 2 * Math.PI, fo = fbm(Math.cos(a) * 2.2 + seed, Math.sin(a) * 2.2 + seed * 3, 3) - 0.5, y0 = yc - tl * Math.cos(a - 0.5) + 0.03 * fo, B = b * 2 * Math.PI, cb = Math.cos(B), sb = Math.sin(B), yy = y0 + hh * Math.sign(sb) * Math.pow(Math.abs(sb), 0.75) * (1 + 0.35 * fo);
    const s = fSec(vAtY(cl(y0, 0.6, 0.76))), r = out + 0.024 * fo + th * cb * (1 - 0.35 * Math.max(0, sb)) - 0.35 * Math.max(0, yy - y0) - 0.02 * Math.pow(Math.abs(sb), 4), c = Math.cos(a); return [(s[1] + r) * Math.sin(a), yy, s[4] + (((c > 0 ? s[2] : s[3])) + r) * c]; }, (b, u) => [u * Math.round(cir / STX / 8), b * Math.round((4 * hh + 2 * th) / STY / 4) / 2 ]); }
// un pan de l'écharpe : une bande tricotée qui tombe sur la peau, rayures claires et franges au bout
function panGeo(a0, len, w, seed) { const y0 = 0.7, parts = [], pt = (l, x, o) => { const y = y0 - l, a = a0 + (x + 0.012 * Math.sin(l * 14 + seed)) / 0.24, p = fSkin(a, vAtY(y)), e = 0.003, p2 = fSkin(a, vAtY(y + e)), q = fSkin(a + e, vAtY(y)), n = new T.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).cross(new T.Vector3(p2[0] - p[0], p2[1] - p[1], p2[2] - p[2])).normalize(), d = o + 0.02 * sm(0.1, 0, l) + 0.006 + 0.004 * Math.sin(l * 26 + seed); return [p[0] + n.x * d, p[1] + n.y * d, p[2] + n.z * d]; };
  const cream = (l) => { const r = len - l; return (r > 0.03 && r < 0.05) || (r > 0.068 && r < 0.088); };
  parts.push(grid(64, 28, (i, j) => { const l = i * len, B = -j * 2 * Math.PI, cb = Math.cos(B), sb = Math.sin(B); return pt(l, w / 2 * Math.sign(cb) * Math.pow(Math.abs(cb), 0.5) * (0.92 + 0.08 * i), 0.009 * Math.sign(sb) * Math.pow(Math.abs(sb), 0.6) + 0.009); }, (i, j) => [(j < 0.5 ? j : 1 - j) * 2 * Math.round(w / STX) / 8, -i * len / STY / 8], (i) => (cream(i * len) ? [0.95 / MUST.r, 0.9 / MUST.g, 0.78 / MUST.b] : [1, 1, 1])));
  const N = 9; for (let k = 0; k < N; k++) { const x = (k / (N - 1) - 0.5) * w * 0.94, L = 0.042 + 0.01 * h2(k, seed), pts = [0, 0.4, 1].map((u) => pt(len - 0.004 + u * L, x + (h2(k, seed + 4) - 0.5) * 0.012 * u, 0.008)); const g = sweep(pts, (u) => 0.0038 * (1 - 0.35 * u), { n: 6, m: 6 }); parts.push(g); } return mergeG(parts); }
function aoTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, '#ccc'); gr.addColorStop(0.6, '#444'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); }
let PENG = null;
function pengKit() { if (PENG) return PENG; const K = {};
  // peau : une seule grille, coupée au cou (sous l'écharpe) pour que la tête puisse tourner ; les normales restent communes
  const NN = 150, MM = 112, full = grid(NN, MM, (i, j) => fSkin((j - 0.5) * 2 * Math.PI, i), (i, j, p) => [j, fSec(i)[0] / FH]), cut = Math.round(vAtY(0.715) * NN), part = (i0, i1, dy) => { const g = new T.BufferGeometry(); for (const k of ['position', 'uv', 'normal']) g.setAttribute(k, full.attributes[k]); const id = full.index.array; g.setIndex(Array.from(id.slice(i0 * MM * 6, i1 * MM * 6))); return g; };
  K.body = part(0, cut + 2); K.head = part(cut - 2, NN);
  const HF = (u, v) => 0.6 * plume(u, v, 104, 74) + 0.5 * fbm(u * 26, v * 26, 3);
  K.bodyM = rimmed(new T.MeshPhysicalMaterial({ map: cmap(1024, 1024, robe), normalMap: nmap(1024, HF, 1.1), normalScale: new T.Vector2(0.38, 0.38), roughness: 0.68, metalness: 0, sheen: 0.25, sheenRoughness: 0.45, sheenColor: col(0.12, 0.17, 0.24), envMapIntensity: 0.6 }), [0.07, 0.13, 0.27], 2.6);
  // aileron : une nageoire ferme, large à l'épaule, effilée au bout, qui épouse le flanc ; dehors sombre, dedans blanc à liseré noir
  { const g = new T.SphereGeometry(1, 40, 48), p = g.attributes.position, c = [], L = 0.42; for (let i = 0; i < p.count; i++) { const y = p.getY(i), r = Math.sqrt(Math.max(1e-9, 1 - y * y)), cx = r < 1e-4 ? 0 : p.getX(i) / r, cz = r < 1e-4 ? 0 : p.getZ(i) / r, t = (1 - y) / 2, w = 0.076 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.5) * (1 - 0.32 * t), th = 0.024 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.5) * (1 - 0.55 * t);
      p.setXYZ(i, 0.118 * sm(-0.16, 0.66, t) + cx * th * (1 - 0.5 * cz * cz), 0.035 - t * L, cz * w - 0.035 * t * t + 0.006); const k = Math.max(sm(-0.15, 0.1, cx), sm(0.72, 0.9, Math.abs(cz)), sm(0.84, 0.94, t)), f = 0.7 + 0.6 * vn(t * 60, cz * 9); c.push(lerp(0.8, 0.011 * f, k), lerp(0.8, 0.014 * f, k), lerp(0.79, 0.023 * f, k)); }
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); K.fin = g; }
  K.finM = rimmed(new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.6, sheen: 0.25, sheenRoughness: 0.45, sheenColor: col(0.12, 0.17, 0.24), envMapIntensity: 0.55 }), [0.07, 0.13, 0.27], 2.6);
  // bec : effilé, un peu busqué, arête et pointe plus sombres, la commissure marquée
  K.bill = grid(24, 28, (i, j) => { const a = -j * 2 * Math.PI, z = -0.03 + 0.142 * i, r = Math.pow(1 - Math.pow(i, 1.5), 0.85) * (1 - 0.32 * i) + 0.012; return [Math.sin(a) * 0.041 * r, Math.cos(a) * 0.034 * r - 0.022 * i * i * (0.6 + 0.4 * Math.cos(a)), z]; }, null, (i, j) => { const a = Math.min(j, 1 - j) * 2 * Math.PI, ln = Math.exp(-(((a - 1.72) / 0.09) ** 2)) * sm(0.98, 0.85, i), d = cl(0.55 * sm(0.62, 1, i) + 0.3 * sm(0.7, 0, a) * sm(0.1, 0.6, i) + 0.75 * ln); return [lerp(0.95, 0.16, d), lerp(0.36, 0.05, d), lerp(0.045, 0.025, d)]; });
  K.billM = matte(col(1, 1, 1), 0.38, { vertexColors: true });
  // patte palmée : trois doigts, griffes sombres, et le haut de la patte qui rentre sous le ventre
  { const g = new T.SphereGeometry(1, 72, 24), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), rr = Math.hypot(x, z), fr = sm(1.5, 0.9, Math.abs(a)), toe = Math.pow(0.5 + 0.5 * Math.cos(a * 7.4), 0.8), k = 1 + fr * 0.26 * (toe - 0.75), zz = z > 0 ? 0.165 : 0.075;
      p.setXYZ(i, x * 0.088 * k * (1 + 0.15 * fr), (y > 0 ? y * (0.024 + 0.03 * Math.exp(-((rr / 0.45) ** 2)) + 0.01 * fr * (toe - 0.5) * rr) : y * 0.012), z * zz * k); const cl2 = sm(0.93, 0.985, rr) * fr * sm(0.55, 0.8, toe), sh = 0.8 + 0.2 * toe * fr; c.push(lerp(0.9 * sh, 0.06, cl2), lerp(0.33 * sh, 0.045, cl2), lerp(0.045, 0.04, cl2)); }
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const leg = loft([{ y: 0.0, rx: 0.03, cz: -0.012 }, { y: 0.05, rx: 0.034, cz: -0.014 }, { y: 0.13, rx: 0.05, cz: -0.016 }], { n: 8, m: 20, color: () => [0.78, 0.27, 0.04] }); K.palm = mergeG([g, leg]); }
  K.palmM = matte(col(1, 1, 1), 0.5, { vertexColors: true });
  // bonnet tricoté : la calotte, le revers à côtes, le pompon de brins de laine
  const HP = [[0.163, 0.902], [0.176, 0.95], [0.172, 1.0], [0.146, 1.052], [0.1, 1.09], [0.045, 1.108], [0.003, 1.111]], hp = (v) => { const u = v * (HP.length - 1), k = Math.min(HP.length - 2, Math.floor(u)), P = (i) => HP[cl(i, 0, HP.length - 1)]; return [0, 1].map((q) => crv(P(k - 1)[q], P(k)[q], P(k + 1)[q], P(k + 2)[q], u - k)); };
  K.cap = grid(44, 96, (i, j) => { const a = (j - 0.5) * 2 * Math.PI, [r, y] = hp(i), k = r * (1 + 0.05 * (fbm(Math.cos(a) * 2 + 4, Math.sin(a) * 2 + y * 9, 3) - 0.5)); return [Math.sin(a) * k, y - 0.72, Math.cos(a) * k * 1.02 + 0.004 - 0.12 * Math.max(0, y - 0.95)]; }, (i, j) => [j * 6, i * 0.29 / STY / 8]);
  K.cuff = grid(22, 200, (i, j) => { const a = (j - 0.5) * 2 * Math.PI, B = i * 2 * Math.PI, cb = Math.cos(B), sb = Math.sin(B), rib = 0.0055 * Math.cos(a * 34), r = 0.178 + 0.017 * Math.sign(cb) * Math.pow(Math.abs(cb), 0.6) + (cb > 0 ? rib * cb : 0); return [Math.sin(a) * r, 0.93 - 0.72 + 0.034 * Math.sign(sb) * Math.pow(Math.abs(sb), 0.7), Math.cos(a) * r * 1.02 + 0.008]; }, (i, j) => [j * 34 * 2 / 8, i * 8 * STX / STY / 8 * 1.2]);
  { const rd = rng(77), L = [], up = new T.Vector3(0, 1, 0); for (let i = 0; i < 420; i++) { const z = rd() * 2 - 1, a = rd() * 6.2832, q = Math.sqrt(1 - z * z), d = new T.Vector3(q * Math.cos(a), z, q * Math.sin(a)), g = new T.ConeGeometry(0.0062, 0.036 + 0.016 * rd(), 5, 1, true); g.translate(0, 0.05, 0); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, d)); L.push(g); } const core = new T.SphereGeometry(0.047, 16, 12); L.push(core); K.pompon = mergeG(L); }
  K.pomM = matte(col(0.9, 0.9, 0.88), 1, { side: T.DoubleSide });
  // écharpe : deux tours qui se croisent, un pan sur la poitrine, un pan dans le dos
  K.echarpe = mergeG([wrapGeo(0.676, 0.012, 0.036, 0.016, 0.014, 2), wrapGeo(0.716, -0.012, 0.033, 0.016, 0.012, 7)]); K.pans = mergeG([panGeo(0.55, 0.27, 0.1, 1), panGeo(Math.PI - 0.62, 0.3, 0.1, 5)]);
  K.scarfM = knitMat(MUST); K.teal = knitMat(TEAL); K.cuffM = knitMat(col(0.86, 0.87, 0.86));
  K.oeil = new T.SphereGeometry(0.0235, 24, 18); K.eyeM = new T.MeshPhysicalMaterial({ color: col(0.02, 0.009, 0.004), roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6 }); K.sparkM = new T.MeshBasicMaterial({ color: col(2, 2, 2) });
  // pièces simples réemployées par le décor (Mamie, bonshommes de neige)
  K.beak = loft([{ y: 0, rx: 0.062, rz: 0.04 }, { y: 0.05, rx: 0.05, rz: 0.033 }, { y: 0.1, rx: 0.022, rz: 0.016 }, { y: 0.122, rx: 0.002 }], { n: 14, m: 20 }); K.beak.rotateX(Math.PI / 2);
  K.hat = loft([{ y: 0, rx: 0.262, rz: 0.258 }, { y: 0.05, rx: 0.255, rz: 0.25 }, { y: 0.13, rx: 0.2, rz: 0.2, cz: -0.02 }, { y: 0.2, rx: 0.12, rz: 0.12, cz: -0.05 }, { y: 0.245, rx: 0.045, rz: 0.045, cz: -0.08 }, { y: 0.255, rx: 0.003, cz: -0.085 }], { n: 24, m: 48, shape: (a) => 1 + 0.012 * Math.sin(a * 24) });
  K.rim = new T.TorusGeometry(0.255, 0.042, 14, 48); K.rim.rotateX(Math.PI / 2); K.pom = lump(0.075, 3, 0.16, 5, 9); K.scarf = new T.TorusGeometry(0.262, 0.052, 14, 48); K.scarf.rotateX(Math.PI / 2); K.scarf.scale(1, 1.25, 1);
  K.eye = new T.SphereGeometry(0.03, 16, 12); K.orange = matte(ORANGE, 0.55); K.white = matte(col(0.92, 0.94, 0.97), 0.95);
  return (PENG = K); }
// penguin({ h, head: false -> sans tête (vue subjective) }) ; hauteur 1 par défaut (sans le bonnet), pieds à y = 0, il regarde +z
function penguin(o = {}) { const K = pengKit(), g = new T.Group(), add = (geo, mat, x = 0, y = 0, z = 0, par = g) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; par.add(m); return m; };
  g.body = add(K.body, K.bodyM);
  // les ailerons pivotent à l'épaule ; quand ils s'écartent, ils se tournent d'eux-mêmes pour montrer leur plat (dessous blanc vers l'avant)
  for (const s of [-1, 1]) { const f = new T.Group(); f.position.set(s * 0.162, 0.63, -0.004); g.add(f); const m = add(K.fin, K.finM, 0, 0, 0, f); m.scale.x = s; f.updateMatrix = function () { m.rotation.y = s * 1.05 * sm(0.55, 1.45, Math.abs(this.rotation.z)); T.Object3D.prototype.updateMatrix.call(this); }; g[s < 0 ? 'fl' : 'fr'] = f; }
  g.footL = add(K.palm, K.palmM, -0.1, 0.012, 0.1); g.footR = add(K.palm, K.palmM, 0.1, 0.012, 0.1); g.footL.rotation.y = -0.22; g.footR.rotation.y = 0.22;
  g.scarf = add(K.echarpe, K.scarfM); g.tail = add(K.pans, K.scarfM);
  g.headG = new T.Group(); g.headG.position.y = 0.72; g.add(g.headG); add(K.head, K.bodyM, 0, -0.72, 0, g.headG);
  add(K.bill, K.billM, 0, 0.852 - 0.72, 0.176, g.headG).rotation.x = 0.08;
  for (const s of [-1, 1]) { const p = fSkin(s * EYE_A, vAtY(EYE_Y)), n = [Math.sin(s * EYE_A), 0.05, Math.cos(EYE_A)]; add(K.oeil, K.eyeM, p[0] - n[0] * 0.012, p[1] - 0.72, p[2] - n[2] * 0.012, g.headG); add(K.oeil, K.sparkM, p[0] + n[0] * 0.0095 - s * 0.004, p[1] - 0.72 + 0.0085, p[2] + n[2] * 0.0095, g.headG).scale.setScalar(0.22); }
  add(K.cap, K.teal, 0, 0, 0, g.headG).rotation.x = -0.07; add(K.cuff, K.cuffM, 0, 0, 0, g.headG).rotation.x = -0.07; add(K.pompon, K.pomM, 0, 1.142 - 0.72, -0.045, g.headG);
  if (o.head === false) { g.headG.visible = false; if (!K.povB) { const av = (geo) => { const q = geo.clone(), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const w = sm(0.7, 0.42, a.getY(i)); a.setX(i, a.getX(i) * (1 + 0.28 * w)); if (a.getZ(i) > 0) a.setZ(i, a.getZ(i) * (1 + 0.68 * w)); } return q; }; K.povB = av(K.body); K.povB.computeVertexNormals(); K.povP = av(panGeo(0.5, 0.17, 0.1, 1)); } g.body.geometry = K.povB; g.tail.geometry = K.povP; }
  else { const c = new T.Mesh(K.ao || (K.ao = new T.PlaneGeometry(0.95, 0.95).rotateX(-Math.PI / 2)), K.aoM || (K.aoM = new T.MeshBasicMaterial({ color: col(0.012, 0.022, 0.06), alphaMap: aoTex(), transparent: true, opacity: 0.72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }))); c.position.set(0, 0.012, 0.05); g.add(c); g.ao = c; }
  g.scale.setScalar(o.h || 1); return g; }
// changer la laine du bonnet
function pengHat(p, c) { const hm = knitMat(c); p.headG.children.forEach((m) => { if (m.material === pengKit().teal) m.material = hm; }); }
// la pose de marche ou de course : balancement, ailerons, pieds (ph = phase, k = ampleur)
function pengWalk(p, ph, k = 1) { p.rotation.z = Math.sin(ph) * 0.11 * k; p.fl.rotation.z = -0.1 - Math.max(0, Math.sin(ph)) * 0.5 * k - 0.12 * k; p.fr.rotation.z = 0.1 + Math.max(0, -Math.sin(ph)) * 0.5 * k + 0.12 * k; p.fl.rotation.x = Math.sin(ph) * 0.4 * k; p.fr.rotation.x = -Math.sin(ph) * 0.4 * k; p.headG.rotation.z = -Math.sin(ph) * 0.06 * k; p.footL.position.z = 0.1 + Math.sin(ph) * 0.09 * k; p.footR.position.z = 0.1 - Math.sin(ph) * 0.09 * k; p.footL.position.y = 0.012 + Math.max(0, Math.cos(ph)) * 0.05 * k; p.footR.position.y = 0.012 + Math.max(0, -Math.cos(ph)) * 0.05 * k; }

// ---------- un sapin : des jupes de branches qui ploient, bord festonné, neige sur le dessus
function firGeo(seed = 1, tiers = 7, nv = 14, mv = 44) { const rd = rng(seed), parts = [], cols = [];
  const trunk = loft([{ y: 0, rx: 0.07 }, { y: 0.5, rx: 0.05 }, { y: 1, rx: 0.01 }], { n: 6, m: 10 }); parts.push(trunk); for (let i = 0; i < trunk.attributes.position.count; i++) cols.push(0.05, 0.035, 0.03);
  for (let k = 0; k < tiers; k++) { const u = k / (tiers - 1), y0 = lerp(0.16, 0.84, u), r = lerp(0.36, 0.07, Math.pow(u, 0.85)) * (0.9 + 0.2 * rd()), hgt = lerp(0.24, 0.15, u), ph = rd() * 6.28, lob = 7 + Math.floor(rd() * 4);
    const g = loft([{ y: y0 - hgt * 0.42, rx: r * 0.97 }, { y: y0 - hgt * 0.36, rx: r * 1.03 }, { y: y0 - hgt * 0.1, rx: r * 0.78 }, { y: y0 + hgt * 0.3, rx: r * 0.4 }, { y: y0 + hgt * 0.62, rx: r * 0.14 }, { y: y0 + hgt * 0.7, rx: 0.004 }], { n: nv, m: mv, shape: (a, v) => 1 + (0.16 * Math.sin(a * lob + ph) + 0.07 * Math.sin(a * lob * 2.3 + ph * 2)) * (1 - v) });
    const p = g.attributes.position, nn = g.attributes.normal; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), rr = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, p.getY(i) - 0.5 * rr * rr / (r + 0.01) * (0.7 + 0.5 * Math.sin(a * lob + ph)));
      const sn = sm(0.28, 0.6, nn.getY(i) + 0.25 * fbm(a * 3 + k, rr * 9, 2)); cols.push(lerp(0.02, 0.8, sn), lerp(0.075, 0.86, sn), lerp(0.06, 0.97, sn)); } g.computeVertexNormals(); parts.push(g); }
  let n = 0, ni = 0; for (const g of parts) { n += g.attributes.position.count; ni += g.index.count; } const pos = new Float32Array(n * 3), idx = new Uint32Array(ni); let o = 0, oi = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, o * 3); for (let i = 0; i < g.index.count; i++) idx[oi + i] = g.index.array[i] + o; o += g.attributes.position.count; oi += g.index.count; }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(pos, 3)); G.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); G.setIndex(new T.BufferAttribute(idx, 1)); G.computeVertexNormals(); return G; }
const FIRS = []; const FIRM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.7 });
// forêt : liste de [x, y, z, hauteur] -> maillages instanciés (3 modèles)
// loin : au-delà de cette distance du centre, des sapins trois fois plus légers et sans ombre portée (elle tomberait hors de la cour)
function forest(list, loin = 1e9) { if (!FIRS.length) for (let i = 0; i < 6; i++) FIRS.push(i < 3 ? firGeo(11 + i * 7, 6 + i) : firGeo(11 + (i - 3) * 7, 3 + i, 7, 28)); const by = [[], [], [], [], [], []]; list.forEach((f, i) => by[i % 3 + (Math.hypot(f[0], f[2]) > loin ? 3 : 0)].push(f)); const d = new T.Object3D();
  by.forEach((l, k) => { if (!l.length) return; const m = new T.InstancedMesh(FIRS[k], FIRM, l.length); l.forEach((f, i) => { d.position.set(f[0], f[1] - 0.15, f[2]); d.rotation.set(0, h2(i, k) * 6.28, 0); d.scale.set(f[3] * (0.9 + 0.3 * h2(i, 5)), f[3], f[3] * (0.9 + 0.3 * h2(i, 6))); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.castShadow = k < 3; m.receiveShadow = k < 3; scene.add(m); }); }

// ---------- les montagnes au loin : un anneau de crêtes enneigées que la brume efface
function mountains(o = {}) { const r0 = o.r || 420, n = 220, rows = 14, hmax = o.h || 90, pos = [], colr = [], idx = [], seed = o.seed || 0;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, v = j / rows, r = r0 + v * 260, rid = 1 - Math.abs(2 * fbm(Math.cos(a) * 3.1 + seed, Math.sin(a) * 3.1 + v * 1.4, 5) - 1), prof = Math.sin(Math.PI * Math.min(1, v * 1.15)) , hh = hmax * Math.pow(rid, 1.7) * prof * (o.mask ? o.mask(a) : 1) - 4;
    pos.push(Math.sin(a) * r, hh, Math.cos(a) * r); const sn = sm(0.12, 0.5, hh / hmax + 0.2 * fbm(a * 30, v * 9, 2)); colr.push(lerp(0.05, 0.62, sn), lerp(0.08, 0.7, sn), lerp(0.14, 0.85, sn)); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(colr, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide, envMapIntensity: 0.5 })); scene.add(m); return m; }
// étoile à cinq branches, bombée
function starGeo(r = 1) { const sh = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? r * 0.45 : r; i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } const g = new T.ExtrudeGeometry(sh, { depth: r * 0.12, bevelEnabled: true, bevelThickness: r * 0.16, bevelSize: r * 0.12, bevelSegments: 4 }); g.center(); return g; }
const GOLD = col(1.0, 0.72, 0.25);
function goldMat(power = 3) { return new T.MeshStandardMaterial({ color: col(1, 0.75, 0.3), emissive: GOLD, emissiveIntensity: power, roughness: 0.35, metalness: 0.2 }); }
// un éclat de l'Étoile : un cristal doré allongé
function shardGeo(r = 0.2) { const g = new T.OctahedronGeometry(r, 0); g.scale(0.45, 1.5, 0.45); return g; }

// ---------- la neige qui tombe (points doux ; le flou de bougé l'étire)
function snowfall(n, box, o = {}) { const p = new Float32Array(n * 3), rd = rng(o.seed || 5); for (let i = 0; i < n; i++) { p[i * 3] = (rd() - 0.5) * box[0]; p[i * 3 + 1] = rd() * box[1]; p[i * 3 + 2] = (rd() - 0.5) * box[2]; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); const m = new T.PointsMaterial({ map: GLOW, size: o.size || 0.09, color: o.color || col(1.4, 1.5, 1.7), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: o.op ?? 0.8 }); const pts = new T.Points(g, m); pts.frustumCulled = false; scene.add(pts);
  const base = p.slice(); pts.tick = (t, c, wind = [0.4, -1.1, 0.2]) => { for (let i = 0; i < n; i++) { const w = (v, s, off) => ((v - off) % s + s * 1.5) % s - s / 2 + off; p[i * 3] = w(base[i * 3] + wind[0] * t + Math.sin(t * 0.7 + i) * 0.15, box[0], c.x); p[i * 3 + 1] = ((base[i * 3 + 1] + wind[1] * t) % box[1] + box[1]) % box[1] + (o.y0 || 0); p[i * 3 + 2] = w(base[i * 3 + 2] + wind[2] * t, box[2], c.z); } g.attributes.position.needsUpdate = true; }; return pts; }

// ---------- lumières habituelles : lune froide en contre-jour, ciel, appoint
function moon(dir, power = 1.6, o = {}) { const l = new T.DirectionalLight(o.color || col(0.55, 0.7, 1), power); l.position.set(...dir); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); const s = o.size || 14; Object.assign(l.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 200 }); l.shadow.bias = o.bias ?? -0.0006; l.shadow.normalBias = o.bias ? 0.02 : 0.03; l.shadow.radius = 5; scene.add(l); scene.add(l.target); scene.add(new T.HemisphereLight(o.sky || col(0.2, 0.32, 0.6), o.ground || col(0.04, 0.05, 0.09), o.amb ?? 0.55)); return l; }
function lamp(x, y, z, color, power, dist = 12, size = 1.2) { const l = new T.PointLight(color, power, dist, 2); l.position.set(x, y, z); scene.add(l); const g = glow(color, size, 1.6); g.position.set(x, y, z); scene.add(g); return l; }


// ---------- le Golem (plans.js du film, p13)
// le Golem : un géant de glace taillée, lisse, sombre et translucide, voûté et triste ; une lueur au creux de la poitrine
// (là où devrait être son cœur) l'éclaire de l'intérieur, et des fêlures s'y allument. g.core* : la lueur (couleur, rayon), g.eyes, g.head.
// taille : pousse chaque sommet le long de sa normale selon un bruit en arêtes (1 - |2n - 1|) : de grands plans de glace taillée
// qui se rejoignent en arêtes vives, mais une peau continue et des normales lissées (aucune facette plate)
function chisel(geo, amp, freq, seed = 0) { const p = geo.attributes.position, n = geo.attributes.normal, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)); const f = (x, y) => fbm(x + seed, y + seed * 1.7, 3), r = 1 - Math.abs(2 * f(v.x * freq + v.z * freq * 0.7, v.y * freq - v.z * freq * 0.4) - 1), r2 = 1 - Math.abs(2 * f(v.y * freq * 2.1 + 9, v.x * freq * 2.3 - v.z * freq * 1.9) - 1);
    const d = amp * (0.75 * r * r + 0.35 * r2 * r2 - 0.45); p.setXYZ(i, v.x + n.getX(i) * d, v.y + n.getY(i) * d, v.z + n.getZ(i) * d); }
  geo.computeVertexNormals(); return geo; }
// o.clair (21/12, demande du commanditaire) : le bleu clair du Golem du film « livre animé », plus visible la nuit, avec un liseré clair
function iceGolemMat(g, o = {}) { const m = new T.MeshPhysicalMaterial({ color: o.clair ? col(0.07, 0.24, 0.56) : col(0.016, 0.045, 0.1), roughness: o.rough ?? (o.clair ? 0.24 : 0.12), metalness: 0, transmission: o.clair ? 0.06 : 0.3, thickness: 4, ior: 1.31,
    attenuationColor: o.clair ? col(0.1, 0.32, 0.75) : col(0.01, 0.06, 0.18), attenuationDistance: 1.6, clearcoat: o.cc ?? 1, clearcoatRoughness: o.ccr ?? 0.1, envMapIntensity: 1.3, normalScale: new T.Vector2(0.35, 0.35) });
  m.normalMap = ICE_N.clone(); m.normalMap.needsUpdate = true; m.normalMap.repeat.set(3, 3);
  if (o.clair) m.emissive = col(0.018, 0.06, 0.17);   // il reste bleu même à la lumière chaude des braseros (sinon il tourne au gris laiteux)
  const U = g.coreU || { coreV: { value: new T.Vector3(0, 0, 1e4) }, coreCol: { value: col(1, 0.55, 0.18) }, coreR: { value: 3 }, veinK: { value: 1 }, fis: { value: Array.from({ length: 6 }, () => new T.Vector4(0, 0, 1e4, 0)) }, fisC: { value: Array.from({ length: 6 }, () => col(1, 0.6, 0.2)) } }; g.coreU = U;
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vObj;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    sh.fragmentShader = 'varying vec3 vObj; uniform vec3 coreV, coreCol; uniform float coreR, veinK; uniform vec4 fis[6]; uniform vec3 fisC[6];\n'
      + 'float gh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\n'
      + 'float gn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(gh(i), gh(i + vec3(1,0,0)), f.x), mix(gh(i + vec3(0,1,0)), gh(i + vec3(1,1,0)), f.x), f.y), mix(mix(gh(i + vec3(0,0,1)), gh(i + vec3(1,0,1)), f.x), mix(gh(i + vec3(0,1,1)), gh(i + vec3(1,1,1)), f.x), f.y), f.z); }\n'
      // fissures de glace : bords des cellules de Voronoï (F2 - F1), traits droits qui se ramifient
      + 'vec3 h3(vec3 p){ p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }\n'
      + 'float cell(vec3 p){ vec3 i = floor(p), f = fract(p); float d1 = 9., d2 = 9.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 c = vec3(float(x), float(y), float(z)), r = c + h3(i + c) - f; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return sqrt(d2) - sqrt(d1); }\n'
      // (la finesse d'un pixel est calculée une fois, dehors : les fêlures ne coûtent que là où on les voit)
      + 'float crack(vec3 p, float w){ float c = cell(p); return 1. - smoothstep(0., w, c); }\n'
      + sh.fragmentShader.replace('#include <dithering_fragment>', o.leger ? `
      float px = length(fwidth(vObj)), fr = pow(1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), 2.2), loin = .05 * smoothstep(34., 15., length(vViewPosition));
      if (loin > 0.) { loin *= smoothstep(.42, .7, gn(vObj * .3 + 2.)); if (loin > .002) { float n1 = gn(vObj * .6); gl_FragColor.rgb += vec3(.25, .5, .9) * loin * crack(vObj * .8 + .5 * vec3(n1, 1. - n1, n1 * .5), .016 + .7 * px); } }
      gl_FragColor.rgb += vec3(.12, .24, .48) * fr * (.3 + .7 * clamp(normalize(vNormal).y * .5 + .6, 0., 1.)) * .45;
      #include <dithering_fragment>` : `
      float px = length(fwidth(vObj)); vec3 vp = -vViewPosition; float d = length(vp - coreV), inner = exp(-d * d / (coreR * coreR)), halo = exp(-d * d / (2.4 * coreR * coreR));
      float fr = pow(1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), 2.2);
      vec3 q = vObj * .5 + .35 * vec3(gn(vObj * .6), gn(vObj * .6 + 5.), gn(vObj * .6 + 9.));
      float veins = max(crack(q, .02 + .35 * px) * smoothstep(.3, .6, gn(vObj * .35 + 2.)), .7 * crack(q * 2.4 + 3., .015 + .8 * px) * smoothstep(.45, .75, gn(vObj * 1.3)));
      gl_FragColor.rgb += coreCol * inner * inner * (.2 + .8 * (1. - fr)) * (.55 + .45 * gn(vObj * 1.1 + 7.)) * .45 + coreCol * exp(-d * d / (.12 * coreR * coreR)) * 1.2;
      gl_FragColor.rgb += coreCol * veins * (1.2 * inner + .35 * halo) * veinK;
      gl_FragColor.rgb += vec3(.25, .5, .9) * veins * .07 * (1. - inner);
      // les six fissures du jeu : là où elles sont, les fêlures de la glace s'allument (bleu : froide, or : rallumée)
      { float pres = 0.; vec3 cf = vec3(0.); for (int i = 0; i < 6; i++) { float e = length(vp - fis[i].xyz), k = fis[i].w * smoothstep(2.1, .2, e); pres = max(pres, k); cf += fisC[i] * k * 1.6 * smoothstep(1.7, .3, e); }
        if (pres > .01) { float v2 = max(crack(q * 1.7 + 1., .045 + .5 * px), .8 * crack(q * 3.6 + 5., .032 + 1.1 * px)); gl_FragColor.rgb += cf * (1.5 * v2 + .10); } }
      gl_FragColor.rgb += ${o.clair ? 'vec3(.26, .5, 1.)' : 'vec3(.12, .24, .48)'} * fr * (.3 + .7 * clamp(normalize(vNormal).y * .5 + .6, 0., 1.)) * ${o.clair ? '.55' : '.45'};
      #include <dithering_fragment>`); };
  m.userData.cle = o.leger ? 'leger' : o.clair ? 'golem-clair' : 'golem'; return m; }
function golem(o = {}) { const g = new T.Group(), ice = iceGolemMat(g, { clair: o.clair }), ice2 = iceGolemMat(g, { rough: 0.3, cc: 0.2, ccr: 0.45, clair: o.clair });
  const add = (geo, x = 0, y = 0, z = 0, par = g, mat = ice) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; par.add(m); return m; };
  const carve = (seed, k = 1) => (a, v) => 1 + k * (0.05 * Math.sin(a * 3 + seed) + 0.03 * Math.sin(a * 7 + v * 6 + seed * 2));
  // les jambes : deux piliers courts et larges, le pied évasé enfoncé dans la neige
  for (const s of [-1, 1]) add(chisel(loft([{ y: -0.9, rx: 0.5 }, { y: -0.6, rx: 2.15, rz: 2.25, cz: 0.4 }, { y: 0.3, rx: 1.95, rz: 2.05, cz: 0.25 }, { y: 1.7, rx: 1.75, rz: 1.8, cz: 0.1 }, { y: 3.1, rx: 1.95, rz: 1.95 }, { y: 4.4, rx: 1.75, rz: 1.75 }, { y: 4.9, rx: 0.3 }], { n: 28, m: 48, shape: carve(3 + s) }), 0.3, 0.5, 3 + s), s * 2.05, 0, -0.2);
  // le tronc : un tonneau voûté, le dos fait une bosse plus haute que la tête ; peau fermée en haut et en bas
  g.torso = new T.Group(); g.torso.position.set(0, 3.6, 0); g.add(g.torso);
  add(chisel(loft([{ y: -0.9, rx: 0.5 }, { y: -0.5, rx: 2.9, rz: 2.1 }, { y: 0.8, rx: 3.3, rz: 2.3 }, { y: 2.6, rx: 3.9, rz: 2.7, cz: 0.2 }, { y: 4.3, rx: 4.5, rz: 3.0, cz: 0.3 }, { y: 5.7, rx: 4.3, rz: 3.0, cz: 0.0 }, { y: 6.7, rx: 3.4, rz: 2.5, cz: -0.4 }, { y: 7.4, rx: 2.1, rz: 1.7, cz: -0.6 }, { y: 7.7, rx: 0.05, cz: -0.6 }], { n: 64, m: 80, shape: carve(1) }), 0.42, 0.3, 1), 0, 0, 0, g.torso);
  // les épaules, lourdes
  for (const s of [-1, 1]) { add(chisel(lump(2.3, 5, 0.06, 1.1, 5 + s, [1.05, 0.9, 1.0]), 0.32, 0.55, 5 + s), s * 4.4, 5.3, 0.3, g.torso);
    // quelques cristaux sur la bosse du dos, mats (pas de point brillant) ; avec la couronne de pics, ils laissent la place
    if (!o.pics) for (let i = 0; i < 2; i++) { const c = add(loft([{ y: 0, rx: 0.5 - i * 0.1 }, { y: 0.8, rx: 0.38 - i * 0.07 }, { y: 1.6 - i * 0.3, rx: 0.13 }, { y: 1.9 - i * 0.35, rx: 0.01 }], { n: 10, m: 24, shape: (a) => 1 + 0.08 * Math.sin(a * 6 + i) }), s * (1.4 + i * 1.1), 7.0 - i * 0.45, -0.9 - i * 0.2, g.torso, ice2); c.rotation.set(-0.7 - i * 0.2, 0, -s * (0.35 + i * 0.2)); } }
  // les bras : deux piliers qui pendent, poings lourds à hauteur de genou
  g.arms = [-1, 1].map((s) => { const a = new T.Group(); a.position.set(s * 4.7, 4.7, 0.6); g.torso.add(a);
    add(chisel(sweep([[0, 0, 0], [s * 0.7, -2.0, 0.5], [s * 0.8, -3.9, 1.1], [s * 0.6, -5.2, 1.55]], (u) => 1.75 - 0.25 * u + 0.2 * Math.sin(u * Math.PI), { n: 48, m: 40 }), 0.4, 0.42, 7 + s), 0, 0, 0, a);
    add(chisel(lump(1.6, 5, 0.06, 1.3, 9 + s, [1.0, 0.95, 1.1]), 0.28, 0.75, 9 + s), s * 0.55, -5.9, 1.7, a); return a; });
  // la tête, basse et en avant sous la bosse du dos ; arcades lourdes et tristes (le côté intérieur remonte)
  g.head = new T.Group(); g.head.position.set(0, 5.2, 3.0); g.torso.add(g.head);
  add(chisel(lump(1.4, 5, 0.05, 1.3, 3, [1.15, 0.92, 1.0]), 0.16, 0.9, 3), 0, 0, 0, g.head);
  for (const s of [-1, 1]) add(sweep([[s * 1.15, 0.12, 0.95], [s * 0.7, 0.36, 1.25], [s * 0.18, 0.6, 1.33]], (u) => 0.24 - 0.07 * u, { n: 14, m: 12, flat: () => 0.6 }), 0, 0, 0, g.head);
  // deux yeux, petits, enfoncés sous les arcades
  g.eyes = [-1, 1].map((s) => { const e = glow(col(0.35, 0.75, 1.5), 0.8, 1.0); e.position.set(s * 0.55, 0.02, 1.42); g.head.add(e); return e; });
  // o.pics : la couronne de pics de glace du livre animé, d'une épaule à l'autre par-dessus la bosse du dos, et un peu de neige sur les épaules
  if (o.pics) {
    const pic = new T.MeshPhysicalMaterial({ color: col(0.5, 0.75, 0.98), roughness: 0.18, transmission: 0.35, thickness: 1.2, ior: 1.31, attenuationColor: col(0.45, 0.7, 1), attenuationDistance: 2, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.4, emissive: col(0.05, 0.12, 0.25) });
    for (let i = 0; i < 9; i++) { const u = i / 8 * 2 - 1, x = u * 4.9, h = 2.4 - 1.1 * Math.abs(u) + 0.25 * Math.sin(i * 2.3), y = 7.25 + 0.55 * (1 - u * u) - 0.35 * Math.abs(u), z = -0.35 - 0.25 * (1 - u * u);
      const c = add(loft([{ y: 0, rx: 0.42 }, { y: h * 0.35, rx: 0.33 }, { y: h * 0.8, rx: 0.12 }, { y: h, rx: 0.01 }], { n: 7, m: 18, shape: (a) => 1 + 0.12 * Math.sin(a * 3 + i) }), x, y - 0.5, z, g.torso, pic);
      c.rotation.set(-0.28, 0.3 * i, -u * 0.5); }
    const neige = new T.MeshStandardMaterial({ color: col(0.82, 0.88, 0.98), roughness: 0.85 });
    for (const sd of [-1, 1]) { const n = add(lump(1.5, 4, 0.1, 1.4, 21 + sd, [1.15, 0.42, 1.05]), sd * 4.5, 7.15, 0.35, g.torso, neige); n.castShadow = false; }
  }
  g.coreLocal = new T.Vector3(0, 3.1, 1.9); return g; }   // le creux de la poitrine, dans le repère du tronc
// la lueur intérieure suit la caméra : position du cœur dans le repère de vue (à appeler après avoir placé la caméra)
function golemCore(g, color, r, vk = 1) { cam.updateMatrixWorld(); g.updateMatrixWorld(); const v = g.torso.localToWorld(g.coreLocal.clone()).applyMatrix4(cam.matrixWorldInverse); g.coreU.coreV.value.copy(v); g.coreU.coreCol.value.copy(color); g.coreU.coreR.value = r; g.coreU.veinK.value = vk; }
// p13 : le Golem, seul. Contre-plongée : Flocon lève un éclat vers lui.
