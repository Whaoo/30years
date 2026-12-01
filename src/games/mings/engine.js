// « À la queue leu leu » : le moteur (logique pure, sans dessin : il tourne aussi sous Node).
// Un monde = un niveau en cours : un masque de terrain au pixel (Uint8Array), les manchots et leurs rôles.
// Tout avance par « tics » entiers (20 par seconde) : positions et terrain sont des entiers, donc la même suite
// d'ordres donne toujours la même partie (solutions rejouées par les tests, scénario du jour identique pour tous).
//
// Repère : x vers la droite, y vers le bas ; un manchot est repéré par ses pieds (x, y) : il occupe les lignes
// y − 9 à y, et il tient debout si le pixel (x, y + 1) est solide.

export const TPS = 20; // tics par seconde
export const STEPS_PER_TICK = 6; // GameCanvas tourne à 120 pas par seconde

// Matières du terrain
export const AIR = 0;
export const SNOW = 1; // neige tassée : se creuse
export const ROCK = 2; // roche : ne se creuse pas
export const BRICK = 3; // marches de glace posées par l'Escalier : se creusent
export const THIN = 4; // glace fine : casse derrière le premier manchot qui la traverse
export const WATER = 5; // eau glacée : on rentre au chaud
export const ONE_L = 6; // glace striée vers la gauche : ne se creuse qu'en allant à gauche (Pioche, Toboggan)
export const ONE_R = 7; // glace striée vers la droite
export const BELT_L = 8; // tapis roulant de neige vers la gauche (dessus du tapis) : emporte les marcheurs
export const BELT_R = 9; // tapis roulant vers la droite
const SOLID = new Uint8Array([0, 1, 1, 1, 1, 0, 1, 1, 1, 1]);
export const isSolid = (t) => SOLID[t] === 1;

// Un pixel se creuse-t-il ? dir : sens du creusement (−1 à gauche, 1 à droite, 0 vers le bas)
export function digOk(t, dir) {
    if (t === SNOW || t === BRICK || t === THIN) return true;
    if (t === ONE_L) return dir === -1;
    if (t === ONE_R) return dir === 1;
    return false;
}

// Les rôles, dans l'ordre de la barre (touches 1 à 7)
export const ROLES = ['halte', 'escalier', 'pelle', 'pioche', 'toboggan', 'crampons', 'planeur'];
export const ACTION_STATE = { halte: 'halte', escalier: 'build', pelle: 'pelle', pioche: 'pioche', toboggan: 'toboggan' };
const BUSY_OK = new Set(['walk', 'shrug', 'build', 'pelle', 'pioche', 'toboggan', 'halte']);
const GROUNDED = new Set(['walk', 'shrug', 'build', 'pelle', 'pioche', 'toboggan', 'halte']);

// Réglages (en pixels et en tics)
export const K = {
    maxUp: 5, // marche la plus haute qu'on enjambe ; au-delà, c'est un mur
    maxDown: 3, // descente sans tomber
    fallV: 3, // chute : 3 px par tic
    safe: 48, // chute de plus de 48 px : on rentre au chaud
    glideAfter: 12, // le Planeur s'ouvre après 12 px de chute, puis 1 px par tic
    bricks: 12, // marches par Escalier
    brickT: 8, // une marche tous les 8 tics
    pelleT: 4,
    piocheT: 2,
    toboT: 3,
    climbT: 2,
    shrugT: 10,
    halteR: 4, // demi-largeur du « Halte ! »
    open: 24, // la trappe s'ouvre au bout de 24 tics
    crackT: 6 // la glace fine craque 6 tics avant de casser
};

// ------------------------------------------------------------------ construction d'un niveau
const MAT = { snow: SNOW, rock: ROCK, brick: BRICK, thin: THIN, water: WATER, oneL: ONE_L, oneR: ONE_R, beltL: BELT_L, beltR: BELT_R, air: AIR };
const MIRROR_T = { [ONE_L]: ONE_R, [ONE_R]: ONE_L, [BELT_L]: BELT_R, [BELT_R]: BELT_L };

// def : { w, h, shapes, spawn: [x, y], dir, exit: [x, y], rate, limit, ... } ; opts : { mirror, n, roles, need }
// Formes : ['rect', mat, x, y, w, h], ['ell', mat, cx, cy, rx, ry], ['poly', mat, [x0, y0, x1, y1, …]],
//          ['thin', x, y, w, h] (une plaque de glace fine), ['belt', 'L'|'R', x, y, w, h] (dessus : tapis, dessous : roche)
export function buildLevel(def, opts = {}) {
    const W = def.w;
    const H = def.h;
    const m = new Uint8Array(W * H);
    const put = (x, y, t) => {
        if (x >= 0 && x < W && y >= 0 && y < H) m[y * W + x] = t;
    };
    const plates = [];
    for (const sh of def.shapes) {
        const kind = sh[0];
        if (kind === 'rect') {
            const [, mat, x, y, w, h] = sh;
            for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(i, j, MAT[mat]);
        } else if (kind === 'ell') {
            const [, mat, cx, cy, rx, ry] = sh;
            for (let j = Math.floor(cy - ry); j <= Math.ceil(cy + ry); j++) {
                for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) {
                    const dx = (i + 0.5 - cx) / rx;
                    const dy = (j + 0.5 - cy) / ry;
                    if (dx * dx + dy * dy <= 1) put(i, j, MAT[mat]);
                }
            }
        } else if (kind === 'poly') {
            const [, mat, pts] = sh;
            const n = pts.length / 2;
            let y0 = Infinity;
            let y1 = -Infinity;
            for (let k = 0; k < n; k++) {
                y0 = Math.min(y0, pts[k * 2 + 1]);
                y1 = Math.max(y1, pts[k * 2 + 1]);
            }
            for (let j = Math.floor(y0); j <= Math.ceil(y1); j++) {
                const yy = j + 0.5;
                const xs = [];
                for (let k = 0; k < n; k++) {
                    const ax = pts[k * 2];
                    const ay = pts[k * 2 + 1];
                    const bx = pts[((k + 1) % n) * 2];
                    const by = pts[((k + 1) % n) * 2 + 1];
                    if ((ay <= yy && by > yy) || (by <= yy && ay > yy)) xs.push(ax + ((yy - ay) * (bx - ax)) / (by - ay));
                }
                xs.sort((a, b) => a - b);
                for (let k = 0; k + 1 < xs.length; k += 2) {
                    for (let i = Math.ceil(xs[k] - 0.5); i <= Math.floor(xs[k + 1] - 0.5); i++) put(i, j, MAT[mat]);
                }
            }
        } else if (kind === 'thin') {
            const [, x, y, w, h] = sh;
            for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(i, j, THIN);
            plates.push({ x0: x, y0: y, x1: x + w - 1, y1: y + h - 1 });
        } else if (kind === 'belt') {
            const [, d, x, y, w, h] = sh;
            for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(i, j, j < y + 2 ? (d === 'L' ? BELT_L : BELT_R) : ROCK);
        }
    }
    let spawn = def.spawn.slice();
    let exit = def.exit.slice();
    let dir = def.dir || 1;
    const mirror = !!opts.mirror;
    if (mirror) {
        for (let j = 0; j < H; j++) {
            const row = j * W;
            for (let i = 0; i < W / 2; i++) {
                const a = m[row + i];
                const b = m[row + W - 1 - i];
                m[row + i] = MIRROR_T[b] ?? b;
                m[row + W - 1 - i] = MIRROR_T[a] ?? a;
            }
            if (W % 2) {
                const c = row + (W - 1) / 2;
                m[c] = MIRROR_T[m[c]] ?? m[c];
            }
        }
        plates.forEach((p) => {
            const x0 = W - 1 - p.x1;
            p.x1 = W - 1 - p.x0;
            p.x0 = x0;
        });
        spawn = [W - 1 - spawn[0], spawn[1]];
        exit = [W - 1 - exit[0], exit[1]];
        dir = -dir;
    }
    const n = opts.n || def.n;
    return {
        def,
        id: def.id,
        W,
        H,
        m,
        plates,
        spawn,
        exit,
        dir,
        mirror,
        n,
        rate: def.rate || 24,
        limit: def.limit || 180,
        need: opts.need ?? Math.ceil(n * def.need - 1e-9),
        // rôles du niveau : ceux de la partie du jour, sinon le minimum de chaque fourchette [min, max]
        roles: opts.roles ? { ...opts.roles } : Object.fromEntries(Object.entries(def.roles || {}).map(([r, v]) => [r, Array.isArray(v) ? v[0] : v]))
    };
}

// ------------------------------------------------------------------ le monde
export function createWorld(L) {
    const roles = {};
    const used = {};
    ROLES.forEach((r) => {
        roles[r] = L.roles[r] || 0;
        used[r] = 0;
    });
    return {
        L,
        W: L.W,
        H: L.H,
        m: L.m.slice(),
        tick: 0,
        pens: [],
        released: 0,
        n: L.n,
        roles,
        used,
        saved: 0,
        lost: 0,
        over: false,
        why: null,
        overTick: 0,
        plates: L.plates.map((p) => ({ ...p, first: -1, state: 0, t: 0 })),
        dirty: null,
        ev: [],
        limit: L.limit * TPS
    };
}

const at = (w, x, y) => (x < 0 || x >= w.W || y < 0 ? ROCK : y >= w.H ? AIR : w.m[y * w.W + x]);
export const tileAt = at;
const solid = (w, x, y) => SOLID[at(w, x, y)] === 1;
export const solidAt = solid;

function markDirty(w, x, y) {
    const d = w.dirty;
    if (!d) w.dirty = { x0: x, y0: y, x1: x, y1: y };
    else {
        if (x < d.x0) d.x0 = x;
        if (x > d.x1) d.x1 = x;
        if (y < d.y0) d.y0 = y;
        if (y > d.y1) d.y1 = y;
    }
}
function set(w, x, y, t) {
    if (x < 0 || x >= w.W || y < 0 || y >= w.H) return;
    const k = y * w.W + x;
    if (w.m[k] === t) return;
    w.m[k] = t;
    markDirty(w, x, y);
}

function inExit(w, p) {
    const [ex, ey] = w.L.exit;
    return Math.abs(p.x - ex) <= 4 && p.y >= ey - 8 && p.y <= ey;
}
function save(w, p) {
    p.st = 'exit';
    p.out = 'saved';
    p.t = 0;
    w.saved++;
    w.ev.push({ k: 'saved', i: p.i, x: p.x, y: p.y });
}
function lose(w, p, why) {
    p.st = why === 'eau' ? 'splash' : why === 'chute' ? 'dazed' : 'home';
    p.out = 'lost';
    p.why = why;
    p.t = 0;
    w.lost++;
    w.ev.push({ k: 'lost', why, i: p.i, x: p.x, y: p.y });
}
function startFall(p) {
    p.st = 'fall';
    p.fall = 0;
    p.t = 0;
}

// Un pas de marche vers nx : enjambe jusqu'à 5 px, descend jusqu'à 3 px ; sinon mur ou chute
const OK = 0;
const WALL = 1;
const FALL = 2;
function tryStep(w, p, nx) {
    let h = 0;
    while (h <= K.maxUp && solid(w, nx, p.y - h)) h++;
    if (h > K.maxUp) return WALL;
    if (h > 0) {
        p.x = nx;
        p.y -= h;
        return OK;
    }
    let d = 0;
    while (d <= K.maxDown && !solid(w, nx, p.y + 1 + d)) d++;
    p.x = nx;
    if (d <= K.maxDown) {
        p.y += d;
        return OK;
    }
    return FALL;
}

// « Halte ! » : un marcheur qui s'avance dans le champ d'un manchot en Halte fait demi-tour
function halteBlocks(haltes, p, nx) {
    for (let k = 0; k < haltes.length; k++) {
        const h = haltes[k];
        if (h === p || Math.abs(h.y - p.y) > 8) continue;
        const after = Math.abs(nx - h.x);
        if (after <= K.halteR && after < Math.abs(p.x - h.x)) return true;
    }
    return false;
}

function fallStep(w, p) {
    const v = p.st === 'glide' ? 1 : K.fallV;
    for (let k = 0; k < v; k++) {
        if (solid(w, p.x, p.y + 1)) {
            if (p.st === 'fall' && p.fall > K.safe) {
                lose(w, p, 'chute');
                return;
            }
            p.st = 'walk';
            p.fall = 0;
            p.t = 0;
            if (inExit(w, p)) save(w, p);
            return;
        }
        p.y++;
        p.fall++;
        if (at(w, p.x, p.y) === WATER) {
            lose(w, p, 'eau');
            return;
        }
        if (p.y >= w.H + 12) {
            lose(w, p, 'bas');
            return;
        }
        if (inExit(w, p)) {
            save(w, p);
            return;
        }
    }
    if (p.st === 'fall' && p.glider && p.fall >= K.glideAfter) p.st = 'glide';
}

function belt(w, p, haltes) {
    const g = at(w, p.x, p.y + 1);
    if (g !== BELT_L && g !== BELT_R) return;
    const bx = p.x + (g === BELT_R ? 1 : -1);
    if (halteBlocks(haltes, p, bx)) return;
    if (tryStep(w, p, bx) === FALL) startFall(p);
}

function walkStep(w, p, haltes) {
    if (!solid(w, p.x, p.y + 1)) {
        startFall(p);
        return;
    }
    p.t++;
    const nx = p.x + p.dir;
    if (halteBlocks(haltes, p, nx)) p.dir = -p.dir;
    else {
        const r = tryStep(w, p, nx);
        if (r === WALL) {
            if (p.climber) {
                p.st = 'climb';
                p.t = 0;
                return;
            }
            p.dir = -p.dir;
        } else if (r === FALL) {
            startFall(p);
            return;
        }
    }
    belt(w, p, haltes);
    if (p.st === 'walk' && inExit(w, p)) save(w, p);
}

function climbStep(w, p) {
    p.t++;
    if (p.t % K.climbT) return;
    if (solid(w, p.x, p.y - 10)) {
        // la tête touche le plafond : il lâche prise
        p.dir = -p.dir;
        startFall(p);
        return;
    }
    p.y--;
    if (!solid(w, p.x + p.dir, p.y)) {
        // le haut du mur : il se hisse
        p.x += p.dir;
        p.st = 'walk';
        p.t = 0;
    }
}

function bodyHit(w, x, y) {
    for (let r = 0; r <= 9; r++) if (solid(w, x, y - r)) return true;
    return false;
}
function brick(w, x, y) {
    const t = at(w, x, y);
    if (t === AIR || t === WATER) set(w, x, y, BRICK);
}
function buildStep(w, p) {
    p.t++;
    if (p.t % K.brickT) return;
    const d = p.dir;
    for (let i = 1; i <= 6; i++) {
        brick(w, p.x + d * i, p.y);
        brick(w, p.x + d * i, p.y + 1);
    }
    p.bricks--;
    w.ev.push({ k: 'brick', i: p.i, x: p.x + d * 3, y: p.y, left: p.bricks });
    if (bodyHit(w, p.x + d, p.y - 1) || bodyHit(w, p.x + 2 * d, p.y - 1)) {
        // il se cogne : demi-tour
        p.dir = -d;
        p.st = 'walk';
        p.t = 0;
        w.ev.push({ k: 'bump', i: p.i, x: p.x, y: p.y });
        return;
    }
    p.x += 2 * d;
    p.y -= 1;
    if (p.bricks <= 0) {
        p.st = 'shrug';
        p.t = 0;
    }
}

function pelleStep(w, p) {
    p.t++;
    if (p.t % K.pelleT) return;
    const g = at(w, p.x, p.y + 1);
    if (SOLID[g] && !digOk(g, 0)) {
        p.st = 'walk';
        p.t = 0;
        w.ev.push({ k: 'clink', i: p.i, x: p.x, y: p.y + 1 });
        return;
    }
    for (let i = -4; i <= 4; i++) {
        if (digOk(at(w, p.x + i, p.y + 1), 0)) set(w, p.x + i, p.y + 1, AIR);
    }
    w.ev.push({ k: 'dig', i: p.i, x: p.x, y: p.y + 1 });
    p.y++;
    if (!solid(w, p.x, p.y + 1)) startFall(p);
}

function piocheStep(w, p) {
    p.t++;
    if (p.t % K.piocheT) return;
    const d = p.dir;
    let any = false;
    for (let c = 1; c <= 4; c++) {
        for (let r = 0; r <= 9; r++) {
            const t = at(w, p.x + d * c, p.y - r);
            if (!SOLID[t]) continue;
            if (!digOk(t, d)) {
                p.dir = -d;
                p.st = 'walk';
                p.t = 0;
                w.ev.push({ k: 'clink', i: p.i, x: p.x + d * c, y: p.y - r });
                return;
            }
            any = true;
        }
    }
    if (!any) {
        // rien sous la pioche : il avance s'il y a de quoi creuser un peu plus loin (24 px tant qu'il n'a rien creusé, 8 ensuite)
        let ahead = false;
        const reach = p.dug ? 8 : 24;
        for (let c = 5; c <= reach && !ahead; c++) for (let r = 0; r <= 9; r++) if (digOk(at(w, p.x + d * c, p.y - r), d)) {
            ahead = true;
            break;
        }
        if (!ahead) {
            p.st = 'walk';
            p.t = 0;
            return;
        }
    }
    for (let c = 1; c <= 4; c++) for (let r = 0; r <= 9; r++) if (digOk(at(w, p.x + d * c, p.y - r), d)) set(w, p.x + d * c, p.y - r, AIR);
    if (any) {
        p.dug = true;
        w.ev.push({ k: 'dig', i: p.i, x: p.x + d * 3, y: p.y - 5 });
    }
    const r = tryStep(w, p, p.x + d);
    if (r === FALL) startFall(p);
    else if (r === WALL) {
        p.st = 'walk';
        p.dir = -d;
        p.t = 0;
    }
}

function toboStep(w, p) {
    p.t++;
    if (p.t % K.toboT) return;
    const d = p.dir;
    for (let c = 1; c <= 3; c++) {
        for (let r = -1; r <= 9; r++) {
            const t = at(w, p.x + d * c, p.y - r);
            if (SOLID[t] && !digOk(t, d)) {
                p.dir = -d;
                p.st = 'walk';
                p.t = 0;
                w.ev.push({ k: 'clink', i: p.i, x: p.x + d * c, y: p.y - r });
                return;
            }
        }
    }
    for (let c = 1; c <= 3; c++) for (let r = -1; r <= 9; r++) if (digOk(at(w, p.x + d * c, p.y - r), d)) set(w, p.x + d * c, p.y - r, AIR);
    w.ev.push({ k: 'dig', i: p.i, x: p.x + d * 2, y: p.y });
    p.x += d;
    p.y += 1;
    if (!solid(w, p.x, p.y + 1)) startFall(p);
}

// glace fine : elle casse (après un petit craquement) dès que le premier manchot qui l'a foulée la quitte
function onPlate(w, p, pl) {
    if (p.out || !GROUNDED.has(p.st)) return false;
    const gy = p.y + 1;
    return p.x >= pl.x0 && p.x <= pl.x1 && gy >= pl.y0 && gy <= pl.y1 && at(w, p.x, gy) === THIN;
}
function platesStep(w) {
    for (const pl of w.plates) {
        if (pl.state === 2) continue;
        if (pl.state === 1) {
            if (--pl.t <= 0) {
                pl.state = 2;
                for (let j = pl.y0; j <= pl.y1; j++) for (let i = pl.x0; i <= pl.x1; i++) if (at(w, i, j) === THIN) set(w, i, j, AIR);
                w.ev.push({ k: 'break', x: (pl.x0 + pl.x1) / 2, y: pl.y0, x0: pl.x0, x1: pl.x1 });
            }
            continue;
        }
        let firstOn = false;
        for (const p of w.pens) {
            if (!onPlate(w, p, pl)) continue;
            if (pl.first < 0) pl.first = p.i;
            if (p.i === pl.first) firstOn = true;
        }
        if (pl.first >= 0 && !firstOn) {
            pl.state = 1;
            pl.t = K.crackT;
            w.ev.push({ k: 'crack', x: (pl.x0 + pl.x1) / 2, y: pl.y0 });
        }
    }
}

// Un tic de jeu
export function step(w) {
    if (w.over) return;
    const L = w.L;
    if (w.released < w.n && w.tick >= K.open + w.released * L.rate) {
        w.pens.push({ i: w.released, x: L.spawn[0], y: L.spawn[1], ox: L.spawn[0], oy: L.spawn[1], dir: L.dir, st: 'fall', fall: 0, t: 0, climber: false, glider: false, bricks: 0, out: null, why: null });
        w.released++;
        w.ev.push({ k: 'spawn' });
    }
    const haltes = w.pens.filter((p) => !p.out && p.st === 'halte');
    for (const p of w.pens) {
        p.ox = p.x;
        p.oy = p.y;
        if (p.out) {
            p.t++;
            continue;
        }
        switch (p.st) {
            case 'fall':
            case 'glide':
                fallStep(w, p);
                break;
            case 'walk':
                walkStep(w, p, haltes);
                break;
            case 'halte':
                if (!solid(w, p.x, p.y + 1)) startFall(p);
                break;
            case 'build':
                buildStep(w, p);
                break;
            case 'shrug':
                if (++p.t >= K.shrugT) {
                    p.st = 'walk';
                    p.t = 0;
                }
                break;
            case 'pelle':
                pelleStep(w, p);
                break;
            case 'pioche':
                piocheStep(w, p);
                break;
            case 'toboggan':
                toboStep(w, p);
                break;
            case 'climb':
                climbStep(w, p);
                break;
            default:
                break;
        }
    }
    platesStep(w);
    w.tick++;
    // fin : tout le monde est sorti de la trappe, et il ne reste que des manchots en Halte (ou personne)
    if (w.released >= w.n) {
        let alive = 0;
        let halte = 0;
        for (const p of w.pens) {
            if (p.out) continue;
            alive++;
            if (p.st === 'halte') halte++;
        }
        if (alive === halte) {
            for (const p of w.pens) if (!p.out) lose(w, p, 'halte');
            endWorld(w, halte ? 'haltes' : 'fini');
        }
    }
    if (!w.over && w.tick >= w.limit) ring(w, 'nuit');
}

function endWorld(w, why) {
    w.over = true;
    w.why = why;
    w.overTick = w.tick;
}

// La cloche du goûter : tous ceux qui ne sont pas arrivés rentrent au chaud, le niveau s'arrête
export function ring(w, why = 'cloche') {
    if (w.over) return;
    for (let k = w.released; k < w.n; k++) {
        w.pens.push({ i: k, x: w.L.spawn[0], y: w.L.spawn[1], ox: w.L.spawn[0], oy: w.L.spawn[1], dir: w.L.dir, st: 'home', fall: 0, t: 99, out: 'lost', why, hidden: true, climber: false, glider: false, bricks: 0 });
        w.lost++;
    }
    w.released = w.n;
    for (const p of w.pens) if (!p.out) lose(w, p, why);
    endWorld(w, why);
}

// Peut-on donner ce rôle à ce manchot ? null si oui, sinon la raison (texte court)
export function check(w, i, role) {
    const p = w.pens[i];
    if (!p || p.out) return 'personne';
    if (role === 'halte' && p.st === 'halte') return null; // le relâcher : gratuit
    if (!(w.roles[role] > 0)) return 'épuisé';
    if (role === 'crampons') return p.climber ? 'a déjà ses crampons' : null;
    if (role === 'planeur') return p.glider ? 'a déjà son planeur' : null;
    if (!BUSY_OK.has(p.st)) return p.st === 'climb' ? 'grimpe' : 'tombe';
    if (p.st === ACTION_STATE[role]) return 'le fait déjà';
    if (role === 'pelle') {
        const g = at(w, p.x, p.y + 1);
        if (SOLID[g] && !digOk(g, 0)) return 'roche';
    }
    return null;
}

// Donne un rôle : { ok, why, release }
export function assign(w, i, role) {
    const why = check(w, i, role);
    if (why) return { ok: false, why };
    const p = w.pens[i];
    if (role === 'halte' && p.st === 'halte') {
        p.st = 'walk';
        p.t = 0;
        w.ev.push({ k: 'release', i, x: p.x, y: p.y });
        return { ok: true, release: true };
    }
    if (role === 'crampons') p.climber = true;
    else if (role === 'planeur') {
        p.glider = true;
        if (p.st === 'fall' && p.fall >= K.glideAfter) p.st = 'glide';
    } else {
        p.st = ACTION_STATE[role];
        p.t = 0;
        p.dug = false;
        if (role === 'escalier') p.bricks = K.bricks;
    }
    w.roles[role]--;
    w.used[role]++;
    w.ev.push({ k: 'assign', i, role, x: p.x, y: p.y });
    return { ok: true };
}

// Rejoue une suite d'ordres datés [tic, manchot, rôle] jusqu'à la fin du niveau (ou maxTicks)
export function play(L, actions = [], { maxTicks = 20000, onTick = null } = {}) {
    const w = createWorld(L);
    const acts = actions.slice().sort((a, b) => a[0] - b[0]);
    const log = [];
    let k = 0;
    while (!w.over && w.tick < maxTicks) {
        while (k < acts.length && acts[k][0] <= w.tick) {
            const [t, i, role] = acts[k++];
            const r = assign(w, i, role);
            log.push({ t, i, role, ok: r.ok, why: r.why || null, at: w.tick });
        }
        step(w);
        w.ev.length = 0;
        w.dirty = null;
        if (onTick) onTick(w);
    }
    return { w, log, failed: log.filter((l) => !l.ok) };
}
