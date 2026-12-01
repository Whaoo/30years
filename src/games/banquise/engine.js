// « La Grande Glissade » : la logique pure (aucun dessin), testable dans Node.
// Flocon glisse sur la banquise jusqu'au prochain obstacle. Un niveau = une grille de cases ; un état = où est Flocon,
// les paillettes ramassées, la glace fine cassée, les trous bouchés et la place des glaçons.
// Le solveur parcourt TOUS les états atteignables (parcours en largeur), puis calcule à rebours la distance de chacun
// jusqu'à la victoire : le nombre de coups minimal (l'objectif affiché), l'indice (le prochain bon coup) et les impasses.
// Le générateur tire les niveaux du jour (graine = date de Paris), les résout et ne garde que ceux qui ont le bon
// nombre de coups et qui obligent à se servir de la mécanique du monde.

import { hash32, makeRng } from '../../december/seed.js';

// ---------------------------------------------------------------- les cases
export const ICE = 0; // glace : on glisse
export const ROCK = 1; // rocher : on s'arrête devant
export const SNOW = 2; // neige : on s'arrête dessus
export const WATER = 3; // eau libre : plouf, retour au départ
export const THIN = 4; // glace fine : elle casse quand on la quitte (elle devient de l'eau)
export const ARROW = 5; // courant : la glissade prend la direction de la flèche (aux = direction)
export const HOLE = 6; // trou de pêche : on ressort par son jumeau et la glissade continue (aux = case jumelle)
export const EXIT = 7; // la balise (ou le traîneau de Mamie au dernier niveau) : on s'arrête dessus

// 0 droite, 1 bas, 2 gauche, 3 haut
export const DX = [1, 0, -1, 0];
export const DY = [0, 1, 0, -1];
export const DIR_NAMES = ['droite', 'bas', 'gauche', 'haut'];

export function next(L, c, d) {
    const x = (c % L.w) + DX[d];
    const y = Math.floor(c / L.w) + DY[d];
    if (x < 0 || y < 0 || x >= L.w || y >= L.h) return -1;
    return y * L.w + x;
}

// case telle qu'elle est dans cet état (glace fine cassée = eau, trou bouché par un glaçon = glace)
export function eff(L, c, broken, filled) {
    const t = L.tile[c];
    if (t === WATER) return (filled >> L.wetIdx[c]) & 1 ? ICE : WATER;
    if (t === THIN) {
        if ((filled >> L.wetIdx[c]) & 1) return ICE;
        return (broken >> L.thinIdx[c]) & 1 ? WATER : THIN;
    }
    return t;
}

const thinIntact = (L, c, broken, filled) => L.tile[c] === THIN && !((filled >> L.wetIdx[c]) & 1) && !((broken >> L.thinIdx[c]) & 1);

// ---------------------------------------------------------------- niveaux
export function emptyLevel(w, h) {
    return { w, h, n: w * h, tile: new Uint8Array(w * h), aux: new Int16Array(w * h).fill(-1), start: 0, exit: 0, items: [], blocks: [], eclat: -1 };
}

// index des cases spéciales (à appeler une fois le niveau posé)
export function finalize(L) {
    L.itemIdx = new Int8Array(L.n).fill(-1);
    L.items.forEach((c, i) => (L.itemIdx[c] = i));
    L.thinIdx = new Int8Array(L.n).fill(-1);
    L.wetIdx = new Int8Array(L.n).fill(-1);
    L.thin = [];
    L.wet = [];
    for (let c = 0; c < L.n; c++) {
        if (L.tile[c] === THIN) {
            L.thinIdx[c] = L.thin.length;
            L.thin.push(c);
        }
        if (L.tile[c] === THIN || L.tile[c] === WATER) {
            L.wetIdx[c] = L.wet.length;
            L.wet.push(c);
        }
    }
    L.all = (1 << L.items.length) - 1;
    L.blocks = L.blocks.slice().sort((a, b) => a - b);
    return L;
}

export function initial(L) {
    return { p: L.start, got: 0, broken: 0, filled: 0, blocks: L.blocks.slice() };
}

// clé numérique d'un état (tient dans les 53 bits d'un nombre : le générateur limite les quantités)
export function stateKey(L, st) {
    let b = 0;
    for (let i = 0; i < st.blocks.length; i++) b = b * (L.n + 1) + st.blocks[i] + 1;
    return ((((b * 2 ** L.wet.length) + st.filled) * 2 ** L.thin.length + st.broken) * 2 ** L.items.length + st.got) * L.n + st.p;
}

// ---------------------------------------------------------------- un glaçon poussé : il glisse comme Flocon
// (s'arrête devant un rocher, un autre glaçon, la balise, un trou de pêche ou Flocon ; sur la neige ; suit les courants ;
// casse la glace fine qu'il quitte ; dans l'eau, il coule et bouche le trou, qui redevient de la glace)
function pushBlock(L, peng, blocks, bi, d, broken, filled) {
    let c = blocks[bi];
    let dd = d;
    const others = blocks.filter((_, j) => j !== bi);
    const path = [{ c }];
    const cracks = [];
    const seen = new Set();
    let moved = false;
    let sunk = false;
    let loop = false;
    for (;;) {
        const k = c * 4 + dd;
        if (seen.has(k)) {
            loop = true;
            break;
        }
        seen.add(k);
        const nx = next(L, c, dd);
        if (nx < 0 || nx === peng || others.includes(nx)) break;
        const t0 = L.tile[nx];
        if (t0 === ROCK || t0 === EXIT || t0 === HOLE) break;
        if (thinIntact(L, c, broken, filled)) {
            broken |= 1 << L.thinIdx[c];
            cracks.push({ c, i: path.length - 1 });
        }
        c = nx;
        moved = true;
        path.push({ c });
        const t = eff(L, nx, broken, filled);
        if (t === WATER) {
            filled |= 1 << L.wetIdx[nx];
            sunk = true;
            break;
        }
        if (t === SNOW) break;
        if (t === ARROW) dd = L.aux[nx];
    }
    if (!moved) return null;
    const nb = sunk ? others : [...others, c].sort((a, b) => a - b);
    return { blocks: nb, broken, filled, path, cracks, sunk, loop, from: blocks[bi], to: c };
}

// ---------------------------------------------------------------- une glissade de Flocon
// Renvoie null si rien ne bouge, sinon { st (nouvel état), path [{ c, tp }], got [paillettes, à l'étape i], cracks,
// push (le glaçon poussé), plouf, win, loop, tp (téléportations), turns (courants pris) }.
export function move(L, st, dir) {
    let p = st.p;
    let d = dir;
    let { got, broken, filled, blocks } = st;
    const path = [{ c: p }];
    const res = { path, got: [], cracks: [], push: null, plouf: false, win: false, loop: false, tp: 0, turns: 0 };
    const seen = new Set();
    let moved = false;
    for (;;) {
        const k = p * 4 + d;
        if (seen.has(k)) {
            res.loop = true;
            break;
        }
        seen.add(k);
        const nx = next(L, p, d);
        if (nx < 0 || L.tile[nx] === ROCK) break;
        const bi = blocks.indexOf(nx);
        if (bi >= 0) {
            const r = pushBlock(L, p, blocks, bi, d, broken, filled);
            if (r) {
                ({ blocks, broken, filled } = r);
                res.push = r;
                if (r.loop) res.loop = true;
            }
            break;
        }
        // la glace fine casse derrière Flocon
        if (thinIntact(L, p, broken, filled)) {
            broken |= 1 << L.thinIdx[p];
            res.cracks.push({ c: p, i: path.length - 1 });
        }
        p = nx;
        moved = true;
        path.push({ c: p });
        const t = eff(L, nx, broken, filled);
        if (t === WATER) {
            res.plouf = true;
            break;
        }
        const ii = L.itemIdx[p];
        if (ii >= 0 && !((got >> ii) & 1)) {
            got |= 1 << ii;
            res.got.push({ item: ii, i: path.length - 1 });
        }
        if (t === SNOW || t === EXIT) break;
        if (t === ARROW) {
            if (L.aux[p] !== d) res.turns++;
            d = L.aux[p];
        } else if (t === HOLE) {
            p = L.aux[p];
            path.push({ c: p, tp: true });
            res.tp++;
        }
    }
    if (!moved && !res.push) return null;
    if (res.plouf) {
        res.st = initial(L);
        return res;
    }
    res.st = { p, got, broken, filled, blocks };
    res.win = L.tile[p] === EXIT && got === L.all;
    return res;
}

// ---------------------------------------------------------------- le solveur
// Tous les états atteignables depuis le départ, puis la distance de chacun à la victoire (−1 : impasse).
export function solve(L, limit = 120000) {
    const s0 = initial(L);
    const ids = new Map([[stateKey(L, s0), 0]]);
    const states = [s0];
    const edges = [];
    let loop = false;
    for (let i = 0; i < states.length; i++) {
        if (states.length > limit) return { ok: false, tooBig: true, N: states.length };
        for (let d = 0; d < 4; d++) {
            const r = move(L, states[i], d);
            if (!r) {
                edges.push(-1);
                continue;
            }
            if (r.loop) loop = true;
            if (r.win) {
                edges.push(-2);
                continue;
            }
            const k = stateKey(L, r.st);
            let j = ids.get(k);
            if (j === undefined) {
                j = states.length;
                ids.set(k, j);
                states.push(r.st);
            }
            edges.push(j);
        }
    }
    const N = states.length;
    // prédécesseurs (format compact) pour remonter depuis la victoire
    const cnt = new Int32Array(N + 1);
    for (let e = 0; e < edges.length; e++) if (edges[e] >= 0) cnt[edges[e] + 1]++;
    for (let i = 0; i < N; i++) cnt[i + 1] += cnt[i];
    const pred = new Int32Array(cnt[N]);
    const fill = cnt.slice(0, N);
    for (let e = 0; e < edges.length; e++) if (edges[e] >= 0) pred[fill[edges[e]]++] = e >> 2;
    const dist = new Int16Array(N).fill(-1);
    const q = [];
    for (let i = 0; i < N; i++) {
        for (let d = 0; d < 4; d++) {
            if (edges[i * 4 + d] === -2) {
                dist[i] = 1;
                q.push(i);
                break;
            }
        }
    }
    for (let h = 0; h < q.length; h++) {
        const j = q[h];
        for (let k = cnt[j]; k < cnt[j + 1]; k++) {
            const i = pred[k];
            if (dist[i] < 0) {
                dist[i] = dist[j] + 1;
                q.push(i);
            }
        }
    }
    let dead = 0;
    for (let i = 0; i < N; i++) if (dist[i] < 0) dead++;
    return { ok: dist[0] > 0, par: dist[0], N, dead, loop, ids, states, edges, dist };
}

// le prochain bon coup depuis un état (−1 : impasse, ou déjà gagné)
export function bestDir(L, sol, st) {
    const i = sol.ids.get(stateKey(L, st));
    if (i === undefined || sol.dist[i] < 0) return -1;
    for (let d = 0; d < 4; d++) {
        const e = sol.edges[i * 4 + d];
        if (sol.dist[i] === 1 ? e === -2 : e >= 0 && sol.dist[e] === sol.dist[i] - 1) return d;
    }
    return -1;
}
export function distOf(L, sol, st) {
    const i = sol.ids.get(stateKey(L, st));
    return i === undefined ? -1 : sol.dist[i];
}

// une solution optimale complète (liste de directions) et ce qu'elle utilise
export function solution(L, sol, st = initial(L)) {
    const dirs = [];
    const use = { cracks: 0, tp: 0, turns: 0, push: 0, sunk: 0, plouf: 0 };
    let cur = st;
    for (let guard = 0; guard < 200; guard++) {
        const d = bestDir(L, sol, cur);
        if (d < 0) break;
        const r = move(L, cur, d);
        dirs.push(d);
        use.cracks += r.cracks.length + (r.push ? r.push.cracks.length : 0);
        use.tp += r.tp;
        use.turns += r.turns;
        if (r.push) use.push++;
        if (r.push && r.push.sunk) use.sunk++;
        if (r.win) break;
        cur = r.st;
    }
    return { dirs, use };
}

// ---------------------------------------------------------------- les mondes
// par : nombre de coups minimal voulu ; les autres nombres : [min, max] de chaque élément posé au hasard.
// need : ce que la solution doit obligatoirement utiliser (vérifié en retirant la mécanique : le niveau devient
// plus long ou impossible).
export const WORLDS = [
    {
        key: 'baie', name: 'La baie gelée', w: 8, h: 7,
        levels: [
            { par: [3, 4], items: 0, rocks: [7, 10], snow: [1, 2], water: [0, 1], minStates: 8 },
            { par: [4, 6], items: 1, rocks: [7, 11], snow: [1, 3], water: [1, 2], minStates: 14 },
            { par: [5, 7], items: 2, rocks: [8, 12], snow: [1, 3], water: [1, 3], minStates: 20 }
        ]
    },
    {
        key: 'fine', name: 'La glace fine', w: 9, h: 7,
        levels: [
            { par: [4, 6], items: 1, rocks: [8, 11], snow: [1, 2], water: [0, 1], thin: [4, 6], need: ['thin'], minStates: 16 },
            { par: [5, 7], items: 2, rocks: [8, 12], snow: [1, 2], water: [0, 2], thin: [5, 8], need: ['thin'], minStates: 24 },
            { par: [6, 9], items: 2, rocks: [9, 13], snow: [1, 3], water: [1, 2], thin: [6, 9], need: ['thin'], minStates: 30 }
        ]
    },
    {
        key: 'peche', name: 'Les trous de pêche', w: 9, h: 8,
        levels: [
            { par: [4, 6], items: 1, rocks: [9, 12], snow: [0, 2], water: [0, 1], holes: [1, 1], need: ['hole'], minStates: 14 },
            { par: [5, 7], items: 1, rocks: [9, 13], snow: [0, 2], water: [1, 2], holes: [1, 1], arrows: [2, 3], need: ['hole', 'arrow'], minStates: 18 },
            { par: [7, 9], items: 2, rocks: [10, 14], snow: [1, 2], water: [1, 2], holes: [1, 2], arrows: [2, 4], thin: [0, 3], need: ['hole', 'arrow'], minStates: 26 }
        ]
    },
    {
        key: 'glacons', name: 'Les glaçons', w: 10, h: 8,
        levels: [
            { par: [4, 6], items: 1, rocks: [10, 14], snow: [0, 2], water: [1, 2], blocks: [1, 1], need: ['push'], minStates: 14 },
            { par: [5, 8], items: 2, rocks: [10, 14], snow: [1, 2], water: [1, 2], blocks: [1, 1], thin: [0, 3], need: ['push', 'sunk'], alignWater: true, minStates: 24 },
            { par: [7, 10], items: 2, rocks: [11, 15], snow: [1, 2], water: [2, 3], blocks: [2, 2], arrows: [0, 2], need: ['push'], minStates: 30 }
        ]
    },
    {
        key: 'coeur', name: 'Le cœur de la banquise', w: 10, h: 9, final: true,
        levels: [
            { par: [10, 13], items: 2, rocks: [12, 16], snow: [1, 3], water: [1, 2], thin: [3, 6], holes: [1, 1], arrows: [1, 2], blocks: [1, 1], need: ['hole', 'push'], minStates: 40, final: true }
        ]
    }
];
export const LEVELS = WORLDS.flatMap((wd, wi) => wd.levels.map((def, li) => ({ ...def, world: wi, sub: li, w: wd.w, h: wd.h })));

// ---------------------------------------------------------------- le générateur
function between(rng, r) {
    return r ? rng.int(r[0], r[1]) : 0;
}

function candidate(def, rng) {
    const L = emptyLevel(def.w, def.h);
    const xy = (c) => [c % L.w, Math.floor(c / L.w)];
    const far = (c, min) => {
        const [x, y] = xy(c);
        const [sx, sy] = xy(L.start);
        return Math.abs(x - sx) + Math.abs(y - sy) >= min;
    };
    // une case de glace libre (à au moins `min` cases du départ)
    const free = (min = 1) => {
        for (let guard = 0; guard < 400; guard++) {
            const c = rng.int(0, L.n - 1);
            if (L.tile[c] === ICE && c !== L.start && !L.items.includes(c) && !L.blocks.includes(c) && far(c, min)) return c;
        }
        return -1;
    };
    L.start = rng.int(0, L.n - 1);
    // la balise loin du départ (au dernier niveau : le traîneau de Mamie, au départ)
    L.exit = def.final ? L.start : free(Math.floor((L.w + L.h) / 3));
    if (L.exit < 0) return null;
    L.tile[L.exit] = EXIT;
    const put = (n, t, aux) => {
        for (let i = 0; i < n; i++) {
            const c = free();
            if (c < 0) return;
            L.tile[c] = t;
            if (aux) L.aux[c] = aux(c);
        }
    };
    put(between(rng, def.rocks), ROCK);
    put(between(rng, def.snow), SNOW);
    put(between(rng, def.water), WATER);
    // la glace fine par plaques de 1 à 3 cases en ligne (des ponts fragiles)
    for (let left = between(rng, def.thin); left > 0;) {
        let c = free();
        if (c < 0) break;
        const d = rng.int(0, 3);
        for (let k = rng.int(1, Math.min(3, left)); k > 0 && c >= 0 && L.tile[c] === ICE && c !== L.start; k--) {
            L.tile[c] = THIN;
            left--;
            c = next(L, c, d);
        }
    }
    put(between(rng, def.arrows), ARROW, () => rng.int(0, 3));
    const pairs = between(rng, def.holes);
    for (let k = 0; k < pairs; k++) {
        const a = free(2);
        if (a < 0) return null;
        L.tile[a] = HOLE;
        const b = free(2);
        if (b < 0) return null;
        L.tile[b] = HOLE;
        L.aux[a] = b;
        L.aux[b] = a;
    }
    L.holeColor = {};
    let pk = 0;
    for (let c = 0; c < L.n; c++) if (L.tile[c] === HOLE && L.aux[c] > c) L.holeColor[c] = L.holeColor[L.aux[c]] = pk++;
    // les paillettes : jamais collées au départ
    for (let i = 0; i < def.items; i++) L.items.push(free(2));
    if (def.final) {
        // l'éclat : la dernière « paillette », loin du traîneau
        const c = free(Math.floor((L.w + L.h) / 2));
        L.items.push(c);
        L.eclat = c;
    }
    const nb = between(rng, def.blocks);
    for (let i = 0; i < nb; i++) L.blocks.push(free(2));
    // un trou d'eau dans l'axe du premier glaçon (pour les niveaux où il faut le couler)
    if (def.alignWater && L.blocks[0] >= 0) {
        let c = L.blocks[0];
        const d = rng.int(0, 3);
        for (let k = rng.int(2, 4); k > 0 && c >= 0; k--) c = next(L, c, d);
        if (c >= 0 && L.tile[c] === ICE && c !== L.start && !L.items.includes(c) && !L.blocks.includes(c)) L.tile[c] = WATER;
    }
    if (L.items.includes(-1) || L.blocks.includes(-1)) return null;
    return finalize(L);
}

// la même grille sans une mécanique (pour vérifier qu'elle est indispensable)
function without(L, what) {
    const M = { ...L, tile: L.tile.slice(), aux: L.aux.slice(), blocks: L.blocks.slice(), items: L.items.slice() };
    for (let c = 0; c < M.n; c++) {
        if (what === 'hole' && M.tile[c] === HOLE) M.tile[c] = ROCK;
        if (what === 'arrow' && M.tile[c] === ARROW) M.tile[c] = ICE;
        if (what === 'thin' && M.tile[c] === THIN) M.tile[c] = ICE;
    }
    if (what === 'push') {
        M.blocks.forEach((c) => (M.tile[c] = ROCK));
        M.blocks = [];
    }
    return finalize(M);
}

function essential(L, sol, what, use) {
    if (what === 'sunk') return use.sunk > 0;
    if (what === 'thin' && use.cracks < 2) return false;
    if (what === 'thin') return sol.dead > 0;
    const alt = solve(without(L, what), 15000);
    return !alt.ok || alt.par > sol.par;
}

// Un niveau du jour : graine = jour + rang du niveau (chaque niveau se tire seul, dans n'importe quel ordre).
// Jusqu'à 2 000 grilles essayées ; on garde la première qui convient, sinon la plus proche.
// `generator` rend la main après chaque grille : le jeu prépare ainsi les niveaux suivants pendant qu'on joue,
// sans jamais figer l'image ; `generate` fait tout d'un coup (console, tests, robot).
export function* generator(day, index, version = 1) {
    const def = LEVELS[index];
    const rng = makeRng(hash32(`${day}|slide|v${version}|${index}`));
    let fallback = null;
    let fbScore = Infinity;
    const keep = (L, sol, sc) => {
        if (sc < fbScore) {
            fbScore = sc;
            fallback = { L, sol };
        }
    };
    const [lo, hi] = def.par;
    let tries = 0;
    for (; tries < 2000; tries++) {
        if (tries) yield tries;
        const L = candidate(def, rng);
        if (!L) continue;
        const sol = solve(L, 12000);
        if (!sol.ok || sol.loop) continue;
        const gap = sol.par < lo ? lo - sol.par : sol.par > hi ? sol.par - hi : 0;
        if (gap > 0 || sol.N < def.minStates) {
            keep(L, sol, 10 + gap * 10 + Math.max(0, def.minStates - sol.N) / 4);
            continue;
        }
        const { use } = solution(L, sol);
        if (def.need && !def.need.every((w) => essential(L, sol, w, use))) {
            keep(L, sol, 5);
            continue;
        }
        return finish(L, sol, def, index, tries + 1, true);
    }
    // filet de sécurité (jamais vu en pratique) : une grille de rochers seulement, toujours soluble au bout du compte
    while (!fallback) {
        const L = candidate({ ...def, snow: null, water: null, thin: null, arrows: null, holes: null, blocks: null, need: null }, rng);
        const sol = L && solve(L, 12000);
        if (sol && sol.ok && !sol.loop) fallback = { L, sol };
    }
    return finish(fallback.L, fallback.sol, def, index, tries, false);
}

export function generate(day, index, version = 1) {
    const it = generator(day, index, version);
    for (;;) {
        const r = it.next();
        if (r.done) return r.value;
    }
}

function finish(L, sol, def, index, tries, exact) {
    L.index = index;
    L.world = def.world;
    L.sub = def.sub;
    L.final = !!def.final;
    L.par = sol.par;
    L.tries = tries;
    L.exact = exact;
    return { L, sol };
}

// ---------------------------------------------------------------- niveau écrit à la main (démonstrations des cartes, tests)
// . glace  # rocher  S neige  O eau  ~ glace fine  > v < ^ courants  a b trous de pêche (par paires)  E balise
// T traîneau (sortie au départ, comme au dernier niveau)  P départ  * paillette  K éclat  C glaçon
export function parse(rows) {
    const L = emptyLevel(rows[0].length, rows.length);
    const holes = {};
    rows.forEach((r, y) => [...r].forEach((ch, x) => {
        const c = y * L.w + x;
        const t = { '#': ROCK, S: SNOW, O: WATER, '~': THIN, E: EXIT, T: EXIT }[ch];
        if (t !== undefined) L.tile[c] = t;
        if ('>v<^'.includes(ch)) {
            L.tile[c] = ARROW;
            L.aux[c] = '>v<^'.indexOf(ch);
        }
        if (ch === 'a' || ch === 'b') {
            L.tile[c] = HOLE;
            (holes[ch] ||= []).push(c);
        }
        if (ch === 'P' || ch === 'T') L.start = c;
        if (ch === 'E' || ch === 'T') L.exit = c;
        if (ch === 'T') L.final = true;
        if (ch === '*') L.items.push(c);
        if (ch === 'C') L.blocks.push(c);
        if (ch === 'K') L.eclat = c;
    }));
    if (L.eclat >= 0) L.items.push(L.eclat);
    L.holeColor = {};
    Object.values(holes).forEach(([a, b], k) => {
        L.aux[a] = b;
        L.aux[b] = a;
        L.holeColor[a] = L.holeColor[b] = k;
    });
    return finalize(L);
}

// ---------------------------------------------------------------- texte (console, tests)
const ARROWS = '>v<^';
export function ascii(L, st = initial(L)) {
    const rows = [];
    for (let y = 0; y < L.h; y++) {
        let r = '';
        for (let x = 0; x < L.w; x++) {
            const c = y * L.w + x;
            const t = eff(L, c, st.broken, st.filled);
            let ch = '.#SO~?oE'[t];
            if (t === ARROW) ch = ARROWS[L.aux[c]];
            if (t === HOLE) ch = 'ab'[L.holeColor[c]] || 'o';
            if (t === EXIT) ch = L.final ? 'T' : 'E';
            const ii = L.itemIdx[c];
            if (ii >= 0 && !((st.got >> ii) & 1)) ch = c === L.eclat ? 'K' : '*';
            if (st.blocks.includes(c)) ch = 'C';
            if (c === st.p) ch = 'P';
            r += ch;
        }
        rows.push(r);
    }
    return rows.join('\n');
}
