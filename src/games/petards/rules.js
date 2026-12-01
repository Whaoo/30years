// Pétards de neige (`petards`) : les règles et la simulation, sans aucun dessin.
// Tout est déterministe : les jardins du jour (makeLevels, graine = date de Paris) + les gestes du joueur
// (directions, pétards posés) donnent toujours la même partie. La simulation avance à pas fixe (1/120 s, comme
// GameCanvas avec fixedStep) ; le jeu (PetardsGame.jsx) et le robot de test (bot.js) s'en servent tels quels, et le
// robot tourne aussi sous Node (tools/petards/calibrer.mjs ; imports avec l'extension .js pour ça).
//
// Le jardin est une grille GW × GH vue de dessus (bord compris) : piliers fixes (sapins, bittes, cristaux, colonnes),
// congères de neige tassée qui cassent, cases libres. Flocon pose des pétards de neige (boules tassées à la mèche de givre) :
// au bout de FUSE secondes, ils éclatent en croix en une gerbe de neige poudreuse, qui s'arrête aux piliers, casse la
// première congère de chaque branche et déclenche les autres pétards qu'elle touche (réaction en chaîne).
// La gerbe endort (« givre ») les grincheux, et Flocon aussi s'il reste dedans : une vie de moins, il se secoue et
// repart d'où il était, en clignotant (3 s sans risque, les grincheux s'écartent).
// Les congères cachent des bonus et l'arche de givre (la sortie) ; l'arche s'ouvre quand tous les grincheux
// du jardin dorment. 4 jardins, un chrono de 4 minutes pour toute la partie.
// Les grincheux : les bonshommes grognons flânent et viennent renifler les pétards qu'ils voient (ils restent plantés
// à côté) ; les crabes des glaces filent tout droit et foncent sur Flocon dès qu'ils le voient ; les chauves-souris de
// givre volent au-dessus des congères et des pétards ; le Bougon (dernier jardin) perd son chapeau à la première gerbe,
// puis fonce comme un crabe. Un grincheux à pied ne passe jamais un pétard : il revient d'une case et boude un moment.

import { hash32, makeRng } from '../../december/seed.js';

export const STEP = 1 / 120;
export const GW = 13; // 11 cases utiles + le bord
export const GH = 11; // 9 cases utiles + le bord
export const N = GW * GH;
export const EMPTY = 0;
export const WALL = 1;
export const BLOCK = 2;
export const BREAKING = 3; // congère en train de s'effondrer (le temps de la gerbe)
export const DX = [1, 0, -1, 0];
export const DY = [0, 1, 0, -1];
export const DIR_NAMES = ['droite', 'bas', 'gauche', 'haut'];
export const idx = (x, y) => y * GW + x;
export const cellX = (c) => c % GW;
export const cellY = (c) => (c / GW) | 0;
export const START = { x: 1, y: 1 };

export const FUSE = 1.8; // mèche d'un pétard (s)
export const BURST = 0.5; // durée de la gerbe
export const CHAIN = 0.07; // un pétard touché par une gerbe éclate presque aussitôt
export const LIVES = 3;
export const MAX_LIVES = 4;
export const TIME_LIMIT = 240; // le chrono de toute la partie
export const HURRY = 30; // « vite ! » quand il reste 30 s
export const INVULN = 3; // Flocon se relève en clignotant : rien ne le touche, les grincheux s'écartent
export const DEAD_T = 1.6; // Flocon givré : le temps de se secouer
export const SLEEP_T = 1.4; // un grincheux endormi s'enfonce dans la neige puis disparaît
export const GLINT_AFTER = 10; // au bout de 10 s dans un jardin, la congère de l'arche scintille
export const SULK = 1.2; // un grincheux arrêté par un pétard boude
export const WINDUP = 0.5; // un crabe qui voit Flocon lève les pinces avant de foncer
export const SPEEDS = [3.8, 4.4, 5, 5.6]; // cases par seconde, selon les patins
export const START_RANGE = 2;
export const MAX_RANGE = 6;
export const START_BOMBS = 1;
export const MAX_BOMBS = 4;
export const SEED_VERSION = 1;

// Barème (score détaillé de l'écran de fin) ; les grincheux valent FOES[type].pts
// chain : plusieurs grincheux endormis par la même gerbe (ou la même réaction en chaîne) : +100, +200, +300…
// perSec et life ne comptent que si l'éclat est rapporté (sinon perdre vite rapporterait du temps)
export const PTS = { block: 10, item: 50, stage: 300, eclat: 500, perSec: 10, life: 300, chain: 100 };
// Mentions (écran de fin), calées avec le robot (tools/petards/calibrer.mjs, 40 jours × 3 profils) : une partie gagnée
// fait 5 500 à 7 300 (médiane ~6 300) ; S = rapide et presque sans faute (le quart des meilleures parties du robot),
// A = partie gagnée proprement, B = partie gagnée, même de justesse ; une partie perdue dépasse rarement 4 200.
export const GRADES = { S: 6800, A: 6000, B: 4200 };

// Les grincheux de l'hiver (inventés) : on les endort, on ne leur fait pas de mal
export const FOES = {
    grognon: { name: 'Bonhomme grognon', plural: 'bonshommes grognons', speed: 1.5, pts: 100, hp: 1, curious: 4, dawdle: 0.25 },
    crabe: { name: 'Crabe des glaces', plural: 'crabes des glaces', speed: 2.1, charge: 2.8, pts: 150, hp: 1, sight: 5 },
    froufrou: { name: 'Chauve-souris de givre', plural: 'chauves-souris de givre', speed: 1.3, pts: 200, hp: 1, fly: true, dawdle: 0.15 },
    bougon: { name: 'Le Bougon', plural: 'Bougons', speed: 1.3, angry: 2.4, pts: 400, hp: 2, sight: 6, curious: 4 }
};
export const ITEMS = {
    range: { name: 'Gerbe +', text: 'La gerbe va plus loin' },
    bomb: { name: 'Pétard +', text: 'Un pétard de plus à la fois' },
    speed: { name: 'Patins', text: 'Flocon file plus vite' },
    life: { name: 'Chocolat chaud', text: 'Une vie de plus' }
};

// Les 4 jardins. pattern : disposition des piliers ; density : part des cases libres couvertes de congères ;
// foes : les grincheux ; items : bonus cachés (le chocolat chaud s'ajoute au jardin 2 ou 3, selon le jour) ;
// exitMin : distance minimale (en cases) entre le départ et l'arche.
export const STAGES = [
    { key: 'jardin', name: 'Le jardin de Mamie', pattern: 'grille', density: 0.32, exitMin: 8,
        foes: ['grognon', 'grognon'], items: ['bomb', 'range', 'speed'] },
    { key: 'port', name: 'Le port gelé', pattern: 'quais', density: 0.35, exitMin: 9,
        foes: ['grognon', 'grognon', 'crabe'], items: ['range', 'bomb'] },
    { key: 'grotte', name: 'La grotte bleue', pattern: 'grotte', density: 0.37, exitMin: 9,
        foes: ['grognon', 'crabe', 'froufrou', 'froufrou'], items: ['range', 'speed'] },
    { key: 'aurore', name: 'Sous l’aurore', pattern: 'aurore', density: 0.4, exitMin: 9, final: true,
        foes: ['bougon', 'crabe', 'froufrou'], items: ['range', 'bomb'] }
];

// ---------------------------------------------------------------- génération des jardins du jour

const SAFE = [idx(1, 1), idx(2, 1), idx(1, 2)]; // le coin du départ : jamais de congère
const NO_PILLAR = [idx(1, 1), idx(2, 1), idx(1, 2), idx(3, 1), idx(1, 3)];
const RING = 3; // les cases à 3 pas du départ sont des congères : aucun grincheux à pied n'entre dans le coin du départ
const FOE_MIN = 7; // distance minimale (en pas) entre le départ et un grincheux à pied
const FLY_MIN = 9; // … et une chauve-souris

function inner(x, y) {
    return x >= 1 && y >= 1 && x <= GW - 2 && y <= GH - 2;
}

// Disposition des piliers, symétrique gauche-droite (et haut-bas pour l'aurore)
function pillars(kind, rng) {
    const g = new Uint8Array(N);
    for (let y = 0; y < GH; y++) {
        for (let x = 0; x < GW; x++) {
            if (!inner(x, y) || (x % 2 === 0 && y % 2 === 0)) g[idx(x, y)] = WALL;
        }
    }
    const set2 = (x, y, v) => {
        g[idx(x, y)] = v;
        g[idx(GW - 1 - x, y)] = v;
    };
    const set4 = (x, y, v) => {
        set2(x, y, v);
        set2(x, GH - 1 - y, v);
    };
    if (kind === 'quais') {
        // des quais : sur une rangée sur deux environ, des piliers voisins reliés en murets (de 3, ou de 5 au milieu)
        for (let y = 2; y <= GH - 3; y += 2) {
            if (rng.chance(0.6)) set2(rng.pick([3, 5]), y, WALL);
        }
    } else if (kind === 'grotte') {
        // des cristaux en désordre : des piliers décalés d'une case
        for (let y = 2; y <= GH - 3; y += 2) {
            for (let x = 2; x <= (GW - 1) / 2; x += 2) {
                if (!rng.chance(0.45)) continue;
                const d = rng.int(0, 3);
                const nx = x + DX[d];
                const ny = y + DY[d];
                if (!inner(nx, ny)) continue;
                set2(x, y, EMPTY);
                set2(nx, ny, WALL);
            }
        }
    } else if (kind === 'aurore') {
        // le phare au milieu (une croix de 5 piliers), et des places ouvertes, symétriques dans les deux sens
        const cx = (GW - 1) / 2;
        const cy = (GH - 1) / 2;
        for (const [x, y] of [[cx, cy - 1], [cx, cy], [cx, cy + 1], [cx - 1, cy], [cx + 1, cy]]) g[idx(x, y)] = WALL;
        for (const [x, y] of [[2, 2], [4, 2], [2, 4], [4, 4]]) if (rng.chance(0.3)) set4(x, y, EMPTY);
    }
    NO_PILLAR.forEach((c) => { g[c] = EMPTY; });
    return g;
}

// Parcours en largeur : distances depuis `from` à travers les cases qui passent le test `ok`
export function bfs(grid, from, ok) {
    const dist = new Int16Array(N).fill(-1);
    dist[from] = 0;
    const q = [from];
    for (let h = 0; h < q.length; h++) {
        const c = q[h];
        const x = cellX(c);
        const y = cellY(c);
        for (let d = 0; d < 4; d++) {
            const n = idx(x + DX[d], y + DY[d]);
            if (dist[n] >= 0 || !ok(grid[n], n)) continue;
            dist[n] = dist[c] + 1;
            q.push(n);
        }
    }
    return dist;
}

// Les cases d'une gerbe partie de (x, y) avec la portée `range` (même règle que le jeu)
export function blastCells(grid, x, y, range, bombAt = () => false) {
    const cells = [idx(x, y)];
    for (let d = 0; d < 4; d++) {
        for (let k = 1; k <= range; k++) {
            const c = idx(x + DX[d] * k, y + DY[d] * k);
            const g = grid[c];
            if (g === WALL) break;
            cells.push(c);
            if (g === BLOCK || g === BREAKING || bombAt(c)) break;
        }
    }
    return cells;
}

// Le coup d'ouverture : depuis la poche du départ (cases libres sans casser de congère), un pétard qui casse
// au moins une congère et une cachette hors de sa gerbe, atteignable bien avant qu'il n'éclate.
export function openingMove(grid, range = START_RANGE) {
    const pocket = bfs(grid, idx(START.x, START.y), (g) => g === EMPTY);
    const maxSteps = Math.floor((FUSE - 0.6) * SPEEDS[0]);
    for (let c = 0; c < N; c++) {
        if (pocket[c] < 0 || pocket[c] > 6) continue;
        const cells = blastCells(grid, cellX(c), cellY(c), range);
        if (!cells.some((b) => grid[b] === BLOCK)) continue;
        const inBlast = new Set(cells);
        // fuite : on quitte la case du pétard sans y revenir
        const esc = bfs(grid, c, (g, n) => g === EMPTY && pocket[n] >= 0 && n !== c);
        for (let q = 0; q < N; q++) {
            if (esc[q] > 0 && esc[q] <= maxSteps && !inBlast.has(q)) return { bomb: c, hide: q, steps: esc[q] };
        }
    }
    return null;
}

function tryLevel(st, i, rng, lifeHere) {
    const g = pillars(st.pattern, rng);
    const start = idx(START.x, START.y);
    // toutes les cases sans pilier doivent se rejoindre
    const open = bfs(g, start, (v) => v !== WALL);
    for (let c = 0; c < N; c++) if (g[c] !== WALL && open[c] < 0) return null;
    // les congères, et un anneau de congères à 3 pas du départ
    for (let c = 0; c < N; c++) {
        if (g[c] === EMPTY && !SAFE.includes(c) && (open[c] === RING || rng.chance(st.density))) g[c] = BLOCK;
    }
    // les grincheux : loin du départ, pas les uns sur les autres, avec un peu de place pour bouger
    const foes = [];
    for (const type of st.foes) {
        const fly = !!FOES[type].fly;
        const min = fly ? FLY_MIN : FOE_MIN;
        const cands = [];
        for (let c = 0; c < N; c++) {
            if (g[c] === WALL || open[c] < min) continue;
            const x = cellX(c);
            const y = cellY(c);
            if (foes.some((f) => Math.abs(f.x - x) + Math.abs(f.y - y) < 3)) continue;
            cands.push(c);
        }
        if (!cands.length) return null;
        const c = cands[Math.floor(rng.next() * cands.length)];
        const x = cellX(c);
        const y = cellY(c);
        g[c] = EMPTY;
        if (!fly) {
            // une petite allée : 1 ou 2 cases libres dans une direction (les crabes préfèrent l'horizontale)
            const dirs = [0, 1, 2, 3].filter((d) => g[idx(x + DX[d], y + DY[d])] !== WALL);
            const horiz = dirs.filter((d) => d % 2 === 0);
            const d = type === 'crabe' && horiz.length ? horiz[rng.int(0, horiz.length - 1)] : dirs[rng.int(0, dirs.length - 1)];
            const len = rng.int(1, 2);
            for (let k = 1; k <= len; k++) {
                const n = idx(x + DX[d] * k, y + DY[d] * k);
                if (g[n] === WALL || open[n] <= RING) break;
                g[n] = EMPTY;
            }
        }
        foes.push({ type, x, y });
    }
    // l'arche, sous une congère loin du départ (plutôt dans la moitié lointaine)
    const blocks = [];
    for (let c = 0; c < N; c++) if (g[c] === BLOCK) blocks.push(c);
    const far = blocks.filter((c) => open[c] >= st.exitMin && !foes.some((f) => f.x === cellX(c) && f.y === cellY(c)));
    if (!far.length) return null;
    const exit = far[Math.floor(rng.next() * far.length)];
    // les bonus, sous d'autres congères
    const list = st.items.slice();
    if (lifeHere) list.push('life');
    const spots = rng.shuffle(blocks.filter((c) => c !== exit && open[c] >= 3));
    if (spots.length < list.length) return null;
    const items = {};
    list.forEach((type, k) => { items[spots[k]] = type; });
    return { stage: i, key: st.key, name: st.name, grid: g, foes, exit, items };
}

// Vérification d'un jardin : tout ce qui compte est atteignable, et le départ n'est jamais un piège.
export function verifyLevel(L) {
    const g = L.grid;
    const reasons = [];
    const start = idx(START.x, START.y);
    const open = bfs(g, start, (v) => v !== WALL);
    // 1. toutes les cases sans pilier se rejoignent : l'arche, les bonus et chaque grincheux sont atteignables
    for (let c = 0; c < N; c++) if (g[c] !== WALL && open[c] < 0) reasons.push(`case ${cellX(c)},${cellY(c)} isolée`);
    if (g[L.exit] !== BLOCK) reasons.push('arche pas sous une congère');
    Object.keys(L.items).forEach((c) => { if (g[c] !== BLOCK || Number(c) === L.exit) reasons.push(`bonus ${c} mal caché`); });
    // 2. le coin du départ est libre, sans grincheux proche
    SAFE.forEach((c) => { if (g[c] !== EMPTY) reasons.push('coin du départ encombré'); });
    const pocket = bfs(g, start, (v) => v === EMPTY);
    let pocketSize = 0;
    for (let c = 0; c < N; c++) if (pocket[c] >= 0) pocketSize++;
    if (pocketSize < 3) reasons.push('poche de départ trop petite');
    if (pocketSize > 8) reasons.push('poche de départ trop grande');
    const foeDist = L.foes.map((f) => {
        const c = idx(f.x, f.y);
        if (g[c] !== EMPTY) reasons.push(`${f.type} dans une congère`);
        if (open[c] < 0) reasons.push(`${f.type} inatteignable`);
        // à pied : il faut un peu de place autour ; en vol : il passe au-dessus des congères
        if (!FOES[f.type].fly && ![0, 1, 2, 3].some((d) => g[idx(f.x + DX[d], f.y + DY[d])] === EMPTY)) reasons.push(`${f.type} enfermé`);
        const min = FOES[f.type].fly ? FLY_MIN : FOE_MIN;
        if (open[c] < min) reasons.push(`${f.type} trop près du départ (${open[c]})`);
        // à pied, il ne peut pas venir au départ tant que Flocon n'a pas cassé de congère
        if (!FOES[f.type].fly && pocket[c] >= 0) reasons.push(`${f.type} dans la poche du départ (${pocket[c]})`);
        return open[c];
    });
    // 3. le premier pétard a toujours une cachette
    const opening = openingMove(g);
    if (!opening) reasons.push('pas de premier pétard sans danger');
    return { ok: reasons.length === 0, reasons, pocket: pocketSize, opening, foeDist, exitDist: open[L.exit] };
}

// Le jardin i du jour (graine : date de Paris + rang du jardin) : tiré puis vérifié, jusqu'à ce qu'il passe
export function makeLevel(day, i) {
    const st = STAGES[i];
    const dayRng = makeRng(hash32(`${day}|petards|v${SEED_VERSION}|bonus`));
    const lifeStage = dayRng.chance(0.5) ? 1 : 2;
    const rng = makeRng(hash32(`${day}|petards|v${SEED_VERSION}|jardin${i}`));
    for (let tries = 1; tries <= 2000; tries++) {
        const L = tryLevel(st, i, rng, i === lifeStage);
        if (!L) continue;
        const check = verifyLevel(L);
        if (!check.ok) continue;
        return { ...L, day, tries, check };
    }
    throw new Error(`Pétards de neige : jardin ${i + 1} introuvable pour le ${day}`);
}

export function makeLevels(day) {
    return STAGES.map((_, i) => makeLevel(day, i));
}

// ---------------------------------------------------------------- la partie

export function createWorld(levels) {
    const w = {
        levels,
        stageIdx: 0,
        state: 'play', // play, dead (Flocon givré), clear (arche franchie), won (l'éclat), over (temps ou vies)
        time: 0,
        stageT: 0,
        lives: LIVES,
        power: { range: START_RANGE, bombs: START_BOMBS, speed: 0 },
        stats: {
            foes: 0, foesTotal: levels.reduce((n, L) => n + L.foes.length, 0), byType: { grognon: 0, crabe: 0, froufrou: 0, bougon: 0 },
            foePts: 0, chainPts: 0, bestChain: 1, blocks: 0, items: 0, bombs: 0, stages: 0, eclat: false, deaths: 0, stageTimes: [], reason: null
        },
        input: { dir: -1, place: false },
        events: [],
        hurry: false,
        seq: 0
    };
    loadStage(w, 0);
    return w;
}

export function loadStage(w, i) {
    const L = w.levels[i];
    w.stageIdx = i;
    w.grid = Uint8Array.from(L.grid);
    w.hidden = { ...L.items };
    w.shown = {};
    w.exit = { c: L.exit, x: cellX(L.exit), y: cellY(L.exit), shown: false, open: false, glint: false };
    w.foes = L.foes.map((f, k) => ({
        id: k, type: f.type, x: f.x, y: f.y, cx: f.x, cy: f.y, tx: f.x, ty: f.y, dir: (k * 3 + i) % 4,
        moving: false, wait: 0.6 + 0.15 * k, hp: FOES[f.type].hp, stun: 0, state: 'awake', t: 0, charge: false, sulk: 0, sniff: false, windup: 0
    }));
    w.bombs = [];
    w.bursts = [];
    w.breaking = [];
    w.burn = new Float32Array(N);
    w.burnChain = new Int32Array(N);
    w.chainHits = {};
    w.p = { x: START.x, y: START.y, dir: 1, moving: false, inv: 0, deadT: 0, walk: 0 };
    w.input.dir = -1;
    w.input.place = false;
    w.state = 'play';
    w.stageT = 0;
    w.rng = makeRng(hash32(`${L.day}|petards|ia|${i}`));
}

export function nextStage(w) {
    if (w.state === 'clear' && w.stageIdx < w.levels.length - 1) loadStage(w, w.stageIdx + 1);
}

const ev = (w, type, data = {}) => w.events.push({ type, ...data });
export const bombAt = (w, x, y) => w.bombs.some((b) => b.x === x && b.y === y);

// Flocon peut-il entrer dans la case ? (ni pilier, ni congère, ni pétard)
export function walkable(w, x, y) {
    return w.grid[idx(x, y)] === EMPTY && !bombAt(w, x, y);
}

function movePlayer(w, dt) {
    const p = w.p;
    const d = w.input.dir;
    if (d < 0) {
        p.moving = false;
        return;
    }
    p.dir = d;
    let v = SPEEDS[w.power.speed] * dt;
    const cx = Math.round(p.x);
    const cy = Math.round(p.y);
    const horiz = DX[d] !== 0;
    // d'abord se caler dans l'allée : Flocon contourne tout seul les coins de piliers
    const off = horiz ? p.y - cy : p.x - cx;
    if (Math.abs(off) > 1e-6) {
        const s = Math.sign(off);
        const near = horiz ? walkable(w, cx + DX[d], cy) : walkable(w, cx, cy + DY[d]);
        if (near) {
            const m = Math.min(Math.abs(off), v);
            if (horiz) p.y = Math.abs(off) - m < 1e-6 ? cy : p.y - s * m;
            else p.x = Math.abs(off) - m < 1e-6 ? cx : p.x - s * m;
            v -= m;
            p.moving = true;
            if (Math.abs(off) - m > 1e-6) return;
        } else {
            const far = horiz ? walkable(w, cx + DX[d], cy + s) : walkable(w, cx + s, cy + DY[d]);
            const lane = horiz ? walkable(w, cx, cy + s) : walkable(w, cx + s, cy);
            if (far && lane && Math.abs(off) >= 0.12) {
                const m = Math.min(1 - Math.abs(off), v);
                if (horiz) p.y += s * m;
                else p.x += s * m;
                p.moving = true;
            } else p.moving = false;
            return;
        }
    }
    // dans l'allée : avancer, sans dépasser le milieu de la case si la suivante est fermée
    const pos = horiz ? p.x : p.y;
    const c = horiz ? cx : cy;
    const sgn = horiz ? DX[d] : DY[d];
    let np = pos + sgn * v;
    const next = horiz ? walkable(w, cx + DX[d], cy) : walkable(w, cx, cy + DY[d]);
    if (!next) np = sgn > 0 ? Math.min(np, Math.max(pos, c)) : Math.max(np, Math.min(pos, c));
    p.moving = p.moving || Math.abs(np - pos) > 1e-9;
    if (horiz) p.x = np;
    else p.y = np;
    if (p.moving) p.walk += dt;
}

export function canPlace(w) {
    const x = Math.round(w.p.x);
    const y = Math.round(w.p.y);
    return w.state === 'play' && w.bombs.length < w.power.bombs && !bombAt(w, x, y) && w.grid[idx(x, y)] === EMPTY;
}

function placeBomb(w) {
    if (!canPlace(w)) return false;
    const x = Math.round(w.p.x);
    const y = Math.round(w.p.y);
    w.bombs.push({ x, y, fuse: FUSE, t: 0, range: w.power.range, chain: 0 });
    w.stats.bombs++;
    ev(w, 'bomb', { x, y });
    return true;
}

function detonate(w, b) {
    w.bombs.splice(w.bombs.indexOf(b), 1);
    const chain = b.chain || ++w.seq;
    const cells = [idx(b.x, b.y)];
    const arms = [0, 0, 0, 0];
    const blocked = [false, false, false, false];
    for (let d = 0; d < 4; d++) {
        for (let k = 1; k <= b.range; k++) {
            const x = b.x + DX[d] * k;
            const y = b.y + DY[d] * k;
            const c = idx(x, y);
            const g = w.grid[c];
            if (g === WALL) break;
            cells.push(c);
            arms[d] = k;
            if (g === BLOCK) {
                w.grid[c] = BREAKING;
                w.breaking.push({ c, t: BURST });
                w.stats.blocks++;
                blocked[d] = true;
                ev(w, 'block', { x, y });
                break;
            }
            if (g === BREAKING) {
                blocked[d] = true;
                break;
            }
            const o = w.bombs.find((q) => q.x === x && q.y === y);
            if (o) {
                o.fuse = Math.min(o.fuse, CHAIN);
                o.chain = chain;
                break;
            }
        }
    }
    cells.forEach((c) => {
        w.burn[c] = BURST;
        w.burnChain[c] = chain;
    });
    w.bursts.push({ x: b.x, y: b.y, arms, blocked, t: 0, chain });
    ev(w, 'burst', { x: b.x, y: b.y, arms, chain });
}

function reveal(w, c) {
    if (w.hidden[c]) {
        w.shown[c] = w.hidden[c];
        delete w.hidden[c];
        ev(w, 'reveal', { x: cellX(c), y: cellY(c), item: w.shown[c] });
    }
    if (c === w.exit.c && !w.exit.shown) {
        w.exit.shown = true;
        ev(w, 'exitShown', { x: w.exit.x, y: w.exit.y, open: w.exit.open });
    }
}

function pickup(w) {
    const c = idx(Math.round(w.p.x), Math.round(w.p.y));
    const it = w.shown[c];
    if (!it) return;
    delete w.shown[c];
    const pw = w.power;
    if (it === 'range') pw.range = Math.min(MAX_RANGE, pw.range + 1);
    else if (it === 'bomb') pw.bombs = Math.min(MAX_BOMBS, pw.bombs + 1);
    else if (it === 'speed') pw.speed = Math.min(SPEEDS.length - 1, pw.speed + 1);
    else if (it === 'life') w.lives = Math.min(MAX_LIVES, w.lives + 1);
    w.stats.items++;
    ev(w, 'pickup', { x: cellX(c), y: cellY(c), item: it });
}

function kill(w, cause) {
    w.state = 'dead';
    w.p.deadT = 0;
    w.p.moving = false;
    w.lives -= 1;
    w.stats.deaths++;
    ev(w, 'dead', { cause, x: w.p.x, y: w.p.y, lives: w.lives });
}

// ---------------------------------------------------------------- les grincheux

function foePassable(w, f, x, y) {
    if (!inner(x, y)) return false;
    const g = w.grid[idx(x, y)];
    if (g === WALL) return false;
    if (FOES[f.type].fly) return true;
    return g === EMPTY && !bombAt(w, x, y);
}

// Flocon en vue : même rangée ou même colonne, à portée, sans rien entre les deux
function sightDir(w, f, range) {
    if (w.state !== 'play') return -1;
    const px = Math.round(w.p.x);
    const py = Math.round(w.p.y);
    let d = -1;
    if (py === f.cy && px !== f.cx && Math.abs(px - f.cx) <= range) d = px > f.cx ? 0 : 2;
    else if (px === f.cx && py !== f.cy && Math.abs(py - f.cy) <= range) d = py > f.cy ? 1 : 3;
    if (d < 0) return -1;
    for (let k = 1; ; k++) {
        const x = f.cx + DX[d] * k;
        const y = f.cy + DY[d] * k;
        if (x === px && y === py) return d;
        if (w.grid[idx(x, y)] !== EMPTY || bombAt(w, x, y)) return -1;
    }
}

// Un pétard en vue (même rangée ou colonne, cases libres entre les deux) : sa direction et sa distance
function bombSight(w, f, range) {
    for (let d = 0; d < 4; d++) {
        for (let k = 1; k <= range; k++) {
            const x = f.cx + DX[d] * k;
            const y = f.cy + DY[d] * k;
            if (bombAt(w, x, y)) return { d, k };
            if (w.grid[idx(x, y)] !== EMPTY) break;
        }
    }
    return null;
}

// Direction suivante d'un grincheux arrivé au milieu d'une case (-1 : coincé ; -2 : il renifle un pétard)
function chooseDir(w, f) {
    const opts = [0, 1, 2, 3].filter((d) => foePassable(w, f, f.cx + DX[d], f.cy + DY[d]));
    const def = FOES[f.type];
    // les bonshommes (et le Bougon tant qu'il a son chapeau) sont curieux : un pétard en vue, ils vont le renifler
    if (def.curious && f.hp === def.hp) {
        const b = bombSight(w, f, def.curious);
        if (b && b.k === 1) return -2;
        if (b && opts.includes(b.d)) return b.d;
    }
    if (!opts.length) return -1;
    const rng = w.rng;
    if (w.p.inv > 0 && w.state === 'play') {
        // Flocon revient au départ en clignotant : les grincheux s'écartent de lui
        const px = Math.round(w.p.x);
        const py = Math.round(w.p.y);
        let best = opts[0];
        let bd = -Infinity;
        for (const d of opts) {
            const dd = Math.abs(f.cx + DX[d] - px) + Math.abs(f.cy + DY[d] - py) + rng.next() * 0.5;
            if (dd > bd) {
                bd = dd;
                best = d;
            }
        }
        return best;
    }
    if (def.dawdle && rng.next() < def.dawdle) return -3; // il ronchonne sur place
    const back = (f.dir + 2) % 4;
    const fwd = opts.filter((d) => d !== back);
    if (f.type === 'crabe' || (f.type === 'bougon' && f.hp === 1)) {
        // les crabes (et le Bougon fâché) filent tout droit et foncent sur Flocon s'ils le voient,
        // après avoir levé les pinces un instant (WINDUP : le temps de s'écarter de la ligne)
        const seen = sightDir(w, f, def.sight);
        const was = f.charge;
        f.charge = seen >= 0 && opts.includes(seen);
        if (f.charge && !was) {
            f.dir = seen;
            return -4;
        }
        if (f.charge) return seen;
        if (opts.includes(f.dir) && rng.next() < 0.85) return f.dir;
        if (fwd.length) {
            const pool = f.type === 'crabe' ? fwd.concat(fwd.filter((d) => d % 2 === 0)) : fwd;
            return pool[Math.floor(rng.next() * pool.length)];
        }
        return back;
    }
    if (f.type === 'froufrou' && w.state === 'play' && rng.next() < 0.5) {
        // les chauves-souris se rapprochent de Flocon une fois sur deux
        const px = Math.round(w.p.x);
        const py = Math.round(w.p.y);
        const pool = fwd.length ? fwd : opts;
        let best = pool[0];
        let bd = Infinity;
        for (const d of pool) {
            const dd = Math.abs(f.cx + DX[d] - px) + Math.abs(f.cy + DY[d] - py) + rng.next() * 0.5;
            if (dd < bd) {
                bd = dd;
                best = d;
            }
        }
        return best;
    }
    // les bonshommes (et le Bougon tant qu'il a son chapeau) se promènent au hasard
    if (opts.includes(f.dir) && rng.next() < 0.6) return f.dir;
    if (fwd.length) return fwd[Math.floor(rng.next() * fwd.length)];
    return back;
}

function foeSpeed(f) {
    const def = FOES[f.type];
    if (f.type === 'bougon' && f.hp === 1) return def.angry;
    if (f.charge && def.charge) return def.charge;
    return def.speed;
}

function moveFoe(w, f, dt) {
    let v = foeSpeed(f) * dt;
    for (let guard = 0; guard < 3 && v > 1e-9; guard++) {
        if (!f.moving) {
            const d = chooseDir(w, f);
            if (d < 0) {
                f.wait = d === -2 ? 0.5 : d === -3 ? 0.35 + w.rng.next() * 0.5 : d === -4 ? WINDUP : 0.3;
                f.sniff = d === -2;
                f.windup = d === -4 ? WINDUP : 0;
                return;
            }
            f.sniff = false;
            f.dir = d;
            f.tx = f.cx + DX[d];
            f.ty = f.cy + DY[d];
            f.moving = true;
        }
        if (!foePassable(w, f, f.tx, f.ty) && foePassable(w, f, f.cx, f.cy)) {
            // un pétard vient d'apparaître devant : il revient d'une case et boude un moment
            [f.cx, f.tx] = [f.tx, f.cx];
            [f.cy, f.ty] = [f.ty, f.cy];
            f.dir = (f.dir + 2) % 4;
            f.charge = false;
            f.sulk = SULK;
        }
        const dx = f.tx - f.x;
        const dy = f.ty - f.y;
        const dist = Math.abs(dx) + Math.abs(dy);
        if (dist <= v) {
            f.x = f.tx;
            f.y = f.ty;
            f.cx = f.tx;
            f.cy = f.ty;
            f.moving = false;
            v -= dist;
            if (f.sulk) {
                f.wait = f.sulk;
                f.sulk = 0;
                return;
            }
        } else {
            f.x += Math.sign(dx) * v;
            f.y += Math.sign(dy) * v;
            v = 0;
        }
    }
}

function hitFoe(w, f, c) {
    const def = FOES[f.type];
    f.hp -= 1;
    if (f.hp > 0) {
        // le Bougon perd son chapeau… et sa patience
        f.stun = 1;
        f.moving = false;
        f.x = f.cx = Math.round(f.x);
        f.y = f.cy = Math.round(f.y);
        f.tx = f.cx;
        f.ty = f.cy;
        ev(w, 'foeHat', { x: f.x, y: f.y, foe: f.type });
        return;
    }
    f.state = 'asleep';
    f.t = 0;
    f.moving = false;
    const chain = w.burnChain[c];
    const k = (w.chainHits[chain] = (w.chainHits[chain] || 0) + 1);
    const bonus = (k - 1) * PTS.chain;
    const st = w.stats;
    st.foes++;
    st.byType[f.type]++;
    st.foePts += def.pts;
    st.chainPts += bonus;
    st.bestChain = Math.max(st.bestChain, k);
    ev(w, 'foeHit', { x: f.x, y: f.y, foe: f.type, pts: def.pts, bonus, k, left: w.foes.filter((o) => o.state === 'awake').length });
}

function updateFoes(w, dt) {
    for (const f of w.foes) {
        if (f.state === 'gone') continue;
        f.t += dt;
        if (f.state === 'asleep') {
            if (f.t >= SLEEP_T) f.state = 'gone';
            continue;
        }
        if (f.stun > 0) {
            f.stun -= dt;
            continue;
        }
        if (f.windup > 0) f.windup = Math.max(0, f.windup - dt);
        if (f.wait > 0) f.wait -= dt;
        else moveFoe(w, f, dt);
        const c = idx(Math.round(f.x), Math.round(f.y));
        if (w.burn[c] > 0) hitFoe(w, f, c);
    }
}

// ---------------------------------------------------------------- un pas de simulation

export function stepWorld(w, dt = STEP) {
    if (w.state !== 'play' && w.state !== 'dead') return;
    w.time += dt;
    w.stageT += dt;
    if (!w.hurry && TIME_LIMIT - w.time <= HURRY) {
        w.hurry = true;
        ev(w, 'hurry');
    }
    if (w.time >= TIME_LIMIT) {
        w.time = TIME_LIMIT;
        w.state = 'over';
        w.stats.reason = 'time';
        ev(w, 'over', { reason: 'time' });
        return;
    }
    // la gerbe s'éteint, les congères finissent de tomber
    for (let c = 0; c < N; c++) if (w.burn[c] > 0) w.burn[c] = Math.max(0, w.burn[c] - dt);
    for (let i = w.bursts.length - 1; i >= 0; i--) {
        w.bursts[i].t += dt;
        if (w.bursts[i].t >= BURST) w.bursts.splice(i, 1);
    }
    for (let i = w.breaking.length - 1; i >= 0; i--) {
        const br = w.breaking[i];
        br.t -= dt;
        if (br.t <= 0) {
            w.grid[br.c] = EMPTY;
            w.breaking.splice(i, 1);
            reveal(w, br.c);
        }
    }
    // les pétards
    for (const b of w.bombs) {
        b.fuse -= dt;
        b.t += dt;
    }
    for (let guard = 0; guard < 16; guard++) {
        const b = w.bombs.find((q) => q.fuse <= 0);
        if (!b) break;
        detonate(w, b);
    }
    // Flocon
    const p = w.p;
    if (w.state === 'play') {
        movePlayer(w, dt);
        if (w.input.place) placeBomb(w);
        pickup(w);
        const ex = w.exit;
        if (ex.shown && ex.open && Math.abs(p.x - ex.x) + Math.abs(p.y - ex.y) < 0.3) {
            w.stats.stages++;
            w.stats.stageTimes.push(w.stageT);
            p.x = ex.x;
            p.y = ex.y;
            if (w.stageIdx === w.levels.length - 1) {
                w.stats.eclat = true;
                w.state = 'won';
                ev(w, 'won');
            } else {
                w.state = 'clear';
                ev(w, 'clear', { stage: w.stageIdx });
            }
            w.input.place = false;
            return;
        }
    } else {
        p.deadT += dt;
        if (p.deadT >= DEAD_T) {
            if (w.lives > 0) {
                // il se secoue et repart d'où il était, en clignotant
                p.x = Math.round(p.x);
                p.y = Math.round(p.y);
                p.dir = 1;
                p.inv = INVULN;
                w.state = 'play';
                ev(w, 'respawn');
            } else {
                w.state = 'over';
                w.stats.reason = 'lives';
                ev(w, 'over', { reason: 'lives' });
                return;
            }
        }
    }
    w.input.place = false;
    // les grincheux
    updateFoes(w, dt);
    // Flocon touché ?
    if (w.state === 'play') {
        if (p.inv > 0) p.inv = Math.max(0, p.inv - dt);
        else if (w.burn[idx(Math.round(p.x), Math.round(p.y))] > 0) kill(w, 'gerbe');
        else {
            const f = w.foes.find((o) => o.state === 'awake' && o.stun <= 0 && Math.hypot(o.x - p.x, o.y - p.y) < 0.62);
            if (f) kill(w, f.type);
        }
    }
    // l'arche s'ouvre quand tous les grincheux dorment ; elle scintille sous sa congère au bout d'un moment
    if (!w.exit.open && w.foes.every((f) => f.state !== 'awake')) {
        w.exit.open = true;
        ev(w, 'exitOpen', { shown: w.exit.shown });
    }
    if (!w.exit.glint && !w.exit.shown && w.stageT >= GLINT_AFTER) {
        w.exit.glint = true;
        ev(w, 'glint');
    }
}

// ---------------------------------------------------------------- le score

export function liveScore(w) {
    const st = w.stats;
    return st.foePts + st.chainPts + st.blocks * PTS.block + st.items * PTS.item + st.stages * PTS.stage + (st.eclat ? PTS.eclat : 0);
}

export function scoreOf(w) {
    const st = w.stats;
    const won = w.state === 'won' || st.eclat;
    const foes = st.foePts + st.chainPts;
    const blocks = st.blocks * PTS.block;
    const items = st.items * PTS.item;
    const stages = st.stages * PTS.stage;
    const eclat = st.eclat ? PTS.eclat : 0;
    const left = Math.max(0, Math.floor(TIME_LIMIT - w.time));
    const timePts = won ? left * PTS.perSec : 0;
    const livesPts = won ? w.lives * PTS.life : 0;
    return { won, foes, blocks, items, stages, eclat, left, timePts, livesPts, total: foes + blocks + items + stages + eclat + timePts + livesPts };
}

// Le jardin en texte (console de test) : # pilier, o congère, A arche, + bonus, G/C/F/B grincheux, F Flocon, * pétard
export function ascii(L, w = null) {
    const g = w ? w.grid : L.grid;
    const rows = [];
    const foeAt = {};
    (w ? w.foes.filter((f) => f.state === 'awake').map((f) => ({ type: f.type, x: Math.round(f.x), y: Math.round(f.y) })) : L.foes)
        .forEach((f) => { foeAt[idx(f.x, f.y)] = { grognon: 'G', crabe: 'C', froufrou: 'V', bougon: 'B' }[f.type]; });
    for (let y = 0; y < GH; y++) {
        let row = '';
        for (let x = 0; x < GW; x++) {
            const c = idx(x, y);
            let ch = g[c] === WALL ? '#' : g[c] === BLOCK || g[c] === BREAKING ? 'o' : '.';
            if (g[c] === BLOCK && c === (w ? w.exit.c : L.exit)) ch = 'A';
            else if (g[c] === BLOCK && (w ? w.hidden[c] : L.items[c])) ch = '+';
            if (w && w.shown[c]) ch = '$';
            if (w && w.exit.shown && c === w.exit.c) ch = w.exit.open ? 'A' : 'a';
            if (foeAt[c]) ch = foeAt[c];
            if (w && w.bombs.some((b) => idx(b.x, b.y) === c)) ch = '*';
            if (w && Math.round(w.p.x) === x && Math.round(w.p.y) === y) ch = '@';
            if (!w && x === START.x && y === START.y) ch = '@';
            row += ch;
        }
        rows.push(row);
    }
    return rows.join('\n');
}
