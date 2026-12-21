// La nuit du Golem (porte 24) · la partie, sans aucun dessin : tourne aussi sous Node (robot, calibrage).
// Unités : mètres et secondes. Pas fixe de 1/120 s. Le sol est le plan (x, z) ; le nord (la tablée) est en z négatif.
// Un grand fort rond en cinq lieux : la grande cour au milieu, l'esplanade de la porte au sud, le jardin de glace à l'est,
// la tablée au nord, la forge à l'ouest. Le Golem va lentement de l'un à l'autre. Trois actes : 1. le réveil (trouver 4 fagots sous
// la neige, rallumer les 4 braseros), 2. la tempête (retrouver les 8 lanternes soufflées dans tout le fort et les rapporter à la tablée),
// 3. le cœur (lancer une flamme dans chaque fissure, au moment où il inspire). En bonus : 24 paillettes et 4 gravures.
// Jamais de fin brutale : à zéro de chaleur, Flocon se réchauffe au brasero allumé le plus proche (et perd des points).
(function (root) {
  'use strict';
  const DT = 1 / 120, TAU = Math.PI * 2, Q90 = Math.PI / 2;
  const C = {
    RI: 15, RO: 36, MUR: 0.75, PORTE: 0.41,          // mur de la cour (rayon), rempart, demi-épaisseur, demi-ouverture des portes (rad)
    PASS0: 23.5, PASS1: 29.5,                        // le passage entre deux lieux, dans les murs en étoile (rayons)
    PR: 0.36, SPEED: 5.2, ACC: 38, CARRY: 0.055, BOIS: 0.92,
    JUMP_V: 5.4, G: 19.5,                 // un saut : ~0,55 s en l'air, plus de 0,35 m pendant ~0,4 s
    GR: 3.4, GR_KNEEL: 4.1, GV: 2.3,      // rayon du Golem debout, à genoux ; son pas (m/s)
    BRAZ_R: 11.4, BRAZ_N: 4, BRAZ_LIGHT: 2.0, BRAZ_NEAR: 1.9, BRAZ_HOT: 3.4,
    LANTERNS: 8, MAXL: 3, TABLE: { x: 0, z: -28, hx: 3.4, hz: 0.75 }, PAILLETTES: 24, GRAVURES: 4,
    CRACKS: 6, BREATH: 3.1, WIN0: 0.58, WIN1: 0.88,   // fenêtre d'inspiration : phase 0,58 → 0,88 du souffle
    HIT_FIST: 25, HIT_WAVE: 18, HIT_ICE: 15, HIT_PEB: 14, HIT_SWEEP: 20, INV: 1.1,
    COLD_T: 2.6, START: { x: 0, z: 27.8 }, FLAIR: 11, // portée des étincelles qui montrent le chemin
    T_INTRO: 4.6, T_TR1: 5.4, T_TR2: 5.6, T_FIN: 12.5
  };
  const LIEUX = ['La grande cour', 'L’esplanade de la porte', 'Le jardin de glace', 'La tablée', 'La forge'];
  // où le Golem s'arrête, lieu par lieu (0 : la cour)
  const NOEUDS = [{ x: 0, z: 0 }, { x: 0, z: 21.5 }, { x: 21.5, z: 0 }, { x: 0, z: -20.5 }, { x: -21.5, z: 0 }];
  // ---------- hasard du jour (identique sur tous les appareils)
  function hash(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let s = seed >>> 0; const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.range = (a, b) => a + (b - a) * f(); f.pick = (arr) => arr[Math.floor(f() * arr.length)]; return f; }
  const cl = (x, a, b) => Math.min(b, Math.max(a, x)), len = (x, z) => Math.hypot(x, z);
  const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  function melange(R, arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  // le lieu d'un point : 0 cour, 1 sud, 2 est, 3 nord, 4 ouest
  function lieuDe(x, z) { if (len(x, z) < C.RI) return 0; const a = Math.atan2(z, x); return Math.abs(a) < Q90 / 2 ? 2 : Math.abs(a) > 1.5 * Q90 ? 4 : a > 0 ? 1 : 3; }

  // ---------- le fort (le même tous les jours) : murs, rempart, abris, décor
  const MURS = [];
  for (let k = 0; k < 4; k++) { const g = k * Q90; MURS.push({ k: 'arc', r: C.RI, a0: g + C.PORTE, a1: g + Q90 - C.PORTE, h: C.MUR });      // la cour, quatre portes aux points cardinaux
    const d = g + Q90 / 2, ux = Math.cos(d), uz = Math.sin(d); for (const [r0, r1] of [[C.RI, C.PASS0], [C.PASS1, C.RO]]) MURS.push({ k: 'seg', x0: ux * r0, z0: uz * r0, x1: ux * r1, z1: uz * r1, h: C.MUR }); }
  const DECOR = [
    // l'esplanade : sapins de la porte, traîneau, caisses
    { t: 'sapin', x: -6.4, z: 32.6, r: 0.9 }, { t: 'sapin', x: 6.4, z: 32.6, r: 0.9 }, { t: 'traineau', x: -11.5, z: 26.5, r: 1.6, a: 0.5 }, { t: 'caisses', x: 12.2, z: 27.4, r: 1.35, a: 0.3 },
    // le jardin : fontaine gelée, haies de petits sapins, manchots de glace
    { t: 'fontaine', x: 29.6, z: 0, r: 2.3 }, { t: 'haie', x: 21.0, z: -9.2, r: 0.85 }, { t: 'haie', x: 23.4, z: -10.2, r: 0.85 }, { t: 'haie', x: 25.8, z: -10.9, r: 0.85 }, { t: 'haie', x: 21.0, z: 9.2, r: 0.85 }, { t: 'haie', x: 23.4, z: 10.2, r: 0.85 }, { t: 'haie', x: 25.8, z: 10.9, r: 0.85 },
    { t: 'statue', x: 26.6, z: -5.4, r: 0.7, a: 2.6 }, { t: 'statue', x: 26.6, z: 5.4, r: 0.7, a: -2.6 }, { t: 'statue', x: 33.3, z: 0, r: 0.7, a: Math.PI },
    // la forge : l'âtre et sa cheminée, l'enclume, le bois, les tonneaux
    { t: 'atre', x: -31.6, z: 0, r: 2.5 }, { t: 'enclume', x: -27.0, z: 3.0, r: 0.65, a: 0.4 }, { t: 'buches', x: -27.6, z: -8.6, r: 1.5, a: 0.9 }, { t: 'tonneau', x: -23.9, z: 9.4, r: 0.62 }, { t: 'tonneau', x: -25.2, z: 10.3, r: 0.62 },
    // la tablée : la grande chaise, les mâts des guirlandes
    { t: 'chaise', x: 6.0, z: -28, r: 1.35 }, { t: 'mat', x: -8.4, z: -23.2, r: 0.28 }, { t: 'mat', x: 8.4, z: -23.2, r: 0.28 }, { t: 'mat', x: -8.4, z: -32.6, r: 0.28 }, { t: 'mat', x: 8.4, z: -32.6, r: 0.28 }
  ];
  const ABRIS = [[-5.2, 23.2, 1.2, 1.9], [13.6, 21.6, 1.25, 2.1], [19.4, 14.2, 1.15, 1.8], [30.6, -10.8, 1.2, 2.0], [-19.8, -12.6, 1.2, 1.9], [-32.0, 8.2, 1.25, 2.1], [-12.6, -21.6, 1.2, 2.0], [12.4, -24.6, 1.2, 1.9]];
  // les quatre gravures, une par lieu : { x, z, a : vers où elle regarde } ; l'histoire se lit dans l'ordre où on les trouve
  const STELES = [{ x: 17.6, z: 27.6, a: -2.3 }, { x: 33.4, z: 7.6, a: 3.4 }, { x: -15.2, z: -29.6, a: 0.95 }, { x: -29.4, z: -14.6, a: 0.35 }];
  const CONTES = ['On l’a bâti pour garder l’Étoile. Il n’a jamais fermé l’œil.', 'Chaque Noël, il regardait les fenêtres s’allumer, tout en bas.', 'Une nuit, il est descendu frapper à une porte. On a eu peur de lui.', 'Depuis, il attend. Personne ne lui a jamais gardé une place à table.'];

  // le point d'un mur le plus proche de (x, z)
  function pointMur(w, x, z) {
    if (w.k === 'arc') { const m = (w.a0 + w.a1) / 2, h = (w.a1 - w.a0) / 2, a = m + cl(angDiff(Math.atan2(z, x), m), -h, h); return { x: Math.cos(a) * w.r, z: Math.sin(a) * w.r }; }
    const dx = w.x1 - w.x0, dz = w.z1 - w.z0, t = cl(((x - w.x0) * dx + (z - w.z0) * dz) / (dx * dx + dz * dz), 0, 1); return { x: w.x0 + dx * t, z: w.z0 + dz * t };
  }
  function distMurs(x, z) { let d = C.RO - len(x, z); for (const w of MURS) { const p = pointMur(w, x, z); d = Math.min(d, len(x - p.x, z - p.z) - w.h); } return d; }
  // un mur se dresse-t-il entre deux points ? (les ondes s'y arrêtent)
  function muraille(x0, z0, x1, z1) { const d = len(x1 - x0, z1 - z0), n = Math.ceil(d / 0.45); for (let i = 1; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; for (const w of MURS) { const p = pointMur(w, x, z); if (len(x - p.x, z - p.z) < w.h) return true; } } return false; }

  // ---------- la grille des chemins (cases de 1 m) : pour vérifier les cachettes, et pour le robot
  const GN = 73, G0 = -36, ci = (x) => cl(Math.round(x - G0), 0, GN - 1), cx = (i) => i + G0, caseDe = (x, z) => ci(z) * GN + ci(x);
  function grille(L) {
    const g = new Uint8Array(GN * GN), T = C.TABLE;
    for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const x = cx(i), z = cx(j); let ok = distMurs(x, z) > C.PR + 0.12;
      if (ok) for (const o of L.obst) if (len(x - o.x, z - o.z) < o.r + C.PR + 0.12) { ok = false; break; }
      if (ok && Math.abs(x - T.x) < T.hx + 0.5 && Math.abs(z - T.z) < T.hz + 0.5) ok = false;
      g[j * GN + i] = ok ? 1 : 0; }
    return g;
  }
  // distance à pied de chaque case jusqu'au but (Dijkstra) ; `gene(x, z)` : ce qu'un pas coûte en plus (le Golem)
  function champ(L, bx, bz, gene) {
    const D = new Float32Array(GN * GN).fill(1e9), hd = [], hk = [], g = L.grille;
    const push = (d, k) => { let i = hd.length; hd.push(d); hk.push(k); while (i) { const p = (i - 1) >> 1; if (hd[p] <= d) break; hd[i] = hd[p]; hk[i] = hk[p]; i = p; } hd[i] = d; hk[i] = k; };
    const pop = () => { const k = hk[0], d = hd.pop(), kk = hk.pop(), n = hd.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hd[c + 1] < hd[c]) c++; if (hd[c] >= d) break; hd[i] = hd[c]; hk[i] = hk[c]; i = c; } hd[i] = d; hk[i] = kk; } return k; };
    // le but peut toucher un mur ou un objet : on part des cases libres voisines
    const i0 = ci(bx), j0 = ci(bz); for (let r = 0, semis = 0; r < 4 && !semis; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const i = i0 + di, j = j0 + dj; if (i < 0 || j < 0 || i >= GN || j >= GN) continue; const k = j * GN + i; if (g[k] && D[k] > 1e8) { D[k] = len(cx(i) - bx, cx(j) - bz); push(D[k], k); semis++; } }
    const fait = new Uint8Array(GN * GN);
    while (hd.length) { const k = pop(); if (fait[k]) continue; fait[k] = 1; const i = k % GN, j = (k - i) / GN;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= GN || b >= GN) continue; const q = b * GN + a; if (!g[q] || fait[q]) continue;
        if (di && dj && (!g[j * GN + a] || !g[b * GN + i])) continue; const d = D[k] + (di && dj ? 1.414 : 1) * (1 + (gene ? gene(cx(a), cx(b)) : 0)); if (d < D[q]) { D[q] = d; push(d, q); } } }
    return D;
  }

  // ---------- les cachettes du jour
  function makeLevel(day) {
    const R = rng(hash(day + '|golem|v2')), T = C.TABLE;
    const braz = [35, 145, -145, -35].map((a) => { const r = (a + R.range(-5, 5)) * Math.PI / 180; return { x: Math.cos(r) * C.BRAZ_R, z: Math.sin(r) * C.BRAZ_R, r: 0.75 }; });
    // les abris : huit au même endroit tous les jours, quatre dans la cour, de part et d'autre du chemin du Golem
    const blocks = ABRIS.map(([x, z, r, h]) => ({ x, z, r, h, rot: R() * TAU }));
    for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const a = R.range(59, 63) * Math.PI / 180, r = R.range(10.8, 11.8); blocks.push({ x: sx * Math.cos(a) * r, z: sz * Math.sin(a) * r, r: R.range(0.9, 1.05), h: R.range(1.4, 1.9), rot: R() * TAU }); }
    const steles = STELES.map((p) => ({ x: p.x, z: p.z, a: p.a, r: 0.55, lieu: lieuDe(p.x, p.z) }));
    const L = { day, braz, blocks, steles, decor: DECOR, murs: MURS, table: T, lieux: LIEUX };
    L.obst = [...braz, ...blocks, ...steles, ...DECOR]; L.grille = grille(L);
    const depuis = champ(L, C.START.x, C.START.z);
    const libre = (x, z, m) => depuis[caseDe(x, z)] < 1e8 && distMurs(x, z) > m && L.obst.every((o) => len(o.x - x, o.z - z) > o.r + m) && !(Math.abs(x - T.x) < T.hx + 0.8 + m && Math.abs(z - T.z) < T.hz + 0.8 + m);
    const loin = (x, z, liste, m) => liste.every((o) => len(o.x - x, o.z - z) > m);
    // un point au hasard dans un lieu ; `recoin` : contre un mur ou derrière quelque chose
    const tire = (lieu, m, liste, ecart, recoin) => { for (let k = 0; k < 4000; k++) { let x, z; if (lieu === 0) { const a = R() * TAU, r = R.range(6, 13.4); x = Math.cos(a) * r; z = Math.sin(a) * r; } else { const a = [0, Q90, 0, -Q90, Math.PI][lieu] + R.range(-0.74, 0.74), r = Math.sqrt(R.range(17 * 17, 34.4 * 34.4)); x = Math.cos(a) * r; z = Math.sin(a) * r; }
        const e = k > 2500 ? ecart * 0.6 : ecart; if (!libre(x, z, m) || !loin(x, z, liste, e)) continue;
        if (recoin && k < 2000) { const dm = distMurs(x, z), dp = Math.min(...L.obst.map((o) => len(o.x - x, o.z - z) - o.r)); if (Math.min(dm, dp) > 1.7) continue; }
        return { x, z, lieu }; } return null; };
    // les tas de neige : quatre fagots (un par lieu hors de la cour ; celui de l'esplanade est le premier tas devant Flocon), des paillettes, des cailloux grognons, et parfois rien
    const tas = [{ x: -2.4, z: 23.2, lieu: 1, quoi: 'bois' }];
    for (const [lieu, n] of [[1, 5], [2, 7], [3, 5], [4, 7], [0, 3]]) for (let i = 0; i < n; i++) { const p = tire(lieu, 1.0, tas, 3.4); if (p) tas.push(p); }
    for (const lieu of [2, 3, 4]) { const c = tas.filter((q) => q.lieu === lieu && len(q.x, q.z) > 21); (c.length ? R.pick(c) : tas.find((q) => q.lieu === lieu)).quoi = 'bois'; }
    const reste = melange(R, tas.filter((q) => !q.quoi)); reste.forEach((q, i) => { q.quoi = i < 12 ? 'pail' : i < 16 && q.lieu !== 1 ? 'caillou' : 'rien'; });
    // les paillettes en vue, dans les recoins ; on complète jusqu'à 24
    const pail = []; for (let i = 0, n = C.PAILLETTES - reste.filter((q) => q.quoi === 'pail').length; i < n; i++) { const p = tire([1, 2, 3, 4][i % 4], 0.7, [...pail, ...tas], i < 8 ? 5 : 3.4, true) || tire([1, 2, 3, 4][i % 4], 0.6, [...pail, ...tas], 1.5); if (p) pail.push(p); }
    // les lanternes : à demi enfouies dans les recoins, loin de la tablée
    const lant = []; for (const lieu of melange(R, [1, 1, 2, 2, 4, 4, 0, 3])) { let p = null; for (let k = 0; k < 60 && !p; k++) { const q = tire(lieu, 0.65, lant, 7, lieu !== 0); if (q && len(q.x - T.x, q.z - T.z) > 7) p = q; } lant.push(p || { x: 1.5 * lant.length - 5, z: 19, lieu: 1 }); }
    // les fissures : six faces du Golem (tous les 60°), dans un ordre tiré au sort, deux faces voisines jamais à la suite
    const faces = [0, 1, 2, 3, 4, 5], order = [];
    while (order.length < C.CRACKS) { const f = R.pick(faces.filter((x) => !order.includes(x) && (order.length === 0 || Math.abs(x - order[order.length - 1]) % 5 > 1 || order.length >= 5))); order.push(f === undefined ? faces.find((x) => !order.includes(x)) : f); }
    const off = R() * TAU, cracks = order.map((f, i) => ({ a: off + f * TAU / 6, y: [2.2, 4.6, 3.4, 5.4, 2.8, 4.0][i] }));
    // le rythme du jour : coups, promenades du Golem, rafales, volées de glaçons
    const plan = { atk1: [], atk2: [], atk3: [], pas: [], ciel: [], gusts: [], seed: hash(day + '|golem|atk') };
    for (let i = 0; i < 90; i++) plan.atk1.push(R() < 0.6 ? 'fist' : 'stomp');
    for (let i = 0; i < 90; i++) plan.atk2.push(R() < 0.55 ? 'fist' : 'stomp');
    for (let i = 0; i < 40; i++) plan.atk3.push(i % 2 === 0 ? 'sweep' : R.pick(['ice', 'stomp', 'sweep']));
    for (let i = 0; i < 90; i++) plan.pas.push(R());
    for (let i = 0; i < 90; i++) plan.ciel.push(R() < 0.6 ? 'ice' : 'peb');
    for (let i = 0; i < 40; i++) plan.gusts.push({ a: R() * TAU, wait: R.range(10, 14) });
    return Object.assign(L, { tas, pail, lant, cracks, plan });
  }

  // ---------- une partie
  function create(day) {
    const L = makeLevel(day);
    return {
      L, t: 0, phase: 'intro', phaseT: 0, over: false, rng: rng(L.plan.seed),
      p: { x: C.START.x, z: C.START.z, vx: 0, vz: 0, y: 0, vy: 0, face: -Q90, warm: 100, inv: 0, cold: 0, lan: [], bois: false, flame: false, step: 0, moving: false, lightK: -1, lieu: 1, poseT: 0 },
      g: { x: 0, z: 0, face: Q90, timer: 3.0, n1: 0, n2: 0, n3: 0, nd: 0, route: [], stay: 13, iPas: 0, pasT: 0, marche: 0, kneel: 0, roar: 0, breath: 0, eyes: 0, sitT: 0, hitFlash: 0, rot: 0, spin: 1, spinT: 8 },
      braz: L.braz.map(() => ({ lit: false, prog: 0 })), tas: L.tas.map(() => ({ ouvert: false })), bois: L.tas.map((q, i) => (q.quoi === 'bois' ? { i, x: q.x, z: q.z, lieu: q.lieu, st: 'cache', cd: 0 } : null)).filter(Boolean),
      lamps: L.lant.map((q) => ({ x: q.x, z: q.z, lieu: q.lieu, st: 'table', cd: 0, slot: -1 })), pail: L.pail.map((q) => ({ x: q.x, z: q.z, lieu: q.lieu, pris: false, cd: 0 })), grav: L.steles.map(() => ({ lue: 0, prog: 0 })),
      fists: [], waves: [], ices: [], pebs: [], balls: [], flames: [], sweeps: [], gust: null, gustI: 0, gustT: 9, cielT: 8, cielI: 0,
      lant: { placed: 0 }, cracks: { i: 0, missed: false, lit: [] }, hint: null, seekT: 0, vus: [false, true, false, false, false], herse: 0,
      stats: { braz: 0, lant: 0, crack1: 0, crack2: 0, sleep: 0, jumps: 0, colds: 0, hits: 0, pail: 0, grav: 0, tas: 0, hitsAct: [0, 0, 0], kinds: {}, playT: 0 },
      events: [], score: 0, detail: null
    };
  }
  // la fissure i : à genoux, le Golem pivote lentement sur lui-même, ses fissures tournent avec lui
  function crackPos(s, i) { const c = s.L.cracks[i], a = c.a + s.g.rot, r = C.GR_KNEEL - 0.2; return { a, x: Math.cos(a) * r, z: Math.sin(a) * r, y: c.y }; }
  const winOf = (s) => { const k = s.cracks.i / (C.CRACKS - 1), w = 0.30 - 0.08 * k, mid = (C.WIN0 + C.WIN1) / 2; return [mid - w / 2, mid + w / 2]; };
  const ev = (s, type, o = {}) => s.events.push(Object.assign({ type, t: s.t }, o));
  const gR = (s) => (s.g.kneel > 0.5 ? C.GR_KNEEL : C.GR);
  const actNum = (s) => (s.phase === 'acte1' ? 1 : s.phase === 'acte2' ? 2 : s.phase === 'acte3' ? 3 : 0);
  function setPhase(s, ph) { s.phase = ph; s.phaseT = 0; s.seekT = 0; s.stats.at = s.stats.at || {}; s.stats.at[ph] = Math.round(s.t); ev(s, 'phase', { phase: ph }); }
  function menage(s) { s.fists.length = s.waves.length = s.sweeps.length = s.ices.length = s.balls.length = 0; }

  // ---------- coups reçus
  // clémence : quand la partie dure (plus de 4 min 30), il frappe de moins en moins souvent ; elle finit toujours
  const clemence = (s) => 1 + 1.2 * cl((s.stats.playT - 270) / 90, 0, 1);
  function hurt(s, dmg, from, kind) {
    const p = s.p; if (p.inv > 0 || p.cold > 0) return false;
    p.warm = Math.max(0, p.warm - dmg); p.inv = C.INV; s.stats.hits++; s._hit = true; s.stats.kinds[kind] = (s.stats.kinds[kind] || 0) + 1; const a = actNum(s); if (a) s.stats.hitsAct[a - 1]++;
    if (from) { const dx = p.x - from.x, dz = p.z - from.z, d = len(dx, dz) || 1; p.vx += dx / d * 6; p.vz += dz / d * 6; }
    ev(s, 'hit', { kind, x: p.x, z: p.z }); lache(s);
    if (p.warm <= 0) { p.cold = C.COLD_T; p.flame = false; s.stats.colds++; ev(s, 'cold', { x: p.x, z: p.z }); }
    return true;
  }
  // ce que Flocon portait tombe autour de lui (toujours à un endroit où l'on peut aller)
  function lache(s) {
    const p = s.p, poser = (o, k) => { let x = p.x, z = p.z; for (let i = 0; i < 10; i++) { const a = p.face + k * 2.1 + i * 0.7, r = 1.1 - i * 0.05, X = p.x + Math.cos(a) * r, Z = p.z + Math.sin(a) * r; if (distMurs(X, Z) > 0.5 && s.L.obst.every((b) => len(b.x - X, b.z - Z) > b.r + 0.45)) { x = X; z = Z; break; } } o.x = x; o.z = z; o.lieu = lieuDe(x, z); o.st = 'sol'; o.cd = 0.8; };
    if (p.lan.length) { p.lan.forEach((i, k) => poser(s.lamps[i], k)); ev(s, 'drop', { x: p.x, z: p.z, n: p.lan.length }); p.lan.length = 0; }
    if (p.bois) { const b = s.bois.find((o) => o.st === 'porte'); if (b) poser(b, 0); p.bois = false; ev(s, 'drop', { x: p.x, z: p.z, bois: true }); }
  }
  function warmSpot(s) {   // le brasero allumé le plus proche, sinon le départ
    let best = null, bd = 1e9; s.L.braz.forEach((b, i) => { if (!s.braz[i].lit) return; const d = len(b.x - s.p.x, b.z - s.p.z); if (d < bd) { bd = d; best = b; } });
    if (!best) return { x: C.START.x, z: C.START.z };
    const a = Math.atan2(best.z, best.x), r = len(best.x, best.z) - 1.6; return { x: Math.cos(a) * r, z: Math.sin(a) * r };
  }

  // ---------- collisions
  function pousse(p, o, r) { const dx = p.x - o.x, dz = p.z - o.z, d = len(dx, dz); if (d < r && d > 1e-6) { p.x = o.x + dx / d * r; p.z = o.z + dz / d * r; const vn = (p.vx * dx + p.vz * dz) / d; if (vn < 0) { p.vx -= vn * dx / d; p.vz -= vn * dz / d; } } }
  function murs(p, r) { for (const w of MURS) pousse(p, pointMur(w, p.x, p.z), w.h + r); const d = len(p.x, p.z), m = C.RO - r; if (d > m) { p.x *= m / d; p.z *= m / d; } }
  function collide(s) {
    const p = s.p, L = s.L; if (s.phase !== 'fin') pousse(p, s.g, gR(s) + C.PR);
    for (const o of L.obst) if (Math.abs(o.x - p.x) < 4 && Math.abs(o.z - p.z) < 4) pousse(p, o, o.r + C.PR);
    const T = L.table; if (Math.abs(p.x - T.x) < T.hx + 1 && Math.abs(p.z - T.z) < T.hz + 1) { const q = { x: cl(p.x, T.x - T.hx, T.x + T.hx), z: cl(p.z, T.z - T.hz, T.z + T.hz) }; if (len(p.x - q.x, p.z - q.z) < 1e-6) q.z -= 0.01; pousse(p, q, C.PR); }
    murs(p, C.PR);
    if (s.herse > 0.5) { const d = len(p.x, p.z), m = C.RI - 1.1; if (d > m) { p.x *= m / d; p.z *= m / d; } }   // acte 3 : la cour est fermée
  }
  // un bloc de glace ou un mur abrite-t-il ce point du vent qui souffle dans la direction a ?
  function sheltered(s, x, z, a) {
    const ux = Math.cos(a), uz = Math.sin(a);
    for (let k = 0.6; k < 4.3; k += 0.4) { const X = x - ux * k, Z = z - uz * k; if (len(X, Z) > C.RO) return true; for (const w of MURS) { const q = pointMur(w, X, Z); if (len(X - q.x, Z - q.z) < w.h + 0.2) return true; } }
    return s.L.obst.some((b) => { if (b.r < 0.8) return false; const dx = x - b.x, dz = z - b.z, along = dx * ux + dz * uz, lat = Math.abs(-dx * uz + dz * ux); return along > 0 && along < 4.4 && lat < b.r + 0.35; });
  }

  // ---------- le Golem : il va de lieu en lieu, et frappe quand Flocon est à sa portée
  function golemMarche(s) {
    const g = s.g, p = s.p; g.marche = Math.max(0, g.marche - DT * 3);
    if (s.fists.length) return;                       // il s'arrête pour frapper
    if (!g.route.length) { g.stay -= DT; if (g.stay > 0) return;
      const r = s.L.plan.pas[g.iPas++ % 90], ici = lieuDe(p.x, p.z); let but = r < (s.phase === 'acte1' ? 0.52 : 0.62) ? ici : 1 + Math.floor(r * 997) % 4; if (but === g.nd) but = g.nd ? 0 : 1 + Math.floor(r * 613) % 4;
      g.route = g.nd && but ? [0, but] : [but]; }
    const N = NOEUDS[g.route[0]], dx = N.x - g.x, dz = N.z - g.z, d = len(dx, dz), v = C.GV * DT;
    if (d <= v) { g.x = N.x; g.z = N.z; g.nd = g.route.shift(); if (!g.route.length) g.stay = 6 + 5 * s.L.plan.pas[(g.iPas + 40) % 90]; return; }
    g.x += dx / d * v; g.z += dz / d * v; g.marche = Math.min(1, g.marche + DT * 5); g.pasT += DT; if (g.pasT > 0.95) { g.pasT = 0; ev(s, 'pas', { x: g.x, z: g.z, d: len(g.x - p.x, g.z - p.z) }); }
  }
  function nextAttack(s) {
    const g = s.g, p = s.p, a = actNum(s), d = len(p.x - g.x, p.z - g.z);
    if (a === 3) { g.timer = (4.2 - 0.25 * s.cracks.i) * clemence(s); launch(s, s.L.plan.atk3[(g.n3++) % 40]); return; }
    if (d > 17) { g.timer = 0.5; return; }            // trop loin : il ne fait que marcher
    let kind = a === 1 ? s.L.plan.atk1[g.n1++ % 90] : s.L.plan.atk2[g.n2++ % 90]; if (d > 10.5) kind = 'stomp';
    g.timer = (3.4 - 0.22 * (a === 1 ? s.stats.braz : 2 + s.lant.placed * 0.2)) * clemence(s); launch(s, kind);
  }
  function launch(s, kind) {
    const p = s.p, g = s.g;
    if (kind === 'fist') {   // le poing : il vise là où est Flocon (à sa portée) ; un cercle de fissures dorées l'annonce
      const dx = p.x - g.x, dz = p.z - g.z, d = len(dx, dz) || 1, r = cl(d, 4.6, 10.8), tx = g.x + dx / d * r + p.vx * 0.25, tz = g.z + dz / d * r + p.vz * 0.25;
      s.fists.push({ x: tx, z: tz, r: 2.3, t: 1.1, T: 1.1, side: angDiff(Math.atan2(tz - g.z, tx - g.x), g.face) > 0 ? 1 : -1 }); ev(s, 'windup', { kind });
    } else if (kind === 'stomp') {   // les deux poings au sol : une onde part du Golem, à sauter ; les murs l'arrêtent
      s.fists.push({ x: g.x, z: g.z, r: 0, t: 1.3, T: 1.3, stomp: true }); ev(s, 'windup', { kind });
    } else if (kind === 'ice') {     // une volée de glaçons : leurs ombres grossissent au sol
      const n = 4 + Math.floor(s.rng() * 3);
      for (let i = 0; i < n; i++) { const a = s.rng() * TAU, r = i === 0 ? 0.2 : 1.6 + s.rng() * 3.4; const x = p.x + p.vx * 0.6 + Math.cos(a) * r, z = p.z + p.vz * 0.6 + Math.sin(a) * r; if (distMurs(x, z) > 0.4 && len(x - g.x, z - g.z) > gR(s) + 0.8) s.ices.push({ x, z, t: 1.25 + i * 0.12, T: 1.25 + i * 0.12, r: 0.85 }); }
      ev(s, 'windup', { kind });
    } else if (kind === 'peb') caillou(s);
    else if (kind === 'sweep') {   // à genoux : le bras balaie un quart de la cour, à ras de neige (sauter par-dessus)
      const a0 = Math.atan2(p.z, p.x), dir = s.rng() < 0.5 ? 1 : -1;
      s.sweeps.push({ a0: a0 - dir * 1.05, dir, span: 2.1, t: 1.25, T: 1.25, run: 0, r0: gR(s) - 0.4, r1: 9.6 }); ev(s, 'windup', { kind });
    }
  }
  // un caillou grognon sort de la neige, à quelques pas de Flocon (ou du tas qu'on vient d'ouvrir)
  function caillou(s, ici) {
    const p = s.p; if (s.pebs.filter((q) => !q.sleep).length >= 3) return; let x, z;
    if (ici) { x = ici.x; z = ici.z; } else for (let i = 0; ; i++) { if (i === 30) return; const a = s.rng() * TAU; x = p.x + Math.cos(a) * 7.5; z = p.z + Math.sin(a) * 7.5; if (distMurs(x, z) > 0.8 && len(x - s.g.x, z - s.g.z) > 5 && !muraille(x, z, p.x, p.z)) break; }
    s.pebs.push({ x, z, vx: 0, vz: 0, sleep: false, stun: 1.0, zz: 0, r: 0.48, age: 0 }); ev(s, 'peb', { x, z, tas: !!ici });
  }

  // ---------- ce que Flocon cherche en ce moment, et les étincelles qui l'aident
  function cible(s) {
    const p = s.p, pres = (l) => { let b = null, bd = 1e9; for (const o of l) { const d = len(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; b = o; } } return b && { x: b.x, z: b.z, d: bd, lieu: b.lieu ?? 0 }; };
    if (s.phase === 'acte1') { if (p.bois) { const b = pres(s.L.braz.filter((_, i) => !s.braz[i].lit)); return b && Object.assign(b, { sur: true }); } return pres(s.bois.filter((b) => b.st === 'cache' || b.st === 'sol')); }
    if (s.phase === 'acte2') { const r = s.lamps.filter((l) => l.st === 'sol'); if (p.lan.length && (p.lan.length >= C.MAXL || !r.length)) { const T = C.TABLE; return { x: T.x, z: T.z, d: len(T.x - p.x, T.z - p.z), sur: true, lieu: 3 }; } return pres(r); }
    return null;
  }
  // combien de choses à trouver dans chaque lieu (ce que montre la petite carte)
  function resteDe(s) { const n = [0, 0, 0, 0, 0]; if (s.phase === 'acte1' || s.phase === 'intro') s.bois.forEach((b) => { if (b.st === 'cache' || b.st === 'sol') n[b.lieu]++; }); else if (s.phase === 'acte2') s.lamps.forEach((l) => { if (l.st === 'sol') n[l.lieu]++; }); return n; }
  const portee = (s) => C.FLAIR + Math.max(0, s.seekT - 12) * 1.2;

  // ---------- un pas de la partie. in = { mx, mz (direction voulue, longueur ≤ 1), jump (appui), throw (appui), ax, az (visée) }
  function step(s, inp = {}) {
    s.t += DT; s.phaseT += DT; s._hit = false; const p = s.p, g = s.g, L = s.L;
    if (s.phase === 'intro') { g.roar = Math.max(0, g.roar - DT); if (s.phaseT > C.T_INTRO) { setPhase(s, 'acte1'); g.timer = 4; g.roar = 1.4; ev(s, 'roar'); } }
    const playing = s.phase === 'acte1' || s.phase === 'acte2' || s.phase === 'acte3';
    if (playing) { s.stats.playT += DT; s.seekT += DT; }
    // ----- Flocon
    if (p.cold > 0) { p.cold -= DT; p.vx = p.vz = 0; if (p.cold <= 0) { const w = warmSpot(s); p.x = w.x; p.z = w.z; p.warm = 70; p.inv = 1.6; ev(s, 'warm', { x: p.x, z: p.z }); } }
    else if (playing) {
      let mx = inp.mx || 0, mz = inp.mz || 0; const m = len(mx, mz); if (m > 1) { mx /= m; mz /= m; }
      const sp = C.SPEED * (p.bois ? C.BOIS : 1) * (1 - C.CARRY * p.lan.length), k = Math.min(1, C.ACC * DT / sp);
      p.vx += (mx * sp - p.vx) * k * (p.y > 0 ? 0.5 : 1); p.vz += (mz * sp - p.vz) * k * (p.y > 0 ? 0.5 : 1);
      if (s.gust && s.gust.on > 0) { s.gust.ab = sheltered(s, p.x, p.z, s.gust.a); if (!s.gust.ab) { p.vx += Math.cos(s.gust.a) * 7.5 * DT; p.vz += Math.sin(s.gust.a) * 7.5 * DT; } }
      if (inp.jump && p.y <= 0) { p.vy = C.JUMP_V; p.y = 0.001; ev(s, 'jump'); }
      p.moving = m > 0.15; if (p.moving) { p.face = Math.atan2(mz, mx); p.step += DT * len(p.vx, p.vz) * 2.2; }
    } else if (s.phase !== 'fin') { p.vx *= 0.93; p.vz *= 0.93; p.moving = false; }
    if (p.y > 0) { p.vy -= C.G * DT; p.y += p.vy * DT; if (p.y <= 0) { p.y = 0; p.vy = 0; ev(s, 'land'); } }
    p.x += p.vx * DT; p.z += p.vz * DT; collide(s); if (p.inv > 0) p.inv -= DT;
    const li = lieuDe(p.x, p.z); if (playing && li !== p.lieu && Math.abs(len(p.x, p.z) - C.RI) > 0.8) { p.lieu = li; ev(s, 'lieu', { i: li, neuf: !s.vus[li] }); s.vus[li] = true; }
    // la chaleur revient près des braseros allumés
    p.hot = L.braz.some((b, i) => s.braz[i].lit && len(b.x - p.x, b.z - p.z) < C.BRAZ_HOT); if (p.hot && p.cold <= 0) p.warm = Math.min(100, p.warm + 11 * DT);
    // ----- le Golem
    g.breath = (g.breath + DT / C.BREATH) % 1; g.roar = Math.max(0, g.roar - DT); g.hitFlash = Math.max(0, g.hitFlash - DT);
    if (s.phase === 'acte1' || s.phase === 'acte2') golemMarche(s);
    const dG = len(p.x - g.x, p.z - g.z), but = g.route.length && dG > 11 ? NOEUDS[g.route[0]] : p; g.face += cl(angDiff(Math.atan2(but.z - g.z, but.x - g.x), g.face), -1.3 * DT, 1.3 * DT);
    if (playing) { g.timer -= DT; if (g.timer <= 0 && !s.fists.length && !s.sweeps.length && p.cold <= 0) nextAttack(s); }
    // poings et piétinements
    for (const f of s.fists) { f.t -= DT; if (f.t <= 0 && !f.done) { f.done = true;
      if (f.stomp) { s.waves.push({ x: g.x, z: g.z, r: gR(s), v: 8.2, max: 18, w: 0.55, hit: false, jumped: false }); ev(s, 'stomp', { x: g.x, z: g.z, d: dG }); }
      else { ev(s, 'fist', { x: f.x, z: f.z, d: dG }); if (len(p.x - f.x, p.z - f.z) < f.r + C.PR * 0.5 && p.y < 0.45) hurt(s, C.HIT_FIST, f, 'fist'); s.waves.push({ x: f.x, z: f.z, r: f.r, v: 6.0, max: f.r + 4.2, w: 0.5, hit: false, jumped: false, small: true }); } } }
    s.fists = s.fists.filter((f) => f.t > -0.45);
    for (const w of s.waves) { w.r += w.v * DT; const d = len(p.x - w.x, p.z - w.z);
      if (!w.hit && Math.abs(d - w.r) < w.w) { if (w.mur === undefined) w.mur = muraille(w.x, w.z, p.x, p.z); if (w.mur) continue; if (p.y < 0.3) { w.hit = true; hurt(s, C.HIT_WAVE, w, 'wave'); } else if (!w.jumped) { w.jumped = true; s.stats.jumps++; ev(s, 'dodge'); } } }
    s.waves = s.waves.filter((w) => w.r < w.max);
    // glaçons
    for (const c of s.ices) { c.t -= DT; if (c.t <= 0 && !c.done) { c.done = true; ev(s, 'ice', { x: c.x, z: c.z }); if (len(p.x - c.x, p.z - c.z) < c.r) hurt(s, C.HIT_ICE, c, 'ice'); } }
    s.ices = s.ices.filter((c) => c.t > -0.8);
    // cailloux grognons : ils roulent vers Flocon ; une boule de neige les endort pour de bon (sinon ils finissent par se lasser)
    for (const q of s.pebs) { q.age += DT; if (q.sleep) { q.zz += DT; q.vx *= 0.9; q.vz *= 0.9; q.x += q.vx * DT; q.z += q.vz * DT; continue; }
      if (q.age > 24) { q.sleep = true; continue; }
      if (q.stun > 0) { q.stun -= DT; q.x += q.vx * DT; q.z += q.vz * DT; q.vx *= 0.96; q.vz *= 0.96; continue; }
      const dx = p.x - q.x, dz = p.z - q.z, d = len(dx, dz) || 1, sp = 3.2 + 0.12 * s.lant.placed; q.vx += (dx / d * sp - q.vx) * 2.2 * DT; q.vz += (dz / d * sp - q.vz) * 2.2 * DT;
      q.x += q.vx * DT; q.z += q.vz * DT; for (const b of L.obst) if (Math.abs(b.x - q.x) < 4 && Math.abs(b.z - q.z) < 4) pousse(q, b, b.r + q.r); murs(q, q.r);
      if (d < q.r + C.PR && p.y < 0.4) { if (hurt(s, C.HIT_PEB, q, 'peb')) { q.vx = -dx / d * 4; q.vz = -dz / d * 4; q.stun = 1.2; } }
      else if (d < q.r + C.PR + 0.2 && p.y >= 0.4 && !q.jumped) { q.jumped = true; s.stats.jumps++; ev(s, 'dodge'); } }
    s.pebs = s.pebs.filter((q) => !(q.sleep && q.zz > 25));
    // boules de neige (actes 1 et 2) et flammes (acte 3)
    if (inp.throw && playing && p.cold <= 0) throwSomething(s, inp);
    for (const b of s.balls) { b.x += b.vx * DT; b.z += b.vz * DT; b.life -= DT;
      for (const q of s.pebs) if (!q.sleep && len(q.x - b.x, q.z - b.z) < q.r + 0.3) { q.sleep = true; q.vx = b.vx * 0.15; q.vz = b.vz * 0.15; b.life = 0; s.stats.sleep++; ev(s, 'sleep', { x: q.x, z: q.z }); }
      L.tas.forEach((q, i) => { if (!s.tas[i].ouvert && b.life > 0 && len(q.x - b.x, q.z - b.z) < 0.9) { b.life = 0; ouvre(s, i); } });
      if (b.life > 0 && (len(b.x - g.x, b.z - g.z) < gR(s) || distMurs(b.x, b.z) < 0 || L.obst.some((o) => len(o.x - b.x, o.z - b.z) < o.r))) { b.life = 0; ev(s, 'plouf', { x: b.x, z: b.z }); } }
    s.balls = s.balls.filter((b) => b.life > 0);
    for (const f of s.flames) { f.t += DT; if (f.t >= f.T && !f.done) { f.done = true; resolveFlame(s, f); } }
    s.flames = s.flames.filter((f) => !f.done);
    // balayages du bras
    for (const w of s.sweeps) { if (w.t > 0) { w.t -= DT; continue; } w.run += DT / 0.55; const a = w.a0 + w.dir * w.span * Math.min(1, w.run), pa = Math.atan2(p.z, p.x), d = len(p.x, p.z);
      if (!w.hit && d > w.r0 && d < w.r1 && Math.abs(angDiff(pa, a)) < 0.16) { if (p.y < 0.4) { w.hit = true; hurt(s, C.HIT_SWEEP, { x: Math.cos(a - w.dir * 0.4) * d, z: Math.sin(a - w.dir * 0.4) * d }, 'sweep'); } else if (!w.jumped) { w.jumped = true; s.stats.jumps++; ev(s, 'dodge'); } }
      if (w.run >= 1 && !w.ended) { w.ended = true; ev(s, 'sweepEnd'); } }
    s.sweeps = s.sweeps.filter((w) => w.run < 1.3);
    // la tempête (acte 2) : rafales, glaçons et cailloux, où que soit le Golem
    if (s.phase === 'acte2') { s.gustT -= DT; if (!s.gust && s.gustT <= 0) { const G1 = L.plan.gusts[s.gustI++ % 40]; s.gust = { a: G1.a, warn: 1.7, on: 0, ab: false }; ev(s, 'gustWarn', { a: G1.a }); }
      if (s.gust) { if (s.gust.warn > 0) { s.gust.warn -= DT; if (s.gust.warn <= 0) { s.gust.on = 3.3; ev(s, 'gust', { a: s.gust.a }); } } else { s.gust.on -= DT; if (s.gust.on <= 0) { s.gustT = L.plan.gusts[s.gustI % 40].wait; s.gust = null; } } }
      s.cielT -= DT; if (s.cielT <= 0 && p.cold <= 0) { s.cielT = 7.6 - 0.25 * s.lant.placed; launch(s, L.plan.ciel[s.cielI++ % 90]); } }
    // ----- ce qu'on trouve en chemin, et l'objectif de l'acte
    s.hint = null; if (playing) { fouille(s); const c = cible(s); if (c) s.hint = { x: c.x, z: c.z, d: c.d, lieu: c.lieu, sur: !!c.sur, k: c.sur ? 1 : cl((portee(s) - c.d) / 5, 0, 1) }; }
    if (s.phase !== 'acte1') p.lightK = -1;
    s.herse = cl(s.herse + (s.phase === 'acte3' || (s.phase === 'trans2' && s.phaseT > 3) ? DT / 1.2 : -DT / 1.2), 0, 1);
    if (s.phase === 'acte1') act1(s); else if (s.phase === 'acte2') act2(s); else if (s.phase === 'acte3') act3(s);
    else if (s.phase === 'trans1') { if (s.phaseT > 1.6 && !s.souffle) { s.souffle = true; ev(s, 'souffle'); } if (s.phaseT > C.T_TR1) { s.lamps.forEach((l) => { l.st = 'sol'; }); setPhase(s, 'acte2'); g.timer = 3; g.stay = Math.min(g.stay, 4); s.gustT = 9; s.cielT = 6; } }
    else if (s.phase === 'trans2') { // le noir se fait, on se retrouve dans la cour : le Golem revient, chancelle et tombe à genoux
      if (s.phaseT > 0.7 && !s.coupe2) { s.coupe2 = true; menage(s); g.x = 0; g.z = -7; g.face = Q90; g.route = []; g.nd = 0; p.x = 0; p.z = 9.5; p.y = p.vy = p.vx = p.vz = 0; p.face = -Q90; s.pebs.length = 0; }
      if (s.coupe2) { const v = 2.6 * DT; if (g.z < -v) { g.z += v; g.marche = 1; g.pasT += DT; if (g.pasT > 0.85) { g.pasT = 0; ev(s, 'pas', { x: g.x, z: g.z, d: 8 }); } } else { g.z = 0; g.marche = Math.max(0, g.marche - DT * 3); g.kneel = Math.min(1, g.kneel + DT / 1.7); if (!s.tombe && g.kneel > 0.85) { s.tombe = true; ev(s, 'genou', { x: 0, z: 0 }); } } }
      if (s.phaseT > C.T_TR2) { g.kneel = 1; g.rot = 0; setPhase(s, 'acte3'); g.timer = 4.5; ev(s, 'crack', { i: 0 }); } }
    else if (s.phase === 'fin') { g.eyes = Math.min(1, g.eyes + DT / 2.0); g.sitT += DT; const T0 = L.table;
      if (s.phaseT > 4 && !s.coupe3) { s.coupe3 = true; p.x = -5.2; p.z = -22.5; p.y = p.vy = 0; ev(s, 'tablee'); }
      if (s.coupe3) { const dx = T0.x - T0.hx + 1.2 - p.x, dz = T0.z + T0.hz + 0.95 - p.z, d = len(dx, dz); if (d > 0.2) { p.vx = dx / d * 2.4; p.vz = dz / d * 2.4; p.face = Math.atan2(dz, dx); p.step += DT * 5; } else { p.vx = p.vz = 0; p.face = -Q90; } } else p.vx = p.vz = 0;
      if (s.phaseT > C.T_FIN && !s.over) finish(s); }
    return s;
  }
  function throwSomething(s, inp) {
    const p = s.p;
    if (s.phase === 'acte3') { if (!p.flame) { ev(s, 'noflame'); return; }
      const c = crackPos(s, s.cracks.i), d = len(p.x - c.x, p.z - c.z), ok = Math.abs(angDiff(Math.atan2(p.z, p.x), c.a)) < 0.95 && d > 2.0 && d < 13.5;
      p.flame = false; s.flames.push({ x0: p.x, z0: p.z, x1: ok ? c.x : p.x + (inp.ax ?? Math.cos(p.face)) * 6, z1: ok ? c.z : p.z + (inp.az ?? Math.sin(p.face)) * 6, y1: ok ? c.y : 0.5, t: 0, T: 0.35 + d * 0.028, ok, i: s.cracks.i });
      ev(s, 'throw', { flame: true }); return; }
    if (s.balls.length >= 3) return;
    let ax = inp.ax, az = inp.az; if (ax === undefined) { // sans visée : vers le caillou éveillé le plus proche, sinon droit devant
      let best = null, bd = 12; for (const q of s.pebs) if (!q.sleep) { const d = len(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = q; } }
      if (best) { ax = best.x - p.x; az = best.z - p.z; } else { ax = Math.cos(p.face); az = Math.sin(p.face); } }
    const m = len(ax, az) || 1; s.balls.push({ x: p.x, z: p.z, vx: ax / m * 15, vz: az / m * 15, life: 0.9 }); ev(s, 'throw', { flame: false });
  }
  function resolveFlame(s, f) {
    const g = s.g, ph = g.breath, W = winOf(s), inWin = ph > W[0] && ph < W[1];
    if (f.ok && inWin && f.i === s.cracks.i) { s.cracks.lit.push(f.i); if (s.cracks.missed) s.stats.crack2++; else s.stats.crack1++; s.cracks.missed = false; s.cracks.i++; g.hitFlash = 1.2; ev(s, 'crackLit', { i: f.i });
      if (s.cracks.i >= C.CRACKS) { setPhase(s, 'fin'); menage(s); ev(s, 'win'); } else ev(s, 'crack', { i: s.cracks.i }); }
    else { s.cracks.missed = true; ev(s, 'miss', { early: f.ok && ph <= W[0], wrong: !f.ok });
      if (f.ok) { g.roar = 0.8; s.waves.push({ x: 0, z: 0, r: gR(s), v: 9.5, max: 11.5, w: 0.5, hit: false, jumped: false, small: true }); } }
  }
  // ouvrir un tas de neige : on fonce dedans, ou on y lance une boule
  function ouvre(s, i) {
    const q = s.L.tas[i]; s.tas[i].ouvert = true; s.stats.tas++; ev(s, 'tas', { i, x: q.x, z: q.z, quoi: q.quoi });
    if (q.quoi === 'bois') { const b = s.bois.find((o) => o.i === i); b.st = 'sol'; b.cd = 0.35; } else if (q.quoi === 'pail') s.pail.push({ x: q.x, z: q.z, lieu: q.lieu, pris: false, cd: 0.3 }); else if (q.quoi === 'caillou') caillou(s, q);
  }
  function fouille(s) {
    const p = s.p, L = s.L; if (p.cold > 0 || s.phase === 'acte3') return;
    L.tas.forEach((q, i) => { if (!s.tas[i].ouvert && Math.abs(q.x - p.x) < 1.2 && len(q.x - p.x, q.z - p.z) < 1.05 && p.y < 0.9) ouvre(s, i); });
    for (const q of s.pail) { if (q.cd > 0) { q.cd -= DT; continue; } if (!q.pris && Math.abs(q.x - p.x) < 1 && len(q.x - p.x, q.z - p.z) < 0.95) { q.pris = true; s.stats.pail++; ev(s, 'pail', { x: q.x, z: q.z, n: s.stats.pail }); } }
    L.steles.forEach((q, i) => { const v = s.grav[i]; if (v.lue) return; if (len(q.x - p.x, q.z - p.z) < 2.3) { v.prog += DT; if (v.prog > 0.45) { v.lue = ++s.stats.grav; ev(s, 'grav', { i, n: v.lue, x: q.x, z: q.z, txt: CONTES[v.lue - 1] }); } } });
  }
  function act1(s) {
    const p = s.p, L = s.L; p.lightK = -1;
    for (const b of s.bois) { if (b.cd > 0) b.cd -= DT; else if (b.st === 'sol' && !p.bois && p.cold <= 0 && len(b.x - p.x, b.z - p.z) < 1.15) { b.st = 'porte'; p.bois = true; s.seekT = 0; ev(s, 'bois', { n: s.bois.filter((o) => o.st === 'porte' || o.st === 'brule').length }); } }
    L.braz.forEach((b, i) => { const B = s.braz[i]; if (B.lit) return; const d = len(b.x - p.x, b.z - p.z);
      if (d < C.BRAZ_NEAR && p.bois && p.y <= 0 && p.cold <= 0 && len(p.vx, p.vz) < 1.0) { B.prog += DT / C.BRAZ_LIGHT; p.lightK = i; if (B.prog >= 1) { B.lit = true; s.stats.braz++; s.seekT = 0; p.bois = false; s.bois.find((o) => o.st === 'porte').st = 'brule'; ev(s, 'brazLit', { i }); } }
      else if (d >= C.BRAZ_NEAR) B.prog = Math.max(0, B.prog - DT * 0.35); });   // s'écarter un instant ne perd presque rien ; un coup, si
    if (s._hit) s.braz.forEach((B) => { if (!B.lit) B.prog = 0; });
    if (s.braz.every((B) => B.lit)) { setPhase(s, 'trans1'); menage(s); s.g.roar = 2.2; ev(s, 'roar'); }
  }
  function act2(s) {
    const p = s.p, T = s.L.table;
    s.lamps.forEach((l, i) => { if (l.cd > 0) { l.cd -= DT; return; } if (l.st === 'sol' && p.lan.length < C.MAXL && p.cold <= 0 && Math.abs(l.x - p.x) < 1.2 && len(l.x - p.x, l.z - p.z) < 1.1) { l.st = 'porte'; p.lan.push(i); s.seekT = 0; ev(s, 'pick', { i, n: p.lan.length }); } });
    if (p.poseT > 0) p.poseT -= DT;
    if (p.lan.length && p.poseT <= 0) { const qx = cl(p.x, T.x - T.hx, T.x + T.hx), qz = cl(p.z, T.z - T.hz, T.z + T.hz);
      if (len(p.x - qx, p.z - qz) < 1.35) { const i = p.lan.shift(), l = s.lamps[i]; l.st = 'pose'; l.slot = s.lant.placed++; s.stats.lant++; p.poseT = 0.28; s.seekT = 0; ev(s, 'place', { i, slot: l.slot });
        if (s.lant.placed >= C.LANTERNS) { setPhase(s, 'trans2'); s.gust = null; menage(s); s.pebs.forEach((q) => { q.sleep = true; }); s.g.roar = 1.2; ev(s, 'tired'); } } }
  }
  function act3(s) {
    const p = s.p, L = s.L;
    if (!p.flame && p.cold <= 0) L.braz.forEach((b) => { if (len(b.x - p.x, b.z - p.z) < C.BRAZ_NEAR + 0.2) { p.flame = true; ev(s, 'flame'); } });
    const g = s.g; g.spinT -= DT; if (g.spinT <= 0) { g.spin = -g.spin; g.spinT = 7 + s.rng() * 4; ev(s, 'turn'); }
    g.rot += g.spin * (0.16 + 0.025 * s.cracks.i) * DT;
  }
  // ---------- le score détaillé
  const PTS = { braz: 150, lant: 125, crack1: 250, crack2: 150, pail: 25, grav: 100, sleep: 30, sleepMax: 12, jump: 15, jumpMax: 30, clean: 250, noCold: 400, cold: -150, sec: 4, budget: 480 };
  function scoreOf(s) {
    const st = s.stats, t = Math.round(st.playT), rest = Math.max(0, PTS.budget - t), cleanN = st.hitsAct.filter((h, i) => h === 0 && (i < 2 || s.phase === 'fin' || s.over)).length;
    const d = [
      ['Braseros rallumés', `${st.braz} / 4`, st.braz * PTS.braz],
      ['Lanternes rapportées', `${st.lant} / ${C.LANTERNS}`, st.lant * PTS.lant],
      ['Fissures rallumées', `${st.crack1 + st.crack2} / ${C.CRACKS}` + (st.crack1 ? ` (${st.crack1} du premier coup)` : ''), st.crack1 * PTS.crack1 + st.crack2 * PTS.crack2],
      ['Paillettes de l’Étoile', `${st.pail} / ${C.PAILLETTES}`, st.pail * PTS.pail],
      ['Gravures retrouvées', `${st.grav} / ${C.GRAVURES}`, st.grav * PTS.grav],
      ['Cailloux endormis', String(st.sleep), Math.min(PTS.sleepMax, st.sleep) * PTS.sleep],
      ['Ondes sautées', String(st.jumps), Math.min(PTS.jumpMax, st.jumps) * PTS.jump],
      ['Actes sans un coup', `${cleanN} / 3`, cleanN * PTS.clean],
      [st.colds ? 'Coups de froid' : 'Jamais eu froid', st.colds ? `${st.colds}` : 'bravo', st.colds ? Math.max(-PTS.noCold, st.colds * PTS.cold) : PTS.noCold],
      ['Temps', `${Math.floor(t / 60)} min ${String(t % 60).padStart(2, '0')}`, s.phase === 'fin' || s.over ? rest * PTS.sec : 0]
    ];
    return { total: Math.max(0, d.reduce((a, x) => a + x[2], 0)), detail: d, live: d.slice(0, 7).reduce((a, x) => a + x[2], 0) };
  }
  const GRADES = [['S', 5600], ['A', 4600], ['B', 3600]];
  function finish(s) { s.over = true; const r = scoreOf(s); s.score = r.total; s.detail = r.detail; s.grade = (GRADES.find(([, v]) => r.total >= v) || ['C'])[0]; ev(s, 'over', { score: r.total }); }

  const API = { C, DT, PTS, GRADES, LIEUX, NOEUDS, CONTES, crackPos, winOf, makeLevel, create, step, scoreOf, finish, hash, rng, angDiff, len, cl, sheltered, gR, actNum, lieuDe, pointMur, distMurs, muraille, champ, caseDe, resteDe, portee, GN, G0 };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.GolemSim = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
