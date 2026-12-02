// Calibrage de « La Farandole de Flocon » (src/games/farandole/) : le robot joue la partie de plusieurs jours
// avec plusieurs profils, sans navigateur, et donne durée, score, mentions et arènes.
//   node tools/farandole/calibrer.mjs                       → 20 jours × profils expert, bon, moyen
//   DAYS=5 PROFILS=bon node tools/farandole/calibrer.mjs
//   ARENES=1 node tools/farandole/calibrer.mjs              → vérifie aussi 200 jours d'arènes (verify, essais)
// La durée « réelle » ajoute ~4 s par manche pour les écrans (carte, compte à rebours, sortie).
// Mentions : GRADES dans engine.js ; plafond : JEUX.farandole (classement/api.js).
import { GRADES, MANCHES, buildArena, scoreOf, verify } from '../../src/games/farandole/engine.js';
import { simulate } from '../../src/games/farandole/bot.js';

const profils = (process.env.PROFILS || 'expert,bon,moyen').split(',');
const nDays = Number(process.env.DAYS || 20);
const iso = (d) => d.toISOString().slice(0, 10);
const days = Array.from({ length: nDays }, (_, i) => iso(new Date(Date.UTC(2026, 11, 1 + i))));
const q = (a, p) => a[Math.min(a.length - 1, Math.floor(p * a.length))];
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const grade = (s) => (s >= GRADES.S ? 'S' : s >= GRADES.A ? 'A' : s >= GRADES.B ? 'B' : 'C');

if (process.env.ARENES) {
    let worst = 0;
    let fallback = 0;
    for (let i = 0; i < 200; i++) {
        const day = iso(new Date(Date.UTC(2026, 11, 1 + i)));
        MANCHES.forEach((_, m) => {
            const A = buildArena(day, m);
            const v = verify(A);
            if (!v.ok) throw new Error(`${day} manche ${m + 1} : ${v.why}`);
            worst = Math.max(worst, A.attempt || 0);
            if (A.fallback) fallback++;
        });
    }
    console.log(`200 jours × ${MANCHES.length} arènes vérifiées : essais au pire ${worst + 1}, arènes de secours ${fallback}`);
}

for (const profile of profils) {
    const res = days.map((day, i) => {
        const w = simulate(day, { profile, seed: 101 + i });
        const sc = scoreOf(w);
        const real = w.time + w.manches.filter(Boolean).length * 4;
        return { day, w, sc, real };
    });
    const scores = res.map((r) => r.sc.total).sort((a, b) => a - b);
    const reals = res.map((r) => r.real).sort((a, b) => a - b);
    const full = res.filter((r) => r.sc.ok === MANCHES.length).length;
    const crashes = res.filter((r) => r.w.crash).map((r) => `${r.w.crash.cause}@${r.w.crash.m + 1}`);
    const grades = { S: 0, A: 0, B: 0, C: 0 };
    res.forEach((r) => grades[grade(r.sc.total)]++);
    const perM = MANCHES.map((_, m) => {
        const t = res.map((r) => r.w.manches[m]).filter((x) => x && x.ok).map((x) => x.t);
        return t.length ? `${Math.round(t.reduce((a, b) => a + b, 0) / t.length)} s` : '—';
    });
    console.log(`${profile.padEnd(6)} : 4 manches ${full}/${res.length}, score p10 ${q(scores, 0.1)} · médiane ${q(scores, 0.5)} · p90 ${q(scores, 0.9)} (max ${scores[scores.length - 1]}),`
        + ` durée ${clock(reals[0])}-${clock(reals[reals.length - 1])} (médiane ${clock(q(reals, 0.5))}), mentions ${JSON.stringify(grades)}`);
    console.log(`         temps par manche réussie ${perM.join(' / ')} ; poissons ${Math.round(res.reduce((a, r) => a + r.w.stats.fish, 0) / res.length)},`
        + ` dorés ${Math.round((10 * res.reduce((a, r) => a + r.w.stats.golds, 0)) / res.length) / 10}/${Math.round((10 * res.reduce((a, r) => a + r.w.stats.goldsSeen, 0)) / res.length) / 10},`
        + ` longueur max ${Math.round(res.reduce((a, r) => a + r.w.stats.maxLen, 0) / res.length)} ; accidents ${crashes.length ? crashes.join(' ') : 'aucun'}`);
    if (process.env.DETAIL) res.forEach((r) => console.log(`   ${r.day} ${r.sc.total} ${clock(r.real)} ${JSON.stringify(r.sc)}`));
}
