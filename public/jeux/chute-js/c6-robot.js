// La chute de l'Étoile · le robot : trois profils (expert, bon, moyen) pour calibrer et pour filmer.
// Il ne voit que ce qu'un joueur voit : les voiles et les obstacles devant lui, à portée de vue, avec un temps de réaction et une main plus ou moins sûre.
(function (root) {
  'use strict';
  const PROF = {
    expert: { react: 0.10, err: 0.35, gain: 5.5, vue: 150, pique: 0.75, garde: 1.5, pose: 0.5, oubli: 0.0 },
    bon: { react: 0.20, err: 1.0, gain: 4.0, vue: 115, pique: 0.3, garde: 1.1, pose: 1.4, oubli: 0.05 },
    moyen: { react: 0.32, err: 2.1, gain: 2.9, vue: 90, pique: 0.08, garde: 0.5, pose: 2.8, oubli: 0.16 }
  };
  function make(G, nom = 'expert', seed = 1) {
    const K = PROF[nom] || PROF.expert, C = G.C, rd = G.rng(seed * 7919 + 13); let ex = 0, ey = 0, eT = 0, next = -1, zappe = false, inp = { mx: 0, my: 0 }, pq = false, pT = 0, file = [];
    return { nom, decide(s) {
      if (s.phase === 'intro' || s.phase === 'fin') return { mx: 0, my: 0 };
      if (s.t > eT) { eT = s.t + 0.5 + rd() * 0.7; const g = () => (rd() + rd() + rd() - 1.5) * 1.15; ex = g() * K.err; ey = g() * K.err; }
      const L = s.L, d = s.d; let v = null; for (const q of L.voiles) if (q.d > d + 0.5) { v = q; break; }
      if (v && v.i !== next) { next = v.i; zappe = rd() < K.oubli; }
      // où aller : le voile, ou en chemin les paillettes et les lanternes
      let tx = 0, ty = 0, dv = 1e9; if (v && v.d - d < K.vue + 60) { dv = v.d - d; const tt = dv / s.v; tx = v.x + (v.osc ? v.osc * Math.sin((s.t + (dv < K.vue ? tt : 0)) * 1.05 + v.ph) : 0); ty = v.y; if (zappe) { tx += 6; ty += 3; } }
      let bon = null; for (const p of L.pail) if (!s.pris.pail[p.i] && p.d > d + 3 && p.d < d + 46) { bon = p; break; }
      let lan = null; for (const l of L.lant) if (!s.pris.lant[l.i] && l.d > d + 3 && l.d < d + 60) { lan = { d: l.d, x: l.x, y: l.y + 0 }; break; }
      const cible = lan && (!bon || lan.d < bon.d) ? lan : bon; if (cible && (cible.d < d + dv - 6)) { const reste = (d + dv - cible.d) / s.v * C.LAT * 0.8, q = Math.hypot(cible.x - tx, cible.y - ty); if (dv > 500 || q < reste + 3) { tx = cible.x; ty = cible.y; } }
      let app = s.phase === 'app'; if (app) { tx = 0; ty = 0; }
      const pe = app ? K.pose / Math.max(0.4, K.err) : 1; tx += ex * pe; ty += ey * pe;
      // les obstacles à portée : on s'en écarte (le plus proche d'abord)
      const gene = (ox, oy, od, or) => { const dd = od - d; if (dd < -1 || dd > Math.min(K.vue * 0.62, s.v * 1.7)) return; const u = Math.max(0.12, dd / s.v), nx = s.x + (tx - s.x) * Math.min(1, u * 2.2), ny = s.y + (ty - s.y) * Math.min(1, u * 2.2); let ax = nx - ox, ay = ny - oy; const q = Math.hypot(ax, ay), m = or + 0.7 + K.garde; if (q < m) { if (q < 0.2) { ax = s.x - ox; ay = s.y - oy; } const qq = Math.hypot(ax, ay) || 1; tx = ox + ax / qq * (m + 0.4); ty = oy + ay / qq * (m + 0.4); } };
      if (s.phase === 'c2') for (const o of L.crist) if (!s.pris.crist[o.i]) gene(o.x, o.y, o.d, o.r);
      if (s.phase === 'c3') for (const h of L.harf) if (!s.pris.harf[h.i]) gene(h.x, h.y, h.d, h.r);
      let mx = (tx - s.x) * K.gain / C.LAT, my = (ty - s.y) * K.gain / C.LAT; if (Math.abs(s.vent) > 0.5) mx -= s.vent / C.LAT * (nom === 'expert' ? 0.95 : nom === 'bon' ? 0.6 : 0.3);
      const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
      // freiner si le voile est loin sur le côté, piquer si la voie est libre
      const besoin = v ? Math.hypot(v.x - s.x, v.y - s.y) / Math.max(1, dv / s.v) : 0; let frein = false;
      if (s.t > pT) { pT = s.t + 0.35; pq = besoin < 6.5 && rd() < K.pique && s.phase !== 'app' && !(s.phase === 'c2' && nom !== 'expert'); }
      if (besoin > 11.5 && dv < 60) { frein = true; pq = false; } if (app) { const rest = C.D3 - d; frein = rest < (nom === 'moyen' ? 130 : 230); pq = nom === 'expert' && rest > 380; }
      if (s.raf && s.raf.t > C.WARN - 0.1 && nom !== 'moyen') { pq = true; frein = false; }
      file.push([s.t + K.react, { mx, my, frein, pique: pq }]); while (file.length && file[0][0] <= s.t) inp = file.shift()[1]; return inp; } };
  }
  function simulate(G, day, o = {}) { const s = G.create(day), b = make(G, o.profile || 'expert', o.seed || 1); let n = 0; while (!s.over && n < 120 * 600) { G.step(s, b.decide(s)); s.events.length = 0; n++; } return { score: s.score, grade: s.grade, detail: s.detail, stats: s.stats, playT: s.stats.playT, total: s.t, phase: s.phase, over: s.over }; }
  const API = { PROF, make, simulate };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.ChuteBot = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
