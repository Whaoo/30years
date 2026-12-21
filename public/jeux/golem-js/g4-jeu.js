// La nuit du Golem · la page : qualité, chaîne d'image (halo + tons ACES comme le film), caméra, commandes (clavier, souris, doigt),
// sons, écrans, score envoyé au site, robot et console (window.golem).
(() => {
  const G = GolemSim, Bot = GolemBot, C = G.C, QS = new URLSearchParams(location.search), ID = QS.get('id') || 'golem';
  const mobile = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
  const QUALS = {
    haut: { name: 'haut', px: Math.min(devicePixelRatio || 1, 1.5), aa: 4, shadow: 2048, post: true, transmission: false, particles: 800, snow: 1500, lights: true, brazShadow: false, mobile: false },
    moyen: { name: 'moyen', px: 1, shadow: 1024, post: true, transmission: false, particles: 500, snow: 900, lights: true, brazShadow: false, mobile: false },
    bas: { name: 'bas', px: Math.min(devicePixelRatio || 1, 1.25) * 0.8, shadow: 1024, post: false, transmission: false, particles: 260, snow: 450, lights: true, brazShadow: false, mobile: true }
  };
  const Q = QUALS[QS.get('q')] || (mobile ? QUALS.bas : QUALS.haut);
  const film = QS.has('film');
  // ---------- le jour (heure de Paris), ?date= pour tester
  function parisDay(d) { try { return new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); } catch (e) { return d.toISOString().slice(0, 10); } }
  let DAY = parisDay(QS.get('date') ? new Date(QS.get('date')) : new Date());
  // ---------- chaîne d'image
  document.body.appendChild(R.domElement); R.domElement.id = 'gl';
  if (!Q.post) { R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 0.82; R.outputEncoding = T.sRGBEncoding; }
  let rt = null; const oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), postS = new T.Scene();
  const postM = new T.ShaderMaterial({ depthTest: false, uniforms: { tex: { value: null }, t: { value: 0 }, expo: { value: 0.82 }, halo: { value: 0.9 }, fade: { value: 1 }, warm: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 u; uniform sampler2D tex; uniform float t, expo, halo, fade, warm;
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
  function resize() { const w = innerWidth, h = innerHeight; R.setPixelRatio(PX); R.setSize(w, h); cam.aspect = w / h; cam.fov = w < h ? 64 : 57; cam.updateProjectionMatrix();
    if (Q.post) { if (rt) rt.dispose(); rt = new T.WebGLRenderTarget(Math.round(w * PX), Math.round(h * PX), { type: T.HalfFloatType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, samples: QS.has('aa') ? +QS.get('aa') : Q.aa || 0 }); postM.uniforms.tex.value = rt.texture; } }
  addEventListener('resize', resize); resize();
  // ---------- le monde
  let s = G.create(DAY), W = Monde.build(s.L, Q);
  if (!Q.transmission) W.golem.traverse((o) => { if (o.isMesh && o.material.transmission) { o.material.transmission = 0; o.material.needsUpdate = true; } });
  // ---------- la caméra : derrière Flocon, tournée vers le Golem (il reste toujours à l'image)
  const camP = new T.Vector3(0, 9, 24), camT = new T.Vector3(0, 3, 0), tmp = new T.Vector3();
  let menuT = 0, finCam = null;
  function placeCamera(dt, mode) {
    const p = s.p, portrait = innerWidth < innerHeight;
    let want, target;
    if (mode === 'menu') { menuT += dt; const a = Math.PI / 2 + Math.sin(menuT * 0.07) * 0.6; want = tmp.set(Math.cos(a) * 17, 4.2, Math.sin(a) * 17).clone(); target = new T.Vector3(0, 5.2, 0); }
    // la fin : la caméra tourne autour du Golem (jamais à travers lui), puis avance vers la tablée quand il est parti s'asseoir
    else if (s.phase === 'fin') { const Tb = s.L.table; if (!finCam || s.phaseT < finCam.t) { const a0 = Math.atan2(camP.z, camP.x), a1 = Math.atan2(10, -6); finCam = { a0, d: Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)), r0: Math.max(9, Math.hypot(camP.x, camP.z)), y0: camP.y }; } finCam.t = s.phaseT;
      const k = sm(1.6, 6, s.phaseT), k2 = sm(5.2, 9.3, s.phaseT), a = finCam.a0 + finCam.d * k, r = lerp(finCam.r0, 12.5, sm(0, 3, s.phaseT)); want = new T.Vector3(lerp(Math.cos(a) * r, Tb.x - 6.2, k2), lerp(finCam.y0, 4.4, sm(0, 2, s.phaseT)), lerp(Math.sin(a) * r, Tb.z + 8.6, k2));
      const g = W.golem.position, m = sm(3.2, 7.5, s.phaseT); target = new T.Vector3(lerp(g.x, Tb.x + 2.8, m), lerp(4.2, 3.2, m), lerp(g.z, Tb.z, m)); }
    else { const r = Math.hypot(p.x, p.z) || 1, ux = p.x / r, uz = p.z / r, D0 = (portrait ? 8.2 : 6.6) + (s.phase === 'acte3' ? 2.2 : 0) + (s.phase === 'intro' ? 7 * (1 - sm(0, 3.2, s.phaseT)) : 0), D = Math.min(D0, Math.max(2.8, 18.3 - r)), Hh = (portrait ? 5.2 : 3.9) + (s.phase === 'acte3' ? 1.8 : 0) + (D0 - D) * 0.55 + (s.phase === 'intro' ? 3 * (1 - sm(0, 3.2, s.phaseT)) : 0);
      want = new T.Vector3(p.x + ux * D, Hh + p.y * 0.3, p.z + uz * D); const lookK = s.phase === 'acte3' ? 0.3 : 0.24; target = new T.Vector3(lerp(p.x, 0, lookK), 2.0 + (s.phase === 'acte3' ? 0.5 : 0), lerp(p.z, 0, lookK)); }
    const k = mode === 'menu' ? 1 : 1 - Math.exp(-dt * 5.5); camP.lerp(want, k); camT.lerp(target, k);
    const sh = W.shake * W.shake * 0.35; cam.position.set(camP.x + (Math.random() - 0.5) * sh, camP.y + (Math.random() - 0.5) * sh, camP.z + (Math.random() - 0.5) * sh); cam.up.set(0, 1, 0); cam.lookAt(camT);
  }
  // ---------- commandes
  const keys = new Set(), edge = { jump: false, throw: false }; let aim = null, stick = { x: 0, y: 0 };
  addEventListener('keydown', (e) => { if (e.repeat) return; keys.add(e.code); if (e.code === 'Space') { edge.jump = true; e.preventDefault(); } if (e.code === 'KeyE' || e.code === 'KeyF' || e.code === 'Enter') edge.throw = true; if (e.code === 'KeyP' || e.code === 'Escape') togglePause(); if (e.code.startsWith('Arrow')) e.preventDefault(); audioOn(); });
  addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  R.domElement.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; audioOn(); const m = new T.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(m, cam); const hit = new T.Vector3(); if (ray.ray.intersectPlane(plane, hit)) aim = { x: hit.x, z: hit.z }; edge.throw = true; });
  function input() {
    let f = 0, r = 0; if (keys.has('ArrowUp') || keys.has('KeyW')) f += 1; if (keys.has('ArrowDown') || keys.has('KeyS')) f -= 1; if (keys.has('ArrowRight') || keys.has('KeyD')) r += 1; if (keys.has('ArrowLeft') || keys.has('KeyA')) r -= 1;
    f += -stick.y; r += stick.x;
    const fx = camT.x - camP.x, fz = camT.z - camP.z, fl = Math.hypot(fx, fz) || 1, ux = fx / fl, uz = fz / fl;
    const inp = { mx: ux * f - uz * r, mz: uz * f + ux * r, jump: edge.jump, throw: edge.throw };
    if (edge.throw && aim) { inp.ax = aim.x - s.p.x; inp.az = aim.z - s.p.z; }
    edge.jump = edge.throw = false; aim = null; return inp;
  }
  // le téléphone : manette à gauche, Sauter et Lancer à droite
  const pad = document.getElementById('pad');
  if (mobile) { pad.hidden = false; const base = document.getElementById('stick'), knob = base.firstElementChild; let id = null, cx = 0, cy = 0;
    base.addEventListener('pointerdown', (e) => { id = e.pointerId; base.setPointerCapture(id); const r = base.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; move(e); audioOn(); });
    const move = (e) => { if (e.pointerId !== id) return; let dx = e.clientX - cx, dy = e.clientY - cy; const m = Math.hypot(dx, dy), R0 = 46; if (m > R0) { dx *= R0 / m; dy *= R0 / m; } stick = { x: dx / R0, y: dy / R0 }; knob.style.transform = `translate(${dx}px, ${dy}px)`; };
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
  function noiseHit(dur, f0, f1, gain, type = 'lowpass') { if (!AC) return; const s0 = AC.createBufferSource(); s0.buffer = AC.noise; const f = AC.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, AC.currentTime); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), AC.currentTime + dur); const g = AC.createGain(); g.gain.setValueAtTime(gain, AC.currentTime); g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + dur); s0.connect(f); f.connect(g); g.connect(master); s0.start(); s0.stop(AC.currentTime + dur); }
  function tone(freq, dur, gain, type = 'sine', when = 0) { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime + when; o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05); }
  const chime = (notes, gap = 0.09, g = 0.12) => notes.forEach((n, i) => { tone(n, 1.1, g, 'triangle', i * gap); tone(n * 2, 0.6, g * 0.3, 'sine', i * gap); });
  function roar(gain = 0.9, at = 0) { if (!AC || !golemBuf) { noiseHit(1.8, 300, 60, 0.6); return; } const src = AC.createBufferSource(); src.buffer = golemBuf; const g = AC.createGain(); g.gain.value = gain; src.connect(g); g.connect(master); src.start(AC.currentTime, at, 4.5); g.gain.setValueAtTime(gain, AC.currentTime + 3.5); g.gain.linearRampToValueAtTime(0, AC.currentTime + 4.5); }
  // ---------- l'interface
  const $ = (id) => document.getElementById(id), hud = $('hud'), toastEl = $('toast'), screen = $('screen'), hint = $('hint');
  let toasts = [], toastT = 0;
  function toast(txt, cls = '') { toasts.push({ txt, cls }); }
  const ACTS = { acte1: ['Acte I', 'Le réveil'], acte2: ['Acte II', 'La tempête'], acte3: ['Acte III', 'Le cœur'] };
  function bigTitle(a, b, sub) { const el = $('big'); el.innerHTML = `<small>${a}</small><b>${b}</b>${sub ? `<span>${sub}</span>` : ''}`; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); }
  function hudUpdate() {
    const a = s.phase, p = s.p; hud.hidden = !(a.startsWith('acte') || a.startsWith('trans') || a === 'intro');
    const act = ACTS[a] || (a === 'trans1' ? ACTS.acte1 : a === 'trans2' ? ACTS.acte2 : null);
    $('actT').textContent = act ? `${act[0]} · ${act[1]}` : '';
    const lit = s.braz.filter((b) => b.lit).length;
    $('obj').textContent = a === 'acte1' || a === 'trans1' ? `Braseros ${lit} / 4` : a === 'acte2' || a === 'trans2' ? `Lanternes ${s.lant.placed} / ${C.LANTERNS}` : a === 'acte3' ? `Fissures ${s.cracks.i} / ${C.CRACKS}` : '';
    $('warm').style.setProperty('--k', (p.warm / 100).toFixed(3)); $('warm').classList.toggle('low', p.warm < 35);
    const r = G.scoreOf(s), live = s.over ? r.total : r.detail.slice(0, 5).reduce((a, d) => a + d[2], 0); $('score').textContent = `${live.toLocaleString('fr-FR')} pts`; const tt = Math.floor(s.stats.playT); $('clock').textContent = `${Math.floor(tt / 60)}:${String(tt % 60).padStart(2, '0')}`;
    // une aide qui dit quoi faire maintenant
    let h = '';
    if (p.cold > 0) h = 'Brr… Flocon se réchauffe au brasero le plus proche.';
    else if (a === 'acte1') h = p.lightK >= 0 ? 'Ne bouge plus : le brasero s’allume…' : s.fists.length ? (s.fists[0].stomp ? 'Il va piétiner : saute quand l’onde arrive !' : 'Sors du cercle doré, puis saute l’onde !') : 'Va jusqu’à un brasero éteint et reste immobile à côté.';
    else if (a === 'acte2') h = s.gust && s.gust.warn > 0 ? 'Rafale ! Abrite-toi derrière un bloc de glace.' : p.carry >= 0 ? 'Porte la lanterne jusqu’à la tablée, au nord.' : s.pebs.some((q) => !q.sleep) ? (mobile ? 'Les cailloux grognons : touche Lancer pour les endormir.' : 'Les cailloux grognons : clique dessus pour les endormir.') : 'Ramasse la lanterne qui brille.';
    else if (a === 'acte3') h = !p.flame ? 'Prends une flamme à un brasero.' : 'Mets-toi face à la fissure qui bat, et lance quand sa poitrine s’illumine.';
    hint.textContent = h; hint.hidden = !h;
    const arrow = $('arrow'); if (a === 'acte3' && W.cracks[s.cracks.i]) { const v = W.cracks[s.cracks.i].m.getWorldPosition(new T.Vector3()).project(cam), off = v.z > 1 || Math.abs(v.x) > 0.92 || Math.abs(v.y) > 0.9;
      arrow.hidden = !off; if (off) { let x = v.x, y = v.y; if (v.z > 1) { x = -x; y = -y; } const m = Math.max(Math.abs(x) / 0.85, Math.abs(y) / 0.8, 1e-3); x /= m; y /= m; arrow.style.left = `${(x * 0.5 + 0.5) * 100}%`; arrow.style.top = `${(-y * 0.5 + 0.5) * 100}%`; arrow.style.transform = `translate(-50%, -50%) rotate(${Math.atan2(-y, x)}rad)`; } } else arrow.hidden = true;
  }
  function onEvents() {
    for (const e of s.events) {
      Monde.onEvent(W, s, e);
      switch (e.type) {
        case 'phase': if (ACTS[e.phase]) bigTitle(ACTS[e.phase][0], ACTS[e.phase][1], e.phase === 'acte1' ? 'Rallume les 4 braseros de la cour' : e.phase === 'acte2' ? `Porte les ${C.LANTERNS} lanternes jusqu’à la tablée` : 'Rends sa chaleur à chaque fissure'); break;
        case 'roar': roar(0.9, e.t > 1 ? 6 : 0); break;
        case 'windup': if (e.kind === 'stomp') noiseHit(0.9, 120, 60, 0.25); else tone(110, 0.5, 0.06, 'sawtooth'); break;
        case 'fist': noiseHit(0.8, 900, 50, 0.9); tone(45, 0.6, 0.4); break;
        case 'stomp': noiseHit(1.1, 700, 40, 1.0); tone(38, 0.9, 0.5); break;
        case 'ice': noiseHit(0.35, 6000, 1500, 0.25, 'highpass'); tone(1900 + Math.random() * 900, 0.25, 0.05, 'triangle'); break;
        case 'jump': tone(520, 0.12, 0.05, 'sine'); break;
        case 'dodge': tone(880, 0.15, 0.04, 'triangle'); break;
        case 'hit': noiseHit(0.3, 900, 200, 0.4); tone(180, 0.25, 0.1, 'square'); break;
        case 'cold': toast('Brr… Flocon a trop froid : il se réchauffe, ça coûte des points.', 'cold'); chime([392, 330, 262], 0.12, 0.08); break;
        case 'brazLit': { const n = s.braz.filter((b) => b.lit).length; toast(n < 4 ? `Brasero rallumé · ${n} / 4` : 'Les quatre braseros brûlent !', 'gold'); chime([523, 659, 784]); break; }
        case 'lantern': if (e.i > 0) toast('Une autre lanterne brille dans la cour.'); break;
        case 'pick': chime([660, 880], 0.06, 0.07); break;
        case 'drop': toast('La lanterne est tombée !', 'cold'); break;
        case 'place': toast(`Lanterne posée sur la tablée · ${e.slot + 1} / ${C.LANTERNS}`, 'gold'); chime([587, 740, 880, 1175], 0.07); break;
        case 'gustWarn': toast('Rafale ! Derrière un bloc de glace, vite.', 'cold'); break;
        case 'peb': tone(160, 0.3, 0.06, 'sawtooth'); break;
        case 'sleep': chime([784, 659], 0.1, 0.06); break;
        case 'tired': chime([392, 494, 587], 0.15); break;
        case 'flame': chime([988], 0.05, 0.05); break;
        case 'throw': noiseHit(0.2, 2000, 600, 0.08, 'bandpass'); break;
        case 'crackLit': toast(`Fissure rallumée · ${s.cracks.i} / ${C.CRACKS}`, 'gold'); chime([523, 659, 784, 1047], 0.08, 0.14); break;
        case 'miss': toast(e.wrong ? 'Pas en face de la fissure !' : e.early ? 'Trop tôt : attends que sa poitrine s’illumine.' : 'Trop tard : il a déjà soufflé.', 'cold'); tone(150, 0.4, 0.08, 'sawtooth'); break;
        case 'noflame': toast('Il te faut une flamme : passe à un brasero.'); break;
        case 'win': bigTitle('Joyeux Noël', 'Le dernier éclat', 'Ses yeux deviennent dorés…'); chime([523, 659, 784, 1047, 1319], 0.18, 0.16); break;
        case 'over': showEnd(); break;
      }
    }
    s.events.length = 0;
  }
  function toastTick(dt) { toastT -= dt; if (toastT <= 0 && toasts.length) { const q = toasts.shift(); toastEl.textContent = q.txt; toastEl.className = 'on ' + q.cls; toastT = 2.2; } else if (toastT <= 0) toastEl.className = ''; }
  // ---------- écrans : titre, pause, fin
  let mode = 'menu', paused = false, botOn = null, played = false;
  function showTitle() { screen.hidden = false; screen.innerHTML = `<div class="card"><p class="eyebrow">Porte 24 · La nuit de Noël</p><h1>La nuit du Golem</h1>
    <p class="lead">Le Golem s'est réveillé, seul dans son fort. Le dernier éclat est dans son cœur, glacé. On ne va pas le battre : on va le réchauffer.</p>
    <ol><li><b>Le réveil</b> Rallume les 4 braseros (reste immobile à côté). Sors des cercles dorés, saute les ondes.</li>
    <li><b>La tempête</b> Porte les lanternes jusqu'à la tablée. Abrite-toi des rafales, endors les cailloux grognons.</li>
    <li><b>Le cœur</b> Prends une flamme, mets-toi face à la fissure qui bat, et lance quand sa poitrine s'illumine.</li></ol>
    <p class="keys">${mobile ? 'Manette à gauche · <b>Sauter</b> et <b>Lancer</b> à droite' : '<b>ZQSD</b> ou flèches · <b>Espace</b> sauter · <b>clic</b> lancer · <b>P</b> pause'}</p>
    <button id="go" class="btn">Commencer</button><p class="small">Jamais de fin brutale : un coup de froid coûte des points, la partie va toujours au bout.</p></div>`;
    $('go').onclick = () => { audioOn(); start(); }; }
  function start(opts = {}) {
    s = G.create(DAY); scene.remove(...W.placed); W.placed.length = 0; screen.hidden = true; mode = 'jeu'; paused = false; played = !opts.bot; menuT = 0; finCam = null; W.yaw0 = undefined;
    camP.set(0, 10, 26); if (!opts.bot && !film) try { if (window.parent !== window) window.parent.postMessage({ type: '30years:start', game: ID }, '*'); } catch (e) {}
  }
  function togglePause() { if (mode !== 'jeu' || s.over) return; paused = !paused; screen.hidden = !paused; if (paused) screen.innerHTML = `<div class="card small-card"><h2>Pause</h2><button id="resume" class="btn">Reprendre</button></div>`, $('resume').onclick = togglePause; }
  function showEnd() {
    const r = { total: s.score, detail: s.detail }, grade = s.grade, mm = Math.floor(s.stats.playT / 60), ss = Math.floor(s.stats.playT % 60);
    setTimeout(() => { screen.hidden = false; screen.innerHTML = `<div class="card end"><p class="eyebrow">La nuit du Golem · ${mm} min ${String(ss).padStart(2, '0')}</p><h1>${r.total.toLocaleString('fr-FR')} <small>pts</small></h1><p class="grade g${grade}">Mention ${grade}</p>
      <table>${r.detail.map((d) => `<tr><td>${d[0]}</td><td>${d[1]}</td><td>${d[2] >= 0 ? '+' : ''}${d[2].toLocaleString('fr-FR')}</td></tr>`).join('')}</table>
      <p class="lead">Le Golem a pris sa place au bout de la tablée. Le dernier éclat est rapporté.</p><button id="again" class="btn">Rejouer</button></div>`; $('again').onclick = () => start(); }, film ? 0 : 400);
    if (played && !botOn && !film) try { if (window.parent !== window) window.parent.postMessage({ type: '30years:score', game: ID, score: s.score }, '*'); } catch (e) {}
  }
  // ---------- la boucle : pas fixe de 1/120 s, l'image quand le navigateur la demande
  let acc = 0, last = performance.now(), frozen = false, perf = [], lastAdapt = 0;
  function frame(now) {
    requestAnimationFrame(frame); let dt = Math.min(0.1, (now - last) / 1000); last = now; if (frozen) return render(0);
    if (mode === 'jeu' && !paused) { acc += dt; while (acc >= G.DT) { const inp = botOn ? botOn.decide(s) : input(); G.step(s, inp); acc -= G.DT; } onEvents(); }
    render(dt); adapt(dt);
  }
  function render(dt) { Monde.sync(W, s, mode === 'jeu' && !paused ? dt : dt * 0.3); placeCamera(dt, mode === 'menu' ? 'menu' : 'jeu'); hudUpdate(); toastTick(dt);
    if (AC) { const gust = s.gust, on = gust && gust.on > 0; windG.gain.value = lerp(windG.gain.value, s.phase === 'acte2' ? (on ? 0.5 : 0.12) : 0.05, 0.05); let fd = 1e9; s.L.braz.forEach((b, i) => { if (s.braz[i].lit) fd = Math.min(fd, Math.hypot(b.x - s.p.x, b.z - s.p.z)); }); fireG.gain.value = lerp(fireG.gain.value, fd < 1e8 ? 0.18 / (1 + fd * 0.3) : 0, 0.1); }
    if (Q.post) { postM.uniforms.t.value = W.t; postM.uniforms.fade.value = mode === 'menu' ? 0.85 : 1; R.setRenderTarget(rt); R.render(scene, cam); R.setRenderTarget(null); R.render(postS, oc); } else R.render(scene, cam); }
  // si l'ordinateur peine : moins de pixels (jamais pendant un film)
  function adapt(dt) { if (film || QS.get('q')) return; perf.push(dt); if (perf.length < 90) return; const m = perf.sort((a, b) => a - b)[45]; perf = [];
    if (m > 1 / 38 && PX > 0.55) { PX = Math.max(0.55, PX * 0.85); resize(); } else if (m < 1 / 58 && PX < Q.px) { PX = Math.min(Q.px, PX * 1.08); resize(); } }
  // tout dessiner une fois avant de jouer : la carte graphique prépare ses programmes maintenant, pas en pleine partie
  function chauffe() { const caches = [], coupes = []; scene.traverse((o) => { if (!o.visible) { caches.push(o); o.visible = true; } if (o.frustumCulled) { coupes.push(o); o.frustumCulled = false; } }); render(0); caches.forEach((o) => { o.visible = true; }); if (Q.post) { R.setRenderTarget(rt); R.render(scene, cam); R.setRenderTarget(null); } else R.render(scene, cam); caches.forEach((o) => { o.visible = false; }); coupes.forEach((o) => { o.frustumCulled = true; }); }
  chauffe(); showTitle(); requestAnimationFrame(frame);
  // ---------- console (essais, robot, film de l'épisode 18)
  window.golem = {
    get s() { return s; }, W, Q, DAY, state: () => ({ phase: s.phase, t: +s.t.toFixed(2), warm: Math.round(s.p.warm), braz: s.braz.filter((b) => b.lit).length, lant: s.lant.placed, cracks: s.cracks.i, score: G.scoreOf(s).total, stats: s.stats }),
    start: () => start(), bot(o = {}) { start({ bot: true }); botOn = Bot.make(G, o.profile || 'expert', o.seed || 1); if (!o.live) { let n = 0; while (!s.over && n < 120 * 900) { G.step(s, botOn.decide(s)); s.events.length = 0; n++; } const r = { score: s.score, grade: s.grade, time: +s.stats.playT.toFixed(1) }; botOn = null; return r; } return 'robot en jeu'; },
    stop() { botOn = null; },
    acte(n) { start({ bot: true }); botOn = null; played = false; const sk = (ph) => { while (s.phase !== ph && s.t < 900) { const b = Bot.make(G, 'expert', 1); G.step(s, b.decide(s)); s.events.length = 0; } }; if (n >= 2) sk('acte2'); if (n >= 3) sk('acte3'); return s.phase; },
    freeze(b = true) { frozen = b; }, step(n = 1, inp = {}) { for (let i = 0; i < n; i++) G.step(s, botOn ? botOn.decide(s) : inp); onEvents(); Monde.sync(W, s, n * G.DT); for (let i = 0; i < 40; i++) placeCamera(0.1, 'jeu'); return this.state(); },
    render() { render(0); }, settle(n = 6) { for (let i = 0; i < n; i++) Monde.sync(W, s, 0.25); for (let i = 0; i < 40; i++) placeCamera(0.1, 'jeu'); render(0); }, quality: () => Q.name, newDay(d) { DAY = d; return d; }, sim: G, Monde
  };
})();
