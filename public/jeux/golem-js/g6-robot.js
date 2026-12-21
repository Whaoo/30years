// La nuit du Golem · le robot : il joue avec les mêmes gestes qu'un joueur (direction, saut, lancer). Sert aux essais,
// au calibrage des mentions (tools/golem/calibrer.mjs, sous Node) et au film de l'épisode 18. Il ne lit que ce qu'un joueur voit.
(function (root) {
  'use strict';
  const PROFILES = {
    expert: { react: 0.12, jitter: 0.035, aim: 0.03, slack: 0.15, hesit: 0.0 },
    bon: { react: 0.28, jitter: 0.07, aim: 0.08, slack: 0.4, hesit: 0.08 },
    moyen: { react: 0.45, jitter: 0.11, aim: 0.14, slack: 0.8, hesit: 0.18 }
  };
  function make(G, profile = 'expert', seed = 1) {
    const P = PROFILES[profile] || PROFILES.expert, C = G.C, len = G.len, R = G.rng(seed * 7919 + 13);
    const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += R(); return (u - 3) / Math.sqrt(0.5); };
    const st = { jumpAt: -1, throwAt: -1, pause: 0, waitT: 0, seen: new Map() };
    // un danger n'est « vu » qu'au bout du temps de réaction
    const seen = (o, s) => { if (!st.seen.has(o)) st.seen.set(o, s.t); return s.t - st.seen.get(o) >= P.react; };
    function goalOf(s) {
      const p = s.p, L = s.L, T = L.table;
      const nearB = (pred) => { let best = null, bd = 1e9; L.braz.forEach((b, i) => { if (!pred(i)) return; const d = len(b.x - p.x, b.z - p.z); if (d < bd) { bd = d; best = b; } }); return best; };
      const front = (b, k = 1.15) => { const r = len(b.x, b.z); return { x: b.x * (r - k) / r, z: b.z * (r - k) / r }; };
      if (s.phase === 'acte1') { const b = nearB((i) => !s.braz[i].lit); return b ? Object.assign(front(b, -1.15), { stop: true }) : null; }   // derrière le brasero : hors de portée des poings
      if (s.phase === 'acte2') { if (p.carry >= 0) return { x: G.cl(p.x, T.x - T.hx + 0.4, T.x + T.hx - 0.4), z: T.z + T.hz + 0.7 }; const lg = s.lant.onGround; return lg ? { x: lg.x, z: lg.z } : null; }
      if (s.phase === 'acte3') { if (!p.flame) { const b = nearB((i) => s.braz[i].lit); return b ? front(b, 1.0) : null; }
        const c = G.crackPos(s, s.cracks.i), a = c.a + s.g.spin * 0.25; return { x: Math.cos(a) * 7.2, z: Math.sin(a) * 7.2, aim: true }; }
      return null;
    }
    // aller vers le but en contournant le Golem (par la tangente) et les blocs
    function steer(s, goal) {
      const p = s.p; let dx = goal.x - p.x, dz = goal.z - p.z; const d = len(dx, dz); if (d < 0.25) return [0, 0];
      const gr = G.gR(s) + 1.0, ux = dx / d, uz = dz / d, t = -(p.x * ux + p.z * uz), cx = p.x + ux * t, cz = p.z + uz * t;
      if (t > 0 && t < d && len(cx, cz) < gr) { // la ligne droite traverse le Golem : on tourne autour
        const a = Math.atan2(p.z, p.x), side = G.angDiff(Math.atan2(goal.z, goal.x), a) > 0 ? 1 : -1, r = Math.max(gr + 0.6, len(p.x, p.z));
        dx = Math.cos(a + side * 0.6) * r - p.x; dz = Math.sin(a + side * 0.6) * r - p.z; }
      let mx = dx, mz = dz; const m = len(mx, mz) || 1; mx /= m; mz /= m;
      for (const b of s.L.blocks.concat(s.L.braz)) { const bx = p.x - b.x, bz = p.z - b.z, bd = len(bx, bz); if (bd < b.r + 1.3) { mx += bx / bd * 0.8; mz += bz / bd * 0.8; } }
      const k = Math.min(1, d / 0.8); const n = len(mx, mz) || 1; return [mx / n * k, mz / n * k];
    }
    function decide(s) {
      const p = s.p, out = { mx: 0, mz: 0, jump: false, throw: false };
      if (s.over || p.cold > 0) return out;
      const goal = goalOf(s); if (goal) { const [mx, mz] = steer(s, goal); out.mx = mx; out.mz = mz; }
      if (goal && goal.stop && len(goal.x - p.x, goal.z - p.z) < 0.7) { out.mx = out.mz = 0; }
      // fuir les zones annoncées (poing, glaçons, balayage hors de portée si pas d'autre choix)
      let fx = 0, fz = 0;
      for (const f of s.fists) if (!f.stomp && !f.done && seen(f, s)) { const dx = p.x - f.x, dz = p.z - f.z, d = len(dx, dz) || 0.01; if (d < f.r + 0.45 + P.slack * 0.5) { fx += dx / d; fz += dz / d; } }
      for (const c of s.ices) if (!c.done && seen(c, s)) { const dx = p.x - c.x, dz = p.z - c.z, d = len(dx, dz) || 0.01; if (d < c.r + 0.6) { fx += dx / d; fz += dz / d; } }
      if (fx || fz) { const n = len(fx, fz); out.mx = fx / n; out.mz = fz / n; }
      // sauter au bon moment : ondes, balayages, cailloux tout près
      let need = 1e9;
      for (const w of s.waves) { if (!w.small && !seen(w, s)) continue; const d = len(p.x - w.x, p.z - w.z); if (d > w.r - 0.3 && d - w.r < 4) { const tt = (d - w.r) / w.v; if (tt < need) need = tt; } }
      for (const f of s.fists) if (!f.done && seen(f, s)) { if (f.stomp) { const d = len(p.x, p.z), tt = f.t + (d - G.gR(s)) / 8.2; if (tt < need) need = tt; }
        else { const d = len(p.x - f.x, p.z - f.z), arr = Math.max(d, f.r + 0.5); if (arr < f.r + 4.2) { const tt = f.t + (arr - f.r) / 6.0; if (tt < need) need = tt; } } }
      for (const w of s.sweeps) { if (!seen(w, s)) continue; const d = len(p.x, p.z); if (d < w.r0 || d > w.r1) continue; const pa = Math.atan2(p.z, p.x), da = G.angDiff(pa, w.a0) * w.dir; if (da < -0.2 || da > w.span + 0.2) continue;
        const tt = w.t + Math.max(0, da / w.span - w.run) * 0.55; if (tt < need) need = tt; }
      for (const q of s.pebs) if (!q.sleep && q.stun <= 0 && seen(q, s)) { const d = len(q.x - p.x, q.z - p.z), vr = -((q.x - p.x) * q.vx + (q.z - p.z) * q.vz) / (d || 1); if (vr > 0.5) { const tt = (d - q.r - C.PR - 0.1) / (vr + len(p.vx, p.vz) * 0.3); if (tt < need) need = tt; } }
      if (st.noise === undefined) st.noise = P.jitter * gauss();
      if (need < 1e8 && p.y <= 0 && need - 0.19 + st.noise <= 0) { out.jump = true; st.noise = undefined; }
      // boules de neige sur les cailloux éveillés, flamme dans la fissure au bon moment
      if (s.phase !== 'acte3') { for (const q of s.pebs) if (!q.sleep && seen(q, s)) { const d = len(q.x - p.x, q.z - p.z); if (d < 9 && R() < 0.06) { const e = P.aim * gauss(); out.throw = true; out.ax = q.x + q.vx * d / 15 - p.x + e * d; out.az = q.z + q.vz * d / 15 - p.z - e * d; break; } } }
      else if (p.flame && goal && goal.aim) { const c = G.crackPos(s, s.cracks.i), cx = c.x, cz = c.z, d = len(p.x - cx, p.z - cz);
        if (len(goal.x - p.x, goal.z - p.z) < 1.6 && Math.abs(G.angDiff(Math.atan2(p.z, p.x), c.a)) < 0.8) { out.mx *= 0.2; out.mz *= 0.2;
          const T = 0.35 + d * 0.028, arrive = (s.g.breath + T / C.BREATH) % 1, target = (C.WIN0 + C.WIN1) / 2 + P.jitter * 2 * gauss() / C.BREATH;
          if (len(goal.x - p.x, goal.z - p.z) > 2.6) return out;
          if (Math.abs(arrive - target) < 0.02 && R() > P.hesit) { out.throw = true; out.ax = cx - p.x; out.az = cz - p.z; } } }
      return out;
    }
    return { decide, profile: P };
  }
  // une partie entière sans dessin
  function simulate(G, day, opts = {}) {
    const s = G.create(day), bot = make(G, opts.profile || 'expert', opts.seed || 1); let n = 0;
    while (!s.over && n < 120 * 900) { const inp = bot.decide(s); G.step(s, inp); s.events.length = 0; n++; }
    if (!s.over) G.finish(s);
    return { score: s.score, grade: s.grade, playT: s.stats.playT, total: s.t, stats: s.stats, detail: s.detail, phase: s.phase };
  }
  const API = { PROFILES, make, simulate };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.GolemBot = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
