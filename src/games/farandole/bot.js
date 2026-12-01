// Le robot de test de « La Farandole de Flocon » : joue une partie entière sur le vrai moteur (engine.js),
// dans le navigateur (window.farandole.bot) comme dans Node (tools/farandole/calibrer.mjs).
// À chaque pas : parcours en largeur « dans le temps » (une case de la file se libère quand la queue y est passée),
// cible = éclat doré atteignable à temps, chocolat, poisson, puis l'arche une fois l'objectif atteint ;
// avant de foncer, il rejoue le chemin sur une file virtuelle et vérifie qu'il pourra encore s'en sortir
// (sinon : mode survie, la case qui laisse le plus de place). Les profils imitent des joueurs moins parfaits :
// virages pris une case trop tard, éclats lointains ignorés, quelques poissons de plus avant de sortir.
import { makeRng } from '../../december/seed.js';
import { DX, DY, GATE, HOLE, N, STEP, WATER, at, createWorld, cx, cy, go, lengthOf, manche, nextManche, passable, startManche, timeLeft, update } from './engine.js';

export const PROFILES = {
    expert: { late: 0, wiggle: 0, goldReach: 1, extra: 0, chocs: true },
    bon: { late: 0.22, wiggle: 0.02, goldReach: 0.8, extra: 1, chocs: true },
    moyen: { late: 0.4, wiggle: 0.06, goldReach: 0.55, extra: 2, chocs: false }
};

const inGrid = (x, y) => x >= 0 && y >= 0 && x < N && y < N;

// la case d'arrivée en partant de u dans la direction d (trou de pêche : on ressort de son jumeau) ; -1 : mur, -2 : arche ouverte
function nextCell(w, cells, u, d) {
    const x = cx(u) + DX[d];
    const y = cy(u) + DY[d];
    if (!inGrid(x, y)) return -1;
    const v = at(x, y);
    const t = cells[v];
    if (t === GATE) return w.gateOpen ? -2 : -1;
    if (t === WATER) return -1;
    if (!passable(t)) return -1;
    return t === HOLE ? w.A.partner[v] : v;
}

// freeAt[c] : à partir de quel pas la tête peut entrer dans c (0 : libre)
function freeTimes(body, grow) {
    const f = new Int16Array(N * N);
    const len = body.length;
    for (let i = 0; i < len; i++) f[body[i]] = len - i + grow;
    return f;
}

// parcours en largeur dans le temps depuis la tête (dir : direction actuelle, pas de demi-tour au premier pas)
function bfs(w, cells, body, dir, grow) {
    const free = freeTimes(body, grow);
    const dist = new Int16Array(N * N).fill(-1);
    const first = new Int8Array(N * N).fill(-1);
    const din = new Int8Array(N * N).fill(-1);
    const par = new Int16Array(N * N).fill(-1);
    let gate = null;
    const head = body[0];
    const q = [];
    for (let d = 0; d < 4; d++) {
        if (dir >= 0 && d === (dir + 2) % 4) continue;
        const v = nextCell(w, cells, head, d);
        if (v === -2) {
            if (!gate) gate = { dist: 1, first: d, from: head };
            continue;
        }
        if (v < 0 || free[v] > 1 || dist[v] >= 0) continue;
        dist[v] = 1;
        first[v] = d;
        din[v] = d;
        par[v] = head;
        q.push(v);
    }
    for (let qi = 0; qi < q.length; qi++) {
        const u = q[qi];
        const k = dist[u] + 1;
        for (let d = 0; d < 4; d++) {
            const v = nextCell(w, cells, u, d);
            if (v === -2) {
                if (!gate) gate = { dist: k, first: first[u], from: u };
                continue;
            }
            if (v < 0 || v === head || dist[v] >= 0 || free[v] > k) continue;
            dist[v] = k;
            first[v] = first[u];
            din[v] = d;
            par[v] = u;
            q.push(v);
        }
    }
    return { dist, first, din, par, gate, free };
}

// le chemin (liste de cases) jusqu'à c
function pathTo(R, head, c) {
    const out = [];
    for (let v = c; v !== head && v >= 0; v = R.par[v]) out.push(v);
    return out.reverse();
}

// rejoue le chemin sur une file virtuelle : à l'arrivée, la tête peut-elle encore rattraper sa queue ?
function safeAfter(w, path, grows, dirEnd) {
    const body = w.body.map((s) => s.c);
    let grow = w.grow;
    for (let i = 0; i < path.length; i++) {
        body.unshift(path[i]);
        if (grow > 0) grow--;
        else body.pop();
    }
    grow += grows;
    const R = bfs(w, w.cells, body, dirEnd, grow);
    if (R.gate && w.gateOpen) return true;
    return R.dist[body[body.length - 1]] > 0;
}

// mode survie : la direction d'où l'on peut encore rattraper sa queue, et qui laisse le plus de cases atteignables
function survive(w) {
    let best = -1;
    let bestN = -1;
    const head = w.body[0].c;
    for (let d = 0; d < 4; d++) {
        if (d === (w.dir + 2) % 4) continue;
        const v = nextCell(w, w.cells, head, d);
        if (v === -2) return d;
        if (v < 0) continue;
        if (w.body.some((s, i) => s.c === v && !(i === w.body.length - 1 && w.grow === 0))) continue;
        const body = [v, ...w.body.map((s) => s.c)];
        let grow = w.grow;
        if (grow > 0) grow--;
        else body.pop();
        const R = bfs(w, w.cells, body, d, grow);
        let n = 0;
        for (let c = 0; c < N * N; c++) if (R.dist[c] > 0) n++;
        if (R.dist[body[body.length - 1]] > 0) n += 1000;
        if (n > bestN) {
            bestN = n;
            best = d;
        }
    }
    return best < 0 ? w.dir : best;
}

export function makeBot(opts = {}) {
    const p = { ...PROFILES[opts.profile || 'expert'], ...(opts.p || {}) };
    return { p, rng: makeRng(opts.seed ?? 11), extraLeft: null, m: -1, lateUsed: false };
}

// décide du prochain virage (appelé par le moteur juste avant chaque pas)
export function botDecide(w, bot) {
    const p = bot.p;
    if (bot.m !== w.m) {
        bot.m = w.m;
        bot.extraLeft = p.extra ? bot.rng.int(0, p.extra) : 0;
        bot.fishAtGate = -1;
    }
    // l'arche ouverte : quelques poissons de plus (profils gourmands), puis la sortie
    if (w.gateOpen && bot.fishAtGate < 0) bot.fishAtGate = w.stats.fish;
    if (w.gateOpen && w.stats.fish > bot.fishAtGate) {
        bot.extraLeft -= w.stats.fish - bot.fishAtGate;
        bot.fishAtGate = w.stats.fish;
    }
    const M = manche(w);
    const head = w.body[0].c;
    const R = bfs(w, w.cells, w.body.map((s) => s.c), w.dir, w.grow);
    const targets = [];
    const left = timeLeft(w);
    if (w.gold && R.dist[w.gold.c] > 0) {
        const steps = R.dist[w.gold.c];
        const time = (w.gold.until - w.t) * M.speed;
        if (steps <= time * p.goldReach - 1) targets.push({ c: w.gold.c, pri: 0, grows: 1 });
    }
    if (w.choc && p.chocs && R.dist[w.choc.c] > 0 && R.dist[w.choc.c] < 14) targets.push({ c: w.choc.c, pri: 1, grows: 1 });
    // l'objectif atteint : sortir (après quelques poissons de plus pour les profils gourmands), sauf si le temps presse
    const wantExit = w.gateOpen && (bot.extraLeft <= 0 || left < 12);
    if (w.gateOpen && R.gate && wantExit) targets.push({ gate: true, pri: 2 });
    if (w.fish >= 0 && R.dist[w.fish] > 0 && !wantExit) targets.push({ c: w.fish, pri: 3, grows: 1 });
    if (w.gateOpen && R.gate && !wantExit && w.fish < 0) targets.push({ gate: true, pri: 2 });
    targets.sort((a, b) => a.pri - b.pri);

    let choice = -1;
    for (const tg of targets) {
        if (tg.gate) {
            choice = R.gate.first;
            break;
        }
        const path = pathTo(R, head, tg.c);
        if (path.length && safeAfter(w, path, tg.grows, R.din[tg.c])) {
            choice = R.first[tg.c];
            break;
        }
    }
    if (choice < 0) choice = survive(w);

    // imperfections humaines : un virage pris une case trop tard (si tout droit ne tue pas), un petit écart
    if (choice !== w.dir && p.late && !bot.lateUsed && bot.rng.chance(p.late)) {
        const v = nextCell(w, w.cells, head, w.dir);
        if (v >= 0 && !w.body.some((s) => s.c === v)) {
            // (un joueur en retard d'une case se rattrape presque toujours : seulement s'il reste de la place)
            const body = [v, ...w.body.map((s) => s.c)];
            if (w.grow === 0) body.pop();
            const R2 = bfs(w, w.cells, body, w.dir, Math.max(0, w.grow - 1));
            let n = 0;
            for (let c = 0; c < N * N; c++) if (R2.dist[c] > 0) n++;
            if (n > lengthOf(w) + 6 || bot.rng.chance(0.15)) {
                bot.lateUsed = true;
                w.queue = [];
                return;
            }
        }
    }
    bot.lateUsed = false;
    if (p.wiggle && bot.rng.chance(p.wiggle)) {
        const d = bot.rng.chance(0.5) ? (w.dir + 1) % 4 : (w.dir + 3) % 4;
        const v = nextCell(w, w.cells, head, d);
        if (v >= 0 && !w.body.some((s) => s.c === v)) {
            const body = [v, ...w.body.map((s) => s.c)];
            const R2 = bfs(w, w.cells, body, d, w.grow);
            let n = 0;
            for (let c = 0; c < N * N; c++) if (R2.dist[c] > 0) n++;
            if (n > lengthOf(w) * 2) choice = d;
        }
    }
    w.queue = choice === w.dir ? [] : [choice];
}

// le robot joue la manche en cours depuis l'état « prêt »
export function botStart(w, bot) {
    w.brain = (ww) => botDecide(ww, bot);
    go(w);
}

// une partie entière sans dessin (même scénario du jour) : renvoie le monde à la fin.
// pause : secondes ajoutées par manche pour les écrans (carte de la manche, compte à rebours, sortie) dans la durée « réelle »
export function simulate(day, opts = {}) {
    const w = createWorld(day);
    const bot = makeBot(opts);
    startManche(w, 0);
    for (let guard = 0; guard < 20; guard++) {
        botStart(w, bot);
        for (let i = 0; w.state === 'play' && i < 120 * 200; i++) {
            update(w, STEP);
            w.events.length = 0;
        }
        if (!nextManche(w)) break;
    }
    w.brain = null;
    return w;
}
