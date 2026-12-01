// Robot de test de Pétards de neige : il joue une partie entière avec la vraie simulation (rules.js),
// par les mêmes commandes que le joueur (w.input : direction tenue, pétard posé).
// À chaque réflexion (toutes les `think` secondes) :
//   1. il calcule la carte du danger (quand chaque case sera dans une gerbe, réactions en chaîne comprises)
//      et celle des grincheux (leur case, leurs voisines, la ligne de vue des crabes) ;
//   2. en danger : il file vers la cachette la plus proche qu'il peut atteindre avant la gerbe ;
//   3. sinon il pose un pétard s'il casse une congère ou vise un grincheux, et seulement s'il a une cachette ;
//   4. sinon il va vers l'arche ouverte, un bonus visible, un poste de tir aligné sur un grincheux,
//      ou la case d'où un pétard casse le plus de congères (près des grincheux, ou sur l'arche qui scintille).
// Il ne triche pas : il ne sait pas ce que cachent les congères (l'arche, seulement quand elle scintille).
// Profils : 'expert' (réfléchit sans arrêt), 'bon' et 'moyen' (plus lents, hésitent, gardent plus de marge).
// Sous Node : node tools/petards/calibrer.mjs ; dans le navigateur : window.petards.bot().

import { BLOCK, BURST, CHAIN, DX, DY, EMPTY, FOES, FUSE, GW, N, SPEEDS, STEP, WALL, blastCells, cellX, cellY, idx } from './rules.js';
import { makeRng } from '../../december/seed.js';

export const PROFILES = {
    expert: { think: 0.05, margin: 0.14, idle: 0, idleT: 0 },
    bon: { think: 0.16, margin: 0.22, idle: 0.05, idleT: 0.45 },
    moyen: { think: 0.28, margin: 0.3, idle: 0.1, idleT: 0.8 }
};

export function makeBot(opts = {}) {
    const prof = PROFILES[opts.profile || 'bon'] || PROFILES.bon;
    return { ...prof, ...opts, rng: makeRng(opts.seed ?? 7), path: [], clock: 0, next: 0, idleUntil: 0, mode: '', bombs: 0 };
}

// Quand chaque case sera-t-elle dans une gerbe ? t = début, end = fin (Infinity / -Infinity : jamais)
export function dangerMap(w, extra = null) {
    const t = new Float32Array(N).fill(Infinity);
    const end = new Float32Array(N).fill(-Infinity);
    for (let c = 0; c < N; c++) {
        if (w.burn[c] > 0) {
            t[c] = 0;
            end[c] = w.burn[c];
        }
    }
    const bombs = w.bombs.map((b) => ({ x: b.x, y: b.y, range: b.range, fuse: Math.max(0, b.fuse) }));
    if (extra) bombs.push({ ...extra });
    if (!bombs.length) return { t, end };
    const at = new Map(bombs.map((b, i) => [idx(b.x, b.y), i]));
    const isBomb = (c) => at.has(c);
    let cells = bombs.map((b) => blastCells(w.grid, b.x, b.y, b.range, isBomb));
    const chain = () => {
        for (let pass = 0, changed = true; changed && pass < 12; pass++) {
            changed = false;
            bombs.forEach((b, i) => cells[i].forEach((c) => {
                const j = at.get(c);
                if (j !== undefined && j !== i && b.fuse + CHAIN < bombs[j].fuse) {
                    bombs[j].fuse = b.fuse + CHAIN;
                    changed = true;
                }
            }));
        }
    };
    chain();
    // une congère cassée par un pétard qui éclate avant laisse passer la gerbe des suivants
    const gone = new Map();
    bombs.forEach((b, i) => cells[i].forEach((c) => {
        if (w.grid[c] === BLOCK) gone.set(c, Math.min(gone.get(c) ?? Infinity, b.fuse + BURST));
    }));
    if (gone.size) {
        cells = bombs.map((b) => {
            const g = Uint8Array.from(w.grid);
            gone.forEach((tt, c) => { if (tt < b.fuse) g[c] = EMPTY; });
            return blastCells(g, b.x, b.y, b.range, isBomb);
        });
        chain();
    }
    bombs.forEach((b, i) => cells[i].forEach((c) => {
        if (b.fuse < t[c]) t[c] = b.fuse;
        if (b.fuse + BURST > end[c]) end[c] = b.fuse + BURST;
    }));
    return { t, end };
}

// Les grincheux : 2 = leur case (ou celle où ils vont), 1 = à côté, ou dans la ligne de vue d'un crabe
function riskMap(w) {
    const r = new Uint8Array(N);
    const mark = (x, y, v) => {
        const c = idx(x, y);
        if (r[c] < v) r[c] = v;
    };
    for (const f of w.foes) {
        if (f.state !== 'awake') continue;
        const fly = !!FOES[f.type].fly;
        const pts = [[f.cx, f.cy], [f.tx, f.ty], [Math.round(f.x), Math.round(f.y)]];
        for (const [x, y] of pts) {
            mark(x, y, 2);
            for (let d = 0; d < 4; d++) {
                const nx = x + DX[d];
                const ny = y + DY[d];
                const g = w.grid[idx(nx, ny)];
                if (g === WALL || (!fly && g !== EMPTY)) continue;
                mark(nx, ny, 1);
            }
        }
        // deux cases devant lui
        for (let k = 1; k <= 2; k++) {
            const x = f.tx + DX[f.dir] * k;
            const y = f.ty + DY[f.dir] * k;
            const g = w.grid[idx(x, y)];
            if (g === WALL || (!fly && g !== EMPTY)) break;
            mark(x, y, 1);
        }
        // les crabes (et le Bougon fâché) foncent sur Flocon dès qu'ils le voient : on évite leurs lignes
        const sight = FOES[f.type].sight;
        if (f.type === 'crabe' || (f.type === 'bougon' && f.hp === 1)) {
            for (const [x0, y0] of [[f.cx, f.cy], [f.tx, f.ty]]) {
                for (let d = 0; d < 4; d++) {
                    for (let k = 1; k <= sight; k++) {
                        const x = x0 + DX[d] * k;
                        const y = y0 + DY[d] * k;
                        const c = idx(x, y);
                        if (w.grid[c] !== EMPTY || w.bombs.some((b) => b.x === x && b.y === y)) break;
                        mark(x, y, 1);
                    }
                }
            }
        }
    }
    // un cul-de-sac dont toutes les sorties sont menacées est un piège
    const bombs = new Set(w.bombs.map((b) => idx(b.x, b.y)));
    for (let pass = 0; pass < 2; pass++) {
        for (let c = 0; c < N; c++) {
            if (r[c] || w.grid[c] !== EMPTY) continue;
            let free = 0;
            for (let d = 0; d < 4; d++) {
                const n = c + DX[d] + DY[d] * GW;
                if (w.grid[n] === EMPTY && !bombs.has(n) && !r[n]) free++;
            }
            if (!free) r[c] = 1;
        }
    }
    return r;
}

const passOk = (D, c, tA, speed, m) => D.t[c] === Infinity || tA + 0.55 / speed + m < D.t[c] || tA - 0.55 / speed - m > D.end[c];
const restOk = (D, c, tA, m) => D.t[c] === Infinity || tA - m > D.end[c];

// Parcours en largeur à travers les cases libres, en tenant compte du moment où l'on passe dans chaque case
function search(w, bot, D, risk, from, maxRisk, bombs) {
    const speed = SPEEDS[w.power.speed];
    const dist = new Int16Array(N).fill(-1);
    const prev = new Int16Array(N).fill(-1);
    dist[from] = 0;
    const q = [from];
    for (let h = 0; h < q.length; h++) {
        const c = q[h];
        const x = cellX(c);
        const y = cellY(c);
        for (let d = 0; d < 4; d++) {
            const n = idx(x + DX[d], y + DY[d]);
            if (dist[n] >= 0 || w.grid[n] !== EMPTY || bombs.has(n) || risk[n] > maxRisk) continue;
            const tA = (dist[c] + 1) / speed + 0.08;
            if (!passOk(D, n, tA, speed, bot.margin)) continue;
            dist[n] = dist[c] + 1;
            prev[n] = c;
            q.push(n);
        }
    }
    return { dist, prev, q, speed, from };
}

function pathTo(res, target) {
    const out = [];
    for (let c = target; c !== res.from && c >= 0; c = res.prev[c]) out.unshift(c);
    return out;
}

// La cachette la plus proche (sans grincheux autour si possible)
function flee(w, bot, D, risk, here, bombs, strict = false) {
    for (const maxRisk of strict ? [0] : [0, 1]) {
        const res = search(w, bot, D, risk, here, maxRisk, bombs);
        let best = -1;
        for (const c of res.q) {
            if (c === here && (D.t[here] !== Infinity || risk[here] > 0)) continue;
            if (risk[c] > (maxRisk === 0 ? 0 : 1)) continue;
            if (!restOk(D, c, res.dist[c] / res.speed + 0.08, bot.margin)) continue;
            if (strict && res.dist[c] > Math.floor((FUSE - 0.4) * res.speed)) continue;
            best = c;
            break;
        }
        if (best >= 0) return pathTo(res, best);
    }
    if (strict) return null;
    // aux abois : la case voisine la plus loin des grincheux (jamais sur l'un d'eux)
    const foes = awakeFoes(w);
    let best = -1;
    let bd = -Infinity;
    for (let d = 0; d < 4; d++) {
        const n = here + DX[d] + DY[d] * GW;
        if (w.grid[n] !== EMPTY || bombs.has(n) || risk[n] >= 2 || D.t[n] < 0.4) continue;
        const fd = foes.length ? Math.min(...foes.map((f) => Math.abs(f.x - cellX(n)) + Math.abs(f.y - cellY(n)))) : 9;
        const v = fd + Math.min(3, D.t[n]);
        if (v > bd) {
            bd = v;
            best = n;
        }
    }
    return best >= 0 ? [best] : null;
}

function awakeFoes(w) {
    return w.foes.filter((f) => f.state === 'awake');
}

// Ce grincheux viendra-t-il au pétard ? Les curieux le voient (et viennent le renifler), les crabes voient Flocon
// juste derrière (et foncent jusqu'au pétard) : même rangée ou colonne, cases libres entre les deux.
function comes(w, f, x, y, bombs) {
    const def = FOES[f.type];
    const look = def.curious && f.hp === def.hp ? def.curious : f.type === 'crabe' || (f.type === 'bougon' && f.hp === 1) ? def.sight : 0;
    if (!look) return false;
    for (const [fx, fy] of [[f.cx, f.cy], [f.tx, f.ty]]) {
        if (fx !== x && fy !== y) continue;
        const k = Math.abs(fx - x) + Math.abs(fy - y);
        if (k === 0 || k > look) continue;
        const sx = Math.sign(x - fx);
        const sy = Math.sign(y - fy);
        let clear = true;
        for (let j = 1; j < k; j++) {
            const c = idx(fx + sx * j, fy + sy * j);
            if (w.grid[c] !== EMPTY || bombs.has(c)) clear = false;
        }
        if (clear) return true;
    }
    return false;
}

function tryBomb(w, bot, D, risk, here, bombs) {
    if (w.bombs.length >= w.power.bombs || bombs.has(here) || w.grid[here] !== EMPTY) return false;
    const x = cellX(here);
    const y = cellY(here);
    const cells = blastCells(w.grid, x, y, w.power.range, (c) => bombs.has(c));
    let blocks = 0;
    for (const c of cells) if (w.grid[c] === BLOCK && D.t[c] === Infinity) blocks++;
    let foes = 0;
    for (const f of awakeFoes(w)) {
        if (f.stun > 0) continue;
        if (cells.includes(idx(Math.round(f.x), Math.round(f.y))) || cells.includes(idx(f.tx, f.ty))) foes++;
        else if (comes(w, f, x, y, bombs)) foes++;
    }
    if (!blocks && !foes) return false;
    const D2 = dangerMap(w, { x, y, range: w.power.range, fuse: FUSE });
    const b2 = new Set(bombs);
    b2.add(here);
    const esc = flee(w, bot, D2, risk, here, b2, true);
    if (!esc || !esc.length) return false;
    w.input.place = true;
    bot.path = esc;
    bot.mode = foes ? 'piège' : 'pétard';
    bot.bombs++;
    return true;
}

function plan(w, bot) {
    const p = w.p;
    const here = idx(Math.round(p.x), Math.round(p.y));
    const bombs = new Set(w.bombs.map((b) => idx(b.x, b.y)));
    const D = dangerMap(w);
    // Flocon clignote (il vient de se relever) : les grincheux ne peuvent rien, il en profite pour sortir des culs-de-sac
    const risk = w.p.inv > 0.6 ? new Uint8Array(N) : riskMap(w);
    // 1. en danger : on file (après avoir posé un pétard si un grincheux arrive en face)
    if (D.t[here] !== Infinity || risk[here] > 0) {
        if (D.t[here] === Infinity && tryBomb(w, bot, D, risk, here, bombs)) return;
        const esc = flee(w, bot, D, risk, here, bombs);
        bot.path = esc || [];
        bot.mode = esc ? 'fuite' : 'coincé';
        // acculé, un grincheux tout près : un pétard quand même (il l'emportera dans son sommeil)
        if (!esc && D.t[here] === Infinity && w.bombs.length < w.power.bombs && !bombs.has(here)
            && awakeFoes(w).some((f) => Math.abs(f.x - cellX(here)) + Math.abs(f.y - cellY(here)) < 2.2)) w.input.place = true;
        return;
    }
    if (bot.clock < bot.idleUntil) {
        bot.path = [];
        return;
    }
    // 2. un pétard utile ici ?
    if (tryBomb(w, bot, D, risk, here, bombs)) return;
    // hésitation (profils humains)
    if (bot.idle && bot.rng.next() < bot.idle) {
        bot.idleUntil = bot.clock + bot.idleT * (0.5 + bot.rng.next());
        bot.path = [];
        bot.mode = 'hésite';
        return;
    }
    // 3. une cible
    const res = search(w, bot, D, risk, here, 0, bombs);
    const reach = (c) => res.dist[c] > 0 && risk[c] === 0 && restOk(D, c, res.dist[c] / res.speed + 0.08, bot.margin);
    let target = -1;
    let mode = '';
    if (w.exit.shown && w.exit.open && (here === w.exit.c || reach(w.exit.c))) {
        bot.path = here === w.exit.c ? [] : pathTo(res, w.exit.c);
        bot.mode = 'arche';
        return;
    }
    if (target < 0) {
        let bd = Infinity;
        Object.keys(w.shown).forEach((k) => {
            const c = Number(k);
            if (reach(c) && res.dist[c] < bd) {
                bd = res.dist[c];
                target = c;
                mode = 'bonus';
            }
        });
    }
    const foes = awakeFoes(w);
    if (target < 0 && foes.length) {
        // un poste de tir : aligné sur un grincheux, à portée, rien entre les deux
        let bd = Infinity;
        for (const f of foes) {
            const fx = Math.round(f.x);
            const fy = Math.round(f.y);
            for (let d = 0; d < 4; d++) {
                for (let k = 1; k <= w.power.range; k++) {
                    const c = idx(fx + DX[d] * k, fy + DY[d] * k);
                    if (w.grid[c] !== EMPTY || bombs.has(c)) break;
                    if (k >= 2 && reach(c) && res.dist[c] < bd) {
                        bd = res.dist[c];
                        target = c;
                        mode = 'chasse';
                    }
                }
            }
        }
    }
    if (target < 0) {
        // la case d'où un pétard casse le plus de congères (près des grincheux, ou sur l'arche qui scintille)
        const knowExit = w.exit.glint && !w.exit.shown;
        const cands = [];
        for (const c of res.q) {
            if (c === here || !reach(c)) continue;
            const cells = blastCells(w.grid, cellX(c), cellY(c), w.power.range, (n) => bombs.has(n));
            let v = 0;
            let ex = 0;
            for (const n of cells) {
                if (w.grid[n] === BLOCK && D.t[n] === Infinity) {
                    v++;
                    if (knowExit && n === w.exit.c) ex = 1;
                }
            }
            if (!v) continue;
            let near = 0;
            if (foes.length) near = Math.min(...foes.map((f) => Math.abs(f.x - cellX(c)) + Math.abs(f.y - cellY(c))));
            cands.push({ c, score: v * 3 + ex * 40 - res.dist[c] - near * 0.6 });
        }
        // la meilleure case… d'où l'on peut vraiment se cacher après avoir posé le pétard
        cands.sort((a, b) => b.score - a.score);
        for (const { c } of cands.slice(0, 8)) {
            const D2 = dangerMap(w, { x: cellX(c), y: cellY(c), range: w.power.range, fuse: FUSE });
            const b2 = new Set(bombs);
            b2.add(c);
            if (flee(w, bot, D2, risk, c, b2, true)) {
                target = c;
                mode = 'congères';
                break;
            }
        }
    }
    if (target < 0) {
        // rien à faire pour l'instant : attendre à l'abri, loin des grincheux et pas dans un cul-de-sac
        const safety = (c) => {
            const fd = foes.length ? Math.min(...foes.map((f) => Math.abs(f.x - cellX(c)) + Math.abs(f.y - cellY(c)))) : 6;
            let exits = 0;
            for (let d = 0; d < 4; d++) if (w.grid[c + DX[d] + DY[d] * GW] === EMPTY) exits++;
            return Math.min(fd, 6) + Math.min(exits, 3) * 0.8;
        };
        let best = here;
        let bv = safety(here) + 0.5;
        for (const c of res.q) {
            if (!reach(c) || res.dist[c] > 6) continue;
            const v = safety(c) - res.dist[c] * 0.3;
            if (v > bv) {
                bv = v;
                best = c;
            }
        }
        bot.path = best === here ? [] : pathTo(res, best);
        bot.mode = 'attente';
        return;
    }
    bot.path = pathTo(res, target);
    bot.mode = mode;
}

function follow(w, bot) {
    const p = w.p;
    const cx = Math.round(p.x);
    const cy = Math.round(p.y);
    const here = idx(cx, cy);
    while (bot.path.length && bot.path[0] === here) bot.path.shift();
    if (!bot.path.length) {
        // à destination : se caler au milieu de la case
        const ox = p.x - cx;
        const oy = p.y - cy;
        if (Math.abs(ox) > 0.03) w.input.dir = ox > 0 ? 2 : 0;
        else if (Math.abs(oy) > 0.03) w.input.dir = oy > 0 ? 3 : 1;
        else w.input.dir = -1;
        return;
    }
    const n = bot.path[0];
    const nx = cellX(n);
    const ny = cellY(n);
    if (Math.abs(nx - cx) + Math.abs(ny - cy) !== 1) {
        bot.path = [];
        w.input.dir = -1;
        bot.next = 0;
        return;
    }
    w.input.dir = nx > cx ? 0 : nx < cx ? 2 : ny > cy ? 1 : 3;
}

export function botTick(w, bot, dt = STEP) {
    bot.clock += dt;
    if (w.state !== 'play') {
        w.input.dir = -1;
        bot.path = [];
        return;
    }
    if (bot.clock >= bot.next) {
        bot.next = bot.clock + bot.think;
        plan(w, bot);
    }
    follow(w, bot);
}
