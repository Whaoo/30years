import { hash32, makeRng } from '../../december/seed.js';
import { COLS, ENERGY, ID, MAX_LV, PAY, ROWS, ROWS_START, SEED_VERSION, SERVICES, VALUE, cost, makePlan } from './rules.js';

// La partie de « Relais Express », sans aucun dessin : l'état, les gestes du joueur (mêmes fonctions pour la souris,
// le doigt et le robot de test) et l'avance du temps (step, appelé à pas fixe par GameCanvas).
// Les références d'objets : { z: 'c', i } pour une case de l'établi, { z: 'l', i } pour un casier de la consigne.
// s.fx reçoit les événements à montrer (fusion, paiement, client fâché…) ; le jeu les vide à chaque image.

export function createSim(day, plan = makePlan(day)) {
    const rngBag = makeRng(hash32(`${day}|${ID}|v${SEED_VERSION}|sac`));
    const rngEv = makeRng(hash32(`${day}|${ID}|v${SEED_VERSION}|imprevus`));
    const N = COLS * ROWS;
    const s = {
        phase: 'play', // 'play' | 'between' (bilan, renfort à choisir) | 'done'
        svc: 0,
        t: 0, // horloge du service
        time: 0, // horloge de la partie
        cells: Array(N).fill(null),
        ice: Array(N).fill(0),
        rows: ROWS_START,
        lockers: [],
        energy: ENERGY.start,
        emax: ENERGY.max,
        every: ENERGY.every,
        regen: 0,
        spots: [null, null, null],
        cool: [0, 0, 0],
        queue: [],
        next: 0,
        avis: 5,
        streak: 0,
        bestStreak: 0,
        bagBias: 0.6,
        recycleFull: false,
        patienceMult: 1,
        freezeT: 0,
        inspectT: 0,
        perceT: 0,
        event: null,
        panier: null, // la liste de Mamie : les deux objets en vue
        mamieNext: 0,
        boosts: [],
        offer: null,
        stats: {
            commandes: 0, pourboires: 0, serie: 0, panier: 0, partial: 0, mamie: 0,
            served: 0, arrived: 0, angry: 0, missed: 0, vip: 0, vipServed: 0, cartons: 0,
            merges: 0, spawned: 0, recycled: 0, specials: 0, best: 1, bestFam: null
        },
        mark: null,
        per: [],
        fx: [],
        final: null,
        uid: 0
    };

    const fams = () => plan.services[s.svc].fams;
    const open = (i) => i >= 0 && i < COLS * s.rows;
    const usable = (i) => open(i) && s.ice[i] === 0;
    const get = (r) => (r.z === 'c' ? s.cells[r.i] : s.lockers[r.i]) ?? null;
    const put = (r, v) => {
        if (r.z === 'c') s.cells[r.i] = v;
        else s.lockers[r.i] = v;
    };
    const valid = (r) => !!r && (r.z === 'c' ? usable(r.i) : r.z === 'l' && r.i >= 0 && r.i < s.lockers.length);
    const fx = (o) => {
        s.fx.push({ ...o, at: s.time });
        if (s.fx.length > 120) s.fx.splice(0, s.fx.length - 120);
    };
    const item = (fam, lv) => ({ k: 'item', fam, lv, id: ++s.uid, t0: s.time });
    const special = (sp) => ({ k: 'sp', sp, id: ++s.uid, t0: s.time });
    function freeCells() {
        const out = [];
        for (let i = 0; i < COLS * s.rows; i++) if (usable(i) && !s.cells[i]) out.push(i);
        return out;
    }
    const freeCell = () => {
        for (let i = 0; i < COLS * s.rows; i++) if (usable(i) && !s.cells[i]) return i;
        return -1;
    };
    const lastLevee = () => {
        const S = SERVICES[s.svc];
        return !!S.last && s.t >= S.dur - S.last;
    };

    // ce que les clients attendent (comptoir, premier de la file, panier) : le sac les favorise
    function wanted() {
        const out = [];
        s.spots.forEach((c) => c && c.state === 'wait' && c.order.forEach((o) => !o.done && out.push(o.fam)));
        if (s.queue[0]) s.queue[0].order.forEach((o) => out.push(o.fam));
        if (s.panier) s.panier.forEach((o) => o && out.push(o.fam));
        const f = fams();
        return out.filter((x) => f.includes(x));
    }

    // ---------------------------------------------------------------- les gestes
    function spawnOne() {
        const i = freeCell();
        if (i < 0) return false;
        if (s.svc >= 2 && rngBag.chance(0.06)) {
            const r = rngBag.next();
            s.cells[i] = special(r < 0.4 ? 'ruban' : r < 0.62 ? 'ciseaux' : r < 0.84 ? 'thermos' : 'sablier');
            fx({ type: 'spawn', i, sp: true });
            return true;
        }
        const w = wanted();
        const fam = w.length && rngBag.chance(s.bagBias) ? rngBag.pick(w) : rngBag.pick(fams());
        const lv = rngBag.chance(0.08) ? 2 : 1;
        s.cells[i] = item(fam, lv);
        s.stats.spawned++;
        fx({ type: 'spawn', i });
        return true;
    }
    function tapBag() {
        if (s.phase !== 'play') return false;
        if (s.energy < 1) {
            fx({ type: 'noenergy' });
            return false;
        }
        if (freeCell() < 0) {
            fx({ type: 'full' });
            return false;
        }
        s.energy -= 1;
        spawnOne();
        if (s.perceT > 0) spawnOne();
        return true;
    }

    // les fusions cassent la glace et ouvrent les colis égarés des cases voisines
    function crack(i) {
        const x = i % COLS;
        const y = Math.floor(i / COLS);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= COLS || ny >= s.rows) return;
            const n = ny * COLS + nx;
            if (s.ice[n] > 0) {
                s.ice[n] -= 1;
                fx({ type: s.ice[n] ? 'crack' : 'thaw', i: n });
            } else if (s.cells[n] && s.cells[n].k === 'parcel') {
                const c = s.cells[n].content;
                s.cells[n] = c.sp ? special(c.sp) : item(c.fam, c.lv);
                fx({ type: 'unwrap', i: n });
            }
        });
    }

    function move(a, b) {
        if (s.phase !== 'play' || !valid(a) || !valid(b) || (a.z === b.z && a.i === b.i)) return false;
        const A = get(a);
        if (!A || A.k === 'parcel') return false;
        const B = get(b);
        if (B && B.k === 'parcel') return false;
        if (A.k === 'sp' && B && B.k === 'item' && (A.sp === 'ruban' || A.sp === 'ciseaux')) {
            if (A.sp === 'ruban') {
                if (B.lv >= MAX_LV) {
                    fx({ type: 'nope', ref: b, text: 'Déjà au plus haut !' });
                    return false;
                }
                put(b, item(B.fam, B.lv + 1));
                put(a, null);
                s.stats.specials++;
                if (B.lv + 1 > s.stats.best) {
                    s.stats.best = B.lv + 1;
                    s.stats.bestFam = B.fam;
                }
                fx({ type: 'upgrade', ref: b, fam: B.fam, lv: B.lv + 1 });
                return true;
            }
            if (B.lv < 2) {
                fx({ type: 'nope', ref: b, text: 'Trop petit pour être coupé' });
                return false;
            }
            put(b, item(B.fam, B.lv - 1));
            put(a, item(B.fam, B.lv - 1));
            s.stats.specials++;
            fx({ type: 'cut', ref: b, ref2: a });
            return true;
        }
        if (!B) {
            put(b, A);
            put(a, null);
            return true;
        }
        if (A.k === 'item' && B.k === 'item' && A.fam === B.fam && A.lv === B.lv && A.lv < MAX_LV) {
            const lv = A.lv + 1;
            put(b, item(A.fam, lv));
            put(a, null);
            s.stats.merges++;
            if (lv > s.stats.best || (lv === s.stats.best && !s.stats.bestFam)) {
                s.stats.best = lv;
                s.stats.bestFam = A.fam;
            }
            fx({ type: 'merge', ref: b, fam: A.fam, lv });
            if (b.z === 'c') crack(b.i);
            return true;
        }
        // sinon : on échange les deux objets
        put(a, B);
        put(b, A);
        return true;
    }

    function serve(a, spot) {
        if (s.phase !== 'play' || !valid(a)) return false;
        const A = get(a);
        const c = s.spots[spot];
        if (!A || A.k !== 'item' || !c || c.state !== 'wait') return false;
        const line = c.order.find((o) => !o.done && o.fam === A.fam && o.lv === A.lv);
        if (!line) {
            c.no = 0.6;
            fx({ type: 'refuse', spot });
            return false;
        }
        line.done = true;
        put(a, null);
        fx({ type: 'give', spot, fam: A.fam, lv: A.lv });
        if (c.order.every((o) => o.done)) complete(c, spot);
        return true;
    }

    function complete(c, spot) {
        const n = c.order.length;
        const base = c.order.reduce((acc, o) => acc + VALUE[o.lv], 0);
        let mult = (c.type === 'presse' ? PAY.presse : c.type === 'vip' ? PAY.vip : 1) * (1 + PAY.carton * (n - 1));
        if (s.inspectT > 0) mult *= PAY.inspection;
        if (lastLevee()) mult *= PAY.last;
        const pay = Math.round(base * mult);
        const ratio = c.patience / c.max;
        const tip = Math.round(pay * (ratio >= 0.5 ? PAY.tipHigh : ratio >= 0.25 ? PAY.tipLow : 0));
        s.streak += 1;
        s.bestStreak = Math.max(s.bestStreak, s.streak);
        const bonus = PAY.serie * Math.min(s.streak, PAY.serieMax);
        const st = s.stats;
        st.commandes += pay;
        st.pourboires += tip;
        st.serie += bonus;
        st.served += 1;
        if (n > 1) st.cartons += 1;
        if (c.type === 'vip') st.vipServed += 1;
        s.avis = Math.min(5, s.avis + 0.25);
        s.energy = Math.min(s.emax, s.energy + ENERGY.refund * n);
        c.state = 'happy';
        c.leave = 0;
        fx({ type: 'paid', spot, pay, tip, bonus, vip: c.type === 'vip', streak: s.streak });
        if (c.type === 'vip') {
            const i = freeCell();
            if (i >= 0) {
                s.cells[i] = special('ruban');
                fx({ type: 'gift', i });
            }
        }
    }

    // un client part sans tout : il paye la moitié de ce qui était prêt
    function partialPay(c) {
        const part = Math.round(c.order.reduce((a, o) => a + (o.done ? VALUE[o.lv] * 0.5 : 0), 0));
        s.stats.commandes += part;
        s.stats.partial += part;
        return part;
    }
    function angry(c, spot) {
        const part = partialPay(c);
        s.avis = Math.max(0, s.avis - (c.type === 'vip' ? 2 : 1));
        s.streak = 0;
        s.stats.angry += 1;
        c.state = 'angry';
        c.leave = 0;
        fx({ type: 'angry', spot, vip: c.type === 'vip', part });
    }

    function toPanier(a) {
        if (!s.panier || s.phase !== 'play' || !valid(a)) return false;
        const A = get(a);
        if (!A || A.k !== 'item') return false;
        const k = s.panier.findIndex((o) => o && o.fam === A.fam && o.lv === A.lv);
        if (k < 0) {
            fx({ type: 'refusePanier' });
            return false;
        }
        put(a, null);
        const pay = Math.round(VALUE[A.lv] * PAY.panierItem);
        s.stats.panier += pay;
        s.stats.mamie += 1;
        let full = 0;
        if (s.stats.mamie % 4 === 0) {
            full = PAY.panierFull;
            s.stats.panier += full;
        }
        s.panier[k] = nextMamie();
        fx({ type: 'panier', slot: k, pay, full, fam: A.fam, lv: A.lv });
        return true;
    }

    function recycle(a) {
        if (s.phase !== 'play' || !valid(a)) return false;
        const A = get(a);
        if (!A || A.k === 'parcel') return false;
        put(a, null);
        let back = 0;
        if (A.k === 'item') {
            back = s.recycleFull ? cost(A.lv) - 1 : Math.floor(cost(A.lv) / 2);
            s.energy = Math.min(s.emax, s.energy + back);
        }
        s.stats.recycled += 1;
        fx({ type: 'recycle', back });
        return true;
    }

    // toucher un objet spécial (thermos, sablier)
    function use(a) {
        if (s.phase !== 'play' || !valid(a)) return false;
        const A = get(a);
        if (!A || A.k !== 'sp') return false;
        if (A.sp === 'thermos') {
            s.energy = Math.min(s.emax, s.energy + ENERGY.thermos);
            put(a, null);
            s.stats.specials++;
            fx({ type: 'thermos' });
            return true;
        }
        if (A.sp === 'sablier') {
            s.freezeT = 10;
            put(a, null);
            s.stats.specials++;
            fx({ type: 'sablier' });
            return true;
        }
        return false;
    }

    function nextMamie() {
        const o = plan.mamie[s.mamieNext % plan.mamie.length];
        s.mamieNext += 1;
        return { ...o, id: ++s.uid, t0: s.time };
    }

    // ---------------------------------------------------------------- services, imprévus, renforts
    function startService() {
        s.phase = 'play';
        s.t = 0;
        s.next = 0;
        s.queue = [];
        s.spots = [null, null, null];
        s.cool = [0, 0.4, 0.8];
        s.freezeT = 0;
        s.inspectT = 0;
        s.perceT = 0;
        s.offer = null;
        s.event = plan.events[s.svc] ? { ...plan.events[s.svc] } : null;
        // pendant la pause, le sac se recharge un peu
        if (s.svc > 0) s.energy = Math.min(s.emax, s.energy + ENERGY.pause);
        if (s.svc === 2) {
            plan.ice.forEach((i) => (s.ice[i] = 2));
            s.panier = [nextMamie(), nextMamie()];
        }
        s.mark = { ...s.stats, avis: s.avis };
        fx({ type: 'service', svc: s.svc });
    }

    function startEvent(id) {
        if (id === 'surprise') {
            for (let k = 0; k < 3; k++) {
                const free = freeCells();
                if (!free.length) break;
                const i = free[rngEv.int(0, free.length - 1)];
                const content = rngEv.chance(0.2) ? { sp: rngEv.pick(['ruban', 'thermos']) } : { fam: rngEv.pick(fams()), lv: rngEv.chance(0.6) ? 2 : 3 };
                s.cells[i] = { k: 'parcel', content, id: ++s.uid, t0: s.time };
            }
        } else if (id === 'chocolat') {
            s.energy = Math.min(s.emax, s.energy + 6);
            s.spots.forEach((c) => c && c.state === 'wait' && (c.patience = c.max));
        } else if (id === 'inspection') s.inspectT = 20;
        else if (id === 'perce') s.perceT = 15;
        else if (id === 'froid') {
            const pool = [];
            for (let i = 0; i < COLS * s.rows; i++) if (s.ice[i] === 0 && !(s.cells[i] && s.cells[i].k === 'parcel')) pool.push(i);
            for (let k = 0; k < 3 && pool.length; k++) {
                const j = rngEv.int(0, pool.length - 1);
                s.ice[pool[j]] = 2;
                pool.splice(j, 1);
            }
        }
        fx({ type: 'event', id });
    }

    function endService() {
        // fermeture : ceux qui attendent encore repartent déçus (une demi-étoile d'avis chacun)
        let missed = 0;
        s.spots.forEach((c) => {
            if (c && c.state === 'wait') {
                partialPay(c);
                c.state = 'bye';
                c.leave = 0;
                missed += 1;
            }
        });
        missed += s.queue.length;
        s.queue = [];
        s.stats.missed += missed;
        if (missed) {
            s.avis = Math.max(0, s.avis - 0.5 * missed);
            s.streak = 0;
        }
        const m = s.mark;
        const st = s.stats;
        s.per.push({
            svc: s.svc,
            served: st.served - m.served,
            arrived: st.arrived - m.arrived,
            angry: st.angry - m.angry,
            coins: st.commandes + st.pourboires + st.serie + st.panier - (m.commandes + m.pourboires + m.serie + m.panier),
            avis: s.avis
        });
        s.freezeT = 0;
        s.inspectT = 0;
        s.perceT = 0;
        if (s.svc === SERVICES.length - 1) finishRun();
        else {
            s.phase = 'between';
            s.offer = plan.offers[s.svc];
            fx({ type: 'between', svc: s.svc });
        }
    }

    function applyBoost(id) {
        if (id === 'grandsac') {
            s.emax += 10;
            s.energy = Math.min(s.emax, s.energy + 10);
        } else if (id === 'bouilloire') s.every /= 1.4;
        else if (id === 'consigne') s.lockers = [null, null, null];
        else if (id === 'rallonge') s.rows = ROWS;
        else if (id === 'rubans') {
            for (let k = 0; k < 2; k++) {
                const i = freeCell();
                if (i >= 0) s.cells[i] = special('ruban');
            }
        } else if (id === 'sonnette') s.patienceMult = 1.2;
        else if (id === 'tri') s.bagBias = 0.85;
        else if (id === 'recyclerie') s.recycleFull = true;
    }
    function chooseBoost(id) {
        if (s.phase !== 'between' || !s.offer || !s.offer.includes(id)) return false;
        applyBoost(id);
        s.boosts.push(id);
        s.svc += 1;
        startService();
        return true;
    }

    function finishRun() {
        const st = s.stats;
        const sub = st.commandes + st.pourboires + st.serie + st.panier;
        const mult = 1 + PAY.avis * s.avis;
        const panierDone = st.mamie;
        s.final = {
            ...st,
            sub,
            mult,
            avis: s.avis,
            bestStreak: s.bestStreak,
            panierDone,
            paniers: Math.floor(st.mamie / 4),
            total: st.arrived,
            score: Math.round(sub * mult),
            boosts: s.boosts.slice()
        };
        s.phase = 'done';
        fx({ type: 'done' });
    }

    // ---------------------------------------------------------------- le temps qui passe
    function step(dt) {
        s.time += dt;
        if (s.phase !== 'play') {
            // les clients du bilan finissent de sortir
            s.spots.forEach((c, i) => {
                if (c) {
                    c.leave += dt;
                    if (c.leave > 0.9) s.spots[i] = null;
                }
            });
            return;
        }
        s.t += dt;
        const S = SERVICES[s.svc];
        s.regen += dt;
        while (s.regen >= s.every) {
            s.regen -= s.every;
            if (s.energy < s.emax) s.energy += 1;
        }
        s.freezeT = Math.max(0, s.freezeT - dt);
        s.inspectT = Math.max(0, s.inspectT - dt);
        s.perceT = Math.max(0, s.perceT - dt);
        // l'imprévu du service, annoncé 5 s avant
        const ev = s.event;
        if (ev && !ev.warned && s.t >= ev.t - 5) {
            ev.warned = true;
            fx({ type: 'radio', id: ev.id });
        }
        if (ev && ev.warned && !ev.done && s.t >= ev.t) {
            ev.done = true;
            startEvent(ev.id);
        }
        // arrivées (heures du jour) : d'abord dans la file, dehors
        const list = plan.services[s.svc].clients;
        while (s.next < list.length && list[s.next].at <= s.t) {
            const p = list[s.next++];
            const max = p.patience * s.patienceMult;
            s.queue.push({ id: ++s.uid, order: p.order.map((o) => ({ ...o, done: false })), type: p.type, look: p.look, patience: max, max, state: 'queue', leave: 0, enter: 0, no: 0 });
            s.stats.arrived += 1;
            if (p.type === 'vip') s.stats.vip += 1;
        }
        const drain = s.freezeT > 0 ? 0 : 1;
        // dehors, on patiente deux fois moins vite
        for (let q = s.queue.length - 1; q >= 0; q--) {
            const c = s.queue[q];
            c.patience -= dt * 0.5 * drain;
            if (c.patience <= 0) {
                s.queue.splice(q, 1);
                s.avis = Math.max(0, s.avis - (c.type === 'vip' ? 2 : 1));
                s.streak = 0;
                s.stats.angry += 1;
                fx({ type: 'angryOutside', vip: c.type === 'vip' });
            }
        }
        // le comptoir
        for (let i = 0; i < s.spots.length; i++) {
            const c = s.spots[i];
            s.cool[i] = Math.max(0, s.cool[i] - dt);
            if (!c) {
                if (s.cool[i] <= 0 && s.queue.length) {
                    const n = s.queue.shift();
                    n.state = 'wait';
                    n.enter = 0;
                    s.spots[i] = n;
                    fx({ type: 'enter', spot: i, vip: n.type === 'vip' });
                }
                continue;
            }
            c.enter += dt;
            c.no = Math.max(0, (c.no || 0) - dt);
            if (c.state === 'wait') {
                c.patience -= dt * drain;
                if (c.patience <= 0) {
                    c.patience = 0;
                    angry(c, i);
                }
            } else {
                c.leave += dt;
                if (c.leave > 0.9) {
                    s.spots[i] = null;
                    s.cool[i] = 0.6;
                }
            }
        }
        if (s.t >= S.dur) endService();
    }

    // départ : les objets du matin sur l'établi
    plan.start.forEach((o, i) => (s.cells[i] = item(o.fam, o.lv)));
    startService();

    return { s, plan, step, tapBag, move, serve, toPanier, recycle, use, chooseBoost, get, valid, usable, freeCells, wanted, lastLevee };
}
