// La nuit du Golem · la page : qualité, chaîne d'image (halo + tons ACES comme le film), caméra, commandes (clavier, souris, doigt),
// petite carte, sons, écrans, score envoyé au site, robot et console (window.golem).
(async () => {
  await new Promise((r) => setTimeout(r, 30));   // l'écran titre s'affiche avant que le fort ne se construise
  const G = GolemSim, Bot = GolemBot, C = G.C, QS = new URLSearchParams(location.search), ID = QS.get('id') || 'golem',
    V23 = QS.get('final') === '23'; // le grand final passé au 23 (vote des joueurs)
  const mobile = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
  const QUALS = {
    haut: { name: 'haut', px: Math.min(devicePixelRatio || 1, 1.5), aa: 4, shadow: 2048, post: true, particles: 900, snow: 1500, lights: true, mobile: false },
    moyen: { name: 'moyen', px: 1, aa: 0, shadow: 1024, post: true, particles: 600, snow: 900, lights: true, mobile: false },
    bas: { name: 'bas', px: Math.min(devicePixelRatio || 1, 1.25) * 0.8, aa: 0, shadow: 1024, post: false, particles: 320, snow: 450, lights: true, mobile: true }
  };
  // ordinateur : on mesure la carte graphique (moins d'un quart de seconde) pour partir au bon niveau ; si la dernière partie a ramé, un niveau de moins
  const memo = (v) => { try { const cle = '30years:golem:q', jour = new Date().toDateString(); if (v === undefined) { const [q, j] = (localStorage.getItem(cle) || '').split('|'); return j === jour ? q : null; } localStorage.setItem(cle, v + '|' + jour); } catch (e) {} return null; };
  function jauge() { const sc = new T.Scene(), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), rt = new T.WebGLRenderTarget(768, 768), px = new Uint8Array(4), m = new T.ShaderMaterial({ depthTest: false, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'varying vec2 u; uniform float k; void main(){ vec3 q = vec3(u * 9., k); float s = 0.; for (int i = 0; i < 90; i++) { q = fract(q * 1.31 + vec3(.71, .113, .419)); q += dot(q, q.yzx + 19.19); s += sin(q.x * 3. + s) * cos(q.y); q = fract(q); } gl_FragColor = vec4(s * .01 + .5); }' });
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), m); quad.frustumCulled = false; sc.add(quad); let min = 1e9, t0 = 0;   // (les deux premières images ne comptent pas : la carte prépare son programme)
    for (let i = 0; i < 16 && (i < 4 || performance.now() - t0 < 220); i++) { if (i === 2) t0 = performance.now(); m.uniforms.k.value = i * 0.1; const t = performance.now(); R.setRenderTarget(rt); R.render(sc, oc); R.readRenderTargetPixels(rt, 0, 0, 1, 1, px); if (i > 1) min = Math.min(min, performance.now() - t); }
    R.setRenderTarget(null); rt.dispose(); m.dispose(); quad.geometry.dispose(); return min; }
  let ms = 0; const Q = QUALS[QS.get('q')] || (mobile ? QUALS.bas : (() => { ms = jauge(); const n = ms < 4.6 ? 'haut' : ms < 11 ? 'moyen' : 'bas', v = memo(); return QUALS[v === 'bas' || (v === 'moyen' && n === 'haut') ? v : n]; })());
  const film = QS.has('film');
  // ---------- le jour (heure de Paris), ?date= pour tester
  function parisDay(d) { try { return new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); } catch (e) { return d.toISOString().slice(0, 10); } }
  let DAY = parisDay(QS.get('date') ? new Date(QS.get('date')) : new Date());
  // ---------- chaîne d'image
  document.body.prepend(R.domElement); R.domElement.id = 'gl'; R.domElement.style.opacity = 0; if (!QS.has('film')) R.domElement.style.transition = 'opacity .8s';
  if (!Q.post) { R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 0.82; R.outputEncoding = T.sRGBEncoding; }
  let rt = null; const oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), postS = new T.Scene();
  const postM = new T.ShaderMaterial({ depthTest: false, uniforms: { tex: { value: null }, t: { value: 0 }, expo: { value: 0.82 }, halo: { value: 0.9 }, fade: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D tex; uniform float t, expo, halo, fade;
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + t * 37.) * 43758.5453); }
    // un niveau flou de l'image, lu en douceur (bicubique) : sans cela les halos larges se voient en carreaux
    vec3 flou(float l){ vec2 s = vec2(textureSize(tex, int(l))), p = u * s - .5, f = fract(p); p -= f; vec2 w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (4. - 6. * f * f + 3. * f * f * f) / 6., w3 = f * f * f / 6., w2 = 1. - w0 - w1 - w3, g0 = w0 + w1, g1 = w2 + w3, a = (p + w1 / g0 - .5) / s, b = (p + w3 / g1 + 1.5) / s;
      return g0.y * (g0.x * textureLod(tex, a, l).rgb + g1.x * textureLod(tex, vec2(b.x, a.y), l).rgb) + g1.y * (g0.x * textureLod(tex, vec2(a.x, b.y), l).rgb + g1.x * textureLod(tex, b, l).rgb); }
    void main(){ vec2 d = u - .5; float r2 = dot(d, d);
      vec3 c = vec3(texture2D(tex, u + d * r2 * .008).r, texture2D(tex, u).g, texture2D(tex, u - d * r2 * .008).b);
      vec3 b = vec3(0.); for (int i = 3; i < 8; i++) b += max(flou(float(i)) - 1.0, 0.) * (i < 5 ? .16 : .1); c += b * halo;
      c *= expo; c = aces(c); c = pow(c, vec3(.93, .96, 1.02)); c = pow(c, vec3(1. / 2.2));
      c *= 1. - .55 * smoothstep(.14, .7, r2); c += (h(gl_FragCoord.xy) - .5) * .025; gl_FragColor = vec4(c * fade, 1.); }` });
  postS.add(new T.Mesh(new T.PlaneGeometry(2, 2), postM));
  let PX = Q.px;
  function resize() { const w = innerWidth, h = innerHeight; R.setPixelRatio(PX); R.setSize(w, h); cam.aspect = w / h; cam.fov = w < h ? 66 : 57; cam.updateProjectionMatrix();
    if (Q.post) { if (rt) rt.dispose(); rt = new T.WebGLRenderTarget(Math.round(w * PX), Math.round(h * PX), { type: T.HalfFloatType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, samples: QS.has('aa') ? +QS.get('aa') : Q.aa });
      if (!QS.has('rgba')) { rt.texture.internalFormat = 'R11F_G11F_B10F'; rt.texture.format = 'RGB'; } /* lumière sur 32 bits au lieu de 64 : deux fois moins de mémoire à déplacer */ postM.uniforms.tex.value = rt.texture; } }
  addEventListener('resize', resize); resize();
  // ---------- le monde
  let s = G.create(DAY); const W = Monde.build(s.L, Q);
  W.golem.traverse((o) => { if (o.isMesh && o.material.transmission) { o.material.transmission = 0; o.material.needsUpdate = true; } });   // la glace du film redessinait toute la scène : invisible à l'œil, deux fois plus lourd
  // ---------- la caméra : elle suit Flocon comme au bout d'une laisse, se tourne au doigt ou à la souris ; à l'acte 3, elle regarde le Golem
  const camP = new T.Vector3(0, 9, 24), camT = new T.Vector3(0, 3, 0), foyer = new T.Vector3(), want = new T.Vector3(), target = new T.Vector3();
  const laisse = { a: Math.PI / 2, x: 0, z: 0, tour: 0 }; let menuT = 0, montre = true;
  // le noir d'une coupe : 0 (rien) à 1 (noir)
  function noir() { const u = s.phaseT, p = s.p; if (mode !== 'jeu') return 0;
    if (s.phase === 'trans1') return u < 0.8 ? sm(0.35, 0.75, u) : u < C.T_TR1 - 0.6 ? 1 - sm(0.85, 1.3, u) : sm(C.T_TR1 - 0.5, C.T_TR1 - 0.08, u);
    if (s.phase === 'acte2' && u < 0.6) return 1 - sm(0.08, 0.6, u);
    if (s.phase === 'trans2') return u < 0.75 ? sm(0.3, 0.68, u) : 1 - sm(0.8, 1.3, u);
    if (s.phase === 'fin') return u < 4.05 ? sm(3.5, 3.95, u) : 1 - sm(4.1, 4.7, u);
    if (p.cold > 0) return sm(0.4, 0.05, p.cold); if (p.inv > 1.1 && s.stats.colds) return sm(1.15, 1.55, p.inv); return 0; }
  // un mur entre Flocon et la caméra ? elle prend de la hauteur pour regarder par-dessus (le trou de `perce` ne sert plus qu'au ras des murs)
  const HAUTS = { sapin: 0, mat: 0, atre: 2.6, chaise: 0, tonneau: 1.3, buches: 2.0, statue: 1.9, haie: 1.7, fontaine: 1.7, caisses: 1.5, traineau: 1.2, enclume: 1.0 };
  const PILIERS = s.L.murs.filter((w) => w.k === 'arc').flatMap((w) => [w.a0, w.a1].map((a) => ({ x: Math.cos(a) * w.r, z: Math.sin(a) * w.r })));
  let haut = 0, libre = 0, cote = 0; const gene = (ux, uz, D, H0) => { const p = s.p; let H = 0; for (let d = 1.2; d < Math.min(D * 0.86, 8.5); d += 0.6) { const x = p.x + ux * d, z = p.z + uz * d; let h = G.distMurs(x, z) < 0.12 ? 1.95 : 0; for (const o of s.L.obst) { const ho = o.t !== undefined ? HAUTS[o.t] || 0 : o.h || 1.55; if (ho > h && G.len(o.x - x, o.z - z) < o.r + 0.1) h = ho; } for (const o of PILIERS) if (G.len(o.x - x, o.z - z) < 0.95) h = 3.0; if (h) H = Math.max(H, 0.45 + p.y + (h - 0.35) * D / d); } return cl(Math.min(H, 9.2) - H0, 0, 4.2); };
  const monte = (ux, uz, D, dt) => { const v = gene(ux, uz, D, want.y); haut += (v - haut) * (1 - Math.exp(-dt * (v > haut ? 4.5 : 1.3))); want.y += haut; const q = haut * 0.16; want.x -= ux * q; want.z -= uz * q; };
  const suivi = (portrait) => { const p = s.p, g = s.g, pres = sm(17, 8, Math.hypot(p.x - g.x, p.z - g.z)), D0 = (portrait ? 9.2 : 7.6) + 2.0 * pres, ux = Math.cos(laisse.a), uz = Math.sin(laisse.a), b = p.x * ux + p.z * uz, D = Math.max(2.2, Math.min(D0, -b + Math.sqrt(Math.max(0, b * b - p.x * p.x - p.z * p.z + 34.8 * 34.8)))), H = (portrait ? 5.6 : 4.3) + 1.0 * pres + (D0 - D) * 0.8;
    want.set(p.x + ux * D, H + p.y * 0.3, p.z + uz * D); const av = 2.4 * D / D0; target.set(p.x - ux * av, 1.35 + 1.5 * pres * (D / D0) + p.y * 0.2, p.z - uz * av); return D; };
  function placeCamera(dt, vue) {
    const p = s.p, g = s.g, u = s.phaseT, portrait = innerWidth < innerHeight, Tb = s.L.table; let k = 1 - Math.exp(-dt * 9), coupe = false; montre = false; foyer.set(p.x, 0, p.z);
    if (vue === 'menu') { menuT += dt; const a = Math.PI / 2 + 0.35 + Math.sin(menuT * 0.06) * 0.75; want.set(Math.cos(a) * 26, 9.5, Math.sin(a) * 26); target.set(0, 3.2, 0); foyer.set(0, 0, 6); k = 1; }
    else if (s.phase === 'intro') { suivi(portrait); const q = sm(0.2, C.T_INTRO - 0.2, u), e = target.clone(); want.lerp(new T.Vector3(-17.5, 25, 25), 1 - q); want.y += 2.4 * Math.sin(q * Math.PI); target.lerpVectors(new T.Vector3(0, 2, 0), e, q); foyer.lerpVectors(new T.Vector3(0, 0, 8), new T.Vector3(p.x, 0, p.z - 8), q); k = 1; laisse.a = Math.PI / 2; laisse.x = p.x; laisse.z = p.z + 7.6; }
    // l'acte 2 s'ouvre sur la tablée : le vent emporte les huit lanternes
    else if (s.phase === 'trans1' && u > 0.78) { const q = (u - 0.78) / (C.T_TR1 - 0.78); want.set(Tb.x - 5.4 + 1.4 * q, 1.9 + 0.7 * q, Tb.z + 6.2); target.set(Tb.x + 0.7, 1.1 + 2.8 * sm(0.18, 0.62, q), Tb.z); foyer.set(Tb.x, 0, Tb.z); k = 1; }
    // l'acte 3 s'ouvre dans la cour : le Golem revient et tombe à genoux
    else if (s.phase === 'trans2' && u > 0.72) { const q = sm(1.0, C.T_TR2, u); want.set(lerp(8.5, 0, q), lerp(2.2, 6.2, q), lerp(11, 18.2, q)); target.set(0, lerp(4.6, 2.5, q), lerp(g.z, 6.6, q)); foyer.set(0, 0, 0); k = 1; }
    else if (s.phase === 'acte3') { montre = true; const r = Math.hypot(p.x, p.z) || 1, ux = p.x / r, uz = p.z / r, D = portrait ? 12.6 : 8.7; want.set(p.x + ux * D, (portrait ? 8.2 : 6.1) + p.y * 0.3, p.z + uz * D); monte(ux, uz, D, dt); target.set(lerp(p.x, 0, 0.3), 2.5, lerp(p.z, 0, 0.3)); foyer.set(0, 0, 0); k = 1 - Math.exp(-dt * 5.5); }
    // la fin : on tourne autour de lui pendant que ses yeux deviennent dorés, puis on l'attend à la tablée
    else if (s.phase === 'fin') { if (u < 4.02) { if (!finCam || u < finCam.t) finCam = { a: Math.atan2(camP.z, camP.x), r: Math.max(9, Math.hypot(camP.x, camP.z)), y: camP.y }; finCam.t = u; const a = finCam.a + 0.5 * sm(0.3, 4, u), r = lerp(finCam.r, 11, sm(0, 2.6, u)); want.set(Math.cos(a) * r, lerp(finCam.y, 4.0, sm(0, 2.4, u)), Math.sin(a) * r); target.set(0, lerp(2.5, 4.0, sm(0, 2, u)), 0); foyer.set(0, 0, 0); }
      else { const q = sm(4, C.T_FIN - 1, u); want.set(lerp(-8.6, -5.8, q), lerp(3.4, 3.9, q), lerp(Tb.z + 9.2, Tb.z + 7.8, q)); target.set(lerp(1.4, 2.6, q), lerp(2.4, 2.6, q), lerp(Tb.z + 3, Tb.z + 0.2, q)); foyer.set(2, 0, Tb.z + 3); if (portrait) want.multiplyScalar(1).add(new T.Vector3(-2, 1.4, 3.4)); } k = 1; }
    else { montre = s.phase !== 'trans1'; const dx = laisse.x - p.x, dz = laisse.z - p.z; if (Math.hypot(dx, dz) > 0.5) laisse.a = Math.atan2(dz, dx); if (laisse.tour) libre = 1.6; else libre -= dt; laisse.a += laisse.tour; laisse.tour = 0;
      // le Golem ne se met jamais entre Flocon et la caméra : la vue tourne et le garde sur le côté (sauf si le joueur la tourne lui-même)
      { const gd = Math.hypot(g.x - p.x, g.z - p.z), lim = 1.3 * sm(15.5, 9, gd), e = G.angDiff(laisse.a, Math.atan2(g.z - p.z, g.x - p.x)); if (Math.abs(e) > 1.7 || !cote) cote = e < 0 ? -1 : 1; if (libre <= 0 && Math.abs(e) < lim) laisse.a += cote * Math.min(dt * 2.3 * Math.min(1, (lim - Math.abs(e)) * 2.5 + 0.1), 0.2); else if (Math.abs(e) > 0.5) cote = e < 0 ? -1 : 1; }
      const D = suivi(portrait); laisse.x = p.x + Math.cos(laisse.a) * Math.max(4, D); laisse.z = p.z + Math.sin(laisse.a) * Math.max(4, D); foyer.set(p.x - Math.cos(laisse.a) * 7, 0, p.z - Math.sin(laisse.a) * 7);
      if (montre) monte(Math.cos(laisse.a), Math.sin(laisse.a), D, dt);
      if (s.phase === 'acte2' && u < 0.1) k = 1; if (p.inv > 1.5 && s.stats.colds) k = 1;
      const gx = want.x - g.x, gz = want.z - g.z, gd = Math.hypot(gx, gz); if (gd < 7) want.y = lerp(10.5, want.y, sm(4.6, 7, gd)); }   // jamais dans le Golem : la caméra passe au-dessus de lui
    if (portrait && (s.phase === 'fin' ? u < 4.02 : (s.phase === 'trans1' && u > 0.78) || (s.phase === 'trans2' && u > 0.72)) && vue !== 'menu') want.sub(target).multiplyScalar(1.42).add(target);   // téléphone debout : on recule pour tout voir
    if (coupe) k = 1; camP.lerp(want, k); camT.lerp(target, k);
    const sh = W.shake * W.shake * 0.35; cam.position.set(camP.x + (Math.random() - 0.5) * sh, camP.y + (Math.random() - 0.5) * sh, camP.z + (Math.random() - 0.5) * sh); cam.up.set(0, 1, 0); cam.lookAt(camT);
  }
  let finCam = null;
  // ---------- commandes
  const keys = new Set(), edge = { jump: false, throw: false }; let aim = null, stick = { x: 0, y: 0 };
  addEventListener('keydown', (e) => { if (e.repeat) return; keys.add(e.code); if (e.code === 'Space') { edge.jump = true; e.preventDefault(); } if (e.code === 'KeyF' || e.code === 'Enter') edge.throw = true; if (e.code === 'KeyP' || e.code === 'Escape') togglePause(); if (e.code.startsWith('Arrow')) e.preventDefault(); audioOn(); });
  addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function vise(e) { const m = new T.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(m, cam); const hit = new T.Vector3(); if (ray.ray.intersectPlane(plane, hit)) aim = { x: hit.x, z: hit.z }; edge.throw = true; }
  // glisser sur l'image tourne la vue ; un simple clic lance (à l'acte 3, dès l'appui : c'est une affaire de rythme)
  let gliss = null; const el = R.domElement; el.style.touchAction = 'none';
  el.addEventListener('pointerdown', (e) => { audioOn(); if (e.pointerType !== 'touch' && s.phase === 'acte3') { vise(e); return; } if (gliss) return; gliss = { id: e.pointerId, x: e.clientX, x0: e.clientX, y0: e.clientY, bouge: false }; try { el.setPointerCapture(e.pointerId); } catch (_) {} });
  el.addEventListener('pointermove', (e) => { if (!gliss || e.pointerId !== gliss.id) return; if (!gliss.bouge && Math.hypot(e.clientX - gliss.x0, e.clientY - gliss.y0) > 7) gliss.bouge = true; if (gliss.bouge) laisse.tour += (e.clientX - gliss.x) * (e.pointerType === 'touch' ? 0.0085 : 0.006); gliss.x = e.clientX; });
  const lacheG = (e) => { if (!gliss || e.pointerId !== gliss.id) return; if (!gliss.bouge && e.type === 'pointerup' && e.pointerType !== 'touch') vise(e); gliss = null; }; el.addEventListener('pointerup', lacheG); el.addEventListener('pointercancel', lacheG);
  function input() {
    let f = 0, r = 0; if (keys.has('ArrowUp') || keys.has('KeyW')) f += 1; if (keys.has('ArrowDown') || keys.has('KeyS')) f -= 1; if (keys.has('ArrowRight') || keys.has('KeyD')) r += 1; if (keys.has('ArrowLeft') || keys.has('KeyA')) r -= 1;
    if (keys.has('KeyQ')) laisse.tour -= G.DT * 2.2; if (keys.has('KeyE')) laisse.tour += G.DT * 2.2;
    f += -stick.y; r += stick.x;
    const fx = camT.x - camP.x, fz = camT.z - camP.z, fl = Math.hypot(fx, fz) || 1, ux = fx / fl, uz = fz / fl;
    const inp = { mx: ux * f - uz * r, mz: uz * f + ux * r, jump: edge.jump, throw: edge.throw };
    if (edge.throw && aim) { inp.ax = aim.x - s.p.x; inp.az = aim.z - s.p.z; }
    edge.jump = edge.throw = false; aim = null; return inp;
  }
  // le téléphone : manette à gauche, Sauter et Lancer à droite
  const pad = document.getElementById('pad');
  if (mobile) { const base = document.getElementById('stick'), knob = base.firstElementChild; let id = null, cx = 0, cy = 0;
    const move = (e) => { if (e.pointerId !== id) return; let dx = e.clientX - cx, dy = e.clientY - cy; const m = Math.hypot(dx, dy), R0 = 46; if (m > R0) { dx *= R0 / m; dy *= R0 / m; } stick = { x: dx / R0, y: dy / R0 }; knob.style.transform = `translate(${dx}px, ${dy}px)`; };
    base.addEventListener('pointerdown', (e) => { id = e.pointerId; base.setPointerCapture(id); const r = base.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; move(e); audioOn(); });
    base.addEventListener('pointermove', move); const up = (e) => { if (e.pointerId !== id) return; id = null; stick = { x: 0, y: 0 }; knob.style.transform = ''; }; base.addEventListener('pointerup', up); base.addEventListener('pointercancel', up);
    document.getElementById('bJump').addEventListener('pointerdown', (e) => { e.preventDefault(); edge.jump = true; audioOn(); });
    document.getElementById('bThrow').addEventListener('pointerdown', (e) => { e.preventDefault(); edge.throw = true; audioOn(); }); }
  // ---------- sons (Web Audio, rien à télécharger sauf le grondement du Golem)
  let AC = null, master, windG, fireG, golemBuf = null;
  function audioOn() { if (AC || film) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = 0.7; master.connect(AC.destination);
      const nb = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; AC.noise = nb;
      const loop = (freq, q) => { const src = AC.createBufferSource(); src.buffer = nb; src.loop = true; const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; const g = AC.createGain(); g.gain.value = 0; src.connect(f); f.connect(g); g.connect(master); src.start(); return g; };
      windG = loop(420, 0.6); fireG = loop(2600, 0.4);
      fetch('golem-js/golem.mp3').then((r) => r.arrayBuffer()).then((b) => AC.decodeAudioData(b)).then((b) => { golemBuf = b; }).catch(() => {}); } catch (e) { AC = null; } }
  function noiseHit(dur, f0, f1, gain, type = 'lowpass') { if (!AC || gain < 0.004) return; const s0 = AC.createBufferSource(); s0.buffer = AC.noise; const f = AC.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, AC.currentTime); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), AC.currentTime + dur); const g = AC.createGain(); g.gain.setValueAtTime(gain, AC.currentTime); g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + dur); s0.connect(f); f.connect(g); g.connect(master); s0.start(); s0.stop(AC.currentTime + dur); }
  function tone(freq, dur, gain, type = 'sine', when = 0) { if (!AC || gain < 0.002) return; const o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime + when; o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05); }
  const chime = (notes, gap = 0.09, g = 0.12) => notes.forEach((n, i) => { tone(n, 1.1, g, 'triangle', i * gap); tone(n * 2, 0.6, g * 0.3, 'sine', i * gap); });
  function roar(gain = 0.9, at = 0) { if (!AC || !golemBuf) { noiseHit(1.8, 300, 60, 0.6); return; } const src = AC.createBufferSource(); src.buffer = golemBuf; const g = AC.createGain(); g.gain.value = gain; src.connect(g); g.connect(master); src.start(AC.currentTime, at, 4.5); g.gain.setValueAtTime(gain, AC.currentTime + 3.5); g.gain.linearRampToValueAtTime(0, AC.currentTime + 4.5); }
  // ---------- la petite carte : les lieux, les murs, Flocon, le Golem, et combien de choses restent à trouver dans chaque lieu
  const $ = (id) => document.getElementById(id), carte = $('carte'), CX = 264, KM = (CX / 2 - 10) / 37, mx = (x) => CX / 2 + x * KM; carte.width = carte.height = CX; const cg = carte.getContext('2d', { willReadFrequently: true }), fond = document.createElement('canvas'); fond.width = fond.height = CX;
  { const g = fond.getContext('2d'); g.fillStyle = 'rgba(7,14,30,.74)'; g.beginPath(); g.arc(CX / 2, CX / 2, CX / 2 - 2, 0, 7); g.fill(); g.lineCap = 'round'; g.strokeStyle = '#8fb6e6'; g.lineWidth = 5; g.beginPath(); g.arc(CX / 2, CX / 2, 36.6 * KM, Math.PI / 2 + 0.12, Math.PI / 2 - 0.12 + 2 * Math.PI); g.stroke(); g.lineWidth = 4;
    for (const w of s.L.murs) { g.beginPath(); if (w.k === 'arc') g.arc(CX / 2, CX / 2, w.r * KM, w.a0, w.a1); else { g.moveTo(mx(w.x0), mx(w.z0)); g.lineTo(mx(w.x1), mx(w.z1)); } g.stroke(); }
    g.fillStyle = '#b3323a'; const Tb = s.L.table; g.fillRect(mx(Tb.x - Tb.hx), mx(Tb.z) - 4, 2 * Tb.hx * KM, 8); g.fillStyle = 'rgba(143,182,230,.5)'; for (const o of s.L.decor) if (o.r > 1.2) { g.beginPath(); g.arc(mx(o.x), mx(o.z), o.r * KM * 0.8, 0, 7); g.fill(); } }
  function dessineCarte() { const g = cg, p = s.p, t = W.t; g.clearRect(0, 0, CX, CX); g.drawImage(fond, 0, 0); const pastille = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    s.L.braz.forEach((b, i) => { const on = s.braz[i].lit, vise = s.phase === 'acte1' && p.bois && !on; pastille(mx(b.x), mx(b.z), vise ? 7 + 2.5 * Math.sin(t * 6) : 6, on ? '#ff9a3c' : vise ? '#ffcf7a' : '#5b6d8c'); });
    s.L.steles.forEach((q, i) => { if (s.grav[i].lue) { g.fillStyle = '#ffcf7a'; g.fillRect(mx(q.x) - 4, mx(q.z) - 4, 8, 8); } });
    if (s.phase === 'acte2' && p.lan.length) { g.strokeStyle = '#ffcf7a'; g.lineWidth = 3; g.globalAlpha = 0.55 + 0.45 * Math.sin(t * 6); g.strokeRect(mx(-4.4), mx(-28) - 9, 8.8 * KM, 18); g.globalAlpha = 1; }
    const reste = G.resteDe(s); g.font = '800 25px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const ou = [[0, 7.5], [-8, 27], [27, 8], [-8.5, -21.5], [-26, 8]]; reste.forEach((n, l) => { if (!n) return; const x = mx(ou[l][0]), y = mx(ou[l][1]); pastille(x, y, 16, '#ffcf7a'); g.fillStyle = '#2a1300'; g.fillText(String(n), x, y + 1); });
    { const d = Math.hypot(s.g.x - p.x, s.g.z - p.z), pr = d < 17 && s.phase !== 'acte3', x = mx(W.golem.position.x), y = mx(W.golem.position.z); if (pr) { g.strokeStyle = 'rgba(255,120,90,.9)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 17 + 3 * Math.sin(t * 7), 0, 7); g.stroke(); } pastille(x, y, 12, '#2f63c9'); pastille(x - 4, y - 1, 2.6, '#dff0ff'); pastille(x + 4, y - 1, 2.6, '#dff0ff'); }
    g.save(); g.translate(mx(p.x), mx(p.z)); g.rotate(p.face); g.fillStyle = '#eafffb'; g.strokeStyle = '#0c6a66'; g.lineWidth = 3; g.beginPath(); g.moveTo(13, 0); g.lineTo(-8, 8.5); g.lineTo(-4, 0); g.lineTo(-8, -8.5); g.closePath(); g.stroke(); g.fill(); g.restore(); }
  // ---------- l'interface
  const hud = $('hud'), toastEl = $('toast'), screen = $('screen'), hint = $('hint'), conte = $('conte');
  let toasts = [], toastT = 0, conteT = 0;
  function toast(txt, cls = '') { const debut = (t) => t.split(' · ')[0], q = toasts[toasts.length - 1]; if (txt.includes(' · ') && q && debut(q.txt) === debut(txt)) q.txt = txt; else if (toasts.length < 3) toasts.push({ txt, cls }); }   // « 5 / 8 », « 6 / 8 », « 7 / 8 » d'un coup : on ne dit que le dernier
  const ACTS = { acte1: ['Acte I', 'Le réveil'], acte2: ['Acte II', 'La tempête'], acte3: ['Acte III', 'Le cœur'] };
  function bigTitle(a, b, sub) { const e = $('big'); e.innerHTML = `<small>${a}</small><b>${b}</b>${sub ? `<span>${sub}</span>` : ''}`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  const fr = (t) => t.replace(/ ([:!?;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');   // la ponctuation française ne passe jamais seule à la ligne
  const met = (e, txt) => { txt = fr(txt); if (e.textContent !== txt) e.textContent = txt; };
  // une flèche au bord de l'image vers un point qu'on ne voit pas
  function fleche(e, v, voir) { if (!voir) { e.hidden = true; return; } v.project(cam); const off = v.z > 1 || Math.abs(v.x) > 0.92 || Math.abs(v.y) > 0.9; e.hidden = !off; if (!off) return; let x = v.x, y = v.y; if (v.z > 1) { x = -x; y = -y; } const m = Math.max(Math.abs(x) / 0.85, Math.abs(y) / 0.72, 1e-3); x /= m; y /= m; e.style.left = `${(x * 0.5 + 0.5) * 100}%`; e.style.top = `${(-y * 0.5 + 0.5) * 100}%`; e.style.transform = `translate(-50%, -50%) rotate(${Math.atan2(-y * innerHeight, x * innerWidth)}rad)`; }
  const VF = new T.Vector3();
  // au bout de 40 s d'acte 3, on montre où se placer : la lueur au sol (g3-scene.js) et un message qui dit de quel côté aller. Ni les règles ni les points ne changent.
  const AIDE = 40, aide3 = () => s.phase === 'acte3' && s.phaseT > AIDE;
  function coteFis() { const p = s.p, c = G.crackPos(s, s.cracks.i), a = Math.atan2(p.z, p.x); let d = (c.a - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d) < 0.75 ? '' : d > 0 ? 'gauche' : 'droite'; }
  function hudUpdate() {
    if (window.golem && window.golem.hudOff) return;   // (mesure du coût de l'interface)
    const a = s.phase, p = s.p, jeu = a.startsWith('acte'); hud.hidden = !jeu || mode !== 'jeu';
    const act = ACTS[a]; if (act) met($('actT'), `${act[0]} · ${act[1]}`);
    met($('obj'), a === 'acte1' ? `Braseros ${s.stats.braz} / 4` : a === 'acte2' ? `Lanternes ${s.lant.placed} / ${C.LANTERNS}${p.lan.length ? ` · ${p.lan.length} sur la tête` : ''}` : a === 'acte3' ? `Fissures ${s.cracks.i} / ${C.CRACKS}` : '');
    $('warm').style.setProperty('--k', (p.warm / 100).toFixed(3)); $('warm').classList.toggle('low', p.warm < 35);
    const r = G.scoreOf(s); met($('score'), `${(s.over ? r.total : r.live).toLocaleString('fr-FR')} pts`); const tt = Math.floor(s.stats.playT); met($('clock'), `${Math.floor(tt / 60)}:${String(tt % 60).padStart(2, '0')}`); met($('bonus'), `✦ ${s.stats.pail} / ${C.PAILLETTES}   ▣ ${s.stats.grav} / ${C.GRAVURES}`); met($('lieu'), a === 'acte3' ? G.LIEUX[0] : G.LIEUX[p.lieu]);
    if (jeu) dessineCarte();
    // une aide qui dit quoi faire maintenant
    let h = ''; const f0 = s.fists[0], dG = Math.hypot(p.x - s.g.x, p.z - s.g.z), rs = G.resteDe(s), ici = rs[G.lieuDe(p.x, p.z)];
    if (p.cold > 0) h = 'Brr… Flocon se réchauffe au brasero le plus proche.';
    else if (f0 && a !== 'acte3' && dG < 17) h = f0.stomp ? 'Il va piétiner : saute quand l’onde arrive, ou passe derrière un mur !' : 'Sors du cercle doré, puis saute l’onde !';
    else if (a === 'acte1') h = p.lightK >= 0 ? 'Ne bouge plus : le brasero s’allume…' : p.bois ? 'Porte le fagot à un brasero éteint de la grande cour, et reste à côté.' : s.bois.some((b) => b.st === 'sol') ? 'Ramasse le fagot.' : ici ? 'Un fagot se cache ici : fonce dans les tas de neige, suis les étincelles.' : 'Plus de fagot ici : regarde la carte, va dans un autre lieu.';
    else if (a === 'acte2') h = s.gust && s.gust.warn > 0 ? 'Rafale ! Mets-toi derrière un mur ou un bloc de glace.' : s.gust && s.gust.on > 0 && !s.gust.ab ? 'Le vent te pousse : trouve un abri !' : s.pebs.some((q) => !q.sleep && Math.hypot(q.x - p.x, q.z - p.z) < 9) ? (mobile ? 'Un caillou grognon : touche « Lancer » pour l’endormir.' : 'Un caillou grognon : clique dessus pour l’endormir.') : p.lan.length >= C.MAXL || (p.lan.length && s.lant.placed + p.lan.length >= C.LANTERNS) ? 'Rapporte les lanternes à la tablée, au nord.' : ici ? 'Une lanterne luit par ici : cherche dans les recoins, suis les étincelles.' : p.lan.length ? 'Rapporte-les à la tablée, ou cherche encore : tu peux en porter 3.' : 'Plus de lanterne ici : regarde la carte, va dans un autre lieu.';
    else if (a === 'acte3') h = !p.flame ? 'Prends une flamme à un brasero.' : aide3() ? (coteFis() ? `La fissure dorée est plus à ${coteFis()} : va jusqu’à la lueur.` : 'Tu es en face : lance quand sa poitrine s’illumine.') : 'Mets-toi face à la fissure qui bat, et lance quand sa poitrine s’illumine.';
    met(hint, h); hint.hidden = !h || conteT > 0;
    fleche($('arrow'), VF.set(0, 0, 0), false); if (a === 'acte3' && W.cracks[s.cracks.i]) fleche($('arrow'), W.cracks[s.cracks.i].m.getWorldPosition(VF), true);
    fleche($('danger'), VF.set(s.g.x, 3, s.g.z), (a === 'acte1' || a === 'acte2') && dG < 17 && p.cold <= 0);
  }
  function onEvents() {
    for (const e of s.events) {
      Monde.onEvent(W, s, e); const pres = e.d === undefined ? 1 : Math.max(0.08, 1 - e.d / 36);
      switch (e.type) {
        case 'phase': if (ACTS[e.phase]) bigTitle(ACTS[e.phase][0], ACTS[e.phase][1], e.phase === 'acte1' ? 'Trouve 4 fagots sous la neige, rallume les 4 braseros' : e.phase === 'acte2' ? `Le vent a emporté les ${C.LANTERNS} lanternes : rapporte-les à la tablée` : 'Rends sa chaleur à chaque fissure'); break;
        case 'roar': roar(0.9, e.t > 6 ? 6 : 0); break;
        case 'lieu': if (e.neuf) { toast(G.LIEUX[e.i]); chime([523, 784], 0.12, 0.05); } break;
        case 'windup': if (e.kind === 'stomp') noiseHit(0.9, 120, 60, 0.25); else tone(110, 0.5, 0.06, 'sawtooth'); break;
        case 'pas': noiseHit(0.55, 220, 40, 0.75 * pres * pres); tone(42, 0.35, 0.28 * pres * pres); break;
        case 'fist': noiseHit(0.8, 900, 50, 0.9 * pres); tone(45, 0.6, 0.4 * pres); break;
        case 'stomp': case 'genou': noiseHit(1.1, 700, 40, 1.0 * pres); tone(38, 0.9, 0.5 * pres); break;
        case 'ice': noiseHit(0.35, 6000, 1500, 0.25, 'highpass'); tone(1900 + Math.random() * 900, 0.25, 0.05, 'triangle'); break;
        case 'jump': tone(520, 0.12, 0.05, 'sine'); break;
        case 'dodge': tone(880, 0.15, 0.04, 'triangle'); break;
        case 'hit': noiseHit(0.3, 900, 200, 0.4); tone(180, 0.25, 0.1, 'square'); break;
        case 'cold': toast('Brr… Flocon a trop froid : il se réchauffe, ça coûte des points.', 'cold'); chime([392, 330, 262], 0.12, 0.08); break;
        case 'tas': noiseHit(0.35, 2400, 500, 0.3, 'bandpass'); if (e.quoi === 'bois') toast('Un fagot !', 'gold'); if (e.quoi === 'caillou') toast('Un caillou grognon ! Endors-le d’une boule de neige.', 'cold'); break;
        case 'pail': tone(880 * Math.pow(2, [0, 2, 4, 7, 9][e.n % 5] / 12), 0.7, 0.09, 'triangle'); tone(1760 * Math.pow(2, [0, 2, 4, 7, 9][e.n % 5] / 12), 0.4, 0.03); if (e.n === C.PAILLETTES) toast('Les 24 paillettes de l’Étoile !', 'gold'); break;
        case 'bois': chime([440, 554], 0.07, 0.08); break;
        case 'grav': { conteT = 6; const g = $('gravure').getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, 384, 512); g.drawImage(Monde.GRAV[(e.n - 1) % 4].image, 0, 0); $('conteT').textContent = e.txt; $('conteN').textContent = `Gravure ${e.n} / ${C.GRAVURES}`; conte.classList.add('on'); chime([392, 494, 587, 740], 0.16, 0.09); break; }
        case 'brazLit': { const n = s.stats.braz; toast(n < 4 ? `Brasero rallumé · ${n} / 4` : 'Les quatre braseros brûlent !', 'gold'); chime([523, 659, 784]); break; }
        case 'souffle': noiseHit(3.2, 900, 200, 0.8, 'bandpass'); break;
        case 'pick': chime([660, 880], 0.06, 0.07); if (e.n === C.MAXL) toast('Trois lanternes : c’est tout ce que Flocon peut porter.'); break;
        case 'drop': toast(e.bois ? 'Le fagot est tombé !' : e.n > 1 ? 'Les lanternes sont tombées !' : 'La lanterne est tombée !', 'cold'); break;
        case 'place': toast(`Lanterne rapportée · ${e.slot + 1} / ${C.LANTERNS}`, 'gold'); chime([587, 740, 880, 1175], 0.07); break;
        case 'gustWarn': toast('Rafale ! Vite, un abri.', 'cold'); break;
        case 'peb': tone(160, 0.3, 0.06, 'sawtooth'); break;
        case 'plouf': noiseHit(0.15, 1800, 500, 0.12, 'bandpass'); break;
        case 'sleep': chime([784, 659], 0.1, 0.06); break;
        case 'tired': chime([392, 494, 587], 0.15); break;
        case 'flame': chime([988], 0.05, 0.05); break;
        case 'throw': noiseHit(0.2, 2000, 600, 0.08, 'bandpass'); break;
        case 'crackLit': toast(`Fissure rallumée · ${s.cracks.i} / ${C.CRACKS}`, 'gold'); chime([523, 659, 784, 1047], 0.08, 0.14); break;
        case 'miss': toast(e.wrong ? (aide3() && coteFis() ? `Pas en face : la fissure est plus à ${coteFis()} !` : 'Pas en face de la fissure !') : e.early ? 'Trop tôt : attends que sa poitrine s’illumine.' : 'Trop tard : il a déjà soufflé.', 'cold'); tone(150, 0.4, 0.08, 'sawtooth'); break;
        case 'noflame': toast('Il te faut une flamme : passe à un brasero.'); break;
        case 'win': bigTitle('Joyeux Noël', V23 ? 'Les deux derniers éclats' : 'Le dernier éclat', 'Ses yeux deviennent dorés…'); chime([523, 659, 784, 1047, 1319], 0.18, 0.16); break;
        case 'tablee': bigTitle('', 'Une place à table', s.stats.grav === C.GRAVURES ? 'Cette fois, quelqu’un lui en avait gardé une.' : ''); chime([659, 784, 988, 1319], 0.22, 0.12); break;
        case 'over': showEnd(); break;
      }
    }
    s.events.length = 0;
  }
  function toastTick(dt) { toastT -= dt; if (toastT <= 0 && toasts.length) { const q = toasts.shift(); toastEl.textContent = fr(q.txt); toastEl.className = 'on ' + q.cls; toastT = 2.0; } else if (toastT <= 0) toastEl.className = ''; if (conteT > 0) { conteT -= dt; if (conteT <= 0) conte.classList.remove('on'); } }
  // ---------- écrans : titre, pause, fin
  let mode = 'menu', paused = false, botOn = null, played = false;
  function showTitle() { screen.hidden = false; screen.innerHTML = `<div class="card"><p class="eyebrow">${V23 ? 'Porte 23 · Le grand final' : 'Porte 24 · La nuit de Noël'}</p><h1>La nuit du Golem</h1>
    <p class="lead">Le Golem s'est réveillé, seul dans son fort. ${V23 ? 'Les deux derniers éclats sont dans son cœur, glacés' : 'Le dernier éclat est dans son cœur, glacé'}. On ne va pas le battre&nbsp;: on va le réchauffer.</p>
    <ol><li><b>Le réveil</b> Fonce dans les tas de neige pour trouver 4 fagots, et rallume les 4 braseros de la cour.</li>
    <li><b>La tempête</b> Le vent disperse les 8 lanternes dans tout le fort&nbsp;: retrouve-les, rapporte-les à la tablée.</li>
    <li><b>Le cœur</b> Prends une flamme, mets-toi face à la fissure qui bat, et lance quand sa poitrine s'illumine.</li></ol>
    <p class="keys">Sors des cercles dorés, saute les ondes. Les étincelles montrent le chemin. En bonus&nbsp;: 24 paillettes et 4 gravures.</p>
    <p class="keys">${mobile ? 'Manette à gauche · <b>Sauter</b> et <b>Lancer</b> à droite · <b>glisse le doigt</b> pour tourner la vue' : '<b>ZQSD</b> ou flèches · <b>Espace</b> sauter · <b>clic</b> lancer · <b>glisser la souris</b> tourner la vue · <b>P</b> pause'}</p>
    <button id="go" class="btn" disabled>Le fort se prépare…</button><p class="small">5 à 6 minutes. Jamais de fin brutale&nbsp;: un coup de froid coûte des points, la partie va toujours au bout.</p></div>`;
    $('go').onclick = () => { audioOn(); start(); }; if (pret) { $('go').disabled = false; $('go').textContent = 'Commencer'; } }
  function start(opts = {}) {
    s = G.create(DAY); screen.hidden = true; if (mobile) pad.hidden = false; mode = 'jeu'; paused = false; haut = 0; played = !opts.bot; menuT = 0; finCam = null; toasts.length = 0; toastT = conteT = 0; conte.classList.remove('on'); W.yaw0 = undefined; W.temp = 0; W.tasK.fill(1); W.traces.forEach((q) => { q.m.visible = false; }); laisse.a = Math.PI / 2; laisse.x = s.p.x; laisse.z = s.p.z + 7; laisse.tour = 0;
    if (!opts.bot && !film) try { if (window.parent !== window) window.parent.postMessage({ type: '30years:start', game: ID }, '*'); } catch (e) {}
  }
  const manette = (v) => { if (mobile) pad.hidden = !v; };
  function togglePause() { if (mode !== 'jeu' || s.over) return; paused = !paused; screen.hidden = !paused; if (paused) { screen.innerHTML = `<div class="card small-card"><h2>Pause</h2><button id="resume" class="btn">Reprendre</button></div>`; $('resume').onclick = togglePause; } }
  function showEnd() {
    const r = { total: s.score, detail: s.detail }, grade = s.grade, mm = Math.floor(s.stats.playT / 60), ss = Math.floor(s.stats.playT % 60);
    setTimeout(() => { manette(false); screen.hidden = false; screen.innerHTML = `<div class="card end"><p class="eyebrow">La nuit du Golem · ${mm} min ${String(ss).padStart(2, '0')}</p><h1>${r.total.toLocaleString('fr-FR')} <small>pts</small></h1><p class="grade g${grade}">Mention ${grade}</p>
      <table>${r.detail.map((d) => `<tr><td>${d[0]}</td><td>${d[1]}</td><td>${d[2] >= 0 ? '+' : ''}${d[2].toLocaleString('fr-FR')}</td></tr>`).join('')}</table>
      <p class="lead">Le Golem a pris sa place au bout de la tablée. ${V23 ? 'Les deux derniers éclats sont rapportés' : 'Le dernier éclat est rapporté'}.</p><button id="again" class="btn">Rejouer</button></div>`; $('again').onclick = () => start(); }, film ? 0 : 400);
    if (played && !botOn && !film) try { if (window.parent !== window) window.parent.postMessage({ type: '30years:score', game: ID, score: s.score }, '*'); } catch (e) {}
  }
  // ---------- la boucle : pas fixe de 1/120 s, l'image quand le navigateur la demande
  let acc = 0, last = performance.now(), frozen = false, perf = [], plafond = 9, peine = 0;
  function frame(now) {
    requestAnimationFrame(frame); let dt = Math.min(0.1, (now - last) / 1000); last = now; if (frozen) return;
    if (mode === 'jeu' && !paused) { acc += dt; while (acc >= G.DT) { const inp = botOn ? botOn.decide(s) : input(); G.step(s, inp); acc -= G.DT; } onEvents(); }
    render(paused ? 0 : dt); adapt(dt);
  }
  function render(dt) { W.aide = aide3(); Monde.sync(W, s, mode === 'jeu' ? dt : dt * 0.3); placeCamera(dt, mode === 'menu' ? 'menu' : 'jeu'); dessine(dt); }
  function dessine(dt) { Monde.vue(W, s, montre, foyer); hudUpdate(); toastTick(dt); const nr = noir();
    if (AC) { const on = s.gust && s.gust.on > 0; windG.gain.value = lerp(windG.gain.value, s.phase === 'acte2' ? (on ? 0.5 : 0.12) : 0.05, 0.05); let fd = 1e9; s.L.braz.forEach((b, i) => { if (s.braz[i].lit) fd = Math.min(fd, Math.hypot(b.x - s.p.x, b.z - s.p.z)); }); fireG.gain.value = lerp(fireG.gain.value, fd < 1e8 ? 0.18 / (1 + fd * 0.3) : 0, 0.1); }
    if (Q.post) { postM.uniforms.t.value = W.t; postM.uniforms.fade.value = (mode === 'menu' ? 0.85 : 1) * (1 - nr); R.setRenderTarget(rt); R.render(scene, cam); R.setRenderTarget(null); R.render(postS, oc); } else { $('noir').style.opacity = nr; R.render(scene, cam); } }
  // si l'ordinateur peine : moins de pixels (jamais pendant un film)
  function adapt(dt) { if (film || QS.get('q')) return; perf.push(dt); if (perf.length < 90) return; const m = perf.sort((a, b) => a - b)[45]; perf = [];
    // même au plus petit, ça rame encore : plus d'anticrénelage maintenant, et la prochaine partie démarrera un niveau plus bas
    if (m > 1 / 34 && PX <= 0.56) { if (++peine === 2) { if (rt && Q.aa) { Q.aa = 0; resize(); } if (!mobile && Q.name !== 'bas') memo(Q.name === 'haut' ? 'moyen' : 'bas'); } } else peine = 0;
    if (m > 1 / 42 && PX > 0.55) { plafond = PX * 0.94; PX = Math.max(0.55, PX * 0.85); resize(); } else if (m < 1 / 57 && PX * 1.08 < Math.min(Q.px * 1.001, plafond)) { PX *= 1.08; resize(); } }
  // tout dessiner une fois avant de jouer : la carte graphique prépare ses programmes maintenant, pas en pleine partie
  // (une matière à la fois : la page reste vivante et le bouton dit où on en est)
  let pret = false;
  async function chauffe() {
    render(0); const caches = [], coupes = [], parMat = new Map(); scene.traverse((o) => { if (!o.visible) { caches.push(o); o.visible = true; } if (o.frustumCulled) { coupes.push(o); o.frustumCulled = false; } if (o.material) { const k = o.material.uuid; (parMat.get(k) || parMat.set(k, []).get(k)).push(o); } });
    const dessin = () => { R.setRenderTarget(Q.post ? rt : null); R.render(scene, cam); }, lots = [...parMat.values()], go = document.getElementById('go'); cam.layers.set(1); scene.traverse((o) => { if (o.isLight) o.layers.enable(1); });
    let t0 = performance.now(); for (let i = 0; i < lots.length; i++) { lots[i].forEach((o) => o.layers.enable(1)); dessin(); if (performance.now() - t0 > 60) { if (go) go.textContent = `Le fort se prépare… ${Math.round(100 * (i + 1) / lots.length)} %`; await new Promise((r) => setTimeout(r, 12)); t0 = performance.now(); } }
    Monde.GRAV.forEach((t) => R.initTexture(t)); hud.hidden = false; hudUpdate(); dessineCarte(); { const g = $('gravure').getContext('2d', { willReadFrequently: true }); Monde.GRAV.forEach((t) => g.drawImage(t.image, 0, 0)); } try { await Promise.race([Promise.all(['900 40px Fraunces', 'italic 600 18px Fraunces', '700 16px Inter', '800 25px Inter'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 600))]); } catch (e) {}
    // l'interface aussi : chaque état est dessiné une fois, caché derrière l'écran titre
    { const im = () => new Promise((r) => { const u = setTimeout(r, 120); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(u); r(); })); }), w = $('warm'), fl = [$('arrow'), $('danger')]; hint.hidden = false; hint.textContent = 'Le fort se prépare…'; fl.forEach((f) => { f.hidden = false; f.style.left = '50%'; f.style.top = '50%'; f.style.transform = 'rotate(.6rad)'; });
      for (const [k, low, c] of [[0.8, 0, ''], [0.55, 0, 'gold'], [0.3, 1, 'cold'], [0.12, 1, '']]) { w.style.setProperty('--k', k); w.classList.toggle('low', !!low); toastEl.textContent = 'Un fagot !'; toastEl.className = 'on ' + c; conte.classList.toggle('on', k < 0.6); bigTitle('Acte I', 'Le réveil', 'Trouve 4 fagots'); await im(); await im(); }
      $('big').classList.remove('on'); toastEl.className = ''; conte.classList.remove('on'); fl.forEach((f) => { f.hidden = true; }); hint.hidden = true; hud.hidden = true; }
    cam.layers.set(0); dessin(); caches.forEach((o) => { o.visible = false; }); coupes.forEach((o) => { o.frustumCulled = true; }); R.setRenderTarget(null); render(0); render(0);
    pret = true; window.golem.pret = true; R.domElement.style.opacity = 1; if (go) { go.textContent = 'Commencer'; go.disabled = false; } last = performance.now(); requestAnimationFrame(frame); }
  showTitle();
  // ---------- console (essais, robot, film de l'épisode 18)
  // golem.step(n) avance de n pas de 1/120 s, partie figée ; avec ?film, la caméra glisse comme en jeu (sinon elle se place d'un coup)
  window.golem = {
    get s() { return s; }, W, Q, DAY, laisse, state: () => ({ phase: s.phase, t: +s.t.toFixed(2), warm: Math.round(s.p.warm), braz: s.stats.braz, lant: s.lant.placed, porte: s.p.lan.length, cracks: s.cracks.i, pail: s.stats.pail, grav: s.stats.grav, lieu: G.LIEUX[s.p.lieu], score: G.scoreOf(s).total, stats: s.stats }),
    start: () => start(), bot(o = {}) { start({ bot: true }); botOn = Bot.make(G, o.profile || 'expert', o.seed || 1); if (!o.live) { let n = 0; while (!s.over && n < 120 * 900) { G.step(s, botOn.decide(s)); s.events.length = 0; n++; } const r = { score: s.score, grade: s.grade, time: +s.stats.playT.toFixed(1) }; botOn = null; return r; } return 'robot en jeu'; },
    stop() { botOn = null; },
    acte(n) { start({ bot: true }); botOn = null; const b = Bot.make(G, 'expert', 1), ph = n >= 3 ? 'acte3' : n >= 2 ? 'acte2' : 'acte1'; while (s.phase !== ph && s.t < 900) { G.step(s, b.decide(s)); s.events.length = 0; } this.settle(2); return s.phase; },
    freeze(b = true) { frozen = b; last = performance.now(); }, step(n = 1, inp = {}) { for (let i = 0; i < n; i++) G.step(s, botOn ? botOn.decide(s) : inp); onEvents(); Monde.sync(W, s, n * G.DT); if (film) placeCamera(n * G.DT, 'jeu'); else for (let i = 0; i < 40; i++) placeCamera(0.1, 'jeu'); return this.state(); },
    render(dt = 0) { dessine(dt); }, settle(n = 6) { for (let i = 0; i < n; i++) Monde.sync(W, s, 0.25); for (let i = 0; i < 40; i++) placeCamera(0.1, 'jeu'); dessine(0); }, quality: () => Q.name, jauge: () => jauge(), get ms() { return ms; }, newDay(d) { DAY = d; return d; }, sim: G, Monde, pret: false
  };
  chauffe();
})();
