/* Sous la banquise — 5. le jeu : le sous-marin, ses phares, le carnet d'observation, les éclats, le score.
   Console de test : window.abysses (state, goto, start, step, freeze, finish). */
(function () {
  'use strict';
  const T = window.THREE, AB = window.AB, Q = AB.Q;
  if (Q.get('studio')) { document.querySelectorAll('.ecran, #hud').forEach((e) => (e.hidden = true)); return; }
  const $ = (id) => document.getElementById(id), hi = AB.quality === 'haut';

  const FICHES = {
    baleine: ['Baleine à bosse', 'Megaptera novaeangliae', 'Ses nageoires mesurent un tiers de son corps. Elle chante, et son chant porte à des kilomètres.', 400],
    cachalot: ['Cachalot', 'Physeter macrocephalus', 'Le plus grand chasseur à dents du monde. Il plonge plus d’une heure, à plus de mille mètres.', 500],
    orque: ['Orque', 'Orcinus orca', 'Une famille soudée, menée par une grand-mère. Chaque troupe a son propre dialecte.', 300],
    narval: ['Narval', 'Monodon monoceros', 'Sa « corne » est une dent : elle peut dépasser deux mètres et sent la température de l’eau.', 250],
    manchot: ['Manchots du village', '', 'Sous l’eau, ils volent. Ceux-ci ont gardé bonnet et écharpe.', 100],
    poisson: ['Banc de morues polaires', 'Boreogadus saida', 'Elles vivent sous la glace et nourrissent presque tout le monde ici.', 100],
    meduse: ['Méduse', 'Cyanea', 'Ni cerveau ni cœur, et pourtant elle nage depuis cinq cents millions d’années.', 150],
    rorqual: ['Rorqual bleu', 'Balaenoptera musculus', 'Le plus grand animal qui ait jamais vécu : près de trente mètres. Son cœur pèse autant qu’une petite voiture.', 600],
    surface: ['L’archipel sous l’aurore', '', 'Le village, ses fenêtres allumées, le grand sapin… et l’aurore par-dessus. Vu d’ici, on comprend que les éclats soient tombés à la mer.', 200],
    carillon: ['Le carillon englouti', '', 'Les cloches du vieux village, coulées avec la banquise. Leurs guirlandes ne se sont jamais éteintes : frôle-les, elles sonnent encore.', 500],
    pieuvre: ['Le Kraken', '', 'Une pieuvre comme personne n’en a jamais mesuré. Son œil est plus grand que ton sous-marin, et il te suit.', 1000],
    cheminees: ['Cheminées des abysses', '', 'L’eau en sort à plus de 300 °C. Toute une vie s’y passe de soleil.', 300],
    squelette: ['Squelette de baleine', '', 'Tombée au fond, une baleine nourrit les abysses pendant des dizaines d’années.', 300],
  };
  // où chercher ce qui manque encore (dans le carnet) ; la demi-taille de chaque sujet en mètres (pour cadrer sa photo et savoir si on le voit) ; ce qu'en dit le sonar
  const INDICES = {
    baleine: 'Elle chante, et tourne au large du départ.', cachalot: 'Il chasse dans le noir, passé le carillon.', orque: 'En bande, et vite, juste sous la glace.', narval: 'Derrière toi au départ, sous un autre trou de la banquise.',
    manchot: 'Juste sous le trou du départ.', poisson: 'Un nuage d’argent au-dessus des premières collines.', meduse: 'Elles dérivent près du départ, en plein jour.', rorqual: 'Immense et tranquille, très haut au-dessus du carillon.',
    surface: 'Là-haut, hors de l’eau.', carillon: 'Suis la guirlande : ses lumières y mènent.', pieuvre: 'Tout au bout de la guirlande.', cheminees: 'Une lueur orange au fond, à l’opposé du Kraken.', squelette: 'Tout blanc, posé au fond, au bord de la guirlande.',
  };
  const TAILLE = { baleine: 8, cachalot: 9, orque: 4.5, narval: 3.2, manchot: 1.7, poisson: 6, meduse: 3, rorqual: 15, surface: 190, carillon: 12, pieuvre: 15, cheminees: 10, squelette: 9 };
  const ECLAIRAGE = { cachalot: 5, rorqual: 3.5, pieuvre: 1.9, carillon: 0.25, squelette: 0.5, cheminees: 0.45, meduse: 0.015 };      // la lumière de la photo, selon la clarté du sujet
  const ECHO = { baleine: 'grand animal', cachalot: 'grand animal', rorqual: 'très grand animal', orque: 'une bande', narval: 'une bande', manchot: 'une bande', poisson: 'un banc', meduse: 'ça flotte', surface: 'là-haut', carillon: 'des lumières', pieuvre: '???', cheminees: 'de la chaleur', squelette: 'des os' };
  // le fil de la plongée : la flèche mène d'une merveille à la suivante, dans cet ordre
  // l'eau libre : là où l'on peut faire surface (les deux derniers au-dessus du canyon et de l'antre, pour pouvoir remonter du Kraken)
  const TROUS = [{ x: 0, z: 0, r: 58 }, { x: 150, z: -110, r: 26 }, { x: -95, z: 150, r: 40 }, { x: 60, z: 230, r: 34 }, { x: -70, z: 430, r: 38 }, { x: 130, z: 590, r: 52 }];
  const FIL = ['carillon', 'cachalot', 'squelette', 'pieuvre'];
  const DUREE = 260, AIR_ECLAT = 8, PTS_AIR = 2, ID = Q.get('id') || 'abysses', NB = Object.keys(FICHES).length, JOUR = 0.6;
  let subD = Q.get('sub') === null ? 1 : +Q.get('sub');      // L'Orque, choisi par le commanditaire ; ?sub=0 : La Bulle, 2 : La Raie, 3 : Le Scaphandre
  let E, W, G, FA, MV, S, state = 'titre', frozen = false, time = 0, lastHud = 0;

  /* ---------- le sous-marin « La Bulle » ---------- */
  function buildSub() {
    const D = subD; if (D >= 1 && AB.subs && AB.subs[D - 1]) return AB.subs[D - 1]();      // les autres modèles : a7-sousmarins.js
    const g = new T.Group(), std = (c, r, m) => new T.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.45 : r, metalness: m || 0.1 });
    const jaune = std(0xd9980f, 0.5, 0.15), gris = std(0x2c3238, 0.5, 0.5), blanc = std(0xe8eef2, 0.5);
    const pts = []; for (let i = 0; i <= 22; i++) { const t = i / 22, z = -2.5 + t * 4.2; const r = t < 0.25 ? 0.25 + 0.83 * Math.sin((t / 0.25) * 1.5708) : t < 0.72 ? 1.08 : 1.08 * Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.72) / 0.28, 2))) * 0.985 + 0.02; pts.push(new T.Vector2(Math.max(0.02, r), z)); }
    const hull = new T.Mesh(new T.LatheGeometry(pts, 28).rotateX(Math.PI / 2), jaune); g.add(hull);
    const band = new T.Mesh(new T.CylinderGeometry(1.095, 1.095, 0.32, 28, 1, true).rotateX(Math.PI / 2), blanc); band.position.z = -0.1; g.add(band);
    const dome = new T.Mesh(new T.SphereGeometry(0.93, 24, 16), new T.MeshStandardMaterial({ color: 0xa8dcff, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.38 })); dome.position.set(0, 0.12, 1.22); g.add(dome);
    const ring = new T.Mesh(new T.TorusGeometry(0.93, 0.07, 8, 28), gris); ring.position.set(0, 0.12, 1.22); ring.rotation.y = 0; g.add(ring);
    // le pilote : un petit manchot en bonnet rouge
    const pil = new T.Group(); pil.position.set(0, -0.12, 1.25); g.add(pil);
    const noir = std(0x15181d, 0.6), pb = new T.Mesh(new T.SphereGeometry(0.34, 12, 10), noir); pb.scale.set(1, 1.25, 1); pil.add(pb);
    const pv = new T.Mesh(new T.SphereGeometry(0.27, 12, 10), blanc); pv.scale.set(0.9, 1.1, 0.8); pv.position.set(0, -0.03, 0.14); pil.add(pv);
    const bn = new T.Mesh(new T.SphereGeometry(0.25, 12, 8, 0, 6.3, 0, 1.6), std(0xc8282e, 0.8)); bn.position.set(0, 0.26, 0); pil.add(bn);
    const bec = new T.Mesh(new T.ConeGeometry(0.07, 0.18, 8).rotateX(Math.PI / 2), std(0xf09a28)); bec.position.set(0, 0.16, 0.33); pil.add(bec);
    const sas = new T.Mesh(new T.CylinderGeometry(0.42, 0.5, 0.42, 16), jaune); sas.position.set(0, 1.12, -0.35); g.add(sas);
    const cap = new T.Mesh(new T.CylinderGeometry(0.45, 0.45, 0.08, 16), gris); cap.position.set(0, 1.36, -0.35); g.add(cap);
    const mat = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.9, 5), gris); mat.position.set(0.18, 1.8, -0.5); g.add(mat);
    const feu = new T.Mesh(new T.SphereGeometry(0.06, 8, 6), new T.MeshBasicMaterial({ color: new T.Color(5, 0.4, 0.3) })); feu.position.set(0.18, 2.27, -0.5); g.add(feu);
    const props = [];
    const helice = (x, y, z, r) => {
      const sh = new T.Mesh(new T.TorusGeometry(r, r * 0.16, 8, 20), gris); sh.position.set(x, y, z); g.add(sh);
      const h = new T.Group(); for (let i = 0; i < 3; i++) { const b = new T.Mesh(new T.BoxGeometry(r * 0.95, r * 0.3, 0.03), blanc); b.position.x = r * 0.45; b.rotation.x = 0.5; const a = new T.Group(); a.add(b); a.rotation.z = (i / 3) * 6.2832; h.add(a); }
      h.position.set(x, y, z); g.add(h); props.push(h);
    };
    for (const sd of [1, -1]) {
      const nac = new T.Mesh(new T.CylinderGeometry(0.2, 0.26, 1.1, 12).rotateX(Math.PI / 2), jaune); nac.position.set(sd * 1.38, -0.08, -0.55); g.add(nac);
      const arm = new T.Mesh(new T.BoxGeometry(0.5, 0.1, 0.4), gris); arm.position.set(sd * 1.12, -0.08, -0.45); g.add(arm);
      helice(sd * 1.38, -0.08, -1.18, 0.34);
      const patin = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 2.6, 6).rotateX(Math.PI / 2), gris); patin.position.set(sd * 0.72, -1.2, -0.1); g.add(patin);
      for (const z of [0.7, -0.9]) { const j = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.5, 5), gris); j.position.set(sd * 0.7, -1.0, z); g.add(j); }
      const emp = new T.Mesh(new T.BoxGeometry(0.9, 0.06, 0.55), jaune); emp.position.set(sd * 0.7, 0.05, -2.2); g.add(emp);
      const ph = new T.Mesh(new T.CylinderGeometry(0.2, 0.16, 0.3, 12).rotateX(Math.PI / 2), gris); ph.position.set(sd * 0.82, -0.72, 1.25); g.add(ph);
    }
    helice(0, 0, -2.62, 0.55);
    const der = new T.Mesh(new T.BoxGeometry(0.06, 1.0, 0.6), jaune); der.position.set(0, 0.6, -2.15); g.add(der);
    // les phares : deux lentilles, deux faisceaux
    const lens = [], spots = [], cones = [];
    const coneMat = new T.ShaderMaterial({
      uniforms: { uK: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false,
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying float vT; void main(){ vT = position.z / 30.0; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform float uK; varying vec3 vN; varying vec3 vV; varying float vT; void main(){ float f = pow(abs(dot(normalize(vN), vV)), 1.4); gl_FragColor = vec4(vec3(0.72, 0.9, 1.0) * f * pow(max(1.0 - vT, 0.0), 2.6) * uK, 1.0); }',
    });
    for (const sd of [1, -1]) {
      const l = new T.Mesh(new T.CircleGeometry(0.17, 14), new T.MeshBasicMaterial({ color: 0x222222 })); l.position.set(sd * 0.82, -0.72, 1.41); g.add(l); lens.push(l);
      const sp = new T.SpotLight(0xe8f4ff, 0, 150, 0.78, 0.6, 1.0); sp.position.set(sd * 0.82, -0.72, 1.4); sp.target.position.set(sd * 2.0, -9, 42); sp.castShadow = AB.quality === 'haut' && sd > 0; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -0.0006; sp.shadow.normalBias = 0.05; sp.shadow.camera.near = 1.2;  g.add(sp, sp.target); spots.push(sp);
      const c = new T.Mesh(new T.ConeGeometry(17, 30, 26, 1, true).translate(0, -15, 0).rotateX(-Math.PI / 2), coneMat); c.position.copy(sp.position); c.lookAt(sp.target.position); c.frustumCulled = false; c.renderOrder = 8; c.visible = false; g.add(c); cones.push(c);
    }
    const self = new T.PointLight(0xbfe0ff, 0, 11, 1.4); self.position.set(0, 3, -1.5); g.add(self);
    return { g, props, lens, spots, coneMat, self, feu };
  }

  /* ---------- le son : la rumeur de l'eau, le moteur, les chants ---------- */
  const Son = {
    ctx: null, on: true,
    start() {
      if (this.ctx || !this.on) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const c = (this.ctx = new AC()), out = (this.out = c.createGain()); out.gain.value = 0.55; out.connect(c.destination);
      const n = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = n.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = (b + (Math.random() * 2 - 1) * 0.045) * 0.985; d[i] = b * 3.2; }
      const src = c.createBufferSource(); src.buffer = n; src.loop = true; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 420; const g = c.createGain(); g.gain.value = 0.5; src.connect(this.lp); this.lp.connect(g); g.connect(out); src.start();
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 52; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 160; this.mot = c.createGain(); this.mot.gain.value = 0; o.connect(f); f.connect(this.mot); this.mot.connect(out); o.start(); this.motO = o;
      this.echo = c.createDelay(1.5); this.echo.delayTime.value = 0.62; const fb = c.createGain(); fb.gain.value = 0.42; this.echo.connect(fb); fb.connect(this.echo); this.echo.connect(out);
    },
    tone(f0, f1, dur, vol, type) {
      if (!this.ctx) return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine';
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.25, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      o.connect(g); g.connect(this.out); g.connect(this.echo); o.start(t); o.stop(t + dur + 0.05);
    },
    ping() { this.tone(1320, 1300, 0.9, 0.12); },
    declic() { this.tone(3200, 900, 0.05, 0.10, 'square'); setTimeout(() => this.tone(1900, 600, 0.06, 0.08, 'square'), 90); setTimeout(() => this.tone(1320, 1300, 0.9, 0.10), 160); },
    alerte() { [0, 260, 520].forEach((d) => setTimeout(() => this.tone(740, 700, 0.18, 0.13, 'triangle'), d)); },
    bip() { this.tone(740, 720, 0.12, 0.09, 'triangle'); },
    coeur(k) { this.tone(52, 30, 0.5, 0.20 * k, 'sine'); setTimeout(() => this.tone(46, 28, 0.6, 0.15 * k, 'sine'), 260); },
    sonar() { this.tone(1180, 1120, 1.6, 0.11); setTimeout(() => this.tone(1180, 1100, 1.2, 0.05), 420); },
    cloche(H) { const f = 520 / (1 + H * 0.06); [1, 2, 2.4, 3, 4.2].forEach((k, i) => this.tone(f * k, f * k * 0.995, 4.5 - i * 0.6, 0.12 / (i + 1))); }, eclat() { this.tone(660, 1320, 0.5, 0.12, 'triangle'); setTimeout(() => this.tone(990, 1980, 0.7, 0.1, 'triangle'), 140); },
    chant() { const b = 150 + Math.random() * 160; this.tone(b, b * (1.3 + Math.random() * 0.9), 1.6 + Math.random() * 1.4, 0.10); if (Math.random() < 0.6) setTimeout(() => this.tone(b * 2.1, b * 1.2, 1.4, 0.07), 900); },
    clics() { for (let i = 0; i < 7; i++) setTimeout(() => this.tone(2400, 1800, 0.03, 0.09, 'square'), i * (70 + Math.random() * 40)); },
    tick(depth, speed) { if (!this.ctx) return; const t = this.ctx.currentTime; this.lp.frequency.setTargetAtTime(480 - Math.min(depth, 300) * 1.1, t, 0.5); this.mot.gain.setTargetAtTime(Math.min(0.11, speed * 0.009), t, 0.2); this.motO.frequency.setTargetAtTime(46 + speed * 3.2, t, 0.2); },
  };

  /* ---------- l'état de la plongée ---------- */
  const P = { pos: new T.Vector3(0, -9, 0), vel: new T.Vector3(), yaw: 0, yawV: 0, pitch: 0, roll: 0, lamp: false, lampAuto: true, turboOn: false, ball: 0, vs: 0, shake: 0, surf: false }, qv = new T.Vector3();
  const In = { ax: 0, az: 0, ay: 0, keys: {}, jx: 0, jy: 0, up: 0, drag: false, cy: 0, cp: 0 };
  const Sc = { vus: {}, prog: {}, eclats: 0, pts: 0, prof: 0, air: DUREE, libre: false, nvus: 0 };
  const cam = { pos: new T.Vector3(0, -6, -10), look: new T.Vector3() }, f = new T.Vector3(), tmp = new T.Vector3(), tmp2 = new T.Vector3(), tgt = { ref: P.pos, p: new T.Vector3() }, pr1 = new T.Vector3(), pr2 = new T.Vector3();

  function boot() {
    E = AB.engine($('c'));
    E.scene.fog.color.r = JOUR; AB.U.uDay.value = JOUR;          // un jour bas de nuit polaire : l'eau est sombre, tout ce qui luit ressort
    const sun = new T.DirectionalLight(0xffe6c0, 3.6); sun.position.copy(AB.SUN).multiplyScalar(-100); E.scene.add(sun);
    E.scene.add(new T.HemisphereLight(0x9fd8ff, 0x052436, 1.25));
    const M = AB.MAP;
    W = AB.buildWater(E, { radius: 790, cx: M.cx, cz: M.cz, holes: TROUS,
      bergs: [{ x: 96, z: 30, rx: 30, ry: 44, rz: 26, cy: -16, seed: 3 }, { x: -120, z: -40, rx: 40, ry: 52, rz: 34, cy: -20, seed: 11 }, { x: -40, z: 230, rx: 26, ry: 38, rz: 30, cy: -13, seed: 23 }, { x: 210, z: 150, rx: 46, ry: 60, rz: 38, cy: -24, seed: 37 }, { x: 40, z: -150, rx: 34, ry: 30, rz: 40, cy: -10, seed: 51 }] });
    G = AB.buildSeabed(E, W); FA = AB.buildFauna(E, W, G); MV = AB.buildMerveilles(E);
    FA.targets.push({ id: 'carillon', r: 40, get: (o) => { let b = 1e9; for (const c of MV.bells) { const d = pr1.set(c.x, c.y, c.z).distanceTo(o.ref); if (d < b) { b = d; o.p.copy(pr1); } } } });      // la cloche la plus proche
    const oeilOuvert = FA.targets.find((g) => g.id === 'pieuvre'); oeilOuvert.r = 95; oeilOuvert.cond = () => FA.eyeOpen > 0.6;
    FA.targets.push({ id: 'surface', r: 1500, cond: () => P.surf, get: (o) => o.p.copy(MV.isle) });
    S = buildSub(); E.scene.add(S.g); initBulles(); Ph.lum = AB.LUM.add({ p: new T.Vector3(), c: [0, 0, 0], r: 60, src: 4, k: 0, nv: true });
    resize(); addEventListener('resize', resize);
    controls(); ui();
    P.pos.set(M.start[0], M.start[1], M.start[2]); cam.pos.set(0, -6.5, -11);
    tick(0.016, true);
    $('bPlonger').disabled = false; $('bPlonger').textContent = 'Plonger'; $('bBalade').hidden = false;
    window.__ready = true; requestAnimationFrame(loop);
  }
  function resize() {
    const pr = Math.min(devicePixelRatio || 1, hi ? 1.5 : 1.25); E.camera.fov = P.fov = innerHeight > innerWidth ? 74 : 58; E.resize(innerWidth, innerHeight, pr);
  }

  /* ---------- les commandes ----------
     Clavier (touches repérées par leur place, AZERTY comme QWERTY) : Z Q S D ou flèches pour avancer et tourner,
     E / A (ou Espace / C) pour monter et descendre à la main, X : coulée, V : remontée (les ballasts font le travail seuls),
     Maj : turbo, L : phares. Téléphone : manette à gauche ; à droite Couler, Monter, Turbo (ils restent enclenchés) et Phares. */
  function controls() {
    const map = { ArrowUp: 'av', KeyW: 'av', ArrowDown: 'ar', KeyS: 'ar', ArrowLeft: 'g', KeyA: 'g', ArrowRight: 'd', KeyD: 'd', KeyE: 'h', Space: 'h', PageUp: 'h', KeyQ: 'b', KeyC: 'b', PageDown: 'b', ShiftLeft: 't', ShiftRight: 't' };
    addEventListener('keydown', (e) => {
      const k = map[e.code]; if (k) { In.keys[k] = true; e.preventDefault(); }
      if (e.repeat) return;
      if (e.code === 'KeyX') ballast(P.ball < 0 ? 0 : -1); if (e.code === 'KeyV') ballast(P.ball > 0 ? 0 : 1);
      if (e.code === 'KeyR') sonar();
      if (e.code === 'KeyL') lampe(!P.lamp, true); if (e.code === 'KeyM') { Son.on = !Son.on; if (Son.out) Son.out.gain.value = Son.on ? 0.55 : 0; }
      if (e.code === 'Tab' || e.code === 'KeyJ') { e.preventDefault(); carnet(!$('carnet').hidden ? false : true); }
      if (e.code === 'Escape' || e.code === 'KeyP') carnet($('carnet').hidden);
    });
    addEventListener('keyup', (e) => { const k = map[e.code]; if (k) In.keys[k] = false; });
    addEventListener('blur', () => (In.keys = {}));
    const cv = $('c'); let lx = 0, ly = 0, pid = null;
    cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.5) return; pid = e.pointerId; In.drag = true; lx = e.clientX; ly = e.clientY; });
    addEventListener('pointermove', (e) => { if (!In.drag || e.pointerId !== pid) return; In.cy -= (e.clientX - lx) * 0.006; In.cp = AB.clamp(In.cp + (e.clientY - ly) * 0.005, -0.9, 1.1); lx = e.clientX; ly = e.clientY; });
    addEventListener('pointerup', (e) => { if (e.pointerId === pid) In.drag = false; });
    const mn = $('manche'), kn = mn.firstElementChild; let mid = null;
    const mv = (e) => { const r = mn.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), m = Math.max(1, Math.hypot(x, y)); In.jx = x / m; In.jy = y / m; kn.style.transform = `translate(${In.jx * 38}px, ${In.jy * 38}px)`; };
    mn.addEventListener('pointerdown', (e) => { mid = e.pointerId; mn.setPointerCapture(mid); mv(e); });
    mn.addEventListener('pointermove', (e) => { if (e.pointerId === mid) mv(e); });
    const end = (e) => { if (e.pointerId === mid) { mid = null; In.jx = In.jy = 0; kn.style.transform = ''; } };
    mn.addEventListener('pointerup', end); mn.addEventListener('pointercancel', end);
    const tap = (id, fn) => $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
    tap('bCoule', () => ballast(P.ball < 0 ? 0 : -1)); tap('bMonte', () => ballast(P.ball > 0 ? 0 : 1));
    tap('bTurbo', () => { P.turboOn = !P.turboOn; $('bTurbo').classList.toggle('on', P.turboOn); });
    tap('bLampe', () => lampe(!P.lamp, true)); tap('bSonar', () => sonar());
  }
  // les ballasts : -1 la coulée, 0 stable, +1 la remontée
  function ballast(v) {
    if (v && state !== 'plongee') return; const avant = P.ball; P.ball = v;
    $('bCoule').classList.toggle('on', v < 0); $('bMonte').classList.toggle('on', v > 0);
    const b = $('ball'); b.textContent = v < 0 ? '▼ Coulée' : v > 0 ? '▲ Remontée' : '● Stable'; b.className = 'pill' + (v ? ' or' : '');
    if (v && v !== avant && Bul.m) { bulles(P.pos.x, P.pos.y + 0.9, P.pos.z, 30, 1.8); Son.tone(v < 0 ? 220 : 160, v < 0 ? 90 : 320, 0.5, 0.08, 'sine'); }
  }
  // le sonar (demande du commanditaire, 21/12 : « regarde le gameplay et update-le » ; on se perdait dans le noir) :
  // un ping, puis pendant 6 s un repère sur chaque éclat (160 m) et chaque observation (220 m) qui reste, avec sa distance ; 12 s de recharge
  const Sonar = { t: -99, until: 0, els: [], v: new T.Vector3() };
  function sonar() {
    if (state !== 'plongee' || !$('carnet').hidden) return;
    if (time - Sonar.t < 12) { toast(`Sonar en recharge : ${Math.ceil(12 - (time - Sonar.t))} s.`, 1.4); return; }
    Sonar.t = time; Sonar.until = time + 6; Son.sonar(); const r = $('sonarRing'); r.classList.remove('on'); void r.offsetWidth; r.classList.add('on');
  }
  function majSonar() {
    const on = state === 'plongee' && time < Sonar.until, list = [];
    if (on) {
      for (const e of G.eclats) if (!e.pris) { const d = e.m.position.distanceTo(P.pos); if (d < 160) list.push([e.m.position, '✦ éclat', d, 'or']); }
      for (const g of FA.targets) if (!Sc.vus[g.id] && !(g.cond && !g.cond())) { g.get(tgt); const d = tgt.p.distanceTo(P.pos); if (d < 220) list.push([tgt.p.clone(), '◉ ' + ECHO[g.id], d, '']); }
      list.sort((a, b) => a[2] - b[2]); list.length = Math.min(list.length, 9);
    }
    const mises = [], debout = AB.mobile && innerHeight > innerWidth, yMin = debout ? 175 : 110, yMax = innerHeight - (debout ? 265 : 60), mg = AB.mobile && !debout ? 158 : 0;      // les étiquettes ne se recouvrent pas
    const a = on ? Math.min(1, (Sonar.until - time) / 1.2) : 0;
    while (Sonar.els.length < list.length) { const s = document.createElement('span'); s.className = 'sonar'; $('hud').appendChild(s); Sonar.els.push(s); }
    Sonar.els.forEach((s, i) => {
      const it = list[i]; if (!it) { s.hidden = true; return; }
      const l = Sonar.v.copy(it[0]).applyMatrix4(E.camera.matrixWorldInverse), dos = l.z > -0.5, cote = l.x >= 0 ? 'd' : 'g', v = Sonar.v.applyMatrix4(E.camera.projectionMatrix), lw = (it[1].length + 10) * 3.8 + 14 + mg;      // demi-largeur de l'étiquette, estimée (la mesurer ferait recalculer la page à chaque image)
      const x0 = (v.x + 1) / 2 * innerWidth, bord = dos || x0 < lw || x0 > innerWidth - lw; let y = Math.min(yMax, Math.max(yMin, dos ? innerHeight * 0.55 : (1 - v.y) / 2 * innerHeight)); const x = bord ? (cote === 'd' ? innerWidth - lw : lw) : x0;
      const pris = () => mises.some((q) => Math.abs(q[0] - x) < q[2] + lw - 2 * mg - 8 && Math.abs(q[1] - y) < 27), y1 = y; for (let k = 1; k < 24 && pris(); k++) { y = y1 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 27; if (y > yMax || y < yMin) continue; } mises.push([x, y, lw]);
      s.hidden = false; s.className = 'sonar' + (it[3] ? ' or' : ''); s.textContent = `${bord && cote === 'g' ? '◀ ' : ''}${it[1]} · ${Math.round(it[2])} m${bord && cote === 'd' ? ' ▶' : ''}`; s.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`; s.style.opacity = a;
    });
    const b = $('bSonar'); if (b) b.classList.toggle('off', time - Sonar.t < 12);
  }
  function lampe(on, manuel) { P.lamp = on; if (manuel) { P.lampAuto = false; toast(on ? 'Phares allumés.' : 'Phares éteints.', 1.6); } $('bLampe').classList.toggle('on', on); }

  /* ---------- les bulles : sillage des hélices, purge des ballasts ---------- */
  const Bul = { n: 300, i: 0, m: null };
  function initBulles() {
    Bul.p = new Float32Array(Bul.n * 3).fill(1e5); Bul.s = new Float32Array(Bul.n * 2); Bul.v = new Float32Array(Bul.n * 2);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Bul.p, 3)); g.setAttribute('aS', new T.BufferAttribute(Bul.s, 2));
    Bul.m = new T.Points(g, new T.ShaderMaterial({
      uniforms: { uPx: AB.U.uPx, uDay: AB.U.uDay }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
      vertexShader: `attribute vec2 aS; uniform float uPx, uDay; varying float vA;\n${AB.GLSL}
        void main(){ vec4 mv = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float dist = max(-mv.z, 0.3);
          gl_PointSize = clamp(uPx * aS.y / dist, 1.0, 44.0);
          vA = smoothstep(0.0, 0.3, aS.x) * (0.22 + 0.7 * dot(abAbsorb(-position.y), vec3(0.3, 0.4, 0.3)) * uDay) * exp(-dist * 0.03); }`,
      fragmentShader: 'varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = (1.0 - smoothstep(0.8, 1.0, r)) * (0.3 + 0.7 * smoothstep(0.45, 0.9, r)); gl_FragColor = vec4(vec3(0.75, 0.92, 1.0) * a * vA, 1.0); }',
    }));
    Bul.m.frustumCulled = false; Bul.m.renderOrder = 9; E.scene.add(Bul.m);
  }
  function bulles(x, y, z, n, sp) {
    for (let k = 0; k < n; k++) { const i = (Bul.i = (Bul.i + 1) % Bul.n); Bul.p[i * 3] = x + (Math.random() - 0.5) * sp; Bul.p[i * 3 + 1] = y + (Math.random() - 0.5) * sp * 0.6; Bul.p[i * 3 + 2] = z + (Math.random() - 0.5) * sp; Bul.s[i * 2] = 1.6 + Math.random() * 1.8; Bul.s[i * 2 + 1] = 0.05 + Math.random() * 0.12; Bul.v[i * 2] = 1.3 + Math.random() * 1.9; Bul.v[i * 2 + 1] = Math.random() * 6.28; }
  }
  function majBulles(dt, t) {
    const p = Bul.p, s = Bul.s, v = Bul.v;
    for (let i = 0; i < Bul.n; i++) { if (s[i * 2] <= 0) continue; s[i * 2] -= dt; p[i * 3 + 1] += v[i * 2] * dt; p[i * 3] += Math.sin(t * 5 + v[i * 2 + 1]) * 0.25 * dt; p[i * 3 + 2] += Math.cos(t * 4.3 + v[i * 2 + 1]) * 0.25 * dt; if (s[i * 2] <= 0 || p[i * 3 + 1] > -0.05) { s[i * 2] = 0; p[i * 3 + 1] = 1e5; } }
    Bul.m.geometry.attributes.position.needsUpdate = true; Bul.m.geometry.attributes.aS.needsUpdate = true;
  }

  /* ---------- l'interface ---------- */
  let toastT = 0, ficheT = 0;
  function toast(txt, dur) { const t = $('toast'); t.textContent = txt; t.classList.add('on'); toastT = time + (dur || 4); }
  function ui() {
    if (AB.mobile) $('aide').textContent = 'Manette à gauche : avancer et tourner · à droite : Couler, Monter et Turbo (ils restent enclenchés), Phares, Sonar · glisse le doigt sur l’image pour regarder autour';
    // le choix du sous-marin, sur l'écran d'accueil
    const noms = ['La Bulle'].concat(AB.subNoms || []), box = $('choixSub');
    if (box) noms.forEach((n, i) => { const b = document.createElement('button'); b.className = 'pill' + (i === subD ? ' or' : ''); b.textContent = n; b.addEventListener('click', () => { subD = i; E.scene.remove(S.g); S = buildSub(); E.scene.add(S.g); box.querySelectorAll('button').forEach((x, k) => x.classList.toggle('or', k === i)); }); box.appendChild(b); });
    $('bPlonger').addEventListener('click', () => start(false)); $('bBalade').addEventListener('click', () => start(true));
    $('bRejouer').addEventListener('click', () => start(false)); $('bLibre').addEventListener('click', () => start(true));
    $('bCarnet').addEventListener('click', () => carnet(true)); $('bFermer').addEventListener('click', () => carnet(false));
    $('bFinir').addEventListener('click', () => finish()); $('bTerminer').addEventListener('click', () => finish());
  }
  function carnet(open) {
    if (state !== 'plongee') return; const c = $('carnet'); c.hidden = !open; $('hud').classList.toggle('pause', open); if (!open) return;
    $('liste').innerHTML = Object.keys(FICHES).map((k) => (Sc.vus[k] ? `<div>${Sc.photos[k] ? `<img src="${Sc.photos[k]}" alt="">` : ''}<p><b>${FICHES[k][0]}</b>${FICHES[k][1] ? '<i>' + FICHES[k][1] + '</i>' : ''}${FICHES[k][2]}</p></div>` : `<div class="non"><s>?</s><p>${INDICES[k]}</p></div>`)).join('');
  }
  function start(libre) {
    butN = -1;
    Son.start(); if (Son.ctx && Son.ctx.state === 'suspended') Son.ctx.resume();
    Object.assign(Sc, { vus: {}, prog: {}, eclats: 0, pts: 0, prof: 0, air: DUREE, libre, nvus: 0, kraken: false, photos: {}, bonus: 0, surfT: 0, alerte: false, bipS: 99, fini: 0, plonge: false, dit: false, coeurT: 0 }); Ph.on = false; Ph.lum.k = 0; Ph.w = 0; $('hud').classList.remove('photo'); $('fiche').hidden = true; ficheT = 0;
    for (const e of G.eclats) { e.pris = false; e.m.visible = true; e.x = e.x0; e.y = e.y0; e.z = e.z0; e.m.position.set(e.x, e.y, e.z); }
    const M = AB.MAP; P.pos.set(M.start[0], -0.15, M.start[2]); P.vel.set(0, 0, 0); P.yaw = 0.06; P.yawV = 0; P.pitch = 0; cam.pos.set(-1, 2.6, -11); cam.look.set(0, 2.4, 6); P.lampAuto = true; lampe(false); P.turboOn = false; P.vs = 0; $('bTurbo').classList.remove('on'); ballast(0);
    $('titre').hidden = true; $('fin').hidden = true; $('carnet').hidden = true; $('hud').hidden = false; $('temps').hidden = libre; $('bTerminer').hidden = !libre; In.cy = In.cp = 0; state = 'plongee';
    toast('Le village, et sa guirlande tombée à la mer… Garde ce que tu vois bien en face : la photo se prend toute seule.', 6);
    if (window.parent !== window) try { window.parent.postMessage({ type: '30years:start', game: ID }, '*'); } catch (e) { /* hors du site */ }
  }
  function total() { return Sc.pts + Math.round(Sc.prof) * 2 + (Sc.bonus || 0); }
  // `bonus` : on est remonté de soi-même, ou on a tout trouvé ; l'air qui reste compte
  function finish(bonus) {
    if (state !== 'plongee') return; state = 'fin'; Ph.on = false; Ph.w = 0; Ph.lum.k = 0; $('hud').classList.remove('photo'); Sc.bonus = bonus === true && !Sc.libre ? Math.round(Sc.air) * PTS_AIR : 0; $('hud').hidden = true; $('hud').classList.remove('pause'); $('carnet').hidden = true;
    const obs = Object.keys(Sc.vus).reduce((s, k) => s + FICHES[k][3], 0), ec = Sc.pts - obs, pr = Math.round(Sc.prof) * 2;
    $('finTitre').textContent = Sc.nvus >= NB && Sc.eclats >= 12 ? 'Tout vu, tout rapporté !' : Sc.libre ? 'Fin de la balade' : Sc.air <= 0 ? 'Plus d’air : on t’a remonté' : 'Retour à la surface';
    const reste = Object.keys(FICHES).filter((k) => !Sc.vus[k]);
    $('finPhotos').innerHTML = Object.keys(FICHES).filter((k) => Sc.vus[k]).map((k, i) => `<figure style="--r:${((i * 37) % 7) - 3}deg">${Sc.photos[k] ? `<img src="${Sc.photos[k]}" alt="">` : '<s></s>'}<figcaption>${FICHES[k][0]}</figcaption></figure>`).join('') + reste.map(() => '<figure class="non"><s>?</s><figcaption>…</figcaption></figure>').join('');
    $('finReste').textContent = reste.length ? 'Pour la prochaine fois : ' + INDICES[reste.includes('pieuvre') && Sc.vus.carillon ? 'pieuvre' : reste[0]].replace(/^./, (c) => c.toLowerCase()) : Sc.eclats < 12 ? `Il reste ${12 - Sc.eclats} éclat${Sc.eclats < 11 ? 's' : ''} au fond : le sonar les montre.` : 'Il ne reste plus rien à découvrir ici. Bravo !';
    $('finTable').innerHTML = `<tr><td>Photos</td><td>${Sc.nvus}/${NB}</td><td>${obs}</td></tr><tr><td>Éclats rapportés</td><td>${Sc.eclats}/12</td><td>${ec}</td></tr><tr><td>Profondeur atteinte</td><td>${Math.round(Sc.prof)} m</td><td>${pr}</td></tr>${Sc.libre ? '' : `<tr><td>Air restant</td><td>${Sc.bonus ? Math.round(Sc.air) + ' s' : '–'}</td><td>${Sc.bonus}</td></tr>`}<tr class="tot"><td>Score</td><td></td><td>${total()}</td></tr>`;
    $('fin').hidden = false;
    if (!Sc.libre && window.parent !== window) try { window.parent.postMessage({ type: '30years:score', game: ID, score: total() }, '*'); } catch (e) { /* hors du site ; la balade libre ne compte pas */ }
  }

  /* ---------- la photo : observer quelque chose, c'est le photographier ----------
     Au déclic, la caméra passe devant le sous-marin et cadre l'animal, le temps ralentit, une lumière l'éclaire s'il fait noir ;
     l'image prise à cet instant va sur la fiche et dans le carnet. */
  const Ph = { on: false, t: 0, D: 2.1, w: 0, rot: 0, dy: 0, id: '', g: null, C: new T.Vector3(), L: new T.Vector3(), o: { ref: new T.Vector3(), p: new T.Vector3() }, u: new T.Vector3(), c: new T.Vector3(), fov: 40, prise: false, lum: null }, vH = new T.Vector3(0, 1, 0);
  // le voit-on vraiment ? à l'écran, pas derrière le sous-marin, ni derrière le relief ou un iceberg (`tgt.p` : où il est)
  const taille = (id, o) => TAILLE[id] * (id === 'meduse' ? o.k || 1 : 1);
  function voit(id) {
    const c = E.camera, s = taille(id, tgt), a = pr1.copy(tgt.p).project(c); if (a.z > 1 || Math.abs(a.x) > 0.84 || Math.abs(a.y) > 0.84) return false; if (id === 'surface') return true; if (P.surf) return false;
    const dc = tgt.p.distanceTo(c.position), h = Math.tan(c.fov * Math.PI / 360), b = pr2.copy(P.pos).project(c), rs = 1.35 / (P.pos.distanceTo(c.position) * h), rt = s / (dc * h);
    if (Math.hypot((a.x - b.x) * c.aspect, a.y - b.y) + rt * 0.55 < rs) return false;
    return libre(c.position, tgt.p, s, id);
  }
  // rien entre deux points : ni relief, ni iceberg (on s'arrête à `s` mètres du second)
  function libre(a, b, s, id) {
    const n = 10, end = Math.max(0.2, 1 - s / a.distanceTo(b)); for (let i = 0; i <= n; i++) { pr2.copy(a).lerp(b, (i / n) * end); if (pr2.y < AB.groundY(pr2.x, pr2.z) - 0.6) return false; for (const q of W.bergs) if (pr2.y > q.bottom * 0.8 && Math.hypot(pr2.x - q.x, pr2.z - q.z) < q.r * 0.75) return false; for (const r of G.rocks) if (Math.abs(pr2.x - r.x) < r.r && Math.abs(pr2.z - r.z) < r.r && Math.abs(pr2.y - r.y) < r.r) return false; if (i < n) for (const q of MV.piers) if (Math.abs(pr2.x - q.x) < q.r && Math.abs(pr2.z - q.z) < q.r && Math.abs(pr2.y - q.y) < q.r * 1.6) return false;
      if (id !== 'carillon') for (const q of MV.bells) if (Math.hypot(pr2.x - q.x, pr2.y - q.y - q.H * 0.1, pr2.z - q.z) < q.H * 0.36) return false; }      // une cloche et son arche
    return true;
  }
  // ce qui gâche un cadrage (0 : rien) : le sous-marin trop près ou dans le champ, la caméra dans un iceberg, quelque chose devant le sujet
  function gene(id) {
    const C = Ph.C, ds = C.distanceTo(P.pos), demi = Math.atan(Math.tan(Ph.fov * Math.PI / 360) * Math.min(4 / 3, E.camera.aspect)); let m = ds < 6 ? 4 : 0;
    const ang = pr1.copy(Ph.L).sub(C).angleTo(pr2.copy(P.pos).sub(C)), bord = demi + Math.atan(2.4 / ds); if (ds < 40 && ang < bord) m += (1 - ang / bord) * (ds < C.distanceTo(Ph.L) ? 4 : 1.5) + (ds < 13 ? 0.6 : 0);      // devant le sujet, c'est pire qu'au bord
    for (const q of W.bergs) if (C.y > q.bottom - 1 && Math.hypot(C.x - q.x, C.z - q.z) < q.r + 1.5) m += 4;
    return libre(C, Ph.o.p, taille(id, Ph.o) * 0.6, id) ? m : m + 3;
  }
  function photo(g) {
    Object.assign(Ph, { on: true, t: 0, w: 0, id: g.id, g, prise: false, dy: innerHeight > innerWidth ? 0.4 : 0 }); Ph.o.ref.copy(tgt.p); Ph.o.p.copy(tgt.p); Ph.u.copy(P.pos).sub(tgt.p); if (Ph.u.lengthSq() < 0.01) Ph.u.set(0, 0, -1);
    // de quel côté se mettre : un grand animal se prend de profil, un peu de l'avant ; si le sous-marin est trop près, on s'écarte de lui ; sinon tout droit
    const a0 = Math.atan2(Ph.u.x, Ph.u.z), d0 = Ph.u.length(), ess = []; let an = null, bd = 1e9; for (const a of FA.animals) if (a.nom === g.id) { const d = a.piv.position.distanceTo(tgt.p); if (d < bd) { bd = d; an = a; } }
    if (g.id === 'carillon') { let c = MV.bells[0]; for (const q of MV.bells) if (pr1.set(q.x, q.y, q.z).distanceTo(tgt.p) < pr2.set(c.x, c.y, c.z).distanceTo(tgt.p)) c = q; const q = Math.cos(a0 - c.ry) >= 0 ? 0 : Math.PI; for (const e of [0.3, -0.3, 0.6, -0.6, Math.PI + 0.3, Math.PI - 0.3]) ess.push(c.ry + q + e - a0); }      // la cloche se prend de face, dans son arche
    if (g.id === 'squelette') { const h = G.bones.rotation.y, q = Math.cos(a0 - h) >= 0 ? 0 : Math.PI; ess.push(h + q + 0.3 - a0, h + q - 0.3 - a0, h + Math.PI - q - a0); }      // couché : on le prend par le travers
    if (an) { pr1.set(0, 0, 1).applyQuaternion(an.piv.quaternion); const h = Math.atan2(pr1.x, pr1.z), cote = Math.sin(a0 - h) >= 0 ? 1 : -1; ess.push(h + cote * 1.12 - a0, h - cote * 1.12 - a0, h + cote * 1.75 - a0, h - cote * 1.75 - a0, h + cote * 0.5 - a0); }
    if (d0 < taille(g.id, tgt) * 2.1 + 5) ess.push(0.95, -0.95); ess.push(0, 0.95, -0.95, 1.5, -1.5, 2.1, -2.1, 2.8); if (g.id === 'pieuvre' || g.id === 'surface') ess.length = 0;
    let mieux = 0, mp = 1e9; for (const r of ess) { Ph.rot = r; cadre(0); const m = gene(g.id); if (m < mp) { mp = m; mieux = r; } if (!m) break; } Ph.rot = mieux;
    $('hud').classList.add('photo'); $('scan').hidden = true; Son.declic(); cadre(0);
  }
  // où se met la caméra, ce qu'elle regarde, sa focale
  function cadre(dt) {
    Ph.g.get(Ph.o); const id = Ph.id, s = taille(id, Ph.o), T0 = Ph.o.p, asp = Math.min(1, E.camera.aspect * 0.95); Ph.o.ref.copy(T0); let D;
    if (id === 'pieuvre') {      // l'œil le plus proche, un peu de trois quarts, avec le front et les bras
      FA.oct.ab.blink = 0; FA.oct.ab.next = Math.max(FA.oct.ab.next, time + 2);      // il ne cligne pas pendant la photo
      let bd = 1e9; for (const e of FA.oct.ab.eyes) { e.g.getWorldPosition(pr1); const d = pr1.distanceTo(P.pos); if (d < bd) { bd = d; Ph.L.copy(pr1); pr2.set(0, 0, 1).applyQuaternion(e.g.getWorldQuaternion(qv4)); } }
      pr1.set(0, 0, 1).applyQuaternion(FA.oct.getWorldQuaternion(qv4)); Ph.u.copy(pr2).addScaledVector(pr1, 0.75).setY(0.10).normalize(); D = 40; Ph.C.copy(Ph.L).addScaledVector(Ph.u, D);
    } else if (id === 'surface') { Ph.L.copy(T0).setY(T0.y * 0.62); Ph.u.copy(T0).sub(P.pos).setY(0).normalize(); D = P.pos.distanceTo(T0); Ph.C.copy(P.pos).addScaledVector(Ph.u, 24); Ph.C.y = 3; }
    else {
      const d = T0.distanceTo(P.pos); Ph.u.copy(P.pos).sub(T0); Ph.u.y = AB.clamp(Ph.u.y, -0.35 * d, (id === 'squelette' ? 0.7 : 0.35) * d); if (id === 'carillon') Ph.u.y = -0.28 * d; Ph.u.normalize().applyAxisAngle(vH, Ph.rot);
      D = Math.max(s * 2.1, Math.min(d - 4.2, s * (Ph.rot ? 2.6 : 4.5))); Ph.L.copy(T0); Ph.C.copy(T0).addScaledVector(Ph.u, D);
    }
    if (id !== 'surface') { Ph.C.y = Math.min(Ph.C.y, -1 - W.iceDraft(Ph.C.x, Ph.C.z)); Ph.C.y = Math.max(Ph.C.y, AB.groundY(Ph.C.x, Ph.C.z) + 1.6); const ds = Ph.C.distanceTo(P.pos); if (ds < 5.5) Ph.C.y += 6.5 - ds; }      // jamais dans le sous-marin
    Ph.fov = AB.clamp(2 * Math.atan((s * 1.15) / (Ph.C.distanceTo(Ph.L) * asp)) * 57.3, 20, innerHeight > innerWidth ? 78 : 62);
    if (Ph.dy) Ph.L.y -= Math.tan(Ph.fov * Math.PI / 360) * Ph.C.distanceTo(Ph.L) * Ph.dy;      // écran debout : le sujet monte, la fiche est dessous
    // la lumière de la photo : à côté de la caméra, seulement là où le jour ne vient plus
    const nuit = AB.smooth(18, 75, -Ph.C.y), dl = Ph.C.distanceTo(Ph.L); Ph.lum.p.copy(Ph.C).addScaledVector(vH, dl * 0.28).addScaledVector(pr1.crossVectors(Ph.u, vH).normalize(), dl * 0.35);
    const f = 1.5 * dl * dl * nuit * (ECLAIRAGE[id] || 1); Ph.lum.c = [0.86 * f, 0.97 * f, 1.0 * f]; Ph.lum.r = dl * 2.6; Ph.lum.src = Math.max(2, dl * 0.12);
  }
  const qv4 = new T.Quaternion();
  function majPhoto(dt) {
    Ph.t += dt; const a = AB.smooth(0, 0.5, Ph.t), b = 1 - AB.smooth(Ph.D - 0.55, Ph.D, Ph.t); Ph.w = Math.min(a, b); Ph.lum.k = Ph.w; if (Ph.t < Ph.D) cadre(dt); else { Ph.on = false; Ph.w = 0; Ph.lum.k = 0; $('hud').classList.remove('photo'); }
  }
  // juste après le rendu : on garde l'image (au format 4/3), puis la fiche apparaît
  const cvPh = document.createElement('canvas'); cvPh.width = 480; cvPh.height = 360;
  function prendre() {
    Ph.prise = true; const c = $('c'), r = 4 / 3, w = Math.min(c.width, c.height * r), h = w / r; let url = '';
    try { const g = cvPh.getContext('2d'); g.drawImage(c, (c.width - w) / 2, Math.max(0, (c.height * (1 - Ph.dy) - h) / 2), w, h, 0, 0, 480, 360); url = cvPh.toDataURL('image/jpeg', 0.84); } catch (e) { /* pas d'image : la fiche reste en texte */ }
    Sc.photos[Ph.id] = url; const F = FICHES[Ph.id], fl = $('flash'); fl.classList.remove('on'); void fl.offsetWidth; fl.classList.add('on');
    $('fiche').innerHTML = `${url ? `<img src="${url}" alt="">` : ''}<div><b>${F[0]}</b>${F[1] ? '<em>' + F[1] + '</em>' : ''}<span>${F[2]}</span><u>+${F[3]} points · ${Sc.nvus}/${NB}</u></div>`; $('fiche').hidden = false; ficheT = time + 6.5;
  }

  /* ---------- une image du jeu ---------- */
  // un choc : la caméra tremble, la coque résonne
  function choc(v) { P.shake = Math.min(1, (P.shake || 0) + v); if (v > 0.12 && time - (P.lastChoc || -9) > 0.35) { P.lastChoc = time; Son.tone(95, 42, 0.22, Math.min(0.3, 0.1 + v * 0.3), 'triangle'); } }
  function tick(dt, draw) {
    if (Ph.on) { majPhoto(dt); dt *= 1 - 0.85 * Ph.w; }      // la photo ralentit le monde (et l'air)
    time += dt; const t = time, M = AB.MAP;
    AB.U.uTime.value = t; E.scene.fog.density = t;
    const play = state === 'plongee' && $('carnet').hidden, titre = state === 'titre';
    // commandes -> poussée
    const K = In.keys; In.ax = (K.g ? 1 : 0) - (K.d ? 1 : 0) - In.jx; In.az = (K.av ? 1 : 0) - (K.ar ? 1 : 0) - In.jy; In.ay = (K.h ? 1 : 0) - (K.b ? 1 : 0);
    if (!play) In.ax = In.az = In.ay = 0;
    const turbo = K.t || P.turboOn ? 1.75 : 1;
    P.yawV += (AB.clamp(In.ax, -1, 1) * 1.35 - P.yawV) * Math.min(1, dt * 5); P.yaw += P.yawV * dt;
    f.set(Math.sin(P.yaw), 0, Math.cos(P.yaw));
    P.vel.addScaledVector(f, AB.clamp(In.az, -0.6, 1) * 9.5 * turbo * dt);
    // la plongée : à la main (monter / descendre), ou par les ballasts qui tiennent la coulée ou la remontée tout seuls, turbo compris
    if (In.ay > 0.1 && P.ball < 0) ballast(0); if (In.ay < -0.1 && P.ball > 0) ballast(0);
    if (P.ball && play) P.vel.y += (P.ball * 5.4 * turbo - P.vel.y) * Math.min(1, dt * 1.7);
    P.vel.y += AB.clamp(In.ay, -1, 1) * 7.5 * turbo * dt;
    P.vel.multiplyScalar(Math.exp(-0.95 * dt));
    if (titre) { P.vel.set(0, 0, 0); P.pos.y = -9 + Math.sin(t * 0.6) * 0.4; P.yaw = 0.5 + Math.sin(t * 0.1) * 0.4; }
    P.pos.addScaledVector(P.vel, dt);
    const v0 = P.vel.length();
    // obstacles : le fond
    const gy = AB.groundY(P.pos.x, P.pos.z) + 1.7;
    if (P.pos.y < gy) { if (P.vel.y < -2) choc(-P.vel.y / 12); P.pos.y = gy; if (P.vel.y < 0) P.vel.y *= -0.25; if (P.ball < 0) {      // en coulée, on glisse le long de la pente ; on ne se pose que sur du plat
        const gx = (AB.groundY(P.pos.x + 3, P.pos.z) - AB.groundY(P.pos.x - 3, P.pos.z)) / 6, gz = (AB.groundY(P.pos.x, P.pos.z + 3) - AB.groundY(P.pos.x, P.pos.z - 3)) / 6, sl = Math.hypot(gx, gz);
        if (sl > 0.13) { const k = Math.min(1, sl * 1.6) * 15 * turbo * dt; P.vel.x -= (gx / sl) * k; P.vel.z -= (gz / sl) * k; P.plat = 0; }
        else if ((P.plat = (P.plat || 0) + dt) > 0.35) { P.plat = 0; ballast(0); if (play) toast('Posé sur le fond.', 2); }
      } }
    // la glace : un mur quand on navigue en surface, un plafond quand on est dessous
    if (P.pos.y > -0.7) { const fl = W.floeAt(P.pos.x, P.pos.z); if (fl) { const dx = P.pos.x - fl.x, dz = P.pos.z - fl.z, d = Math.hypot(dx, dz) || 1; P.pos.x = fl.x + (dx / d) * (fl.r + 0.3); P.pos.z = fl.z + (dz / d) * (fl.r + 0.3); if (v0 > 2) choc(v0 / 14); P.vel.multiplyScalar(0.5); } }
    const dra = W.iceDraft(P.pos.x, P.pos.z), top = dra > 0 ? -1.6 - dra : -0.15 + Math.sin(t * 1.3) * 0.06;
    if (P.pos.y > top) {
      if (dra > 0 && P.vel.y > 2) choc(P.vel.y / 12); P.pos.y = top; if (P.vel.y > 0) P.vel.y *= dra > 0 ? -0.2 : 0;
      if (P.ball > 0) { ballast(0); if (play && dra > 0) toast('La glace est juste au-dessus : cherche de l’eau libre pour faire surface.', 3.5); }
    }
    // icebergs, rochers, cheminées, cloches, grands animaux, Kraken : on bute, on ne traverse pas
    const push = (x, z, r, cond) => { const dx = P.pos.x - x, dz = P.pos.z - z, d = Math.hypot(dx, dz); if (d < r && cond) { const k = (r - d) / (d || 1); P.pos.x += dx * k; P.pos.z += dz * k; if (v0 > 2.5) choc(v0 / 16); P.vel.multiplyScalar(0.9); } };
    const boule = (c, r, force) => { const d = c.distanceTo(P.pos); if (d < r) { tmp2.copy(P.pos).sub(c).normalize(); P.pos.copy(c).addScaledVector(tmp2, r); if (v0 > 2.5) choc(force || v0 / 16); P.vel.multiplyScalar(0.92); return true; } return false; };
    for (const b of W.bergs) push(b.x, b.z, b.r * (1 - AB.clamp((-P.pos.y) / (-b.bottom), 0, 1) * 0.6) + 1.5, P.pos.y > b.bottom);
    for (const r of G.rocks) boule(tmp.set(r.x, r.y, r.z), r.r + 1.4);
    for (const v of G.vents) push(v.x, v.z, v.r + 1.5, P.pos.y < v.y + 1);
    for (const b of MV.bells) boule(tmp.set(b.x, b.y + b.H * 0.14, b.z), b.H * 0.22 + 1.0, 0.25);
    for (const q of MV.piers) boule(tmp.set(q.x, q.y, q.z), q.r + 1.2);
    for (const a of FA.animals) { if (a.piv.position.distanceTo(P.pos) > a.L) continue; qv.set(0, 0, 1).applyQuaternion(a.piv.quaternion); for (let k = -1; k <= 1; k++) boule(tmp.copy(a.piv.position).addScaledVector(qv, k * a.L * 0.3), a.L * (k ? 0.085 : 0.125) + 1.2, 0.18); }
    boule(FA.oct.localToWorld(tmp.set(0, 6, -5)), 25);
    const dr = Math.hypot(P.pos.x - M.cx, P.pos.z - M.cz); if (dr > M.R) { const k = (dr - M.R) * 0.4 * dt; P.vel.x -= ((P.pos.x - M.cx) / dr) * k * 20; P.vel.z -= ((P.pos.z - M.cz) / dr) * k * 20; if (play && t > toastT) toast('Le courant devient trop fort par ici : demi-tour.', 3); }
    const depth = -P.pos.y, speed = P.vel.length();
    // le sous-marin : il pique du nez en coulée, se cabre en remontée, s'incline dans les virages
    const fwdV = P.vel.x * f.x + P.vel.z * f.z; P.pitch += (AB.clamp(Math.atan2(P.vel.y, Math.max(4, Math.abs(fwdV))) * 0.8, -0.6, 0.6) - P.pitch) * Math.min(1, dt * 3); P.roll += (-P.yawV * 0.28 - P.roll) * Math.min(1, dt * 3);
    S.g.position.copy(P.pos); S.g.rotation.set(-P.pitch, P.yaw, P.roll, 'YXZ');
    for (let i = 0; i < S.props.length; i++) S.props[i].rotation.z += dt * (6 + speed * 5) * (i === 1 ? -1 : 1);
    S.feu.visible = Math.sin(t * 4) > 0;
    if (S.tete) S.tete.rotation.y = AB.clamp(P.yawV * 0.6, -0.7, 0.7) + Math.sin(t * 0.7) * 0.08;
    if (play) {
      if (speed > 2.5 && Math.random() < dt * speed * 1.4) { tmp.copy(P.pos).addScaledVector(f, -2.9); bulles(tmp.x, tmp.y, tmp.z, 1, 0.9); }
      if (P.ball < 0 && Math.random() < dt * 16) bulles(P.pos.x, P.pos.y + 1.1, P.pos.z, 1, 1.6);
    }
    majBulles(dt, t);
    // phares : ils s'allument seuls une fois quand le jour s'éteint ; éteints, il ne reste presque rien
    if (play && P.lampAuto && depth > 30 && !P.lamp) { lampe(true); P.lampAuto = false; toast('Il fait sombre ici : phares allumés. (L, ou le bouton Phares, pour les éteindre.)', 5); }
    const dark = AB.smooth(6, 80, depth), lk = P.lamp ? 1 : 0;
    for (const s of S.spots) s.intensity = lk * (2.2 + 2.6 * dark); E.spots = S.spots;
    for (const l of S.lens) l.material.color.setRGB(0.1 + lk * 3.0, 0.1 + lk * 3.3, 0.1 + lk * 3.6);
    S.coneMat.uniforms.uK.value = 0;        // les faisceaux sont maintenant calculés dans l'eau elle-même (a1-moteur.js)
    S.self.intensity = (0.03 + 0.07 * lk) + (0.12 + 0.68 * lk) * dark;
    if (S.trait) { const k = lk ? 1 : 0.22; S.trait.color.setRGB(0.25 * k, 1.9 * k, 2.1 * k); }
    if (S.envMats) { const ek = AB.U.uDay.value * Math.exp(-depth / 38) * 1.7 + 0.03 + 0.05 * lk; for (const m of S.envMats) m.envMapIntensity = m.userData.e0 * ek; }       // les reflets suivent la lumière du jour qui reste
    S.g.updateMatrixWorld(true);
    if (AB.cabLum) { AB.cabLum.k = S.cabA ? 1 : 0; if (S.cabA) S.cabA.getWorldPosition(AB.cabLum.p); }       // la lampe du poste suit le sous-marin
    AB.U.uLampPos.value.copy(S.spots[0].position).setX(0).applyMatrix4(S.g.matrixWorld); AB.U.uLampDir.value.set(0, -0.1, 1).transformDirection(S.g.matrixWorld); AB.U.uLampOn.value = lk;
    // la caméra : derrière le sous-marin ; en coulée elle passe au-dessus et regarde vers le fond, en remontée dessous, vers la surface
    P.vs += (AB.clamp(P.vel.y / 6, -1, 1) - P.vs) * Math.min(1, dt * 2.2);
    if (!In.drag) { In.cy *= Math.exp(-dt * 1.6); In.cp *= Math.exp(-dt * 1.6); }
    const cyaw = P.yaw + In.cy + (titre ? 2.55 : 0), cpit = (titre ? 0.05 : 0.20 - P.vs * (P.vs < 0 ? 0.55 : 0.42)) + In.cp;
    const dist = titre ? 8 : (innerHeight > innerWidth ? 12.5 : 10.5) + Math.abs(P.vs) * 2.5;
    tmp.set(-Math.sin(cyaw) * Math.cos(cpit) * dist, Math.sin(cpit) * dist + 0.9, -Math.cos(cyaw) * Math.cos(cpit) * dist).add(P.pos);
    P.surf = P.pos.y > -1.2 && W.iceDraft(tmp.x, tmp.z) === 0;       // en surface, la caméra sort de l'eau
    if (P.surf) tmp.y = Math.max(tmp.y, 1.9); else tmp.y = Math.min(tmp.y, -0.9 - W.iceDraft(tmp.x, tmp.z));
    tmp.y = Math.max(tmp.y, AB.groundY(tmp.x, tmp.z) + 1.1);
    if (P.shake > 0.01) { tmp.x += (Math.random() - 0.5) * P.shake * 0.6; tmp.y += (Math.random() - 0.5) * P.shake * 0.6; P.shake *= Math.exp(-dt * 6); }
    cam.pos.lerp(tmp, titre ? 1 : 1 - Math.exp(-dt * 6)); E.camera.position.copy(cam.pos);
    tmp.copy(P.pos).addScaledVector(f, titre ? 0.4 : 5.5 * Math.cos(In.cy)).add(tmp2.set(0, (titre ? 0.1 : 2.6 + P.vs * 7) - In.cp * 3, 0)); cam.look.lerp(tmp, titre ? 1 : 1 - Math.exp(-dt * 8)); E.camera.lookAt(cam.look);
    E.camera.rotation.z -= P.yawV * 0.045;                                                    // elle penche un peu dans les virages
    const fovT = (innerHeight > innerWidth ? 74 : 58) + (turbo > 1 && speed > 7 ? 8 : 0) + Math.abs(P.vs) * 5;      // l'image s'élargit avec la vitesse
    P.fov += (fovT - P.fov) * Math.min(1, dt * 3);
    if (Ph.w > 0) { E.camera.position.lerp(Ph.C, Ph.w); E.camera.position.y += Math.sin(Ph.w * Math.PI) * (P.surf ? 0.4 : 1.4); E.camera.lookAt(tmp.copy(cam.look).lerp(Ph.L, Ph.w)); }
    const fv = Ph.w > 0 ? AB.lerp(P.fov, Ph.fov, Ph.w) : P.fov; if (Math.abs(fv - E.camera.fov) > 0.02) { E.camera.fov = fv; E.camera.updateProjectionMatrix(); }
    // l'œil s'habitue au noir, mais pas tout à fait
    const cd = -cam.pos.y; E.exposure = 1.2 + 0.55 * AB.smooth(25, 140, cd); E.bloom = 0.75 + 0.3 * AB.smooth(30, 140, cd); E.dark = AB.smooth(40, 150, cd);
    W.update(dt, cam.pos); G.update(dt, t, P.pos); FA.update(dt, t, P.pos);
    const rung = MV.update(dt, t, P.pos); if (rung && play) Son.cloche(rung.H);
    if (play && FA.eyeOpen > 0.12 && !Sc.kraken) { Sc.kraken = true; toast('Quelque chose, tout en bas, vient d’ouvrir un œil.', 6); Son.tone(46, 28, 3.8, 0.24, 'sawtooth'); }
    if (play) rules(dt, t, depth, speed);
    if (t > toastT) $('toast').classList.remove('on'); if (ficheT && t > ficheT) { $('fiche').hidden = true; ficheT = 0; }
    Son.tick(depth, speed);
    if (draw) { majSonar(); E.render(); if (Ph.on && !Ph.prise && Ph.t > 1.0) prendre(); }
  }

  /* ---------- les règles : observer, ramasser, compter ---------- */
  let chantT = 0, obsT = 0, butN = -1;
  // le but, toujours affiché : une étape à la fois, jusqu'au Kraken, puis la remontée ; pas le cachalot, qui voyage et que la flèche ne montre que de près (l'affichage seul, aucun point en plus)
  const BUTS = [['Plonge sous la banquise', () => Sc.plonge], ['Photographie le carillon englouti', () => Sc.vus.carillon], ['Trouve le grand squelette', () => Sc.vus.squelette], ['Photographie le Kraken, tout au fond', () => Sc.vus.pieuvre], ['Explore encore, et garde de l’air pour remonter', () => false]];
  function but() {
    const b = $('but'); b.hidden = !!Sc.libre; if (Sc.libre) return; let n = BUTS.length - 1; while (n > 0 && !BUTS[n - 1][1]()) n--;      // la dernière étape franchie compte, même si une autre a été sautée ; l'air manque : on remonte
    if (Sc.alerte) n = BUTS.length; if (n === butN) return; const plus = butN >= 0 && n > butN; butN = n; b.classList.toggle('vite', !!Sc.alerte); b.children[0].textContent = Sc.alerte ? 'L’air s’épuise' : `But ${n + 1} sur ${BUTS.length}`; b.children[1].textContent = Sc.alerte ? 'Remonte vite à la surface !' : BUTS[n][0]; b.children[2].innerHTML = BUTS.map((x, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
    b.classList.remove('fait'); if (plus) { void b.offsetWidth; b.classList.add('fait'); }
  }
  function rules(dt, t, depth, speed) {
    if (depth > Sc.prof) Sc.prof = depth;
    but();
    if (!Sc.libre && Sc.plonge) {      // l'air ne compte qu'une fois sous l'eau
      Sc.air -= dt; if (Sc.air <= 0) { Sc.air = 0; finish(); return; }
      if (Sc.air < 30 && !Sc.alerte) { Sc.alerte = true; Son.alerte(); toast(`Plus que 30 secondes d’air. Remonte (${AB.mobile ? 'Monter' : 'V'}) : chaque seconde qui reste rapporte ${PTS_AIR} points.`, 6); } if (Sc.air > 34) Sc.alerte = false;
      if (Sc.air < 10 && Math.ceil(Sc.air) < Sc.bipS) { Sc.bipS = Math.ceil(Sc.air); Son.bip(); } else if (Sc.air > 12) Sc.bipS = 99;
    }
    // le premier pas : on part de la surface ; ensuite, y revenir termine la plongée
    if (!Sc.plonge && depth > 3) { Sc.plonge = true; toast('Suis la guirlande : sa lueur court vers le bas.', 5); }
    if (!Sc.plonge && !Ph.on && Sc.vus.surface && !Sc.dit) { Sc.dit = true; toast(AB.mobile ? 'Appuie sur « Couler » pour plonger.' : 'X pour plonger.', 30); }
    if (Sc.plonge && Sc.prof > 60 && depth < 1 && !Ph.on && !Sc.libre) { Sc.surfT += dt; const lim = Sc.vus.surface ? 4 : 12, n = Math.ceil(lim - Sc.surfT); if (n !== Sc.surfN) { Sc.surfN = n; if (n > 0) toast(`${Sc.vus.surface ? '' : 'Tourne-toi vers le village ! '}En surface : la plongée se termine dans ${n}… Replonge pour continuer.`, 1.6); } if (Sc.surfT > lim) { finish(true); return; } } else { Sc.surfT = 0; Sc.surfN = 9; }
    if (Sc.nvus >= NB && Sc.eclats >= 12 && !Ph.on) { Sc.fini += dt; if (Sc.fini > 4.5) { finish(true); return; } }
    if (FA.eveil > 0.05 && t > (Sc.coeurT || 0)) { Sc.coeurT = t + 2.3 - FA.eveil; Son.coeur(FA.eveil); }
    // éclats : à moins de 8 m, ils viennent d'eux-mêmes
    for (const e of G.eclats) if (!e.pris) { const d = e.m.position.distanceTo(P.pos); if (d < 8 && d > 0.1) { const k = Math.min(1, ((8 - d) * 1.6 + speed * 0.9 + 1) * dt / d); e.x += (P.pos.x - e.x) * k; e.y += (P.pos.y - e.y) * k; e.z += (P.pos.z - e.z) * k; e.m.position.x = e.x; e.m.position.z = e.z; } }
    for (const e of G.eclats) if (!e.pris && e.m.position.distanceTo(P.pos) < 3.4) {
      e.pris = true; e.m.visible = false; Sc.eclats++; const pts = 150 + (-e.y0 > 150 ? 50 : 0); Sc.pts += pts; Son.eclat();
      if (!Sc.libre) Sc.air += AIR_ECLAT;                         // chaque éclat redonne un peu d'air : chercher, c'est aussi pouvoir descendre plus bas
      toast(Sc.eclats >= 12 ? 'Le douzième éclat ! Tous sont retrouvés.' : `Éclat ${Sc.eclats}/12 · +${pts}${Sc.libre ? '' : ` · +${AIR_ECLAT} s d’air`}`, 3);
    }
    // observation : la cible la plus proche, à portée et en face
    // (dix fois par seconde : « le voit-on ? » demande de sonder le relief)
    obsT += dt; const sc = $('scan');
    if (!Ph.on && obsT >= 0.1) {
      const do_ = obsT; obsT = 0; let best = null, bd = 1e9;
      for (const g of FA.targets) {
        if (Sc.vus[g.id] || (g.cond && !g.cond())) continue; g.get(tgt); const d = tgt.p.distanceTo(P.pos); if (d > g.r || !voit(g.id)) { Sc.prog[g.id] = Math.max(0, (Sc.prog[g.id] || 0) - do_ * 0.4); continue; }
        if (d / g.r < bd) { bd = d / g.r; best = g; }
      }
      if (best) {
        best.get(tgt); const a = pr1.copy(tgt.p).project(E.camera), p = (Sc.prog[best.id] = (Sc.prog[best.id] || 0) + do_ / 1.3); sc.hidden = false; $('scanArc').style.strokeDashoffset = 264 * (1 - Math.min(1, p));
        sc.style.transform = `translate(${((a.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - a.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%, -46px)`;      // le viseur se pose sur l'animal
        if (p >= 1) { const F = FICHES[best.id]; Sc.vus[best.id] = true; Sc.nvus++; Sc.pts += F[3]; photo(best); if (best.id === 'cachalot') Son.clics(); if (best.id === 'baleine') Son.chant(); }
      } else sc.hidden = true;
    }
    // chants des baleines quand elles sont proches
    if (t > chantT) { chantT = t + 5 + Math.random() * 6; for (const a of FA.animals) if (a.nom === 'baleine' && a.piv.position.distanceTo(P.pos) < 150) { Son.chant(); break; } }
    // affichage (dix fois par seconde)
    if (t - lastHud < 0.1) return; lastHud = t;
    $('prof').firstChild.nodeValue = Math.round(depth); $('zone').textContent = depth < 1 ? 'En surface' : depth < 32 ? 'La lumière' : depth < 105 ? 'Le crépuscule' : 'Les abysses';
    $('jauge').firstElementChild.style.top = Math.min(93, (depth / 320) * 93) + 'px';
    const s = Math.ceil(Sc.air); $('temps').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); $('temps').style.color = s <= 30 ? '#ff8a7a' : '';
    $('ecl').textContent = `✦ ${Sc.eclats}/12`; $('bCarnet').textContent = `Carnet ${Sc.nvus}/${NB}`;
    // le cap : vers la prochaine merveille du fil, puis les éclats, puis ce qu'il reste à voir
    let tx = null, td = 1e9, lab = '✦ éclat';
    const vers = (id) => { const g = FA.targets.find((q) => q.id === id); g.get(tgt); return tgt.p.distanceTo(P.pos); }, vise = (id, d) => { td = d; tx = tmp.copy(tgt.p); lab = ECHO[id]; };
    // quand on remonte (air bas, ballasts en remontée, tout trouvé), la flèche mène au trou le plus proche dans la glace
    const tout = Sc.eclats >= 12 && Sc.nvus >= NB - (Sc.vus.surface ? 0 : 1);
    if (depth > 2 && Sc.plonge && ((!Sc.libre && Sc.air < 30) || P.ball > 0 || tout)) { let b = null, bd = 1e9; for (const h of TROUS) { const d = Math.max(0, Math.hypot(h.x - P.pos.x, h.z - P.pos.z) - h.r * 0.6); if (d < bd) { bd = d; b = h; } } tx = tmp.set(b.x, 0, b.z); td = Math.hypot(bd, depth); lab = 'eau libre'; }
    else if (tout && !Sc.vus.surface) { vise('surface', vers('surface')); }
    if (!tx) for (const id of FIL) if (!Sc.vus[id]) { const d = vers(id); if (id === 'cachalot' && d > 170) continue; vise(id, d); break; }      // le cachalot voyage : seulement s'il est par là
    if (!tx) for (const e of G.eclats) if (!e.pris) { const d = e.m.position.distanceTo(P.pos); if (d < td) { td = d; tx = e.m.position; } }
    if (!tx) for (const g of FA.targets) if (!Sc.vus[g.id] && g.id !== 'surface') { const d = vers(g.id); if (d < td) vise(g.id, d); }
    if (tx) { const a = Math.atan2(tx.x - P.pos.x, tx.z - P.pos.z) - P.yaw, dy = tx.y - P.pos.y; $('fleche').style.transform = `rotate(${-a}rad)`; $('capTxt').textContent = `${lab} · ${Math.round(td)} m ${dy > 6 ? '▲' : dy < -6 ? '▼' : ''}`; $('cap').hidden = false; } else $('cap').hidden = true;
  }

  /* ---------- la boucle, et la qualité qui s'ajuste toute seule ---------- */
  let last = 0, slow = 0, fast = 0;
  function loop(now) {
    requestAnimationFrame(loop); if (frozen) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; tick(dt, true);
    // l'ordinateur peine : d'abord on allège la lumière (ombres des phares, flou du lointain, moins de lueurs à la fois), ensuite seulement la définition
    if (dt > 0.03) {
      if (++slow > 50) { slow = 0; if (!E.leger) { E.leger = true; E.soft = 0; AB.LUM.max = Math.min(AB.LUM.max, 8); for (const s of S.spots) s.castShadow = false; } else if (E.scale > 0.5) { E.scale *= 0.85; resize(); } }
    } else slow = Math.max(0, slow - 1);
  }

  window.abysses = {
    state: () => ({ state, pos: P.pos.toArray().map((v) => +v.toFixed(1)), depth: +(-P.pos.y).toFixed(1), yaw: +P.yaw.toFixed(2), lamp: P.lamp, score: total(), vus: Object.keys(Sc.vus), eclats: Sc.eclats, air: +Sc.air.toFixed(1), scale: E && E.scale, prog: Sc.prog }),
    goto(x, y, z, yaw) { P.pos.set(x, y, z); P.vel.set(0, 0, 0); if (yaw !== undefined) P.yaw = yaw; f.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); cam.pos.copy(P.pos).addScaledVector(f, -9).setY(y + 3); cam.look.copy(P.pos); },
    Ph, photo: (id) => { const g = FA.targets.find((x) => x.id === id); g.get(tgt); photo(g); },
    start, finish, lampe, freeze: (b) => (frozen = b), sub: (n) => { subD = n; E.scene.remove(S.g); S = buildSub(); E.scene.add(S.g); }, key: (k, d) => (In.keys[k] = d), look: (y, p) => { In.cy = y; In.cp = p; In.drag = true; },
    step(n, dt) { for (let i = 0; i < n; i++) tick(dt || 1 / 30, i === n - 1); }, get E() { return E; }, get FA() { return FA; }, get MV() { return MV; }, get G() { return G; }, get W() { return W; }, Sc, P,
  };
  setTimeout(boot, 30);
})();
