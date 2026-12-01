  // ================================================================ décembre 2026 sur le site 30years : « Les éclats de l'Étoile »
  // La page sert aussi au calendrier de l'Avent (dans un cadre du site) :
  //   ?episode=N  joue l'épisode N (1 à 18, 19 = le film final du 25) en direct, puis prévient le site (postMessage) ;
  //   ?quete=…    montre l'archipel et ses 24 éclats (chaîne de 24 chiffres : 0 à venir, 1 à rapporter, 2 rapporté), à visiter librement.
  // Tout le reste de la page (la tournée des lanternes, la visite, les anciens films) ne change pas.
  const QS = new URLSearchParams(location.search);
  const EP = Math.max(0, Math.min(19, Math.floor(+QS.get('episode') || 0)));
  const QMAP = QS.has('quete') ? (QS.get('quete') || '').replace(/[^012]/g, '').padEnd(24, '0').slice(0, 24) : null;
  const EMBEDDED = window.parent !== window;
  const tell = (msg) => { if (EMBEDDED) try { window.parent.postMessage(Object.assign({ type: '30years:episode', ep: EP }, msg), location.origin); } catch { /* autre origine */ } };

  // ---------------------------------------------------------------- où tombent les 24 éclats (même ordre que les portes du site)
  // porte → île : 1 igloo ; 2, 21×3, 22, 23, 24 le fort du Golem ; 3, 7×3, 8, 9, 10, 11 le village ; 4 les Monts ; 14×3, 15, 16, 17, 18 le Tri
  const DOOR_ISLE = [[1, 'igloo', 1], [2, 'sapins', 1], [3, 'etoile', 1], [4, 'mont', 1], [7, 'etoile', 3], [8, 'etoile', 1], [9, 'etoile', 1], [10, 'etoile', 1], [11, 'etoile', 1],
    [14, 'port', 3], [15, 'port', 1], [16, 'port', 1], [17, 'port', 1], [18, 'port', 1], [21, 'sapins', 3], [22, 'sapins', 1], [23, 'sapins', 1], [24, 'sapins', 1]];
  const SHARDS = []; DOOR_ISLE.forEach(([d, isle, n]) => { for (let k = 0; k < n; k++) SHARDS.push({ d, isle }); });
  // un point au sol pour chaque éclat, réparti autour du centre de son île (vue de l'archipel)
  function shardSpots() {
    const per = {};
    return SHARDS.map((s, i) => { const S = LIVE.find((x) => x.def.id === s.isle); if (!S) return null; const j = per[s.isle] = (per[s.isle] || 0) + 1;
      const a = j * 2.39996 + i * 0.37, r = (s.isle === 'igloo' ? 8 : 14) + 7 * ((j * 3) % 4); let x = S.at[0] + Math.sin(a) * r, z = S.at[1] + Math.cos(a) * r, y = H(x, z);
      if (y < 0.5) { x = S.at[0] + Math.sin(a) * r * 0.45; z = S.at[1] + Math.cos(a) * r * 0.45; y = Math.max(0.5, H(x, z)); }
      return [x, y, z]; });
  }

  // ---------------------------------------------------------------- l'Étoile de Noël : deux pointes de cristal croisées et son halo
  function makeStar() { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: lin('#fff1c8').multiplyScalar(1.4) }), m2 = new THREE.MeshBasicMaterial({ color: lin('#ffd27a').multiplyScalar(1.2) });
    const a = new THREE.Mesh(OCT, m); a.scale.set(0.9, 3.0, 0.9); g.add(a); const b = new THREE.Mesh(OCT, m2); b.scale.set(3.0, 0.9, 0.9); g.add(b); const c = new THREE.Mesh(OCT, m2); c.scale.set(1.6, 1.6, 0.8); c.rotation.z = Math.PI / 4; g.add(c);
    g.halo = glowSprite('#ffd27a', 26); g.add(g.halo); g.core = glowSprite('#fff6d8', 9); g.add(g.core); g.parts = [a, b, c]; return g; }
  function makeShade() { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.cloud, color: lin('#0a1426'), transparent: true, opacity: 0.85, depthWrite: false, fog: false })); s.renderOrder = 5; return s; }
  function makeMarker() { const g = new THREE.Group(); const m = new THREE.Mesh(OCT, new THREE.MeshBasicMaterial({ color: lin('#8ff1ff').multiplyScalar(1.4) })); m.scale.set(0.9, 2.4, 0.9); g.add(m); g.gem = m; g.halo = glowSprite('#6fe0ff', 9); g.add(g.halo); return g; }
  Object.assign(MAKERS, { star: makeStar, shade: makeShade, mark: makeMarker });
  // la fumée de la cheminée, éclairée par la lune : des bouffées claires qui montent et s'étirent
  function makeSmoke() { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.cloud, color: lin('#b9c4da'), transparent: true, opacity: 0, depthWrite: false })); s.renderOrder = 4; return s; }
  Object.assign(MAKERS, { smk: makeSmoke });
  function smokePuffs(ch, tt) { for (let j = 0; j < 9; j++) { const t = (tt * 0.2 + j / 9) % 1, sp = act('smk#' + j), sc = 1.1 + t * 5.5; sp.position.set(ch.x - t * 3.6 + 0.4 * Math.sin(tt * 0.7 + j), ch.y + 0.3 + t * 10, ch.z + t * 0.9); sp.scale.set(sc * 1.4, sc, 1); sp.material.opacity = (1 - t) * sm(0, 0.12, t) * 0.62; } }
  // les îles et leurs éclats (étiquettes du film « les 24 éclats » et de la carte)
  const ECLATS = { igloo: ['L’igloo de Mamie', '1 éclat · 1er déc.'], sapins: ['Le lac et le fort du Golem', '7 éclats · 2, 21 – 24 déc.'], etoile: ['Le village de Noël', '8 éclats · 3, 7 – 11 déc.'], mont: ['Les Monts Givrés', '1 éclat · 4 déc.'], port: ['L’Archipel du Tri', '7 éclats · 14 – 18 déc.'] };
  // l'Étoile, au-dessus du village de Noël
  const starAt = (D) => [D.vil[0], 46, D.vil[1] - 4];
  function poseStar(o, D, tt, crack, gone) { const g = act('star'), p = starAt(D); g.position.set(p[0], p[1], p[2]); g.rotation.y = tt * 0.3; const j = crack * 0.25 * Math.sin(tt * 47); g.parts.forEach((m, i) => { m.position.set(j * (i - 1), j * (1 - i), 0); m.visible = !gone; });
    g.halo.material.opacity = gone ? 0 : 0.55 + 0.25 * Math.sin(tt * 2) + 0.4 * crack; g.halo.scale.setScalar(26 + 10 * crack); g.core.material.opacity = gone ? 0 : 1; g.core.scale.setScalar(9 + 30 * o); return g; }

  // ---------------------------------------------------------------- l'intérieur de l'igloo : un décor peint, dessiné en 2D par-dessus la scène
  const IN = { cv: null, cx: null, w: 0, h: 0 };
  function insideCanvas() {
    if (!IN.cv) { IN.cv = document.createElement('canvas'); IN.cv.id = 'inside'; IN.cv.setAttribute('aria-hidden', 'true'); $('app').insertBefore(IN.cv, $('gl').nextSibling); IN.cx = IN.cv.getContext('2d'); }
    const r = Math.min(1.5, window.devicePixelRatio || 1), w = Math.round(IN.cv.clientWidth * r), h = Math.round(IN.cv.clientHeight * r);
    if (w && h && (IN.w !== w || IN.h !== h)) { IN.cv.width = IN.w = w; IN.cv.height = IN.h = h; }
    return IN;
  }
  // le pingouin du site (mêmes formes que le pingouin de l'accueil), en Path2D : cadre 100 × 124
  const PG = (() => { const P = (d) => new Path2D(d); return { flipL: P('M20 52C8 60 8 78 17 86C23 80 25 66 25 55Z'), flipR: P('M80 52C92 60 92 78 83 86C77 80 75 66 75 55Z'), body: P('M50 8C28 8 18 28 18 54C18 82 28 100 50 100C72 100 82 82 82 54C82 28 72 8 50 8Z'),
    beak: P('M42 36Q50 31 58 36Q56 46 50 47Q44 46 42 36Z'), scarf: P('M26 50Q50 62 74 50L75 59Q50 71 25 59Z'), tail: P('M61 60L70 58L73 78L63 76Z'), beanie: P('M29 18C29 -2 71 -2 71 18Z') }; })();
  // o : { x, y (pieds), s (taille), scarf, hat, eyes ('open'|'happy'|'wide'|'closed'), look (-1..1), wave (0..1), flip, shawl, glasses, bun, blink }
  function drawPenguin(c, o) {
    const s = o.s / 124; c.save(); c.translate(o.x, o.y); c.scale(o.flip ? -s : s, s); c.translate(-50, -104);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(50, 104, 30, 4.5, 0, 0, 6.283); c.fill();
    c.fillStyle = '#161c36'; c.fill(PG.flipL); c.save(); c.translate(78, 56); c.rotate(-(o.wave || 0) * 1.1); c.translate(-78, -56); c.fill(PG.flipR); c.restore();
    c.fillStyle = '#1d2542'; c.fill(PG.body); c.fillStyle = '#f4f7fb'; c.beginPath(); c.ellipse(50, 72, 23, 27, 0, 0, 6.283); c.fill();
    c.fillStyle = 'rgba(255,143,168,.55)'; for (const x of [28, 72]) { c.beginPath(); c.arc(x, 38, 4.5, 0, 6.283); c.fill(); }
    c.fillStyle = '#ff9f43'; for (const x of [37, 63]) { c.beginPath(); c.ellipse(x, 101, 10, 4.5, 0, 0, 6.283); c.fill(); }
    if (o.shawl) { c.fillStyle = o.shawl; c.beginPath(); c.moveTo(18, 50); c.quadraticCurveTo(50, 76, 82, 50); c.lineTo(86, 70); c.quadraticCurveTo(50, 98, 14, 70); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1.2; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(22 + k * 14, 60 + Math.abs(k - 2) * -3); c.lineTo(24 + k * 14, 82 - Math.abs(k - 2) * 4); c.stroke(); } }
    const lx = (o.look || 0) * 2.2, e = o.eyes || 'open';
    if (e === 'happy' || e === 'closed') { c.strokeStyle = '#111'; c.lineWidth = 2.6; c.lineCap = 'round'; for (const x of [40, 60]) { c.beginPath(); if (e === 'happy') { c.moveTo(x - 6, 30); c.quadraticCurveTo(x, 22, x + 6, 30); } else { c.moveTo(x - 6, 28); c.quadraticCurveTo(x, 32, x + 6, 28); } c.stroke(); } }
    else { const r = e === 'wide' ? 7.6 : 6.5, pr = e === 'wide' ? 2.4 : 3, b = o.blink ? 0.12 : 1; for (const x of [40, 60]) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, 28, r, r * b, 0, 0, 6.283); c.fill(); if (b > 0.5) { c.fillStyle = '#111'; c.beginPath(); c.arc(x + lx + (x === 40 ? 1.5 : -1.5) * (e === 'wide' ? 0 : 1), 29, pr, 0, 6.283); c.fill(); } } }
    if (o.glasses) { c.strokeStyle = '#d8b04a'; c.lineWidth = 1.8; for (const x of [40, 60]) { c.beginPath(); c.arc(x, 28, 8.5, 0, 6.283); c.stroke(); } c.beginPath(); c.moveTo(48.5, 28); c.lineTo(51.5, 28); c.stroke(); }
    c.fillStyle = '#ff9f43'; c.fill(PG.beak);
    if (o.scarf) { c.fillStyle = o.scarf; c.fill(PG.scarf); c.fill(PG.tail); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(26, 54); c.quadraticCurveTo(50, 66, 74, 54); c.stroke(); c.fillStyle = 'rgba(109,47,168,.85)'; c.fillRect(62.5, 64, 9, 3); c.fillRect(63.2, 71, 9, 3); }
    if (o.hat) { c.fillStyle = o.hat; c.fill(PG.beanie); c.fillStyle = 'rgba(243,239,230,.95)'; c.beginPath(); c.roundRect(27, 15, 46, 8, 4); c.fill(); c.beginPath(); c.arc(50, -1, 5.5, 0, 6.283); c.fill(); }
    if (o.bun) { c.fillStyle = '#e9e6ee'; c.beginPath(); c.arc(50, 9, 9, 0, 6.283); c.fill(); }
    c.restore();
  }
  const FLOCON = { scarf: '#f2c230', hat: '#2f7f86' }, MAMIE = { shawl: '#2aa39b', glasses: true, bun: true };
  // la pièce : murs de blocs de neige dorés par le feu, la cheminée à gauche, la porte à droite
  function drawRoom(c, W, Hh, tt, o) {
    o = o || {}; const fl = 0.86 + 0.1 * Math.sin(tt * 13) * Math.sin(tt * 7.3) + 0.04 * Math.sin(tt * 29);
    let g = c.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, '#3a2a2e'); g.addColorStop(0.55, '#6b4636'); g.addColorStop(1, '#2a1a16'); c.fillStyle = g; c.fillRect(0, 0, W, Hh);
    c.strokeStyle = 'rgba(255,220,180,.10)'; c.lineWidth = Math.max(1, W / 900);
    for (let r = 0; r < 7; r++) { const y = Hh * (0.08 + r * 0.095); c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); for (let k = 0; k < 9; k++) { const x = W * ((k + (r % 2) * 0.5) / 8); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + Hh * 0.095); c.stroke(); } }
    const fx = W * (o.fireX == null ? 0.2 : o.fireX), fy = Hh * 0.72;
    g = c.createRadialGradient(fx, fy, 10, fx, fy, W * 0.6); g.addColorStop(0, `rgba(255,170,90,${0.55 * fl})`); g.addColorStop(1, 'rgba(255,140,60,0)'); c.fillStyle = g; c.fillRect(0, 0, W, Hh);
    c.fillStyle = '#5a3a2c'; c.fillRect(0, Hh * 0.8, W, Hh * 0.2); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, Hh * 0.8, W, Hh * 0.012);
    c.fillStyle = '#8a2f2a'; c.beginPath(); c.ellipse(W * 0.5, Hh * 0.9, W * 0.3, Hh * 0.05, 0, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(255,210,122,.5)'; c.lineWidth = Math.max(1, W / 400); c.beginPath(); c.ellipse(W * 0.5, Hh * 0.9, W * 0.27, Hh * 0.04, 0, 0, 6.283); c.stroke();
    if (o.fire !== false) { const bw = W * 0.2, bh = Hh * 0.36, bx = fx - bw / 2, by = Hh * 0.8 - bh; c.fillStyle = '#8f8c9c'; c.fillRect(bx - bw * 0.08, by - bh * 0.06, bw * 1.16, bh * 1.06); c.fillStyle = '#1b1210'; c.fillRect(bx, by + bh * 0.25, bw, bh * 0.75);
      for (let k = 0; k < 5; k++) { const t = tt * (2.6 + k * 0.4) + k * 1.7, h = bh * (0.32 + 0.12 * Math.sin(t) + 0.06 * Math.sin(t * 2.3)), x = bx + bw * (0.22 + k * 0.14); g = c.createLinearGradient(0, by + bh, 0, by + bh - h); g.addColorStop(0, '#ff7a1c'); g.addColorStop(0.6, '#ffc24a'); g.addColorStop(1, 'rgba(255,236,170,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - bw * 0.1, by + bh); c.quadraticCurveTo(x - bw * 0.08 + Math.sin(t) * 4, by + bh - h * 0.6, x + Math.sin(t * 1.3) * bw * 0.03, by + bh - h); c.quadraticCurveTo(x + bw * 0.08, by + bh - h * 0.5, x + bw * 0.1, by + bh); c.fill(); }
      c.fillStyle = '#4a2e22'; c.fillRect(bx + bw * 0.12, by + bh * 0.9, bw * 0.76, bh * 0.08); }
    if (o.door !== false) { const dw = W * 0.16, dh = Hh * 0.46, dx = W * 0.8, dy = Hh * 0.8 - dh; c.fillStyle = '#6b4630'; c.beginPath(); c.moveTo(dx, Hh * 0.8); c.lineTo(dx, dy + dw / 2); c.arc(dx + dw / 2, dy + dw / 2, dw / 2, Math.PI, 0); c.lineTo(dx + dw, Hh * 0.8); c.closePath(); c.fill(); c.strokeStyle = '#4a2e20'; c.lineWidth = Math.max(2, W / 300); for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(dx + dw * k / 4, dy + dw * 0.2); c.lineTo(dx + dw * k / 4, Hh * 0.8); c.stroke(); }
      c.fillStyle = '#0b1426'; c.fillRect(dx - dw * 0.02, Hh * 0.8 - Hh * 0.01, dw * 1.04, Hh * 0.012); c.fillStyle = '#ffd060'; c.beginPath(); c.arc(dx + dw * 0.8, dy + dh * 0.6, W / 260, 0, 6.283); c.fill(); }
    return fl;
  }
  function drawEnvelope(c, x, y, w, rot) { c.save(); c.translate(x, y); c.rotate(rot || 0); c.fillStyle = '#f3e6cc'; c.fillRect(-w / 2, -w * 0.32, w, w * 0.64); c.strokeStyle = '#d9c7a6'; c.lineWidth = Math.max(1, w / 60); c.beginPath(); c.moveTo(-w / 2, -w * 0.32); c.lineTo(0, w * 0.05); c.lineTo(w / 2, -w * 0.32); c.stroke(); c.fillStyle = '#b3262e'; c.beginPath(); c.arc(0, w * 0.04, w * 0.09, 0, 6.283); c.fill(); c.restore(); }
  // un plan intérieur : décor + personnages, avec un léger travelling (jamais de zoom avant/arrière)
  function inside(fn) { return (k, tt) => { const R = insideCanvas(), c = R.cx, W = R.w, Hh = R.h; if (!W) return; c.setTransform(1, 0, 0, 1, 0, 0); fn(c, W, Hh, k, tt); c.fillStyle = 'rgba(0,0,0,.18)'; const v = c.createRadialGradient(W / 2, Hh / 2, Hh * 0.3, W / 2, Hh / 2, Hh * 0.9); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)'); c.fillStyle = v; c.fillRect(0, 0, W, Hh); }; }
  const blink = (tt, ph) => (tt + ph) % 3.7 < 0.12;
  // Mamie dans son fauteuil, qui tricote ; Flocon sur le tapis
  function sceneDuo(c, W, Hh, k, tt, o) {
    o = o || {}; const pan = (o.pan || 0) * W * 0.04 * (k - 0.5); c.save(); c.translate(-pan, 0); drawRoom(c, W + 40, Hh, tt, { fireX: 0.2 });
    const S = Hh * 0.42; c.fillStyle = '#7a2f3a'; c.beginPath(); c.roundRect(W * 0.34, Hh * 0.48, S * 0.85, S * 0.75, S * 0.1); c.fill(); c.fillStyle = '#93394a'; c.beginPath(); c.roundRect(W * 0.33, Hh * 0.62, S * 0.95, S * 0.42, S * 0.08); c.fill();
    drawPenguin(c, Object.assign({ x: W * 0.34 + S * 0.42, y: Hh * 0.8, s: S, look: o.mamieLook == null ? -0.4 : o.mamieLook, blink: blink(tt, 0.4), wave: o.mamieWave || 0, eyes: o.mamieEyes }, MAMIE));
    if (o.knit !== false) { const kx = W * 0.34 + S * 0.42, ky = Hh * 0.8 - S * 0.33; c.strokeStyle = '#c9ccd4'; c.lineWidth = Math.max(1.5, W / 700); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(kx - s * S * 0.2, ky - S * 0.1 + Math.sin(tt * 6 + s) * 2); c.lineTo(kx + s * S * 0.12, ky + S * 0.08); c.stroke(); } c.fillStyle = '#f2c230'; c.fillRect(kx - S * 0.12, ky + S * 0.02, S * 0.24, S * (0.1 + 0.02 * Math.sin(tt))); }
    const fx = W * (o.floconX || 0.62), fy = Hh * 0.88 - (o.hop || 0) * Hh * 0.05; drawPenguin(c, Object.assign({ x: fx, y: fy, s: Hh * 0.3, flip: true, look: o.floconLook || 0, eyes: o.floconEyes, wave: o.floconWave || 0, blink: blink(tt, 1.9) }, FLOCON));
    if (o.ball !== false) { c.fillStyle = '#f2c230'; c.beginPath(); c.arc(fx - Hh * 0.17 + Math.sin(tt * 1.4) * 6, Hh * 0.86, Hh * 0.025, 0, 6.283); c.fill(); }
    c.restore();
  }

  // ---------------------------------------------------------------- la musique des épisodes : une boîte à musique en ré, une nappe, le feu qui crépite
  const MUS = { on: false, bus: null, next: 0, i: 0, fire: 0, timer: 0 };
  const MUSBOX = [587.33, 739.99, 880, 1174.66, 880, 739.99, 659.25, 739.99, 587.33, 493.88, 587.33, 659.25];
  function musicStart() {
    if (!soundOn || MUS.on) return; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch { return; }
    MUS.on = true; MUS.bus = actx.createGain(); MUS.bus.gain.value = 0.55; MUS.bus.connect(actx.destination); MUS.next = actx.currentTime + 0.3;
    MUS.timer = setInterval(musicTick, 120);
  }
  function musicStop() { if (!MUS.on) return; MUS.on = false; clearInterval(MUS.timer); try { MUS.bus.gain.setTargetAtTime(0, actx.currentTime, 0.3); } catch { /* rien */ } }
  function note(f, t, d, v, type) { const o = actx.createOscillator(), g = actx.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(MUS.bus); o.start(t); o.stop(t + d + 0.05); }
  function crackle(t, v) { const n = Math.floor(actx.sampleRate * 0.02), b = actx.createBuffer(1, n, actx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 6); const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(); f.type = 'highpass'; f.frequency.value = 1400; g.gain.value = v; s.buffer = b; s.connect(f); f.connect(g); g.connect(MUS.bus); s.start(t); }
  function musicTick() {
    if (!MUS.on || !actx) return; const ahead = actx.currentTime + 0.4;
    while (MUS.next < ahead) { const t = MUS.next, i = MUS.i++, f = MUSBOX[i % MUSBOX.length]; if (i % 12 !== 11) { note(f, t, 1.6, 0.06); note(f * 2, t, 0.5, 0.012); } if (i % 6 === 0) note(MUSBOX[(i / 6 | 0) % 2 ? 6 : 0] / 4, t, 3.2, 0.04, 'triangle'); MUS.next += 0.42; }
    if (MUS.fire > 0) for (let k = 0; k < 3; k++) if (Math.random() < 0.35 * MUS.fire) crackle(actx.currentTime + 0.05 + Math.random() * 0.12, 0.18 * MUS.fire);
  }
  // un « vrouum » cristallin quand l'Étoile éclate, un tintement quand un éclat touche le sol
  function sting(kind) { if (!MUS.on) return; const t = actx.currentTime + 0.02; if (kind === 'brise') { for (const f of [1174.66, 1567.98, 2349.32, 2959.96]) note(f, t + Math.random() * 0.05, 2.4, 0.05, 'triangle'); note(73.42, t, 2.5, 0.12, 'sine'); } else note(1760 + Math.random() * 600, t, 0.7, 0.03, 'triangle'); }

  // ---------------------------------------------------------------- les épisodes
  const LETTRE_PN = 'Chère Mamie Banquise,\n\nCette nuit, l’Étoile de Noël s’est brisée. Ses éclats sont tombés aux quatre coins du Royaume, et là où ils tombent, plus rien ne tourne rond.\n\nSans l’Étoile, il n’y aura pas de Noël. J’ai besoin de quelqu’un de petit, de rapide, et de très courageux.\n\nJe crois que tu sais à qui je pense.';
  const SIGN_PN = 'Ton vieil ami, le Père Noël';
  SPEAK.p = 'Le Père Noël'; SPEAK.r = 'Le Maire'; SPEAK.n = '';
  const fmtDay = (d) => d === 25 ? 'Vendredi 25 décembre' : `${['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'][new Date(2026, 11, d).getDay()]} ${d === 1 ? '1er' : d} décembre`;
  // la dispersion : toutes les trajectoires partent de l'Étoile ; chaque éclat touche le sol à son heure
  const HIT = SHARDS.map((s, i) => 0.3 + 0.55 * ((i * 7) % 24) / 23);

  function episode1() {
    return [
      { scene: 'archipel', dur: 8, hour: [16.6, 17.3], lit: 1, fx: 1, fadeIn: 1.0, init: () => archGeo(),
        cam: (k, tt, D) => { const e = sm(0, 1, k), p = starAt(D); return V(lerp(10, p[0], e), lerp(4, 18, e), lerp(30, p[2], e), 0.55 - 0.25 * e, 0.42 - 0.18 * e, 470 - 230 * e); },
        act: (k, tt, D) => poseStar(0, D, tt, 0, false),
        cap: { day: fmtDay(1), title: 'Les éclats de l’Étoile', text: 'Chaque hiver, tout là-haut, l’Étoile de Noël veille sur l’archipel du Pôle.' } },
      { scene: 'archipel', dur: 6.5, hour: [19.4, 19.6], lit: 1, fx: 0.6, init: () => archGeo(),
        cam: (k, tt, D) => { const p = starAt(D); return V(p[0], p[1] - 6, p[2], 0.2 - 0.15 * k, 0.05, 92 - 12 * k); },
        act: (k, tt, D) => { const g = poseStar(0, D, tt, sm(0.45, 0.9, k) * 0.6, false), p = starAt(D), sh = act('shade'), u = sm(0.1, 0.9, k); sh.position.set(p[0] - 70 + 140 * u, p[1] + 2 - 3 * Math.sin(u * 3), p[2] + 8); sh.scale.set(60, 34, 1); sh.material.opacity = 0.85 * Math.sin(Math.PI * u); g.halo.material.opacity *= 1 - 0.6 * Math.sin(Math.PI * u); },
        cap: { day: '', title: '', text: 'Mais cette nuit-là, une ombre glacée passa devant elle…' } },
      { scene: 'archipel', dur: 10, hour: [19.6, 20.2], fx: (k) => 1 - sm(0.3, 0.8, k), init: () => { const D = archGeo(); D.spots = shardSpots(); D.hit = -1; return D; },
        power: (k, S) => { const ids = SHARDS.map((s, i) => [s.isle, HIT[i]]).filter((x) => x[0] === S.def.id); const n = ids.filter((x) => k > x[1]).length; return 1 - 0.75 * Math.min(1, n / Math.max(1, ids.length)); },
        cam: (k, tt, D) => { const p = starAt(D); return V(lerp(p[0], 10, sm(0.1, 0.6, k)), 4, lerp(p[2], 10, sm(0.1, 0.6, k)), 0.15 + 0.25 * k, lerp(0.12, 0.5, sm(0.08, 0.5, k)), lerp(110, 430, sm(0.08, 0.5, k))); },
        act: (k, tt, D) => { const bang = sm(0.16, 0.22, k), p = starAt(D); poseStar(bang * (1 - sm(0.22, 0.4, k)), D, tt, sm(0, 0.18, k), k > 0.21);
          if (k > 0.2 && !D.bang) { D.bang = true; if (k < 0.3) sting('brise'); }
          const n = SHARDS.filter((s, i) => k > HIT[i]).length; if (n > D.hit) { if (D.hit >= 0) sting('tinte'); D.hit = n; }
          if (k > 0.2) D.spots.forEach((q, i) => { if (!q) return; const u = (k - 0.2) / (HIT[i] - 0.2); poseComet(act('comet#' + i), [p[0], p[1] + 30 * Math.sin(Math.PI * clamp01(u)), p[2]], q, u, 0.42); }); },
        cap: { day: '', title: '', text: 'L’Étoile se brisa en vingt-quatre éclats, éparpillés aux quatre coins du royaume. Et là où ils tombaient, tout se détraquait.' } },
      { scene: 'archipel', dur: 9, hour: 20.3, lit: 0.5, fx: 0.4, power: 0.35, fadeOut: 0.5, names: 'eclats', labels: (k) => sm(0.12, 0.3, k) * (1 - sm(0.9, 1, k)), init: () => { const D = archGeo(); D.spots = shardSpots(); return D; },
        cam: (k) => V(12, 3, 16, 0.42 + 0.14 * k, 0.66, 450 - 40 * k),
        act: (k, tt, D) => D.spots.forEach((q, i) => { if (!q) return; const m = act('mark#' + i), on = sm(0.02 + i * 0.012, 0.1 + i * 0.012, k); m.position.set(q[0], q[1] + 3, q[2]); m.scale.setScalar(4.2 * on + 0.001); m.rotation.y = tt + i; m.halo.material.opacity = on * (0.65 + 0.3 * Math.sin(tt * 3 + i)); }),
        cap: { day: 'Les 24 éclats', title: '', text: 'Cinq îles, vingt-quatre éclats. Pour rallumer l’Étoile, il faudra les rapporter un à un avant la nuit de Noël.' } },
      { scene: 'igloo', dur: 8.5, hour: 21.35, lit: 1, fx: 0.5, fadeIn: 0.8, fadeOut: 0.3, init: () => { const D = igGeo(); D.ch = I.chim[0] ? I.chim[0].p.clone() : new THREE.Vector3(0, 7, 1); return D; },
        cam: (k, tt, D) => { const e = sm(0, 1, k), c = D.ch, f = e * e; return V(lerp(c.x + 0.5, 2.0, e), lerp(c.y + 1.0, 1.9, e), lerp(c.z + 0.5, 5.6, e), 0.28, lerp(0.5, 0.07, sm(0, 1, e)), lerp(34, 8.5, 1 - (1 - e) * (1 - f))); },
        act: (k, tt, D) => smokePuffs(D.ch, tt),
        cap: { day: 'Pendant ce temps', title: '', text: 'Loin du village, chez Mamie Banquise, le feu crépitait encore.' } },
      { inside: inside((c, W, Hh, k, tt) => sceneDuo(c, W, Hh, k, tt, { pan: 1, mamieLook: -0.2 + 0.4 * Math.sin(tt * 0.6) })), dur: 6, scene: 'igloo', hour: 21.4, fire: 1, fadeIn: 0.25,
        cap: { day: '', title: '', text: 'Dedans, il faisait bon. Mamie tricotait, Flocon jouait avec la pelote.' } },
      { inside: inside((c, W, Hh, k, tt) => { const fl = drawRoom(c, W, Hh, tt, { fireX: -0.4 }); const e = sm(0.15, 0.6, k); drawEnvelope(c, W * (0.97 - 0.25 * e), Hh * 0.78, W * 0.18, -0.05 + 0.04 * e); c.fillStyle = `rgba(255,190,120,${0.1 * fl})`; c.fillRect(0, 0, W, Hh); }), dur: 4.5, scene: 'igloo', hour: 21.4, fire: 0.6,
        say: [[2.2, 'f', 'Une lettre ! Elle est pour toi, Mamie.', 2.6]] },
      { inside: inside((c, W, Hh, k, tt) => { sceneDuo(c, W, Hh, k, tt, { knit: false, mamieLook: 0.2, floconLook: -0.6 }); c.fillStyle = 'rgba(10,8,14,.55)'; c.fillRect(0, 0, W, Hh); }), dur: 23, scene: 'igloo', hour: 21.5, fire: 0.5,
        letter: { at: 0.8, text: LETTRE_PN, sign: SIGN_PN } },
      { inside: inside((c, W, Hh, k, tt) => sceneDuo(c, W, Hh, k, tt, { knit: false, mamieLook: 1, mamieEyes: k > 0.15 ? 'happy' : undefined, floconLook: -1, floconEyes: k > 0.55 ? 'wide' : undefined, hop: sm(0.55, 0.62, k) * (1 - sm(0.75, 0.85, k)), floconWave: sm(0.55, 0.65, k), ball: false })), dur: 6, scene: 'igloo', hour: 21.5, fire: 0.6, fadeOut: 0.6,
        say: [[0.4, 'm', 'Petit, rapide et très courageux… Je crois bien que je le connais.', 2.4], [3.3, 'f', 'Moi ?!', 2.2]] }
    ];
  }

  // les épisodes suivants : l'archipel, l'île où tombent les éclats du jour, une réplique, puis « à toi de jouer »
  const EPI = {
    2: { isle: 'sapins', d: 2, text: 'Un éclat a glissé jusqu’au bout du lac gelé, là où la glace craque.', say: [['m', 'Mon vieux bob ! Accroche-toi, Flocon : trois tours du lac, et gare au verglas.']] },
    3: { isle: 'etoile', d: 3, text: 'Pour partir à l’aventure, il faut une écharpe bien chaude. Au marché du village, Mamie vend ses tricots.', say: [['m', 'Trois pelotes, deux bonnets, une écharpe… et un éclat en prime !']] },
    4: { isle: 'mont', d: 4, text: 'Sur les Monts Givrés, le Yéti a un éclat planté dans le crâne. Il n’est pas de bonne humeur.', say: [['f', 'Il faut grimper jusqu’en haut… sans le réveiller.']] },
    5: { isle: 'etoile', d: 7, text: 'Pendant le week-end, trois éclats sont tombés sur le village. Depuis, les bonshommes grognons barrent les rues.', say: [['m', 'Plus rien n’est livré ! Prends le traîneau, Flocon, et fais vite.']] },
    6: { isle: 'etoile', d: 8, text: 'Au-dessus du clocher, un éclat s’est pris dans l’aurore. Pas d’échelle assez haute : le village empile ses bonshommes de neige.', say: [['m', 'Une boule, puis une autre, bien au centre… et gare au vent du large, Flocon !']] },
    7: { isle: 'etoile', d: 9, text: 'La chorale a perdu la voix. Plus personne ne se souvient des chants de Noël.', say: [['f', 'Je fredonne, tu devines ? Si on les retrouve tous, l’éclat se rallume.']] },
    8: { isle: 'etoile', d: 10, text: 'Un éclat est pris dans la neige de la grande place. Pour l’en sortir, il faut la plus grosse boule de l’hiver.', say: [['m', 'Pousse, Flocon, pousse ! Elle grossit à chaque tour.']] },
    9: { isle: 'etoile', d: 11, text: 'Les bonshommes grognons encerclent le grand sapin ; à sa cime brille un éclat.', say: [['r', 'Tenez le sapin jusqu’au bout de la nuit, et l’éclat est à vous !']] },
    10: { isle: 'port', d: 14, text: 'Trois éclats sont tombés sur l’Archipel du Tri. Depuis, les grincheux ont envahi les jardins et les quais.', say: [['f', 'Un pétard de neige, et au dodo ! Mais moi, je ne reste pas dans la gerbe.']] },
    11: { isle: 'port', d: 15, text: 'Depuis que la Grande Trieuse s’est emballée, le relais colis du port croule sous les paquets. Qui servira tout le monde avant la fermeture gagnera l’éclat du jour.', say: [['m', 'Deux pareils en font un plus beau. Et on sert tout le monde avant la fermeture !']] },
    12: { isle: 'port', d: 16, text: 'Un éclat est tombé dans la Grande Trieuse, qui l’a emballé dans un colis. Depuis, au port, plus personne ne répond sans poser une devinette.', say: [['m', 'Cinq habitants, cinq devinettes… Je sors mon carnet, Flocon : on va retrouver ce colis.']] },
    13: { isle: 'port', d: 17, text: 'Le port est remis d’aplomb : on danse sur la banquise ! L’éclat attend sous l’arche de glace.', say: [['f', 'Suivez-moi, tout le monde ! Et on ne se marche pas sur les pieds.']] },
    14: { isle: 'port', d: 18, text: 'Avant Noël, tout le réseau de l’archipel doit tourner. Trains, bateaux, avions : à toi de jouer.', say: [['m', 'Dernière grande tournée avant les vacances. On compte sur toi.']] },
    15: { isle: 'sapins', d: 21, text: 'La plus longue nuit de l’année. Au nord, trois éclats brillent de l’autre côté de la banquise.', say: [['m', 'Sur la glace, on file jusqu’au bout. Réfléchis avant chaque poussée, mon grand.']] },
    16: { isle: 'sapins', d: 22, text: 'La route du fort du Golem n’est qu’une longue descente de glace.', say: [['m', 'Doucement dans les virages, mon grand.']] },
    17: { isle: 'sapins', d: 23, text: 'Sous le fort du Golem, un éclat brille au fond des grottes de glace. Les petits de l’école veulent tous le voir.', say: [['m', 'Ils marchent tout droit, à la queue leu leu… Donne un rôle à chacun, et n’en perds pas un !']] },
    18: { isle: 'sapins', d: 24, text: 'Le dernier éclat est dans le cœur du Golem. Ce soir, c’est lui ou rien.', say: [['m', 'Vise son cœur quand il brille. Et reviens-nous vite.']] }
  };
  // le premier éclat de chaque porte (index dans SHARDS)
  const firstShardOf = (d) => SHARDS.findIndex((s) => s.d === d);
  function episodeN(n) {
    const e = EPI[n], gi = firstShardOf(e.d), cnt = SHARDS.filter((s) => s.d === e.d).length, nightIsle = e.isle === 'sapins';
    const lines = e.say.map((L, i) => [0.6 + i * 3.6, L[0], L[1], 3.4]);
    return [
      { scene: 'archipel', dur: 7, hour: nightIsle ? [18.6, 19.2] : [15.6, 16.2], lit: 1, fx: nightIsle ? 1 : 0.4, fadeIn: 0.9, init: () => { const D = archGeo(); D.spots = shardSpots(); return D; },
        cam: (k, tt, D) => { const S = LIVE.find((x) => x.def.id === e.isle), e2 = sm(0.05, 0.95, k); return V(lerp(10, S.at[0], e2), 3, lerp(10, S.at[1], e2), 0.4 - 0.2 * e2, lerp(0.46, 0.36, e2), lerp(460, 190, e2)); },
        act: (k, tt, D) => { for (let j = 0; j < cnt; j++) { const q = D.spots[gi + j], m = act('mark#' + j); m.position.set(q[0], q[1] + 3 + 0.6 * Math.sin(tt * 2 + j), q[2]); m.scale.setScalar(lerp(4.5, 2.2, k)); m.rotation.y = tt; m.halo.material.opacity = 0.6 + 0.3 * Math.sin(tt * 3 + j); } },
        cap: { day: `${fmtDay(e.d)} · épisode ${n}`, title: DOORS_T[n - 1], text: e.text } },
      { scene: 'archipel', dur: 4 + lines.length * 3.6, hour: nightIsle ? 20.2 : 16.4, lit: 1, fx: nightIsle ? 1 : 0.3, fadeOut: 0.7, init: () => { const D = archGeo(); D.spots = shardSpots(); return D; }, say: lines,
        cam: (k, tt, D) => { const q = D.spots[gi]; return V(q[0], q[1] + 2, q[2], 0.6 + 0.5 * k, 0.32 - 0.08 * k, 46 - 6 * k); },
        act: (k, tt, D) => { for (let j = 0; j < cnt; j++) { const q = D.spots[gi + j], m = act('mark#' + j); m.position.set(q[0], q[1] + 1.4 + 0.4 * Math.sin(tt * 2 + j), q[2]); m.scale.setScalar(0.9); m.rotation.y = tt; m.halo.material.opacity = 0.7 + 0.3 * Math.sin(tt * 3 + j); }
          const S = LIVE.find((x) => x.def.id === 'igloo'); if (S) { const q = D.spots[gi], a = yawOf(q[0] - S.at[0], q[2] - S.at[1]), x = q[0] - Math.sin(a) * 6, z = q[2] - Math.cos(a) * 6; penguinAt('hero', x, H(x, z), z, a, { t: tt, walk: 0.2, phase: tt * 4, scarf: true, pole: false }).scale.setScalar(0.5 * 1.3); } } }
    ];
  }
  // titres des 18 épisodes (même ordre que les portes du site)
  const DOORS_T = ['La nuit où l’Étoile s’est brisée', 'L’éclat du lac gelé', 'L’écharpe de Mamie', 'Les Monts Givrés', 'Le village grognon', 'La Tour des bonshommes', 'La chorale sans voix', 'La grande boule', 'Le siège du sapin',
    'Les grincheux du port', 'Le relais du port', 'Le village en devinettes', 'La farandole des quais', 'La grande tournée', 'La Grande Glissade', 'La descente du fort', 'À la queue leu leu', 'La nuit de Noël'];
  // le film final du 25 : les 24 éclats remontent vers le village, et l'Étoile se reconstitue au sommet du grand sapin
  function episodeFinal() {
    return [
      { scene: 'archipel', dur: 9, hour: [18.6, 19.0], lit: 1, fx: 1, fadeIn: 1, init: () => { const D = archGeo(); D.spots = shardSpots(); return D; },
        cam: (k, tt, D) => V(10, 3, 10, 0.3 + 0.2 * k, 0.48 - 0.06 * k, 470 - 60 * k),
        act: (k, tt, D) => { D.spots.forEach((q, i) => { if (!q) return; const m = act('mark#' + i); m.position.set(q[0], q[1] + 2 + 0.5 * Math.sin(tt * 2 + i), q[2]); m.scale.setScalar(1.3); m.halo.material.opacity = sm(i / 30, i / 30 + 0.2, k); m.gem.visible = k > i / 30; }); },
        cap: { day: fmtDay(25), title: 'Joyeux Noël !', text: 'Les vingt-quatre éclats sont rapportés. Tout l’archipel retient son souffle.' } },
      { scene: 'archipel', dur: 11, hour: [19.0, 19.6], lit: 1, fx: 1, init: () => { const D = archGeo(); D.spots = shardSpots(); D.sung = false; return D; },
        cam: (k, tt, D) => { const p = starAt(D), e = sm(0.2, 1, k); return V(lerp(10, p[0], e), lerp(3, 16, e), lerp(10, p[2], e), 0.5 - 0.3 * e, lerp(0.42, 0.12, e), lerp(410, 120, e)); },
        act: (k, tt, D) => { const p = starAt(D); D.spots.forEach((q, i) => { if (!q) return; const u = (k - 0.08 - (i % 12) * 0.02) / 0.45; if (u < 1) poseComet(act('comet#' + i), q, p, u, 0.42); });
          const full = sm(0.62, 0.8, k); if (full > 0 && !D.sung) { D.sung = true; sting('brise'); } const g = poseStar(full * (1 - sm(0.8, 1, k)) * 0.8, D, tt, 0, full <= 0); if (g.core) g.core.material.opacity = full; },
        cap: (k) => k > 0.7 ? { day: '', title: 'L’Étoile brille de nouveau', text: 'Au sommet du grand sapin, elle veille sur tout le royaume. Merci, Flocon. Et merci à toute l’équipe !' } : { day: '', title: '', text: 'Un à un, les éclats s’envolent vers le village…' } },
      { inside: inside((c, W, Hh, k, tt) => sceneDuo(c, W, Hh, k, tt, { knit: false, mamieEyes: 'happy', floconEyes: 'happy', hop: Math.abs(Math.sin(tt * 4)) * 0.6, floconWave: 0.6, mamieWave: 0.4, ball: false })), dur: 6, scene: 'archipel', hour: 19.6, fire: 0.7, fadeOut: 1.2,
        say: [[0.5, 'm', 'Joyeux Noël, mon grand.', 2.2], [3.0, 'f', 'Joyeux Noël, Mamie !', 2.4]] }
    ];
  }
  const withCam = (shots) => shots.map((x) => (x.cam ? x : Object.assign(x, { cam: () => V(1.5, 2.4, 4, 0.3, 0.08, 12) })));
  if (EP) FILMS.episode = { name: 'Épisode', hidden: true, build: () => withCam(EP === 1 ? episode1() : EP === 19 ? episodeFinal() : episodeN(EP)) };

  // le décor intérieur se dessine après chaque image du film ; le feu règle le crépitement
  const baseFilmFrame = filmFrame;
  filmFrame = function (t) {
    baseFilmFrame(t);
    const s = film.shots.find((x) => t < x.t1) || film.shots[film.shots.length - 1], tt = Math.max(0, t - s.t0), k = clamp01(tt / s.dur);
    if (s.inside) { insideCanvas().cv.hidden = false; s.inside(k, tt); } else if (IN.cv) IN.cv.hidden = true;
    MUS.fire = s.fire || 0;
  };
  const baseEndFilm = endFilm;
  endFilm = function () {
    if (!EP) return baseEndFilm();
    if (G.mode !== 'film') return;
    G.mode = 'fin'; musicStop(); $('filmSay').style.opacity = $('filmLetter').style.opacity = 0; $('filmSkip').hidden = true;
    tell({ state: 'end' });
  };

  // ---------------------------------------------------------------- la carte de la quête : l'archipel et ses 24 éclats
  function questMarkers() {
    const spots = shardSpots(); world.updateMatrixWorld(true);
    spots.forEach((q, i) => { if (!q) return; const st = QMAP[i], m = makeMarker(); m.position.set(q[0], q[1] + 3, q[2]); m.scale.setScalar(st === '2' ? 4.4 : st === '1' ? 4 : 3); world.add(m);
      if (st === '2') { m.gem.material.color.copy(lin('#bff6ff')).multiplyScalar(1.5); } else if (st === '1') { m.gem.material.color.copy(lin('#ffd27a')).multiplyScalar(1.4); m.halo.material.color.copy(lin('#ffb347')); } else { m.gem.material = new THREE.MeshBasicMaterial({ color: lin('#5a6c84') }); m.halo.material.opacity = 0.12; }
      m.userData.pulse = st === '1'; QM.marks.push(m); });
  }
  const QM = { marks: [] };
  function questTick(t) { for (const m of QM.marks) { m.rotation.y = t * 0.0008; if (m.userData.pulse) m.halo.material.opacity = 0.6 + 0.35 * Math.sin(t * 0.004); } requestAnimationFrame(questTick); }

  // ---------------------------------------------------------------- démarrage de la page
  function bootPage(first) {
    if (EP) {
      document.body.classList.add('is-episode'); $('loadName').textContent = EP === 19 ? 'Le film final…' : `Épisode ${EP}…`;
      const shots = FILMS.episode.build(), isle = shots[0].scene;
      loadIsland(isle, () => { requestAnimationFrame(frame); musicStart(); startFilm('episode'); tell({ state: 'start' }); });
      // si le navigateur a bloqué le son, le premier geste le rallume
      const wake = () => { musicStart(); try { if (actx && actx.state === 'suspended') actx.resume(); } catch { /* rien */ } };
      window.addEventListener('pointerdown', wake); window.addEventListener('keydown', wake);
      return;
    }
    if (QMAP) {
      document.body.classList.add('is-quete');
      loadIsland('archipel', () => { questMarkers(); startVisit(); setTime(17.2); requestAnimationFrame(frame); requestAnimationFrame(questTick); tell({ state: 'map' }); });
      return;
    }
    loadIsland(first.id, () => { showStart(); requestAnimationFrame(frame); });
  }
