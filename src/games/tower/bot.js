// Robot de test de la Tour des bonshommes : il joue une partie entière avec la vraie simulation (rules.js).
// Pour chaque objet : il choisit d'abord s'il passe par la réserve, puis où poser (pile au centre si la tour
// le permet, sinon du côté qui la rééquilibre), puis quand lâcher : il essaie chaque instant à venir sur une
// copie du monde (vent, mouette et balancement compris) et garde le premier qui tombe au bon endroit.
// Son « geste » est ensuite décalé d'une erreur de timing (sigma, en secondes) comme celle d'un humain :
// 0,02 s ≈ très bon joueur, 0,035 s ≈ bon joueur, 0,06 s ≈ joueur moyen.
// Sous Node : node tools/tower/calibrer.mjs ; dans le navigateur : window.tower.bot() (à l'écran) ou window.tower.sim() (sans dessin).

import { KINDS, PERFECT, STEP, balance, canSwap, cloneWorld, dropItem, perfectWin, stage, stepWorld, support, swapReserve, topItem } from './rules.js';
import { makeRng } from '../../december/seed.js';

function gauss(rng) {
    const u = Math.max(1e-9, rng.next());
    const v = rng.next();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function makeBot(opts = {}) {
    return {
        sigma: opts.sigma ?? 0.035,
        think: opts.think ?? 0.3, // temps de réaction minimal après l'arrivée d'un objet
        reserve: opts.reserve ?? true, // se sert de la réserve
        steer: opts.steer ?? true, // rééquilibre la tour (sinon vise toujours le centre)
        rng: makeRng(opts.seed ?? 7),
        plan: null
    };
}

// prédiction : lâcher dans d pas → { dx, landed, perfect } (sans toucher au vrai monde)
function predictor(w) {
    const base = cloneWorld(w);
    let at = 0;
    return (d) => {
        while (at < d) {
            stepWorld(base);
            at += 1;
        }
        if (base.state !== 'aim') return null;
        const c = cloneWorld(base);
        dropItem(c);
        for (let i = 0; i < 400 && c.state === 'fall'; i++) stepWorld(c);
        return c.result;
    };
}

// pire déséquilibre si l'objet se pose à dx du haut de la tour
function worstAfter(w, type, dx) {
    const top = topItem(w);
    const k = KINDS[type];
    const t = w.tower.slice();
    t.push({ x: top.x + dx, y: 0, w: k.w, h: k.h, m: k.m, sup: k.sup });
    return Math.abs(balance(t, w.baseIdx).worst);
}

function chooseTarget(w, type, bot) {
    const k = KINDS[type];
    if (!bot.steer) return 0;
    if (k.kind === 'acc' || type === 'hat' || type === 'flocon' || type === 'ice') return 0;
    if (worstAfter(w, type, 0) < 0.55) return 0;
    const sup = support(topItem(w));
    let best = 0;
    let bestV = Infinity;
    for (let dx = -sup + 6; dx <= sup - 6; dx += 1) {
        const v = worstAfter(w, type, dx) + Math.abs(dx) * 0.002;
        if (v < bestV) {
            bestV = v;
            best = dx;
        }
    }
    return best;
}

function wantSwap(w, bot) {
    if (!bot.reserve || !canSwap(w)) return false;
    const cur = w.hang.type;
    const res = w.reserve ? w.reserve.type : null;
    const top = topItem(w);
    const headOk = (top.kind === 'ball' || top.kind === 'ice') && !top.frozen;
    const bh = w.open >= 0 ? w.bonhommes[w.open] : null;
    const lean = Math.abs(balance(w.tower, w.baseIdx).worst);
    const accUseful = (t) => (t === 'carrot' || t === 'scarf') && headOk && bh && !bh[t];
    const hatTime = () => headOk && bh && ((bh.n >= 3 && bh.carrot && bh.scarf) || bh.n >= 4 || (bh.n >= 2 && lean > 0.55));
    if (cur === 'carrot' || cur === 'scarf') {
        if (accUseful(cur)) return false;
        return res !== cur;
    }
    if (cur === 'hat') return !hatTime() && res !== 'hat';
    // objet solide : sortir le chapeau ou l'accessoire gardé s'il tombe à pic
    if (res === 'hat' && hatTime()) return true;
    if (accUseful(res)) return true;
    // une grosse boule sur une petite : on préfère garder la grosse pour plus tard
    if (cur === 'L' && top.type === 'S' && res !== 'L' && res !== 'hat' && !(res === 'carrot' || res === 'scarf')) return true;
    if (cur === 'ice' && lean > 0.6 && res && KINDS[res].kind === 'ball') return true;
    return false;
}

function makePlan(w, bot) {
    if (wantSwap(w, bot)) return { swap: true };
    const type = w.hang.type;
    const target = chooseTarget(w, type, bot);
    const tol = target === 0 ? perfectWin(w) * 0.45 : 3;
    const pred = predictor(w);
    const start = Math.round(bot.think / STEP);
    const st = stage(w);
    const span = Math.round(((2 * Math.PI) / st.omega) * 1.6 / STEP);
    let first = -1;
    let best = -1;
    let bestErr = Infinity;
    for (let d = start; d < start + span; d += 2) {
        const r = pred(d);
        if (!r) continue;
        const err = Math.abs(r.dx - target);
        if (r.landed && err <= tol) {
            first = d;
            break;
        }
        if (r.landed && err < bestErr) {
            bestErr = err;
            best = d;
        }
    }
    const d = first >= 0 ? first : best >= 0 ? best : start;
    const noise = Math.round((gauss(bot.rng) * bot.sigma) / STEP);
    return { at: w.stepN + Math.max(1, d + noise), target };
}

// à appeler avant chaque pas de simulation
export function botTick(w, bot) {
    if (w.state !== 'aim') {
        bot.plan = null;
        return;
    }
    if (!bot.plan) bot.plan = makePlan(w, bot);
    if (bot.plan.swap) {
        swapReserve(w);
        bot.plan = null;
        return;
    }
    if (w.stepN >= bot.plan.at) {
        dropItem(w);
        bot.plan = null;
    }
}

export { PERFECT };
