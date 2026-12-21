// Les cartons de fin du film du 25 : les lettres (Gloock, police libre du dépôt), le cœur et ses vingt-quatre éclats.
const TITRE = 'Gloock', TEXTE = 'Crimson';
const polices = () => Promise.all([[TITRE, 'Gloock-Regular.ttf'], [TEXTE, 'CrimsonPro-Regular.ttf'], [TEXTE + 'I', 'CrimsonPro-Italic.ttf']].map(async ([n, f]) => { const p = new FontFace(n, `url(/fonts/${f})`); await p.load(); document.fonts.add(p); }));
// glyphes(texte, corps) : chaque lettre à part, contour vectoriel tiré du dessin de la police ; x = centre de la lettre, la ligne est centrée sur 0
function glyphes(txt, corps, police = TITRE) { const S = 300, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), f = `${S}px ${police}`; c.width = Math.ceil(S * 1.7); c.height = Math.ceil(S * 1.7); g.font = f; const L = (s) => g.measureText(s).width, larg = L(txt), k = corps / S, out = [], memo = new Map();
  for (let i = 0; i < txt.length; i++) { const ch = txt[i]; if (ch === ' ') continue; const w = L(ch), x0 = L(txt.slice(0, i + 1)) - w;
    if (!memo.has(ch)) { g.clearRect(0, 0, c.width, c.height); g.font = f; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.fillText(ch, S * 0.3, S * 1.2); const D = g.getImageData(0, 0, c.width, c.height).data, M = new Uint8Array(c.width * c.height); for (let q = 0; q < M.length; q++) M[q] = D[q * 4 + 3];
      const B = boucles(M, c.width, c.height).map((q) => simplifie(q, 0.22)).filter((q) => Math.abs(aire(q)) > 12).sort((p, q) => Math.abs(aire(q)) - Math.abs(aire(p))), un = (q) => q.map(([x, y]) => [(x - S * 0.3 - w / 2) * k, (S * 1.2 - y) * k]), ext = [];
      for (const q of B) { const d = ext.find((e) => dedans(e.q, q[0]) && !e.t.some((h) => dedans(h, q[0]))); d ? d.t.push(q) : ext.push({ q, t: [] }); } memo.set(ch, ext.map((e) => ({ c: un(e.q), t: e.t.map(un) }))); }
    out.push({ ch, x: (x0 + w / 2 - larg / 2) * k, l: w * k, formes: memo.get(ch) }); }
  out.larg = larg * k; return out; }
// le contour d'un cœur, de largeur 2r, centré
const coeur = (r, n = 90) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, s = Math.sin(a); return [s * s * s * r, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2.5) / 16 * r]; }).map((p, i) => (i === n >> 1 ? [0, -0.86 * r] : p)).filter((p, i) => i === n >> 1 || p[1] > 0 || Math.abs(p[0]) > 0.16 * r).reverse();   // la pointe, sans l'aiguille de la formule
// brise(contour, n) : n morceaux qui se recollent exactement (cellules de Voronoï égalisées), chacun autour de son centre
function brise(S, n = 24, graine = 24) { const R0 = Math.max(...S.flat().map(Math.abs)), rd = rng(graine), pts = []; while (pts.length < 1400) { const q = [(rd() * 2 - 1) * R0, (rd() * 2 - 1) * R0]; if (dedans(S, q)) pts.push(q); }
  let C = pts.slice(0, n); for (let it = 0; it < 12; it++) { const s = C.map(() => [0, 0, 0]); for (const q of pts) { let b = 0, bd = 9e9; C.forEach((c, i) => { const d = Math.hypot(c[0] - q[0], c[1] - q[1]); if (d < bd) { bd = d; b = i; } }); s[b][0] += q[0]; s[b][1] += q[1]; s[b][2]++; } C = C.map((c, i) => (s[i][2] ? [s[i][0] / s[i][2], s[i][1] / s[i][2]] : c)); }
  return C.map((c, i) => { let P = S; C.forEach((d, j) => { if (j === i || P.length < 3) return; const mx = (c[0] + d[0]) / 2, my = (c[1] + d[1]) / 2, nx = c[0] - d[0], ny = c[1] - d[1], f = (q) => (q[0] - mx) * nx + (q[1] - my) * ny, o = []; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], fa = f(a), fb = f(b); if (fa >= 0) o.push(a); if ((fa >= 0) !== (fb >= 0)) { const u = fa / (fa - fb); o.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); } } P = o; });
    return { x: c[0], y: c[1], P: P.map((q) => [q[0] - c[0], q[1] - c[1]]), gr: [1, 2, 3, 4, 5, 6].map((k) => h2(i, k + graine)) }; }); }
// les trois lignes du remerciement et leurs instants (secondes)
const MERCI = [{ txt: 'Merci à tous les joueurs', t: 0.5 }, { txt: 'J’ai kiffé 2026 avec vous', t: 2.5 }, { txt: 'See you en 2027', t: 4.5 }], ENVOL = 4.62, BAT = 5.78;
// le battement du cœur une fois recollé : deux coups, puis un souffle
const battement = (t) => { const d = t - BAT; return d < 0 ? 0 : Math.exp(-d * 7) + (d > 0.26 ? 0.6 * Math.exp(-(d - 0.26) * 7) : 0) + 0.07 * Math.sin(d * 5) * sm(0.4, 0.8, d); };
