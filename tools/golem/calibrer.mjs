// Calibrage de « La nuit du Golem » : le robot joue N journées par profil ; durée de jeu, score, détail.
// node tools/golem/calibrer.mjs   (JOURS=20, PROFILS=expert,bon,moyen, DETAIL=1)
import { charger } from './charger.mjs';
const G = charger('g2-sim.js'), B = charger('g6-robot.js');
const N = +(process.env.JOURS || 20), PROFS = (process.env.PROFILS || 'expert,bon,moyen').split(',');
const jour = (i) => { const d = new Date(Date.UTC(2026, 11, 24) + i * 86400000); return d.toISOString().slice(0, 10); };
const mm = (t) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`;
for (const prof of PROFS) {
  const R = []; for (let i = 0; i < N; i++) R.push(B.simulate(G, jour(i), { profile: prof, seed: i + 1 }));
  const sc = R.map((r) => r.score).sort((a, b) => a - b), tt = R.map((r) => r.playT).sort((a, b) => a - b), fin = R.filter((r) => r.phase === 'fin').length;
  const moy = (k) => (R.reduce((a, r) => a + r.stats[k], 0) / N).toFixed(1);
  console.log(`${prof.padEnd(7)} finies ${fin}/${N} · score médian ${sc[N >> 1]} (${sc[0]}–${sc[N - 1]}) · durée médiane ${mm(tt[N >> 1])} (${mm(tt[0])}–${mm(tt[N - 1])}) · coups ${moy('hits')} · froids ${moy('colds')} · sauts ${moy('jumps')} · cailloux ${moy('sleep')} · fissures 1er coup ${moy('crack1')} · paillettes ${moy('pail')} · gravures ${moy('grav')} · tas ${moy('tas')} · partie entière ${mm(R.map((r) => r.total).sort((a, b) => a - b)[N >> 1])}`);
  const K = {}; R.forEach((r) => Object.entries(r.stats.kinds).forEach(([k, v]) => { K[k] = (K[k] || 0) + v / N; })); console.log('   coups par sorte :', Object.entries(K).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', '), '· actes', [0, 1, 2].map((i) => (R.reduce((a, r) => a + r.stats.hitsAct[i], 0) / N).toFixed(1)).join(' / '));
  const at = (k) => (R.reduce((a, r) => a + ((r.stats.at || {})[k] || 0), 0) / N).toFixed(0); console.log('   début des actes (s) : 2 →', at('acte2'), '· 3 →', at('acte3'), '· fin →', at('fin'));
  if (process.env.DETAIL) R.slice(0, 3).forEach((r) => console.log('   ', r.detail.map((d) => `${d[0]} ${d[1]} = ${d[2]}`).join(' | ')));
}
