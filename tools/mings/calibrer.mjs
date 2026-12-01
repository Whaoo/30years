// Calibrage d'« À la queue leu leu » (src/games/mings/) : le robot joue les parties du jour de plusieurs journées,
// pour chaque profil (score.js : PROFILES), comme le fait window.mings.bot dans le navigateur (mêmes solutions,
// mêmes pauses pour réfléchir, mêmes ratés), et donne score, mention et durée réelle. Sans navigateur :
//   node tools/mings/calibrer.mjs            → 31 jours de décembre 2026
//   JOURS=60 node tools/mings/calibrer.mjs
import { DESIGNS, makePlan } from '../../src/games/mings/levels.js';
import { SOLUTIONS } from '../../src/games/mings/solutions.js';
import { ROLES, TPS, buildLevel, play, ring } from '../../src/games/mings/engine.js';
import { GRADES, PROFILES, botPlan, scoreParts } from '../../src/games/mings/score.js';

const END_DELAY = 1.3;
const gradeFor = (sc, g) => (sc >= g.S ? 'S' : sc >= g.A ? 'A' : sc >= g.B ? 'B' : 'C'); // comme src/december/results.js
const nDays = Number(process.env.JOURS || 31);
const q = (a, p) => a[Math.min(a.length - 1, Math.floor(p * a.length))];
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

function attempt(L, acts, P, { lose = 0, botch = false }) {
    const last = acts.length ? acts[acts.length - 1][0] : 0;
    const { w } = play(L, acts, {
        onTick: (w) => {
            if (lose > 0 && w.saved >= w.n - lose && w.saved >= L.need) ring(w, 'cloche');
            if (botch && w.tick > last + 25 * TPS) ring(w, 'cloche');
        }
    });
    const groups = new Set(acts.map((a) => a[0])).size;
    const real = P.look + groups * P.act + last / TPS + Math.max(0, w.tick - last) / TPS / P.fast + END_DELAY + P.end;
    return { w, real };
}

function game(day, name) {
    const P = PROFILES[name];
    const plan = makePlan(day);
    const bp = botPlan(P, plan.day, plan.levels.length, name);
    const recs = [];
    const firstOk = [];
    let ticks = 0;
    let real = 0;
    plan.levels.forEach((lv, i) => {
        const L = buildLevel(DESIGNS[lv.id], lv);
        const sol = SOLUTIONS[lv.id];
        real += P.card;
        let tries = 0;
        if (bp.botch[i]) {
            const a = attempt(L, sol.slice(0, -1), P, { botch: true });
            ticks += a.w.tick;
            real += a.real;
            tries++;
        }
        const a = attempt(L, sol, P, { lose: Math.min(bp.lose[i], lv.n - lv.need) });
        tries++;
        ticks += a.w.tick;
        real += a.real;
        const w = a.w;
        const ok = w.saved >= L.need;
        const left = ROLES.reduce((n, r) => n + w.roles[r], 0);
        recs.push({ saved: w.saved, n: w.n, need: L.need, ok, full: w.saved === w.n, rolesLeft: ok ? Math.max(0, left - bp.waste[i]) : 0 });
        firstOk.push(ok && tries === 1);
    });
    const sp = scoreParts(recs, firstOk, ticks / TPS);
    return { ...sp, real, grade: gradeFor(sp.score, GRADES), day: plan.day };
}

const days = Array.from({ length: nDays }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i, 10)));
console.log(`Mentions : S ${GRADES.S}, A ${GRADES.A}, B ${GRADES.B} · ${nDays} jours`);
for (const name of Object.keys(PROFILES)) {
    const res = days.map((d) => game(d, name));
    const sc = res.map((r) => r.score).sort((a, b) => a - b);
    const rt = res.map((r) => r.real).sort((a, b) => a - b);
    const st = res.map((r) => r.sec).sort((a, b) => a - b);
    const gr = {};
    res.forEach((r) => {
        gr[r.grade] = (gr[r.grade] || 0) + 1;
    });
    console.log(`${name.padEnd(9)} score ${sc[0]}-${sc[sc.length - 1]} (médiane ${q(sc, 0.5)}) · mentions ${Object.entries(gr).map(([g, n]) => `${g} ${n}`).join(', ')}`
        + ` · durée réelle ${mmss(rt[0])}-${mmss(rt[rt.length - 1])} (médiane ${mmss(q(rt, 0.5))}) · marche ${mmss(q(st, 0.5))}`);
}
