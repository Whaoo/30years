// Les plans du film du 25. Chaque plan : { dur, build(), update(t) }.
const look = (px, py, pz, tx, ty, tz, fov) => { cam.position.set(px, py, pz); cam.up.set(0, 1, 0); cam.lookAt(tx, ty, tz); if (fov) cam.fov = fov; };

// p03 : « un manchot haut comme trois pommes » : Flocon, tout petit, de dos devant l'archipel
PLANS.p03 = { dur: 6.99, fadeIn: 0, fadeOut: 0, build() { this.sky = makeSky({ au: 1.1 }); scene.fog = new T.FogExp2(col(0.035, 0.07, 0.13), 0.012);
    const hf = (x, z) => 0.5 * fbm(x * 0.06 + 3, z * 0.06, 4) + 0.12 * fbm(x * 0.4, z * 0.4, 3) - 0.3 - sm(30, 90, -z) * 0.0; terrain(240, 220, hf); this.hf = hf; mountains({ r: 300, h: 70, seed: 2, mask: (a) => 0.25 + 0.75 * sm(0.6, 1, Math.abs(Math.cos(a))) });
    const L = moon([-14, 10, -30], 2.0, { bias: -0.00012 }); L.target.position.set(0, 0, 0);
    this.p = penguin({ h: 0.73 }); this.p.rotation.y = Math.PI; scene.add(this.p);
    const rd = rng(4), list = []; for (let i = 0; i < 70; i++) { const s = rd() < 0.5 ? -1 : 1, x = s * (9 + rd() * 50), z = -18 - rd() * 80; list.push([x, hf(x, z), z, 3 + rd() * 4]); } forest(list);
    this.snow = snowfall(900, [30, 12, 30], { size: 0.07 }); },
  update(t) { this.sky.uniforms.t.value = t; const z = 0 - t * 0.35, y = groundY(0, z); this.p.position.set(0, y, z); pengWalk(this.p, t * 5.5, 0.8); this.p.position.y += Math.abs(Math.sin(t * 5.5)) * 0.015;
    look(1.6 - t * 0.06, y + 0.3, z + 5.2 + t * 0.2, -0.4, y + 2.0, z - 8, 40); this.snow.tick(t, cam.position); } };

// p01 : le coin du feu. Un salon dans la pénombre, l'âtre, un fauteuil de dos, la fenêtre bleue.
const fireMat = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 u; uniform float t;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
  float fb(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++){ s += a * n(p); p *= 2.1; a *= .5; } return s; }
  void main(){ vec2 p = u; float x = (p.x - .5) * 2.; float f = fb(vec2(p.x * 4., p.y * 3. - t * 2.2)) ; float w = 1. - p.y; float shape = w * (1. - x * x * (1.2 + p.y * 2.5)) + (f - .5) * .9 * (.3 + p.y); float v = smoothstep(.12, .75, shape);
    vec3 c = mix(vec3(2.2, .32, .03), vec3(3.4, 1.9, .5), smoothstep(.35, .95, shape)); gl_FragColor = vec4(c * v, v); }` });
PLANS.p01 = { dur: 7.66, fadeIn: 1, fadeOut: 0, expo: 0.8, halo: 1.1, build() { scene.background = col(0.004, 0.005, 0.01);
    const wood = matte(col(0.035, 0.018, 0.012), 0.55), stone = matte(col(0.16, 0.15, 0.15), 0.95), dark = matte(col(0.01, 0.008, 0.008), 1);
    const fl = new T.Mesh(new T.PlaneGeometry(20, 20), wood); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; scene.add(fl);
    const wall = new T.Mesh(new T.PlaneGeometry(20, 8), matte(col(0.022, 0.014, 0.014), 1)); wall.position.set(0, 4, -3); wall.receiveShadow = true; scene.add(wall);
    // l'âtre : un manteau de grosses pierres rondes
    const rd = rng(3); for (let i = 0; i < 26; i++) { const u = i / 25, a = Math.PI * u, x = -Math.cos(a) * 1.25, y = u < 0.22 ? lerp(0.15, 1.1, u / 0.22) : u > 0.78 ? lerp(1.1, 0.15, (u - 0.78) / 0.22) : 1.1 + Math.sin((u - 0.22) / 0.56 * Math.PI) * 0.75; const xx = u < 0.22 ? -1.25 : u > 0.78 ? 1.25 : x * 1.0;
      const m = new T.Mesh(lump(0.25 + rd() * 0.05, 2, 0.12, 2, i, [1.05, 0.85, 0.9]), stone); m.position.set(xx, y, -2.72); m.rotation.set(rd(), rd(), rd()); m.castShadow = true; m.receiveShadow = true; scene.add(m); }
    const hole = new T.Mesh(new T.PlaneGeometry(2.3, 1.8), dark); hole.position.set(0, 0.9, -2.95); scene.add(hole);
    const mantel = new T.Mesh(loft([{ y: 0, rx: 1.75, rz: 0.2 }, { y: 0.05, rx: 1.8, rz: 0.24 }, { y: 0.16, rx: 1.8, rz: 0.24 }, { y: 0.2, rx: 1.75, rz: 0.2 }], { n: 8, m: 48, shape: (a) => 1 / Math.pow(Math.pow(Math.abs(Math.sin(a)), 6) + Math.pow(Math.abs(Math.cos(a)), 6), 1 / 6) }), wood); mantel.position.set(0, 2.05, -2.7); mantel.castShadow = true; scene.add(mantel);
    for (const [x, r] of [[-0.45, 0.4], [0.3, -0.5]]) { const lg = new T.Mesh(sweep([[-0.7, 0, 0], [0, 0.03, 0], [0.7, 0, 0]], () => 0.11, { n: 8, m: 12 }), matte(col(0.05, 0.025, 0.015), 0.9)); lg.position.set(x * 0.4, 0.14, -2.5); lg.rotation.y = r; scene.add(lg); }
    this.fire = fireMat(); for (let i = 0; i < 4; i++) { const f = new T.Mesh(new T.PlaneGeometry(1.5 - i * 0.2, 1.35 - i * 0.12), this.fire); f.position.set((i - 1.5) * 0.24, 0.78, -2.5 + i * 0.03); scene.add(f); (this.fl = this.fl || []).push(f); }
    this.L = new T.PointLight(col(1, 0.42, 0.12), 5, 9, 2); this.L.position.set(0, 0.7, -2.1); this.L.castShadow = true; this.L.shadow.mapSize.set(1024, 1024); this.L.shadow.radius = 6; this.L.shadow.bias = -0.002; scene.add(this.L);
    const gl = glow(col(1, 0.4, 0.1), 5, 0.5); gl.position.set(0, 0.9, -2.3); scene.add(gl); this.lueur = gl;
    // la guirlande de sapin et ses petites lumières sur le manteau
    const gar = new T.Mesh(sweep([[-1.6, 2.36, -2.5], [-0.9, 2.3, -2.45], [0, 2.36, -2.45], [0.9, 2.3, -2.45], [1.6, 2.36, -2.5]], (u) => 0.1 * Math.sin(Math.PI * u) + 0.02, { n: 40, m: 10 }), matte(col(0.02, 0.09, 0.05), 1)); scene.add(gar);
    for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9, x = lerp(-1.6, 1.6, u), y = 2.38; const g2 = glow(i % 2 ? col(1, 0.75, 0.3) : col(1, 0.25, 0.15), 0.28, 2.2); g2.position.set(x, y, -2.33); scene.add(g2); }
    // le fauteuil, de dos, au premier plan : un dossier rond et deux accoudoirs
    const velvet = rimmed(matte(col(0.2, 0.025, 0.03), 0.9), [0.9, 0.3, 0.08], 2.2);
    const back = new T.Mesh(loft([{ y: 0, rx: 0.62, rz: 0.2 }, { y: 0.5, rx: 0.68, rz: 0.24 }, { y: 1.05, rx: 0.6, rz: 0.2 }, { y: 1.3, rx: 0.38, rz: 0.13 }, { y: 1.36, rx: 0.02 }], { n: 20, m: 36 }), velvet); back.position.set(1.15, 0.35, 1.45); back.rotation.y = -0.35; back.castShadow = true; scene.add(back);
    for (const sd of [-1, 1]) { const ear = new T.Mesh(loft([{ y: 0, rx: 0.13, rz: 0.3 }, { y: 0.5, rx: 0.15, rz: 0.36 }, { y: 0.95, rx: 0.12, rz: 0.3 }, { y: 1.1, rx: 0.02, rz: 0.05 }], { n: 16, m: 20 }), velvet); ear.position.set(1.15 + sd * 0.6, 0.45, 1.2); ear.rotation.y = -0.35; ear.castShadow = true; scene.add(ear); }
    // un bonnet rouge posé sur le dossier : quelqu'un est assis là
    this.tete = new T.Group(); this.tete.position.set(1.12, 1.5, 1.42); scene.add(this.tete); const surT = (m, x, y, z) => { m.position.set(x - 1.12, y - 1.5, z - 1.42); this.tete.add(m); return m; };
    const hatR = new T.Mesh(pengKit().hat, matte(col(0.5, 0.03, 0.03), 0.95)); hatR.scale.setScalar(1.25); hatR.rotation.set(-0.25, 0, 0.25); surT(hatR, 1.1, 1.68, 1.42); const pomR = new T.Mesh(pengKit().pom, pengKit().white); pomR.scale.setScalar(1.3); surT(pomR, 1.02, 2.0, 1.22); const rimR = new T.Mesh(pengKit().rim, pengKit().white); rimR.scale.setScalar(1.27); rimR.rotation.set(-0.25, 0, 0.25); surT(rimR, 1.1, 1.68, 1.42);
    // la fenêtre : la nuit bleue et la neige
    const win = new T.Mesh(new T.PlaneGeometry(1.5, 2.0), new T.MeshBasicMaterial({ color: col(0.05, 0.14, 0.34) })); win.position.set(-3.4, 2.2, -2.97); scene.add(win); const wg = glow(col(0.2, 0.45, 1), 4, 0.35); wg.position.set(-3.4, 2.2, -2.8); scene.add(wg);
    for (const [w, h, x, y] of [[1.7, 0.09, 0, 0], [0.09, 2.2, 0, 0], [1.7, 0.1, 0, 1.05], [1.7, 0.1, 0, -1.05], [0.1, 2.2, 0.8, 0], [0.1, 2.2, -0.8, 0]]) { const b = new T.Mesh(new T.BoxGeometry(w, h, 0.08), dark); b.position.set(-3.4 + x, 2.2 + y, -2.93); scene.add(b); }
    const fill = new T.PointLight(col(0.2, 0.4, 1), 0.9, 7, 2); fill.position.set(-3, 2.4, -1.6); scene.add(fill); scene.add(new T.AmbientLight(col(0.08, 0.05, 0.05), 0.15)); },
  update(t) { this.fire.uniforms.t.value = t; this.L.intensity = 5 * (0.85 + 0.15 * Math.sin(t * 11) * Math.sin(t * 7.3) + 0.08 * Math.sin(t * 23)); const u = sm(0, 7.66, t); look(lerp(-0.5, -0.1, u), lerp(1.55, 1.4, u), lerp(4.9, 3.7, u), 0.25, 1.25, -2.5, 34); } };

// p02 : l'Étoile se brise. Le grand sapin vu d'en bas, l'étoile éclate en vingt-quatre éclats.
PLANS.p02 = { dur: 5.35, fadeIn: 0, fadeOut: 0, halo: 1.0, build() { this.sky = makeSky({ au: 0.7 }); scene.fog = new T.FogExp2(col(0.035, 0.07, 0.13), 0.006);
    const hf = (x, z) => 0.6 * fbm(x * 0.05, z * 0.05, 4) - 0.3; terrain(300, 160, hf); mountains({ r: 320, h: 80, seed: 5 }); const L = moon([20, 30, -40], 1.5, { size: 40 });
    const fir = new T.Mesh(firGeo(3, 11), FIRM); fir.scale.set(26, 34, 26); fir.position.y = -1; fir.castShadow = true; scene.add(fir);
    const rd = rng(8); for (let i = 0; i < 90; i++) { const u = i / 90, y = lerp(5, 28, u), r = lerp(9.6, 1.6, Math.pow(u, 0.9)) * 0.86, a = u * 30 + rd() * 0.4; const c = [col(1, 0.7, 0.25), col(1, 0.25, 0.15), col(0.3, 0.7, 1)][i % 3]; const g = glow(c, 0.9, 2.4); g.position.set(Math.sin(a) * r, y, Math.cos(a) * r); scene.add(g); }
    const fl = []; for (let i = 0; i < 26; i++) { const s = i % 2 ? -1 : 1, x = s * (16 + rd() * 60), z = -10 - rd() * 90; fl.push([x, hf(x, z), z, 4 + rd() * 5]); } forest(fl);
    this.star = new T.Mesh(starGeo(1.9), goldMat(5)); this.star.position.set(0, 34.6, 0); scene.add(this.star); this.sg = glow(GOLD, 9, 1.4); this.sg.position.copy(this.star.position); scene.add(this.sg);
    this.sl = new T.PointLight(GOLD, 5, 60, 2); this.sl.position.set(0, 35, 2); scene.add(this.sl);
    this.sh = []; const sgm = shardGeo(0.42); for (let i = 0; i < 24; i++) { const m = new T.Mesh(sgm, goldMat(6)); const a = i / 24 * Math.PI * 2 + rd(), el = (rd() - 0.25) * 1.3; m.dir = new T.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el) * 0.8 + 0.25, Math.sin(a) * Math.cos(el) * 0.7 + 0.35); m.sp = 13 + rd() * 16; m.rs = [rd() * 6, rd() * 6]; m.g = glow(GOLD, 3.2, 1.6); scene.add(m, m.g); this.sh.push(m); }
    this.snow = snowfall(1200, [60, 40, 60], { size: 0.22 }); },
  white(t) { return 0.85 * Math.exp(-Math.pow((t - 1.95) / 0.12, 2)); },
  update(t) { this.sky.uniforms.t.value = t; const T0 = 1.95, k = t - T0, pre = sm(0.5, T0, t);
    this.star.visible = k < 0; this.star.rotation.y = t * 0.6; this.star.rotation.z = pre * Math.sin(t * 50) * 0.06; this.star.material.emissiveIntensity = 5 + pre * 9; this.sg.material.opacity = k < 0 ? 1 : Math.max(0, 1 - k * 1.5); this.sg.scale.setScalar(9 + pre * 9 + Math.max(0, k) * 30); this.sl.intensity = k < 0 ? 5 + pre * 10 : 22 * Math.exp(-k * 1.2);
    for (const m of this.sh) { m.visible = m.g.visible = k >= 0; if (k < 0) continue; const d = m.sp * (1 - Math.exp(-k * 0.9)) * 1.6 + k * 2.5; m.position.set(m.dir.x * d, 34.6 + m.dir.y * d - 0.55 * k * k, m.dir.z * d); m.rotation.set(m.rs[0] + k * 5, m.rs[1] + k * 3.3, 0); m.g.position.copy(m.position); }
    const u = sm(0, 5.35, t); look(lerp(7, 9.5, u), 1.6, lerp(30, 34, u), 0, lerp(24, 27, u), 0, 46); this.snow.tick(t, new T.Vector3(8, 0, 20)); } };

// p04 : « derrière ce manchot, il y avait vous » : par les yeux de Flocon, il regarde ses ailerons puis relève la tête
// le corps de Flocon vu par ses propres yeux : ailerons à deux faces (dessus bleu nuit, dessous clair), écharpe et son pan,
// pattes avancées pour qu'on les voie dépasser sous le ventre quand il baisse les yeux
function povBody(o = {}) { const p = penguin({ h: o.h || 0.62, head: false }); p.scarf.visible = o.scarf !== false; p.tail.visible = o.scarf !== false; 
  p.fl.position.z = 0.09; p.fr.position.z = 0.09; p.footL.position.set(-0.12, 0.012, 0.44); p.footR.position.set(0.12, 0.012, 0.44); p.footL.scale.setScalar(1.15); p.footR.scale.setScalar(1.15); scene.add(p); return p; }
// ailerons « vus de ses yeux » : épais, arrondis, face intérieure claire, bord sombre. Leur pivot est un peu devant l'œil
// (tricherie de caméra : les vrais ailerons du modèle sont derrière lui et n'entrent jamais dans le cadre).
let POVFG = null, POVFM = null;
function povFlipGeo() { if (POVFG) return POVFG; const g = new T.SphereGeometry(1, 64, 96), p = g.attributes.position, c = [], L = 0.48, W = 0.19, TK = 0.075;
  // forme de nageoire : large et arrondie à la base, effilée au bout, un peu courbe ; dessus noir bleuté, dessous blanc, liseré sombre
  const dark = col(0.018, 0.024, 0.05), light = col(0.93, 0.93, 0.91), tmp = new T.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), r = Math.sqrt(Math.max(1e-9, 1 - y * y)), ph = g.attributes.uv.getX(i) * 2 * Math.PI, cx = r < 1e-3 ? -Math.cos(ph) : p.getX(i) / r, cz = r < 1e-3 ? Math.sin(ph) : p.getZ(i) / r, u = (1 + y) / 2, s = Math.sqrt(Math.sin(Math.PI * u));
    const w = W * s * (1 - 0.66 * u), th = TK * s * (1 - 0.6 * u);
    p.setXYZ(i, cx * w + 0.09 * u * u, u * L, cz * th + 0.05 * u * u - 0.025 * cx * cx * Math.min(1, w / 0.09));
    const k = Math.max(sm(-0.35, 0.05, cz), sm(0.14, 0.05, u)); tmp.copy(light).lerp(dark, k); c.push(tmp.r, tmp.g, tmp.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return (POVFG = g); }
function povFlippers(p) { p.fl.visible = false; p.fr.visible = false;
  const mat = POVFM || (POVFM = matte(col(1, 1, 1), 0.88, { vertexColors: true, envMapIntensity: 0.12 }));   // mat, opaque
  return [1, -1].map((s) => { const A = new T.Group(), B = new T.Group(), M = new T.Mesh(povFlipGeo(), mat); A.position.set(s * 0.27, 0.6, 0.34); A.add(B); B.add(M); p.add(A); M.castShadow = true;
    M.scale.x = s;   // côté droit en miroir
    // raise : 0 = vers le haut, π/2 = droit devant, π = pendant ; yaw : vers l'intérieur ; roll : rotation autour de l'aileron
    return { A, B, M, s, set(raise, yaw, roll) { A.rotation.y = -s * yaw; B.rotation.x = raise; M.rotation.y = s * roll; } }; }); }
// une empreinte de manchot (trois doigts vers l'avant), en texture douce posée sur la neige
let PRINT = null;
function printTex() { if (PRINT) return PRINT; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.filter = 'blur(1.5px)'; g.strokeStyle = 'rgba(255,255,255,1)'; g.lineCap = 'round';
  g.lineWidth = 16; for (const a of [-0.55, 0, 0.55]) { g.beginPath(); g.moveTo(64, 92); g.lineTo(64 + Math.sin(a) * 44, 92 - Math.cos(a) * 48); g.stroke(); } g.beginPath(); g.ellipse(64, 92, 18, 14, 0, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
  return (PRINT = new T.CanvasTexture(c)); }
function footprints(pts, hf, size = 0.11) { const m = new T.MeshStandardMaterial({ color: col(0.1, 0.16, 0.34), alphaMap: printTex(), transparent: true, opacity: 0.62, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }), geo = new T.PlaneGeometry(size, size);
  pts.forEach(([x, z, a]) => { const q = new T.Mesh(geo, m); q.rotation.set(-Math.PI / 2, 0, a); q.position.set(x, hf(x, z) + 0.006, z); scene.add(q); }); }
// place la caméra dans la tête de p : lacet et tangage du regard (radians), balancement de la marche
function povCam(p, yaw, pitch, o = {}) { const h = p.scale.x, e = new T.Vector3(0, (o.ey || 0.95) * h + (o.bob || 0), (o.ez || 0.27) * h).applyAxisAngle(new T.Vector3(0, 1, 0), p.rotation.y).add(p.position); cam.position.copy(e); const a = p.rotation.y + yaw; cam.up.set(Math.sin(o.roll || 0) * Math.cos(a), Math.cos(o.roll || 0), -Math.sin(o.roll || 0) * Math.sin(a)); cam.lookAt(e.x + Math.sin(a) * Math.cos(pitch), e.y + Math.sin(pitch), e.z + Math.cos(a) * Math.cos(pitch)); cam.fov = o.fov || 74; cam.near = 0.02; }
PLANS.p04 = { dur: 6.46, fadeIn: 0, fadeOut: 0, build() { this.sky = makeSky({ au: 0.8 }); scene.fog = new T.FogExp2(col(0.035, 0.07, 0.13), 0.012);
    const hf = (x, z) => 0.5 * fbm(x * 0.06 + 3, z * 0.06, 4) + 0.1 * fbm(x * 0.4, z * 0.4, 3) + 0.025 * fbm(x * 2.2, z * 2.2, 3) - 0.3; this.hf = hf; terrain(240, 300, hf, snowMat(70)); mountains({ r: 300, h: 70, seed: 2, mask: (a) => 0.25 + 0.75 * sm(0.6, 1, Math.abs(Math.cos(a))) });
    const L = moon([10, 14, 24], 1.1); this.p = povBody(); this.p.rotation.y = Math.PI; this.p.position.set(0, hf(0, 0) - 0.01, 0); { const inv = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); this.p.headG.visible = true; this.p.headG.children.forEach((m) => { m.material = inv; }); }   // sa tête ne se voit pas mais elle fait de l'ombre (bonnet et pompon)
    this.fl = povFlippers(this.p); this.fl.forEach((f) => f.A.position.set(f.s * 0.3, 0.6, 0.18));
    // ses traces : il est arrivé par la droite en arrondi, puis s'est tourné vers la lueur
    const tr = []; for (let i = 0; i < 26; i++) { const u = 1 - i / 25, x = -3.2 * Math.pow(u, 1.4), z = -1.1 * Math.sin(Math.PI * u * 0.9) * u + 0.05, dx = -3.2 * 1.4 * Math.pow(u + 0.01, 0.4), dz = -1.1 * (Math.sin(Math.PI * u * 0.9) + Math.PI * 0.9 * u * Math.cos(Math.PI * u * 0.9)), a = Math.atan2(dx, dz), sd = i % 2 ? 1 : -1;
      if (i < 25) tr.push([x + Math.cos(a) * 0.055 * sd, z - Math.sin(a) * 0.055 * sd, a + Math.PI]); } footprints(tr, hf);
    const rd = rng(4), list = []; for (let i = 0; i < 70; i++) { const s = rd() < 0.5 ? -1 : 1, x = s * (7 + rd() * 50), z = -14 - rd() * 80; list.push([x, hf(x, z), z, 3 + rd() * 4]); } forest(list);
    const fill = new T.PointLight(col(1, 0.88, 0.74), 0.24, 3, 1.4); fill.position.set(0, 1.0, -1.5); scene.add(fill); this.door = glow(col(1, 0.7, 0.3), 14, 1.6); this.door.position.set(0, 1.5, -60); scene.add(this.door); this.snow = snowfall(900, [30, 12, 30], { size: 0.07 }); },
  update(t) { this.sky.uniforms.t.value = t; const p = this.p, br = Math.sin(t * 1.6);
    // il baisse les yeux (ventre, pattes), lève lentement ses deux ailerons devant lui, les tourne un peu, puis relève la tête vers la lueur
    const dn = sm(0.15, 1.3, t) * (1 - sm(3.9, 5.2, t)), up = sm(0.8, 2.9, t) * (1 - 0.6 * sm(4.0, 5.6, t));
    this.fl.forEach((f, i) => { const tw = Math.sin(Math.PI * sm(2.5 + 0.2 * i, 4.0 + 0.2 * i, t)); f.set(lerp(Math.PI - 0.12, 1.22, up) + 0.03 * Math.sin(t * 1.4 + i * 2), lerp(0.05, 0.26, up), lerp(Math.PI - 0.3, Math.PI + 0.2, up) - 1.5 * tw); });   // dessus noir en montant, puis il les tourne : le dessous blanc
    p.rotation.z = 0.02 * Math.sin(t * 1.1); povCam(p, 0.1 * Math.sin(2 * Math.PI * sm(2.4, 4.1, t)), lerp(0.03, -0.9, dn) + 0.42 * up * dn + 0.015 * Math.sin(t * 1.3), { fov: 76, bob: 0.004 * br, ez: 0.1, ey: 0.95 }); this.snow.tick(t, cam.position); } };

// p05 : les portes de neuf heures : une file d'arches de glace dans la neige, la première s'ouvre sur une lumière dorée
PLANS.p05 = { dur: 6.48, fadeIn: 0, fadeOut: 0, halo: 1.0, build() { this.sky = makeSky({ au: 0.6 }); scene.fog = new T.FogExp2(col(0.035, 0.07, 0.13), 0.014);
    const hf = (x, z) => 0.35 * fbm(x * 0.06 + 9, z * 0.06, 4) - 0.2 + 0.02 * Math.abs(x) * sm(2, 10, Math.abs(x)); terrain(240, 220, hf, snowMat(60)); mountains({ r: 300, h: 70, seed: 7 }); moon([-16, 12, -26], 1.7);
    const ice = iceMat(2, { color: col(0.1, 0.25, 0.4), rough: 0.2 }), arch = sweep([[-1.15, 0, 0], [-1.2, 1.5, 0], [-0.8, 2.5, 0], [0, 2.95, 0], [0.8, 2.5, 0], [1.2, 1.5, 0], [1.15, 0, 0]], (u) => 0.17 + 0.012 * Math.sin(u * 23), { n: 60, m: 14 });
    // la file des 18 arches suit un grand arc qui tourne vers la gauche : arrivé en diagonale par la droite, on la voit s'enfoncer dans la brume
    this.doors = []; for (let i = 0; i < 18; i++) { const th = i * 0.09, x = -60 + 60 * Math.cos(th), z = -9 - 60 * Math.sin(th), y = hf(x, z) - 0.1, fx = Math.sin(th), fz = Math.cos(th); const a = new T.Mesh(arch, ice); a.position.set(x, y, z); a.rotation.y = th; a.castShadow = true; scene.add(a);
      const pm = new T.MeshBasicMaterial({ color: col(1.3, 0.8, 0.3), transparent: true, opacity: 0, side: T.DoubleSide, fog: false, blending: T.AdditiveBlending, depthWrite: false });   // un voile de lumière : on voit la file à travers const sh = new T.Shape(); sh.moveTo(-1.0, 0); sh.lineTo(-1.02, 1.5); sh.quadraticCurveTo(-0.9, 2.65, 0, 2.72); sh.quadraticCurveTo(0.9, 2.65, 1.02, 1.5); sh.lineTo(1.0, 0); const pl = new T.Mesh(new T.ShapeGeometry(sh, 16), pm); pl.position.set(x, y, z); pl.rotation.y = th; scene.add(pl);
      const g = glow(col(1, 0.66, 0.25), 5, 0.7); g.position.set(x + 0.2 * fx, y + 1.5, z + 0.2 * fz); scene.add(g); const l = i < 3 ? new T.PointLight(col(1, 0.6, 0.22), 0, 22, 2) : null; if (l) { l.position.set(x + 1.2 * fx, y + 1.4, z + 1.2 * fz); scene.add(l); } this.doors.push({ pm, g, l, i }); }
    this.p = povBody(); this.p.rotation.y = Math.PI; this.hf = hf; this.snow = snowfall(900, [30, 12, 30], { size: 0.07 }); },
  white(t) { return sm(4.95, 6.1, t); },   // le blanc monte pendant qu'il traverse la première arche (vers 5,4 s)
  update(t) { this.sky.uniforms.t.value = t; for (const d of this.doors) { const o = sm(1.75 + d.i * 0.13, 2.85 + d.i * 0.13, t) * (d.i === 0 ? 1 : 0.55); d.pm.opacity = o * 0.5; d.g.material.opacity = o; if (d.l) d.l.intensity = o * 3.5; }
    // il arrive en diagonale par la droite et entre dans la première arche (courbe de Bézier, tangente = direction du regard)
    const u = t / 6.35, P = [[3.2, -1.5], [0.9, -5.5], [-0.25, -9.7]], bz = (k) => (1 - u) * (1 - u) * P[0][k] + 2 * u * (1 - u) * P[1][k] + u * u * P[2][k], tg = (k) => 2 * (1 - u) * (P[1][k] - P[0][k]) + 2 * u * (P[2][k] - P[1][k]);
    const x = bz(0), z = bz(1), ph = t * 6.2; this.p.position.set(x, this.hf(x, z) - 0.01, z); this.p.rotation.y = Math.atan2(tg(0), tg(1)); pengWalk(this.p, ph, 0.9); this.p.fl.rotation.x -= 0.35; this.p.fr.rotation.x -= 0.35;
    povCam(this.p, 0.22 * (1 - sm(1.6, 4.5, t)) + 0.03 * Math.sin(ph), 0.08 + 0.02 * Math.sin(ph * 2), { fov: 70, bob: 0.02 * Math.abs(Math.sin(ph)), roll: 0.025 * Math.sin(ph) }); this.snow.tick(t, cam.position); } };

// p06 : le lac gelé, le bec dans le vent : le bobsleigh, par les yeux de Flocon
PLANS.p06 = { dur: 3.53, fadeIn: 0, fadeOut: 0, blur: 16, shutter: 1 / 20, halo: 0.7, expo: 0.8, build() { this.sky = makeSky({ au: 0.7 }); scene.fog = new T.FogExp2(col(0.035, 0.07, 0.13), 0.009);
    const px = (z) => Math.sin(z * 0.021) * 16 + Math.sin(z * 0.047 + 1) * 5, py = (z) => z * 0.085; this.px = px; this.py = py; // la piste descend vers -z
    const L = 620, n = 520, M = 96, pos = [], colr = [], idx = [];
    for (let i = 0; i <= n; i++) { const z = -i / n * L, cx = px(z), cy = py(z); for (let j = 0; j <= M; j++) { const u = (j / M - 0.5) * 2, x = u * 13, ax = Math.abs(x), wall = sm(1.5, 3.4, ax), y = wall * (1.5 + 0.9 * sm(3.4, 9, ax)) + 0.35 * fbm(x * 0.3 + 7, z * 0.07, 3) * sm(2.6, 6, ax) + 0.02 * (ax * ax) * (1 - wall) + 0.22 * wall * (1 - sm(4.5, 7, ax)) * fbm(x * 1.6 + 3, z * 0.35, 3); pos.push(cx + x, cy + y, z);
      const ice = 1 - sm(1.3, 2.3, ax), wi = sm(1.6, 2.6, ax) * (1 - sm(5.5, 8, ax)), f1 = fbm(x * 2.2 + 3, z * 0.03, 3), st = 0.55 + 0.8 * f1 + 0.5 * Math.pow(fbm(x * 3.5 + 11, z * 0.02, 2), 5) * 8;
      colr.push(lerp(lerp(0.8, 0.16, wi) * st, 0.1, ice), lerp(lerp(0.86, 0.36, wi) * st, 0.3, ice), lerp(lerp(0.96, 0.68, wi) * st, 0.5, ice)); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + 1, c = a + M + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(colr, 3)); g.setIndex(idx); g.computeVertexNormals();
    const tm = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.15, envMapIntensity: 1.0, normalMap: SNOW_N, normalScale: new T.Vector2(0.3, 0.3) }); SNOW_N.repeat.set(8, 60); const tr = new T.Mesh(g, tm); tr.receiveShadow = true; scene.add(tr);
    mountains({ r: 520, h: 130, seed: 4 }); const mo = moon([-30, 28, -60], 1.1, { size: 60, amb: 0.4 }); this.mo = mo;
    const rd = rng(6), fl = []; for (let i = 0; i < 230; i++) { const z = -rd() * L, s = rd() < 0.5 ? -1 : 1, x = px(z) + s * (5.5 + rd() * 26); fl.push([x, py(z) + 2.2, z, 5 + rd() * 6]); } forest(fl);
    this.lan = []; for (let i = 0; i < 44; i++) { const z = -8 - i * 14, s = i % 2 ? -1 : 1, x = px(z) + s * 3.6, y = py(z) + 3.4; const post = new T.Mesh(sweep([[0, -1.9, 0], [0, 0, 0], [-s * 0.5, 0.35, 0]], () => 0.06, { n: 10, m: 8 }), matte(col(0.03, 0.03, 0.04), 0.8)); post.position.set(x, y, z); scene.add(post); const gl = glow(col(1, 0.62, 0.22), 1.5, 1.8); gl.position.set(x - s * 0.55, y + 0.2, z); scene.add(gl); this.lan.push([x - s * 0.55, y + 0.2, z]); }
    this.pl = [0, 1, 2].map(() => { const l = new T.PointLight(col(1, 0.6, 0.2), 0.9, 18, 2); scene.add(l); return l; });
    // le bob : un capot rouge profilé, deux poignées, les ailerons de Flocon dessus
    this.bob = new T.Group(); scene.add(this.bob); const cowl = new T.Mesh(loft([{ y: 0, rx: 0.36, rz: 0.2 }, { y: 0.3, rx: 0.4, rz: 0.24 }, { y: 0.75, rx: 0.34, rz: 0.2 }, { y: 1.1, rx: 0.2, rz: 0.12 }, { y: 1.28, rx: 0.02 }], { n: 26, m: 40 }), new T.MeshPhysicalMaterial({ color: col(0.5, 0.02, 0.025), roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.4, envMapIntensity: 0.8 })); cowl.rotation.x = Math.PI / 2 - 0.08; cowl.position.set(0, -0.36, 0.15); this.bob.add(cowl);
    const bar = new T.Mesh(sweep([[-0.3, -0.25, 0.42], [-0.26, -0.13, 0.5], [0.26, -0.13, 0.5], [0.3, -0.25, 0.42]], () => 0.02, { n: 20, m: 8 }), new T.MeshStandardMaterial({ color: col(0.6, 0.62, 0.66), roughness: 0.25, metalness: 1 })); this.bob.add(bar);
    this.fp = povBody({ h: 0.62 }); scene.remove(this.fp); this.bob.add(this.fp); this.fp.position.set(0, -0.6, 0.0); this.ff = povFlippers(this.fp); this.ff.forEach((f) => { f.A.position.set(f.s * 0.435, 0.82, 0.68); f.A.scale.setScalar(1.12); });
    this.snow = snowfall(1400, [26, 14, 60], { size: 0.08 }); },
  update(t) { t += 0.9; this.sky.uniforms.t.value = t; const z = -30 - t * 31, e = 0.6, dx = (this.px(z - e) - this.px(z + e)) / (2 * e), ddx = (this.px(z - 6) - 2 * this.px(z) + this.px(z + 6)) / 36, yaw = Math.atan2(-dx, 1), roll = cl(ddx * 5, -0.3, 0.3);
    const x = this.px(z) - ddx * 3, y = this.py(z) + 0.66 + 0.012 * Math.sin(t * 31) + Math.abs(ddx) * 3; this.bob.position.set(x, y, z); this.bob.rotation.set(0, Math.PI + Math.atan2(dx, 1) , 0); this.bob.rotateZ(-roll); this.bob.rotateX(0.085);
    const la = yaw * 0.0 + ddx * 3.5 + 0.03 * Math.sin(t * 1.7), a = Math.PI + Math.atan2(dx, 1) + la; cam.position.set(x, y + 0.24, z); this.ff.forEach((f, i) => f.set(Math.PI / 2 + 0.3 + 0.015 * Math.sin(t * 29 + i), 0.2, Math.PI - 0.7)); cam.up.set(Math.sin(roll) * Math.cos(a), Math.cos(roll), 0); cam.lookAt(x + Math.sin(a) * 10, y - 0.45 + 0.1 * Math.sin(t * 0.9), z + Math.cos(a) * 10); cam.fov = 86; cam.near = 0.03;
    const near = this.lan.filter((l) => l[2] < z + 6).slice(0, 3); near.forEach((l, i) => this.pl[i].position.set(l[0], l[1], l[2])); this.mo.target.position.set(x, y, z - 20); this.mo.position.set(x - 30, y + 28, z - 80); this.snow.tick(t, cam.position, [0.2, -0.6, 0]); } };

// p07 : le Yéti. Contre-plongée : une masse voûtée dans le blizzard, Flocon tout petit devant.
function yeti() { const g = new T.Group(), fur = rimmed(new T.MeshStandardMaterial({ color: col(0.07, 0.09, 0.13), roughness: 1, normalMap: nmap(256, tile((x, y) => fbm(x * 3, y * 26, 4)), 4, 3, 2), normalScale: new T.Vector2(1.2, 1.2), envMapIntensity: 0.4 }), [0.45, 0.65, 1.0], 2.2);
  const add = (geo, x, y, z) => { const m = new T.Mesh(geo, fur); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  add(loft([{ y: 0, rx: 1.5, rz: 1.2 }, { y: 1.2, rx: 2.3, rz: 1.8 }, { y: 3.2, rx: 2.9, rz: 2.2, cz: 0.3 }, { y: 5.2, rx: 3.1, rz: 2.3, cz: 0.9 }, { y: 6.6, rx: 2.4, rz: 1.9, cz: 1.5 }, { y: 7.4, rx: 1.2, rz: 1.1, cz: 1.9 }, { y: 7.7, rx: 0.05, cz: 2 }], { n: 40, m: 48, shape: (a, v) => 1 + 0.05 * Math.sin(a * 5 + v * 9) + 0.035 * Math.sin(a * 23 + v * 40) * Math.sin(v * 31) }), 0, 0, 0);
  add(loft([{ y: 0, rx: 0.9, rz: 0.9 }, { y: 0.7, rx: 1.25, rz: 1.2 }, { y: 1.5, rx: 1.15, rz: 1.1 }, { y: 2.1, rx: 0.6, rz: 0.6 }, { y: 2.3, rx: 0.03 }], { n: 24, m: 36 }), 0, 5.6, 2.1).rotation.x = 0.35;
  for (const s of [-1, 1]) { add(sweep([[s * 2.2, 6.3, 1.0], [s * 3.5, 5.0, 1.5], [s * 3.8, 2.6, 2.4], [s * 3.4, 0.6, 3.1]], (u) => 1.45 - 0.55 * u + 0.6 * sm(0.72, 1, u), { n: 30, m: 24 }), 0, 0, 0); add(sweep([[s * 1.3, 1.6, 0.2], [s * 1.6, 0.7, 0.5], [s * 1.7, 0, 0.8]], () => 1.0, { n: 10, m: 18 }), 0, 0, 0); }
  const sh = new T.Mesh(shardGeo(0.3), new T.MeshBasicMaterial({ color: col(0.9, 2.2, 4) })); sh.position.set(0, 7.25, 3.25); sh.rotation.x = 0.3; g.add(sh); const gg = glow(col(0.3, 0.6, 1), 3.4, 1.6); gg.position.copy(sh.position); g.add(gg);
  for (const s of [-1, 1]) { const e = glow(col(0.55, 0.8, 1), 0.7, 2.6); e.position.set(s * 0.5, 6.65, 3.22); g.add(e); } return g; }
PLANS.p07 = { dur: 4.12, fadeIn: 0, fadeOut: 0, build() { this.sky = makeSky({ au: 0.25, braise: 0.3 }); scene.fog = new T.FogExp2(col(0.06, 0.1, 0.17), 0.05);
    const hf = (x, z) => 0.5 * fbm(x * 0.08, z * 0.08, 4) - 0.25; terrain(160, 160, hf, snowMat(40)); const L = moon([8, 18, -30], 3.2, { size: 20, amb: 0.22, bias: -0.00012 }); L.target.position.set(0, 3, -8);
    this.y = yeti(); this.y.position.set(0, hf(0, -9) - 0.4, -9); scene.add(this.y); this.p = penguin({ h: 0.73 }); this.p.position.set(0.5, groundY(0.5, 0.2), 0.2); this.p.rotation.y = Math.PI - 0.12; scene.add(this.p); this.p.headG.rotation.x = 0.0;
    this.snow = snowfall(2600, [30, 16, 30], { size: 0.1, op: 0.9 }); },
  update(t) { this.sky.uniforms.t.value = t; const br = Math.sin(t * 1.1); this.y.scale.set(1, 1 + 0.012 * br, 1); this.y.rotation.x = 0.03 + 0.012 * br; this.p.fl.rotation.z = -0.5 - 0.05 * Math.sin(t * 9); this.p.fr.rotation.z = 0.5 + 0.05 * Math.sin(t * 9 + 1);
    const u = sm(0, 4.12, t); look(lerp(1.5, 1.2, u), 0.2, lerp(3.0, 2.5, u), -0.3, lerp(3.4, 4.0, u), -8, 50); this.snow.tick(t, cam.position, [3.5, -0.9, 0.6]); } };

// maison du village : murs arrondis, toit lourd de neige, fenêtres chaudes
const sq = (a, k = 6) => 1 / Math.pow(Math.pow(Math.abs(Math.sin(a)), k) + Math.pow(Math.abs(Math.cos(a)), k), 1 / k);
function house(w, d, h, seed) { const g = new T.Group(), rd = rng(seed), wallC = [col(0.16, 0.05, 0.04), col(0.15, 0.1, 0.06), col(0.06, 0.09, 0.14), col(0.11, 0.11, 0.12)][seed % 4];
  const walls = new T.Mesh(loft([{ y: 0, rx: w / 2, rz: d / 2 }, { y: h, rx: w / 2, rz: d / 2 }], { n: 4, m: 64, shape: (a) => sq(a, 10) }), matte(wallC, 0.9)); walls.castShadow = true; walls.receiveShadow = true; g.add(walls);
  const roof = new T.Mesh(loft([{ y: 0, rx: w * 0.6, rz: d * 0.62 }, { y: 0.14, rx: w * 0.62, rz: d * 0.64 }, { y: h * 0.45, rx: w * 0.36, rz: d * 0.5 }, { y: h * 0.8, rx: w * 0.1, rz: d * 0.4 }, { y: h * 0.88, rx: 0.02, rz: d * 0.3 }], { n: 20, m: 64, shape: (a, v) => sq(a, 5) * (1 + 0.03 * Math.sin(a * 9 + seed)) }), snowMat(3)); roof.position.y = h - 0.05; roof.castShadow = true; g.add(roof);
  const wm = new T.MeshBasicMaterial({ color: col(2.6, 1.5, 0.5) }), fr = matte(col(0.05, 0.03, 0.02), 0.8);
  for (const [sx, wy] of [[-1, 0.55], [1, 0.55]]) { const wn = new T.Mesh(new T.PlaneGeometry(0.55, 0.7), wm); wn.position.set(sx * w * 0.24, h * wy, d / 2 + 0.012); g.add(wn); for (const [bw, bh] of [[0.62, 0.05], [0.05, 0.76]]) { const b = new T.Mesh(new T.BoxGeometry(bw, bh, 0.04), fr); b.position.copy(wn.position); b.position.z += 0.01; g.add(b); } const gl = glow(col(1, 0.6, 0.22), 2.2, 0.8); gl.position.set(sx * w * 0.24, h * wy, d / 2 + 0.25); g.add(gl); }
  const ch = new T.Mesh(loft([{ y: 0, rx: 0.22 }, { y: 0.9, rx: 0.2 }, { y: 0.98, rx: 0.26 }, { y: 1.08, rx: 0.2 }], { n: 10, m: 24, shape: (a) => sq(a, 8) }), matte(col(0.16, 0.1, 0.09), 0.95)); ch.position.set(w * 0.2, h * 1.35, -d * 0.1); g.add(ch); g.chim = new T.Vector3(w * 0.2, h * 1.35 + 1.1, -d * 0.1); return g; }
// fumée de cheminée : des bouffées douces qui montent et s'étirent dans le vent
let SMOKE = null;
function smokeTex() { if (SMOKE) return SMOKE; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), rd = rng(5);
  for (let i = 0; i < 9; i++) { const x = 64 + (rd() - 0.5) * 40, y = 64 + (rd() - 0.5) * 40, r = 22 + rd() * 22, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  return (SMOKE = new T.CanvasTexture(c)); }
function chimneySmoke(pos, n = 9) { const ps = []; for (let k = 0; k < n; k++) { const s = new T.Sprite(new T.SpriteMaterial({ map: smokeTex(), color: col(0.6, 0.63, 0.72), transparent: true, depthWrite: false, opacity: 0 })); scene.add(s); ps.push(s); }
  return { tick(t) { ps.forEach((s, k) => { const u = (((t * 0.22 + k / n + pos.x * 0.37) % 1) + 1) % 1; s.position.set(pos.x + u * u * 1.6 + 0.1 * Math.sin(t * 1.3 + k), pos.y + u * 2.6, pos.z - u * 0.3); s.scale.setScalar(0.45 + u * 2.1); s.material.opacity = 0.9 * sm(0, 0.1, u) * Math.pow(1 - u, 1.3); s.material.rotation = k + u * 0.8; }); } }; }
// le petit traîneau de Flocon, vu de ses yeux : patins relevés, plateau, rambarde rouge, deux paquets (repère du manchot, décalé de -0,19)
function povSled(p) { const g = new T.Group(); g.position.y = -0.19; p.add(g); const wood = matte(col(0.32, 0.15, 0.06), 0.7), steel = new T.MeshStandardMaterial({ color: col(0.6, 0.62, 0.66), roughness: 0.3, metalness: 1 }),
    lac = new T.MeshPhysicalMaterial({ color: col(0.45, 0.04, 0.03), roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.3, envMapIntensity: 0.8 });
  for (const s of [-1, 1]) { g.add(new T.Mesh(sweep([[s * 0.34, 0.0, -0.3], [s * 0.34, -0.02, 0.5], [s * 0.34, 0.0, 1.1], [s * 0.34, 0.1, 1.4], [s * 0.34, 0.32, 1.5], [s * 0.34, 0.46, 1.38]], () => 0.026, { n: 40, m: 10 }), steel));
    for (const z of [0.15, 0.95]) g.add(new T.Mesh(sweep([[s * 0.34, 0.0, z], [s * 0.35, 0.16, z]], () => 0.025, { n: 4, m: 8 }), wood)); }
  g.add(new T.Mesh(sweep([[-0.37, 0.18, 0.3], [-0.38, 0.58, 0.5], [-0.37, 0.62, 0.95], [-0.28, 0.63, 1.22], [0, 0.64, 1.3], [0.28, 0.63, 1.22], [0.37, 0.62, 0.95], [0.38, 0.58, 0.5], [0.37, 0.18, 0.3]], () => 0.03, { n: 80, m: 10 }), lac));   // la rambarde, d'une pièce
  const deck = new T.Mesh(loft([{ y: 0, rx: 0.001 }, { y: 0.001, rx: 0.4, rz: 0.72 }, { y: 0.05, rx: 0.4, rz: 0.72 }, { y: 0.051, rx: 0.001 }], { n: 4, m: 48, shape: (a) => sq(a, 8) }), wood); deck.position.set(0, 0.14, 0.55); g.add(deck);
  const gift = (w, h, d, c, rc, x, z, ry) => { const b = new T.Group(), rm = matte(rc, 0.35, { metalness: 0.5 }); b.add(new T.Mesh(loft([{ y: 0, rx: 0.001 }, { y: 0.001, rx: w / 2, rz: d / 2 }, { y: h, rx: w / 2, rz: d / 2 }, { y: h + 0.001, rx: 0.001 }], { n: 4, m: 48, shape: (a) => sq(a, 12) }), matte(c, 0.6)));
    for (const [bx, bz] of [[w + 0.012, 0.045], [0.045, d + 0.012]]) { const r = new T.Mesh(new T.BoxGeometry(bx, h + 0.012, bz), rm); r.position.y = h / 2; b.add(r); }
    for (const s of [-1, 1]) { const lp = new T.Mesh(new T.TorusGeometry(0.045, 0.012, 8, 20), rm); lp.position.set(s * 0.04, h + 0.035, 0); lp.rotation.set(0, Math.PI / 2, s * 0.6); b.add(lp); }
    b.position.set(x, 0.19, z); b.rotation.y = ry; b.traverse((m) => { m.castShadow = true; }); g.add(b); };
  gift(0.3, 0.24, 0.28, col(0.55, 0.04, 0.05), col(1, 0.75, 0.3), -0.14, 0.95, 0.25); gift(0.24, 0.3, 0.22, col(0.04, 0.28, 0.32), col(0.85, 0.88, 0.95), 0.15, 1.02, -0.35); return g; }
// p08 : le village livré avant minuit : Flocon court dans la rue, un paquet sous l'aileron
PLANS.p08 = { dur: 2.37, fadeIn: 0, fadeOut: 0, blur: 16, shutter: 1 / 30, halo: 0.9, build() { this.sky = makeSky({ au: 0.5 }); scene.fog = new T.FogExp2(col(0.04, 0.07, 0.13), 0.02);
    const hf = (x, z) => 0.18 * fbm(x * 0.2, z * 0.2, 3) + 0.03 * x * x * sm(1.5, 4, Math.abs(x)) * 0.25 - 0.1; terrain(120, 200, hf, snowMat(40)); this.hf = hf; moon([-10, 18, -30], 1.3, { size: 30 }); this.smoke = [];
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const w = 3.4 + h2(i, s) * 1.4, h = 2.3 + h2(i, s + 3) * 0.9, hs = house(w, 3.6, h, i * 2 + (s > 0 ? 1 : 0)); hs.position.set(s * (5.0 + h2(i, 9) * 0.8), -0.1, -6 - i * 6.4 + (s > 0 ? 3 : 0)); hs.rotation.y = -s * Math.PI / 2 + (h2(i, s + 7) - 0.5) * 0.25; scene.add(hs); hs.updateMatrixWorld(true); this.smoke.push(chimneySmoke(hs.localToWorld(hs.chim.clone()))); }
    for (let i = 0; i < 9; i++) { const z = -4 - i * 8.5, wire = sweep([[-4.2, 3.3, z], [-2, 2.75, z], [0, 2.55, z], [2, 2.75, z], [4.2, 3.3, z]], () => 0.012, { n: 20, m: 5 }); scene.add(new T.Mesh(wire, matte(col(0.02, 0.02, 0.02), 1))); for (let k = 0; k < 9; k++) { const u = (k + 0.5) / 9, x = lerp(-4, 4, u), y = 2.55 + 0.75 * Math.pow(Math.abs(u - 0.5) * 2, 2); const c = [col(1, 0.7, 0.25), col(1, 0.25, 0.15), col(0.3, 0.75, 1), col(0.4, 1, 0.5)][(k + i) % 4]; const gl = glow(c, 0.55, 2.4); gl.position.set(x, y - 0.06, z); scene.add(gl); } if (i < 4) { const l = new T.PointLight(col(1, 0.6, 0.25), 1.3, 14, 2); l.position.set(0, 2.4, z); scene.add(l); } }
    const fl = []; for (let i = 0; i < 20; i++) fl.push([(i % 2 ? -1 : 1) * (9 + h2(i, 2) * 8), 0, -6 - h2(i, 4) * 80, 5 + h2(i, 6) * 4]); forest(fl);
    this.p = povBody(); this.p.rotation.y = Math.PI; povSled(this.p); this.ff = povFlippers(this.p); this.ff.forEach((f) => f.A.position.set(f.s * 0.38, 0.6, 0.45)); const gift = new T.Mesh(loft([{ y: 0, rx: 0.001 }, { y: 0.001, rx: 0.16 }, { y: 0.3, rx: 0.16 }, { y: 0.301, rx: 0.001 }], { n: 4, m: 48, shape: (a) => sq(a, 12) }), matte(col(0.5, 0.03, 0.04), 0.7)); gift.position.set(0.09, -0.36, 0.02); const rib = new T.Mesh(new T.TorusGeometry(0.165, 0.014, 8, 32), goldMat(1.2)); rib.rotation.x = Math.PI / 2; rib.position.set(0.09, -0.2, 0.02); this.p.fr.add(gift, rib);
    this.snow = snowfall(1200, [24, 12, 40], { size: 0.07 }); },
  update(t) { t += 0.6; this.sky.uniforms.t.value = t; const z = -2 - t * 7.2, ph = t * 12.5; this.p.position.set(0.25 * Math.sin(t * 0.9), this.hf(0, z) + 0.12, z); this.p.rotation.z = 0.025 * Math.sin(t * 1.6);
    // il glisse sur son traîneau, les ailerons sur la rambarde, les deux paquets devant lui
    this.ff.forEach((f, i) => f.set(Math.PI / 2 + 0.42 + 0.012 * Math.sin(ph * 2 + i), 0.05, Math.PI - 0.5)); this.smoke.forEach((s) => s.tick(t));
    povCam(this.p, 0.1 * Math.sin(t * 1.3), -0.17 + 0.012 * Math.sin(t * 2.1), { fov: 82, bob: 0.004 * Math.sin(ph * 1.8), roll: 0.03 * Math.sin(t * 1.6) }); this.snow.tick(t, cam.position); } };

// bonhomme de neige : trois boules bosselées, carotte, écharpe, chapeau
function snowman(k = 1, seed = 1) { const g = new T.Group(), sn = snowMat(2), rd = rng(seed); let y = 0; [0.62, 0.46, 0.33].forEach((r, i) => { const m = new T.Mesh(lump(r * k, 4, 0.05, 2.5, seed + i), sn); y += r * k * (i ? 0.82 : 0.9); m.position.y = y; y += r * k * 0.82; m.castShadow = true; m.receiveShadow = true; g.add(m); if (i === 2) { const nose = new T.Mesh(pengKit().beak, pengKit().orange); nose.scale.set(0.9 * k, 0.9 * k, 1.9 * k); nose.position.set(0, m.position.y, r * k * 0.9); g.add(nose); for (const s of [-1, 1]) { const e = new T.Mesh(pengKit().eye, pengKit().eyeM); e.scale.setScalar(1.3 * k); e.position.set(s * 0.12 * k, m.position.y + 0.1 * k, r * k * 0.88); g.add(e); } const sc = new T.Mesh(pengKit().scarf, matte([col(0.6, 0.05, 0.05), col(0.05, 0.3, 0.5), col(0.1, 0.4, 0.15)][seed % 3], 0.95)); sc.scale.setScalar(1.12 * k); sc.position.y = m.position.y - r * k * 0.82; g.add(sc); } }); g.top = y; return g; }
// p09 : les bonshommes empilés jusqu'à l'aurore
PLANS.p09 = { dur: 2.60, fadeIn: 0, fadeOut: 0, build() { this.sky = makeSky({ au: 2.0 }); scene.fog = new T.FogExp2(col(0.035, 0.07, 0.13), 0.01);
    const hf = (x, z) => 0.4 * fbm(x * 0.07, z * 0.07, 4) - 0.2; terrain(200, 160, hf, snowMat(40)); mountains({ r: 300, h: 60, seed: 3 }); const L = moon([-14, 16, 20], 1.7, { size: 30, bias: -0.00012 }); L.target.position.set(0, 10, 0);
    let y = -0.1; this.tower = []; for (let i = 0; i < 9; i++) { const k = 1.25 - i * 0.07, sm2 = snowman(k, i + 2); sm2.position.set(Math.sin(i * 1.7) * 0.12, y, Math.cos(i * 2.3) * 0.08); sm2.rotation.y = Math.sin(i * 1.3) * 0.5; scene.add(sm2); this.tower.push(sm2); y += sm2.top * 0.93; } this.top = y;
    this.p = penguin({ h: 0.73 }); this.p.position.set(0, y - 0.05, 0); scene.add(this.p); this.sh = new T.Mesh(shardGeo(0.3), goldMat(6)); this.sh.position.set(0.1, y + 2.0, 0.2); scene.add(this.sh); this.g = glow(GOLD, 4, 1.6); this.g.position.copy(this.sh.position); scene.add(this.g); const l = new T.PointLight(GOLD, 6, 12, 2); l.position.copy(this.sh.position); scene.add(l);
    const fl = []; for (let i = 0; i < 40; i++) fl.push([(i % 2 ? -1 : 1) * (10 + h2(i, 2) * 40), hf(0, 0), -10 - h2(i, 4) * 70, 4 + h2(i, 6) * 4]); forest(fl); this.snow = snowfall(900, [30, 40, 30], { size: 0.1 }); },
  update(t) { this.sky.uniforms.t.value = t; const u = lerp(0.12, 1, sm(-0.35, 2.5, t)), sway = Math.sin(t * 1.6) * 0.012; this.tower.forEach((s, i) => { s.rotation.z = sway * i * 0.5; }); this.sh.rotation.y = t * 2; this.p.fl.rotation.z = -2.4; this.p.fr.rotation.z = 2.4 + 0.1 * Math.sin(t * 8);
    const ty = lerp(1.2, this.top + 1.2, u); look(lerp(3.2, 4.4, u), lerp(0.5, this.top * 0.55, u), lerp(6.5, 9.5, u), 0, ty, 0, 46); this.snow.tick(t, new T.Vector3(0, 0, 0)); } };

// p10 : le sapin défendu : Flocon, ailerons écartés, entre le sapin et les yeux qui luisent dans le bois
PLANS.p10 = { dur: 3.71, fadeIn: 0, fadeOut: 0, expo: 0.9, build() { this.sky = makeSky({ au: 0.35 }); scene.fog = new T.FogExp2(col(0.02, 0.04, 0.08), 0.045);
    const hf = (x, z) => 0.3 * fbm(x * 0.08, z * 0.08, 4) - 0.15; terrain(160, 160, hf, snowMat(40)); moon([0, 20, -30], 0.5, { size: 24, amb: 0.25, bias: -0.00012 });
    const wl = new T.SpotLight(col(1, 0.62, 0.25), 3.2, 16, 0.6, 0.9, 1.4); wl.position.set(0.5, 3.4, 7); wl.target.position.set(0, 0, -4); wl.castShadow = true; wl.shadow.mapSize.set(2048, 2048); wl.shadow.radius = 7; wl.shadow.bias = -0.002; scene.add(wl, wl.target);
    const cols = [col(0.5, 0.03, 0.04), col(0.05, 0.25, 0.45), col(0.08, 0.35, 0.14), col(0.6, 0.4, 0.05)]; for (let i = 0; i < 6; i++) { const k = 0.2 + h2(i, 2) * 0.16, gf = new T.Mesh(loft([{ y: 0, rx: k }, { y: k * 1.6, rx: k }, { y: k * 1.601, rx: 0.001 }], { n: 3, m: 48, shape: (a2) => sq(a2, 12) }), matte(cols[i % 4], 0.7)); gf.position.set((i - 2.5) * 0.9 + (i > 2 ? 0.9 : i === 2 ? -1.9 : -0.9), -0.08, 2.3 + h2(i, 5) * 0.8); gf.rotation.y = h2(i, 3) * 3; gf.castShadow = true; scene.add(gf); }
    this.p = penguin({ h: 0.73 }); this.p.position.set(0, groundY(0, 0.6), 0.6); this.p.rotation.y = Math.PI; scene.add(this.p);
    const fl = []; for (let i = 0; i < 60; i++) { const a = -1.2 + h2(i, 1) * 2.4, r = 16 + h2(i, 2) * 30; fl.push([Math.sin(a) * r, 0, -Math.cos(a) * r, 5 + h2(i, 3) * 6]); } forest(fl);
    this.eyes = []; for (let i = 0; i < 11; i++) { const a = -0.8 + i * 0.16 + h2(i, 5) * 0.06, r = 9 + h2(i, 6) * 6, y = 0.5 + h2(i, 7) * 1.1; for (const sd of [-1, 1]) { const e = glow(col(1, 0.28, 0.1), 0.5, 3); e.material.fog = false; e.position.set(Math.sin(a) * r + sd * 0.15, y, -Math.cos(a) * r); e.ph = h2(i, 8) * 6; scene.add(e); this.eyes.push(e); } }
    this.snow = snowfall(900, [30, 12, 30], { size: 0.07 }); },
  update(t) { this.sky.uniforms.t.value = t; this.p.fl.rotation.set(0, 0, -1.15 - 0.05 * Math.sin(t * 7)); this.p.fr.rotation.set(0, 0, 1.15 + 0.05 * Math.sin(t * 7 + 1)); this.p.rotation.y = Math.PI + 0.3 * Math.sin(t * 1.2); for (const e of this.eyes) e.material.opacity = Math.sin(t * 0.9 + e.ph) > -0.85 ? 1 : 0;
    const u = sm(0, 3.71, t); look(lerp(-0.7, -0.3, u), 0.42, lerp(3.2, 2.8, u), 0.15, 0.95, -6, 48); this.snow.tick(t, cam.position); } };

// p11 : la farandole du port : une file de manchots qui dansent sur le quai, sous les lanternes
PLANS.p11 = { dur: 7.61, fadeIn: 0, fadeOut: 0, build() { this.sky = makeSky({ au: 0.8 }); scene.fog = new T.FogExp2(col(0.035, 0.07, 0.13), 0.016);
    const quay = new T.Mesh(loft([{ y: -3, rx: 60, rz: 5 }, { y: -0.08, rx: 60, rz: 5 }, { y: 0, rx: 59.9, rz: 4.9 }], { n: 8, m: 64, shape: (a) => sq(a, 30) }), snowMat(20)); quay.position.z = -3.4; quay.receiveShadow = true; scene.add(quay); { const g = new T.PlaneGeometry(119.6, 9.7, 360, 40).rotateX(-Math.PI / 2), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, 0.03 * fbm(q.getX(i) * 0.9, q.getZ(i) * 0.9, 3) * sm(4.8, 4.2, Math.abs(q.getZ(i))) - 0.012); g.computeVertexNormals(); const m = new T.Mesh(g, snowMat(30)); m.material.normalMap.repeat.set(40, 3.3); m.position.z = -3.4; m.receiveShadow = true; scene.add(m); }
    const sea = new T.Mesh(new T.PlaneGeometry(600, 600), iceMat(60, { color: col(0.012, 0.035, 0.07), rough: 0.08, env: 3 })); sea.rotation.x = -Math.PI / 2; sea.position.y = -0.9; scene.add(sea); mountains({ r: 300, h: 60, seed: 6 }); moon([-20, 16, -30], 1.2, { size: 30, bias: -0.00012 });
    for (let i = 0; i < 9; i++) { const x = -24 + i * 6; const post = new T.Mesh(sweep([[0, 0, 0], [0, 2.6, 0], [0, 3.0, 0.4]], () => 0.07, { n: 12, m: 8 }), matte(col(0.03, 0.03, 0.04), 0.8)); post.position.set(x, 0, -2.6); scene.add(post); const l = lamp(x, 2.85, -2.1, col(1, 0.62, 0.22), i > 1 && i < 7 ? 0.8 : 0, 9, 1.2); if (i === 4) { l.castShadow = true; l.shadow.radius = 5; l.shadow.bias = -0.003; } }
    { const fl2 = []; for (let i = 0; i < 16; i++) fl2.push([-34 + i * 4.6 + h2(i, 2) * 2, -0.1, -7.2 - h2(i, 3) * 2.4, 4 + h2(i, 4) * 3]); forest(fl2); }
    this.ps = []; const hats = [TEAL, col(0.5, 0.04, 0.05), col(0.45, 0.3, 0.02), col(0.2, 0.08, 0.4), col(0.06, 0.2, 0.5), col(0.06, 0.35, 0.12)];
    for (let i = 0; i < 15; i++) { const p = penguin({ h: i === 0 ? 0.7 : 0.6 + h2(i, 4) * 0.12 }); if (i) { pengHat(p, hats[i % 6]); p.scarf.visible = p.tail.visible = i % 3 === 0; } scene.add(p); this.ps.push(p); }
    this.snow = snowfall(900, [30, 12, 20], { size: 0.07 }); },
  update(t) { this.sky.uniforms.t.value = t; this.ps.forEach((p, i) => { const s = t * 1.5 - i * 0.82, x = 3.5 - s * 1.0 + 0, z = -0.6 + Math.sin(s * 1.1) * 0.7, dz = Math.cos(s * 1.1) * 0.77, ph = t * 9 - i * 1.3; p.position.set(-x + 1, Math.abs(Math.sin(ph)) * 0.07, z - 0.3); p.rotation.y = Math.atan2(1, dz * 1.0) ; pengWalk(p, ph, 1.1); p.fl.rotation.z = -1.3; p.fr.rotation.z = 1.3; });
    const u = sm(0, 7.61, t); look(lerp(-2.4, 0.4, u), 0.6, 4.3, lerp(-1.0, 1.4, u), 0.62, -1, 40); this.snow.tick(t, cam.position); } };

// p12 : la remontée de l'archipel : vol au ras de la banquise vers le fort du nord, les éclats filent avec nous
// une plaque de banquise : épaisse, bords arrondis, contour irrégulier ; flancs de glace bleue, dessus enneigé
function floe(r, seed) { const rd = rng(seed), ph = [rd() * 6, rd() * 6, rd() * 6], th = 0.8 + rd() * 0.9, side = col(0.22, 0.48, 0.62), top = col(0.9, 0.94, 1), c = new T.Color();
  return loft([{ y: -1.4, rx: r * 0.96 }, { y: 0, rx: r }, { y: th * 0.6, rx: r * 0.995 }, { y: th * 0.93, rx: r * 0.965 }, { y: th, rx: r * 0.9 }, { y: th * 1.03, rx: r * 0.45 }, { y: th * 1.04, rx: 0.02 }],
    { n: 18, m: 56, shape: (a) => 1 + 0.13 * Math.sin(3 * a + ph[0]) + 0.07 * Math.sin(5 * a + ph[1]) + 0.035 * Math.sin(11 * a + ph[2]), color: (a, v, x, y, z) => (c.copy(side).lerp(top, sm(th * 0.62, th * 0.97, y)).multiplyScalar(0.9 + 0.14 * fbm(x * 0.4 + seed, z * 0.4, 2)), [c.r, c.g, c.b]) }); }
PLANS.p12 = { dur: 8.88, fadeIn: 0, fadeOut: 0, blur: 16, shutter: 1 / 24, halo: 1.0, build() { this.sky = makeSky({ au: 1.0, braise: 1.6 }); scene.fog = new T.FogExp2(col(0.035, 0.07, 0.13), 0.0035);
    const sea = new T.Mesh(new T.PlaneGeometry(3000, 3000), iceMat(200, { color: col(0.008, 0.022, 0.045), rough: 0.14, env: 1.5 })); sea.rotation.x = -Math.PI / 2; scene.add(sea);
    const rd = rng(12), fm = matte(col(1, 1, 1), 0.6, { vertexColors: true, envMapIntensity: 0.7 }); for (let i = 0; i < 150; i++) { const m = new T.Mesh(floe(4 + rd() * 16, 100 + i), fm); m.position.set((rd() - 0.5) * 320, -0.2, -rd() * 640 + 40); m.rotation.y = rd() * 6; m.receiveShadow = true; scene.add(m); }
    for (let k = 0; k < 6; k++) { const x = (k % 2 ? 1 : -1) * (70 + rd() * 90), z = -120 - k * 150, isl = new T.Mesh(lump(40 + rd() * 20, 4, 0.3, 1.4, k + 20, [1.4, 0.3, 1]), snowMat(8)); isl.position.set(x, -4, z); scene.add(isl); const fl = []; for (let i = 0; i < 22; i++) { const a = rd() * 6.28, r = rd() * 30; fl.push([x + Math.cos(a) * r * 1.3, 7 + (30 - r) * 0.15, z + Math.sin(a) * r, 6 + rd() * 6]); } forest(fl); for (let i = 0; i < 6; i++) { const gl = glow(col(1, 0.62, 0.22), 4, 1.6); gl.position.set(x + (rd() - 0.5) * 40, 10 + rd() * 3, z + (rd() - 0.5) * 30); scene.add(gl); } }
    // le fort : des flèches de glace serrées sur leur rocher
    const fort = new T.Group(); fort.position.set(0, 0, -620); fort.scale.setScalar(1.35); scene.add(fort);
    const rock = new T.Mesh(lump(62, 4, 0.28, 1.3, 77, [1.25, 0.32, 0.85]), snowMat(6)); rock.position.set(0, -4, 0); fort.add(rock);
    const ice = iceMat(1, { color: col(0.16, 0.34, 0.56), rough: 0.2, env: 1.6 }); for (let i = 0; i < 17; i++) { const a = i / 17 * 6.28, r = i ? 20 + rd() * 34 : 0, h = i ? 60 + rd() * 90 - r : 210, w = 10 + rd() * 8; const sp = new T.Mesh(loft([{ y: 0, rx: w }, { y: h * 0.5, rx: w * 0.72 }, { y: h * 0.86, rx: w * 0.4 }, { y: h, rx: 0.2 }], { n: 12, m: 6 }), ice); sp.material.flatShading = true; sp.position.set(Math.cos(a) * r, 12, Math.sin(a) * r * 0.6); sp.rotation.y = rd() * 3; fort.add(sp);
      for (let k = 0; k < (i ? 1 : 4); k++) { const wy = 12 + h * (0.15 + 0.5 * rd()), wg = glow(col(1, 0.7, 0.32), 10, 1.9); wg.position.set(Math.cos(a) * r + (rd() - 0.5) * w, wy, Math.sin(a) * r * 0.6 + w * 0.8); fort.add(wg); } }
    const bc = glow(col(0.65, 0.85, 1), 34, 1.4); bc.position.set(0, 12 + 210, 0); bc.material.fog = false; fort.add(bc);
    const fg = glow(col(0.3, 0.6, 1), 340, 0.24); fg.position.set(0, 150, -615); fg.material.fog = false; scene.add(fg); mountains({ r: 1500, h: 260, seed: 9 }); moon([-50, 40, 70], 1.3, { size: 80 });
    this.sh = []; const sg = shardGeo(0.28); for (let i = 0; i < 16; i++) { const m = new T.Mesh(sg, goldMat(6)); m.o = [(rd() - 0.5) * 16, (rd() - 0.3) * 5, -6 - rd() * 26, rd() * 6]; m.g = glow(GOLD, 2.2, 1.6); scene.add(m, m.g); this.sh.push(m); }
    this.snow = snowfall(1200, [60, 30, 120], { size: 0.12 }); },
  update(t) { this.sky.uniforms.t.value = t; const v = t * 6 / 8.88, z = 20 - v * 46, y = 9 + 2.2 * Math.sin(v * 0.5), x = 14 * Math.sin(v * 0.33), roll = -0.16 * Math.cos(v * 0.33); cam.position.set(x, y, z); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(x * 0.3, y + 14, z - 200); cam.fov = 58; cam.near = 0.1;
    for (const m of this.sh) { m.position.set(x + m.o[0] + Math.sin(t * 1.3 + m.o[3]) * 0.8, y + m.o[1] + Math.cos(t * 1.7 + m.o[3]) * 0.5, z + m.o[2] - v * 1.5); m.rotation.set(t * 3 + m.o[3], t * 2, 0); m.g.position.copy(m.position); } this.snow.tick(t, cam.position, [0, -0.4, 0]); } };

// le Golem : un géant de glace taillée, lisse, sombre et translucide, voûté et triste ; une lueur au creux de la poitrine
// (là où devrait être son cœur) l'éclaire de l'intérieur, et des fêlures s'y allument. g.core* : la lueur (couleur, rayon), g.eyes, g.head.
// taille : pousse chaque sommet le long de sa normale selon un bruit en arêtes (1 - |2n - 1|) : de grands plans de glace taillée
// qui se rejoignent en arêtes vives, mais une peau continue et des normales lissées (aucune facette plate)
function chisel(geo, amp, freq, seed = 0) { const p = geo.attributes.position, n = geo.attributes.normal, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)); const f = (x, y) => fbm(x + seed, y + seed * 1.7, 3), r = 1 - Math.abs(2 * f(v.x * freq + v.z * freq * 0.7, v.y * freq - v.z * freq * 0.4) - 1), r2 = 1 - Math.abs(2 * f(v.y * freq * 2.1 + 9, v.x * freq * 2.3 - v.z * freq * 1.9) - 1);
    const d = amp * (0.75 * r * r + 0.35 * r2 * r2 - 0.45); p.setXYZ(i, v.x + n.getX(i) * d, v.y + n.getY(i) * d, v.z + n.getZ(i) * d); }
  geo.computeVertexNormals(); return geo; }
function iceGolemMat(g, o = {}) { const m = new T.MeshPhysicalMaterial({ color: col(0.016, 0.045, 0.1), roughness: o.rough ?? 0.12, metalness: 0, transmission: 0.3, thickness: 4, ior: 1.31,
    attenuationColor: col(0.01, 0.06, 0.18), attenuationDistance: 1.6, clearcoat: o.cc ?? 1, clearcoatRoughness: o.ccr ?? 0.1, envMapIntensity: 1.3, normalScale: new T.Vector2(0.35, 0.35) });
  m.normalMap = ICE_N.clone(); m.normalMap.needsUpdate = true; m.normalMap.repeat.set(3, 3);
  const U = g.coreU || { coreV: { value: new T.Vector3(0, 0, 1e4) }, coreCol: { value: col(1, 0.55, 0.18) }, coreR: { value: 3 }, veinK: { value: 1 } }; g.coreU = U;
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vObj;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    sh.fragmentShader = 'varying vec3 vObj; uniform vec3 coreV, coreCol; uniform float coreR, veinK;\n'
      + 'float gh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\n'
      + 'float gn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(gh(i), gh(i + vec3(1,0,0)), f.x), mix(gh(i + vec3(0,1,0)), gh(i + vec3(1,1,0)), f.x), f.y), mix(mix(gh(i + vec3(0,0,1)), gh(i + vec3(1,0,1)), f.x), mix(gh(i + vec3(0,1,1)), gh(i + vec3(1,1,1)), f.x), f.y), f.z); }\n'
      // fissures de glace : bords des cellules de Voronoï (F2 - F1), traits droits qui se ramifient
      + 'vec3 h3(vec3 p){ p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }\n'
      + 'float cell(vec3 p){ vec3 i = floor(p), f = fract(p); float d1 = 9., d2 = 9.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 c = vec3(float(x), float(y), float(z)), r = c + h3(i + c) - f; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return sqrt(d2) - sqrt(d1); }\n'
      + 'float crack(vec3 p, float w){ float c = cell(p); return 1. - smoothstep(0., w + 1.5 * fwidth(c), c); }\n'
      + sh.fragmentShader.replace('#include <dithering_fragment>', `
      vec3 vp = -vViewPosition; float d = length(vp - coreV), inner = exp(-d * d / (coreR * coreR)), halo = exp(-d * d / (2.4 * coreR * coreR));
      float fr = pow(1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), 2.2);
      vec3 q = vObj * .5 + .35 * vec3(gn(vObj * .6), gn(vObj * .6 + 5.), gn(vObj * .6 + 9.));
      float veins = max(crack(q, .022) * smoothstep(.3, .6, gn(vObj * .35 + 2.)), .7 * crack(q * 2.4 + 3., .016) * smoothstep(.45, .75, gn(vObj * 1.3)));
      gl_FragColor.rgb += coreCol * inner * inner * (.2 + .8 * (1. - fr)) * (.55 + .45 * gn(vObj * 1.1 + 7.)) * .45 + coreCol * exp(-d * d / (.12 * coreR * coreR)) * 1.2;
      gl_FragColor.rgb += coreCol * veins * (1.2 * inner + .35 * halo) * veinK;
      gl_FragColor.rgb += vec3(.25, .5, .9) * veins * .07 * (1. - inner);
      gl_FragColor.rgb += vec3(.12, .24, .48) * fr * (.3 + .7 * clamp(normalize(vNormal).y * .5 + .6, 0., 1.)) * .45;
      #include <dithering_fragment>`); };
  return m; }
function golem() { const g = new T.Group(), ice = iceGolemMat(g), ice2 = iceGolemMat(g, { rough: 0.3, cc: 0.2, ccr: 0.45 });
  const add = (geo, x = 0, y = 0, z = 0, par = g, mat = ice) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; par.add(m); return m; };
  const carve = (seed, k = 1) => (a, v) => 1 + k * (0.05 * Math.sin(a * 3 + seed) + 0.03 * Math.sin(a * 7 + v * 6 + seed * 2));
  // les jambes : deux piliers courts et larges, le pied évasé enfoncé dans la neige
  for (const s of [-1, 1]) add(chisel(loft([{ y: -0.9, rx: 0.5 }, { y: -0.6, rx: 2.15, rz: 2.25, cz: 0.4 }, { y: 0.3, rx: 1.95, rz: 2.05, cz: 0.25 }, { y: 1.7, rx: 1.75, rz: 1.8, cz: 0.1 }, { y: 3.1, rx: 1.95, rz: 1.95 }, { y: 4.4, rx: 1.75, rz: 1.75 }, { y: 4.9, rx: 0.3 }], { n: 28, m: 48, shape: carve(3 + s) }), 0.3, 0.5, 3 + s), s * 2.05, 0, -0.2);
  // le tronc : un tonneau voûté, le dos fait une bosse plus haute que la tête ; peau fermée en haut et en bas
  g.torso = new T.Group(); g.torso.position.set(0, 3.6, 0); g.add(g.torso);
  add(chisel(loft([{ y: -0.9, rx: 0.5 }, { y: -0.5, rx: 2.9, rz: 2.1 }, { y: 0.8, rx: 3.3, rz: 2.3 }, { y: 2.6, rx: 3.9, rz: 2.7, cz: 0.2 }, { y: 4.3, rx: 4.5, rz: 3.0, cz: 0.3 }, { y: 5.7, rx: 4.3, rz: 3.0, cz: 0.0 }, { y: 6.7, rx: 3.4, rz: 2.5, cz: -0.4 }, { y: 7.4, rx: 2.1, rz: 1.7, cz: -0.6 }, { y: 7.7, rx: 0.05, cz: -0.6 }], { n: 64, m: 80, shape: carve(1) }), 0.42, 0.3, 1), 0, 0, 0, g.torso);
  // les épaules, lourdes
  for (const s of [-1, 1]) { add(chisel(lump(2.3, 5, 0.06, 1.1, 5 + s, [1.05, 0.9, 1.0]), 0.32, 0.55, 5 + s), s * 4.4, 5.3, 0.3, g.torso);
    // quelques cristaux sur la bosse du dos, mats (pas de point brillant)
    for (let i = 0; i < 2; i++) { const c = add(loft([{ y: 0, rx: 0.5 - i * 0.1 }, { y: 0.8, rx: 0.38 - i * 0.07 }, { y: 1.6 - i * 0.3, rx: 0.13 }, { y: 1.9 - i * 0.35, rx: 0.01 }], { n: 10, m: 24, shape: (a) => 1 + 0.08 * Math.sin(a * 6 + i) }), s * (1.4 + i * 1.1), 7.0 - i * 0.45, -0.9 - i * 0.2, g.torso, ice2); c.rotation.set(-0.7 - i * 0.2, 0, -s * (0.35 + i * 0.2)); } }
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
  g.coreLocal = new T.Vector3(0, 3.1, 1.9); return g; }   // le creux de la poitrine, dans le repère du tronc
// la lueur intérieure suit la caméra : position du cœur dans le repère de vue (à appeler après avoir placé la caméra)
function golemCore(g, color, r, vk = 1) { cam.updateMatrixWorld(); g.updateMatrixWorld(); const v = g.torso.localToWorld(g.coreLocal.clone()).applyMatrix4(cam.matrixWorldInverse); g.coreU.coreV.value.copy(v); g.coreU.coreCol.value.copy(color); g.coreU.coreR.value = r; g.coreU.veinK.value = vk; }
// p13 : le Golem, seul. Contre-plongée : Flocon lève un éclat vers lui.
PLANS.p13 = { dur: 10.35, fadeIn: 0, fadeOut: 0, halo: 0.9, build() { this.sky = makeSky({ au: 0.5, braise: 0.4 }); scene.fog = new T.FogExp2(col(0.03, 0.055, 0.1), 0.02);
    const hf = (x, z) => 0.4 * fbm(x * 0.08, z * 0.08, 4) - 0.2; terrain(160, 160, hf, snowMat(40)); const L = moon([-12, 22, -30], 3.0, { size: 22, amb: 0.2, bias: -0.00012 }); L.target.position.set(0, 5, -8);
    this.g = golem(); this.g.position.set(0, -0.3, -12.5); this.g.scale.setScalar(0.95); scene.add(this.g);
    this.p = penguin({ h: 0.73 }); this.p.position.set(0.35, groundY(0.35, 0), 0); this.p.rotation.y = Math.PI - 0.1; scene.add(this.p);
    this.sh = new T.Mesh(shardGeo(0.1), goldMat(6)); scene.add(this.sh); this.sg = softGlow(GOLD, 2.1, 2.0); scene.add(this.sg); this.sl = new T.PointLight(GOLD, 3, 6, 1.6); scene.add(this.sl);
    this.snow = snowfall(1400, [30, 20, 30], { size: 0.09 }); },
  update(t) { this.sky.uniforms.t.value = t; const u = sm(0, 10.35, t), lift = sm(3.0, 5.2, t), bow = sm(7.2, 9.6, t), br = Math.sin(t * 0.9);
    const G = this.g; G.rotation.x = 0; G.torso.rotation.x = 0.16 + 0.1 * bow + 0.01 * br; G.torso.scale.set(1, 1 + 0.006 * br, 1);
    G.head.rotation.set(0.32 + 0.22 * bow - 0.08 * lift * (1 - bow), 0, 0.2 * bow); G.arms.forEach((a, i) => { a.rotation.x = -0.05 * bow; a.rotation.z = (i ? 1 : -1) * 0.02 * br; });
    G.eyes.forEach((e) => e.material.color.setRGB(lerp(0.15, 1.7, bow), lerp(0.45, 1.05, bow), lerp(1.4, 0.3, bow)));
    this.p.fl.rotation.set(0, 0, -0.75 - 1.75 * lift); this.p.fr.rotation.z = 0.22 + 0.02 * Math.sin(t * 1.7); this.p.headG.rotation.x = -0.12 - 0.12 * lift; this.p.updateMatrixWorld(true); const hp = this.p.fl.children[0].localToWorld(new T.Vector3(0.12, -0.41, 0.02)); hp.y += 0.07; this.sh.position.copy(hp); this.sh.rotation.y = t * 2; this.sg.position.copy(hp); this.sg.position.z -= 0.55; this.sl.position.copy(hp); this.sl.intensity = 1 + 5 * lift;
    look(lerp(1.5, 1.1, u), 0.18, lerp(2.9, 2.3, u), -0.1, lerp(5.0, 6.0, u), -8, 52);
    const hb = t % 1.6, beat = Math.exp(-Math.pow((hb - 0.15) / 0.09, 2)) + 0.6 * Math.exp(-Math.pow((hb - 0.42) / 0.1, 2));   // la lueur bat lentement, comme un cœur
    golemCore(G, new T.Color(1.0, 0.52, 0.16).multiplyScalar((0.4 + 0.25 * lift + 0.55 * bow) * (0.8 + 0.35 * beat)), lerp(2.1, 2.9, bow), 0.6 + 0.4 * bow); this.snow.tick(t, cam.position, [0.6, -0.8, 0.2]); } };

// p14 : une place à table. La grande tablée sous les lanternes, le Golem assis au bout, tout le village autour.
PLANS.p14 = { dur: 5.65, fadeIn: 0, fadeOut: 0, halo: 1.0, build() { this.sky = makeSky({ au: 0.7 }); scene.fog = new T.FogExp2(col(0.035, 0.065, 0.12), 0.018);
    const hf = (x, z) => 0.25 * fbm(x * 0.08, z * 0.08, 4) - 0.2; terrain(200, 200, hf, snowMat(50)); mountains({ r: 300, h: 60, seed: 11 }); moon([-16, 18, -24], 0.9, { size: 26, amb: 0.4, bias: -0.00012 });
    const tb = new T.Mesh(loft([{ y: 0, rx: 1.0, rz: 8.2 }, { y: 0.08, rx: 1.02, rz: 8.22 }, { y: 0.1, rx: 1.0, rz: 8.2 }], { n: 6, m: 80, shape: (a) => sq(a, 20) }), matte(col(0.45, 0.06, 0.06), 0.8)); tb.position.set(0, 0.42, -8); tb.castShadow = true; tb.receiveShadow = true; scene.add(tb);
    const top = new T.Mesh(new T.PlaneGeometry(1.96, 16.36), matte(col(0.4, 0.05, 0.05), 0.8)); top.rotation.x = -Math.PI / 2; top.position.set(0, 0.52, -8); top.receiveShadow = true; scene.add(top); const run = new T.Mesh(new T.PlaneGeometry(0.5, 16), matte(col(0.7, 0.66, 0.58), 0.9)); run.rotation.x = -Math.PI / 2; run.position.set(0, 0.526, -8); scene.add(run);
    for (let i = 0; i < 9; i++) { const z = -0.8 - i * 1.8; const c = new T.Mesh(loft([{ y: 0, rx: 0.04 }, { y: 0.22, rx: 0.035 }, { y: 0.24, rx: 0.01 }], { n: 6, m: 12 }), matte(col(0.9, 0.86, 0.75), 0.6)); c.position.set(0, 0.52, z); scene.add(c); const l = lamp(0, 0.86, z, col(1, 0.6, 0.22), i < 6 ? 0.5 : 0, 6, 0.5); if (i === 1) { l.castShadow = true; l.shadow.radius = 5; l.shadow.bias = -0.003; }
      for (const s of [-1, 1]) { const pl = new T.Mesh(loft([{ y: 0, rx: 0.08 }, { y: 0.015, rx: 0.17 }, { y: 0.03, rx: 0.18 }], { n: 6, m: 28 }), matte(col(0.85, 0.87, 0.9), 0.3)); pl.position.set(s * 0.62, 0.52, z - 0.9); scene.add(pl); } }
    for (let k = 0; k < 2; k++) { const x = k ? 2.6 : -2.6; for (let i = 0; i < 4; i++) { const z0 = -1 - i * 5, wire = sweep([[x, 3.2, z0], [x * 0.6, 2.7, z0 - 2.5], [x, 3.2, z0 - 5]], () => 0.012, { n: 16, m: 5 }); scene.add(new T.Mesh(wire, matte(col(0.02, 0.02, 0.02), 1))); for (let j = 0; j < 7; j++) { const u = (j + 0.5) / 7, c = [col(1, 0.7, 0.25), col(1, 0.25, 0.15), col(0.3, 0.75, 1), col(0.4, 1, 0.5)][(j + i) % 4], gl = glow(c, 0.4, 2.4); gl.position.set(lerp(x, x, u) - x * 0.4 * Math.sin(u * Math.PI), 3.2 - 0.5 * Math.sin(u * Math.PI) - 0.05, z0 - 5 * u); scene.add(gl); } } }
    const hats = [col(0.5, 0.04, 0.05), col(0.45, 0.3, 0.02), col(0.2, 0.08, 0.4), col(0.06, 0.2, 0.5), col(0.06, 0.35, 0.12)]; this.ps = [];
    for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, z = -1.7 - Math.floor(i / 2) * 1.8, p = penguin({ h: 0.58 + h2(i, 4) * 0.12 }); if (i !== 1) { pengHat(p, hats[i % 5]); p.scarf.visible = p.tail.visible = i % 3 === 0; } p.position.set(s * 1.5, groundY(s * 1.5, z), z); p.rotation.y = -s * Math.PI / 2 + (h2(i, 6) - 0.5) * 0.5; scene.add(p); this.ps.push(p); }
    this.g = golem(); this.g.scale.setScalar(0.5); this.g.position.set(0, -1.9, -19.6); this.g.rotation.x = 0.12; scene.add(this.g); const bib = glow(col(1, 0.6, 0.22), 9, 0.5); bib.position.set(0, 2.5, -17.5); scene.add(bib); const gl2 = new T.PointLight(col(1, 0.6, 0.22), 5, 16, 2); gl2.position.set(0, 1.6, -16.4); scene.add(gl2);
    this.snow = snowfall(1200, [30, 14, 40], { size: 0.07 }); },
  update(t) { this.sky.uniforms.t.value = t; this.ps.forEach((p, i) => { const ph = t * 3 + i * 1.7; p.rotation.z = 0.05 * Math.sin(ph); p.fl.rotation.z = -0.35 - 0.5 * Math.max(0, Math.sin(ph * 0.7 + i)); p.fr.rotation.z = 0.35 + 0.5 * Math.max(0, Math.sin(ph * 0.6 + i * 2)); }); this.g.head.rotation.z = 0.08 * Math.sin(t * 1.2); this.g.eyes.forEach((e) => e.material.color.setRGB(1.7, 1.05, 0.3));
    const u = sm(0, 5.65, t); look(lerp(0.5, 0.9, u), lerp(1.05, 1.5, u), lerp(-1.5, 2.6, u), 0, lerp(1.2, 1.7, u), -14, 46); golemCore(this.g, new T.Color(1.0, 0.55, 0.18).multiplyScalar(0.8), 2.1, 0.9); this.snow.tick(t, cam.position); } };

// p15 : l'Étoile brille. Par les yeux de Flocon : il lève les ailerons vers le grand sapin, l'Étoile recollée embrase tout.
PLANS.p15 = { dur: 6.65, fadeIn: 0, fadeOut: 0, halo: 1.2, build() { this.sky = makeSky({ au: 1.0 }); scene.fog = new T.FogExp2(col(0.035, 0.07, 0.13), 0.006);
    const hf = (x, z) => 0.5 * fbm(x * 0.05, z * 0.05, 4) - 0.3; terrain(300, 160, hf, snowMat(60)); mountains({ r: 320, h: 80, seed: 5 }); moon([20, 30, -40], 1.3, { size: 40 });
    const fir = new T.Mesh(firGeo(3, 11), FIRM); fir.scale.set(15, 20, 15); fir.position.set(0, -1, -22); fir.castShadow = true; scene.add(fir);
    for (let i = 0; i < 90; i++) { const u = i / 90, y = lerp(2.5, 16.5, u), r = lerp(5.6, 0.9, Math.pow(u, 0.9)) * 0.86, a = u * 30; const c = [col(1, 0.7, 0.25), col(1, 0.25, 0.15), col(0.3, 0.7, 1)][i % 3]; const g = glow(c, 0.55, 2.4); g.position.set(Math.sin(a) * r, y, -22 + Math.cos(a) * r); scene.add(g); }
    this.star = new T.Mesh(starGeo(1.1), goldMat(6)); this.star.position.set(0, 19.6, -22); scene.add(this.star); this.sg = softGlow(GOLD, 14, 2.0); this.sg.position.copy(this.star.position); this.sg.material.fog = false; scene.add(this.sg); this.sl = new T.PointLight(GOLD, 4, 80, 1.6); this.sl.position.set(0, 19.5, -20); scene.add(this.sl);
    const fl = []; for (let i = 0; i < 30; i++) { const s = i % 2 ? -1 : 1, x = s * (12 + h2(i, 1) * 50), z = -14 - h2(i, 2) * 80; fl.push([x, hf(x, z), z, 4 + h2(i, 3) * 5]); } forest(fl);
    for (let i = 0; i < 14; i++) { const p = penguin({ h: 0.55 + h2(i, 4) * 0.1 }), a = -1.1 + i * 0.17, r = 9 + h2(i, 5) * 3; p.position.set(Math.sin(a) * r, groundY(Math.sin(a) * r, -22 + Math.cos(a) * r), -22 + Math.cos(a) * r); p.rotation.y = a + Math.PI; p.fl.rotation.z = -2.2; p.fr.rotation.z = 2.2; scene.add(p); }
    this.p = povBody(); this.p.rotation.y = Math.PI; this.p.position.set(0, hf(0, 2), 2); this.fl = povFlippers(this.p); this.fl.forEach((f) => f.A.position.set(f.s * 0.25, 0.76, 0.46)); this.snow = snowfall(1400, [50, 30, 50], { size: 0.14 }); },
  update(t) { this.sky.uniforms.t.value = t; const up = sm(0.15, 2.0, t), bl = sm(1.8, 4.6, t); this.star.rotation.y = t * 0.8; this.star.material.emissiveIntensity = 6 + 14 * bl; this.sg.scale.setScalar(14 + 40 * bl); this.sl.intensity = 4 + 26 * bl;
    const fu = sm(0.3, 2.5, t); this.fl.forEach((f, i) => f.set(lerp(2.4, 0.66, fu) + 0.03 * Math.sin(t * 1.9 + i * 1.7), lerp(0.05, 0.2, fu), Math.PI + lerp(-0.4, -0.95, fu) + 0.05 * Math.sin(t * 2.3 + i)));
    povCam(this.p, 0.02 * Math.sin(t), lerp(0.05, 0.6, up), { fov: 70, bob: 0.01 * Math.sin(t * 9) * up }); this.snow.tick(t, cam.position); } };

// ---------- les plans ajoutés pour la voix
// p01b : retour au coin du feu, plus près. « Oui, oui. » (il hoche deux fois la tête) « Je vois tout. C'est mon métier. »
const coup = (t, a, d) => { const u = (t - a) / d; return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u) ** 2; };
const flambe = (P, t, k) => { P.fire.uniforms.t.value = t; P.L.intensity = 5 * (1 + 1.5 * k) * (0.85 + 0.15 * Math.sin(t * 11) * Math.sin(t * 7.3) + 0.08 * Math.sin(t * 23)); };
PLANS.p01b = { dur: 4.4, fadeIn: 0, fadeOut: 0, expo: 0.85, halo: 0, build() { PLANS.p01.build.call(this); const L = new T.SpotLight(col(1, 0.5, 0.2), 3.6, 7, 0.23, 0.7, 2); L.position.set(-0.7, 2.75, -0.7); L.target.position.set(1.12, 1.9, 1.42); scene.add(L, L.target); this.Lt = L; },   // faisceau étroit : le bonnet seul ; pas de halo : de si près, il tachait l'accoudoir de rouge
  update(t) { flambe(this, t + 20, 0); this.Lt.intensity = 3.6 * (0.9 + 0.1 * Math.sin(t * 11) * Math.sin(t * 7.3));
    const oui = coup(t, 0.18, 0.52) + coup(t, 0.62, 0.5), met = sm(2.35, 2.75, t) * (1 - sm(3.3, 4.0, t)); this.tete.rotation.set(-0.16 * oui - 0.05 * met + 0.012 * Math.sin(t * 1.7), 0.22 * sm(1.25, 1.9, t) * (1 - sm(3.4, 4.3, t)), 0.09 * met); this.tete.position.y = 1.5 - 0.025 * oui;
    const u = sm(-1, 5.4, t); look(lerp(0.15, 0.3, u), lerp(1.85, 1.8, u), lerp(4.1, 3.75, u), lerp(0.62, 0.72, u), 1.52, -0.5, 26); } };
// p01c : « Allez… let's cook 2027 ! Ho, ho, ho ! » : le feu s'emballe, une gerbe d'étincelles, le noir sur la dernière seconde
PLANS.p01c = { dur: 5.95, fadeIn: 0, fadeOut: 1, expo: 0.85, halo: 1.2, shutter: 1 / 30, build() { PLANS.p01.build.call(this); const rd = rng(27); this.et = [];
    for (let i = 0; i < 420; i++) { const g = glow(col(1, 0.5 + rd() * 0.25, 0.12 + rd() * 0.12), 1, 4.5); const v = i < 190 ? 0 : 1; g.userData = { t0: (v ? 3.62 : 1.12) + rd() * (v ? 1.2 : 0.9) + (rd() < 0.25 ? 0.5 : 0), x: (rd() - 0.5) * 1.1, vx: (rd() - 0.5) * 3.4, vz: 0.6 + rd() * 5.2, vy: 1.6 + rd() * 3.4, s: 0.032 + rd() * rd() * 0.06, w: 5 + rd() * 9, ph: rd() * 6.28, d: 1.0 + rd() * 1.1 }; scene.add(g); this.et.push(g); } },
  update(t) { const em = 0.75 * sm(0.95, 1.5, t) * (1 - 0.45 * sm(2.4, 3.4, t)) + 0.8 * sm(3.55, 3.95, t); flambe(this, t * 1.0 + 40 + em * 0.6, em);
    this.fl.forEach((f, i) => { f.scale.set(1 + 0.22 * em, 1 + 0.62 * em * (1 + 0.12 * Math.sin(t * 9 + i * 2)), 1); f.position.y = 0.78 + 0.675 * 0.62 * em * 0.86; }); this.lueur.scale.setScalar(5 * (1 + 0.5 * em));
    // les étincelles : elles jaillissent de l'âtre, freinent, montent en tournoyant et s'éteignent
    for (const g of this.et) { const q = g.userData, k = t - q.t0; g.visible = k > 0 && k < q.d; if (!g.visible) continue; const f = (1 - Math.exp(-k * 1.7)) / 1.7; g.position.set(q.x + q.vx * f + 0.07 * Math.sin(k * q.w + q.ph) * k, 0.75 + q.vy * f + 0.25 * k, -2.3 + q.vz * f + 0.07 * Math.cos(k * q.w * 0.8 + q.ph) * k); g.scale.setScalar(q.s * (0.6 + 0.4 * Math.sin(k * 31 + q.ph)) * 1.7); g.material.opacity = sm(0, 0.06, k) * (1 - sm(0.55 * q.d, q.d, k)); }
    // « Ho, ho, ho ! » : le bonnet tressaute trois fois ; sur « cook » il se redresse
    const ho = coup(t, 3.70, 0.26) + coup(t, 3.96, 0.24) + coup(t, 4.12, 0.42); this.tete.position.y = 1.5 + 0.03 * sm(1.0, 1.4, t) + 0.045 * ho; this.tete.rotation.set(0.07 * ho - 0.05 * coup(t, 0.2, 0.6), 0, 0.05 * Math.sin(t * 1.3) + 0.05 * ho);
    const u = sm(0, 5.95, t); look(lerp(-0.35, -0.2, u), lerp(1.5, 1.42, u), lerp(4.3, 3.7, u), 0.3, lerp(1.2, 1.3, u), -2.5, 36); } };

// o0 : la fausse fin. Deux secondes et demie de noir, puis la nuit au-dessus du village : l'Étoile recollée scintille, une paillette s'en détache.
PLANS.o0 = { dur: 9.65, fadeIn: 0, fadeOut: 0, halo: 0.9, expo: 0.82, fondu: (t) => sm(2.5, 5.2, t), build() { this.sky = makeSky({ au: 0.55 }); scene.fog = new T.FogExp2(col(0.035, 0.07, 0.13), 0.0055);
    const hf = (x, z) => 0.5 * fbm(x * 0.05, z * 0.05, 4) - 0.3; terrain(320, 200, hf, snowMat(70)); mountains({ r: 330, h: 85, seed: 5 }); moon([-24, 34, -20], 0.62, { size: 60 }); this.smoke = [];
    const fir = new T.Mesh(firGeo(3, 11), FIRM); fir.scale.set(15, 20, 15); fir.position.set(0, -1, -30); fir.castShadow = true; scene.add(fir);
    for (let i = 0; i < 90; i++) { const u = i / 90, y = lerp(2.5, 16.5, u), r = lerp(5.6, 0.9, Math.pow(u, 0.9)) * 0.86, a = u * 30; const c = [col(1, 0.7, 0.25), col(1, 0.25, 0.15), col(0.3, 0.7, 1)][i % 3]; const g = glow(c, 0.5, 1.9); g.position.set(Math.sin(a) * r, y, -30 + Math.cos(a) * r); scene.add(g); }
    const rd = rng(12), M = [[-12, -21, 0.5], [-20, -27, 0.75], [-9.5, -34, 0.3], [-17.5, -38, 0.5], [11.5, -20, -0.5], [19.5, -25, -0.8], [10, -35, -0.35], [17, -39, -0.6], [-27, -36, 0.7], [27, -35, -0.7], [-6.5, -44, 0.1], [7, -46, -0.1]]; M.forEach(([x, z, a], i) => { const hs = house(3.6 + rd() * 1.3, 3.6, 2.4 + rd() * 0.8, i * 2 + 1); hs.position.set(x, hf(x, z) - 0.25, z); hs.rotation.y = a; scene.add(hs); hs.updateMatrixWorld(true); this.smoke.push(chimneySmoke(hs.localToWorld(hs.chim.clone()))); if (i < 6) { const l = new T.PointLight(col(1, 0.6, 0.25), 2.2, 12, 2); l.position.set(x * 0.86, 1.8, z + 3.2); scene.add(l); } });
    const fl = []; for (let i = 0; i < 60; i++) { const sd = i % 2 ? -1 : 1, x = sd * (24 + h2(i, 1) * 60), z = -22 - h2(i, 2) * 80; fl.push([x, hf(x, z), z, 4 + h2(i, 3) * 5]); } forest(fl);
    this.star = new T.Mesh(starGeo(1.35), goldMat(3)); this.star.position.set(0, 19.7, -30); scene.add(this.star); this.sg = softGlow(GOLD, 14, 1.1); this.sg.position.copy(this.star.position); this.sg.material.fog = false; scene.add(this.sg); this.sl = new T.PointLight(GOLD, 2, 80, 1.6); this.sl.position.set(0, 19.5, -28); scene.add(this.sl);
    // la paillette : un point d'or à quatre branches, et le reflet qu'elle laisse derrière elle
    this.pa = new T.Mesh(shardGeo(0.11), goldMat(9)); this.pg = softGlow(GOLD, 1.5, 1.6); this.pg.material.fog = false; this.br = [0, 1].map(() => { const b = glow(GOLD, 1, 7); b.material.fog = false; scene.add(b); return b; }); scene.add(this.pa, this.pg); this.tr = []; for (let i = 0; i < 26; i++) { const g = glow(GOLD, 0.3, 3.2); g.material.fog = false; scene.add(g); this.tr.push(g); }
    this.snow = snowfall(1500, [70, 40, 60], { size: 0.13 }); },
  chute(k) { return [0.8 + 0.5 * Math.sin(k * 1.35) * sm(0, 1.4, k) + 1.15 * k, 19.35 - 0.35 * k - 0.56 * k * k * (1 - 0.055 * k), -28.6 + 0.35 * Math.sin(k * 1.9)]; },
  update(t) { this.sky.uniforms.t.value = t; const tw = 0.5 + 0.5 * Math.sin(t * 2.3), et = Math.pow(0.5 + 0.5 * Math.sin(t * 3.7 + 1.1), 6); this.star.rotation.y = 0.45 * Math.sin(t * 0.5); this.star.material.emissiveIntensity = 1.9 + 0.7 * tw + 3 * et; this.sg.scale.setScalar(12 + 2 * tw + 6 * et); this.sl.intensity = 1.8 + 0.6 * tw + 1.2 * et; this.smoke.forEach((s) => s.tick(t));
    const k = t - 5.75, v = k > 0; this.pa.visible = this.pg.visible = this.br[0].visible = this.br[1].visible = v; if (v) { const p = this.chute(k), sc = 0.65 + 0.35 * Math.sin(t * 13); this.pa.position.set(...p); this.pa.rotation.set(k * 3, k * 4.1, 0); this.pg.position.set(...p); const na = sm(0, 0.35, k); this.pg.scale.setScalar(2.0 * (0.7 + 0.4 * sc) * na); this.br.forEach((b, i) => { b.position.set(...p); const l = (1.15 + 0.75 * sc) * na; b.scale.set(i ? 0.055 : l, i ? l : 0.055, 1); }); }
    this.tr.forEach((g, i) => { const a = 0.055 * (i + 1), kk = k - a; g.visible = kk > 0; if (!g.visible) return; const p = this.chute(kk), e = i / 26; g.position.set(p[0] + 0.10 * Math.sin(i * 7.3) * e * 2, p[1] - 0.12 * a, p[2]); g.scale.setScalar(0.42 * (1 - e) * (0.55 + 0.45 * Math.sin(t * 17 + i * 2.4))); g.material.opacity = (1 - e) * 0.8; });
    const u = sm(2.3, 8.2, t), w = sm(6.0, 9.6, t); look(lerp(3.2, 2.2, u), lerp(2.2, 2.6, u), lerp(9, 5.5, u), lerp(0.4, 0.8, u), lerp(17.6, 16.2, u) - 5.6 * w, -30, 38); this.snow.tick(t, new T.Vector3(cam.position.x, 14, cam.position.z - 14)); } };
