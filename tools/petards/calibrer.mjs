// Calibrage de Pétards de neige (src/games/petards/) : le robot de test joue la partie de plusieurs jours,
// pour chaque profil, et donne durée, score et détail. Sans navigateur :
//   node tools/petards/calibrer.mjs                     → 20 jours × profils expert, bon, moyen
//   DAYS=40 PROFILES=bon node tools/petards/calibrer.mjs
//   VERIFY=60 node tools/petards/calibrer.mjs           → vérifie aussi les jardins de 60 jours (essais, distances)
// Mentions : GRADES dans PetardsGame.jsx ; plafond : JEUX.petards (classement/api.js).
import { GRADES, STAGES, STEP, createWorld, makeLevels, nextStage, scoreOf, stepWorld } from '../../src/games/petards/rules.js';
import { botTick, makeBot } from '../../src/games/petards/bot.js';
import { parisDay } from '../../src/december/seed.js';

const nDays = Number(process.env.DAYS || 20);
const profiles = (process.env.PROFILES || 'expert,bon,moyen').split(',');
const days = Array.from({ length: nDays }, (_, i) => parisDay(new Date(Date.UTC(2026, 11, 1 + i, 10))));
const q = (a, p) => a[Math.min(a.length - 1, Math.floor(p * a.length))];
const avg = (list, f) => Math.round((list.reduce((n, r) => n + f(r), 0) / list.length) * 10) / 10;
const grade = (x) => (x >= GRADES.S ? 'S' : x >= GRADES.A ? 'A' : x >= GRADES.B ? 'B' : 'C');
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

export function playDay(day, profile, seed = 1) {
    const w = createWorld(makeLevels(day));
    const bot = makeBot({ profile, seed });
    let clearT = 0;
    for (let g = 0; g < 120 * 400; g++) {
        if (w.state === 'clear') {
            // le temps de l'écran de fin de jardin ne compte pas : on passe au suivant
            clearT += 1;
            if (clearT > 10) {
                nextStage(w);
                clearT = 0;
            }
            continue;
        }
        if (w.state === 'won' || w.state === 'over') break;
        botTick(w, bot, STEP);
        stepWorld(w, STEP);
        w.events.length = 0;
    }
    return { w, sc: scoreOf(w), bot };
}

if (process.env.VERIFY) {
    const n = Number(process.env.VERIFY);
    const t0 = performance.now();
    const tries = STAGES.map(() => []);
    for (let i = 0; i < n; i++) {
        const d = parisDay(new Date(Date.UTC(2026, 11, 1 + i, 10)));
        makeLevels(d).forEach((L, k) => tries[k].push(L.tries));
    }
    console.log(`Vérification : ${n} jours en ${Math.round(performance.now() - t0)} ms ; essais par jardin (moyenne / max) :`,
        tries.map((t) => `${avg(t, (x) => x)} / ${Math.max(...t)}`).join(' · '));
}

for (const profile of profiles) {
    const res = days.map((d, i) => playDay(d, profile, 11 + i));
    const scores = res.map((r) => r.sc.total).sort((a, b) => a - b);
    const won = res.filter((r) => r.sc.won);
    const times = res.map((r) => Math.round(r.w.time)).sort((a, b) => a - b);
    console.log(`${profile.padEnd(6)} : éclat ${won.length}/${res.length}, score p10 ${q(scores, 0.1)} · médiane ${q(scores, 0.5)} · p90 ${q(scores, 0.9)} (max ${scores[scores.length - 1]})`
        + `, durée ${mmss(times[0])}-${mmss(times[times.length - 1])} (médiane ${mmss(q(times, 0.5))})`
        + `, jardins ${avg(res, (r) => r.w.stats.stages)}, vies perdues ${avg(res, (r) => r.w.stats.deaths)}, grincheux ${avg(res, (r) => r.w.stats.foes)}/${res[0].w.stats.foesTotal}`
        + `, congères ${avg(res, (r) => r.w.stats.blocks)}, bonus ${avg(res, (r) => r.w.stats.items)}`
        + `, mentions ${['S', 'A', 'B', 'C'].map((g) => `${g} ${scores.filter((x) => grade(x) === g).length}`).join(' ')}`);
    if (process.env.DETAIL) {
        res.forEach((r, i) => console.log(`  ${days[i]} : ${r.sc.total} en ${mmss(r.w.time)} · ${r.w.state}${r.w.stats.reason ? ` (${r.w.stats.reason})` : ''} · jardins ${r.w.stats.stageTimes.map((t) => Math.round(t)).join('/')} · vies ${r.w.lives} · morts ${r.w.stats.deaths}`));
    }
}
