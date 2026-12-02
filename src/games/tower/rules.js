// La Tour des bonshommes : les règles et la simulation, sans aucun dessin.
// Tout est déterministe : le scénario du jour (makeScenario, graine = date de Paris) + les gestes du joueur
// (lâcher, réserve) donnent toujours la même partie. La simulation avance à pas fixe (1/120 s, comme GameCanvas
// avec fixedStep) ; le jeu (TowerGame.jsx) et le robot de test (bot.js) s'en servent tels quels, et le robot
// tourne aussi sous Node pour caler la durée et le barème (imports avec l'extension .js pour ça).
//
// Le monde est vu de côté : x horizontal (0 = milieu du socle), y = altitude (0 = le sol, vers le haut).
// La tour est une pile d'objets posés les uns sur les autres (tower[0] = le socle du jardin) :
// - poser : l'objet suspendu à la grue se balance ; lâché, il tombe tout droit (le vent le pousse) et se pose
//   si son centre arrive au-dessus de l'appui de l'objet du dessus (`sup` × demi-largeur), sinon il roule et tombe ;
// - parfait : à PERFECT près du centre, il se cale pile dessus ; les parfaits d'affilée valent de plus en plus ;
// - équilibre : pour chaque jointure au-dessus de la dernière partie solide, le centre de gravité de ce qui est
//   au-dessus doit rester sur l'appui de la boule du dessous ; sinon tout le haut s'écroule (un essai en moins) ;
// - un chapeau termine un bonhomme (bonus, ×1,5 avec la carotte, ×1,5 avec l'écharpe) et le rend solide :
//   ce qui est dessous ne peut plus s'écrouler ; le palier de fin d'étape aussi (et il rend un essai perdu).

import { makeRng } from '../../december/seed.js';

export const STEP = 1 / 120;
export const UNIT = 44; // un mètre de tour (une boule moyenne)
export const G = 1900;
export const HOOK_GAP = 160; // du haut de la tour au bas de l'objet suspendu
export const PERFECT = 7;
export const WIND_V = 55; // dérive par point de vent, unités par seconde
export const LIVES = 3;
export const LIFE_STREAK = 5; // 5 parfaits d'affilée : un essai rendu
export const TIME_PAR = 360; // rythme : 2 points par seconde sous 6 minutes (partie gagnée)
const TAU = Math.PI * 2;

// Les objets : largeur, hauteur, poids, appui (part de la demi-largeur qui porte ce qui est posé dessus)
export const KINDS = {
    S: { kind: 'ball', w: 64, h: 36, m: 0.55, sup: 0.8 },
    M: { kind: 'ball', w: 84, h: 44, m: 1, sup: 0.8 },
    L: { kind: 'ball', w: 108, h: 54, m: 1.7, sup: 0.8 },
    ice: { kind: 'ice', w: 76, h: 40, m: 1.5, sup: 0.95 },
    hat: { kind: 'hat', w: 60, h: 30, m: 0.3, sup: 0.85 },
    carrot: { kind: 'acc', w: 44, h: 16, m: 0, sup: 0 },
    scarf: { kind: 'acc', w: 72, h: 18, m: 0, sup: 0 },
    flocon: { kind: 'flocon', w: 64, h: 36, m: 0.9, sup: 0.8 },
    base: { kind: 'base', w: 240, h: 22, m: 0, sup: 1 },
    palier: { kind: 'palier', w: 220, h: 18, m: 0, sup: 1 }
};
export const SOLID = (t) => ['ball', 'ice', 'flocon'].includes(KINDS[t].kind);

// Les 5 étapes : objectif en mètres au-dessus du palier précédent, balancier de la grue (amplitude, vitesse),
// sac d'objets (tiré par paquets de 12), mécaniques qui s'ajoutent.
export const STAGES = [
    { key: 'jardin', name: 'Le jardin de Mamie', goal: 12, amp: 140, omega: 1.6, bag: { M: 12 },
        news: 'Pile au centre : parfait ! Le niveau à bulle dit si la tour penche.' },
    { key: 'toits', name: 'Les toits du village', goal: 14, amp: 150, omega: 1.7, bag: { S: 3, M: 6, L: 3 }, reserve: true,
        news: 'Petites, moyennes, grosses boules, et la réserve pour en garder une.' },
    { key: 'clocher', name: 'Le clocher', goal: 14, amp: 160, omega: 1.8, bag: { S: 3, M: 4, L: 2, carrot: 1, scarf: 1, hat: 1 }, reserve: true, acc: true,
        news: 'Carottes, écharpes et chapeaux : un chapeau termine le bonhomme.' },
    { key: 'large', name: 'Le vent du large', goal: 14, amp: 165, omega: 1.85, bag: { S: 3, M: 4, L: 2, carrot: 1, scarf: 1, hat: 1 }, reserve: true, acc: true, wind: [1, 3],
        news: 'Rafales : la boule dérive en tombant et la tour se balance.' },
    { key: 'aurore', name: 'Sous l’aurore', goal: 14, amp: 165, omega: 1.9, bag: { S: 2, M: 3, L: 2, ice: 2, carrot: 1, scarf: 1, hat: 1 }, reserve: true, acc: true, wind: [1, 2], pivot: 50, final: true,
        news: 'Glaçons qui glissent, grue qui se déplace… et l’éclat tout en haut.' }
];

// Les imprévus du jour : un par étape, de l'étape 2 à l'étape 4 (tirés par la graine)
export const EVENTS = {
    mouette: { name: 'Mouette farceuse', text: 'Une mouette passe de temps en temps : si elle touche la boule qui tombe, elle la pousse.' },
    collante: { name: 'Neige collante', text: 'La neige colle aujourd’hui : les parfaits sont plus faciles.' },
    grue: { name: 'Grue capricieuse', text: 'La grue accélère puis ralentit sans prévenir.' },
    rafales: { name: 'Premières rafales', text: 'Quelques rafales légères, avant l’heure.' },
    grosses: { name: 'Grosse livraison', text: 'Mamie a roulé beaucoup de grosses boules : lourdes, mais larges.' }
};
const EVENT_KEYS = Object.keys(EVENTS);

// ---------------------------------------------------------------- scénario du jour
function windPlan(rng, strMin, strMax, calm = [3, 5.5], gust = [2.4, 3.8]) {
    const plan = [];
    let t = rng.range(2.5, 4.5);
    while (t < 900) {
        const dur = rng.range(gust[0], gust[1]);
        plan.push({ on: t, off: t + dur, dir: rng.chance(0.5) ? 1 : -1, str: rng.int(strMin, strMax) });
        t += dur + rng.range(calm[0], calm[1]);
    }
    return plan;
}

function gullPlan(rng) {
    const plan = [];
    let t = rng.range(4, 6);
    while (t < 900) {
        plan.push({ start: t, dir: rng.chance(0.5) ? 1 : -1, off: rng.range(45, 115) });
        t += GULL_SPAN / GULL_V + rng.range(2.2, 4.5);
    }
    return plan;
}
export const GULL_V = 240;
export const GULL_SPAN = 1040; // la mouette traverse de −520 à +520 autour de la grue

function heavier(bag) {
    const b = { ...bag };
    const take = Math.min(2, b.S || 0);
    b.S = (b.S || 0) - take;
    b.L = (b.L || 0) + take + 1;
    b.M = Math.max(1, (b.M || 0) - 1);
    return b;
}

export function makeScenario(rng) {
    // les imprévus : un par étape de 2 à 4, jamais « premières rafales » à l'étape du vent
    const pool = rng.shuffle(EVENT_KEYS);
    const events = {};
    [1, 2, 3].forEach((si) => {
        const i = pool.findIndex((k) => !(k === 'rafales' && STAGES[si].wind));
        events[si] = pool.splice(i, 1)[0];
    });
    const stages = STAGES.map((st, si) => {
        const bag = events[si] === 'grosses' ? heavier(st.bag) : st.bag;
        const flat = Object.entries(bag).flatMap(([k, n]) => Array(n).fill(k));
        const queue = [];
        for (let b = 0; b < 10; b++) queue.push(...rng.shuffle(flat));
        // jamais un accessoire en premier
        let guard = 0;
        while (!SOLID(queue[0]) && guard++ < 20) queue.push(queue.shift());
        const cols = queue.map(() => rng.int(0, 3));
        const wind = st.wind ? windPlan(rng, st.wind[0], st.wind[1]) : events[si] === 'rafales' ? windPlan(rng, 1, 1, [5.5, 8.5], [2, 3]) : null;
        const gulls = events[si] === 'mouette' ? gullPlan(rng) : null;
        return { queue, cols, wind, gulls, event: events[si] || null, phase0: rng.range(0, TAU), pivot0: rng.range(0, TAU), grue0: rng.range(0, TAU) };
    });
    return { stages, events };
}

export function dailyScenario(rng) {
    return makeScenario(rng);
}

// ---------------------------------------------------------------- monde
const piece = (type, extra = {}) => {
    const k = KINDS[type];
    return { type, kind: k.kind, w: k.w, h: k.h, m: k.m, sup: k.sup, x: 0, y: 0, frozen: false, bh: -1, perfect: false, col: 0, ...extra };
};

export function createWorld(scn) {
    const base = piece('base', { frozen: true });
    return {
        scn,
        stepN: 0,
        time: 0,
        stageIdx: 0,
        stageT: 0,
        state: 'card',
        stateT: 0,
        next: null,
        tower: [base],
        baseIdx: 0, // dernier objet solide (rien en dessous ne peut plus tomber)
        stageBaseAlt: base.h,
        cx: 0, // centre du balancier (la grue se recentre à chaque palier)
        phase: scn.stages[0].phase0,
        hang: null, // { type, col }
        falling: null, // { type, col, x, y, vx, vy, bumped }
        reserve: null,
        swapped: false,
        lives: LIVES,
        streak: 0,
        wind: 0,
        windWarn: null,
        windIdx: 0,
        gull: null,
        gullIdx: 0,
        sway: 0,
        swayAmp: 0,
        swayPh: 0,
        qi: 0,
        finalReady: false,
        stageLost: 0,
        bonhommes: [],
        open: -1, // bonhomme en cours (−1 : aucun)
        collapse: null, // { from, items } pendant l'écroulement
        last: null, // dernière pose : { type, dx, perfect, landed }
        stats: { drops: 0, solids: 0, perfects: 0, bestStreak: 0, misses: 0, collapses: 0, lostItems: 0, bonhommes: 0, complets: 0, paliers: 0, sansFaute: 0, eclat: false, eclatPerfect: false, lifeBack: 0, swaps: 0, bumps: 0 },
        pts: { perfect: 0, bonhomme: 0, palier: 0, eclat: 0 },
        events: [],
        predict: false,
        result: null
    };
}

// Copie légère pour les prédictions du robot : la tour est partagée (une prédiction ne la modifie pas)
export function cloneWorld(w) {
    return {
        ...w,
        falling: w.falling && { ...w.falling },
        hang: w.hang && { ...w.hang },
        tower: w.tower.slice(),
        stats: { ...w.stats },
        pts: { ...w.pts },
        events: [],
        predict: true,
        result: null
    };
}

export const stage = (w) => STAGES[w.stageIdx];
export const stageScn = (w) => w.scn.stages[w.stageIdx];
export const topItem = (w) => w.tower[w.tower.length - 1];
export const topAlt = (w) => {
    const t = topItem(w);
    return t.y + t.h;
};
export const goalAlt = (w) => w.stageBaseAlt + stage(w).goal * UNIT;
export const support = (it) => (it.sup * it.w) / 2;
export const hookAlt = (w) => topAlt(w) + HOOK_GAP;
export const perfectWin = (w) => PERFECT * (stageScn(w).event === 'collante' ? 1.6 : 1);
export const reserveOpen = (w) => !!stage(w).reserve;

// position du balancier (centre de l'objet suspendu)
export function hangX(w) {
    const st = stage(w);
    const piv = st.pivot ? st.pivot * Math.sin(0.5 * w.stageT + stageScn(w).pivot0) : 0;
    return w.cx + piv + st.amp * Math.sin(w.phase);
}
function omega(w) {
    const st = stage(w);
    if (stageScn(w).event === 'grue') return st.omega * (1 + 0.35 * Math.sin((TAU * w.stageT) / 6.5 + stageScn(w).grue0));
    return st.omega;
}

// décalage dû au balancement de la tour (rafales), pour un objet posé à l'altitude alt
export function swayAt(w, alt) {
    const base = w.tower[w.baseIdx];
    const k = Math.max(0, Math.min(1, (alt - (base.y + base.h)) / 300));
    return w.sway * k;
}
export const effX = (w, it) => it.x + swayAt(w, it.y);

// Équilibre : pour chaque jointure au-dessus de la partie solide, rapport entre le décalage du centre de gravité
// de ce qui est au-dessus et l'appui de l'objet du dessous. |r| > 1 : ça tombe.
export function balance(tower, baseIdx) {
    let mass = 0;
    let mom = 0;
    let worst = 0;
    let worstJ = -1;
    let fail = -1;
    for (let j = tower.length - 2; j >= baseIdx; j--) {
        const up = tower[j + 1];
        mass += up.m;
        mom += up.m * up.x;
        if (mass <= 0) continue;
        const it = tower[j];
        const r = (mom / mass - it.x) / Math.max(1, support(it));
        if (Math.abs(r) > Math.abs(worst)) {
            worst = r;
            worstJ = j;
        }
        if (Math.abs(r) > 1) fail = j;
    }
    return { worst, worstJ, fail };
}

function emit(w, ev) {
    if (!w.predict) w.events.push(ev);
}

function enter(w, state) {
    w.state = state;
    w.stateT = 0;
    if (state === 'reload') {
        w.swapped = false;
        if (w.finalReady) w.hang = { type: 'flocon', col: 0 };
        else w.hang = nextFromQueue(w);
    } else if (state === 'palier') {
        palier(w);
    }
}

function nextFromQueue(w) {
    const sc = stageScn(w);
    const i = w.qi % sc.queue.length;
    w.qi += 1;
    return { type: sc.queue[i], col: sc.cols[i] };
}

// ---------------------------------------------------------------- gestes du joueur
export function canDrop(w) {
    return w.state === 'aim' && !!w.hang;
}

export function dropItem(w) {
    if (!canDrop(w)) return false;
    const it = KINDS[w.hang.type];
    w.falling = { ...w.hang, x: hangX(w), y: hookAlt(w), vx: 0, vy: 0, bumped: false, h: it.h, w: it.w };
    w.hang = null;
    w.state = 'fall';
    w.stateT = 0;
    if (!w.predict) w.stats.drops += 1;
    emit(w, { type: 'drop' });
    return true;
}

export function canSwap(w) {
    return w.state === 'aim' && !!w.hang && reserveOpen(w) && !w.swapped && w.hang.type !== 'flocon';
}

export function swapReserve(w) {
    if (!canSwap(w)) return false;
    const cur = w.hang;
    if (w.reserve) {
        w.hang = w.reserve;
    } else {
        w.hang = nextFromQueue(w);
    }
    w.reserve = cur;
    w.swapped = true;
    w.stats.swaps += 1;
    emit(w, { type: 'swap', put: cur.type, got: w.hang.type });
    return true;
}

// ---------------------------------------------------------------- pose
function resolve(w) {
    const f = w.falling;
    const top = topItem(w);
    const tAlt = top.y + top.h;
    const dx = f.x - effX(w, top);
    const k = KINDS[f.type];
    const pw = perfectWin(w);
    const perfect = Math.abs(dx) <= pw;
    const isAcc = k.kind === 'acc';
    const topIsHead = (top.kind === 'ball' || top.kind === 'ice') && !top.frozen;
    // accessoires : il faut une tête (une boule du bonhomme en cours) et ne pas l'avoir déjà
    let landed;
    let reason = '';
    if (isAcc) {
        const bh = w.open >= 0 ? w.bonhommes[w.open] : null;
        landed = topIsHead && Math.abs(dx) <= top.w / 2 && !(bh && bh[f.type]);
        if (!topIsHead) reason = 'head';
        else if (bh && bh[f.type]) reason = 'twice';
    } else if (f.type === 'hat') {
        landed = topIsHead && Math.abs(dx) <= support(top);
        if (!topIsHead) reason = 'head';
    } else {
        landed = Math.abs(dx) <= support(top);
    }
    // un glaçon pas parfait glisse encore (0,8 × l'écart, au plus 14), et peut glisser jusqu'au bord
    let restX = perfect ? top.x : f.x - swayAt(w, tAlt);
    if (landed && f.type === 'ice' && !perfect) {
        restX += Math.sign(dx) * Math.min(14, Math.abs(dx) * 0.8);
        if (Math.abs(restX - top.x) > support(top)) landed = false;
    }
    if (w.predict) {
        w.result = { dx, landed, perfect: landed && perfect, restX };
        w.state = 'predicted';
        return;
    }
    w.last = { type: f.type, dx, perfect: landed && perfect, landed };
    w.falling = null;
    if (!landed) {
        miss(w, f, dx, reason);
        return;
    }
    if (isAcc) {
        const bh = w.bonhommes[w.open];
        bh[f.type] = true;
        if (f.type === 'scarf') bh.scarfCol = f.col;
        emit(w, { type: 'acc', item: f.type, x: f.x, alt: tAlt, complet: bh.carrot && bh.scarf });
        w.next = 'reload';
        w.state = 'settle';
        w.stateT = 0;
        return;
    }
    // un objet solide (ou un chapeau) se pose
    const it = piece(f.type, { x: restX, y: tAlt, perfect, col: f.col });
    if (k.kind !== 'hat') {
        if (w.open < 0) {
            w.bonhommes.push({ n: 0, carrot: false, scarf: false, scarfCol: 0, hat: false, hatCol: 0, allPerfect: true });
            w.open = w.bonhommes.length - 1;
        }
        const bh = w.bonhommes[w.open];
        bh.n += 1;
        bh.allPerfect = bh.allPerfect && perfect;
        it.bh = w.open;
        w.stats.solids += 1;
    } else {
        it.bh = w.open;
    }
    w.tower.push(it);
    // série de parfaits
    if (perfect) {
        w.streak += 1;
        w.stats.perfects += 1;
        w.stats.bestStreak = Math.max(w.stats.bestStreak, w.streak);
        const p = 10 + 5 * Math.min(w.streak - 1, 10);
        w.pts.perfect += p;
        emit(w, { type: 'perfect', streak: w.streak, pts: p, x: it.x, alt: tAlt + it.h });
        if (w.streak % LIFE_STREAK === 0 && w.lives < LIVES) {
            w.lives += 1;
            w.stats.lifeBack += 1;
            emit(w, { type: 'life' });
        }
    } else {
        if (w.streak >= 3) emit(w, { type: 'streakLost', streak: w.streak });
        w.streak = 0;
        emit(w, { type: 'land', dx, x: it.x, alt: tAlt + it.h, item: f.type });
    }
    if (f.type === 'flocon') {
        w.stats.eclat = true;
        w.stats.eclatPerfect = perfect;
        w.pts.eclat = 500 + (perfect ? 250 : 0);
        emit(w, { type: 'eclat', perfect });
        w.state = 'final';
        w.stateT = 0;
        return;
    }
    if (k.kind === 'hat') {
        closeBonhomme(w, it);
    } else {
        // équilibre : tout le haut tombe à la jointure la plus basse qui lâche
        const b = balance(w.tower, w.baseIdx);
        if (b.fail >= 0) {
            startCollapse(w, b.fail);
            return;
        }
    }
    w.next = topAlt(w) >= goalAlt(w) - 0.01 ? 'palier' : 'reload';
    w.state = 'settle';
    w.stateT = 0;
}

function closeBonhomme(w, hat) {
    const bh = w.bonhommes[w.open];
    bh.hat = true;
    bh.hatCol = hat.col;
    const n = Math.min(5, bh.n);
    const mult = 1 + (bh.carrot ? 0.5 : 0) + (bh.scarf ? 0.5 : 0);
    const pts = Math.round(30 * n * mult) + (bh.allPerfect && bh.n >= 2 ? 50 : 0);
    w.pts.bonhomme += pts;
    w.stats.bonhommes += 1;
    if (bh.carrot && bh.scarf) w.stats.complets += 1;
    w.tower.forEach((t) => {
        t.frozen = true;
    });
    w.baseIdx = w.tower.length - 1;
    w.open = -1;
    emit(w, { type: 'bonhomme', pts, n: bh.n, complet: bh.carrot && bh.scarf, carrot: bh.carrot, scarf: bh.scarf, allPerfect: bh.allPerfect && bh.n >= 2, x: hat.x, alt: hat.y + hat.h });
}

function loseLife(w) {
    w.lives -= 1;
    w.stageLost += 1;
    if (w.streak >= 3) emit(w, { type: 'streakLost', streak: w.streak });
    w.streak = 0;
}

function miss(w, f, dx, reason) {
    const k = KINDS[f.type];
    const solid = k.kind !== 'acc' && f.type !== 'hat';
    if (solid) {
        loseLife(w);
        w.stats.misses += 1;
    } else if (f.type === 'hat' && w.streak) {
        // un chapeau raté ne coûte pas d'essai, mais casse la série
        if (w.streak >= 3) emit(w, { type: 'streakLost', streak: w.streak });
        w.streak = 0;
    }
    emit(w, { type: 'miss', item: f.type, col: f.col, x: f.x, alt: topAlt(w), dir: Math.sign(dx) || 1, solid, reason, lives: w.lives });
    w.next = w.lives > 0 ? 'reload' : 'over';
    w.state = 'miss';
    w.stateT = 0;
}

function startCollapse(w, j) {
    const items = w.tower.slice(j + 1);
    const pivot = w.tower[j];
    const b = balance(w.tower, w.baseIdx);
    w.collapse = { from: j, items, dir: Math.sign(b.worst) || 1, pivotX: pivot.x, pivotAlt: pivot.y + pivot.h };
    loseLife(w);
    w.stats.collapses += 1;
    w.stats.lostItems += items.length;
    emit(w, { type: 'collapse', n: items.length, dir: w.collapse.dir, lives: w.lives });
    w.state = 'collapse';
    w.stateT = 0;
}

function endCollapse(w) {
    const c = w.collapse;
    w.tower.length = c.from + 1;
    // le bonhomme en cours perd sa tête : la carotte et l'écharpe tombent avec
    if (w.open >= 0) {
        const bh = w.bonhommes[w.open];
        const lost = c.items.filter((it) => it.bh === w.open && it.kind !== 'hat').length;
        bh.n = Math.max(0, bh.n - lost);
        if (lost) {
            bh.carrot = false;
            bh.scarf = false;
            bh.allPerfect = false;
        }
        if (bh.n === 0) w.open = -1;
    }
    w.collapse = null;
    enter(w, w.lives > 0 ? 'reload' : 'over');
}

function palier(w) {
    const st = stage(w);
    const clean = w.stageLost === 0;
    const pts = 150 + (clean ? 100 : 0);
    w.pts.palier += pts;
    w.stats.paliers += 1;
    if (clean) w.stats.sansFaute += 1;
    // le Maire rend un essai à chaque palier (3 au plus)
    const life = w.lives < LIVES;
    if (life) {
        w.lives += 1;
        w.stats.lifeBack += 1;
    }
    emit(w, { type: 'palier', pts, clean, life, final: !!st.final, stage: w.stageIdx });
    if (st.final) {
        w.finalReady = true;
        return;
    }
    const top = topItem(w);
    const pl = piece('palier', { x: top.x, y: top.y + top.h, frozen: true });
    w.tower.forEach((t) => {
        t.frozen = true;
    });
    w.tower.push(pl);
    w.baseIdx = w.tower.length - 1;
    w.open = -1;
}

const DUR = { card: 2.2, reload: 0.45, settle: 0.28, miss: 0.75, collapse: 1.05, palier: 2.6, final: 3.6 };
export { DUR };

// ---------------------------------------------------------------- pas de simulation
export function stepWorld(w, dt = STEP) {
    w.stepN += 1;
    if (w.state === 'won' || w.state === 'over' || w.state === 'predicted') return;
    w.time += dt;
    w.stateT += dt;
    w.stageT += dt;
    w.phase += omega(w) * dt;

    // vent (rafales du jour) et balancement de la tour
    const sc = stageScn(w);
    let wind = 0;
    w.windWarn = null;
    if (sc.wind) {
        while (w.windIdx < sc.wind.length && sc.wind[w.windIdx].off <= w.stageT) w.windIdx += 1;
        const g = sc.wind[w.windIdx];
        if (g) {
            if (w.stageT >= g.on) {
                const k = Math.min(1, (w.stageT - g.on) / 0.4, (g.off - w.stageT) / 0.4);
                wind = g.dir * g.str * Math.max(0, k);
            } else if (w.stageT >= g.on - 1.3) w.windWarn = g;
        }
    }
    w.wind = wind;
    const target = Math.abs(wind) * 5.5;
    w.swayAmp += (target - w.swayAmp) * Math.min(1, dt * (target > w.swayAmp ? 1.6 : 0.7));
    w.swayPh += (dt * TAU) / 1.7;
    w.sway = w.swayAmp * Math.sin(w.swayPh) + wind * 1.5;

    // la mouette farceuse
    w.gull = null;
    if (sc.gulls) {
        while (w.gullIdx < sc.gulls.length && sc.gulls[w.gullIdx].start + GULL_SPAN / GULL_V <= w.stageT) w.gullIdx += 1;
        const gp = sc.gulls[w.gullIdx];
        if (gp && w.stageT >= gp.start) {
            const u = (w.stageT - gp.start) * GULL_V - GULL_SPAN / 2;
            w.gull = { x: w.cx + gp.dir * u, alt: topAlt(w) + gp.off, dir: gp.dir, i: w.gullIdx };
        } else if (gp && w.stageT >= gp.start - 1.2) w.gull = { warn: true, dir: gp.dir, alt: topAlt(w) + gp.off, i: w.gullIdx };
    }

    switch (w.state) {
        case 'card':
            if (w.stateT >= DUR.card) enter(w, 'reload');
            break;
        case 'reload':
            if (w.stateT >= DUR.reload) {
                w.state = 'aim';
                w.stateT = 0;
            }
            break;
        case 'fall': {
            const f = w.falling;
            f.vy += G * dt;
            f.y -= f.vy * dt;
            f.x += (w.wind * WIND_V + f.vx) * dt;
            const gl = w.gull;
            if (gl && !gl.warn && !f.bumped && Math.abs(gl.x - f.x) < 22 + f.w / 2 && gl.alt > f.y - 10 && gl.alt < f.y + f.h + 10) {
                f.bumped = true;
                f.vx += gl.dir * 170;
                if (!w.predict) w.stats.bumps += 1;
                emit(w, { type: 'bump', x: f.x, alt: f.y + f.h / 2 });
            }
            if (f.y <= topAlt(w)) {
                f.y = topAlt(w);
                resolve(w);
            }
            break;
        }
        case 'settle':
            if (w.stateT >= DUR.settle) enter(w, w.next);
            break;
        case 'miss':
            if (w.stateT >= DUR.miss) enter(w, w.next);
            break;
        case 'collapse':
            if (w.stateT >= DUR.collapse) endCollapse(w);
            break;
        case 'palier':
            if (w.stateT >= DUR.palier) {
                if (w.finalReady) {
                    enter(w, 'reload');
                } else {
                    w.stageIdx += 1;
                    w.stageT = 0;
                    w.qi = 0;
                    w.stageLost = 0;
                    w.windIdx = 0;
                    w.gullIdx = 0;
                    w.phase = w.scn.stages[w.stageIdx].phase0;
                    w.cx = topItem(w).x;
                    w.stageBaseAlt = topAlt(w);
                    enter(w, 'card');
                }
            }
            break;
        case 'final':
            if (w.stateT >= DUR.final) {
                w.state = 'won';
                w.stateT = 0;
                emit(w, { type: 'won' });
            }
            break;
        default:
            break;
    }
}

// ---------------------------------------------------------------- score
export const POINTS = { meter: 25, life: 250, perSecond: 2 };

export function scoreOf(w) {
    const won = w.state === 'won';
    const top = topAlt(w);
    const meters = Math.round((top / UNIT) * 10) / 10;
    const heightPts = Math.round((top / UNIT) * POINTS.meter);
    const livesPts = won ? w.lives * POINTS.life : 0;
    const timePts = won ? Math.max(0, Math.round(TIME_PAR - w.time)) * POINTS.perSecond : 0;
    const total = heightPts + w.pts.palier + w.pts.perfect + w.pts.bonhomme + w.pts.eclat + livesPts + timePts;
    return { total, won, meters, heightPts, livesPts, timePts, ...w.pts };
}

// score « en direct » (sans les bonus de fin)
export function liveScore(w) {
    return Math.round((topAlt(w) / UNIT) * POINTS.meter) + w.pts.palier + w.pts.perfect + w.pts.bonhomme + w.pts.eclat;
}

export function newRng(seed) {
    return makeRng(seed);
}
