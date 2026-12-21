// La chute de l'Étoile (porte 22) · la partie, sans aucun dessin : tourne aussi sous Node (robot, calibrage).
// Unités : mètres et secondes. Pas fixe de 1/120 s. Flocon chevauche le 22e éclat et descend le long d'une ligne :
// d = distance parcourue sur cette ligne (toujours vers l'avant), (x, y) = l'écart à la ligne (x à droite, y en haut).
// Trois couches de ciel : 1. l'aurore (traverser les voiles sans en manquer), 2. les nuages de neige (cristaux, rafales annoncées),
// 3. l'archipel (lanternes qui montent, harfangs en vol), puis la cible : la cime du grand sapin.
// Deux gestes : freiner (l'écharpe s'ouvre : lent, précis, mais elle prend le vent) et piquer (vite, moins maniable, perce le vent).
// Jamais de fin brutale : un choc fait perdre de la lumière à l'éclat et casse la série, la chute va toujours au bout.
(function (root) {
  'use strict';
  const DT = 1 / 120, TAU = Math.PI * 2;
  const C = {
    RX: 15, RY: 9.5,                         // jusqu'où l'on peut s'écarter de la ligne
    V: 37, VF: 21, VP: 62,                   // vitesse de chute : normale, freinée, en piqué
    LAT: 15.5, LATF: 13, LATP: 10.5,         // vitesse latérale dans chaque allure
    TAU: 0.19, TAUF: 0.12, TAUP: 0.3,        // inertie latérale
    D1: 2480, D2: 5000, D3: 7700, APP: 540,  // fin de l'aurore, fin des nuages, la cime ; longueur de l'approche
    T_INTRO: 4.6, T_FIN: 9.5,
    VOILES: 40, PAIL: 156, LANT: 28,
    RP: 2.5, RL: 2.7,                        // rayon de ramassage : paillettes, lanternes
    CHOC: 14, CHOCH: 9, LMIN: 10,            // lumière perdue : cristal, harfang ; il en reste toujours un peu
    WARN: 1.7, RAF: 2.6, VENT: 11.5,         // rafale : annonce, durée, poussée
    FROLE: 2.6
  };
  const PTS = { voile: 30, pique: 15, combo: 20, pail: 10, lant: 25, frole: 20, lum: 8, vise: 600, doux: 300, temps: 5, t0: 270 };
  const cl = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ---------- le parcours du jour (le même pour tous)
  // les voiles donnent la ligne sûre ; paillettes, cristaux et lanternes s'organisent autour d'elle
  function makeLevel(day) {
    const rd = rng(hash(day + '|chute|v1')), L = { day, voiles: [], pail: [], crist: [], raf: [], lant: [], harf: [] };
    const zones = [[95, C.D1 - 60, 21, 5.6, 6, 12.5], [C.D1 + 190, C.D2 - 80, 9, 5.4, 6, 12], [C.D2 + 150, C.D3 - C.APP - 40, 10, 5.2, 7, 13]];
    let px = 0, py = 0, a = rd() * TAU;
    zones.forEach(([d0, d1, n, r, e0, e1], z) => { for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) : 0, d = lerp(d0, d1, u) + (i && i < n - 1 ? (rd() - 0.5) * 22 : 0), pas = lerp(e0, e1, z ? 0.4 + 0.6 * rd() : u) * (0.8 + 0.35 * rd()); let x = 0, y = 0;
      for (let k = 0; k < 24; k++) { a += (rd() - 0.5) * 2.4; x = px + Math.cos(a) * pas; y = py + Math.sin(a) * pas * 0.72; if ((x / (C.RX - 3.2)) ** 2 + (y / (C.RY - 2.6)) ** 2 < 1) break; a += 1.3; }
      x = cl(x, -C.RX + 3.4, C.RX - 3.4); y = cl(y, -C.RY + 2.8, C.RY - 2.8); if (!z && i < 2) { x *= 0.45; y *= 0.45; }
      L.voiles.push({ d, x, y, r: r - (z === 0 ? 0.9 * u : 0), z, osc: z === 0 && i > 8 && i % 2 ? 2.4 : 0, ph: rd() * TAU, i: L.voiles.length }); px = x; py = y; } });
    // la ligne sûre : d'un voile au suivant, en douceur ; après le dernier, on revient au centre pour l'approche
    const P = [{ d: -400, x: 0, y: 0 }, { d: 0, x: 0, y: 0 }, ...L.voiles, { d: C.D3 - C.APP + 60, x: 0, y: 0 }, { d: C.D3 + 50, x: 0, y: 0 }];
    L.ligne = (d) => { let k = 0; while (k < P.length - 2 && d > P[k + 1].d) k++; const p = P[k], q = P[k + 1], t = sm(0.08, 0.92, (d - p.d) / (q.d - p.d)); return [lerp(p.x, q.x, t), lerp(p.y, q.y, t)]; };
    // les paillettes : des guirlandes de six qui montrent le chemin d'un voile à l'autre, parfois en crochet
    const G = Math.floor(C.PAIL / 6), Vv = L.voiles, slots = []; for (let i = 0; i < Vv.length; i++) { const p = i ? Vv[i - 1] : { d: 20 }, q = Vv[i]; if (q.d - p.d > 60) slots.push([p.d + 16, q.d - 16]); }
    for (let g = 0; g < G; g++) { const [a0, a1] = slots[Math.floor((g + 0.5) / G * slots.length)], lg = Math.min(a1 - a0, 95), s0 = a0 + (a1 - a0 - lg) * rd(), am = g < 3 ? 0 : (rd() - 0.5) * 7, ang = rd() * TAU;
      for (let k = 0; k < 6; k++) { const u = k / 5, d = s0 + lg * u, l = L.ligne(d), b = Math.sin(u * Math.PI) * am; L.pail.push({ d, x: cl(l[0] + Math.cos(ang) * b, -C.RX + 1, C.RX - 1), y: cl(l[1] + Math.sin(ang) * b, -C.RY + 1, C.RY - 1), i: L.pail.length }); } }
    // les cristaux de glace : partout sauf sur la ligne sûre, de plus en plus serrés
    for (let d = C.D1 + 150; d < C.D2 - 90; d += lerp(44, 27, sm(C.D1, C.D2, d))) { const n = 1 + (rd() < 0.55 ? 1 : 0) + (d > C.D1 + 900 && rd() < 0.45 ? 1 : 0);
      for (let k = 0; k < n; k++) for (let e = 0; e < 14; e++) { const r = 1.5 + rd() * 1.5, dd = d + (rd() - 0.5) * 16, an = rd() * TAU, ra = Math.sqrt(rd()), x = Math.cos(an) * ra * (C.RX - 0.5), y = Math.sin(an) * ra * (C.RY - 0.5); let ok = true;
        for (let q = -8; q <= 8 && ok; q += 4) { const l = L.ligne(dd + q); if (Math.hypot(x - l[0], y - l[1]) < r + 3.3) ok = false; }
        if (ok) for (const o of L.crist) if (Math.abs(o.d - dd) < 9 && Math.hypot(o.x - x, o.y - y) < o.r + r + 2.6) { ok = false; break; }
        if (ok) for (const v of L.voiles) if (Math.abs(v.d - dd) < 7 && Math.hypot(v.x - x, v.y - y) < v.r + r + 0.8) { ok = false; break; }
        if (ok) { L.crist.push({ d: dd, x, y, r, rot: rd() * TAU, i: L.crist.length }); break; } } }
    // les paillettes ne se cachent pas dans un cristal
    for (const p of L.pail) for (const o of L.crist) if (Math.abs(o.d - p.d) < o.r + 1.5) { const dx = p.x - o.x, dy = p.y - o.y, q = Math.hypot(dx, dy) || 1, m = o.r + 1.9; if (q < m) { p.x = o.x + dx / q * m; p.y = o.y + dy / q * m; } }
    // les rafales : cinq dans les nuages
    let sens = rd() < 0.5 ? 1 : -1; for (let i = 0; i < 5; i++) { L.raf.push({ d: C.D1 + 420 + i * 430 + (rd() - 0.5) * 90, s: sens }); sens = rd() < 0.7 ? -sens : sens; }
    // l'archipel : sept grappes de quatre lanternes qui montent du village
    for (let g = 0; g < 7; g++) { const d0 = C.D2 + 230 + g * 262 + (rd() - 0.5) * 40, l0 = L.ligne(d0), an = rd() * TAU, ec = 1.5 + rd() * 3.5; for (let k = 0; k < 4; k++) { const d = d0 + k * 19, l = L.ligne(d); L.lant.push({ d, x: cl(l[0] + Math.cos(an + k * 0.5) * ec, -C.RX + 1.5, C.RX - 1.5), y: cl(l[1] + Math.sin(an + k * 0.5) * ec, -C.RY + 1.5, C.RY - 1.5), m: 0.022 + 0.02 * rd(), ph: rd() * TAU, i: L.lant.length, l0 }); } }
    // les harfangs : par deux ou trois, ils traversent la route ; ils passent à côté de la ligne au moment où l'on arrive
    for (let g = 0; g < 6; g++) { const d0 = C.D2 + 340 + g * 300 + (rd() - 0.5) * 70, l = L.ligne(d0), sd = rd() < 0.5 ? 1 : -1, n = 2 + (g % 2); for (let k = 0; k < n; k++) { const an = rd() * TAU, e = 3.9 + rd() * 2.2; let x = l[0] + Math.cos(an) * e, y = l[1] + Math.sin(an) * e * 0.8; if (Math.abs(y) > C.RY - 1) y = l[1] - Math.sin(an) * e * 0.8; if (Math.abs(x) > C.RX - 1) x = l[0] - Math.cos(an) * e; L.harf.push({ d: d0 + k * 26, x, y, r: 1.1, vx: sd * (0.14 + 0.1 * rd()), vy: (rd() - 0.5) * 0.05, ph: rd() * TAU, i: L.harf.length }); } }
    L.vent = [rd() * TAU, rd() * TAU]; for (const k of ['pail', 'crist', 'lant', 'harf']) L[k].sort((p, q) => p.d - q.d);
    return L;
  }

  function create(day) { const L = makeLevel(day); return { day, L, t: 0, phase: 'intro', phaseT: 0, d: -C.V * C.T_INTRO, x: 0, y: 0, vx: 0, vy: 0, v: C.V, frein: 0, pique: 0, lum: 100, serie: 0, vent: 0, raf: null, inv: 0, over: false, score: 0, events: [],
      pris: { voile: new Uint8Array(L.voiles.length), pail: new Uint8Array(L.pail.length), crist: new Uint8Array(L.crist.length), lant: new Uint8Array(L.lant.length), harf: new Uint8Array(L.harf.length) }, near: { crist: new Float32Array(L.crist.length).fill(99), harf: new Float32Array(L.harf.length).fill(99) },
      stats: { voiles: 0, piques: 0, combo: 0, pail: 0, lant: 0, frole: 0, chocs: 0, chocsH: 0, playT: 0, tP: 0, tF: 0, vise: null, vitesse: 0, vis: 0, doux: 0 } }; }
  const ev = (s, type, o) => s.events.push(Object.assign({ type }, o));
  function phase(s, p) { s.phase = p; s.phaseT = 0; ev(s, 'phase', { phase: p }); }
  const voileX = (s, v) => v.x + (v.osc ? v.osc * Math.sin(s.t * 1.05 + v.ph) : 0);
  const lantY = (s, l) => l.y + (s.d - l.d) * l.m, harfX = (s, h) => h.x + (s.d - h.d) * h.vx, harfY = (s, h) => h.y + (s.d - h.d) * h.vy;
  function choc(s, n, quoi, o) { s.lum = Math.max(C.LMIN, s.lum - n); s.inv = 0.9; if (s.serie > 1) ev(s, 'serie0', { n: s.serie }); s.serie = 0; ev(s, 'choc', { quoi, n, x: o.x, y: o.y }); }

  // un pas : inp = { mx, my (-1 à 1, y vers le haut), frein, pique }
  function step(s, inp) {
    if (s.over) return; const L = s.L; s.t += DT; s.phaseT += DT;
    if (s.phase === 'fin') { s.v = 0; if (s.phaseT >= C.T_FIN) finish(s); return; }
    const jeu = s.phase !== 'intro'; let mx = jeu ? inp.mx || 0 : 0, my = jeu ? inp.my || 0 : 0; const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
    const fr = jeu && !!inp.frein, pi = jeu && !!inp.pique && !fr; s.frein += ((fr ? 1 : 0) - s.frein) * Math.min(1, DT * 7); s.pique += ((pi ? 1 : 0) - s.pique) * Math.min(1, DT * 5);
    if (jeu) { s.stats.playT += DT; if (pi) s.stats.tP += DT; if (fr) s.stats.tF += DT; }
    const vt = fr ? C.VF : pi ? C.VP : C.V; s.v += (vt - s.v) * (1 - Math.exp(-DT * (fr ? 2.6 : pi ? 1.7 : 1.5))); s.d += s.v * DT;
    // l'écart à la ligne
    const lat = fr ? C.LATF : pi ? C.LATP : C.LAT, k = 1 - Math.exp(-DT / (fr ? C.TAUF : pi ? C.TAUP : C.TAU)); s.vx += (mx * lat - s.vx) * k; s.vy += (my * lat - s.vy) * k;
    // le vent : une rafale annoncée dans les nuages, un souffle changeant à l'approche de la cime ; l'écharpe ouverte en prend plus, le piqué la perce
    let w = 0; if (s.raf) { s.raf.t += DT; const q = s.raf.t - C.WARN; if (q > 0) { if (!s.raf.on) { s.raf.on = true; ev(s, 'rafale', { s: s.raf.s }); } w = s.raf.s * C.VENT * sm(0, 0.35, q) * sm(C.RAF, C.RAF - 0.5, q); } if (q > C.RAF) s.raf = null; }
    let wy = 0; if (s.phase === 'app') { const q = sm(0, 1.2, s.phaseT) * sm(C.D3 - 10, C.D3 - 70, s.d); w = 5.2 * Math.sin(s.phaseT * 0.62 + L.vent[0]) * q; wy = 2.6 * Math.sin(s.phaseT * 0.83 + L.vent[1]) * q; }
    const prise = 1 + 0.35 * s.frein - 0.55 * s.pique; s.vent += (w * prise - s.vent) * Math.min(1, DT * 6);
    s.x += (s.vx + s.vent) * DT; s.y += (s.vy + wy * prise) * DT;
    const e = Math.hypot(s.x / C.RX, s.y / C.RY); if (e > 1) { s.x /= e; s.y /= e; }
    if (s.inv > 0) s.inv -= DT;
    // ce qu'on croise
    const d = s.d, P = s.pris;
    for (const v of L.voiles) { if (P.voile[v.i] || v.d > d) continue; const q = Math.hypot(s.x - voileX(s, v), s.y - v.y); if (q < v.r + 0.35) { P.voile[v.i] = 1; s.serie++; s.stats.voiles++; if (s.serie > s.stats.combo) s.stats.combo = s.serie; const enP = s.pique > 0.5; if (enP) s.stats.piques++; ev(s, 'voile', { i: v.i, n: s.serie, pique: enP, centre: q < v.r * 0.35 }); } else { P.voile[v.i] = 2; if (s.serie > 1) ev(s, 'serie0', { n: s.serie }); s.serie = 0; ev(s, 'rate', { i: v.i }); } }
    for (const p of L.pail) { if (p.d > d + 2) break; if (P.pail[p.i] || p.d < d - 2) continue; if (Math.hypot(s.x - p.x, s.y - p.y) < C.RP) { P.pail[p.i] = 1; s.stats.pail++; ev(s, 'pail', { i: p.i, n: s.stats.pail }); } }
    for (const o of L.crist) { if (o.d > d + 5) break; if (P.crist[o.i] || o.d < d - 6) continue; const dd = o.d - d, q = Math.hypot(s.x - o.x, s.y - o.y); if (Math.abs(dd) < o.r) s.near.crist[o.i] = Math.min(s.near.crist[o.i], q - o.r - 0.7);
      if (Math.hypot(dd, q) < o.r + 0.7 && s.inv <= 0) { P.crist[o.i] = 2; s.stats.chocs++; choc(s, C.CHOC, 'cristal', o); ev(s, 'brise', { i: o.i }); } else if (dd < -o.r) { P.crist[o.i] = 1; if (s.near.crist[o.i] < C.FROLE) { s.stats.frole++; ev(s, 'frole', { quoi: 'cristal' }); } } }
    for (const l of L.lant) { if (l.d > d + 3) break; if (P.lant[l.i] || l.d < d - 3) continue; if (Math.hypot(s.x - l.x, s.y - lantY(s, l)) < C.RL) { P.lant[l.i] = 1; s.stats.lant++; s.lum = Math.min(100, s.lum + 1); ev(s, 'lant', { i: l.i, n: s.stats.lant }); } }
    for (const h of L.harf) { if (h.d > d + 4) break; if (P.harf[h.i] || h.d < d - 5) continue; const dd = h.d - d, hx = harfX(s, h), hy = harfY(s, h), q = Math.hypot(s.x - hx, s.y - hy); if (Math.abs(dd) < 1.4) s.near.harf[h.i] = Math.min(s.near.harf[h.i], q - h.r - 0.7);
      if (Math.hypot(dd, q) < h.r + 0.7 && s.inv <= 0) { P.harf[h.i] = 2; s.stats.chocsH++; choc(s, C.CHOCH, 'harfang', { x: hx, y: hy }); } else if (dd < -1.4) { P.harf[h.i] = 1; if (s.near.harf[h.i] < C.FROLE) { s.stats.frole++; ev(s, 'frole', { quoi: 'harfang' }); } } }
    for (const r of L.raf) if (!r.vu && !s.raf && d > r.d && d < r.d + 60 && s.phase === 'c2') { if (s.rafs && s.rafs.has(r)) continue; (s.rafs = s.rafs || new Set()).add(r); s.raf = { s: r.s, t: 0, on: false }; ev(s, 'annonce', { s: r.s }); }
    // les couches
    if (s.phase === 'intro' && d >= 0) phase(s, 'c1'); else if (s.phase === 'c1' && d >= C.D1) phase(s, 'c2'); else if (s.phase === 'c2' && d >= C.D2) phase(s, 'c3'); else if (s.phase === 'c3' && d >= C.D3 - C.APP) phase(s, 'app');
    else if (s.phase === 'app' && d >= C.D3) { const q = Math.hypot(s.x, s.y), st = s.stats; s.d = C.D3; st.vise = q; st.vitesse = s.v; st.vis = Math.round(PTS.vise * Math.pow(cl(1 - (q - 0.5) / 7.5, 0, 1), 1.25)); st.doux = Math.round(PTS.doux * sm(52, 23, s.v)); st.lum = Math.round(s.lum); phase(s, 'fin'); ev(s, 'pose', { q, v: s.v }); }
  }
  // le score, ligne par ligne (la lumière, la cime et le temps ne comptent qu'à l'arrivée)
  function scoreOf(s) { const st = s.stats, fini = st.vise !== null, dt = Math.max(0, Math.round((PTS.t0 - st.playT))), D = [
      ['Voiles d’aurore', `${st.voiles} / ${C.VOILES}`, st.voiles * PTS.voile], ['Voiles en piqué', `${st.piques}`, st.piques * PTS.pique], ['Meilleure série', `${st.combo}`, st.combo * PTS.combo],
      ['Paillettes', `${st.pail} / ${C.PAIL}`, st.pail * PTS.pail], ['Lanternes', `${st.lant} / ${C.LANT}`, st.lant * PTS.lant], ['Frôlés de près', `${st.frole}`, st.frole * PTS.frole] ];
    if (fini) D.push(['Lumière gardée', `${st.lum} %`, st.lum * PTS.lum], ['Précision à la cime', st.vise < 1 ? 'dans le mille' : `à ${st.vise.toFixed(1).replace('.', ',')} m`, st.vis], ['Douceur', `${Math.round(st.vitesse * 3.6)} km/h`, st.doux], ['Temps', `${Math.floor(st.playT / 60)}:${String(Math.floor(st.playT % 60)).padStart(2, '0')}`, dt * PTS.temps]);
    return { detail: D, total: D.reduce((a, x) => a + x[2], 0) }; }
  const GRADES = [['S', 6300], ['A', 5000], ['B', 3700]];
  function finish(s) { s.over = true; const r = scoreOf(s); s.score = r.total; s.detail = r.detail; s.grade = (GRADES.find(([, v]) => r.total >= v) || ['C'])[0]; ev(s, 'over', { score: r.total }); }
  // le plus grand score possible ce jour-là (tout pris, tout en piqué, au plus vite)
  const maxi = (L) => C.VOILES * (PTS.voile + PTS.pique + PTS.combo) + C.PAIL * PTS.pail + C.LANT * PTS.lant + (L.crist.length + L.harf.length) * PTS.frole + 100 * PTS.lum + PTS.vise + PTS.doux + Math.round(PTS.t0 - C.D3 / C.VP) * PTS.temps;

  const API = { C, DT, PTS, GRADES, makeLevel, create, step, scoreOf, finish, hash, rng, cl, lerp, sm, voileX, lantY, harfX, harfY, maxi };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.ChuteSim = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
