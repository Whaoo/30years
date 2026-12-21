// La chute de l'Étoile · la page : qualité, chaîne d'image (halo + tons ACES comme le film), caméra, commandes (clavier, souris, doigt),
// sons, écrans, score envoyé au site, robot et console (window.chute).
(async () => {
  await new Promise((r) => setTimeout(r, 30));   // l'écran titre s'affiche avant que le ciel ne se construise
  const G = ChuteSim, Bot = ChuteBot, C = G.C, QS = new URLSearchParams(location.search), ID = QS.get('id') || 'chute', film = QS.has('film');
  const mobile = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
  const QUALS = {
    haut: { name: 'haut', px: Math.min(devicePixelRatio || 1, 1.5), aa: 4, post: true },
    moyen: { name: 'moyen', px: 1, aa: 0, post: true },
    bas: { name: 'bas', px: Math.min(devicePixelRatio || 1, 1.25) * 0.8, aa: 0, post: false }
  };
  // ordinateur : on mesure la carte graphique (moins d'un quart de seconde) pour partir au bon niveau ; si la dernière partie a ramé, un niveau de moins
  const memo = (v) => { try { const cle = '30years:chute:q', jour = new Date().toDateString(); if (v === undefined) { const [q, j] = (localStorage.getItem(cle) || '').split('|'); return j === jour ? q : null; } localStorage.setItem(cle, v + '|' + jour); } catch (e) {} return null; };
  function jauge() { const sc = new T.Scene(), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), rt = new T.WebGLRenderTarget(768, 768), px = new Uint8Array(4), m = new T.ShaderMaterial({ depthTest: false, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'varying vec2 u; uniform float k; void main(){ vec3 q = vec3(u * 9., k); float s = 0.; for (int i = 0; i < 90; i++) { q = fract(q * 1.31 + vec3(.71, .113, .419)); q += dot(q, q.yzx + 19.19); s += sin(q.x * 3. + s) * cos(q.y); q = fract(q); } gl_FragColor = vec4(s * .01 + .5); }' });
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), m); quad.frustumCulled = false; sc.add(quad); let min = 1e9, t0 = 0;
    for (let i = 0; i < 16 && (i < 4 || performance.now() - t0 < 220); i++) { if (i === 2) t0 = performance.now(); m.uniforms.k.value = i * 0.1; const t = performance.now(); R.setRenderTarget(rt); R.render(sc, oc); R.readRenderTargetPixels(rt, 0, 0, 1, 1, px); if (i > 1) min = Math.min(min, performance.now() - t); }
    R.setRenderTarget(null); rt.dispose(); m.dispose(); quad.geometry.dispose(); return min; }
  let ms = 0; const Q = QUALS[QS.get('q')] || (mobile ? QUALS.bas : (() => { ms = jauge(); const n = ms < 4.6 ? 'haut' : ms < 11 ? 'moyen' : 'bas', v = memo(); return QUALS[v === 'bas' || (v === 'moyen' && n === 'haut') ? v : n]; })());
  // ---------- le jour (heure de Paris), ?date= pour tester
  function parisDay(d) { try { return new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); } catch (e) { return d.toISOString().slice(0, 10); } }
  const DAY = parisDay(QS.get('date') ? new Date(QS.get('date')) : new Date());
  // ---------- chaîne d'image
  document.body.prepend(R.domElement); R.domElement.id = 'gl'; R.domElement.style.opacity = 0; if (!film) R.domElement.style.transition = 'opacity .8s';
  if (!Q.post) { R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 0.84; R.outputEncoding = T.sRGBEncoding; }
  let rt = null; const oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), postS = new T.Scene();
  const postM = new T.ShaderMaterial({ depthTest: false, uniforms: { tex: { value: null }, t: { value: 0 }, expo: { value: 1.0 }, halo: { value: 0.95 }, fade: { value: 1 }, vite: { value: 0 }, eclair: { value: 0 }, froid: { value: 0 }, bord: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D tex; uniform float t, expo, halo, fade, vite, eclair, froid, bord;
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + t * 37.) * 43758.5453); }
    vec3 flou(float l){ vec2 s = vec2(textureSize(tex, int(l))), p = u * s - .5, f = fract(p); p -= f; vec2 w0 = (1. - f) * (1. - f) * (1. - f) / 6., w1 = (4. - 6. * f * f + 3. * f * f * f) / 6., w3 = f * f * f / 6., w2 = 1. - w0 - w1 - w3, g0 = w0 + w1, g1 = w2 + w3, a = (p + w1 / g0 - .5) / s, b = (p + w3 / g1 + 1.5) / s;
      return g0.y * (g0.x * textureLod(tex, a, l).rgb + g1.x * textureLod(tex, vec2(b.x, a.y), l).rgb) + g1.y * (g0.x * textureLod(tex, vec2(a.x, b.y), l).rgb + g1.x * textureLod(tex, b, l).rgb); }
    void main(){ vec2 d = u - .5, dv = u - vec2(.5, .42); float r2 = dot(d, d), ab = .008 + .020 * vite;
      vec3 c = vec3(texture2D(tex, u + d * r2 * ab).r, texture2D(tex, u).g, texture2D(tex, u - d * r2 * ab).b);
      if (vite > .02) { float j = h(gl_FragCoord.xy) * .8, q = smoothstep(.03, .42, dot(dv, dv)); vec3 s = vec3(0.); for (int i = 0; i < 6; i++) s += texture2D(tex, u - dv * (float(i) + j) * .017 * vite * q).rgb; c = mix(c, s / 6., min(1., q * 3.) * vite); }   // en piqué, les bords de l'image filent
      vec3 b = vec3(0.); for (int i = 3; i < 8; i++) b += max(flou(float(i)) - .85, 0.) * (i < 5 ? .16 : .1); c += b * halo; c += vec3(1., .78, .42) * eclair * (1.4 - r2 * 2.);
      c *= expo; c = mix(c, vec3(dot(c, vec3(.3, .5, .2))) * vec3(.7, .95, 1.4), froid * .7); c = aces(c); c = pow(c, vec3(.93, .96, 1.02)); c = pow(c, vec3(1. / 2.2)); c = mix(vec3(dot(c, vec3(.25, .6, .15))), c, 1.16); c = mix(c, c * c * (3. - 2. * c), .34);
      c *= 1. - (.5 + bord * .4) * smoothstep(.14 - bord * .06, .7, r2); c += (h(gl_FragCoord.xy) - .5) * .025; gl_FragColor = vec4(c * fade, 1.); }` });
  postS.add(new T.Mesh(new T.PlaneGeometry(2, 2), postM));
  let PX = Q.px; const portrait = () => innerWidth < innerHeight;
  function resize() { const w = innerWidth, h = innerHeight; R.setPixelRatio(PX); R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix();
    if (Q.post) { if (rt) rt.dispose(); rt = new T.WebGLRenderTarget(Math.round(w * PX), Math.round(h * PX), { type: T.HalfFloatType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, samples: Q.aa }); rt.texture.internalFormat = 'R11F_G11F_B10F'; rt.texture.format = 'RGB'; postM.uniforms.tex.value = rt.texture; } }
  addEventListener('resize', resize); resize();
  // ---------- le monde
  let s = G.create(DAY); const W = Ciel.build(s.L, Q), ch = W.ch;

  // ---------- la caméra : derrière et un peu au-dessus de Flocon, le regard vers le bas de la pente ; en piqué elle plonge et l'image s'élargit
  const V3 = T.Vector3, cP = new V3(), cT = new V3(), cU = new V3(0, 1, 0), want = new V3(), but = new V3(), haut = new V3(), f = new V3(), r = new V3(), u = new V3(), f2 = new V3(), q1 = new V3();
  let cx = 0, cy = 0, ce = 0.2, cr = 0, cf = 60, ap = 0, menuT = 0, coupe = true;
  function placeCamera(dt, vue) {
    const P = portrait(), F0 = P ? 80 : 62, d = W.d, ph = s.phase, tu = s.phaseT; let k = 1, fov = F0; ch.base(d, f, r, u);
    if (vue === 'menu') { menuT += dt; const a = 2.35 + 0.32 * Math.sin(menuT * 0.21), D = P ? 6.6 : 5.2; want.copy(W.PF).addScaledVector(f, -Math.cos(a) * D).addScaledVector(r, Math.sin(a) * D).addScaledVector(u, 0.9); but.copy(W.PF).addScaledVector(u, P ? -0.9 : 0.45).addScaledVector(r, P ? 0 : 1.9); haut.copy(u); fov = P ? 62 : 46; }
    else if (ph === 'fin') { const sP = P ? 1.5 : 1, a = sm(0, 1.3, tu), b = sm(3.3, C.T_FIN - 0.6, tu); want.set(lerp(3.4, 30, b) * sP, lerp(Ciel.HC - 0.6, Ciel.HC + 9, b), lerp(10.2, 66, b) * sP); but.set(lerp(0.2, -3, b), lerp(Ciel.HC - 0.9, 33, b), 0); const o = 0.3 * (tu - 1.3) * 0.12; want.x += Math.sin(o) * want.z; if (!fin0.ok) { fin0.p.copy(cP); fin0.t.copy(cT); fin0.f = cam.fov; fin0.ok = true; } want.lerpVectors(fin0.p, want, a); but.lerpVectors(fin0.t, but, a); haut.set(0, 1, 0); fov = lerp(fin0.f, P ? 62 : 50, a); }
    else { const e1 = 1 - Math.exp(-dt * 6.5), pk = W.pk, fk = W.fk; if (coupe) { cx = W.sx * 0.86; cy = W.sy * 0.9; } cx += (W.sx * 0.86 - cx) * e1; cy += (W.sy * 0.9 - cy) * e1; cy = cl(cy, W.sy - 1.1, W.sy + 0.35);
      const e0 = ph === 'c2' ? lerp(0.13, 0.08, W.ded) : ph === 'app' ? -0.035 : W.dessous ? 0.09 : 0.13; ce += (e0 - 0.05 * pk + 0.02 * fk - ce) * (1 - Math.exp(-dt * 1.8)); ap += ((ph === 'app' ? 1 : 0) - ap) * (1 - Math.exp(-dt * 1.2)); const D = (P ? 7.4 : 5.7) - 0.7 * pk + 1.3 * fk + 0.9 * ap, H = (P ? 1.75 : 1.3) - 0.2 * pk + 0.65 * fk * (1 - 0.7 * ap) + ap * (P ? 1.7 : 1.45);
      ch.place(d - D, cx, cy + H, want); ch.dir(d + 26, f2); but.copy(f2).multiplyScalar(Math.cos(ce)).addScaledVector(u, Math.sin(ce)).addScaledVector(r, (W.sx - cx) * 0.028).addScaledVector(u, (W.sy - cy) * 0.022).multiplyScalar(40).add(want);
      const vir = (ch.cap(d + 40) - ch.cap(d - 10)) * 1.1; cr += (-W.rx * 0.13 - vir - cr) * (1 - Math.exp(-dt * 3.5)); haut.copy(u).multiplyScalar(Math.cos(cr)).addScaledVector(r, -Math.sin(cr)); fov = F0 + 15 * pk - 5 * fk;
      if (ph === 'intro') { const w = sm(1.9, C.T_INTRO - 0.15, tu); if (w < 1) { const a = lerp(2.5, 0, w) + 0.16 * Math.sin(tu * 0.8) * (1 - w), D1 = lerp(P ? 5.6 : 4.1, D, w); q1.copy(W.PF).addScaledVector(f, -Math.cos(a) * D1).addScaledVector(r, Math.sin(a) * D1).addScaledVector(u, lerp(0.55, H, w)); want.lerpVectors(q1, want, w * w); but.sub(want).setLength(6).add(want); but.lerpVectors(q1.copy(W.PF).addScaledVector(u, 0.35), but, sm(0.45, 1, w)); fov = lerp(P ? 60 : 46, fov, w); } } }
    cP.copy(want); cT.copy(but); cU.copy(haut); cf = coupe ? fov : cf + (fov - cf) * (1 - Math.exp(-dt * 4)); coupe = false;
    const sh = W.shake * W.shake * 0.22 + 0.012 * W.pk; cam.position.set(cP.x + (Math.random() - 0.5) * sh, cP.y + (Math.random() - 0.5) * sh, cP.z + (Math.random() - 0.5) * sh); cam.up.copy(cU); cam.lookAt(cT); if (Math.abs(cam.fov - cf) > 0.01) { cam.fov = cf; cam.updateProjectionMatrix(); }
    Ciel.U.px.value = innerHeight * R.getPixelRatio() / (2 * Math.tan(cam.fov * Math.PI / 360)); cam.updateMatrixWorld(); Ciel.autour(W);
  }
  const fin0 = { p: new V3(), t: new V3(), f: 60, ok: false };

  // ---------- commandes : ZQSD ou flèches ; ou la souris (Flocon va vers le pointeur) ; ou le doigt qui glisse
  const keys = new Set(); let souris = null, bG = false, bD = false, doigt = null, cible = null; const tact = { frein: false, pique: false };
  addEventListener('keydown', (e) => { if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return; keys.add(e.code); if (/^(Arrow|Key[WASD]$)/.test(e.code)) souris = null; if (e.code === 'KeyP' || e.code === 'Escape') togglePause(); audioOn(); });
  addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); bG = bD = false; tact.frein = tact.pique = false; if (mode === 'jeu' && !paused && !botOn && !s.over && !film) togglePause(); });
  const el = R.domElement; el.style.touchAction = 'none'; addEventListener('contextmenu', (e) => { if (mode === 'jeu') e.preventDefault(); });
  el.addEventListener('pointerdown', (e) => { audioOn(); if (e.pointerType === 'touch') { if (doigt) return; doigt = { id: e.pointerId, x: e.clientX, y: e.clientY }; cible = { x: s.x, y: s.y }; try { el.setPointerCapture(e.pointerId); } catch (_) {} } else { if (e.button === 2) bD = true; else bG = true; souris = { x: e.clientX, y: e.clientY }; } });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') { if (!doigt || e.pointerId !== doigt.id || !cible) return; const k = 2 * C.RX / (Math.min(innerWidth, 620) * 0.72); cible.x = cl(cible.x + (e.clientX - doigt.x) * k, -C.RX, C.RX); cible.y = cl(cible.y - (e.clientY - doigt.y) * k, -C.RY, C.RY); doigt.x = e.clientX; doigt.y = e.clientY; } else if (Math.abs(e.movementX) + Math.abs(e.movementY) > 0 || souris) souris = { x: e.clientX, y: e.clientY }; });
  const lache = (e) => { if (e.pointerType === 'touch') { if (doigt && e.pointerId === doigt.id) { doigt = null; } } else if (e.button === 2) bD = false; else bG = false; }; addEventListener('pointerup', lache); addEventListener('pointercancel', lache);
  for (const [id, k] of [['bFrein', 'frein'], ['bPique', 'pique']]) { const b = document.getElementById(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); tact[k] = true; b.classList.add('on'); audioOn(); try { b.setPointerCapture(e.pointerId); } catch (_) {} }); const x = () => { tact[k] = false; b.classList.remove('on'); }; b.addEventListener('pointerup', x); b.addEventListener('pointercancel', x); }
  function input() { let mx = 0, my = 0; if (keys.has('ArrowRight') || keys.has('KeyD')) mx++; if (keys.has('ArrowLeft') || keys.has('KeyA')) mx--; if (keys.has('ArrowUp') || keys.has('KeyW')) my++; if (keys.has('ArrowDown') || keys.has('KeyS')) my--;
    if (!mx && !my) { let tx = null, ty = 0, g = 0.3; if (souris) { tx = cl((souris.x / innerWidth * 2 - 1) * 1.45, -1, 1) * C.RX; ty = cl(-((souris.y / innerHeight * 2 - 1) - 0.22) * 1.55, -1, 1) * C.RY; } else if (cible) { tx = cible.x; ty = cible.y; g = 0.42; } if (tx !== null) { mx = (tx - s.x) * g; my = (ty - s.y) * g; } }
    return { mx, my, frein: keys.has('Space') || bD || tact.frein, pique: keys.has('ShiftLeft') || keys.has('ShiftRight') || bG || tact.pique }; }

  // ---------- sons (Web Audio, rien à télécharger)
  let AC = null, master, airG, airF, neigeG; const GAMME = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093];
  function audioOn() { if (AC || film) return; try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.gain.value = 0.7; master.connect(AC.destination);
      const nb = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate), d = nb.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = (b + 0.05 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.2 + (Math.random() * 2 - 1) * 0.12; } AC.noise = nb;
      const loop = (type, freq, q) => { const src = AC.createBufferSource(); src.buffer = nb; src.loop = true; const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = freq; fl.Q.value = q; const g = AC.createGain(); g.gain.value = 0; src.connect(fl); fl.connect(g); g.connect(master); src.start(); return [g, fl]; };
      [airG, airF] = loop('bandpass', 480, 0.5); [neigeG] = loop('highpass', 2400, 0.3);
      // un écho doux pour les cloches
      const de = AC.createDelay(1), fb = AC.createGain(), eg = AC.createGain(); de.delayTime.value = 0.31; fb.gain.value = 0.36; eg.gain.value = 0.3; de.connect(fb); fb.connect(de); de.connect(eg); eg.connect(master); AC.echo = de; } catch (e) { AC = null; } }
  function souffle(dur, f0, f1, gain, type = 'bandpass') { if (!AC || gain < 0.004) return; const s0 = AC.createBufferSource(); s0.buffer = AC.noise; const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f0, AC.currentTime); fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), AC.currentTime + dur); const g = AC.createGain(); g.gain.setValueAtTime(0.0001, AC.currentTime); g.gain.linearRampToValueAtTime(gain, AC.currentTime + Math.min(0.12, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + dur); s0.connect(fl); fl.connect(g); g.connect(master); s0.start(0, Math.random() * 2); s0.stop(AC.currentTime + dur); }
  // une cloche : quelques partiels qui s'éteignent chacun à leur rythme
  function cloche(freq, gain = 0.1, when = 0, dur = 1.4) { if (!AC) return; const t0 = AC.currentTime + when; for (const [m, a, l] of [[1, 1, 1], [2.0, 0.42, 0.6], [3.01, 0.2, 0.36], [5.4, 0.09, 0.16]]) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = freq * m; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain * a, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * l); o.connect(g); g.connect(master); g.connect(AC.echo); o.start(t0); o.stop(t0 + dur * l + 0.05); } }
  function grave(f0, f1, dur, gain) { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur); g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur); o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05); }

  // ---------- l'interface
  const $ = (id) => document.getElementById(id), hud = $('hud'), toastEl = $('toast'), screen = $('screen'), hint = $('hint'), pad = $('pad'); let toasts = [], toastT = 0, gains = [];
  const fr = (t) => t.replace(/ ([:!?;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'), met = (e, txt) => { txt = fr(txt); if (e.textContent !== txt) e.textContent = txt; };
  function toast(txt, cls = '', court) { if (toasts.length < 2) toasts.push({ txt, cls, l: court ? 1.1 : 2 }); }
  const COUCHES = { c1: ['I', 'L’aurore', 'Traverse les voiles d’aurore : chaque voile fait monter la série'], c2: ['II', 'Les nuages de neige', 'Évite les cristaux, tiens bon dans les rafales'], c3: ['III', 'L’archipel', 'Attrape les lanternes, frôle les harfangs'], app: ['', 'La cime', 'Vise le centre du grand sapin, et freine'] };
  function bigTitle(a, b, sub, cls = '') { const e = $('big'); toastEl.className = ''; toastT = 2.6; e.className = cls; e.innerHTML = `<small>${a}</small><b>${b}</b>${sub ? `<span>${fr(sub)}</span>` : ''}`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  // un gain qui s'envole près de Flocon
  const gainEls = [...document.querySelectorAll('.gain')]; let gI = 0; function gain(txt, cls = '') { const e = gainEls[gI = (gI + 1) % gainEls.length]; q1.copy(W.PF).addScaledVector(W.UU, 1.6).project(cam); e.textContent = txt; e.className = 'gain ' + cls; e.style.left = `calc(${(q1.x * 0.5 + 0.5) * 100}% + ${[0, -78, 78][gI % 3]}px)`; e.style.top = `calc(${(-q1.y * 0.5 + 0.5) * 100}% - ${(gI % 3) * 24}px)`; void e.offsetWidth; e.classList.add('on'); }
  function hudUpdate() {
    const a = s.phase, jeu = mode === 'jeu' && a !== 'fin'; hud.hidden = !jeu || a === 'intro' || QS.has('nu'); if (mode !== 'jeu') { hint.hidden = true; return; }
    const co = COUCHES[a] || COUCHES.c1; met($('couche'), co[0] ? `${co[0]} · ${co[1]}` : co[1]); met($('alti'), `${(Math.round(Math.max(0, W.PF.y - Ciel.HC) / 10) * 10).toLocaleString('fr-FR')} m`);
    vari($('lum'), '--k', (s.lum / 100).toFixed(3)); $('lum').classList.toggle('low', s.lum < 45); met($('vit'), `${Math.round(s.v * 3.6)} km/h`); style($('vit'), s.pique > 0.5 ? 'vite' : s.frein > 0.5 ? 'lent' : '');
    met($('score'), `${G.scoreOf(s).total.toLocaleString('fr-FR')} pts`); const tt = Math.floor(s.stats.playT); met($('clock'), `${Math.floor(tt / 60)}:${String(tt % 60).padStart(2, '0')}`); met($('comptes'), `✦ ${s.stats.pail} / ${C.PAIL}   ◯ ${s.stats.voiles} / ${C.VOILES}`);
    const se = $('serie'); se.classList.toggle('on', s.serie > 1); if (s.serie > 1) met(se, `Série × ${s.serie}`); vari(se, '--h', Math.min(1, s.serie / 16));
    vari($('trajet'), '--p', cl(s.d / C.D3).toFixed(3));
    const ra = $('raf'); ra.classList.toggle('on', !!s.raf); if (s.raf) { ra.classList.toggle('g', s.raf.s < 0); ra.classList.toggle('fort', !!s.raf.on); }
    // une aide qui dit quoi faire maintenant (les premières fois)
    let h = ''; const T_ = s.stats.playT, tel = mobile; if (a === 'c1') h = T_ < 5.5 ? (tel ? 'Glisse le doigt pour guider Flocon vers le voile qui brille.' : 'Guide Flocon avec la souris ou ZQSD : passe dans le voile qui brille.') : T_ < 12 ? (tel ? 'Piquer : plus vite, plus de points. Freiner : l’écharpe s’ouvre, plus précis.' : 'Maj ou clic : piquer, plus de points. Espace ou clic droit : freiner, plus précis.') : '';
    else if (a === 'c2') h = s.raf ? (s.raf.on ? 'Contre le vent… ou pique pour percer la rafale !' : `Rafale vers la ${s.raf.s > 0 ? 'droite' : 'gauche'} dans un instant…`) : s.phaseT < 6 ? 'On voit moins loin : suis les paillettes, elles contournent les cristaux.' : '';
    else if (a === 'c3') h = s.phaseT < 6 ? 'Le village ! Chaque lanterne rend un peu de lumière à l’éclat.' : ''; else if (a === 'app') h = C.D3 - s.d < 300 && !s.frein ? (tel ? 'Freine maintenant !' : 'Freine maintenant : Espace !') : 'Le vent tourne autour de la cime : reste au centre des anneaux.';
    if (h) met(hint, h); hint.hidden = hud.hidden; hint.classList.toggle('off', !h);   // un fondu : cacher l'élément d'un coup coûtait 0,2 s
  }
  function onEvents() {
    for (const e of s.events) { Ciel.onEvent(W, s, e);
      switch (e.type) {
        case 'phase': if (COUCHES[e.phase]) { const c = COUCHES[e.phase]; if (!QS.has('nu')) bigTitle(c[0] ? `Couche ${c[0]}` : 'L’arrivée', c[1], c[2]); if (e.phase === 'c2') souffle(3.2, 300, 1400, 0.5); if (e.phase === 'c3') [659.25, 783.99, 987.77, 1318.51].forEach((n, i) => cloche(n, 0.07, i * 0.16, 2)); } break;
        case 'voile': { const n = Math.min(e.n - 1, GAMME.length - 1); cloche(GAMME[n], 0.13); cloche(GAMME[n] * 1.5, 0.05, 0.07); souffle(0.5, 900, 2600, 0.2); gain(e.pique ? `+${G.PTS.voile + G.PTS.pique} en piqué` : `+${G.PTS.voile}`, e.pique ? 'or' : ''); if ([5, 10, 15, 20, 30, 40].includes(e.n)) toast(e.n === 40 ? 'Les quarante voiles d’affilée !' : `${e.n} voiles d’affilée !`, 'gold'); break; }
        case 'rate': grave(300, 190, 0.3, 0.05); break;
        case 'serie0': if (e.n > 4) toast(`Série perdue à ${e.n}`, 'cold', true); break;
        case 'pail': cloche([1046.5, 1174.66, 1318.51, 1567.98, 1760][e.n % 5] * (e.n % 10 > 4 ? 1.5 : 1), 0.045, 0, 0.6); if (e.n === C.PAIL) toast('Toutes les paillettes !', 'gold'); break;
        case 'choc': grave(170, 60, 0.45, 0.4); if (e.quoi === 'cristal') { souffle(0.5, 5200, 1500, 0.5, 'highpass'); for (let i = 0; i < 6; i++) cloche(2200 + Math.random() * 2600, 0.03, i * 0.035, 0.4); } else souffle(0.7, 700, 250, 0.4); gain(`Lumière −${e.n}`, 'froid'); froid = 1; break;
        case 'annonce': souffle(C.WARN + 0.5, 240, 760, 0.45); break;
        case 'rafale': souffle(C.RAF, 700, 420, 0.95); break;
        case 'frole': cloche(1975.5, 0.035, 0, 0.35); souffle(0.35, 1800, 500, 0.25); gain(`Frôlé +${G.PTS.frole}`, 'glace'); break;
        case 'lant': [659.25, 880, 987.77, 1318.51].forEach((n, i) => { if (i === e.n % 4 || i === (e.n + 2) % 4) cloche(n, 0.09, i * 0.05, 1.6); }); gain(`Lanterne +${G.PTS.lant}`, 'or'); break;
        case 'pose': { toasts.length = 0; const t = s.stats; [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((n, i) => cloche(n, 0.15, 0.7 + i * 0.09, 3.6)); [261.63, 392, 523.25].forEach((n) => cloche(n, 0.16, 0.7, 4.5)); grave(90, 45, 0.6, 0.3); dire = 1.9; motFin = t.vise < 1 ? 'Dans le mille' : t.vise < 3 ? 'Très bien visé' : 'L’éclat est rentré'; break; }
        case 'over': showEnd(); break; } }
    s.events.length = 0; }
  let froid = 0, dire = 0, motFin = '';
  const style = (e, c) => { if (e.className !== c) e.className = c; }, vari = (e, k, v) => { if (e['_' + k] !== v) { e['_' + k] = v; e.style.setProperty(k, v); } };   // n'écrire que ce qui change
  function toastTick(dt) { toastT -= dt; if (toastT <= 0 && toasts.length) { const q = toasts.shift(); toastEl.textContent = fr(q.txt); toastEl.className = 'on ' + q.cls; toastT = q.l; } else if (toastT <= 0) style(toastEl, ''); }

  // ---------- écrans : titre, pause, fin
  let mode = 'menu', paused = false, botOn = null, played = false, pret = false;
  const TOUCHES = mobile ? '<b>Glisse le doigt</b> pour guider Flocon · <b>Piquer</b> et <b>Freiner</b> à droite' : '<b>Souris</b> ou <b>ZQSD</b> guider · <b>Maj</b> ou <b>clic</b> piquer · <b>Espace</b> ou <b>clic droit</b> freiner · <span style="white-space:nowrap"><b>P</b> pause</span>';
  function showTitle() { screen.hidden = false; screen.innerHTML = `<div class="card"><p class="eyebrow">Porte 22 · Le vingt-deuxième éclat</p><h1>La chute de l’Étoile</h1>
    <p class="lead">Il n’est jamais retombé&nbsp;: il file encore tout là-haut, dans le ciel du pôle. Flocon a sauté dessus. À toi de le ramener jusqu’à la cime du grand sapin.</p>
    <ol><li><b>L’aurore</b> Traverse les voiles sans en manquer&nbsp;: la série monte.</li><li><b>Les nuages</b> Évite les cristaux de glace, résiste aux rafales.</li><li><b>L’archipel</b> Lanternes, harfangs… puis pose l’éclat au centre de la cible.</li></ol>
    <p class="keys">${TOUCHES}</p><button id="go" class="btn" disabled>Le ciel se prépare…</button><p class="small">3 à 4 minutes. Jamais de fin brutale&nbsp;: un choc coûte un peu de lumière, la chute va toujours au bout.</p></div>`;
    $('go').onclick = () => { audioOn(); start(); }; if (pret) { $('go').disabled = false; $('go').textContent = 'Commencer'; } }
  function start(o = {}) { s = G.create(DAY); Ciel.reset(W); screen.hidden = true; pad.hidden = !mobile; mode = 'jeu'; paused = false; played = !o.bot; botOn = o.bot ? botOn : null; toasts.length = 0; toastT = 0; froid = dire = 0; acc = 0; coupe = true; fin0.ok = false; ce = 0.2; cr = ap = 0; cible = null; bG = bD = false; $('big').classList.remove('on'); document.body.classList.add('joue');
    if (!o.bot && !film) try { if (window.parent !== window) window.parent.postMessage({ type: '30years:start', game: ID }, '*'); } catch (e) {} }
  function togglePause() { if (mode !== 'jeu' || s.over || s.phase === 'fin') return; paused = !paused; screen.hidden = !paused; document.body.classList.toggle('joue', !paused); if (paused) { screen.innerHTML = `<div class="card small-card"><h2>Pause</h2><p class="keys">${TOUCHES}</p><button id="resume" class="btn">Reprendre</button></div>`; $('resume').onclick = togglePause; } }
  function showEnd() { const mm = Math.floor(s.stats.playT / 60), ss = Math.floor(s.stats.playT % 60); pad.hidden = true; document.body.classList.remove('joue');
    setTimeout(() => { if (!s.over) return; $('big').className = ''; screen.hidden = false; screen.innerHTML = `<div class="card end"><p class="eyebrow">La chute de l’Étoile · ${mm} min ${String(ss).padStart(2, '0')}</p><h1>${s.score.toLocaleString('fr-FR')} <small>pts</small></h1><p class="grade g${s.grade}">Mention ${s.grade}</p>
      <table>${s.detail.map((d) => `<tr><td>${d[0]}</td><td>${d[1]}</td><td>${d[2] >= 0 ? '+' : ''}${d[2].toLocaleString('fr-FR')}</td></tr>`).join('')}</table><p class="lead">Le vingt-deuxième éclat a retrouvé sa place. Il n’en manque plus que deux.</p><button id="again" class="btn">Rejouer</button></div>`; $('again').onclick = () => start(); }, film ? 0 : 300);
    if (played && !botOn && !film) try { if (window.parent !== window) window.parent.postMessage({ type: '30years:score', game: ID, score: s.score }, '*'); } catch (e) {} }

  // ---------- la boucle : pas fixe de 1/120 s, l'image quand le navigateur la demande
  let acc = 0, last = performance.now(), frozen = false, perf = [], plafond = 9, peine = 0;
  function frame(now) { requestAnimationFrame(frame); let dt = Math.min(0.1, (now - last) / 1000); last = now; if (frozen) return;
    if (mode === 'jeu' && !paused && !s.over) { acc += dt; while (acc >= G.DT) { G.step(s, botOn ? botOn.decide(s) : input()); acc -= G.DT; } if (s.events.length) onEvents(); }
    render(paused ? 0 : dt, paused || s.over ? 0 : acc); adapt(dt); }
  function render(dt, reste = 0) { Ciel.sync(W, s, mode === 'jeu' || !dt ? dt : dt, mode === 'jeu' ? reste : 0); placeCamera(dt, mode === 'menu' ? 'menu' : 'jeu'); dessine(dt); }
  function dessine(dt) { if (dire > 0 && (dire -= dt) <= 0 && s.phase === 'fin' && !QS.has('nu')) bigTitle(motFin, 'La vingt-deuxième lumière', 'Le grand sapin se rallume', 'bas'); hudUpdate(); toastTick(dt); froid *= Math.exp(-dt * 4.5);
    if (AC) { const v = mode === 'jeu' && !paused && s.phase !== 'fin' ? cl((s.v - 12) / 50) : 0.03, on = s.raf && s.raf.on; airG.gain.value = lerp(airG.gain.value, 0.05 + 0.34 * v + (on ? 0.2 : 0), 0.06); airF.frequency.value = lerp(airF.frequency.value, 300 + 900 * v, 0.06); neigeG.gain.value = lerp(neigeG.gain.value, 0.012 + 0.05 * W.ded * v, 0.05); }
    const U_ = postM.uniforms, noir = mode === 'jeu' && s.phase === 'intro' ? sm(0, 0.5, s.phaseT) : 1; if (Q.post) { U_.t.value = W.t % 60; U_.fade.value = noir; U_.vite.value = W.pk * cl((s.v - 38) / 20); U_.eclair.value = W.flash * 0.55; U_.froid.value = froid; U_.bord.value = 0.55 * (1 - s.lum / 100); R.setRenderTarget(rt); R.render(scene, cam); R.setRenderTarget(null); R.render(postS, oc); }
    else { $('noir').style.opacity = 1 - noir; R.toneMappingExposure = 1 + W.flash * 0.7; R.render(scene, cam); } }
  // si l'ordinateur peine : moins de pixels (jamais pendant un film)
  function adapt(dt) { if (film || QS.get('q')) return; perf.push(dt); if (perf.length < 90) return; const m = perf.sort((a, b) => a - b)[45]; perf = [];
    if (m > 1 / 34 && PX <= 0.56) { if (++peine === 2) { if (rt && Q.aa) { Q.aa = 0; resize(); } if (!mobile && Q.name !== 'bas') memo(Q.name === 'haut' ? 'moyen' : 'bas'); } } else peine = 0;
    if (m > 1 / 42 && PX > 0.55) { plafond = PX * 0.94; PX = Math.max(0.55, PX * 0.85); resize(); } else if (m < 1 / 57 && PX * 1.08 < Math.min(Q.px * 1.001, plafond)) { PX *= 1.08; resize(); } }
  // tout dessiner une fois avant de jouer : la carte graphique prépare ses programmes maintenant, pas en pleine chute
  // l'interface aussi : le premier grand titre coûtait un à-coup de 0,3 à 0,7 s en pleine chute (lettres, ombres, calques). On la peint une fois, presque invisible.
  async function chauffeUI() { if (QS.has('nu')) return; const z = document.createElement('div'), h = hud.cloneNode(true), r = h.querySelector('#raf'), t = (a, b, c, cls) => `<div id="big" class="${cls} on"><small>${a}</small><b>${b}</b><span>${fr(c)}</span></div>`;
    h.hidden = false; r.className = 'on fort'; for (const [k, v] of [['couche', 'II · Les nuages de neige'], ['alti', '3 456 m'], ['vit', '789 km/h'], ['score', '1 234 567 890 pts'], ['clock', '0:00'], ['comptes', '✦ 0 / 156   ◯ 0 / 40'], ['serie', 'Série × 40']]) h.querySelector('#' + k).textContent = v; h.querySelector('#serie').className = 'on';
    z.style.cssText = 'position:fixed;inset:0;opacity:.012;pointer-events:none'; z.setAttribute('aria-hidden', 'true');
    z.innerHTML = Object.values(COUCHES).map((c) => t(c[0] ? `Couche ${c[0]}` : 'L’arrivée', c[1], c[2], '')).join('') + t('Dans le mille', 'La vingt-deuxième lumière', 'Le grand sapin se rallume', 'bas') + ['gold', 'cold'].map((c) => `<div id="toast" class="on ${c}">Les quarante voiles d’affilée !</div>`).join('') + ['', 'or', 'glace', 'froid'].map((c) => `<div class="gain on ${c}" style="left:50%;top:50%">Lanterne +25 −14</div>`).join('') + '<div id="hint">Contre le vent… ou pique pour percer la rafale !</div>';
    z.prepend(h); document.body.append(z); await new Promise((q) => setTimeout(q, 700)); z.remove(); }
  async function chauffe() { render(0); const caches = [], coupes = [], parMat = new Map(); scene.traverse((o) => { if (!o.visible) { caches.push(o); o.visible = true; } if (o.frustumCulled) { coupes.push(o); o.frustumCulled = false; } if (o.material) { const k = o.material.uuid; (parMat.get(k) || parMat.set(k, []).get(k)).push(o); } });
    const dessin = () => { R.setRenderTarget(Q.post ? rt : null); R.render(scene, cam); }, lots = [...parMat.values()], go = $('go'); cam.layers.set(1); scene.traverse((o) => { if (o.isLight) o.layers.enable(1); });
    let t0 = performance.now(); for (let i = 0; i < lots.length; i++) { lots[i].forEach((o) => o.layers.enable(1)); dessin(); if (performance.now() - t0 > 60) { if (go) go.textContent = `Le ciel se prépare… ${Math.round(100 * (i + 1) / lots.length)} %`; await new Promise((q) => setTimeout(q, 12)); t0 = performance.now(); } }
    try { await Promise.race([Promise.all(['900 40px Fraunces', '700 16px Inter'].map((x) => document.fonts.load(x))), new Promise((q) => setTimeout(q, 600))]); } catch (e) {}
    cam.layers.set(0); dessin(); caches.forEach((o) => { o.visible = false; }); coupes.forEach((o) => { o.frustumCulled = true; }); R.setRenderTarget(null); render(0); render(0); await chauffeUI(); pret = true; window.chute.pret = true; R.domElement.style.opacity = 1; if (go) { go.textContent = 'Commencer'; go.disabled = false; } last = performance.now(); requestAnimationFrame(frame); }
  showTitle();
  // ---------- console (essais, robot, film de l'épisode 16) : chute.step(n) avance de n pas de 1/120 s, partie figée
  window.chute = { get s() { return s; }, W, Q, DAY, G, cam, pret: false, quality: () => Q.name, get cible() { return cible; }, get ms() { return ms; },
    state: () => ({ phase: s.phase, d: Math.round(s.d), alt: Math.round(W.PF.y), x: +s.x.toFixed(1), y: +s.y.toFixed(1), v: +s.v.toFixed(1), lum: Math.round(s.lum), serie: s.serie, voiles: s.stats.voiles, pail: s.stats.pail, lant: s.stats.lant, chocs: s.stats.chocs + s.stats.chocsH, t: +s.t.toFixed(1), score: G.scoreOf(s).total, over: s.over, stats: s.stats }),
    start: () => start(), stop() { botOn = null; }, bot(o = {}) { botOn = Bot.make(G, o.profile || 'expert', o.seed || 1); start({ bot: true }); if (o.live) return 'robot en jeu'; while (!s.over) { G.step(s, botOn.decide(s)); s.events.length = 0; } botOn = null; return { score: s.score, grade: s.grade, time: +s.stats.playT.toFixed(1) }; },
    freeze(b = true) { frozen = b; last = performance.now(); }, render: (dt = 0) => render(dt), step(n = 1, inp = {}) { for (let i = 0; i < n; i++) G.step(s, botOn ? botOn.decide(s) : inp); if (s.events.length) onEvents(); render(n * G.DT); return this.state(); },
    // aller tout de suite à une distance donnée, le robot aux commandes
    aller(d, profil = 'expert') { botOn = Bot.make(G, profil, 1); start({ bot: true }); while (s.d < d && s.phase !== 'fin') { G.step(s, botOn.decide(s)); s.events.length = 0; } for (let i = 0; i < 30; i++) { G.step(s, botOn.decide(s)); G.step(s, botOn.decide(s)); s.events.length = 0; Ciel.sync(W, s, 1 / 60); placeCamera(1 / 60, 'jeu'); } render(0); return this.state(); } };
  chauffe();
})();
