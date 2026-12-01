// « La Farandole de Flocon » (identifiant `farandole`) : la logique pure, sans dessin, testable dans Node.
// Flocon mène une farandole de manchots sur la banquise : la file avance toute seule sur une grille de N × N cases,
// on choisit seulement où elle tourne. Chaque chose ramassée ajoute un manchot au bout de la file ; la partie
// s'arrête si la tête touche un obstacle, l'eau ou la file elle-même.
// 4 manches de plus en plus serrées (MANCHES) : un objectif de longueur, puis l'arche de glace s'ouvre et il faut
// y entrer ; un chrono par manche (temps écoulé : la manche est perdue, on passe à la suivante).
// Mécaniques : rochers, sapins, congères, igloos ; glace fine (casse quand le dernier manchot la quitte, regèle
// après REFREEZE s) ; trous de pêche reliés par paires (on plonge dans l'un, on ressort de l'autre dans le même sens) ;
// éclats dorés qui disparaissent vite ; chocolat chaud (tout ralentit, le chrono aussi).
// Scénario du jour : arènes, poissons, éclats et chocolats tirés de la graine (date de Paris + identifiant),
// donc les mêmes pour tout le monde ce jour-là. Arènes vérifiées (verify) : tout est relié, aucun couloir
// d'une case (chaque case libre appartient à un carré 2 × 2 libre : on peut toujours faire demi-tour),
// départ dégagé sur 6 cases, devant de l'arche libre. Chaque objet n'apparaît que sur une case atteignable
// depuis la tête sans traverser la file (parcours en largeur) : il est toujours possible d'aller le chercher.
import { hash32, makeRng } from '../../december/seed.js';

export const ID = 'farandole';
export const SEED_VERSION = 1;
export const N = 15; // côté de la grille (la même sur ordinateur et sur téléphone : même arène pour tous)
export const DX = [1, 0, -1, 0];
export const DY = [0, 1, 0, -1];
export const DIR_NAMES = ['droite', 'bas', 'gauche', 'haut'];
export const FLOOR = 0;
export const ROCK = 1;
export const THIN = 2;
export const HOLE = 3;
export const SEA = 4;
export const GATE = 5;
export const WATER = 6; // glace fine cassée (le temps qu'elle regèle)
export const STEP = 1 / 120;
export const REFREEZE = 9; // secondes (temps de manche) avant que l'eau regèle en glace fine
export const SLOW = { factor: 0.6, dur: 6 }; // chocolat chaud : tout ralentit (secondes réelles)
export const START = { x: 3, y: 7, len: 3 }; // tête, file vers la gauche, direction : droite
export const PTS = { fish: 10, gold: 50, choc: 20, manche: 200, perSec: 10, len: 10, grand: 300 };
// mentions (écran de fin) : calées avec le robot (tools/farandole/calibrer.mjs)
export const GRADES = { S: 3200, A: 2700, B: 1900 };

// Les manches : vitesse (cases par seconde), objectif de longueur (Flocon compris), chrono (s), bordure de mer
// (la banquise rétrécit), obstacles, plaques de glace fine, paires de trous de pêche, éclats dorés (et leur durée),
// chocolats chauds. Les poids des obstacles : rocher, sapin, congère de 2, congère de 3, igloo, rochers en L.
export const MANCHES = [
    {
        key: 'baie', name: 'La baie aux harengs', speed: 5.5, goal: 15, time: 45, inset: 0, pieces: 7, w: [3, 3, 3, 0, 1, 0],
        thin: 0, holes: 0, golds: 2, goldLife: 7, chocs: 0
    },
    {
        key: 'fine', name: 'La glace fine', speed: 6.5, goal: 18, time: 50, inset: 0, pieces: 8, w: [2, 2, 3, 2, 1, 1],
        thin: 3, holes: 0, golds: 3, goldLife: 6.5, chocs: 0
    },
    {
        key: 'trous', name: 'Les trous de pêche', speed: 7.5, goal: 21, time: 55, inset: 0, pieces: 9, w: [2, 2, 2, 2, 1, 2],
        thin: 2, holes: 2, golds: 3, goldLife: 6, chocs: 1
    },
    {
        key: 'aurore', name: 'La banquise rétrécit', speed: 8, goal: 24, time: 55, inset: 1, pieces: 9, w: [1, 2, 2, 3, 1, 2],
        thin: 2, holes: 2, golds: 4, goldLife: 5.5, chocs: 1
    }
];
const CHOC_LIFE = 9;

const PIECES = [
    { kind: 'rocher', cells: [[0, 0]] },
    { kind: 'sapin', cells: [[0, 0]] },
    { kind: 'congere', cells: [[0, 0], [1, 0]], alt: [[0, 0], [0, 1]] },
    { kind: 'congere', cells: [[0, 0], [1, 0], [2, 0]], alt: [[0, 0], [0, 1], [0, 2]] },
    { kind: 'igloo', cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
    { kind: 'rochers', cells: [[0, 0], [1, 0], [0, 1]], alt: [[0, 0], [1, 0], [1, 1]] }
];

export const cx = (c) => c % N;
export const cy = (c) => (c / N) | 0;
export const at = (x, y) => y * N + x;
const inGrid = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
export const passable = (t) => t === FLOOR || t === THIN || t === HOLE;

// ---------------------------------------------------------------- arènes du jour
// Vérification d'une arène (cases statiques ; la porte fermée compte comme un mur)
export function verify(A) {
    const cells = A.cells;
    let total = 0;
    let floor = 0;
    for (let c = 0; c < N * N; c++) {
        if (!passable(cells[c])) continue;
        total++;
        if (cells[c] === FLOOR) floor++;
        // carré 2 × 2 libre autour de la case (sinon : couloir d'une case, demi-tour impossible)
        const x = cx(c);
        const y = cy(c);
        let ok = false;
        for (const [ox, oy] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) {
            const x0 = x + ox;
            const y0 = y + oy;
            if (x0 < 0 || y0 < 0 || x0 + 1 >= N || y0 + 1 >= N) continue;
            if (passable(cells[at(x0, y0)]) && passable(cells[at(x0 + 1, y0)]) && passable(cells[at(x0, y0 + 1)]) && passable(cells[at(x0 + 1, y0 + 1)])) {
                ok = true;
                break;
            }
        }
        if (!ok) return { ok: false, why: `couloir ${x},${y}` };
    }
    // tout est relié (trous de pêche compris)
    const seen = new Uint8Array(N * N);
    const s0 = at(A.start.x, A.start.y);
    const q = [s0];
    seen[s0] = 1;
    let n = 0;
    while (q.length) {
        const u = q.pop();
        n++;
        const nb = [];
        for (let d = 0; d < 4; d++) {
            const x = cx(u) + DX[d];
            const y = cy(u) + DY[d];
            if (inGrid(x, y)) nb.push(at(x, y));
        }
        if (cells[u] === HOLE) nb.push(A.partner[u]);
        for (const v of nb) {
            if (!seen[v] && passable(cells[v])) {
                seen[v] = 1;
                q.push(v);
            }
        }
    }
    if (n !== total) return { ok: false, why: 'pas tout relié' };
    // départ : la file et 6 cases devant la tête, en glace normale
    for (let x = A.start.x - START.len + 1; x <= A.start.x + 6; x++) if (cells[at(x, A.start.y)] !== FLOOR) return { ok: false, why: 'départ' };
    // devant de l'arche
    if (cells[A.gateIn] !== FLOOR) return { ok: false, why: 'arche' };
    if (floor < 90) return { ok: false, why: 'trop serré' };
    return { ok: true, total, floor };
}

function pickWeighted(rng, w) {
    const sum = w.reduce((a, b) => a + b, 0);
    let r = rng.next() * sum;
    for (let i = 0; i < w.length; i++) {
        r -= w[i];
        if (r < 0) return i;
    }
    return w.length - 1;
}

function tryArena(rng, m) {
    const M = MANCHES[m];
    const inset = M.inset;
    const lo = inset;
    const hi = N - 1 - inset;
    const cells = new Uint8Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x < lo || y < lo || x > hi || y > hi) cells[at(x, y)] = SEA;
    const A = { m, cells, partner: new Int16Array(N * N).fill(-1), kind: new Array(N * N).fill(null), pieces: [], holes: [], start: { x: START.x, y: START.y }, inset };
    const reserved = new Uint8Array(N * N);
    const reserve = (x, y) => {
        if (inGrid(x, y)) reserved[at(x, y)] = 1;
    };
    // couloir de départ : 3 rangées de la bordure jusqu'à 7 cases devant la tête
    for (let y = START.y - 1; y <= START.y + 1; y++) for (let x = lo; x <= START.x + 7; x++) reserve(x, y);
    // l'arche : sur un bord (droite, haut ou bas), jamais en face du départ
    const side = rng.pick(['droite', 'haut', 'bas', 'droite']);
    let gx;
    let gy;
    let ix;
    let iy;
    if (side === 'droite') {
        gx = hi;
        gy = rng.pick([lo + 2, lo + 3, START.y - 3, START.y + 3, hi - 3, hi - 2]);
        ix = gx - 1;
        iy = gy;
    } else {
        gx = rng.int(START.x + 4, hi - 2);
        gy = side === 'haut' ? lo : hi;
        ix = gx;
        iy = side === 'haut' ? gy + 1 : gy - 1;
    }
    A.gate = at(gx, gy);
    A.gateIn = at(ix, iy);
    A.gateSide = side;
    cells[A.gate] = GATE;
    for (let y = iy - 1; y <= iy + 1; y++) for (let x = ix - 1; x <= ix + 1; x++) reserve(x, y);
    reserve(gx, gy);
    const nearGate = (x, y) => Math.abs(x - gx) <= 2 && Math.abs(y - gy) <= 2;

    // obstacles, un par un : chaque pose est vérifiée (sinon on l'enlève)
    let placed = 0;
    for (let tries = 0; placed < M.pieces && tries < 400; tries++) {
        const P = PIECES[pickWeighted(rng, M.w)];
        const shape = P.alt && rng.chance(0.5) ? P.alt : P.cells;
        const x0 = rng.int(lo, hi);
        const y0 = rng.int(lo, hi);
        const cs = shape.map(([dx, dy]) => [x0 + dx, y0 + dy]);
        if (cs.some(([x, y]) => x < lo || y < lo || x > hi || y > hi || reserved[at(x, y)] || cells[at(x, y)] !== FLOOR || nearGate(x, y))) continue;
        cs.forEach(([x, y]) => {
            cells[at(x, y)] = ROCK;
        });
        if (!verify(A).ok) {
            cs.forEach(([x, y]) => {
                cells[at(x, y)] = FLOOR;
            });
            continue;
        }
        const piece = { kind: P.kind, cells: cs.map(([x, y]) => at(x, y)), x: Math.min(...cs.map((p) => p[0])), y: Math.min(...cs.map((p) => p[1])) };
        piece.w = Math.max(...cs.map((p) => p[0])) - piece.x + 1;
        piece.h = Math.max(...cs.map((p) => p[1])) - piece.y + 1;
        piece.v = rng.int(0, 3); // variante de dessin
        A.pieces.push(piece);
        piece.cells.forEach((c) => {
            A.kind[c] = P.kind;
        });
        placed++;
    }
    if (placed < M.pieces - 2) return null;

    // trous de pêche (paires) : en terrain dégagé (les 8 voisines en glace normale), loin les uns des autres
    const openAround = (x, y) => {
        for (let yy = y - 1; yy <= y + 1; yy++) {
            for (let xx = x - 1; xx <= x + 1; xx++) {
                if (xx < lo || yy < lo || xx > hi || yy > hi) return false;
                const c = at(xx, yy);
                if (cells[c] !== FLOOR || (reserved[c] && (yy === START.y || xx === x && yy === y))) return false;
            }
        }
        return true;
    };
    for (let p = 0; p < M.holes; p++) {
        let pair = null;
        for (let tries = 0; !pair && tries < 300; tries++) {
            const a = [rng.int(lo + 1, hi - 1), rng.int(lo + 1, hi - 1)];
            const b = [rng.int(lo + 1, hi - 1), rng.int(lo + 1, hi - 1)];
            if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 7) continue;
            if (!openAround(...a) || !openAround(...b) || reserved[at(...a)] || reserved[at(...b)]) continue;
            if (A.holes.some((h) => [h.a, h.b].some((c) => Math.abs(cx(c) - a[0]) + Math.abs(cy(c) - a[1]) < 4 || Math.abs(cx(c) - b[0]) + Math.abs(cy(c) - b[1]) < 4))) continue;
            pair = { a: at(...a), b: at(...b), col: p };
        }
        if (!pair) return null;
        cells[pair.a] = HOLE;
        cells[pair.b] = HOLE;
        A.partner[pair.a] = pair.b;
        A.partner[pair.b] = pair.a;
        A.holes.push(pair);
    }

    // plaques de glace fine (jamais sur le couloir de départ ni devant l'arche, ni collées aux trous)
    A.thin = [];
    for (let p = 0; p < M.thin; p++) {
        for (let tries = 0; tries < 200; tries++) {
            const w = rng.int(2, 4);
            const h = rng.int(2, 4);
            const x0 = rng.int(lo, hi - w + 1);
            const y0 = rng.int(lo, hi - h + 1);
            let ok = true;
            const cs = [];
            for (let y = y0; y < y0 + h && ok; y++) {
                for (let x = x0; x < x0 + w; x++) {
                    const c = at(x, y);
                    if (cells[c] !== FLOOR || reserved[c] || nearGate(x, y) || A.holes.some((hh) => [hh.a, hh.b].some((k) => Math.abs(cx(k) - x) <= 1 && Math.abs(cy(k) - y) <= 1))) {
                        ok = false;
                        break;
                    }
                    cs.push(c);
                }
            }
            if (!ok) continue;
            cs.forEach((c) => {
                cells[c] = THIN;
            });
            A.thin.push({ x: x0, y: y0, w, h });
            break;
        }
    }
    const v = verify(A);
    if (!v.ok) return null;
    A.floor = v.floor;

    // le calendrier de la manche : éclats dorés et chocolats, répartis sur le chrono
    const slots = (count, from, to) => {
        const out = [];
        const span = (to - from) / Math.max(1, count);
        for (let i = 0; i < count; i++) out.push(Math.round((from + span * i + rng.range(0.15, 0.85) * span) * 10) / 10);
        return out;
    };
    A.golds = slots(M.golds, 6, M.time - 12);
    A.chocs = slots(M.chocs, 12, M.time - 18);
    return A;
}

// une arène toute simple, au cas où (jamais vue en pratique : la génération réussit en un ou deux essais)
function fallbackArena(m) {
    const M = MANCHES[m];
    const cells = new Uint8Array(N * N);
    const lo = M.inset;
    const hi = N - 1 - M.inset;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x < lo || y < lo || x > hi || y > hi) cells[at(x, y)] = SEA;
    const A = { m, cells, partner: new Int16Array(N * N).fill(-1), kind: new Array(N * N).fill(null), pieces: [], holes: [], thin: [], start: { x: START.x, y: START.y }, inset: M.inset };
    A.gate = at(hi, lo + 2);
    A.gateIn = at(hi - 1, lo + 2);
    A.gateSide = 'droite';
    cells[A.gate] = GATE;
    A.golds = [12, 30].slice(0, M.golds);
    A.chocs = [20].slice(0, M.chocs);
    A.floor = verify(A).floor;
    A.fallback = true;
    return A;
}

export function buildArena(day, m) {
    for (let attempt = 0; attempt < 40; attempt++) {
        const rng = makeRng(hash32(`${day}|${ID}|v${SEED_VERSION}|arene${m}|${attempt}`));
        const A = tryArena(rng, m);
        if (A) {
            A.attempt = attempt;
            return A;
        }
    }
    return fallbackArena(m);
}

// ---------------------------------------------------------------- la partie
export function createWorld(day) {
    const w = {
        day,
        arenas: MANCHES.map((_, m) => buildArena(day, m)),
        m: -1,
        state: 'idle', // idle, ready, play, exit, timeout, crash, over
        A: null,
        cells: null,
        water: null,
        body: [],
        prev: [],
        dir: 0,
        queue: [],
        grow: 0,
        acc: 0,
        t: 0, // temps de la manche (ralenti par le chocolat)
        time: 0, // temps réel de jeu, toutes manches
        slow: 0,
        gateOpen: false,
        fish: -1,
        fishK: 0,
        gold: null,
        choc: null,
        goldIdx: 0,
        chocIdx: 0,
        stepN: 0,
        crash: null,
        manches: [],
        stats: { fish: 0, golds: 0, goldsSeen: 0, chocs: 0, chocsSeen: 0, maxLen: START.len, steps: 0 },
        events: [],
        brain: null // robot : appelé juste avant chaque pas
    };
    return w;
}

export const lengthOf = (w) => w.body.length + w.grow;
export const manche = (w) => MANCHES[w.m];
export const timeLeft = (w) => Math.max(0, MANCHES[w.m].time - w.t);

export function startManche(w, m) {
    const A = w.arenas[m];
    w.m = m;
    w.A = A;
    w.cells = Uint8Array.from(A.cells);
    w.water = new Float32Array(N * N);
    w.body = [];
    for (let i = 0; i < START.len; i++) w.body.push({ c: at(A.start.x - i, A.start.y), via: -1 });
    w.prev = w.body.map((s) => s.c);
    Object.assign(w, { dir: 0, queue: [], grow: 0, acc: 0, t: 0, slow: 0, gateOpen: false, fish: -1, fishK: 0, gold: null, choc: null, goldIdx: 0, chocIdx: 0, crash: null, stepN: 0 });
    w.state = 'ready';
    spawnFish(w);
    w.events.push({ type: 'manche', m });
}

// la farandole part (fin du compte à rebours, ou première flèche)
export function go(w) {
    if (w.state === 'ready') w.state = 'play';
}

// tourner : jusqu'à 2 virages en attente (on peut enchaîner un demi-tour en deux temps)
export function turn(w, d) {
    if (w.state !== 'play' && w.state !== 'ready') return false;
    const last = w.queue.length ? w.queue[w.queue.length - 1] : w.dir;
    if (d === last || d === (last + 2) % 4) return false;
    if (w.queue.length >= 2) w.queue.shift();
    w.queue.push(d);
    if (w.state === 'ready') go(w);
    return true;
}

// cases occupées par la file
function occupied(w) {
    const occ = new Uint8Array(N * N);
    for (const s of w.body) occ[s.c] = 1;
    return occ;
}

// distances depuis la tête, sans obstacle ni eau, en tenant compte du temps : une case de la file se libère
// quand la queue y est passée (la case du rang i, en partant de la tête, après longueur − i pas).
// Une case atteinte ainsi l'est vraiment : la tête peut suivre ce chemin sans jamais toucher la file.
export function reachMap(w) {
    const freeAt = new Int16Array(N * N);
    const len = w.body.length;
    w.body.forEach((s, i) => {
        freeAt[s.c] = len - i + w.grow;
    });
    const dist = new Int16Array(N * N).fill(-1);
    const head = w.body[0].c;
    dist[head] = 0;
    const q = [head];
    for (let qi = 0; qi < q.length; qi++) {
        const u = q[qi];
        const k = dist[u] + 1;
        for (let d = 0; d < 4; d++) {
            if (u === head && d === (w.dir + 2) % 4) continue;
            const x = cx(u) + DX[d];
            const y = cy(u) + DY[d];
            if (!inGrid(x, y)) continue;
            let v = at(x, y);
            const t = w.cells[v];
            if (!passable(t)) continue;
            if (t === HOLE) v = w.A.partner[v];
            if (dist[v] >= 0 || freeAt[v] > k) continue;
            dist[v] = k;
            q.push(v);
        }
    }
    return dist;
}

// le k-ième poisson de la manche : les mêmes cases candidates pour tout le monde (graine), la première valable
function pickCell(w, key, ok) {
    const rng = makeRng(hash32(`${w.day}|${ID}|v${SEED_VERSION}|m${w.m}|${key}`));
    const occ = occupied(w);
    const dist = reachMap(w);
    const free = (c) => w.cells[c] === FLOOR && !occ[c] && c !== w.fish && (!w.gold || w.gold.c !== c) && (!w.choc || w.choc.c !== c) && c !== w.A.gateIn;
    for (let i = 0; i < 48; i++) {
        const c = rng.int(0, N * N - 1);
        if (free(c) && dist[c] > 0 && ok(dist[c], c)) return c;
    }
    const order = rng.shuffle(Array.from({ length: N * N }, (_, i) => i));
    for (const c of order) if (free(c) && dist[c] > 0 && ok(dist[c], c)) return c;
    return -1;
}

function spawnFish(w) {
    const k = w.fishK++;
    const head = w.body[0].c;
    let c = pickCell(w, `poisson${k}`, (d, c2) => Math.abs(cx(c2) - cx(head)) + Math.abs(cy(c2) - cy(head)) >= 3);
    if (c < 0) c = pickCell(w, `poisson${k}b`, () => true);
    w.fish = c;
    if (c >= 0) w.events.push({ type: 'spawn', what: 'fish', c });
}

function spawnGold(w) {
    const M = manche(w);
    const reach = Math.floor(M.goldLife * M.speed * 0.7);
    const c = pickCell(w, `dore${w.goldIdx}`, (d) => d >= 4 && d <= reach);
    if (c < 0) return;
    w.gold = { c, until: w.t + M.goldLife, life: M.goldLife };
    w.stats.goldsSeen++;
    w.events.push({ type: 'spawn', what: 'gold', c });
}

function spawnChoc(w) {
    const M = manche(w);
    const c = pickCell(w, `choc${w.chocIdx}`, (d) => d >= 4 && d <= Math.floor(CHOC_LIFE * M.speed * 0.8));
    if (c < 0) return;
    w.choc = { c, until: w.t + CHOC_LIFE, life: CHOC_LIFE };
    w.stats.chocsSeen++;
    w.events.push({ type: 'spawn', what: 'choc', c });
}

function endManche(w, how) {
    const M = manche(w);
    w.manches[w.m] = {
        m: w.m,
        ok: how === 'exit',
        how,
        timeLeft: how === 'exit' ? Math.max(0, M.time - w.t) : 0,
        len: lengthOf(w),
        t: w.t
    };
    w.state = how;
}

function crash(w, cause, c) {
    w.crash = { cause, c, m: w.m };
    endManche(w, 'crash');
    w.events.push({ type: 'crash', cause, c });
}

function step(w) {
    const A = w.A;
    if (w.queue.length) {
        const d = w.queue.shift();
        if (d !== (w.dir + 2) % 4) w.dir = d;
    }
    const head = w.body[0].c;
    const x = cx(head) + DX[w.dir];
    const y = cy(head) + DY[w.dir];
    if (!inGrid(x, y)) return crash(w, 'mer', -1);
    let c = at(x, y);
    let via = -1;
    const t = w.cells[c];
    if (t === SEA) return crash(w, 'mer', c);
    if (t === ROCK) return crash(w, A.kind[c] || 'rocher', c);
    if (t === WATER) return crash(w, 'plouf', c);
    if (t === GATE) {
        if (w.gateOpen) {
            w.prev = w.body.map((s) => s.c);
            w.events.push({ type: 'exit', c });
            return endManche(w, 'exit');
        }
        return crash(w, 'arche', c);
    }
    if (t === HOLE) {
        via = c;
        c = A.partner[c];
        w.events.push({ type: 'hole', from: via, to: c });
    }
    const growing = w.grow > 0;
    const last = w.body.length - 1;
    for (let i = 0; i < w.body.length; i++) {
        if (w.body[i].c === c && !(i === last && !growing)) return crash(w, 'emmelee', c);
    }
    const old = w.body.map((s) => s.c);
    w.body.unshift({ c, via });
    if (growing) {
        w.grow--;
        old.push(old[old.length - 1]);
    } else {
        const tail = w.body.pop();
        // la glace fine casse quand le dernier manchot la quitte
        if (tail.c !== c && w.cells[tail.c] === THIN) {
            w.cells[tail.c] = WATER;
            w.water[tail.c] = REFREEZE;
            w.events.push({ type: 'crack', c: tail.c });
        }
    }
    w.prev = old;
    w.stepN++;
    w.stats.steps++;
    if (w.cells[c] === THIN) w.events.push({ type: 'creak', c });

    // ramassage
    if (c === w.fish) {
        w.grow++;
        w.stats.fish++;
        w.fish = -1;
        w.events.push({ type: 'fish', c, pts: PTS.fish });
        spawnFish(w);
    } else if (w.gold && w.gold.c === c) {
        w.grow++;
        w.stats.golds++;
        w.gold = null;
        w.events.push({ type: 'gold', c, pts: PTS.gold });
    } else if (w.choc && w.choc.c === c) {
        w.grow++;
        w.stats.chocs++;
        w.choc = null;
        w.slow = SLOW.dur;
        w.events.push({ type: 'choc', c, pts: PTS.choc });
    }
    // (aucune case atteignable au moment du dernier poisson : on réessaie à chaque pas)
    if (w.fish < 0) spawnFish(w);
    const len = lengthOf(w);
    if (len > w.stats.maxLen) w.stats.maxLen = len;
    if (!w.gateOpen && len >= manche(w).goal) {
        w.gateOpen = true;
        w.events.push({ type: 'gate', c: A.gate });
    }
}

// avance la partie de dt secondes (pas fixe : STEP)
export function update(w, dt = STEP) {
    if (w.state !== 'play') return;
    const M = manche(w);
    const k = w.slow > 0 ? SLOW.factor : 1;
    const gdt = dt * k;
    w.time += dt;
    w.t += gdt;
    if (w.slow > 0) w.slow = Math.max(0, w.slow - dt);
    // l'eau regèle
    for (let c = 0; c < N * N; c++) {
        if (w.water[c] > 0) {
            w.water[c] -= gdt;
            if (w.water[c] <= 0) {
                w.water[c] = 0;
                w.cells[c] = THIN;
                w.events.push({ type: 'refreeze', c });
            }
        }
    }
    // le calendrier de la manche
    if (w.gold && w.t >= w.gold.until) {
        w.events.push({ type: 'goldGone', c: w.gold.c });
        w.gold = null;
    }
    if (w.choc && w.t >= w.choc.until) {
        w.events.push({ type: 'chocGone', c: w.choc.c });
        w.choc = null;
    }
    while (w.goldIdx < w.A.golds.length && w.t >= w.A.golds[w.goldIdx]) {
        if (!w.gold) spawnGold(w);
        w.goldIdx++;
    }
    while (w.chocIdx < w.A.chocs.length && w.t >= w.A.chocs[w.chocIdx]) {
        if (!w.choc) spawnChoc(w);
        w.chocIdx++;
    }
    if (w.t >= M.time) {
        w.events.push({ type: 'timeout' });
        endManche(w, 'timeout');
        return;
    }
    w.acc += gdt * M.speed;
    while (w.acc >= 1 && w.state === 'play') {
        w.acc -= 1;
        if (w.brain) w.brain(w);
        step(w);
    }
    if (w.state !== 'play') w.acc = 0;
}

// après une manche : la suivante, ou la fin de la partie
export function nextManche(w) {
    if (w.state === 'crash' || w.m >= MANCHES.length - 1) {
        w.state = 'over';
        return false;
    }
    startManche(w, w.m + 1);
    return true;
}

// ---------------------------------------------------------------- le score
export function scoreOf(w) {
    const st = w.stats;
    const ok = w.manches.filter((r) => r && r.ok);
    const fishPts = st.fish * PTS.fish;
    const goldPts = st.golds * PTS.gold;
    const chocPts = st.chocs * PTS.choc;
    const items = fishPts + goldPts + chocPts;
    const manchePts = ok.length * PTS.manche;
    const lead = ok.reduce((a, r) => a + Math.floor(r.timeLeft), 0);
    const speedPts = lead * PTS.perSec;
    const lenPts = st.maxLen * PTS.len;
    const grand = ok.length === MANCHES.length ? PTS.grand : 0;
    return {
        total: items + manchePts + speedPts + lenPts + grand,
        fishPts, goldPts, chocPts, items, manchePts, ok: ok.length, lead, speedPts, lenPts, grand
    };
}

// l'arène en texte (console de test) : # obstacle, ~ glace fine, ≈ eau, o trou, A arche, . glace, @ tête, s file, f poisson, * doré, c chocolat
export function ascii(w) {
    const occ = new Map(w.body.map((s, i) => [s.c, i]));
    let out = '';
    for (let y = 0; y < N; y++) {
        let row = '';
        for (let x = 0; x < N; x++) {
            const c = at(x, y);
            const t = w.cells[c];
            let ch = ['.', '#', '~', 'o', ' ', 'A', '≈'][t];
            if (t === GATE && w.gateOpen) ch = 'a';
            if (c === w.fish) ch = 'f';
            if (w.gold && w.gold.c === c) ch = '*';
            if (w.choc && w.choc.c === c) ch = 'c';
            if (occ.has(c)) ch = occ.get(c) === 0 ? '@' : 's';
            row += ch;
        }
        out += row + '\n';
    }
    return out;
}
