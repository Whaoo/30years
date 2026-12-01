// « À la queue leu leu » (src/games/mings/) : vérifie que chaque niveau se résout.
//   node tools/mings/verifier.mjs            → chaque niveau dessiné × miroir × nombre de manchots, avec le minimum de rôles :
//                                              la solution (solutions.js) doit atteindre l'objectif, sans ordre refusé
//   JOURS=60 node tools/mings/verifier.mjs   → et les parties du jour de 60 jours (niveaux, rôles, objectif tirés par la graine)
// Sortie non nulle au premier niveau qui ne passe pas.
import { DESIGNS, SLOTS, makePlan } from '../../src/games/mings/levels.js';
import { SOLUTIONS } from '../../src/games/mings/solutions.js';
import { ROLES, TPS, buildLevel, play } from '../../src/games/mings/engine.js';

let fails = 0;
const fmt = (t) => `${(t / TPS).toFixed(1)} s`;

function run(id, opts) {
    const def = DESIGNS[id];
    const L = buildLevel(def, opts);
    const acts = SOLUTIONS[id];
    if (!acts) return { ok: false, msg: 'pas de solution' };
    const { w, failed } = play(L, acts);
    const used = ROLES.filter((r) => w.used[r]).map((r) => `${r} ${w.used[r]}/${L.roles[r]}`).join(', ');
    const ok = w.over && w.saved >= L.need && failed.length === 0;
    return { ok, w, L, used, msg: `${w.saved}/${L.n} arrivés (objectif ${L.need}) en ${fmt(w.tick)}${failed.length ? ` · ordres refusés : ${failed.map((f) => `${f.t}:${f.i}:${f.role} (${f.why})`).join(' ')}` : ''}` };
}

// 1. chaque niveau, chaque variante, avec le minimum de rôles
console.log('Niveaux dessinés (minimum de rôles) :');
SLOTS.forEach((slot, k) => {
    slot.designs.forEach((id) => {
        const def = DESIGNS[id];
        if (def.slot !== k) {
            console.log(`  ✗ ${id} : rangé à l'étape ${k + 1} mais déclare slot ${def.slot}`);
            fails++;
        }
        for (const mirror of [false, true]) {
            for (const n of def.ns || [def.n]) {
                const r = run(id, { mirror, n });
                if (!r.ok) fails++;
                console.log(`  ${r.ok ? '✓' : '✗'} ${k + 1}. ${id.padEnd(9)} ${mirror ? 'miroir' : 'droit '} ${String(n).padStart(2)} manchots : ${r.msg}${r.used ? ` · ${r.used}` : ''}`);
            }
        }
    });
});

// 2. les parties du jour (rôles en plus tirés par la graine : la solution doit toujours passer)
const days = Number(process.env.JOURS || 31);
const seen = new Set();
for (let d = 0; d < days; d++) {
    const now = new Date(Date.UTC(2026, 11, 1 + d, 10));
    const plan = makePlan(now);
    plan.levels.forEach((lv) => {
        const key = JSON.stringify(lv);
        if (seen.has(key)) return;
        seen.add(key);
        const r = run(lv.id, lv);
        if (!r.ok) {
            fails++;
            console.log(`  ✗ ${plan.day} ${lv.id} : ${r.msg}`);
        }
    });
}
console.log(`Parties du jour : ${days} jours, ${seen.size} variantes différentes rejouées.`);
const ex = makePlan(new Date(Date.UTC(2026, 11, 7, 10)));
console.log(`Exemple, ${ex.day} : ${ex.levels.map((l) => `${l.id}${l.mirror ? '↔' : ''} ×${l.n}`).join(' · ')}`);
if (fails) {
    console.log(`${fails} échec(s).`);
    process.exit(1);
}
console.log('Tout passe.');
