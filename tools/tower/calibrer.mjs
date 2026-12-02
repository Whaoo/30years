// Calibrage de la Tour des bonshommes (src/games/tower/) : le robot de test joue la partie de plusieurs jours,
// pour plusieurs niveaux de précision, et donne durée, score et détail. Sans navigateur :
//   node tools/tower/calibrer.mjs                 → 12 jours × σ = 20, 30, 40, 50, 65 ms
//   SIGMAS=0.03 DAYS=5 THINK=0.9 node tools/tower/calibrer.mjs
// σ : erreur de timing du geste (secondes) ; THINK : temps de réaction minimal après l'arrivée d'un objet
// (0,3 s par défaut, 0,9 s ≈ un humain qui prend le temps de viser). NOSTEER=1 : le robot ne rééquilibre pas,
// NORES=1 : il ne se sert pas de la réserve. Mentions : GRADES dans TowerGame.jsx ; plafond : JEUX.tower (classement/api.js).
import { createWorld, makeScenario, scoreOf, stepWorld } from '../../src/games/tower/rules.js';
import { botTick, makeBot } from '../../src/games/tower/bot.js';
import { dailyRng } from '../../src/december/seed.js';

const sigmas = (process.env.SIGMAS || '0.02,0.03,0.04,0.05,0.065').split(',').map(Number);
const nDays = Number(process.env.DAYS || 12);
const days = Array.from({ length: nDays }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i, 10)));
const q = (a, p) => a[Math.min(a.length - 1, Math.floor(p * a.length))];
const avg = (list, f) => Math.round((list.reduce((n, r) => n + f(r), 0) / list.length) * 10) / 10;

for (const sigma of sigmas) {
    const res = days.map((d, i) => {
        const w = createWorld(makeScenario(dailyRng('tower', d).rng));
        const bot = makeBot({ sigma, think: Number(process.env.THINK || 0.3), seed: 101 + i, reserve: !process.env.NORES, steer: !process.env.NOSTEER });
        for (let g = 0; !['won', 'over'].includes(w.state) && g < 120 * 1500; g++) {
            botTick(w, bot);
            stepWorld(w);
            w.events.length = 0;
        }
        return { w, sc: scoreOf(w) };
    });
    const scores = res.map((r) => r.sc.total).sort((a, b) => a - b);
    const won = res.filter((r) => r.sc.won);
    const times = won.map((r) => Math.round(r.w.time)).sort((a, b) => a - b);
    console.log(`σ = ${sigma * 1000} ms : tour finie ${won.length}/${res.length}, score p10 ${q(scores, 0.1)} · médiane ${q(scores, 0.5)} · p90 ${q(scores, 0.9)}`
        + `, durée (finies) ${times.length ? `${times[0]}-${times[times.length - 1]} s` : '—'}`
        + `, parfaits ${avg(res, (r) => r.w.stats.perfects)}/${avg(res, (r) => r.w.stats.drops)} lâchers, ratés ${avg(res, (r) => r.w.stats.misses)}`
        + `, écroulements ${avg(res, (r) => r.w.stats.collapses)}, bonshommes ${avg(res, (r) => r.w.stats.bonhommes)} (complets ${avg(res, (r) => r.w.stats.complets)})`);
}
