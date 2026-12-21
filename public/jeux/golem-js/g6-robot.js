// La nuit du Golem · le robot : il joue avec les mêmes gestes qu'un joueur (direction, saut, lancer). Sert aux essais,
// au calibrage des mentions (tools/golem/calibrer.mjs, sous Node) et au film de l'épisode 18. Il ne lit que ce qu'un joueur voit :
// la petite carte (ce qui reste dans chaque lieu), les étincelles quand il s'approche, les tas de neige, les paillettes proches.
(function (root) {
  'use strict';
  const PROFILES = {
    expert: { react: 0.12, jitter: 0.035, aim: 0.03, slack: 0.15, hesit: 0.0, flair: 1.25, detour: 6.5, pause: 0.0 },
    bon: { react: 0.28, jitter: 0.07, aim: 0.08, slack: 0.4, hesit: 0.08, flair: 1.0, detour: 5.0, pause: 0.7 },
    moyen: { react: 0.45, jitter: 0.11, aim: 0.14, slack: 0.8, hesit: 0.18, flair: 0.75, detour: 3.6, pause: 1.5 }
  };
  function make(G, profile = 'expert', seed = 1) {
    const P = PROFILES[profile] || PROFILES.expert, C = G.C, len = G.len, R = G.rng(seed * 7919 + 13);
    const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += R(); return (u - 3) / Math.sqrt(0.5); };
    const st = { seen: new Map(), cle: '', D: null, tD: -9, pauseT: 0, scout: {}, bloque: 0, px: 0, pz: 0, tB: 0, fuite: 0, fa: 0, det: null, detT: 0, evite: new Set() };
    // un danger n'est « vu » qu'au bout du temps de réaction
    const seen = (o, s) => { if (!st.seen.has(o)) st.seen.set(o, s.t); return s.t - st.seen.get(o) >= P.react; };
    // les points d'où l'on voit tout un lieu
    const VUES = [0, 1, 2, 3, 4].map((l) => { if (!l) return [[7, 7], [-7, 7], [-7, -7], [7, -7]].map(([x, z]) => ({ x, z })); const a = [0, Math.PI / 2, 0, -Math.PI / 2, Math.PI][l]; return [[-0.42, 27], [0, 25], [0.42, 27], [0.3, 19], [-0.3, 19]].map(([d, r]) => ({ x: Math.cos(a + d) * r, z: Math.sin(a + d) * r })); });
    // où chercher : le lieu le plus proche où la petite carte annonce encore quelque chose, puis tas après tas (ou point de vue après point de vue)
    function cherche(s) {
      const p = s.p, reste = G.resteDe(s), ici = G.lieuDe(p.x, p.z); let lieu = -1, bd = 1e9;
      for (let l = 0; l < 5; l++) { if (!reste[l]) continue; const N = G.NOEUDS[l], d = l === ici ? 0 : len(N.x - p.x, N.z - p.z) + (l === st.lieu ? -6 : 0); if (d < bd) { bd = d; lieu = l; } }
      if (lieu < 0) return null; st.lieu = lieu;
      if (s.phase === 'acte1') { let b = null, b0 = 1e9; s.L.tas.forEach((q, i) => { if (q.lieu !== lieu || s.tas[i].ouvert || st.evite.has('t' + i)) return; const d = len(q.x - p.x, q.z - p.z); if (d < b0) { b0 = d; b = q; st.vise = 't' + i; } }); if (b) return { x: b.x, z: b.z }; }
      const V = VUES[lieu], cle = s.phase + lieu; st.scout[cle] = st.scout[cle] || new Set(); let b = null, b0 = 1e9;
      V.forEach((v, i) => { const d = len(v.x - p.x, v.z - p.z); if (d < 2) st.scout[cle].add(i); if (st.scout[cle].has(i)) return; if (d < b0) { b0 = d; b = v; } });
      if (!b) st.scout[cle].clear(); return b || V[0];
    }
    function goalOf(s) {
      const p = s.p, L = s.L, T = L.table, g = s.g, h = s.hint;
      const front = (b, k) => { const dx = b.x - g.x, dz = b.z - g.z, d = len(dx, dz) || 1; return { x: b.x + dx / d * k, z: b.z + dz / d * k }; };
      const versTable = () => ({ x: G.cl(p.x, T.x - T.hx + 0.4, T.x + T.hx - 0.4), z: p.z > T.z ? T.z + T.hz + 0.75 : T.z - T.hz - 0.75 });
      const montre = h && !h.sur && h.d < Math.min(G.portee(s) * P.flair, 40);
      if (s.phase === 'acte1') { if (p.bois) { const c = front(h, 1.1); if (len(c.x, c.z) > C.RI - 1.6) { const r = (C.RI - 1.7) / len(c.x, c.z); c.x *= r; c.z *= r; } return Object.assign(c, { stop: true, x0: h.x, z0: h.z }); } return montre ? { x: h.x, z: h.z } : cherche(s); }
      if (s.phase === 'acte2') { const dT = len(T.x - p.x, T.z - p.z), n = p.lan.length; if (h && h.sur) return versTable();
        if (montre) return n && dT < h.d - 3 && dT < 12 ? versTable() : { x: h.x, z: h.z };
        return n >= 2 || (n && dT < 14) ? versTable() : cherche(s); }
      if (s.phase === 'acte3') { if (!p.flame) { let b = null, bd = 1e9; L.braz.forEach((o) => { const d = len(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; b = o; } }); const r = len(b.x, b.z); return { x: b.x * (r - 1.0) / r, z: b.z * (r - 1.0) / r }; }
        const c = G.crackPos(s, s.cracks.i), a = c.a + g.spin * 0.25; return { x: Math.cos(a) * 7.2, z: Math.sin(a) * 7.2, aim: true }; }
      return null;
    }
    // une paillette ou une gravure tout près : on fait le détour
    function detour(s) {
      const p = s.p; if (s.phase === 'acte3' || (s.phase === 'acte1' && p.lightK >= 0)) return null; if (st.det && (st.detT > 5 || st.det.q.pris || st.det.q.lue)) { if (st.detT > 5) st.evite.add(st.det.q); st.det = null; }
      if (!st.det) { let b = null, bd = P.detour; const vu = (q, x, z) => { const d = len(x - p.x, z - p.z); if (d < bd && !st.evite.has(q) && !G.muraille(p.x, p.z, x, z)) { bd = d; b = { q, x, z }; } };
        s.pail.forEach((q) => { if (!q.pris) vu(q, q.x, q.z); }); s.L.steles.forEach((q, i) => { if (!s.grav[i].lue) vu(s.grav[i], q.x + Math.cos(q.a) * 1.5, q.z + Math.sin(q.a) * 1.5); }); st.det = b; st.detT = 0; }
      if (st.det) st.detT += G.DT; return st.det;
    }
    // aller vers le but en suivant le chemin le plus court à pied, en faisant le tour du Golem
    function steer(s, goal) {
      const p = s.p, g = s.g, d = len(goal.x - p.x, goal.z - p.z); if (d < 0.25) return [0, 0];
      const cle = `${Math.round(goal.x)},${Math.round(goal.z)}`; if (cle !== st.cle || s.t - st.tD > 0.6) { st.cle = cle; st.tD = s.t; st.D = G.champ(s.L, goal.x, goal.z, (x, z) => { const e = len(x - g.x, z - g.z); return e < G.gR(s) + 0.6 ? 60 : e < 7.5 ? (7.5 - e) * 0.5 : 0; }); }
      let tx = goal.x, tz = goal.z; const N = G.GN;
      if (d > 1.6) { let k = G.caseDe(p.x, p.z), i = k % N, j = (k - i) / N, x = p.x, z = p.z, pas = 0; if (st.D[k] > 1e8) { let bk = -1, bv = 1e9; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const q = (j + b) * N + i + a, v = (st.D[q] ?? 1e9) + len(a, b); if (v < bv) { bv = v; bk = q; } } if (bk >= 0) { k = bk; i = k % N; j = (k - i) / N; } }
        tx = i + G.G0; tz = j + G.G0;
        while (pas++ < 6) { let bk = -1, bv = st.D[k]; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = (j + b) * N + i + a; if (i + a < 0 || i + a >= N || j + b < 0 || j + b >= N) continue; if (a && b && (st.D[j * N + i + a] > 1e8 || st.D[(j + b) * N + i] > 1e8)) continue; if (st.D[q] < bv - 1e-4) { bv = st.D[q]; bk = q; } }
          if (bk < 0) { if (pas > 1) { tx = goal.x; tz = goal.z; } break; } k = bk; i = k % N; j = (k - i) / N; x = i + G.G0; z = j + G.G0; if (pas > 1 && !libre(s, p.x, p.z, x, z)) break; tx = x; tz = z; } }
      let mx = tx - p.x, mz = tz - p.z; const m = len(mx, mz) || 1; mx /= m; mz /= m;
      const k = d < 1.6 ? Math.min(1, d / 0.8) : 1; return [mx * k, mz * k];
    }
    function libre(s, x0, z0, x1, z1) { const d = len(x1 - x0, z1 - z0), n = Math.ceil(d / 0.4); for (let i = 1; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; if (st.D[G.caseDe(x, z)] > 1e8 || len(x - s.g.x, z - s.g.z) < G.gR(s) + 0.7) return false; } return true; }
    function decide(s) {
      const p = s.p, g = s.g, out = { mx: 0, mz: 0, jump: false, throw: false };
      if (s.over || p.cold > 0) return out;
      // hésiter un instant quand l'objectif change (lire, regarder la carte)
      const etape = `${s.phase}|${p.bois}|${p.lan.length}|${s.stats.braz}|${s.cracks.i}`; if (etape !== st.etape) { st.etape = etape; st.pauseT = P.pause * (0.5 + R()); st.evite.forEach((k) => { if (typeof k === 'string') st.evite.delete(k); }); } if (st.pauseT > 0) st.pauseT -= G.DT;
      const goal = goalOf(s), det = goal && !goal.aim && (!goal.stop || len(goal.x - p.x, goal.z - p.z) > 3) ? detour(s) : null, but = det || goal;
      if (but && st.pauseT <= 0) { const [mx, mz] = steer(s, but); out.mx = mx; out.mz = mz; }
      if (goal && goal.stop && !det && len(goal.x0 - p.x, goal.z0 - p.z) < C.BRAZ_NEAR - 0.35) { out.mx = out.mz = 0; }
      // coincé : un pas de côté
      if (s.t - st.tB > 0.8) { const imm = len(p.x - st.px, p.z - st.pz) < 0.35 && len(out.mx, out.mz) > 0.5; st.bloque = imm ? st.bloque + 1 : 0; st.px = p.x; st.pz = p.z; st.tB = s.t; if (st.bloque >= 2) { st.fuite = 0.6; st.fa = R() * Math.PI * 2; if (st.vise) st.evite.add(st.vise); if (st.det) { st.evite.add(st.det.q); st.det = null; } st.bloque = 0; } }
      if (st.fuite > 0) { st.fuite -= G.DT; out.mx = Math.cos(st.fa); out.mz = Math.sin(st.fa); }
      // fuir les zones annoncées (poing, glaçons)
      let fx = 0, fz = 0;
      for (const f of s.fists) if (!f.stomp && !f.done && seen(f, s)) { const dx = p.x - f.x, dz = p.z - f.z, d = len(dx, dz) || 0.01; if (d < f.r + 0.45 + P.slack * 0.5) { fx += dx / d; fz += dz / d; } }
      for (const c of s.ices) if (!c.done && seen(c, s)) { const dx = p.x - c.x, dz = p.z - c.z, d = len(dx, dz) || 0.01; if (d < c.r + 0.6) { fx += dx / d; fz += dz / d; } }
      if (fx || fz) { const n = len(fx, fz) || 1; out.mx = fx / n; out.mz = fz / n; }
      // sauter au bon moment : ondes, balayages, cailloux tout près
      let need = 1e9;
      for (const w of s.waves) { if ((!w.small && !seen(w, s)) || w.mur) continue; const d = len(p.x - w.x, p.z - w.z); if (d > w.r - 0.3 && d - w.r < 4 && d < w.max && !G.muraille(w.x, w.z, p.x, p.z)) { const tt = (d - w.r) / w.v; if (tt < need) need = tt; } }
      for (const f of s.fists) if (!f.done && !f.stomp && seen(f, s)) { const d = len(p.x - f.x, p.z - f.z), arr = Math.max(d, f.r + 0.5); if (arr < f.r + 4.2) { const tt = f.t + (arr - f.r) / 6.0; if (tt < need) need = tt; } }
      for (const w of s.sweeps) { if (!seen(w, s)) continue; const d = len(p.x, p.z); if (d < w.r0 || d > w.r1) continue; const pa = Math.atan2(p.z, p.x), da = G.angDiff(pa, w.a0) * w.dir; if (da < -0.2 || da > w.span + 0.2) continue;
        const tt = w.t + Math.max(0, da / w.span - w.run) * 0.55; if (tt < need) need = tt; }
      for (const q of s.pebs) if (!q.sleep && q.stun <= 0 && seen(q, s)) { const d = len(q.x - p.x, q.z - p.z), vr = -((q.x - p.x) * q.vx + (q.z - p.z) * q.vz) / (d || 1); if (vr > 0.5) { const tt = (d - q.r - C.PR - 0.1) / (vr + len(p.vx, p.vz) * 0.3); if (tt < need) need = tt; } }
      if (st.noise === undefined) st.noise = P.jitter * gauss();
      if (need < 1e8 && p.y <= 0 && need - 0.19 + st.noise <= 0) { out.jump = true; st.noise = undefined; }
      // boules de neige sur les cailloux éveillés, flamme dans la fissure au bon moment
      if (s.phase !== 'acte3') { for (const q of s.pebs) if (!q.sleep && seen(q, s)) { const d = len(q.x - p.x, q.z - p.z); if (d < 9 && R() < 0.06) { const e = P.aim * gauss(); out.throw = true; out.ax = q.x + q.vx * d / 15 - p.x + e * d; out.az = q.z + q.vz * d / 15 - p.z - e * d; break; } } }
      else if (p.flame && goal && goal.aim) { const c = G.crackPos(s, s.cracks.i), d = len(p.x - c.x, p.z - c.z), dg = len(goal.x - p.x, goal.z - p.z);
        if (dg < 1.6 && Math.abs(G.angDiff(Math.atan2(p.z, p.x), c.a)) < 0.8) { out.mx *= 0.2; out.mz *= 0.2;
          const arrive = (g.breath + (0.35 + d * 0.028) / C.BREATH) % 1, target = (C.WIN0 + C.WIN1) / 2 + P.jitter * 2 * gauss() / C.BREATH;
          if (Math.abs(arrive - target) < 0.02 && R() > P.hesit) { out.throw = true; out.ax = c.x - p.x; out.az = c.z - p.z; } } }
      return out;
    }
    return { decide, profile: P, etat: st };
  }
  // une partie entière sans dessin
  function simulate(G, day, opts = {}) {
    const s = G.create(day), bot = make(G, opts.profile || 'expert', opts.seed || 1); let n = 0;
    while (!s.over && n < 120 * 900) { G.step(s, bot.decide(s)); if (opts.suivi) opts.suivi(s); s.events.length = 0; n++; }
    if (!s.over) G.finish(s);
    return { score: s.score, grade: s.grade, playT: s.stats.playT, total: s.t, stats: s.stats, detail: s.detail, phase: s.phase };
  }
  const API = { PROFILES, make, simulate };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.GolemBot = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
