// La nuit du Golem · le son : bruitages réels, musique d'orchestre qui suit les actes, muet, pause.
// Les fichiers sont dans golem-js/son/ (tous CC0 : VSCO 2 CE, OpenGameArt, Kenney). Un fichier absent = un silence, jamais une erreur.
function GolemSon({ C, cam, T, film }) {
  const DOS = 'golem-js/son/', NOMS = 'pas1 pas2 elan poing pietine grogne coeur glace neige rafale0 rafale saut pose esquive touche froid lancer plouf paillette fagot tombe lanterne table brasier fissure gravure flamme caillou dodo rate lieu fatigue tablee depart patte1 patte2 feu vent m-danger'.split(' ');
  // volumes : ce qui prévient ou récompense passe devant, ce qui revient souvent reste discret
  const VOL = { pas1: 0.62, pas2: 0.62, elan: 0.5, poing: 0.85, pietine: 0.9, grogne: 0.5, coeur: 0.6, glace: 0.45, neige: 0.5, rafale0: 0.55, rafale: 0.6, saut: 0.26, pose: 0.22, esquive: 0.3, touche: 0.7, froid: 0.6, lancer: 0.35, plouf: 0.3, paillette: 0.42, fagot: 0.55, tombe: 0.5, lanterne: 0.55, table: 0.65, brasier: 0.8, fissure: 0.85, gravure: 0.6, flamme: 0.45, caillou: 0.5, dodo: 0.5, rate: 0.5, lieu: 0.4, fatigue: 0.6, tablee: 0.65, depart: 0.55, patte1: 0.12, patte2: 0.12 };
  const MUS = { intro: ['m-reveil', 0.3], acte1: ['m-reveil', 0.42], acte2: ['m-tempete', 0.42], acte3: ['m-coeur', 0.46] };
  const brut = {}, buf = {}, v3 = new T.Vector3(), cle = '30years:golem:muet';
  let AC = null, sortie, bus, musG, duck, muet = false, piste = null, veut = '', feuG, ventG, dangG, marche = 0, px = 0, pz = 0, pied = 0, souffle = 0, phase = '', gele = false;
  try { muet = localStorage.getItem(cle) === '1'; } catch (e) {}
  const charge = (n) => (brut[n] = brut[n] || fetch(DOS + n + '.m4a').then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null));
  const decode = async (n) => { if (buf[n]) return buf[n]; const b = await charge(n); if (!b) return null; try { return (buf[n] = await AC.decodeAudioData(b.slice(0))); } catch (e) { return null; } };
  if (!film) { NOMS.forEach(charge); charge('m-reveil'); }
  function on() {
    if (film) return; if (AC) { if (AC.state === 'suspended' && !gele && !document.hidden) AC.resume(); return; }
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const g = (v, vers) => { const n = AC.createGain(); n.gain.value = v; n.connect(vers); return n; }, lim = AC.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 8; lim.attack.value = 0.004; lim.release.value = 0.2;
    sortie = g(muet ? 0 : 0.9, AC.destination); lim.connect(sortie); bus = g(1, lim); duck = g(1, lim); musG = g(1, duck); feuG = g(0, bus); ventG = g(0, bus); dangG = g(0, duck);
    AC.golem = fetch('golem-js/golem.mp3').then((r) => r.arrayBuffer()).then((b) => AC.decodeAudioData(b)).then((b) => { buf.voix = b; }).catch(() => {});
    NOMS.forEach((n) => decode(n).then((b) => { if (b && n === 'feu') tourne(b, 8, feuG); if (b && n === 'vent') tourne(b, 12, ventG); if (b && n === 'm-danger') tourne(b, 16, dangG); }));
  }
  // une boucle : une demi-seconde de marge avant et après, le raccord ne s'entend pas (même si le navigateur décale le début du fichier)
  function tourne(b, L, vers) { const s = AC.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0.25; s.loopEnd = 0.25 + L; s.connect(vers); s.start(0, 0.25); return s; }
  const LONG = { 'm-reveil': 16 * 4 * 60 / 76, 'm-tempete': 24 * 4 * 60 / 126, 'm-coeur': 16 * 4 * 60 / 66 };
  async function musique(n, vol) {
    if (veut === n) return; veut = n; const vieux = piste, fin = n === 'm-fin'; piste = null;
    if (vieux) { const t = AC.currentTime, d = fin ? 0.6 : 2.2; vieux.g.gain.cancelScheduledValues(t); vieux.g.gain.setValueAtTime(vieux.g.gain.value, t); vieux.g.gain.linearRampToValueAtTime(0, t + d); setTimeout(() => { try { vieux.s.stop(); } catch (e) {} if (veut !== vieux.n) delete buf[vieux.n]; }, d * 1000 + 300); }
    if (!n) return; const b = await decode(n); if (!b || veut !== n) return;
    const g = AC.createGain(), t = AC.currentTime; g.gain.setValueAtTime(fin ? vol : 0.0001, t); if (!fin) g.gain.linearRampToValueAtTime(vol, t + 2.5); g.connect(musG);
    let s; if (fin) { s = AC.createBufferSource(); s.buffer = b; s.connect(g); s.start(); } else s = tourne(b, LONG[n], g); piste = { n, s, g };
  }
  // un bruitage : volume selon la distance, côté selon la place à l'écran
  function joue(n, { v = 1, r = 1, x, z, apres = 0 } = {}) {
    const b = buf[n]; if (!AC || !b || v < 0.02) return; const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.playbackRate.value = r; g.gain.value = (VOL[n] ?? 0.6) * v; s.connect(g);
    if (x !== undefined && AC.createStereoPanner) { v3.set(x, 1, z).applyMatrix4(cam.matrixWorldInverse); const p = AC.createStereoPanner(); p.pan.value = Math.max(-0.7, Math.min(0.7, v3.x / (Math.abs(v3.z) + 5))); g.connect(p); p.connect(bus); } else g.connect(bus);
    s.start(AC.currentTime + apres);
  }
  function baisse(k, d) { const t = AC.currentTime; duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(duck.gain.value, t); duck.gain.linearRampToValueAtTime(k, t + 0.06); duck.gain.linearRampToValueAtTime(1, t + d); }
  function voix(vol, at) { if (!buf.voix) return joue('grogne'); const s = AC.createBufferSource(), g = AC.createGain(), t = AC.currentTime; s.buffer = buf.voix; g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + 3.2); g.gain.linearRampToValueAtTime(0, t + 4.5); s.connect(g); g.connect(bus); s.start(t, at, 4.6); baisse(0.45, 4); }
  const h = () => 0.94 + Math.random() * 0.12, GAMME = [0, 3, 5, 7, 10];   // ré, fa, sol, la, do
  function ev(e, s) {
    if (!AC) return; const pres = e.d === undefined ? 1 : Math.max(0, 1 - e.d / 34), ici = { x: e.x, z: e.z };
    switch (e.type) {
      case 'roar': voix(0.75, e.t > 6 ? 6 : 0); break;
      case 'lieu': if (e.neuf) joue('lieu'); break;
      case 'windup': { const d = Math.hypot(s.g.x - s.p.x, s.g.z - s.p.z); joue('elan', { v: Math.max(0.15, 1 - d / 30), r: e.kind === 'stomp' ? 0.92 : 1.05, x: s.g.x, z: s.g.z }); break; }
      case 'pas': joue(pied++ % 2 ? 'pas1' : 'pas2', { ...ici, v: pres * pres, r: h() }); break;
      case 'fist': joue('poing', { ...ici, v: 0.25 + 0.75 * pres, r: h() }); if (pres > 0.5) baisse(0.6, 1.2); break;
      case 'stomp': case 'genou': joue('pietine', { ...ici, v: 0.3 + 0.7 * pres }); baisse(0.5, 2); break;
      case 'ice': { const d = Math.hypot(e.x - s.p.x, e.z - s.p.z); joue('glace', { ...ici, v: Math.max(0.1, 1 - d / 22), r: h() }); break; }
      case 'jump': joue('saut', { r: h() }); break; case 'land': joue('pose', { r: h() }); break;
      case 'dodge': joue('esquive'); break; case 'hit': joue('touche', { r: h() }); baisse(0.6, 1); break; case 'cold': joue('froid', { apres: 0.25 }); break;
      case 'tas': joue('neige', { ...ici, r: h() }); break;
      case 'pail': { const k = (e.n - 1) % 5; joue('paillette', { r: Math.pow(2, (GAMME[k] - 12) / 12) }); if (e.n === C.PAILLETTES) joue('table', { apres: 0.2 }); break; }
      case 'bois': joue('fagot'); break; case 'grav': joue('gravure'); baisse(0.45, 4.5); break;
      case 'brazLit': joue('brasier'); baisse(0.6, 3); break; case 'souffle': joue('rafale', { v: 1.2, r: 0.9 }); break;
      case 'gustWarn': joue('rafale0'); break; case 'gust': joue('rafale'); break;
      case 'pick': joue('lanterne', { r: [1, 1, 1.122, 1.26][Math.min(3, e.n)] }); break; case 'drop': joue('tombe'); break; case 'place': joue('table'); break;
      case 'peb': joue('caillou', { ...ici, r: h() }); break; case 'plouf': joue('plouf', { ...ici, r: h() }); break; case 'sleep': joue('dodo', ici); break;
      case 'tired': joue('fatigue'); break; case 'flame': joue('flamme'); break; case 'throw': joue('lancer', { r: e.flame ? 0.85 : h() }); if (e.flame) joue('flamme', { v: 0.5, r: 0.84 }); break;
      case 'crackLit': joue('fissure'); baisse(0.5, 3.2); if (s.phase === 'acte3') joue('grogne', { v: 0.6, apres: 0.9 }); break; case 'miss': joue('rate'); break; case 'noflame': joue('rate', { v: 0.5 }); break;
      case 'win': musique('m-fin', 0.8); break; case 'tablee': joue('tablee', { v: 0.5 }); break;
    }
  }
  const vers = (g, v, dt) => { g.gain.value += (v - g.gain.value) * Math.min(1, dt * 3); };
  function image(s, dt, enJeu) {
    if (!AC || gele) return; const p = s.p, m = MUS[s.phase];
    if (!enJeu) return; if (s.phase !== phase) { phase = s.phase; if (phase === 'acte2') { charge('m-coeur'); } if (phase === 'acte1') charge('m-tempete'); if (phase === 'acte3') charge('m-fin'); }
    if (m) musique(m[0], m[1]); else if (s.phase === 'trans1' || s.phase === 'trans2') musique('', 0);
    let fd = 1e9; s.L.braz.forEach((b, i) => { if (s.braz[i].lit) fd = Math.min(fd, Math.hypot(b.x - p.x, b.z - p.z)); });
    vers(feuG, fd < 1e8 ? 0.75 / (1 + fd * 0.3) : 0, dt); vers(ventG, s.phase === 'acte2' ? 0.42 : s.phase === 'fin' ? 0.08 : 0.24, dt);
    const d = Math.hypot(s.g.x - p.x, s.g.z - p.z); vers(dangG, s.phase === 'acte1' || s.phase === 'acte2' ? Math.max(0, Math.min(1, (17 - d) / 9)) * 0.5 : 0, dt);
    // les petits pas de Flocon dans la neige
    const q = Math.hypot(p.x - px, p.z - pz); px = p.x; pz = p.z; if (q < 1 && p.y <= 0) marche += q; if (marche > 1.15) { marche = 0; joue(pied++ % 2 ? 'patte1' : 'patte2', { r: h(), v: 0.8 + Math.random() * 0.4 }); }
    // acte III : deux battements juste quand la fissure devient blanche, pour lancer à l'oreille
    if (s.phase === 'acte3') { const k = s.cracks.i / (C.CRACKS - 1), w0 = (C.WIN0 + C.WIN1) / 2 - (0.30 - 0.08 * k) / 2, b = s.g.breath; if (souffle < w0 && b >= w0 && b - souffle < 0.3) joue('coeur', { v: p.flame ? 1 : 0.45 }); souffle = b; }
  }
  function etat() { if (!AC) return; if (gele || document.hidden) AC.suspend(); else AC.resume(); }
  document.addEventListener('visibilitychange', etat);
  return { on, ev, image, joue, pause(v) { gele = v; etat(); }, depart() { if (!AC) return; phase = ''; souffle = 0; marche = 0; musique('', 0); joue('depart'); },
    get muet() { return muet; }, basculer() { muet = !muet; try { localStorage.setItem(cle, muet ? '1' : '0'); } catch (e) {} if (AC) sortie.gain.setTargetAtTime(muet ? 0 : 0.9, AC.currentTime, 0.05); return muet; },
    get etat() { return { ctx: AC && AC.state, sons: Object.keys(buf).length, musique: piste && piste.n, veut, danger: dangG && +dangG.gain.value.toFixed(2), feu: feuG && +feuG.gain.value.toFixed(2) }; }, get AC() { return AC; }, get sortie() { return sortie; } };
}
