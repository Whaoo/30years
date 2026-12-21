// La nuit du Golem (porte 24) · la partie, sans aucun dessin : tourne aussi sous Node (robot, calibrage).
// Unités : mètres et secondes. Pas fixe de 1/120 s. Le sol est le plan (x, z) ; le nord (la tablée) est en z négatif.
// Trois actes : 1. le réveil (rallumer les 4 braseros), 2. la tempête (porter les lanternes à la tablée),
// 3. le cœur (lancer une flamme dans chaque fissure, au moment où il inspire). Jamais de fin brutale : à zéro de chaleur,
// Flocon se réchauffe au brasero allumé le plus proche (et perd des points), la partie va toujours au bout.
(function (root) {
  'use strict';
  const DT = 1 / 120, TAU = Math.PI * 2;
  const C = {
    ARENA: 17, PR: 0.36, SPEED: 4.8, CARRY: 0.84, ACC: 38,
    JUMP_V: 5.4, G: 19.5,                 // un saut : ~0,55 s en l'air, plus de 0,35 m pendant ~0,4 s
    GR: 3.4, GR_KNEEL: 4.1,               // rayon du Golem debout, à genoux
    BRAZ_R: 12.4, BRAZ_N: 4, BRAZ_LIGHT: 2.4, BRAZ_NEAR: 1.8, BRAZ_HOT: 3.2,
    LANTERNS: 8, TABLE: { x: 0, z: -14.6, hx: 3.4, hz: 0.75 },
    CRACKS: 6, BREATH: 3.1, WIN0: 0.58, WIN1: 0.88,   // fenêtre d'inspiration : phase 0,58 → 0,88 du souffle
    HIT_FIST: 25, HIT_WAVE: 18, HIT_ICE: 15, HIT_PEB: 14, HIT_SWEEP: 20, INV: 1.1,
    COLD_T: 2.6, START: { x: 0, z: 13 }
  };
  // ---------- hasard du jour (identique sur tous les appareils)
  function hash(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let s = seed >>> 0; const f = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.range = (a, b) => a + (b - a) * f(); f.pick = (arr) => arr[Math.floor(f() * arr.length)]; return f; }
  const cl = (x, a, b) => Math.min(b, Math.max(a, x)), len = (x, z) => Math.hypot(x, z);
  const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

  // ---------- la cour du jour : braseros, blocs de glace, lanternes, fissures, rythme du Golem
  function makeLevel(day) {
    const R = rng(hash(day + '|golem|v1'));
    const braz = [-35, -145, 145, 35].map((a) => { const r = (a + R.range(-12, 12)) * Math.PI / 180; return { x: Math.cos(r) * C.BRAZ_R, z: Math.sin(r) * C.BRAZ_R, r: 0.75 }; });
    const T = C.TABLE, avoid = [...braz, { x: C.START.x, z: C.START.z, r: 2.2 }, { x: T.x, z: T.z, r: 4.2 }];
    const blocks = [];
    for (let k = 0; k < 400 && blocks.length < 6; k++) {
      const a = R() * TAU, r = R.range(7.2, 14.2), b = { x: Math.cos(a) * r, z: Math.sin(a) * r, r: R.range(1.0, 1.35), h: R.range(1.4, 2.4), rot: R() * TAU };
      if (avoid.concat(blocks).every((o) => len(o.x - b.x, o.z - b.z) > o.r + b.r + 2.4)) blocks.push(b);
    }
    // les lanternes tombées : chacune loin de la précédente, jamais dans un bloc ni trop près de la tablée
    const lant = []; let last = { x: T.x, z: T.z };
    for (let k = 0; k < 2000 && lant.length < C.LANTERNS; k++) {
      const a = R() * TAU, r = R.range(6.0, 15.6), p = { x: Math.cos(a) * r, z: Math.sin(a) * r };
      if (len(p.x - T.x, p.z - T.z) < 7.5 || len(p.x - last.x, p.z - last.z) < 8) continue;
      if (blocks.concat(braz).some((o) => len(o.x - p.x, o.z - p.z) < o.r + 1.4)) continue;
      lant.push(p); last = p;
    }
    // les fissures : six faces du Golem (tous les 60°), dans un ordre tiré au sort, deux faces voisines jamais à la suite
    const faces = [0, 1, 2, 3, 4, 5], order = [];
    while (order.length < C.CRACKS) { const f = R.pick(faces.filter((x) => !order.includes(x) && (order.length === 0 || Math.abs(x - order[order.length - 1]) % 5 > 1 || order.length >= 5))); order.push(f === undefined ? faces.find((x) => !order.includes(x)) : f); }
    const off = R() * TAU;
    const cracks = order.map((f, i) => ({ a: off + f * TAU / 6, y: [2.2, 4.6, 3.4, 5.4, 2.8, 4.0][i] }));
    const plan = { atk1: [], atk2: [], gusts: [], seed: hash(day + '|golem|atk') };
    for (let i = 0; i < 60; i++) plan.atk1.push(R() < 0.62 ? 'fist' : 'stomp');
    for (let i = 0; i < 80; i++) plan.atk2.push(R.pick(['fist', 'fist', 'stomp', 'ice', 'peb']));
    for (let i = 0; i < 30; i++) plan.gusts.push({ a: R() * TAU, wait: R.range(8.5, 12.5) });
    plan.atk3 = []; for (let i = 0; i < 40; i++) plan.atk3.push(i % 2 === 0 ? 'sweep' : R.pick(['ice', 'stomp', 'sweep']));
    return { day, braz, blocks, lant, cracks, plan, table: T };
  }

  // ---------- une partie
  function create(day, opts = {}) {
    const L = makeLevel(day);
    const s = {
      L, t: 0, phase: 'intro', phaseT: 0, over: false, rng: rng(L.plan.seed),
      p: { x: C.START.x, z: C.START.z, vx: 0, vz: 0, y: 0, vy: 0, face: -Math.PI / 2, warm: 100, inv: 0, cold: 0, carry: -1, flame: false, step: 0, moving: false, lightK: -1 },
      g: { face: Math.PI / 2, st: 'idle', atk: null, timer: 3.0, n1: 0, n2: 0, kneel: 0, roar: 0, breath: 0, eyes: 0, sitT: 0, hitFlash: 0, rot: 0, spin: 1, spinT: 8 },
      braz: L.braz.map(() => ({ lit: false, prog: 0, out: 0 })),
      fists: [], waves: [], ices: [], pebs: [], balls: [], flames: [], sweeps: [], gust: null, gustI: 0, gustT: 9,
      lant: { i: 0, onGround: null, placed: 0 }, cracks: { i: 0, missed: false, lit: [] },
      stats: { braz: 0, lant: 0, crack1: 0, crack2: 0, sleep: 0, jumps: 0, colds: 0, hits: 0, hitsAct: [0, 0, 0], kinds: {}, time: 0, playT: 0 },
      events: [], score: 0, detail: null, budget: opts.budget || 420
    };
    return s;
  }
  // la fissure i : à genoux, le Golem pivote lentement sur lui-même, ses fissures tournent avec lui
  function crackPos(s, i) { const c = s.L.cracks[i], a = c.a + s.g.rot, r = C.GR_KNEEL - 0.2; return { a, x: Math.cos(a) * r, z: Math.sin(a) * r, y: c.y }; }
  const winOf = (s) => { const k = s.cracks.i / (C.CRACKS - 1), w = 0.30 - 0.08 * k, mid = (C.WIN0 + C.WIN1) / 2; return [mid - w / 2, mid + w / 2]; };
  const ev = (s, type, o = {}) => s.events.push(Object.assign({ type, t: s.t }, o));
  const gR = (s) => (s.g.kneel > 0.5 ? C.GR_KNEEL : C.GR);
  const actNum = (s) => (s.phase === 'acte1' ? 1 : s.phase === 'acte2' ? 2 : s.phase === 'acte3' ? 3 : 0);
  function setPhase(s, ph) { s.phase = ph; s.phaseT = 0; s.stats.at = s.stats.at || {}; s.stats.at[ph] = Math.round(s.t); ev(s, 'phase', { phase: ph }); }

  // ---------- coups reçus
  function hurt(s, dmg, from, kind) {
    const p = s.p; if (p.inv > 0 || p.cold > 0) return false;
    p.warm = Math.max(0, p.warm - dmg); p.inv = C.INV; s.stats.hits++; s._hit = true; s.stats.kinds[kind] = (s.stats.kinds[kind] || 0) + 1; const a = actNum(s); if (a) s.stats.hitsAct[a - 1]++;
    if (from) { const dx = p.x - from.x, dz = p.z - from.z, d = len(dx, dz) || 1; p.vx += dx / d * 6; p.vz += dz / d * 6; }
    ev(s, 'hit', { kind, x: p.x, z: p.z });
    if (p.carry >= 0) dropLantern(s);
    if (p.warm <= 0) { p.cold = C.COLD_T; p.flame = false; s.stats.colds++; ev(s, 'cold', { x: p.x, z: p.z }); }
    return true;
  }
  function dropLantern(s) { const p = s.p; s.lant.onGround = { x: cl(p.x, -15, 15), z: p.z, i: p.carry }; p.carry = -1; ev(s, 'drop', { x: p.x, z: p.z }); }
  function warmSpot(s) {   // le brasero allumé le plus proche, sinon le départ
    let best = null, bd = 1e9; s.L.braz.forEach((b, i) => { if (!s.braz[i].lit) return; const d = len(b.x - s.p.x, b.z - s.p.z); if (d < bd) { bd = d; best = b; } });
    if (!best) return { x: C.START.x, z: C.START.z };
    const a = Math.atan2(best.z, best.x), r = len(best.x, best.z) - 1.6; return { x: Math.cos(a) * r, z: Math.sin(a) * r };
  }

  // ---------- collisions de Flocon
  function collide(s) {
    const p = s.p, L = s.L, push = (o, r) => { const dx = p.x - o.x, dz = p.z - o.z, d = len(dx, dz); if (d < r && d > 1e-6) { p.x = o.x + dx / d * r; p.z = o.z + dz / d * r; const vn = (p.vx * dx + p.vz * dz) / d; if (vn < 0) { p.vx -= vn * dx / d; p.vz -= vn * dz / d; } } };
    push({ x: 0, z: 0 }, gR(s) + C.PR);
    L.blocks.forEach((b) => push(b, b.r + C.PR)); L.braz.forEach((b) => push(b, b.r + C.PR));
    const T = L.table, qx = cl(p.x, T.x - T.hx, T.x + T.hx), qz = cl(p.z, T.z - T.hz, T.z + T.hz); if (len(p.x - qx, p.z - qz) < C.PR) push({ x: qx, z: qz }, C.PR);
    const d = len(p.x, p.z); if (d > C.ARENA - C.PR) { p.x *= (C.ARENA - C.PR) / d; p.z *= (C.ARENA - C.PR) / d; }
  }
  // un bloc de glace abrite-t-il ce point du vent qui souffle dans la direction a ?
  function sheltered(s, x, z, a) { const ux = Math.cos(a), uz = Math.sin(a); return s.L.blocks.some((b) => { const dx = x - b.x, dz = z - b.z, along = dx * ux + dz * uz, lat = Math.abs(-dx * uz + dz * ux); return along > 0 && along < 4.2 && lat < b.r + 0.35; }); }

  // ---------- le Golem choisit son prochain coup
  function nextAttack(s) {
    const g = s.g, p = s.p, a = actNum(s);
    if (a === 1) {
      const lit = s.braz.filter((b) => b.lit).length; const kind = s.L.plan.atk1[g.n1++ % 60];
      g.timer = 3.3 - 0.25 * lit; launch(s, kind);
    } else if (a === 2) {
      const kind = s.L.plan.atk2[g.n2++ % 80]; g.timer = 2.7 - 0.06 * s.lant.placed; launch(s, kind);
    } else if (a === 3) {
      g.timer = 4.2 - 0.25 * s.cracks.i; launch(s, s.L.plan.atk3[g.n3 = (g.n3 || 0) + 1] || 'sweep');
    }
  }
  function launch(s, kind) {
    const p = s.p, g = s.g;
    if (kind === 'fist') {   // le poing : il vise là où est Flocon (à sa portée) ; un cercle de fissures dorées l'annonce
      const d = len(p.x, p.z) || 1, r = cl(d, 4.6, 12.9), tx = p.x / d * r + p.vx * 0.25, tz = p.z / d * r + p.vz * 0.25;
      s.fists.push({ x: tx, z: tz, r: 2.3, t: 1.1, T: 1.1, side: angDiff(Math.atan2(tz, tx), g.face) > 0 ? 1 : -1 }); ev(s, 'windup', { kind });
    } else if (kind === 'stomp') {   // les deux poings au sol : une onde part du Golem jusqu'aux remparts, à sauter
      s.fists.push({ x: 0, z: 0, r: 0, t: 1.3, T: 1.3, stomp: true }); ev(s, 'windup', { kind });
    } else if (kind === 'ice') {     // une volée de glaçons : leurs ombres grossissent au sol
      const n = 4 + Math.floor(s.rng() * 3);
      for (let i = 0; i < n; i++) { const a = s.rng() * TAU, r = i === 0 ? 0.2 : 1.6 + s.rng() * 3.4; const x = p.x + p.vx * 0.6 + Math.cos(a) * r, z = p.z + p.vz * 0.6 + Math.sin(a) * r; if (len(x, z) < C.ARENA - 0.6 && len(x, z) > gR(s) + 0.8) s.ices.push({ x, z, t: 1.25 + i * 0.12, T: 1.25 + i * 0.12, r: 0.85 }); }
      ev(s, 'windup', { kind });
    } else if (kind === 'peb') {     // un caillou grognon roule vers Flocon
      if (s.pebs.filter((q) => !q.sleep).length >= 3) return launch(s, 'fist');
      const a = Math.atan2(p.z, p.x) + (s.rng() - 0.5) * 1.2; s.pebs.push({ x: Math.cos(a) * (gR(s) + 0.6), z: Math.sin(a) * (gR(s) + 0.6), vx: 0, vz: 0, sleep: false, stun: 0.6, zz: 0, r: 0.48, age: 0 }); ev(s, 'peb');
    } else if (kind === 'sweep') {   // à genoux : le bras balaie un quart de la cour, à ras de neige (sauter par-dessus)
      const a0 = Math.atan2(p.z, p.x), dir = s.rng() < 0.5 ? 1 : -1;
      s.sweeps.push({ a0: a0 - dir * 1.05, dir, span: 2.1, t: 1.25, T: 1.25, run: 0, r0: gR(s) - 0.4, r1: 9.6 }); ev(s, 'windup', { kind });
    }
  }

  // ---------- un pas de la partie. in = { mx, mz (direction voulue, longueur ≤ 1), jump (appui), throw (appui), ax, az (visée) }
  function step(s, inp = {}) {
    s.t += DT; s.phaseT += DT; s._hit = false; const p = s.p, g = s.g, L = s.L;
    if (s.phase === 'intro') { g.roar = Math.max(0, g.roar - DT); if (s.phaseT > 3.2) { setPhase(s, 'acte1'); g.timer = 2.4; g.roar = 1.4; ev(s, 'roar'); } }
    const playing = s.phase === 'acte1' || s.phase === 'acte2' || s.phase === 'acte3';
    if (playing) s.stats.playT += DT;
    // ----- Flocon
    if (p.cold > 0) { p.cold -= DT; p.vx = p.vz = 0; if (p.cold <= 0) { const w = warmSpot(s); p.x = w.x; p.z = w.z; p.warm = 70; p.inv = 1.6; ev(s, 'warm', { x: p.x, z: p.z }); } }
    else if (playing || s.phase === 'intro' || s.phase === 'trans1' || s.phase === 'trans2') {
      let mx = inp.mx || 0, mz = inp.mz || 0; const m = len(mx, mz); if (m > 1) { mx /= m; mz /= m; }
      if (s.phase === 'intro' || s.phase === 'trans1' || s.phase === 'trans2') { mx *= 0.6; mz *= 0.6; }
      const sp = C.SPEED * (p.carry >= 0 ? C.CARRY : 1), k = Math.min(1, C.ACC * DT / sp);
      p.vx += (mx * sp - p.vx) * k * (p.y > 0 ? 0.5 : 1); p.vz += (mz * sp - p.vz) * k * (p.y > 0 ? 0.5 : 1);
      if (s.gust && s.gust.on > 0 && !sheltered(s, p.x, p.z, s.gust.a)) { p.vx += Math.cos(s.gust.a) * 7.5 * DT; p.vz += Math.sin(s.gust.a) * 7.5 * DT; }
      if (inp.jump && p.y <= 0 && playing) { p.vy = C.JUMP_V; p.y = 0.001; ev(s, 'jump'); }
      p.moving = m > 0.15; if (p.moving) { p.face = Math.atan2(mz, mx); p.step += DT * len(p.vx, p.vz) * 2.2; }
    }
    if (p.y > 0) { p.vy -= C.G * DT; p.y += p.vy * DT; if (p.y <= 0) { p.y = 0; p.vy = 0; ev(s, 'land'); } }
    p.x += p.vx * DT; p.z += p.vz * DT; collide(s); if (p.inv > 0) p.inv -= DT;
    // la chaleur revient près des braseros allumés
    let hot = false; L.braz.forEach((b, i) => { if (s.braz[i].lit && len(b.x - p.x, b.z - p.z) < C.BRAZ_HOT) hot = true; });
    if (hot && p.cold <= 0) p.warm = Math.min(100, p.warm + 9 * DT);
    p.hot = hot;
    // ----- le Golem
    g.breath = (g.breath + DT / C.BREATH) % 1; g.roar = Math.max(0, g.roar - DT); g.hitFlash = Math.max(0, g.hitFlash - DT);
    const want = Math.atan2(p.z, p.x); g.face += cl(angDiff(want, g.face), -1.1 * DT, 1.1 * DT);
    if (playing) { g.timer -= DT; if (g.timer <= 0 && playing && !s.fists.length && !s.sweeps.length) nextAttack(s); }
    // poings et piétinements
    for (const f of s.fists) { f.t -= DT; if (f.t <= 0 && !f.done) { f.done = true;
      if (f.stomp) { s.waves.push({ x: 0, z: 0, r: gR(s), v: 8.2, max: C.ARENA + 1, w: 0.55, hit: false, jumped: false }); ev(s, 'stomp'); }
      else { ev(s, 'fist', { x: f.x, z: f.z }); if (len(p.x - f.x, p.z - f.z) < f.r + C.PR * 0.5 && p.y < 0.45) hurt(s, C.HIT_FIST, f, 'fist'); s.waves.push({ x: f.x, z: f.z, r: f.r, v: 6.0, max: f.r + 4.2, w: 0.5, hit: false, jumped: false, small: true }); } } }
    s.fists = s.fists.filter((f) => f.t > -0.45);
    for (const w of s.waves) { w.r += w.v * DT; const d = len(p.x - w.x, p.z - w.z);
      if (!w.hit && Math.abs(d - w.r) < w.w) { if (p.y < 0.3) { w.hit = true; hurt(s, C.HIT_WAVE, w, 'wave'); } else if (!w.jumped) { w.jumped = true; s.stats.jumps++; ev(s, 'dodge'); } } }
    s.waves = s.waves.filter((w) => w.r < w.max);
    // glaçons
    for (const c of s.ices) { c.t -= DT; if (c.t <= 0 && !c.done) { c.done = true; ev(s, 'ice', { x: c.x, z: c.z }); if (len(p.x - c.x, p.z - c.z) < c.r) hurt(s, C.HIT_ICE, c, 'ice'); } }
    s.ices = s.ices.filter((c) => c.t > -0.8);
    // cailloux grognons : ils roulent vers Flocon ; une boule de neige les endort pour de bon
    for (const q of s.pebs) { q.age += DT; if (q.sleep) { q.zz += DT; q.vx *= 0.9; q.vz *= 0.9; q.x += q.vx * DT; q.z += q.vz * DT; continue; }
      if (q.stun > 0) { q.stun -= DT; q.x += q.vx * DT; q.z += q.vz * DT; q.vx *= 0.96; q.vz *= 0.96; continue; }
      const dx = p.x - q.x, dz = p.z - q.z, d = len(dx, dz) || 1, sp = 3.1 + 0.15 * s.lant.placed; q.vx += (dx / d * sp - q.vx) * 2.2 * DT; q.vz += (dz / d * sp - q.vz) * 2.2 * DT;
      q.x += q.vx * DT; q.z += q.vz * DT; const r0 = len(q.x, q.z); if (r0 > C.ARENA - 0.5) { q.x *= (C.ARENA - 0.5) / r0; q.z *= (C.ARENA - 0.5) / r0; }
      L.blocks.forEach((b) => { const bx = q.x - b.x, bz = q.z - b.z, bd = len(bx, bz); if (bd < b.r + q.r) { q.x = b.x + bx / bd * (b.r + q.r); q.z = b.z + bz / bd * (b.r + q.r); } });
      if (d < q.r + C.PR && p.y < 0.4) { if (hurt(s, C.HIT_PEB, q, 'peb')) { q.vx = -dx / d * 4; q.vz = -dz / d * 4; q.stun = 1.2; } }
      else if (d < q.r + C.PR + 0.2 && p.y >= 0.4 && !q.jumped) { q.jumped = true; s.stats.jumps++; ev(s, 'dodge'); } }
    s.pebs = s.pebs.filter((q) => !(q.sleep && q.zz > 25));
    // boules de neige (actes 1 et 2) et flammes (acte 3)
    if (inp.throw && playing && p.cold <= 0) throwSomething(s, inp);
    for (const b of s.balls) { b.x += b.vx * DT; b.z += b.vz * DT; b.life -= DT;
      for (const q of s.pebs) if (!q.sleep && len(q.x - b.x, q.z - b.z) < q.r + 0.3) { q.sleep = true; q.vx = b.vx * 0.15; q.vz = b.vz * 0.15; b.life = 0; s.stats.sleep++; ev(s, 'sleep', { x: q.x, z: q.z }); }
      if (len(b.x, b.z) < gR(s) || L.blocks.some((o) => len(o.x - b.x, o.z - b.z) < o.r)) b.life = 0; }
    s.balls = s.balls.filter((b) => b.life > 0);
    for (const f of s.flames) { f.t += DT; if (f.t >= f.T && !f.done) { f.done = true; resolveFlame(s, f); } }
    s.flames = s.flames.filter((f) => !f.done);
    // balayages du bras
    for (const w of s.sweeps) { if (w.t > 0) { w.t -= DT; continue; } w.run += DT / 0.55; const a = w.a0 + w.dir * w.span * Math.min(1, w.run), pa = Math.atan2(p.z, p.x), d = len(p.x, p.z);
      if (!w.hit && d > w.r0 && d < w.r1 && Math.abs(angDiff(pa, a)) < 0.16) { if (p.y < 0.4) { w.hit = true; hurt(s, C.HIT_SWEEP, { x: Math.cos(a - w.dir * 0.4) * d, z: Math.sin(a - w.dir * 0.4) * d }, 'sweep'); } else if (!w.jumped) { w.jumped = true; s.stats.jumps++; ev(s, 'dodge'); } }
      if (w.run >= 1 && !w.ended) { w.ended = true; ev(s, 'sweepEnd'); } }
    s.sweeps = s.sweeps.filter((w) => w.run < 1.3);
    // rafales (acte 2)
    if (s.phase === 'acte2') { s.gustT -= DT; if (!s.gust && s.gustT <= 0) { const G0 = L.plan.gusts[s.gustI++ % 30]; s.gust = { a: G0.a, warn: 1.7, on: 0 }; ev(s, 'gustWarn', { a: G0.a }); }
      if (s.gust) { if (s.gust.warn > 0) { s.gust.warn -= DT; if (s.gust.warn <= 0) { s.gust.on = 3.3; ev(s, 'gust', { a: s.gust.a }); } } else { s.gust.on -= DT; if (s.gust.on <= 0) { s.gustT = L.plan.gusts[s.gustI % 30].wait; s.gust = null; } } } }
    // ----- les objectifs
    if (s.phase !== 'acte1') p.lightK = -1;
    if (s.phase === 'acte1') act1(s); else if (s.phase === 'acte2') act2(s); else if (s.phase === 'acte3') act3(s);
    else if (s.phase === 'trans1' && s.phaseT > 4.2) { setPhase(s, 'acte2'); g.timer = 2.2; s.gustT = 6; s.lant.onGround = Object.assign({ i: 0 }, L.lant[0]); ev(s, 'lantern', { i: 0 }); }
    else if (s.phase === 'trans2') { g.kneel = Math.min(1, g.kneel + DT / 2.2); if (s.phaseT > 4.6) { setPhase(s, 'acte3'); g.timer = 4.5; ev(s, 'crack', { i: 0 }); } }
    else if (s.phase === 'fin') { g.eyes = Math.min(1, g.eyes + DT / 2.0); g.sitT += DT; if (s.phaseT > 9.5 && !s.over) finish(s);
      if (s.phaseT > 2.5) { const T0 = L.table, tx = T0.x - T0.hx + 1.2, tz = T0.z + T0.hz + 0.9, dx = tx - p.x, dz = tz - p.z, d = len(dx, dz); if (d > 0.2) { p.vx = dx / d * 3; p.vz = dz / d * 3; p.face = Math.atan2(dz, dx); p.step += DT * 6; } else { p.vx = p.vz = 0; p.face = -Math.PI / 2; } } }
    return s;
  }
  function throwSomething(s, inp) {
    const p = s.p, L = s.L;
    if (s.phase === 'acte3') { if (!p.flame) { ev(s, 'noflame'); return; }
      const c = crackPos(s, s.cracks.i), cx = c.x, cz = c.z, d = len(p.x - cx, p.z - cz);
      const pa = Math.atan2(p.z, p.x), facing = Math.abs(angDiff(pa, c.a)) < 0.95, inRange = d > 2.0 && d < 13.5;
      p.flame = false; const T = 0.35 + d * 0.028; s.flames.push({ x0: p.x, z0: p.z, x1: facing && inRange ? cx : p.x + (inp.ax ?? Math.cos(p.face)) * 6, z1: facing && inRange ? cz : p.z + (inp.az ?? Math.sin(p.face)) * 6, y1: facing && inRange ? c.y : 0.5, t: 0, T, ok: facing && inRange, i: s.cracks.i });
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
      if (s.cracks.i >= C.CRACKS) { setPhase(s, 'fin'); s.fists.length = 0; s.waves.length = 0; s.sweeps.length = 0; s.ices.length = 0; ev(s, 'win'); } else ev(s, 'crack', { i: s.cracks.i }); }
    else { s.cracks.missed = true; ev(s, 'miss', { early: f.ok && ph <= W[0], wrong: !f.ok });
      if (f.ok) { g.roar = 0.8; s.waves.push({ x: 0, z: 0, r: gR(s), v: 9.5, max: 11.5, w: 0.5, hit: false, jumped: false, small: true }); } }
  }
  function act1(s) {
    const p = s.p, L = s.L; p.lightK = -1;
    L.braz.forEach((b, i) => { const B = s.braz[i]; if (B.lit) return; const d = len(b.x - p.x, b.z - p.z);
      if (d < C.BRAZ_NEAR && p.y <= 0 && p.cold <= 0 && len(p.vx, p.vz) < 1.0) { B.prog += DT / C.BRAZ_LIGHT; p.lightK = i; if (B.prog >= 1) { B.lit = true; s.stats.braz++; ev(s, 'brazLit', { i }); } }
      else if (d >= C.BRAZ_NEAR) B.prog = Math.max(0, B.prog - DT * 0.35); });   // s'écarter un instant ne perd presque rien ; un coup, si
    if (s._hit) s.braz.forEach((B) => { if (!B.lit) B.prog = 0; });
    if (s.braz.every((B) => B.lit)) { setPhase(s, 'trans1'); s.fists.length = 0; s.g.roar = 2.2; ev(s, 'roar'); }
  }
  function act2(s) {
    const p = s.p, L = s.L, T = L.table, lg = s.lant.onGround;
    if (lg && p.carry < 0 && p.cold <= 0 && len(lg.x - p.x, lg.z - p.z) < 1.05) { p.carry = lg.i; s.lant.onGround = null; ev(s, 'pick', { i: p.carry }); }
    if (p.carry >= 0) { const qx = cl(p.x, T.x - T.hx, T.x + T.hx), qz = cl(p.z, T.z - T.hz, T.z + T.hz);
      if (len(p.x - qx, p.z - qz) < 1.25) { s.lant.placed++; s.stats.lant++; ev(s, 'place', { i: p.carry, slot: s.lant.placed - 1 }); p.carry = -1;
        if (s.lant.placed >= C.LANTERNS) { setPhase(s, 'trans2'); s.gust = null; s.fists.length = 0; s.ices.length = 0; s.pebs.forEach((q) => { q.sleep = true; }); s.g.roar = 1.6; ev(s, 'tired'); }
        else { s.lant.onGround = Object.assign({ i: s.lant.placed }, L.lant[s.lant.placed]); ev(s, 'lantern', { i: s.lant.placed }); } } }
  }
  function act3(s) {
    const p = s.p, L = s.L;
    if (!p.flame && p.cold <= 0) L.braz.forEach((b) => { if (len(b.x - p.x, b.z - p.z) < C.BRAZ_NEAR + 0.2) { p.flame = true; ev(s, 'flame'); } });
    const g = s.g; g.spinT -= DT; if (g.spinT <= 0) { g.spin = -g.spin; g.spinT = 7 + s.rng() * 4; ev(s, 'turn'); }
    g.rot += g.spin * (0.16 + 0.025 * s.cracks.i) * DT;
  }
  // ---------- le score détaillé
  const PTS = { braz: 150, lant: 150, crack1: 250, crack2: 150, sleep: 30, jump: 15, jumpMax: 30, clean: 250, noCold: 500, cold: -150, sec: 4, budget: 420 };
  function scoreOf(s) {
    const st = s.stats, t = Math.round(st.playT), rest = Math.max(0, PTS.budget - t), cleanN = st.hitsAct.filter((h, i) => h === 0 && (i < 2 || s.phase === 'fin' || s.over)).length;
    const d = [
      ['Braseros rallumés', `${st.braz} / 4`, st.braz * PTS.braz],
      ['Lanternes sur la tablée', `${st.lant} / ${C.LANTERNS}`, st.lant * PTS.lant],
      ['Fissures rallumées', `${st.crack1 + st.crack2} / ${C.CRACKS}` + (st.crack1 ? ` (${st.crack1} du premier coup)` : ''), st.crack1 * PTS.crack1 + st.crack2 * PTS.crack2],
      ['Cailloux endormis', String(st.sleep), st.sleep * PTS.sleep],
      ['Ondes sautées', String(st.jumps), Math.min(PTS.jumpMax, st.jumps) * PTS.jump],
      ['Actes sans un coup', `${cleanN} / 3`, cleanN * PTS.clean],
      [st.colds ? 'Coups de froid' : 'Jamais eu froid', st.colds ? `${st.colds}` : 'bravo', st.colds ? Math.max(-PTS.noCold, st.colds * PTS.cold) : PTS.noCold],
      ['Temps', `${Math.floor(t / 60)} min ${String(t % 60).padStart(2, '0')}`, s.phase === 'fin' || s.over ? rest * PTS.sec : 0]
    ];
    return { total: Math.max(0, d.reduce((a, x) => a + x[2], 0)), detail: d };
  }
  const GRADES = [['S', 5300], ['A', 4500], ['B', 3600]];
  function finish(s) { s.over = true; const r = scoreOf(s); s.score = r.total; s.detail = r.detail; s.grade = (GRADES.find(([, v]) => r.total >= v) || ['C'])[0]; ev(s, 'over', { score: r.total }); }

  const API = { C, DT, PTS, GRADES, crackPos, winOf, makeLevel, create, step, scoreOf, finish, hash, rng, angDiff, len, cl, sheltered, gR, actNum };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.GolemSim = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
