// Calibrage de « La chute de l'Étoile » : le robot joue N journées par profil ; durée, score, détail.
// node tools/chute/calibrer.mjs   (JOURS=30, PROFILS=expert,bon,moyen, DETAIL=1)
import { charger } from './charger.mjs';
const G = charger('c2-sim.js'), B = charger('c6-robot.js');
const N = +(process.env.JOURS || 30), PROFS = (process.env.PROFILS || 'expert,bon,moyen').split(',');
const jour = (i) => new Date(Date.UTC(2026, 11, 22) + i * 86400000).toISOString().slice(0, 10), mm = (t) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`;
{ const M = []; for (let i = 0; i < N; i++) M.push(G.maxi(G.makeLevel(jour(i)))); console.log(`score le plus haut possible : ${Math.min(...M)}–${Math.max(...M)} (22/12 : ${M[0]}) · ${JSON.stringify(Object.fromEntries(Object.entries(G.makeLevel(jour(0))).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.length])))}`); }
for (const prof of PROFS) {
  const R = []; for (let i = 0; i < N; i++) R.push(B.simulate(G, jour(i), { profile: prof, seed: i + 1 }));
  const tri = (f) => R.map(f).sort((a, b) => a - b), sc = tri((r) => r.score), tt = tri((r) => r.total), moy = (k) => (R.reduce((a, r) => a + r.stats[k], 0) / N).toFixed(1), g = {}; R.forEach((r) => { g[r.grade] = (g[r.grade] || 0) + 1; });
  console.log(`${prof.padEnd(7)} finies ${R.filter((r) => r.over).length}/${N} · score médian ${sc[N >> 1]} (${sc[0]}–${sc[N - 1]}) · partie entière ${mm(tt[N >> 1])} (${mm(tt[0])}–${mm(tt[N - 1])}) · mentions ${JSON.stringify(g)}`);
  console.log(`        voiles ${moy('voiles')} · en piqué ${moy('piques')} · série ${moy('combo')} · paillettes ${moy('pail')} · lanternes ${moy('lant')} · frôlés ${moy('frole')} · chocs ${moy('chocs')} + ${moy('chocsH')} · lumière ${moy('lum')} · cime ${moy('vise')} m à ${moy('vitesse')} m/s · piqué ${moy('tP')} s, frein ${moy('tF')} s`);
  if (process.env.DETAIL) R.slice(0, 2).forEach((r) => console.log('   ', r.score, r.detail.map((d) => `${d[0]} ${d[1]} = ${d[2]}`).join(' | ')));
}
