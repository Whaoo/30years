
  // ================================================================ les lanternes de la tournée
  const DAY = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
  const UNLIT = lin('#9a2c22'), LIT = lin('#ffc46a').multiplyScalar(1.5), HALO = lin('#ffb060');
  const KEEP = /bout du ponton|sommet du mont/;
  function pickLanterns() {
    if (I.def.home) { I.lanterns = []; return; }   // l'igloo de Mamie ne se joue pas : pas de lanternes
    const r = rng(DAY * 97 + I.def.seed * 13), ok = [];
    for (const c of I.cands) { if (c.pos.y < 0.6 || ok.some((o) => o.pos.distanceTo(c.pos) < 6)) continue; ok.push(c); }
    for (let i = ok.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ok[i], ok[j]] = [ok[j], ok[i]]; }
    ok.sort((a, b) => KEEP.test(b.clue) - KEEP.test(a.clue));   // deux lanternes servent aux films : elles sont toujours du tirage
    I.lanterns = ok.slice(0, 12).map((c) => ({ pos: c.pos.clone(), body: new THREE.Vector3(c.pos.x + 0.44 * LS, c.pos.y + 1.21 * LS, c.pos.z), clue: c.clue, lit: false }));
    for (const L of I.lanterns) lanternPost(L.pos);
  }
  function finishLanterns() {
    const n = I.lanterns.length, g = new THREE.SphereGeometry(0.32 * LS, 12, 8); g.scale(1, 1.22, 1);
    I.lanMesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), n); I.lanMesh.frustumCulled = false; const d = new THREE.Object3D();
    I.lanterns.forEach((L, i) => { d.position.copy(L.body); d.updateMatrix(); I.lanMesh.setMatrixAt(i, d.matrix); I.lanMesh.setColorAt(i, UNLIT); }); world.add(I.lanMesh);
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(I.lanterns.flatMap((L) => [L.body.x, L.body.y, L.body.z]), 3)); hg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    I.lanHalo = new THREE.Points(hg, new THREE.PointsMaterial({ map: TX.halo, size: 16, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); I.lanHalo.frustumCulled = false; world.add(I.lanHalo);
  }
  function setLitOn(S, i, on) {
    const L = S.lanterns[i]; if (L.lit === on && L.set) return; L.lit = on; L.set = true; S.lanMesh.setColorAt(i, on ? LIT : UNLIT); S.lanMesh.instanceColor.needsUpdate = true;
    const c = S.lanHalo.geometry.attributes.color; c.setXYZ(i, on ? HALO.r : 0, on ? HALO.g : 0, on ? HALO.b : 0); c.needsUpdate = true;
  }
  const setLit = (i, on) => setLitOn(I, i, on);

  // ================================================================ fumées, neige qui tombe
  function buildSmoke() {
    I.smoke = [];
    for (const ch of I.chim) for (let k = 0; k < 3; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.cloud, transparent: true, opacity: 0, depthWrite: false })); world.add(sp); I.smoke.push({ sp, base: ch.p, ph: k / 3 + h2(Math.round(ch.p.x * 9), Math.round(ch.p.z * 9), 4), steam: ch.steam }); }
  }
  const SNOW_N = TOUCH ? 1100 : 2400, snowPos = new Float32Array(SNOW_N * 3), snowGeo = new THREE.BufferGeometry();
  { const r = rng(404); for (let i = 0; i < SNOW_N; i++) { snowPos[i * 3] = (r() - 0.5) * 150; snowPos[i * 3 + 1] = r() * 70; snowPos[i * 3 + 2] = (r() - 0.5) * 150; } snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3)); }
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ map: TX.halo, color: 0xffffff, size: 0.75, sizeAttenuation: true, transparent: true, opacity: 0.85, depthWrite: false })); snow.frustumCulled = false; snow.visible = false; scene.add(snow);

  // ================================================================ charger une île
  let flocon = null, sceneId = '';
  // l'ordre de la quête : les Monts Givrés, le village de Noël, l'Archipel du Tri, le fort du Golem
  const PLAYABLE = ['mont', 'etoile', 'port', 'sapins', 'momiji'].map((id) => ISLANDS.find((d) => d.id === id));
  const ARCH = { id: 'archipel', arch: true, name: 'Le Royaume du Pôle', season: 'hiver', week: 'La Grande Quête de Flocon', seed: 1, aurora: true, reward: '',
    story: 'Le Royaume du Pôle : l’igloo de Mamie au sud, les Monts Givrés, le village de Noël au centre, l’Archipel du Tri à l’est, et tout au nord le fort du Golem.' };
  const ARCH_AT = { igloo: [-122, 84], mont: [-112, -4], etoile: [-8, 14], port: [140, 38], sapins: [56, -82] }, ARCH_S = 0.46;   // comme sur la carte de la quête : Mamie au sud, les Monts à l'ouest, le village au centre, le Tri à l'est, le fort au nord
  function disposeWorld() { world.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); scene.remove(world); world = new THREE.Group(); scene.add(world); }
  const freshState = (def) => ({ def, on: 1, cands: [], places: [], zones: [], chim: [], paths: [], P: {}, boats: [], mists: [], foliage: [], lanterns: [], smoke: [], foot: [], perches: [], obst: [] });
  function buildOne(def) { glows = []; parts = {}; BASE = new THREE.Matrix4(); I = freshState(def); if (def.custom) buildMomiji(); else buildWinter(def); finishLanterns(); buildSmoke(); I.H = H; return I; }
  // une scène : une île seule, ou les quatre îles d'hiver posées sur la même mer, en plus petit
  function loadScene(id) {
    disposeWorld(); FX = { aurora: 0, beacon: 0, star: 0 }; STORM = 0; LIVE = []; flocon = null;
    if (id === 'archipel') {
      const root = world; FORESTK = 0.5;
      ISLANDS.filter((d) => ARCH_AT[d.id]).forEach((d, k) => { world = new THREE.Group(); const S = buildOne(d); S.group = world; S.at = ARCH_AT[d.id]; world.position.set(S.at[0], -0.12 * k, S.at[1]); world.scale.setScalar(ARCH_S); root.add(world); LIVE.push(S); });
      FORESTK = 1; world = root;
      H = (x, z) => { let h = -14; for (const S of LIVE) { const lx = (x - S.at[0]) / ARCH_S, lz = (z - S.at[1]) / ARCH_S; if (Math.abs(lx) < 200 && Math.abs(lz) < 200) h = Math.max(h, S.H(lx, lz) * ARCH_S); } return h; };
      for (const S of LIVE) if (S.garland) S.garland.material.size *= ARCH_S;
      bakeSea(); I = freshState(ARCH); I.arch = true; I.P = { trees: LIVE.reduce((s, S) => s + S.P.trees, 0), people: LIVE.reduce((s, S) => s + S.P.people, 0) }; I.startAt = new THREE.Vector3();
      I.places = [{ name: 'Tout l’archipel', view: { tx: 0, ty: 4, tz: 4, yaw: 0.22, pitch: 0.52, dist: 500 } }, ...LIVE.map((S) => ({ name: S.def.name, text: S.def.week + '. ' + S.def.story, view: { tx: S.at[0], ty: 8, tz: S.at[1], yaw: 0.35, pitch: 0.4, dist: 185 } }))];
    } else {
      const def = ISLANDS.find((d) => d.id === id) || ISLANDS[0]; id = def.id; buildOne(def); LIVE = [I];
      flocon = makeHero(1.25); flocon.position.copy(I.startAt); flocon.hop = { from: I.startAt.clone(), to: I.startAt.clone(), t: 1 }; world.add(flocon);
    }
    const e = id === 'archipel' ? 240 : 175; Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e }); sun.shadow.camera.updateProjectionMatrix();
    snow.visible = I.def.season === 'hiver'; sceneId = id; triCount = 0; shadowAt = -9; applyQuality();
  }
  function loadIsland(id, then) {
    const def = id === 'archipel' ? ARCH : ISLANDS.find((d) => d.id === id) || ISLANDS[0];
    $('loadName').textContent = 'Construction de ' + def.name + '…'; $('loading').classList.remove('done');
    requestAnimationFrame(() => setTimeout(() => {
      loadScene(def.id); Object.assign(cam, I.places[0].view); fly = null; setTime(hour); applyCam();
      $('isleName').textContent = def.name; $('loading').classList.add('done');
      try { history.replaceState(null, '', '#' + def.id); } catch { /* rien */ }
      if (then) then();
    }, 40));
  }

  // ================================================================ caméra : on tourne autour d'un point, on vole d'un lieu à l'autre
  const cam = { tx: 0, ty: 12, tz: 12, yaw: 0.32, pitch: 0.46, dist: 345 };
  let fly = null, idle = 0, touched = false;
  function applyCam() {
    const cp = Math.cos(cam.pitch); camera.position.set(cam.tx + cam.dist * Math.sin(cam.yaw) * cp, cam.ty + cam.dist * Math.sin(cam.pitch), cam.tz + cam.dist * Math.cos(cam.yaw) * cp);
    const floor = Math.max(H(camera.position.x, camera.position.z), 0) + 1.6; if (camera.position.y < floor) camera.position.y = floor;
    camera.lookAt(cam.tx, cam.ty, cam.tz);
  }
  const nearYaw = (from, to) => { let d = (to - from) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return from + d; };
  function goTo(v, dur) { const to = Object.assign({}, v); to.yaw = nearYaw(cam.yaw, to.yaw); fly = { from: Object.assign({}, cam), to, t: 0, dur: dur || 2.4 }; }
  const ptr = new Map(); let pinch = 0, mid = null, down = null;
  const pan = (dx, dy) => { const k = cam.dist * 0.0014; cam.tx -= (Math.cos(cam.yaw) * dx + Math.sin(cam.yaw) * dy) * k; cam.tz -= (-Math.sin(cam.yaw) * dx + Math.cos(cam.yaw) * dy) * k; cam.tx = Math.max(-190, Math.min(190, cam.tx)); cam.tz = Math.max(-190, Math.min(190, cam.tz)); };
  canvas.addEventListener('pointerdown', (e) => { if (G.mode === 'film') return; canvas.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); fly = null; touched = true; idle = 0; pinch = 0; down = ptr.size === 1 ? { x: e.clientX, y: e.clientY, t: e.timeStamp, moved: 0 } : null; });
  canvas.addEventListener('pointermove', (e) => {
    const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; idle = 0; if (down) down.moved += Math.abs(dx) + Math.abs(dy);
    if (ptr.size === 1) { if (p.b === 2 || e.shiftKey) pan(dx, dy); else { cam.yaw -= dx * 0.0052; cam.pitch = Math.max(0.03, Math.min(1.45, cam.pitch + dy * 0.004)); } }
    else if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y), m = [(a.x + b.x) / 2, (a.y + b.y) / 2]; if (pinch) { cam.dist = Math.max(14, Math.min(560, cam.dist * pinch / d)); pan(m[0] - mid[0], m[1] - mid[1]); } pinch = d; mid = m; }
  });
  const up = (e) => { if (down && ptr.size === 1 && down.moved < 9 && e.timeStamp - down.t < 500 && G.mode === 'play') { const r = canvas.getBoundingClientRect(); tryLight(e.clientX - r.left, e.clientY - r.top, r.width, r.height); } ptr.delete(e.pointerId); pinch = 0; down = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', (e) => { ptr.delete(e.pointerId); pinch = 0; down = null; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (G.mode === 'film') return; fly = null; touched = true; idle = 0; cam.dist = Math.max(14, Math.min(560, cam.dist * Math.exp(e.deltaY * 0.0011))); }, { passive: false });

  // ================================================================ le jeu : douze lanternes à rallumer avant la nuit
  const T0 = 15.5, T1 = 20.5, DUR = 170, NEAR = 175;
  const G = { mode: 'menu', elapsed: 0, score: 0, hints: 0, lit: 0, endAt: 0, playing: false };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // un carillon par lanterne, fabriqué par le navigateur : aucun fichier son
  let actx = null, soundOn = true; const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093, 2349.32];
  try { soundOn = localStorage.getItem('archipel:son') !== '0'; } catch { /* rien */ }
  function chime(f, at, vol) {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
      const t = actx.currentTime + (at || 0);
      for (const [mul, g, dur] of [[1, vol || 0.11, 1.5], [2.76, (vol || 0.11) * 0.28, 0.7], [5.4, (vol || 0.11) * 0.1, 0.3]]) { const o = actx.createOscillator(), a = actx.createGain(); o.type = 'sine'; o.frequency.value = f * mul; a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(a).connect(actx.destination); o.start(t); o.stop(t + dur + 0.05); }
    } catch { /* pas de son sur cet appareil */ }
  }
  const setSound = (on) => { soundOn = on; [...$('sound').children].forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.s === '1') === on))); try { localStorage.setItem('archipel:son', on ? '1' : '0'); } catch { /* rien */ } };
  $('sound').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { setSound(b.dataset.s === '1'); if (soundOn) chime(880); } }); setSound(soundOn);
  let toastT = 0;
  function toast(html, ms) { const t = $('toast'); t.innerHTML = html; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms || 2600); }
  const v3 = new THREE.Vector3();
  // la lanterne est-elle cachée par le relief, vue d'ici ?
  function hidden(p) { for (let k = 1; k < 26; k++) { const t = k / 28; v3.copy(camera.position).lerp(p, t); if (H(v3.x, v3.z) > v3.y + 0.4) return true; } return false; }
  function tryLight(cx, cy, w, h) {
    let best = -1, bd = 1e9, far = false; const pxPerUnit = h / (2 * Math.tan(camera.fov * Math.PI / 360));
    I.lanterns.forEach((L, i) => {
      if (L.lit) return; v3.copy(L.body).project(camera); if (v3.z > 1) return;
      const sx = (v3.x * 0.5 + 0.5) * w, sy = (-v3.y * 0.5 + 0.5) * h, dist = camera.position.distanceTo(L.body), rad = Math.max(TOUCH ? 30 : 18, 1.9 * pxPerUnit / dist), d = Math.hypot(sx - cx, sy - cy);
      if (d < rad && d < bd && !hidden(L.body)) { if (dist > NEAR) { far = true; return; } best = i; bd = d; }
    });
    if (best >= 0) light(best); else if (far) toast('Trop loin pour l’allumer : approche-toi.');
  }
  function light(i) {
    if (G.mode !== 'play' || I.lanterns[i].lit) return; setLit(i, true); G.lit++; G.score += 100;
    const L = I.lanterns[i]; flocon.hop = { from: flocon.position.clone(), to: new THREE.Vector3(L.pos.x - 1.3, L.pos.y, L.pos.z + 1.0), t: 0 };
    toast('<b>+100</b> · ' + esc(L.clue), 2200); chime(NOTES[(G.lit - 1) % NOTES.length]); renderHud(); renderClues();
    if (G.lit === I.lanterns.length) finish(true);
  }
  function hint() {
    if (G.mode !== 'play') return; let best = null, bd = 1e9;
    for (const L of I.lanterns) { if (L.lit) continue; const d = Math.hypot(L.pos.x - cam.tx, L.pos.z - cam.tz); if (d < bd) { bd = d; best = L; } }
    if (!best) return; G.hints++; renderHud();
    const a = h2(G.hints, I.def.seed, DAY) * 6.28, off = 8 + h2(G.hints, 3, DAY) * 12;
    goTo({ tx: best.pos.x + Math.sin(a) * off, ty: best.pos.y + 3, tz: best.pos.z + Math.cos(a) * off, yaw: cam.yaw, pitch: 0.55, dist: 92 }, 2.0);
    toast('Une lanterne se cache par ici <b>(−60 points)</b>', 3200);
  }
  function total() { return Math.max(0, G.lit * 100 + G.bonus - G.hints * 60); }
  function finish(all) {
    if (G.mode !== 'play') return; G.mode = 'end'; G.bonus = all ? Math.round(Math.max(0, DUR - G.elapsed)) * 5 : 0; G.all = all; G.endAt = performance.now();
    if (all) { I.on = 1; if (I.def.id === 'mont') [0, 1.7, 3.4].forEach((t) => { chime(196, 0.5 + t, 0.24); chime(392, 0.5 + t, 0.08); }); else [0, 2, 4, 5, 7, 9, 11].forEach((n, k) => chime(NOTES[n], 0.5 + k * 0.16, 0.09)); FX.beacon = 1; FX.star = 1; if (I.def.season === 'hiver') FX.aurora = 1; toast('<b>' + esc(I.def.reward) + '</b>', 4200); }
    renderBar(); $('clues').hidden = true; $('hud').hidden = true;
    try { if (window.parent !== window) window.parent.postMessage({ type: '30years:score', game: 'archipel-' + I.def.id, score: total() }, '*'); } catch { /* rien */ }
    setTimeout(showEnd, all ? 4600 : 1200);
  }
  function showEnd() {
    if (G.mode !== 'end') return; const n = I.lanterns.length, idx = PLAYABLE.indexOf(I.def), next = PLAYABLE[(idx + 1) % PLAYABLE.length];
    $('endEyebrow').textContent = I.def.name + ' · la tournée des lanternes';
    $('endTitle').textContent = G.all ? 'Toutes les lanternes brillent' : G.lit ? 'La nuit est tombée' : 'La nuit est tombée trop vite';
    $('endText').textContent = G.all ? I.def.reward : `Il restait ${n - G.lit} lanterne${n - G.lit > 1 ? 's' : ''} à trouver. La liste te dira où chercher la prochaine fois.`;
    $('endScore').innerHTML = `<div><dt>Lanternes</dt><dd>${G.lit} / ${n}</dd></div><div><dt>Bonus de temps</dt><dd>${G.bonus}</dd></div><div><dt>Coups de pouce</dt><dd>${G.hints ? '−' + G.hints * 60 : '0'}</dd></div><div class="tot"><dt>Score</dt><dd>${total()}</dd></div>`;
    $('endNext').textContent = 'Île suivante : ' + next.name; $('end').hidden = false;
  }
  function renderHud() { const h = $('hud'); h.hidden = G.mode !== 'play'; h.innerHTML = `Lanternes <b>${G.lit}/${I.lanterns.length}</b> · ${Math.max(0, G.lit * 100 - G.hints * 60)} points`; }
  function renderClues() {
    $('cluesN').textContent = `${G.lit}/${I.lanterns.length}`;
    $('clueList').innerHTML = I.lanterns.map((L) => `<li class="${L.lit ? 'lit' : ''}">${esc(L.clue)}</li>`).join('');
  }
  $('clues').querySelector('h3').addEventListener('click', () => { const c = $('clues'); c.dataset.open = c.dataset.open === '1' ? '0' : '1'; });
  function renderBar() {
    const bar = $('bar'), B = (label, fn, cls) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (cls) b.className = cls; b.addEventListener('click', fn); bar.appendChild(b); return b; };
    bar.innerHTML = '';
    if (G.mode === 'play') { B(TOUCH ? 'Vue large' : 'Vue d’ensemble', () => goTo(I.places[0].view)); B(TOUCH ? 'Indice (−60)' : 'Coup de pouce (−60)', hint); B(TOUCH ? 'Quitter' : 'Abandonner', showStart); }
    else if (G.mode === 'visit' || G.mode === 'end') { I.places.forEach((p, i) => B(p.name, () => pickPlace(i)).setAttribute('aria-pressed', 'false')); B('Menu', showStart, 'main'); }
    $('bar').parentElement.hidden = !bar.children.length;
  }
  function pickPlace(i) {
    const p = I.places[i]; goTo(p.view); touched = true; idle = 0;
    [...$('bar').children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    const card = $('card'); if (!p.text) { card.hidden = true; return; } card.innerHTML = `<h2>${esc(p.name)}</h2><p>${esc(p.text)}</p>`; card.hidden = false;
  }
  function resetRound() { for (const S of LIVE) { S.on = 1; S.lanterns.forEach((L, i) => setLitOn(S, i, false)); } STORM = 0; Object.assign(G, { elapsed: 0, score: 0, hints: 0, lit: 0, bonus: 0, all: false }); FX = { aurora: 0, beacon: 0, star: 0 }; if (flocon) { flocon.visible = true; flocon.position.copy(I.startAt); flocon.hop = { from: I.startAt.clone(), to: I.startAt.clone(), t: 1 }; } }
  function uiMode() {
    const m = G.mode; $('start').hidden = m !== 'menu'; if (m !== 'end') $('end').hidden = true; $('film').hidden = m !== 'film'; $('app').classList.toggle('filming', m === 'film' || m === 'menu');
    $('clues').hidden = m !== 'play'; $('card').hidden = true; $('time').disabled = m !== 'visit'; $('play').hidden = m !== 'visit'; renderHud(); renderBar();
  }
  const lightAll = (on) => { for (const S of LIVE) S.lanterns.forEach((L, i) => setLitOn(S, i, on)); };
  function showStart() {
    G.mode = 'menu'; setPlay(false); resetRound(); FX = { aurora: 1, beacon: 1, star: 1 }; lightAll(true); setTime(17.2); goTo(I.places[0].view, 1.6); touched = false;
    $('stTitle').textContent = I.def.name; $('stStory').textContent = I.def.story; $('stEyebrow').textContent = I.arch ? 'Décembre · ' + I.def.week : I.def.home ? 'La Grande Quête de Flocon · ' + I.def.week : 'La tournée des lanternes · ' + I.def.week;
    $('stRules').hidden = $('goPlay').hidden = !!(I.arch || I.def.home); $('isleName').textContent = I.def.name;
    $('isles').innerHTML = ''; for (const d of [ARCH, ...PLAYABLE]) { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', String(d === I.def)); b.innerHTML = `<b>${esc(d.arch ? 'Le royaume' : d.name)}</b><small>${esc(d.week)}</small>`; b.addEventListener('click', () => { if (d !== I.def) loadIsland(d.id, showStart); }); $('isles').appendChild(b); }
    $('films').innerHTML = ''; for (const id of Object.keys(FILMS)) { if (FILMS[id].hidden || (id === 'survol' && I.arch)) continue; const b = document.createElement('button'); b.type = 'button'; b.textContent = FILMS[id].name; b.addEventListener('click', () => startFilm(id)); $('films').appendChild(b); }
    uiMode();
  }
  function startPlay() { if (I.arch || I.def.home) return; G.mode = 'play'; resetRound(); setTime(T0); Object.assign(cam, I.places[0].view); fly = null; touched = true; idle = 0; uiMode(); renderClues(); $('clues').dataset.open = '0'; toast('Cherche les lanternes rouges et touche-les pour les allumer.', 3600); }
  function startVisit() { G.mode = 'visit'; FX = { aurora: 1, beacon: 1, star: 1 }; lightAll(true); setTime(16.4); uiMode(); }
  $('goPlay').addEventListener('click', startPlay); $('goVisit').addEventListener('click', startVisit);
  $('endAgain').addEventListener('click', startPlay); $('endLook').addEventListener('click', () => { $('end').hidden = true; renderBar(); });
  $('endNext').addEventListener('click', () => { const next = PLAYABLE[(PLAYABLE.indexOf(I.def) + 1) % PLAYABLE.length]; $('end').hidden = true; loadIsland(next.id, showStart); });
  let playing = false;
  const setPlay = (on) => { playing = on; $('play').setAttribute('aria-pressed', String(on)); };
  $('play').addEventListener('click', () => setPlay(!playing));
  $('time').addEventListener('input', () => { if (G.mode !== 'visit') return; setPlay(false); setTime(+$('time').value); });
  $('helpBtn').addEventListener('click', () => { const on = $('help').hidden; $('help').hidden = !on; $('helpBtn').setAttribute('aria-pressed', String(on)); });
  window.addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; if (e.key === 'Escape' && G.mode !== 'menu' && G.mode !== 'film') goTo(I.places[0].view); else if (e.key === 'h' || e.key === 'H') $('app').classList.toggle('hide-ui'); });

  // (les films sont écrits dans la partie suivante : scènes, acteurs, plans)

  // ================================================================ qualité et taille
  let triCount = 0;
  function applyQuality() {
    const hi = Q.mode === 'high' || (Q.mode === 'auto' && !Q.low);
    Q.dpr = hi ? Math.min(window.devicePixelRatio || 1, TOUCH ? 1.5 : 2) : 1;
    const size = Q.shadow || (hi ? (TOUCH ? 2048 : 4096) : 1024);
    if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    for (const S of LIVE) for (const m of S.foliage) m.count = Math.floor(m.instanceMatrix.count * (hi ? 1 : 0.6));
    renderer.shadowMap.needsUpdate = true; resize();
  }
  function resize() { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; renderer.setPixelRatio(Q.dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 52 : 38; camera.updateProjectionMatrix(); }
  $('quality').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; Q.mode = b.dataset.q; Q.low = Q.mode === 'low'; [...$('quality').children].forEach((x) => x.setAttribute('aria-pressed', String(x === b))); applyQuality(); });
  new ResizeObserver(resize).observe(canvas);

  // ================================================================ boucle
  let last = 0, time = 0, perfN = 0, perfS = 0, perfChecks = 0;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, smokeC = new THREE.Color();
  // ce qui bouge sur une île : barques, brumes, fumées, habitants, et ce qui s'allume
  function animIsland(S, dt) {
    const pw = S.on == null ? 1 : S.on;
    if (S.fauna) { const far = !!S.group && camera.position.distanceTo(S.group.position) > 280;   // dans l'archipel, une île lointaine : ses bêtes ne feraient qu'un pixel
      if (S.fauna.far !== far) { S.fauna.far = far; for (const m of S.fauna.meshes) m.visible = !far; S.fauna.blob.visible = !far; } if (!far) animFauna(S.fauna, time); }
    for (const b of S.boats) { if (b.moored) { b.g.position.y = Math.sin(time * 1.1 + b.ph) * 0.08; b.g.rotation.z = Math.sin(time * 0.9 + b.ph) * 0.03; } else { b.a += b.v * dt; b.g.position.set(Math.sin(b.a) * b.r, Math.sin(time * 1.2 + b.ph) * 0.12 - 0.05, Math.cos(b.a) * b.r * 0.92 + 14); b.g.rotation.set(0, b.a + (b.v > 0 ? Math.PI / 2 : -Math.PI / 2), Math.sin(time * 0.8 + b.ph) * 0.05 + 0.08); } }
    for (const m of S.mists) { m.a += m.v * dt; m.sp.position.set(m.cx + Math.sin(m.a) * m.r, m.y, m.cz + Math.cos(m.a) * m.r * 0.8); }
    for (const s of S.smoke) { const t = (time * (s.steam ? 0.2 : 0.11) + s.ph) % 1, sc = (s.steam ? 2.4 : 1.3) + t * (s.steam ? 5 : 3.8); s.sp.position.set(s.base.x - t * (3.2 + 14 * STORM), s.base.y + t * (s.steam ? 5 : 6.5), s.base.z + t * 0.8); s.sp.scale.set(sc * 1.6, sc, 1); s.sp.material.opacity = (1 - t) * sm(0, 0.14, t) * (s.steam ? 0.5 : 0.42) * (s.steam ? 1 : 0.25 + 0.75 * pw); s.sp.material.color.copy(smokeC); }
    if (S.wakes) for (const w of S.wakes) w.opacity = 0.22 * (1 - 0.85 * lampNow);
    if (S.bonfire) { S.bonfire.material.opacity = pw * FX.star * (0.3 + 0.7 * lampNow) * (0.8 + 0.2 * Math.sin(time * 9) * Math.sin(time * 5.3)); S.bonfire.scale.setScalar(30 + 5 * Math.sin(time * 7)); }
    if (S.beacon) { const on = pw * FX.beacon * lampNow; S.beacon.beams.rotation.y = time * 0.7; for (const b of S.beacon.beams.children) b.material.opacity = on * 0.3; S.beacon.halo.material.opacity = on * 0.9; S.beacon.lamp.material.color.copy(dark).lerp(warm, on).multiplyScalar(1 + on * 3); }
    if (S.garland) { S.garland.material.opacity = (0.3 + 0.7 * lampNow) * (0.3 + 0.7 * pw * FX.star) * (0.85 + 0.15 * Math.sin(time * 5)); S.star.material.opacity = pw * FX.star * (0.4 + 0.6 * lampNow); }
    if (S.lanHalo) S.lanHalo.material.opacity = 0.35 + 0.65 * lampNow;
  }
  function update(dt) {
    time += dt;
    if (G.mode === 'play') { G.elapsed += dt; setTime(Math.min(T1, T0 + G.elapsed / DUR * (T1 - T0))); if (G.elapsed >= DUR) finish(false); }
    else if (G.mode === 'end' && hour < 20.6) setTime(Math.min(20.6, hour + dt * 1.1));
    else if (G.mode === 'visit' && playing) { let t = hour + dt * 0.42; if (t > 21) t = 5; setTime(t); }
    else if (G.mode === 'film') { film.t += dt; if (film.t >= film.len) { endFilm(); return; } filmFrame(film.t); }
    if (G.mode !== 'film') {
      if (fly) { fly.t += dt / fly.dur; const k = sm(0, 1, Math.min(1, fly.t)); for (const f of ['tx', 'ty', 'tz', 'yaw', 'pitch']) cam[f] = lerp(fly.from[f], fly.to[f], k); cam.dist = lerp(fly.from.dist, fly.to.dist, k) + Math.sin(Math.PI * k) * Math.min(60, Math.abs(fly.to.dist - fly.from.dist) * 0.12 + 10); if (fly.t >= 1) fly = null; }
      else if (!ptr.size && !reduce) { idle += dt; if (G.mode === 'menu' || G.mode === 'end' || (G.mode === 'visit' && (!touched || idle > 8))) cam.yaw += dt * 0.03; }
    }
    applyCam();
    waterU.uT.value = time; skyU.uT.value = time;
    smokeC.copy(skyU.uClS.value).lerp(skyU.uCl.value, 0.5);
    if (G.mode === 'play') I.on = 0.25 + 0.75 * G.lit / Math.max(1, I.lanterns.length);
    for (const S of LIVE) animIsland(S, dt);
    if (snow.visible) { const f = dt * 5.2 * (1 + 2.2 * STORM), wind = dt * (1.6 + 46 * STORM); for (let i = 0; i < SNOW_N; i++) { let y = snowPos[i * 3 + 1] - f * (0.7 + (i % 7) * 0.09); if (y < 0) y += 70; snowPos[i * 3 + 1] = y; let x = snowPos[i * 3] - wind * (0.7 + (i % 5) * 0.15); if (x < -75) x += 150; snowPos[i * 3] = x; } snowGeo.attributes.position.needsUpdate = true; snow.position.set(cam.tx, Math.max(0, cam.ty - 14), cam.tz); snow.scale.setScalar(I.arch ? 3.4 : 1); snow.material.size = (I.arch ? 3.4 : cam.dist > 200 ? 1.5 : 0.75) * (1 + 0.5 * STORM); snow.material.opacity = I.arch ? 0.6 : 0.85; snow.material.fog = !I.arch; }
    if (flocon && flocon.visible) { const u = flocon.hop; if (u.t < 1) { u.t = Math.min(1, u.t + dt * 1.5); flocon.position.lerpVectors(u.from, u.to, sm(0, 1, u.t)); flocon.position.y += Math.sin(Math.PI * u.t) * (3 + u.from.distanceTo(u.to) * 0.05); } else flocon.position.y = u.to.y + Math.abs(Math.sin(time * 3)) * 0.12; flocon.rotation.y = cam.yaw + Math.sin(time * 1.3) * 0.2; }
    skyU.uAur.value = sm(0.75, 1, lampNow) * Math.max(FX.aurora, I.def.aurora ? 0.3 : 0) * (hour > 19 || hour < 7 ? 1 : 0) * (1 - STORM);
    renderer.render(scene, camera);
    if (!triCount && renderer.info.render.triangles) { triCount = renderer.info.render.triangles; $('stats').textContent = `${triCount.toLocaleString('fr-FR')} triangles, ${(I.P.trees || 0).toLocaleString('fr-FR')} arbres, ${I.P.people} habitants. Tout est calculé par du code à l’ouverture : aucune image, aucun modèle importé.`; }
  }
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now;
    if (I && !frozen) { update(dt);
      if (Q.mode === 'auto' && !Q.low && !document.hidden && dt < 0.25) { perfN++; perfS += dt; if (perfN >= 80) { if (perfS / perfN > 1 / 26 && ++perfChecks >= 2) { Q.low = true; applyQuality(); } perfN = 0; perfS = 0; } } }
    requestAnimationFrame(frame);
  }
  let frozen = false;
  makeMats(); buildSea();
  const wanted = (location.hash || '').slice(1), now = new Date(), dec = now.getMonth() === 11 ? now.getDate() : 0;
  const first = wanted === 'archipel' ? ARCH : ISLANDS.find((d) => d.id === wanted) || PLAYABLE[dec >= 15 ? 3 : dec >= 9 ? 2 : dec >= 4 ? 1 : 0];
  // le démarrage attend la fin du script (les épisodes du site, 6-episodes.js, sont déclarés après)
  setTimeout(() => bootPage(first), 0);
  // pour les essais et pour enregistrer les films : archipel.film(id) prépare un film, archipel.shot(t) en rend l'image à l'instant t
  window.archipel = { G, cam, camera, get flying() { return !!fly; }, get I() { return I; }, get LIVE() { return LIVE; }, islands: ISLANDS.map((d) => d.id), load: (id) => new Promise((res) => loadIsland(id, () => { showStart(); res(); })), play: startPlay, visit: startVisit, light, hint, finish, setTime,
    jump: (i) => { fly = null; Object.assign(cam, I.places[i].view); }, quality: (m, shadow) => { Q.mode = m; Q.low = m === 'low'; Q.shadow = shadow || 0; applyQuality(); },
    freeze: (on) => { frozen = on; }, step: (dt) => update(dt), films: () => Object.keys(FILMS).map((id) => ({ id, len: filmLen(FILMS[id]) })), cues: (id) => filmCues(id), seek: (t) => { film.t = t; },
    film: (id) => { frozen = true; shadowStep = 0; startFilm(id || 'survol'); return film.len; }, shot: (t) => { const dt = Math.max(0, Math.min(0.2, t - film.t)); film.t = t; filmFrame(t); G.mode = 'still'; update(dt); G.mode = 'film'; } };
