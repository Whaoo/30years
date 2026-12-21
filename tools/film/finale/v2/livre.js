// Le livre animé : le papier, les cartons découpés d'après les modèles du kit, les pages qui tournent, les plis, l'image.
// Repère : la reliure est l'axe z (le lecteur est en +z), les pages ouvertes sont à y = 0, x < 0 à gauche, x > 0 à droite.
const PI = Math.PI, V3 = (x, y, z) => new T.Vector3(x, y, z);
const LW = 1.74, LH = 2.34, EP = 0.02;           // une page : largeur, hauteur, épaisseur du carton
const entre = (a, b, t) => cl((t - a) / (b - a)), doux = (a, b, t) => sm(a, b, t);
// un ressort : part de 0 à l'instant a, dépasse un peu 1 puis se pose (d = temps pour se dresser)
const ressort = (a, t, d = 0.45, k = 0.16) => { const u = (t - a) / d; return u <= 0 ? 0 : u < 1 ? (1 + k) * Math.sin(u * PI / 2) ** 2 : 1 + k * Math.exp(-2.6 * (u - 1)) * Math.cos(4.2 * (u - 1)); };
// des points clés [t, …valeurs] reliés par une courbe douce (tangentes de Catmull-Rom, dates libres)
function tr(t, K) { const n = K.length; if (n === 1) return K[0].slice(1); t = cl(t, K[0][0], K[n - 1][0]); let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], h = b[0] - a[0] || 1e-6, u = (t - a[0]) / h, p = K[i - 1] || a, q = K[i + 2] || b, out = [];
  for (let k = 1; k < a.length; k++) { const ma = p === a ? 0 : (b[k] - p[k]) / (b[0] - p[0]), mb = q === b ? 0 : (q[k] - a[k]) / (q[0] - a[0]), u2 = u * u, u3 = u2 * u; out.push((2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * ma + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * h * mb); } return out; }

// ---------- le papier : un grain de fibres, en relief et en teinte
const FIB = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), rd = rng(12); g.fillStyle = 'rgb(236,236,236)'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { const x = rd() * 512, y = rd() * 512, a = rd() * 6.28, l = 3 + rd() * 9, v = rd() < 0.5 ? 255 : 205; g.strokeStyle = `rgba(${v},${v},${v},${0.10 + 0.22 * rd()})`; g.lineWidth = 0.6 + rd() * 0.7; for (const ox of [0, -512, 512]) for (const oy of [0, -512, 512]) { if (x + ox < -12 || x + ox > 524 || y + oy < -12 || y + oy > 524) continue; g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l, x + ox + Math.cos(a + 0.6) * l * 1.6, y + oy + Math.sin(a + 0.6) * l * 1.6); g.stroke(); } }
  return c; })();
const FIBD = FIB.getContext('2d').getImageData(0, 0, 512, 512).data;
const PAP_N = nmap(512, (x, y) => FIBD[((Math.floor(y * 512) & 511) * 512 + (Math.floor(x * 512) & 511)) * 4] / 255, 3.2);
const PAP_C = new T.CanvasTexture(FIB); PAP_C.wrapS = PAP_C.wrapT = T.RepeatWrapping; PAP_C.anisotropy = 8;
const PAPIERS = new Map();
// papier de couleur (c : T.Color linéaire) ; o.metal : papier doré ou argenté ; o.lum : papier éclairé par derrière
function pap(c, o = {}) { const id = c.getHexString() + JSON.stringify(o); if (PAPIERS.has(id)) return PAPIERS.get(id); const m = new T.MeshStandardMaterial({ color: c, map: PAP_C, normalMap: PAP_N, normalScale: new T.Vector2(0.45, 0.45), roughness: o.rough ?? 0.92, metalness: 0, envMapIntensity: 0.5, side: T.DoubleSide });
  if (o.metal) { m.metalness = 0.85; m.roughness = o.rough ?? 0.36; m.envMapIntensity = 1.5; m.map = null; m.normalScale.set(0.22, 0.22); } if (o.lum) { m.emissive = c; m.emissiveIntensity = o.lum; } PAPIERS.set(id, m); return m; }
const hex = (h) => new T.Color(h).convertSRGBToLinear();
const BLANC = hex('#f4efe4'), CREME = hex('#e9dfc9'), NEIGE = hex('#dbe8f2'), OR = hex('#e2a93b'), NUIT = hex('#17294a'), ROUGE = hex('#b3292b'), VERT = hex('#1f5a40'), GLACE = hex('#a9cfe0'), BOIS = hex('#8a5a34');
const papOr = () => pap(OR, { metal: 1 });

// une forme découpée dans du carton : pts = contour [[x, y], …] (ou une T.Shape), base à z = 0, tranche claire
function decoupe(pts, o = {}) { const sh = pts.isShape ? pts : new T.Shape(pts.map((p) => new T.Vector2(p[0], p[1]))); for (const t of o.trous || []) sh.holes.push(new T.Path(t.map((p) => new T.Vector2(p[0], p[1]))));
  const e = o.ep ?? 0.012, g = new T.ExtrudeGeometry(sh, { depth: e, bevelEnabled: false, curveSegments: o.seg || 24 }); g.translate(0, 0, -e / 2); troisFaces(g);
  const m = new T.Mesh(g, [o.mat || pap(o.c || BLANC, o.p), o.dos || pap(o.cd || (o.mat ? BLANC : o.c) || BLANC, o.mat ? {} : o.p), pap(o.ct || BLANC)]); m.castShadow = m.receiveShadow = true; return m; }
// ExtrudeGeometry met les deux faces dans le même groupe : on sépare devant (0), dos (1), tranche (2)
function troisFaces(g) { const G = g.groups, n = G[0].count, s = G[1]; g.clearGroups(); g.addGroup(n / 2, n / 2, 0); g.addGroup(0, n / 2, 1); g.addGroup(s.start, s.count, 2); return g; }
// contours utiles
const rond = (r, n = 40, cx = 0, cy = 0, k = 1) => Array.from({ length: n }, (_, i) => [cx + Math.cos(i / n * 2 * PI) * r, cy + Math.sin(i / n * 2 * PI) * r * k]);
const cadre = (w, h, r = 0.03, x = 0, y = 0) => { const p = []; for (const [cx, cy, a0] of [[x + w / 2 - r, y + h - r, 0], [x - w / 2 + r, y + h - r, 1], [x - w / 2 + r, y + r, 2], [x + w / 2 - r, y + r, 3]]) for (let i = 0; i <= 6; i++) { const a = (a0 + i / 6) * PI / 2; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; };
const astre = (R0, r = 0.45, n = 5, a0 = PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const a = a0 + i / (n * 2) * 2 * PI, q = i % 2 ? R0 * r : R0; return [Math.cos(a) * q, Math.sin(a) * q]; });
const lisse = (P, n = 8, ferme = true) => { const c = new T.CatmullRomCurve3(P.map((p) => V3(p[0], p[1], 0)), ferme, 'catmullrom', 0.5); return c.getPoints(P.length * n).slice(0, ferme ? -1 : undefined).map((p) => [p.x, p.y]); };

// ---------- la photo : un modèle du kit rendu à plat, à la gouache, puis découpé dans du carton avec un liseré blanc
const atelier = new T.Scene(); { const es = new T.Scene(); es.add(new T.Mesh(new T.SphereGeometry(10, 32, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 d; void main(){ vec3 v = normalize(d); gl_FragColor = vec4(mix(vec3(.45,.42,.4), vec3(.95,.97,1.), smoothstep(-.6,.8,v.y)) * (.8 + .5 * smoothstep(.2, 1., dot(v, normalize(vec3(-.6,.6,.7))))), 1.); }' })));
  const pm = new T.PMREMGenerator(R); atelier.environment = pm.fromScene(es, 0.04).texture; const k = new T.DirectionalLight(col(1, 0.97, 0.92), 0.95); k.position.set(-3, 5, 6); atelier.add(k, new T.HemisphereLight(col(0.9, 0.95, 1), col(0.5, 0.47, 0.45), 0.55)); }
const gouache = new T.ShaderMaterial({ depthTest: false, uniforms: { tex: { value: null }, fond: { value: BLANC }, pose: { value: 5 }, force: { value: 0.55 }, gain: { value: 1 }, teinte: { value: col(1, 1, 1) }, poils: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `varying vec2 u; uniform sampler2D tex; uniform vec3 fond, teinte; uniform float pose, force, gain, poils;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  void main(){ vec4 s = texture2D(tex, u); vec3 c = s.a > .001 ? s.rgb / s.a : vec3(0.); c = min(c * gain * teinte, vec3(1.4)); float l = pow(max(dot(c, vec3(.3, .55, .15)), 1e-4), 1. / 2.2);
    float w = (n(gl_FragCoord.xy * .035) - .5) * .35 + (n(gl_FragCoord.xy * .16) - .5) * .2; float q = (floor(l * pose + w) + smoothstep(.35, .65, fract(l * pose + w))) / pose;
    float r = pow(max(q, .02) / max(l, .02), 2.2); c *= mix(1., clamp(r, .4, 1.9), force); c = c / (1. + max(max(c.r, max(c.g, c.b)) - .82, 0.));
    if (poils > 0.) { vec2 g = gl_FragCoord.xy * poils; g.x += .5 * floor(mod(g.y * .55, 2.)); g += .35 * vec2(n(g * .7), n(g * .7 + 9.)); float m = abs(fract(g.x) - .5) * 2., v = fract(g.y * .55 - .42 * m); c *= mix(.8, 1.1, smoothstep(.0, .75, v)) * (.94 + .12 * n(g * 2.)); }
    c *= .96 + .08 * n(gl_FragCoord.xy * .5); gl_FragColor = vec4(mix(fond, c, s.a), 1.); }` });
const gS = new T.Scene(); gS.add(new T.Mesh(quad, gouache));
const copieM = new T.ShaderMaterial({ depthTest: false, uniforms: { tex: { value: null } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D tex; void main(){ gl_FragColor = vec4(texture2D(tex, u).a); }' }), copieS = new T.Scene(); copieS.add(new T.Mesh(quad, copieM));
// contours d'un masque (Uint8, w x h, seuil 128) par « marching squares » ; rend des boucles de points en pixels
function boucles(M, w, h) { const P = new Map(), L = new Map(), lie = (a, b) => { (L.get(a) || L.set(a, []).get(a)).push(b); (L.get(b) || L.set(b, []).get(b)).push(a); }, at = (x, y) => M[y * w + x];
  const H_ = (x, y) => { const id = (y * w + x) * 2; if (!P.has(id)) { const a = at(x, y), b = at(x + 1, y); P.set(id, [x + (127.5 - a) / (b - a), y]); } return id; }, V_ = (x, y) => { const id = (y * w + x) * 2 + 1; if (!P.has(id)) { const a = at(x, y), b = at(x, y + 1); P.set(id, [x, y + (127.5 - a) / (b - a)]); } return id; };
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const k = (at(x, y) > 127 ? 1 : 0) | (at(x + 1, y) > 127 ? 2 : 0) | (at(x + 1, y + 1) > 127 ? 4 : 0) | (at(x, y + 1) > 127 ? 8 : 0); if (!k || k === 15) continue;
    const t = () => H_(x, y), b = () => H_(x, y + 1), l = () => V_(x, y), r = () => V_(x + 1, y);
    if (k === 1 || k === 14) lie(l(), t()); else if (k === 2 || k === 13) lie(t(), r()); else if (k === 4 || k === 11) lie(r(), b()); else if (k === 8 || k === 7) lie(b(), l()); else if (k === 3 || k === 12) lie(l(), r()); else if (k === 6 || k === 9) lie(t(), b()); else if (k === 5) { lie(l(), t()); lie(r(), b()); } else { lie(t(), r()); lie(b(), l()); } }
  const vu = new Set(), out = []; for (const s of L.keys()) { if (vu.has(s)) continue; const q = []; let c = s, p = -1; while (c !== undefined && !vu.has(c)) { vu.add(c); q.push(P.get(c)); const v = L.get(c); const n = v[0] !== p && !vu.has(v[0]) ? v[0] : v[1]; p = c; c = n; } if (q.length > 8) out.push(q); } return out; }
const aire = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const dedans = (P, q) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
function simplifie(P, e) { const f = (a, b) => { let m = 0, k = -1; const A = P[a], B = P[b], dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1e-9; for (let i = a + 1; i < b; i++) { const d = Math.abs((P[i][0] - A[0]) * dy - (P[i][1] - A[1]) * dx) / l; if (d > m) { m = d; k = i; } } return m > e ? [...f(a, k).slice(0, -1), ...f(k, b)] : [A, B]; }; const h = P.length >> 1; return [...f(0, h).slice(0, -1), ...f(h, P.length - 1)]; }
// carte(obj, o) : photographie obj de face (o.yaw = le tourner, o.pitch), le découpe ; la carte garde les coordonnées du modèle (x, y), à z = 0
//   o.vis(m) : quelles pièces ; o.bord : largeur du liseré (unités du modèle) ; o.res : pixels sur la grande dimension ; o.demi : -1 / 1, ne garder qu'une moitié (pli)
function photo(obj, o = {}) { const hold = new T.Group(), par = obj.parent; hold.rotation.set(o.pitch || 0, o.yaw || 0, 0, 'XYZ'); hold.add(obj); atelier.add(hold); const hid = []; hold.updateMatrixWorld(true);
  const bb = new T.Box3(), v = V3(0, 0, 0); hold.traverse((m) => { if (m === hold) return; const ok = m.isMesh ? (!o.vis || o.vis(m)) && !(m.material.blending === T.AdditiveBlending) && !(m.material.alphaMap) : !m.isSprite; if (m.isMesh || m.isSprite) { if (!ok) { if (m.visible) { m.visible = false; hid.push(m); } } else { let q = m, vi = true; while (q) { vi = vi && q.visible; q = q.parent; } if (vi) { const p = m.geometry.attributes.position, st = Math.max(1, p.count >> 12); for (let i = 0; i < p.count; i += st) bb.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); } } } });
  const sz = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y), bord = o.bord ?? sz * 0.014, mg = bord * 1.6 + sz * 0.02, x0 = bb.min.x - mg, x1 = bb.max.x + mg, y0 = bb.min.y - mg, y1 = bb.max.y + mg, w = x1 - x0, h = y1 - y0, k = (o.res || 768) / Math.max(w, h), pw = Math.ceil(w * k), ph = Math.ceil(h * k);
  const oc2 = new T.OrthographicCamera(x0, x1, y1, y0, 0.1, 200); oc2.position.set(0, 0, 100); oc2.updateMatrixWorld();
  const a = new T.WebGLRenderTarget(pw, ph, { type: T.HalfFloatType, samples: 4 }), f = new T.WebGLRenderTarget(pw, ph, { type: T.HalfFloatType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, depthBuffer: false }); f.texture.anisotropy = 8;
  const sh = R.shadowMap.enabled; R.shadowMap.enabled = false; R.setRenderTarget(a); R.setClearColor(0, 0); R.clear(); R.render(atelier, oc2);
  gouache.uniforms.tex.value = a.texture; gouache.uniforms.pose.value = o.pose || 5; gouache.uniforms.force.value = o.force ?? 0.5; gouache.uniforms.gain.value = o.gain || 1; gouache.uniforms.teinte.value = o.teinte || col(1, 1, 1); gouache.uniforms.fond.value = o.fond || BLANC; gouache.uniforms.poils.value = o.poils || 0; R.setRenderTarget(f); R.render(gS, oc);
  // le masque, à moindre résolution
  const mk2 = Math.min(1, 420 / Math.max(pw, ph)), mw = Math.ceil(pw * mk2), mh = Math.ceil(ph * mk2), m8 = new T.WebGLRenderTarget(mw, mh, { depthBuffer: false }); copieM.uniforms.tex.value = a.texture; R.setRenderTarget(m8); R.render(copieS, oc); const px = new Uint8Array(mw * mh * 4); R.readRenderTargetPixels(m8, 0, 0, mw, mh, px); R.setRenderTarget(null); R.shadowMap.enabled = sh; R.setClearColor(0, 1); a.dispose(); m8.dispose();
  hid.forEach((m) => { m.visible = true; }); atelier.remove(hold); hold.remove(obj); if (par) par.add(obj);
  const c = document.createElement('canvas'), c2 = document.createElement('canvas'); c.width = c2.width = mw; c.height = c2.height = mh; const g = c.getContext('2d'), g2 = c2.getContext('2d', { willReadFrequently: true }), id = g.createImageData(mw, mh); for (let i = 0; i < mw * mh; i++) { id.data[i * 4 + 3] = px[i * 4]; } g.putImageData(id, 0, 0);
  const rb = bord * k * mk2; g2.drawImage(c, 0, 0); for (let i = 0; i < 40; i++) g2.drawImage(c, Math.cos(i / 40 * 2 * PI) * rb, Math.sin(i / 40 * 2 * PI) * rb); g.clearRect(0, 0, mw, mh); g.filter = `blur(${Math.max(1, rb * 0.35).toFixed(2)}px)`; g.drawImage(c2, 0, 0); const D = g.getImageData(0, 0, mw, mh).data, M = new Uint8Array(mw * mh); for (let i = 0; i < mw * mh; i++) M[i] = Math.round(cl((D[i * 4 + 3] - 128) * 1 + 128, 0, 255));
  for (let i = 0; i < mw; i++) M[i] = M[(mh - 1) * mw + i] = 0; for (let j = 0; j < mh; j++) M[j * mw] = M[j * mw + mw - 1] = 0;
  const B = boucles(M, mw, mh).map((q) => simplifie(q, 0.3)).filter((q) => q.length > 5 && Math.abs(aire(q)) > 30).sort((p, q) => Math.abs(aire(q)) - Math.abs(aire(p))), un = (q) => q.map(([x, y]) => [x0 + (x + 0.5) / mw * w, y0 + (y + 0.5) / mh * h]), ext = [], tro = [];
  for (const q of B) { const d = ext.find((e) => dedans(e.q, q[0])); if (!d) ext.push({ q, t: [] }); else if (!o.plein) d.t.push(q); } 
  return { tex: f.texture, x0, y0, w, h, formes: ext.map((e) => ({ c: o.meches ? meches(un(e.q), o.meches, sz) : un(e.q), t: o.meches ? [] : e.t.map(un) })) }; }
// un bord en mèches : le contour, dentelé vers le dehors (sauf au ras du sol)
function meches(P, a, sz) { const O = [], pas = a * 1.5; let tot = 0; const L_ = [0]; for (let i = 1; i <= P.length; i++) { const p = P[i - 1], q = P[i % P.length]; tot += Math.hypot(q[0] - p[0], q[1] - p[1]); L_.push(tot); } const at = (s) => { let i = 1; while (i < L_.length - 1 && L_[i] < s) i++; const p = P[i - 1], q = P[i % P.length], u = (s - L_[i - 1]) / (L_[i] - L_[i - 1] || 1e-9); return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; }; const n = Math.round(tot / pas), sg = Math.sign(aire(P)), y0 = Math.min(...P.map((p) => p[1])); for (let i = 0; i < n; i++) { const p = at(i / n * tot), q = at(((i + 0.62) / n * tot) % tot), r = at(((i + 1) / n * tot) % tot), dx = r[0] - p[0], dy = r[1] - p[1], l = Math.hypot(dx, dy) || 1, k = a * (0.7 + 0.7 * h2(i, 3)) * sm(0.02 * sz, 0.07 * sz, p[1] - y0); O.push(p, [q[0] + sg * dy / l * k, q[1] - sg * dx / l * k - 0.35 * k]); } return O; }
// coupe un contour par la droite x = c (sg = 1 : garder la droite)
const coupe = (P, c, sg) => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ia = (a[0] - c) * sg >= 0, ib = (b[0] - c) * sg >= 0; if (ia) o.push(a); if (ia !== ib) { const u = (c - a[0]) / (b[0] - a[0]); o.push([c, a[1] + (b[1] - a[1]) * u]); } } return o; };
function monte(ph, o = {}) { const e = o.ep ?? 0.016, G = [], mat = new T.MeshStandardMaterial({ map: ph.tex, normalMap: PAP_N, normalScale: new T.Vector2(0.4, 0.4), roughness: 0.9, envMapIntensity: 0.4, color: col(1, 1, 1) });
  for (const f of ph.formes) { let c = f.c, t = f.t; if (o.demi) { c = coupe(c, 0, o.demi); t = t.map((q) => coupe(q, 0, o.demi)).filter((q) => q.length > 3); if (c.length < 3) continue; } const s = new T.Shape(c.map((p) => new T.Vector2(...p))); for (const q of t) s.holes.push(new T.Path(q.map((p) => new T.Vector2(...p)))); const g = new T.ExtrudeGeometry(s, { depth: e, bevelEnabled: false }); g.translate(0, 0, -e / 2); troisFaces(g);
    const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < g.groups[2].start; i++) uv.setXY(i, (p.getX(i) - ph.x0) / ph.w, (p.getY(i) - ph.y0) / ph.h); G.push(g); }
  const out = new T.Group(); for (const g of G) { const m = new T.Mesh(g, [mat, pap(o.dos || CREME), pap(BLANC)]); m.castShadow = m.receiveShadow = true; out.add(m); } return out.children.length === 1 ? out.children[0] : out; }
const carte = (obj, o = {}) => monte(photo(obj, o), o);

// ---------- les plis
// charniere(objet) : posé à plat vers le fond quand a = 0, debout quand a = 1 (a peut dépasser un peu 1)
function charniere(m, x, z, o = {}) { const g = new T.Group(); g.position.set(x, o.y || 0, z); g.rotation.order = 'YXZ'; g.rotation.y = o.ry || 0; g.add(m); g.a = 0; g.pose = (a) => { g.a = a; g.rotation.x = -(PI / 2 - 0.012) * (1 - a) + (o.pen || 0) * a; g.visible = a > 0.0005 || !!o.garde; }; g.pose(0); return g; }
// pliV : une carte à cheval sur la reliure, pliée en son milieu, qui se dresse quand les pages s'ouvrent (vraie cinématique d'un pli en V)
//   phi : angle entre la reliure et la base de la carte ; pose(tl, tr, a) : tl, tr = angles des pages (0 = à plat), a = lever propre (0 à 1)
function pliV(g, d, z = 0, o = {}) { const G = new T.Group(); G.position.set(0, o.y || 0, z); G.add(g, d); g.matrixAutoUpdate = d.matrixAutoUpdate = false; const f = o.phi ?? 1.36, s = Math.sin(f), c = Math.cos(f) * (o.creux ?? 1), L = V3(0, 0, 0), D = V3(0, 0, 0), C = V3(0, 0, 0), N = V3(0, 0, 0), X = V3(0, 0, 0), k = o.k || 1;
  G.pose = (tl, tr, a = 1) => { const tot = tl + tr; if (tot > 3.08) { const q = 3.08 / tot; tl *= q; tr *= q; } G.visible = a > 0.004 && tot < 3.0; if (!G.visible) return; L.set(-s * Math.cos(tl), s * Math.sin(tl), c); D.set(s * Math.cos(tr), s * Math.sin(tr), c); C.crossVectors(L, D).multiplyScalar(Math.sign(c)).normalize(); if (a !== 1) { const al = a * PI / 2; C.multiplyScalar(Math.sin(al)); C.z -= Math.cos(al); C.normalize(); }
    X.copy(L).negate(); N.crossVectors(X, C).normalize(); g.matrix.makeBasis(X.multiplyScalar(k), C.clone().multiplyScalar(k), N.multiplyScalar(k)); X.copy(D); N.crossVectors(X, C).normalize(); d.matrix.makeBasis(X.multiplyScalar(k), C.clone().multiplyScalar(k), N.multiplyScalar(k)); G.C = C; }; G.pose(0, 0, 1); return G; }
const plie = (ph, z, o = {}) => pliV(monte(ph, { ...o, demi: -1 }), monte(ph, { ...o, demi: 1 }), z, o);

// ---------- le livre : N feuilles rigides. La feuille i porte devant la moitié droite de la double page i, au dos la moitié gauche de la page i + 1.
const livre = new T.Group(); scene.add(livre); const F = [], PAGES = []; // PAGES[k] = { fond(g, W, H), monte(P), anime(t, P), tourne } ; P.G / P.D / P.C : côté gauche, côté droit, reliure
function toile(f, w = 2048, h = Math.round(2048 * LH / (2 * LW))) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g, w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; }
function matPage(tex, o = {}) { return new T.MeshStandardMaterial({ map: tex, normalMap: PAP_N, normalScale: new T.Vector2(0.4, 0.4), roughness: o.rough ?? 0.92, envMapIntensity: o.env ?? 0.4, metalness: 0, ...(o.mat || {}) }); }
function feuilleGeo(w, h, e, x0 = 0) { const r = 0.05, s = new T.Shape(); s.moveTo(x0, -h / 2); s.lineTo(w - r, -h / 2); s.quadraticCurveTo(w, -h / 2, w, -h / 2 + r); s.lineTo(w, h / 2 - r); s.quadraticCurveTo(w, h / 2, w - r, h / 2); s.lineTo(x0, h / 2); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: e, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -e); troisFaces(g); const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) if (i < g.groups[2].start) { const dv = i >= g.groups[0].start; uv.setXY(i, dv ? 0.5 + p.getX(i) / (2 * LW) : 0.5 - p.getX(i) / (2 * LW), 0.5 + p.getY(i) / LH); } g.rotateX(-PI / 2); return g; }
// relie(pages, temps) : construit les feuilles ; temps[i] = instant où la feuille i est à mi-course, dur[i] = durée du tour
function relie(tournes) { const tranche = pap(hex('#efe6d2')); PAGES.forEach((p) => { p.tex = p.fond ? toile(p.fond) : null; p.mat = p.fond ? matPage(p.tex, p.papier) : null; });
  for (let i = 0; i < PAGES.length - 1; i++) { const g = new T.Group(), couv = i === 0, m = couv ? couverture(1) : new T.Mesh(feuilleGeo(LW, LH, EP), [PAGES[i].mat, PAGES[i + 1].mat, tranche]); m.castShadow = m.receiveShadow = true; g.add(m); if (couv) { const d = new T.Mesh(feuilleGeo(LW, LH, 0.002), [PAGES[1].mat, PAGES[1].mat, tranche]); d.position.y = -EP + 0.0005; d.receiveShadow = true; g.add(d); }
    const D = new T.Group(), G = new T.Group(); G.position.y = -EP; G.rotation.z = PI; g.add(D, G); PAGES[i].D = D; PAGES[i + 1].G = G; livre.add(g); F.push(Object.assign(g, tournes[i])); }
  const fin = new T.Group(), n = PAGES.length - 1, mf = new T.Mesh(feuilleGeo(LW, LH, EP), [PAGES[n].mat, PAGES[n].mat, tranche]); mf.receiveShadow = true; fin.add(mf); PAGES[n].D = fin; livre.add(fin); livre.fin = fin; livre.dosC = couverture(-1); livre.add(livre.dosC); livre.dos = dosLivre(); livre.add(livre.dos);
  PAGES.forEach((p, k) => { p.C = new T.Group(); livre.add(p.C); p.k = k; p.G ??= new T.Group(); p.plis = []; p.char = []; if (p.monte) p.monte(p); }); }
// à l'instant t : 0 = feuille à droite, 1 = feuille à gauche
const tour = (f, t) => { const u = entre(f.t - f.d / 2, f.t + f.d / 2, t), v = u * u * (3 - 2 * u); return f.avant ? Math.max(v, f.avant(t)) : v; }; // avant(t) : un léger bâillement avant le vrai tour
livre.ferme = () => 0;
function poseLivre(t) { const fe = livre.ferme(t), u = F.map((f) => tour(f, t) * (1 - fe)), cur = u.reduce((a, b) => a + b, 0); livre.ouvert = u[0]; livre.cur = cur; const n = F.length;
  F.forEach((f, i) => { const yd = -Math.max(0, i - cur) * EP, yg = -EP - Math.max(0, cur - 1 - i) * EP; f.position.y = lerp(yd, yg, u[i]) + 0.004 * Math.sin(PI * u[i]); f.rotation.z = PI * u[i]; f.position.x = 0; f.u = u[i]; if (fe > 0) { const yg0 = -EP - (n - 1 - i) * EP, pv = -n * EP / 2, r = yg0 - pv; f.position.x = r * Math.sin(PI * fe); f.position.y = pv + r * Math.cos(PI * fe); } });
  livre.fin.position.y = fe > 0 ? -n * EP * fe : -Math.max(0, n - cur) * EP; const bas = livre.fin.position.y - EP; livre.dosC.position.y = bas - 0.001; const h0 = -cur * EP; livre.poseDos(u[0], bas, h0 - EP);
  PAGES.forEach((p, k) => { const ui = k ? u[k - 1] : 1, uo = k < n ? u[k] : 0, vis = fe > 0 ? k === n && fe < 0.97 : ui > 0.002 && uo < 0.998; p.C.visible = vis; p.G.visible = p.D.visible = vis; p.on = vis; if (!vis) return; p.tl = PI * (1 - ui); p.tr = PI * uo; p.auto = Math.min(sm(0.42, 0.96, ui), 1 - sm(0.04, 0.5, uo)); if (p.anime) p.anime(t, p); }); }

// ---------- l'image : profondeur de champ, flou de bougé, ombres douces et lissage par accumulation de N vues
const LUM = { cle: null, feu: null, dome: null };
const v2 = { cam: null, monde: null, N: 16, dur: DUREE, expo: 1, halo: 0.55, fondu: () => 1, blanc: () => 0, ouv: 0.02 };
const CS = { p: V3(0, 0, 0), c: V3(0, 0, 0), x: V3(0, 0, 0), y: V3(0, 0, 0), z: V3(0, 0, 0) };
// l'addition des vues ignore la transparence laissée par les lueurs (sinon leurs carrés s'éclaircissent)
const cumM = new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, uniforms: { tex: { value: rtA.texture }, k: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D tex; uniform float k; varying vec2 u; void main(){ gl_FragColor = vec4(texture2D(tex, u).rgb * k, 0.); }' }), cumS = new T.Scene(); cumS.add(new T.Mesh(quad, cumM)); cumS.children[0].frustumCulled = false;
function image(t, N = v2.N) { const sh = 1 / 48; R.setRenderTarget(rtAcc); R.setClearColor(0, 1); R.clear(); cumM.uniforms.k.value = 1 / N;
  for (let i = 0; i < N; i++) { const ts = t + ((i + 0.5) / N - 0.5) * sh, j = (i * 7) % N, ra = Math.sqrt((j + 0.5) / N), an = j * 2.39996; v2.monde(ts); poseLivre(ts); const k = v2.cam(ts); // k = { p, c, fov, net, ouv, roulis }
    cam.fov = k.fov; cam.near = 0.05; cam.up.set(Math.sin(k.roulis || 0), Math.cos(k.roulis || 0), 0); cam.position.copy(k.p); cam.lookAt(k.c); cam.updateMatrixWorld(); cam.matrixWorld.extractBasis(CS.x, CS.y, CS.z); const ap = k.ouv ?? v2.ouv, lx = ap * ra * Math.cos(an), ly = ap * ra * Math.sin(an), fp = H / 2 / Math.tan(k.fov * PI / 360), d = k.net;
    cam.position.addScaledVector(CS.x, lx).addScaledVector(CS.y, ly); cam.updateProjectionMatrix(); cam.setViewOffset(W, H, h2(i, 91) - 0.5 - lx * fp / d, h2(i, 92) - 0.5 + ly * fp / d, W, H);
    const j2 = (i * 5 + 3) % N, r2 = Math.sqrt((j2 + 0.5) / N), a2 = j2 * 2.39996 + 1; for (const l of [LUM.cle, LUM.feu]) if (l) l.position.copy(l.base).add(CS.p.set(Math.cos(a2) * r2, Math.sin(a2) * r2 * 0.7, Math.sin(a2 * 1.7) * r2 * 0.5).multiplyScalar(l.taille));
    if (LUM.dome) { const j3 = (i * 11 + 5) % N, z = 0.25 + 0.75 * (j3 + 0.5) / N, q = Math.sqrt(1 - z * z), a3 = j3 * 2.39996; LUM.dome.position.set(Math.cos(a3) * q * 9, z * 9, Math.sin(a3) * q * 9); }
    R.setRenderTarget(rtA); R.autoClear = true; R.render(scene, cam); R.setRenderTarget(rtAcc); R.autoClear = false; R.render(cumS, oc); R.autoClear = true; }
  R.setRenderTarget(null); const u = postM.uniforms; u.t.value = t; u.expo.value = v2.expo; u.halo.value = v2.halo; u.white.value = v2.blanc(t); u.fade.value = v2.fondu(t); R.render(postS, oc); return true; }
window.v2 = v2; v2.image = image;
