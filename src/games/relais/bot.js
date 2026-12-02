import { COLS, MAX_LV, cost } from './rules.js';

// Robot de test de « Relais Express » : il joue une partie entière avec les mêmes gestes que le joueur
// (sac, glisser-déposer, servir, poubelle, renforts), à une cadence humaine réglable.
// Niveaux : 'expert' (≈ 2 gestes par seconde), 'bon', 'moyen', 'debutant'.
// Sert à caler la durée, la difficulté et les mentions (console `window.relais.bot()`, et dans Node).

export const LEVELS = {
    expert: { tap: 0.3, drag: 0.5, think: 0.12, read: 2.5, plan: true, reserve: 6 },
    bon: { tap: 0.4, drag: 0.68, think: 0.3, read: 4, plan: true, reserve: 9 },
    moyen: { tap: 0.5, drag: 0.9, think: 0.55, read: 6, plan: false },
    debutant: { tap: 0.65, drag: 1.2, think: 1, read: 8, plan: false }
};
// renforts préférés (le premier proposé de la liste est pris)
const BOOST_RANK = ['tri', 'bouilloire', 'grandsac', 'rallonge', 'sonnette', 'rubans', 'recyclerie', 'consigne'];

export function makeBot(sim, level = 'bon', rand = Math.random) {
    const cfg = typeof level === 'string' ? LEVELS[level] || LEVELS.bon : level;
    let wait = 0.6;
    let between = 0;

    const neighbors = (i) => {
        const x = i % COLS;
        const y = Math.floor(i / COLS);
        return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < COLS && ny < sim.s.rows).map(([nx, ny]) => ny * COLS + nx);
    };
    // une case à côté d'une case gelée ou d'un colis égaré : y fusionner casse la glace
    const hot = (r) => r.z === 'c' && neighbors(r.i).some((n) => sim.s.ice[n] > 0 || (sim.s.cells[n] && sim.s.cells[n].k === 'parcel'));

    function act() {
        const s = sim.s;
        const refs = [];
        for (let i = 0; i < COLS * s.rows; i++) if (sim.usable(i) && s.cells[i] && s.cells[i].k !== 'parcel') refs.push({ z: 'c', i });
        s.lockers.forEach((o, i) => o && refs.push({ z: 'l', i }));
        const items = refs.map((r) => ({ r, o: sim.get(r) }));
        const findItemAny = (fam, lv) => items.some((x) => x.o.k === 'item' && x.o.fam === fam && x.o.lv === lv);
        const free = sim.freeCells().length;

        // ce qu'il faut : clients au comptoir (les plus pressés d'abord), panier, puis le prochain client (préparer)
        const waiting = s.spots.map((c, i) => ({ c, i })).filter((x) => x.c && x.c.state === 'wait').sort((a, b) => a.c.patience - b.c.patience);
        const needs = [];
        // tri : un client qu'on n'aura pas le temps (ou l'énergie) de servir est laissé de côté (sauf le Maire)
        const material = (fam, lv) => items.filter((x) => x.o.k === 'item' && x.o.fam === fam && x.o.lv <= lv).reduce((a, x) => a + cost(x.o.lv), 0);
        let budget = s.energy;
        waiting.forEach(({ c, i }) => {
            const lines = c.order.filter((o) => !o.done);
            const missing = lines.reduce((a, o) => a + Math.max(0, cost(o.lv) - material(o.fam, o.lv)), 0);
            const time = missing * (cfg.tap + cfg.drag) + lines.length * cfg.drag;
            const reachable = missing <= budget + c.patience / s.every;
            if (cfg.plan && c.type !== 'vip' && (time > c.patience + 2 || !reachable)) {
                lines.forEach((o) => findItemAny(o.fam, o.lv) && needs.push({ fam: o.fam, lv: o.lv, spot: i, urg: c.patience, lost: true }));
                return;
            }
            budget -= missing;
            lines.forEach((o) => needs.push({ fam: o.fam, lv: o.lv, spot: i, urg: c.patience }));
        });
        if (s.panier) s.panier.forEach((o) => needs.push({ fam: o.fam, lv: o.lv, panier: true, urg: 500 + o.lv }));
        if (cfg.plan && s.queue[0]) s.queue[0].order.forEach((o) => needs.push({ fam: o.fam, lv: o.lv, pre: true, urg: 1000 }));
        const findItem = (fam, lv, not) => items.find((x) => x.o.k === 'item' && x.o.fam === fam && x.o.lv === lv && x !== not);

        // 1. servir
        for (const n of needs) {
            if (n.pre) continue;
            const m = findItem(n.fam, n.lv);
            if (m) {
                if (n.panier) sim.toPanier(m.r);
                else sim.serve(m.r, n.spot);
                return 'drag';
            }
        }
        // 2. objets spéciaux
        const sp = (name) => items.find((x) => x.o.k === 'sp' && x.o.sp === name);
        const th = sp('thermos');
        if (th && s.energy <= s.emax - 8) {
            sim.use(th.r);
            return 'tap';
        }
        const sab = sp('sablier');
        if (sab && waiting.some((x) => x.c.patience < 7)) {
            sim.use(sab.r);
            return 'tap';
        }
        const rub = sp('ruban');
        if (rub) {
            for (const n of needs) {
                if (n.lv < 2 || findItem(n.fam, n.lv)) continue;
                const low = findItem(n.fam, n.lv - 1);
                if (low) {
                    sim.move(rub.r, low.r);
                    return 'drag';
                }
            }
        }
        const cis = sp('ciseaux');
        if (cis) {
            for (const n of needs) {
                if (n.pre || findItem(n.fam, n.lv)) continue;
                const big = findItem(n.fam, n.lv + 1);
                if (big && !needs.some((m) => m.fam === n.fam && m.lv === n.lv + 1)) {
                    sim.move(cis.r, big.r);
                    return 'drag';
                }
            }
        }
        // 3. fusionner ce qui sert
        const maxNeed = {};
        const exact = {};
        needs.forEach((n) => {
            maxNeed[n.fam] = Math.max(maxNeed[n.fam] || 0, n.lv);
            if (!n.panier && !n.pre) exact[`${n.fam}${n.lv}`] = (exact[`${n.fam}${n.lv}`] || 0) + 1;
        });
        const groups = {};
        items.forEach((x) => {
            if (x.o.k !== 'item' || x.o.lv >= MAX_LV) return;
            const k = `${x.o.fam}${x.o.lv}`;
            if (!groups[k]) groups[k] = [];
            groups[k].push(x);
        });
        let bestPair = null;
        let bestKey = Infinity;
        for (const g of Object.values(groups)) {
            if (g.length < 2) continue;
            const { fam, lv } = g[0].o;
            const useful = lv < (maxNeed[fam] || 0) && g.length - (exact[`${fam}${lv}`] || 0) >= 2;
            const cramped = free <= 2;
            if (!useful && !cramped) continue;
            const urg = useful ? Math.min(...needs.filter((n) => n.fam === fam && n.lv > lv).map((n) => n.urg)) : 5000;
            const key = urg * 10 - lv;
            if (key < bestKey) {
                bestKey = key;
                bestPair = g;
            }
        }
        if (bestPair) {
            // on dépose de préférence à côté de la glace
            const target = bestPair.find((x) => hot(x.r)) || bestPair[1];
            const from = bestPair.find((x) => x !== target);
            sim.move(from.r, target.r);
            return 'drag';
        }
        // 4. sortir un objet du sac s'il manque de quoi faire : d'abord pour les clients ; pour la liste de Mamie,
        // seulement avec de l'énergie d'avance et de la place
        const deficitOf = (list) => {
            let d = 0;
            const mx = {};
            list.forEach((n) => (mx[n.fam] = Math.max(mx[n.fam] || 0, n.lv)));
            Object.keys(mx).forEach((fam) => {
                const need = list.filter((n) => n.fam === fam).reduce((a, n) => a + cost(n.lv), 0);
                const have = items.filter((x) => x.o.k === 'item' && x.o.fam === fam && x.o.lv <= mx[fam]).reduce((a, x) => a + cost(x.o.lv), 0);
                d += Math.max(0, need - have);
            });
            return d;
        };
        const clientNeeds = needs.filter((n) => !n.panier);
        const deficit = deficitOf(clientNeeds);
        const calm = !waiting.some((x) => x.c.patience < 12);
        const mamieDeficit = cfg.reserve != null && calm && s.energy >= cfg.reserve && free > 6 ? deficitOf(needs) : 0;
        if (free > 0 && s.energy >= 1 && (deficit > 0 || mamieDeficit > 0 || (s.energy >= s.emax - 1 && free > 5))) {
            sim.tapBag();
            return 'tap';
        }
        // 5. un moment de calme : assembler les petits objets en réserve, ranger les outils inutiles
        if (free < 24) {
            const pair = Object.values(groups).find((g) => g.length >= 2 && g[0].o.lv <= 2);
            if (pair) {
                sim.move(pair[0].r, pair[1].r);
                return 'drag';
            }
        }
        if (free <= 3) {
            const tool = items.find((x) => x.o.k === 'sp' && (x.o.sp === 'ciseaux' || x.o.sp === 'sablier'));
            if (tool) {
                sim.recycle(tool.r);
                return 'drag';
            }
        }
        // 6. établi plein : à la poubelle ce qui ne sert à rien
        if (free === 0 && deficit > 0) {
            const junk = items
                .filter((x) => x.o.k === 'item')
                .map((x) => ({ x, score: !maxNeed[x.o.fam] ? x.o.lv : x.o.lv > maxNeed[x.o.fam] ? 10 + x.o.lv : 100 + x.o.lv }))
                .sort((a, b) => a.score - b.score)[0];
            if (junk) {
                sim.recycle(junk.x.r);
                return 'drag';
            }
        }
        return 'idle';
    }

    return function tick(dt) {
        const s = sim.s;
        if (s.phase === 'between') {
            between += dt;
            if (between >= cfg.read) {
                between = 0;
                const pick = BOOST_RANK.find((b) => s.offer.includes(b)) || s.offer[0];
                sim.chooseBoost(pick);
                wait = 0.8;
            }
            return;
        }
        if (s.phase !== 'play') return;
        wait -= dt;
        if (wait > 0) return;
        const kind = act();
        wait = kind === 'tap' ? cfg.tap : kind === 'drag' ? cfg.drag : 0.15;
        if (kind !== 'idle') wait += rand() * cfg.think;
    };
}

// Une partie entière sans affichage (Node ou console) : renvoie le bilan
export function simulate(createSim, day, level = 'bon', seed = 1) {
    let a = seed >>> 0;
    const rand = () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const sim = createSim(day);
    const bot = makeBot(sim, level, rand);
    const dt = 1 / 120;
    let n = 0;
    while (sim.s.phase !== 'done' && n < 120 * 900) {
        bot(dt);
        sim.step(dt);
        sim.s.fx.length = 0;
        n += 1;
    }
    return { ...sim.s.final, duration: sim.s.time, per: sim.s.per };
}
