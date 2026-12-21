// Le plan du fort du jour en texte et la vérification des cachettes : murs #, décor o, départ D, fagots B, tas avec paillette +,
// tas avec caillou !, tas vides ^, paillettes *, lanternes L, gravures G.
// node tools/golem/carte.mjs [2026-12-24] [nombre de jours à vérifier]
import { charger } from './charger.mjs';
const G = charger('g2-sim.js'), jour0 = process.argv[2] || '2026-12-24', N = G.GN, jours = +(process.argv[3] || 1);
for (let n = 0; n < jours; n++) {
  const jour = new Date(Date.parse(jour0 + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10), L = G.makeLevel(jour), D = G.champ(L, G.C.START.x, G.C.START.z);
  if (n === 0) {
    const pose = new Map(), met = (l, c) => l.forEach((q) => pose.set(G.caseDe(q.x, q.z), typeof c === 'function' ? c(q) : c));
    met(L.tas, (q) => ({ bois: 'B', pail: '+', caillou: '!', rien: '^' })[q.quoi]); met(L.pail, '*'); met(L.lant, 'L'); met(L.steles, 'G'); met([G.C.START], 'D');
    for (let j = 0; j < N; j++) { let l = ''; for (let i = 0; i < N; i++) { const k = j * N + i, x = i + G.G0, z = j + G.G0; l += pose.get(k) || (Math.hypot(x, z) > 36.5 ? ' ' : G.distMurs(x, z) < 0.1 ? '#' : L.grille[k] ? '·' : 'o'); } console.log(l); }
  }
  const loinDe = [...L.tas, ...L.pail, ...L.lant, ...L.steles].filter((q) => { const i = Math.round(q.x - G.G0), j = Math.round(q.z - G.G0); let m = 1e9; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) m = Math.min(m, D[(j + b) * N + i + a] ?? 1e9); return m > 1e8; });
  console.log(jour, 'tas', L.tas.length, '· fagots', L.tas.filter((q) => q.quoi === 'bois').length, '· paillettes', L.pail.length + L.tas.filter((q) => q.quoi === 'pail').length, '· lanternes', L.lant.length, '· inaccessibles', loinDe.length);
}
