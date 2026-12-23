import { useCallback, useRef, useState } from 'react';
import GameCanvas from '../GameCanvas';
import { DISPLAY, roundRect, text, TAU } from '../draw';
import { getBest } from '../scores';
import { dailyRng, makeRng, scoreCode } from '../../december/seed';
import { drawButton, drawResults, gradeFor, hitButton } from '../../december/results';
import { firstTryOfDay, loadQuest, markWon, passCode } from '../../december/quest';
import { doorByGame } from '../../december/calendar';
import {
    ARROW, DIR_NAMES, DX, DY, HOLE, ICE, LEVELS, ROCK, SNOW, THIN, WATER, WORLDS,
    ascii, bestDir, distOf, generate, generator, initial, move, parse, solution
} from './engine';
import { HOLE_COLORS, makeBeacon, makeBlock, makeHalo, makePenguins, makeSea, makeShard, makeSled, makeSparkle, paintBoard, patchBoard, tileIcon } from './art';

/* global __TEST_MODE__ */

// « La Grande Glissade » (identifiant `slide`, l'ancienne « Banquise glissante ») : grand jeu de décembre, ~4 min.
// Un éclat de l'Étoile est tombé au cœur de la banquise. Flocon glisse jusqu'au prochain obstacle ; il ramasse les
// paillettes d'étoile en passant, puis rejoint la balise. 13 plaques en 5 mondes, chaque monde ajoute une mécanique :
//   1. La baie gelée : rochers, neige (on s'y arrête), eau libre (plouf : retour au départ), paillettes, balise ;
//   2. La glace fine : elle casse quand on la quitte (un seul passage) ;
//   3. Les trous de pêche : on plonge dans l'un, on ressort par son jumeau ; courants (flèches) ;
//   4. Les glaçons : on les pousse, ils glissent comme Flocon ; dans l'eau, ils coulent et bouchent le trou ;
//   5. Le cœur de la banquise : tout à la fois, et l'éclat à rapporter au traîneau de Mamie.
// Plaques du jour (graine = date de Paris), générées et résolues par engine.js : l'objectif affiché est le
// nombre de coups minimal. Préparées en tâche de fond pendant qu'on joue (quelques millisecondes par image).
// Score = 100 par plaque + précision (100 au coup près, −20 par coup en trop) + 300 pour l'éclat
//       + 3 par seconde sous 8 min + 50 par indice gardé (3 pour la partie). « Passer » après 60 s : la plaque ne rapporte rien.

const ID = 'slide';
const CELL_T = 0.055; // durée d'une case de glissade (s)
const TP_T = 0.32; // plongeon dans un trou de pêche
const SINK_T = 0.6; // plouf
const BUMP_T = 0.16;
const CLEAR_T = 1.7;
const SKIP_AFTER = 60;
const HINTS = 3;
const PTS = { level: 100, perfect: 100, extra: 20, eclat: 300, budget: 480, perSec: 3, hint: 50 };
// mentions calées avec le robot (banquise.bot) sur 10 banquises : expert ≈ 4 000 (S), bon ≈ 3 400 (A), moyen ≈ 2 550 (B)
const GRADES = { S: 3800, A: 3250, B: 2500 };
const KEYS = { ArrowRight: 0, KeyD: 0, ArrowDown: 1, KeyS: 1, ArrowLeft: 2, KeyA: 2, ArrowUp: 3, KeyW: 3 };
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const fmt = (n) => Math.round(n).toLocaleString('fr-FR');

// Ce que chaque monde apprend (carte du monde) et ce qu'en dit Mamie
const CARDS = [
    {
        lines: [[ROCK, 'Flocon glisse tout droit jusqu’au prochain rocher.'], [SNOW, 'La neige l’arrête net.'], [WATER, 'Eau libre : plouf, retour au départ.'], ['item', 'Toutes les paillettes, puis la balise.']],
        mamie: 'Glisse jusqu’à la balise, mon grand, et ramasse les paillettes en chemin !'
    },
    {
        lines: [[THIN, 'Glace fine : elle casse quand Flocon la quitte.'], ['broken', 'Cassée, c’est de l’eau : un seul passage !']],
        mamie: 'Ici, la glace ne pardonne pas. Réfléchis avant de glisser.'
    },
    {
        lines: [[HOLE, 'Trou de pêche : Flocon ressort par celui de la même couleur, et continue de glisser.'], [ARROW, 'Courant : la glissade part dans le sens de la flèche.']],
        mamie: 'Les trous de pêche sont reliés par en dessous. Plouf… et hop !'
    },
    {
        lines: [['block', 'Glaçon : fonce dedans, c’est lui qui glisse, comme toi.'], ['filled', 'Dans l’eau, il coule et bouche le trou.']],
        mamie: 'Un glaçon, ça glisse aussi. Et ça fait de très bons ponts !'
    },
    {
        lines: [['eclat', 'L’éclat de l’Étoile est là, au cœur de la banquise.'], ['sled', 'Rapporte-le au traîneau, avec les paillettes.']],
        mamie: 'Le grand final : toutes les glaces à la fois. Je t’attends au traîneau !'
    }
];

// La petite démonstration qui tourne en boucle sur la carte de chaque monde (vraies règles : engine.js)
const DEMOS = [
    { rows: ['P.*..S.E'], moves: [0, 0] }, // paillette ramassée en passant, arrêt sur la neige, balise
    { rows: ['#P~~..#'], moves: [0, 2] }, // la glace fine casse derrière Flocon… et au retour : plouf
    { rows: ['P.a....', '....a.^'], moves: [0, 2, 3] }, // trous de pêche reliés, courant
    { rows: ['P..C.O.'], moves: [0, 0] }, // le glaçon coule dans l'eau et fait un pont
    { rows: ['T..K..#'], moves: [0, 2] } // l'éclat, rapporté au traîneau
];

const PROFILES = {
    expert: { base: 1.5, sq: 0.1, react: 0.25, err: 0.03, card: 2, hints: 0 },
    bon: { base: 2.5, sq: 0.22, react: 0.35, err: 0.08, card: 4, hints: 0 },
    moyen: { base: 4, sq: 0.4, react: 0.5, err: 0.15, card: 6, hints: 2 }
};

function createBanquise(api, props) {
    const W = api.width;
    const H = api.height;
    const portrait = H > W;
    const now = props.now || new Date();
    let { day } = dailyRng(ID, now);
    const coarse = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

    // images préparées une fois
    const sea = makeSea(W, H);
    const peng = makePenguins();
    const sparkle = makeSparkle();
    const shard = makeShard();
    const block = makeBlock();
    const beaconOff = makeBeacon(false);
    const beaconOn = makeBeacon(true);
    const sled = makeSled();
    const haloGold = makeHalo('255,214,90');
    const haloIce = makeHalo('150,220,255');
    const icons = {};
    const icon = (k) => {
        if (!icons[k]) {
            if (k === 'item' || k === 'eclat' || k === 'block' || k === 'sled') icons[k] = tileIcon(ICE);
            else icons[k] = tileIcon(k, 0, HOLE_COLORS[0]);
        }
        return icons[k];
    };

    // ---------------------------------------------------------------- les plaques du jour, préparées en tâche de fond
    let gen = { day, levels: [], idx: 0, it: null, ms: 0 };
    function pump(budget) {
        if (gen.idx >= LEVELS.length) return;
        const t0 = performance.now();
        while (gen.idx < LEVELS.length && performance.now() - t0 < budget) {
            if (!gen.it) gen.it = generator(gen.day, gen.idx);
            const r = gen.it.next();
            if (r.done) {
                gen.levels[gen.idx] = r.value;
                gen.it = null;
                gen.idx++;
            }
        }
        gen.ms += performance.now() - t0;
    }
    function ensure(i) {
        while (!gen.levels[i]) pump(1e9);
    }

    const s = {
        phase: 'title', // title, card, loading, play, clear, outro, results
        phaseT: 0,
        t: 0,
        tranquil: false,
        li: 0,
        cur: null,
        st: null,
        vis: null,
        anim: null,
        undo: [],
        moves: 0,
        ploufs: 0,
        levelT: 0,
        time: 0,
        recs: [],
        hints: HINTS,
        hintsUsed: 0,
        hint: null,
        dead: false,
        queued: null,
        bump: null,
        dizzy: 0,
        joy: 0,
        toast: null,
        told: {},
        fx: [],
        buttons: [],
        hover: null,
        hoverDir: null,
        results: null,
        clear: null,
        auto: null,
        swipe: {}
    };
    let board = null; // { key, c, m }
    let lay = null;

    // ---------------------------------------------------------------- mise en page (plateau, panneau)
    function layoutFor(L) {
        const area = portrait ? { x: 12, y: 144, w: W - 24, h: H - 144 - 120 } : { x: 260, y: 12, w: W - 272, h: H - 24 };
        const cs = Math.floor(Math.min(area.w / (L.w + 0.64), area.h / (L.h + 0.86), portrait ? 54 : 58));
        const m = Math.round(cs * 0.32);
        const thick = Math.round(cs * 0.22);
        const bw = L.w * cs + 2 * m;
        const bh = L.h * cs + 2 * m + thick;
        const bx = Math.round(area.x + (area.w - bw) / 2);
        const by = Math.round(area.y + (area.h - bh) / 2);
        return { cs, m, bx, by, bw, bh, gx: bx + m, gy: by + m, area };
    }
    const cx = (c) => lay.gx + ((c % s.cur.L.w) + 0.5) * lay.cs;
    const cy = (c) => lay.gy + (Math.floor(c / s.cur.L.w) + 0.5) * lay.cs;

    // ---------------------------------------------------------------- partie
    function start(tranquil) {
        if (!tranquil) api.reportStart(); // une partie commence : elle compte dès lors comme un essai officiel (jeux de porte)
        Object.assign(s, { tranquil, li: 0, time: 0, recs: [], hints: tranquil ? Infinity : HINTS, hintsUsed: 0, told: {}, results: null, fx: [] });
        openCard(0);
    }
    function openCard(w) {
        s.phase = 'card';
        s.phaseT = 0;
        s.cardWorld = w;
    }
    function closeCard() {
        loadLevel(s.li);
    }
    function loadLevel(i) {
        s.li = i;
        if (!gen.levels[i]) {
            if (s.auto && s.auto.sync) ensure(i);
            else {
                s.phase = 'loading';
                s.phaseT = 0;
                return;
            }
        }
        s.cur = gen.levels[i];
        s.st = initial(s.cur.L);
        s.vis = { ...s.st };
        Object.assign(s, { anim: null, undo: [], moves: 0, ploufs: 0, levelT: 0, dead: false, hint: null, queued: null, bump: null, dizzy: 0, joy: 0, toast: null });
        lay = layoutFor(s.cur.L);
        board = null;
        s.phase = 'play';
        s.phaseT = 0;
    }
    const L = () => s.cur.L;
    const lastLevel = () => s.li === LEVELS.length - 1;

    function levelPts(r) {
        if (r.skipped) return 0;
        return PTS.level + Math.max(0, PTS.perfect - PTS.extra * (r.moves - r.par));
    }
    function runningScore() {
        return s.recs.reduce((a, r) => a + levelPts(r), 0);
    }

    function win() {
        const rec = { moves: s.moves, par: L().par, time: s.levelT, ploufs: s.ploufs, skipped: false };
        s.recs[s.li] = rec;
        s.clear = { rec, pts: levelPts(rec), perfect: rec.moves <= rec.par };
        s.phase = 'clear';
        s.phaseT = 0;
        s.joy = 2;
        burst(cx(s.st.p), cy(s.st.p) - lay.cs * 0.4, 26, ['#ffd36e', '#ffffff', '#9fe1f1'], 170);
    }
    function skip() {
        if (s.phase !== 'play' || !canSkip()) return;
        finishAnim();
        if (s.phase !== 'play') return;
        const rec = { moves: s.moves, par: L().par, time: s.levelT, ploufs: s.ploufs, skipped: true };
        s.recs[s.li] = rec;
        s.clear = { rec, pts: 0, perfect: false };
        s.phase = 'clear';
        s.phaseT = 0;
    }
    const canSkip = () => s.tranquil || s.levelT >= SKIP_AFTER;
    function afterClear() {
        if (lastLevel()) {
            s.phase = s.recs[s.li].skipped ? 'results' : 'outro';
            s.phaseT = 0;
            if (s.phase === 'results') finish();
            return;
        }
        const nx = s.li + 1;
        s.li = nx;
        if (LEVELS[nx].world !== LEVELS[nx - 1].world) openCard(LEVELS[nx].world);
        else loadLevel(nx);
    }

    function finish() {
        const done = s.recs.filter((r) => r && !r.skipped);
        const levelsPts = done.length * PTS.level;
        const precision = done.reduce((a, r) => a + Math.max(0, PTS.perfect - PTS.extra * (r.moves - r.par)), 0);
        const moves = done.reduce((a, r) => a + r.moves, 0);
        const par = done.reduce((a, r) => a + r.par, 0);
        const perfects = done.filter((r) => r.moves <= r.par).length;
        const skipped = s.recs.filter((r) => r && r.skipped).length;
        const eclat = s.recs[LEVELS.length - 1] && !s.recs[LEVELS.length - 1].skipped ? PTS.eclat : 0;
        const timePts = Math.max(0, Math.round(PTS.budget - s.time)) * PTS.perSec;
        const kept = s.tranquil ? 0 : s.hints;
        const hintPts = kept * PTS.hint;
        const score = s.tranquil ? 0 : levelsPts + precision + eclat + timePts + hintPts;
        const best = getBest(ID);
        let isRecord = false;
        let official = null;
        if (!s.tranquil) {
            isRecord = api.reportScore(score) || false;
            official = firstTryOfDay(ID, day, score);
        }
        markWon(ID, score);
        const stars = 1 + (perfects >= 8 ? 1 : 0) + (perfects >= 11 && !skipped ? 1 : 0);
        s.results = {
            title: eclat ? 'L’éclat est rapporté !' : 'Banquise traversée',
            subtitle: s.tranquil ? 'Mode tranquille : épisode validé, sans record' : `Banquise du ${day.split('-').reverse().slice(0, 2).join('/')}${skipped ? ` · ${skipped} plaque${skipped > 1 ? 's' : ''} passée${skipped > 1 ? 's' : ''}` : ''}`,
            score,
            stars: s.tranquil ? null : stars,
            grade: s.tranquil ? null : gradeFor(score, GRADES),
            // mode tranquille : le détail sans les points
            rows: [
                ['Plaques traversées', `${done.length} / ${LEVELS.length}${s.tranquil ? '' : `  ·  ${fmt(levelsPts)}`}`],
                [`Coups : ${moves} (minimum ${par})`, `${perfects} parfaite${perfects > 1 ? 's' : ''}${s.tranquil ? '' : `  ·  + ${fmt(precision)}`}`],
                ['L’éclat rapporté', eclat ? (s.tranquil ? 'oui' : `+ ${eclat}`) : '—'],
                ['Temps', `${clock(s.time)}${s.tranquil ? '' : `  ·  + ${fmt(timePts)}`}`],
                ['Indices gardés', s.tranquil ? `${s.hintsUsed} utilisé${s.hintsUsed > 1 ? 's' : ''}` : `${kept} / ${HINTS}  ·  + ${hintPts}`]
            ],
            best,
            isRecord,
            official,
            code: s.tranquil ? `passage ${passCode(ID)}` : `${scoreCode(ID, day, score)} · passage ${passCode(ID)}`,
            buttons: [{ id: 'replay', label: 'Rejouer' }, { id: 'exit', label: props.onExit ? 'Quête ▸' : 'Fermer', primary: true }],
            summary: { score, time: s.time, moves, par, perfects, skipped, hintsUsed: s.hintsUsed, ploufs: s.recs.reduce((a, r) => a + (r ? r.ploufs : 0), 0) }
        };
        s.phase = 'results';
        s.phaseT = 0;
    }

    // ---------------------------------------------------------------- les coups
    function tryMove(d) {
        if (s.phase !== 'play') return;
        if (s.anim) {
            s.queued = d;
            return;
        }
        const r = move(L(), s.st, d);
        if (!r) {
            s.bump = { d, t: 0 };
            return;
        }
        s.undo.push(s.st);
        if (s.undo.length > 300) s.undo.shift();
        s.moves++;
        s.hint = null;
        s.dead = false;
        s.dizzy = 0;
        const segs = [];
        let t = 0;
        for (let i = 1; i < r.path.length; i++) {
            const tp = !!r.path[i].tp;
            const dur = tp ? TP_T : CELL_T;
            segs.push({ a: r.path[i - 1].c, b: r.path[i].c, t0: t, t1: t + dur, tp });
            t += dur;
        }
        const pEnd = t;
        const ev = [];
        r.cracks.forEach((k) => ev.push({ t: segs[k.i] ? segs[k.i].t0 + 0.03 : 0, kind: 'crack', c: k.c }));
        r.got.forEach((g) => ev.push({ t: segs[g.i - 1].t1, kind: 'got', item: g.item }));
        segs.forEach((sg) => sg.tp && ev.push({ t: sg.t0, kind: 'tp', c: sg.a }, { t: sg.t1 - TP_T / 2, kind: 'tp', c: sg.b }));
        let end = pEnd;
        if (r.plouf) {
            ev.push({ t: pEnd, kind: 'plouf', c: r.path[r.path.length - 1].c });
            end += SINK_T;
        }
        let bsegs = null;
        if (r.push) {
            ev.push({ t: pEnd, kind: 'knock' });
            let bt = pEnd;
            bsegs = [];
            const bp = r.push.path;
            for (let i = 1; i < bp.length; i++) {
                bsegs.push({ a: bp[i - 1].c, b: bp[i].c, t0: bt, t1: bt + CELL_T * 1.15 });
                bt += CELL_T * 1.15;
            }
            r.push.cracks.forEach((k) => ev.push({ t: bsegs[k.i] ? bsegs[k.i].t0 + 0.03 : pEnd, kind: 'crack', c: k.c }));
            if (r.push.sunk) {
                ev.push({ t: bt, kind: 'sink', c: r.push.to });
                bt += 0.35;
            }
            end = Math.max(end, bt);
        }
        if (!r.plouf && r.st.p !== undefined && L().tile[r.st.p] === SNOW) ev.push({ t: pEnd, kind: 'snow', c: r.st.p });
        ev.sort((a, b) => a.t - b.t);
        s.anim = { r, d, segs, pEnd, ev, evI: 0, bsegs, t: 0, end, facing: DX[d] || (s.anim ? s.anim.facing : 1) };
        s.facing = DX[d] || s.facing || 1;
        s.vis = { ...s.st, blocks: r.push ? s.st.blocks.filter((b) => b !== r.push.from) : s.st.blocks };
    }

    function applyEvent(e) {
        const Lv = L();
        if (e.kind === 'crack') {
            s.vis.broken |= 1 << Lv.thinIdx[e.c];
            burst(cx(e.c), cy(e.c), 8, ['#e6f5ff', '#a9d3ef'], 70);
        } else if (e.kind === 'got') {
            s.vis.got |= 1 << e.item;
            const c = Lv.items[e.item];
            burst(cx(c), cy(c), 14, c === Lv.eclat ? ['#ffd36e', '#7fd4ff', '#ffffff'] : ['#ffd36e', '#ffffff'], 120);
            if (s.vis.got === Lv.all) say(Lv.final ? 'L’éclat et les paillettes : file au traîneau !' : Lv.items.length ? 'La balise s’allume !' : null, null, 2.2);
            else if (c === Lv.eclat) say('L’éclat de l’Étoile ! Encore les paillettes, puis le traîneau.', null, 2.6);
        } else if (e.kind === 'tp') {
            ring(cx(e.c), cy(e.c), '#bfe9ff');
        } else if (e.kind === 'plouf') {
            burst(cx(e.c), cy(e.c), 22, ['#7fc8ff', '#d8f0ff', '#3a8fd6'], 150, -60);
            ring(cx(e.c), cy(e.c), '#d8f0ff');
        } else if (e.kind === 'sink') {
            s.vis.filled |= 1 << Lv.wetIdx[e.c];
            burst(cx(e.c), cy(e.c), 16, ['#7fc8ff', '#ffffff'], 120, -40);
            ring(cx(e.c), cy(e.c), '#ffffff');
        } else if (e.kind === 'knock') {
            const r = s.anim.r;
            burst((cx(r.st.p) + cx(r.push.from)) / 2, (cy(r.st.p) + cy(r.push.from)) / 2, 8, ['#ffffff', '#c4ecff'], 80);
        } else if (e.kind === 'snow') {
            burst(cx(e.c), cy(e.c) + lay.cs * 0.2, 10, ['#ffffff', '#e6f2fb'], 70, -30);
        }
    }

    function finishAnim() {
        const a = s.anim;
        if (!a) return;
        while (a.evI < a.ev.length) applyEvent(a.ev[a.evI++]);
        s.anim = null;
        const r = a.r;
        s.st = r.st;
        s.vis = { ...s.st };
        if (r.plouf) {
            s.ploufs++;
            s.dizzy = 0.9;
            say('Plouf ! Retour au départ.', null, 1.8);
        }
        if (r.win) {
            s.queued = null;
            win();
            return;
        }
        const Lv = L();
        if (!r.plouf && Lv.tile[s.st.p] === 7 && s.st.got !== Lv.all && !s.told.closed) {
            s.told.closed = true;
            say(Lv.final ? 'Le traîneau attend l’éclat et toutes les paillettes.' : 'La balise reste éteinte : il manque des paillettes.', null, 2.4);
        }
        s.dead = distOf(Lv, s.cur.sol, s.st) < 0;
        if (s.dead) s.queued = null;
        if (s.queued != null) {
            const d = s.queued;
            s.queued = null;
            tryMove(d);
        }
    }

    function undo() {
        if (s.phase !== 'play') return;
        finishAnim();
        if (s.phase !== 'play' || !s.undo.length) return;
        s.st = s.undo.pop();
        s.vis = { ...s.st };
        s.dead = distOf(L(), s.cur.sol, s.st) < 0;
        s.hint = null;
    }
    function restart() {
        if (s.phase !== 'play') return;
        finishAnim();
        if (s.phase !== 'play' || s.st.p === L().start && s.st.got === 0 && s.st.broken === 0 && s.st.filled === 0 && s.st.blocks.join() === L().blocks.join()) return;
        s.undo.push(s.st);
        s.st = initial(L());
        s.vis = { ...s.st };
        s.dead = false;
        s.hint = null;
    }
    function hint() {
        if (s.phase !== 'play' || s.anim) return;
        if (s.dead) {
            say(coarse ? 'Impasse : touche Annuler ou Recommencer.' : 'Impasse : annule (U) ou recommence (R) d’abord.', null, 2.4);
            return;
        }
        if (s.hint || s.hints <= 0) return;
        const d = bestDir(L(), s.cur.sol, s.st);
        if (d < 0) return;
        s.hints--;
        s.hintsUsed++;
        s.hint = { d, t: 0 };
    }

    // ---------------------------------------------------------------- effets
    function burst(x, y, n, colors, speed, up = -90) {
        for (let i = 0; i < n && s.fx.length < 160; i++) {
            const a = Math.random() * TAU;
            const v = speed * (0.35 + Math.random() * 0.65);
            s.fx.push({ k: 'p', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 + up * Math.random(), life: 0, max: 0.5 + Math.random() * 0.4, r: 1.5 + Math.random() * 2.5, color: colors[i % colors.length] });
        }
    }
    function ring(x, y, color) {
        s.fx.push({ k: 'r', x, y, life: 0, max: 0.5, color });
    }
    function say(str, who = null, dur = 2.5) {
        if (!str) return;
        s.toast = { text: str, who, t: 0, dur };
    }

    // ---------------------------------------------------------------- pilote automatique (robot de test)
    function autopilot(dt) {
        const a = s.auto;
        const P = a.p;
        if (s.phase === 'card') {
            a.wait = (a.wait ?? P.card) - dt;
            if (a.wait <= 0) {
                a.wait = null;
                closeCard();
            }
            return;
        }
        if (s.phase === 'loading') {
            if (a.sync) ensure(s.li);
            return;
        }
        if (s.phase !== 'play' || s.anim) return;
        if (a.level !== s.li) {
            a.level = s.li;
            const par = L().par;
            a.wait = P.base + P.sq * par * par;
            a.useHint = a.hintsLeft > 0 && s.li >= LEVELS.length - a.hintsLeft;
            return;
        }
        a.wait -= dt;
        if (a.wait > 0) return;
        a.wait = P.react;
        if (s.dead) {
            undo();
            a.wait = P.react + P.base * 0.5;
            return;
        }
        if (a.useHint && s.hints > 0 && !s.hint) {
            hint();
            a.hintsLeft--;
            a.useHint = false;
            a.wait = P.react;
            return;
        }
        let d = s.hint ? s.hint.d : bestDir(L(), s.cur.sol, s.st);
        if (d < 0) {
            restart();
            return;
        }
        if (!s.hint && a.rng.next() < P.err) {
            const others = [0, 1, 2, 3].filter((k) => k !== d && move(L(), s.st, k));
            if (others.length) {
                d = others[Math.floor(a.rng.next() * others.length)];
                a.wait = P.react + P.base * 0.4; // il se rend compte de l'erreur et réfléchit un peu
            }
        }
        tryMove(d);
    }

    // ---------------------------------------------------------------- boucle
    function update(dt) {
        s.t += dt;
        s.phaseT += dt;
        if (s.toast) {
            s.toast.t += dt;
            if (s.toast.t > s.toast.dur) s.toast = null;
        }
        for (let i = s.fx.length - 1; i >= 0; i--) {
            const f = s.fx[i];
            f.life += dt;
            if (f.k === 'p') {
                f.x += f.vx * dt;
                f.y += f.vy * dt;
                f.vy += 260 * dt;
            }
            if (f.life >= f.max) s.fx.splice(i, 1);
        }
        if (s.auto) autopilot(dt);
        if (s.phase === 'loading' && gen.levels[s.li]) loadLevel(s.li);
        else if (s.phase === 'play') {
            s.time += dt;
            s.levelT += dt;
            if (s.bump) {
                s.bump.t += dt;
                if (s.bump.t > BUMP_T) s.bump = null;
            }
            s.dizzy = Math.max(0, s.dizzy - dt);
            if (s.hint) s.hint.t += dt;
            if (s.anim) {
                const a = s.anim;
                a.t += dt;
                while (a.evI < a.ev.length && a.ev[a.evI].t <= a.t) applyEvent(a.ev[a.evI++]);
                if (a.t >= a.end) finishAnim();
            }
            if (!s.told.skip && !s.tranquil && s.levelT >= SKIP_AFTER) {
                s.told.skip = true;
                say('Bloqué ? Tu peux passer cette plaque (elle ne rapportera rien).', null, 3);
            }
        } else if (s.phase === 'clear') {
            s.joy = Math.max(0, s.joy - dt);
            if (s.phaseT > CLEAR_T) afterClear();
        } else if (s.phase === 'outro') {
            if (s.phaseT > 3.4) finish();
        }
    }

    // ---------------------------------------------------------------- dessin
    function penguinPose() {
        const Lv = L();
        const a = s.anim;
        let x = cx(s.st.p);
        let y = cy(s.st.p);
        let sc = 1;
        let alpha = 1;
        let rot = 0;
        let up = 0;
        let mood = 'normal';
        let facing = s.facing || 1;
        if (a && a.t < a.pEnd) {
            const sg = a.segs.find((g) => a.t < g.t1) || a.segs[a.segs.length - 1];
            const k = Math.min(1, Math.max(0, (a.t - sg.t0) / (sg.t1 - sg.t0)));
            if (sg.tp) {
                const c = k < 0.5 ? sg.a : sg.b;
                x = cx(c);
                y = cy(c);
                sc = k < 0.5 ? 1 - k * 2 : (k - 0.5) * 2;
            } else {
                const last = sg === a.segs[a.segs.length - 1];
                const e = last ? 1 - (1 - k) * (1 - k) : k;
                x = cx(sg.a) + (cx(sg.b) - cx(sg.a)) * e;
                y = cy(sg.a) + (cy(sg.b) - cy(sg.a)) * e;
            }
            up = 1;
            rot = DX[a.d] ? DX[a.d] * 1.05 : Math.sin(s.t * 30) * 0.08;
            facing = DX[a.d] || facing;
        } else if (a && a.r.plouf) {
            const c = a.r.path[a.r.path.length - 1].c;
            x = cx(c);
            y = cy(c);
            const k = Math.min(1, (a.t - a.pEnd) / SINK_T);
            sc = 1 - k * 0.7;
            alpha = 1 - k;
            mood = 'surprised';
            up = 1;
        } else if (a) {
            // le glaçon glisse : Flocon reste où il s'est arrêté
            x = cx(a.r.st.p);
            y = cy(a.r.st.p);
            mood = 'surprised';
        }
        if (s.bump) {
            const k = Math.sin((s.bump.t / BUMP_T) * Math.PI) * lay.cs * 0.1;
            x += DX[s.bump.d] * k;
            y += DY[s.bump.d] * k;
        }
        if (s.dizzy > 0) mood = 'dizzy';
        if (s.dead && !a) mood = 'surprised';
        if (s.phase === 'clear' || s.phase === 'outro') {
            mood = 'happy';
            up = Math.sin(s.t * 12) > 0 ? 1 : 0;
            y -= Math.abs(Math.sin(s.t * 8)) * lay.cs * 0.12;
        }
        const carry = Lv.final && Lv.eclat >= 0 && (s.vis.got >> Lv.itemIdx[Lv.eclat]) & 1;
        return { x, y, sc, alpha, rot, up, mood, facing, carry };
    }

    function drawPenguinAt(ctx, P, cs = lay.cs) {
        const h = cs * 1.12 * P.sc;
        if (h <= 0.5) return;
        ctx.globalAlpha = 0.25 * P.alpha;
        ctx.fillStyle = '#1e4a7a';
        ctx.beginPath();
        ctx.ellipse(P.x, P.y + cs * 0.3, cs * 0.3 * P.sc, cs * 0.1 * P.sc, 0, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = P.alpha;
        const img = peng[`${P.mood}${P.up}${P.facing < 0 ? -1 : 1}`];
        const w = (h * 112) / 124;
        ctx.save();
        ctx.translate(P.x, P.y + cs * 0.1);
        if (P.rot) ctx.rotate(P.rot);
        ctx.drawImage(img, -w / 2, -h * 0.62, w, h);
        ctx.restore();
        if (P.carry) {
            const bob = Math.sin(s.t * 5) * cs * 0.04;
            ctx.drawImage(haloGold, P.x - cs * 0.45, P.y - cs * 1.25 + bob, cs * 0.9, cs * 0.9);
            ctx.drawImage(shard, P.x - cs * 0.14, P.y - cs * 1.08 + bob, cs * 0.28, cs * 0.36);
        }
        ctx.globalAlpha = 1;
    }

    function blockPos(a) {
        // position du glaçon poussé pendant sa glissade
        if (!a || !a.bsegs) return null;
        const r = a.r.push;
        if (a.t < a.pEnd || !a.bsegs.length) return { x: cx(r.from), y: cy(r.from), sc: 1 };
        const sg = a.bsegs.find((g) => a.t < g.t1);
        if (!sg) {
            if (r.sunk) {
                const k = Math.min(1, (a.t - a.bsegs[a.bsegs.length - 1].t1) / 0.35);
                return { x: cx(r.to), y: cy(r.to) + k * lay.cs * 0.1, sc: 1 - k * 0.5, alpha: 1 - k };
            }
            return { x: cx(r.to), y: cy(r.to), sc: 1 };
        }
        const k = Math.min(1, Math.max(0, (a.t - sg.t0) / (sg.t1 - sg.t0)));
        return { x: cx(sg.a) + (cx(sg.b) - cx(sg.a)) * k, y: cy(sg.a) + (cy(sg.b) - cy(sg.a)) * k, sc: 1 };
    }

    function drawBlock(ctx, x, y, sc = 1, alpha = 1, size = lay.cs) {
        const cs = size * 0.92 * sc;
        ctx.globalAlpha = alpha * 0.9;
        ctx.drawImage(block, x - cs / 2, y - cs * 0.56, cs, (cs * 70) / 64);
        ctx.globalAlpha = 1;
    }

    function drawLevel(ctx) {
        const Lv = L();
        const cs = lay.cs;
        const key = `${s.li}|${cs}`;
        if (!board || board.key !== key) board = { key, ...paintBoard(Lv, s.vis.broken, s.vis.filled, cs) };
        else if (board.broken !== s.vis.broken || board.filled !== s.vis.filled) patchBoard(board, Lv, s.vis.broken, s.vis.filled, cs);
        ctx.drawImage(board.c, lay.bx, lay.by, lay.bw, lay.bh);
        // paillettes et éclat
        Lv.items.forEach((c, i) => {
            if ((s.vis.got >> i) & 1) return;
            const x = cx(c);
            const y = cy(c);
            const bob = Math.sin(s.t * 3 + i) * cs * 0.05;
            if (c === Lv.eclat) {
                const hs = cs * (1.5 + Math.sin(s.t * 4) * 0.1);
                ctx.drawImage(haloGold, x - hs / 2, y - hs / 2 + bob, hs, hs);
                ctx.drawImage(shard, x - cs * 0.28, y - cs * 0.46 + bob, cs * 0.56, cs * 0.72);
            } else {
                const hs = cs * 1.05;
                ctx.drawImage(haloGold, x - hs / 2, y - hs / 2 + bob, hs, hs);
                const ss = cs * (0.5 + Math.sin(s.t * 5 + i * 2) * 0.05);
                ctx.drawImage(sparkle, x - ss / 2, y - ss / 2 + bob, ss, ss);
            }
        });
        // objets debout, du haut vers le bas (les plus proches devant)
        const P = penguinPose();
        const things = [];
        const ex = Lv.exit;
        things.push({ y: cy(ex) + 0.1, draw: () => drawExit(ctx, ex) });
        const bp = blockPos(s.anim);
        s.vis.blocks.forEach((b) => things.push({ y: cy(b), draw: () => drawBlock(ctx, cx(b), cy(b)) }));
        if (bp) things.push({ y: bp.y, draw: () => drawBlock(ctx, bp.x, bp.y, bp.sc, bp.alpha ?? 1) });
        things.push({ y: P.y + 0.2, draw: () => drawPenguinAt(ctx, P) });
        things.sort((a, b) => a.y - b.y).forEach((o) => o.draw());
        // effets
        s.fx.forEach((f) => {
            const k = f.life / f.max;
            if (f.k === 'p') {
                ctx.globalAlpha = 1 - k;
                ctx.fillStyle = f.color;
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.r, 0, TAU);
                ctx.fill();
            } else {
                ctx.globalAlpha = (1 - k) * 0.8;
                ctx.strokeStyle = f.color;
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.ellipse(f.x, f.y, cs * (0.2 + k * 0.5), cs * (0.14 + k * 0.35), 0, 0, TAU);
                ctx.stroke();
            }
        });
        ctx.globalAlpha = 1;
        // indice, et sens du clic à la souris
        if (s.phase === 'play' && !s.anim) {
            if (s.hint) drawArrow(ctx, P.x, P.y, s.hint.d, '#ffd36e', 0.65 + 0.35 * Math.sin(s.hint.t * 8), 'Indice');
            else if (s.hoverDir != null && !coarse) drawArrow(ctx, P.x, P.y, s.hoverDir, '#ffffff', 0.35);
        }
    }

    function drawExit(ctx, c) {
        const Lv = L();
        const cs = lay.cs;
        const x = cx(c);
        const y = cy(c);
        const lit = s.vis.got === Lv.all;
        if (Lv.final) {
            if (lit) {
                const hs = cs * (1.6 + Math.sin(s.t * 4) * 0.12);
                ctx.drawImage(haloGold, x - hs / 2, y - hs / 2, hs, hs);
            }
            ctx.drawImage(sled, x - cs * 0.55, y - cs * 0.3, cs * 1.1, cs * 0.8);
            return;
        }
        if (lit) {
            const hs = cs * (1.7 + Math.sin(s.t * 4) * 0.12);
            ctx.drawImage(haloGold, x - hs / 2, y - cs * 0.95 - hs / 2, hs, hs);
        }
        ctx.drawImage(lit ? beaconOn : beaconOff, x - cs * 0.3, y - cs * 1.05, cs * 0.6, cs * 1.0);
    }

    function drawArrow(ctx, x, y, d, color, alpha, label) {
        const cs = lay.cs;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(x, y);
        ctx.rotate((d * Math.PI) / 2);
        ctx.fillStyle = color;
        ctx.strokeStyle = 'rgba(10,20,50,0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cs * 0.5, -cs * 0.1);
        ctx.lineTo(cs * 0.95, -cs * 0.1);
        ctx.lineTo(cs * 0.95, -cs * 0.26);
        ctx.lineTo(cs * 1.3, 0);
        ctx.lineTo(cs * 0.95, cs * 0.26);
        ctx.lineTo(cs * 0.95, cs * 0.1);
        ctx.lineTo(cs * 0.5, cs * 0.1);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
        ctx.restore();
        if (label) text(ctx, label, x + DX[d] * cs * 1.0, y + DY[d] * cs * 1.0 - cs * 0.42, { size: 12, weight: 800, align: 'center', color, shadow: true });
        ctx.globalAlpha = 1;
    }

    // ---------------------------------------------------------------- panneau (score, coups, boutons)
    function panelBox(ctx, x, y, w, h, r = 14) {
        roundRect(ctx, x, y, w, h, r);
        ctx.fillStyle = 'rgba(8,16,42,0.88)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();
    }
    function smallButton(ctx, b) {
        const hov = s.hover === b.id && !b.off;
        roundRect(ctx, b.x, b.y + 2, b.w, b.h, 11);
        ctx.fillStyle = b.off ? 'rgba(0,0,0,0.25)' : b.gold ? '#b9831a' : '#5c6f99';
        ctx.fill();
        roundRect(ctx, b.x, b.y + (hov ? 1 : 0), b.w, b.h, 11);
        ctx.fillStyle = b.off ? 'rgba(255,255,255,0.08)' : b.gold ? '#ffd36e' : '#eef4ff';
        ctx.fill();
        const col = b.off ? 'rgba(255,255,255,0.35)' : '#1b1d33';
        const fs0 = portrait ? 15 : 13;
        ctx.font = `800 ${fs0}px ${DISPLAY}`;
        const fs = Math.min(fs0, Math.floor((fs0 * (b.w - 10)) / ctx.measureText(b.label).width));
        text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + (b.sub ? -1 : 5) + (hov ? 1 : 0), { size: fs, weight: 800, align: 'center', color: col, font: DISPLAY });
        if (b.sub) text(ctx, b.sub, b.x + b.w / 2, b.y + b.h / 2 + 12 + (hov ? 1 : 0), { size: 10, weight: 700, align: 'center', color: b.off ? 'rgba(255,255,255,0.3)' : 'rgba(27,29,51,0.6)' });
    }
    function playButtons() {
        const hintLabel = s.tranquil ? 'Indice' : `Indice · ${s.hints}`;
        const skipSub = canSkip() ? (coarse ? '' : 'N') : `dans ${Math.ceil(SKIP_AFTER - s.levelT)} s`;
        return [
            { id: 'undo', label: 'Annuler', sub: coarse ? '' : 'U', off: !s.undo.length },
            { id: 'restart', label: 'Recommencer', sub: coarse ? '' : 'R' },
            { id: 'hint', label: hintLabel, sub: coarse ? '' : 'H', off: s.hints <= 0 || !!s.hint, gold: s.dead === false && s.hints > 0 && s.levelT > 25 && !s.hint },
            { id: 'skip', label: 'Passer', sub: skipSub, off: !canSkip() }
        ];
    }
    function progressDots(ctx, x, y, gap) {
        for (let i = 0; i < LEVELS.length; i++) {
            const r = s.recs[i];
            const dx = x + i * gap + (LEVELS[i].world - LEVELS[0].world) * gap * 0.45;
            let col = 'rgba(255,255,255,0.18)';
            if (r && r.skipped) col = '#ff8f8f';
            else if (r && r.moves <= r.par) col = '#ffd23f';
            else if (r) col = '#9fd8ff';
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(dx, y, i === s.li && s.phase !== 'results' ? 5 + Math.sin(s.t * 6) : 4, 0, TAU);
            ctx.fill();
            if (i === s.li && !r) {
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.5;
                ctx.stroke();
            }
        }
    }
    function itemsRow(ctx, x, y, size) {
        const Lv = L();
        if (!Lv.items.length) {
            if (!portrait) text(ctx, 'aucune', x, y + size * 0.35, { size: 13, weight: 700, color: 'rgba(255,255,255,0.6)' });
            return;
        }
        Lv.items.forEach((c, i) => {
            const got = (s.vis.got >> i) & 1;
            ctx.globalAlpha = got ? 1 : 0.28;
            const img = c === Lv.eclat ? shard : sparkle;
            const w = c === Lv.eclat ? size * 0.75 : size;
            ctx.drawImage(img, x + i * (size + 4), y - size / 2, w, size);
        });
        ctx.globalAlpha = 1;
    }

    function drawHud(ctx) {
        const Lv = L();
        const wd = WORLDS[Lv.world];
        const btns = playButtons();
        if (!portrait) {
            panelBox(ctx, 12, 12, 236, H - 24, 18);
            text(ctx, `Monde ${Lv.world + 1}`, 28, 38, { size: 12, weight: 800, color: '#ffd36e' });
            ctx.font = `800 20px ${DISPLAY}`;
            text(ctx, wd.name, 28, 62, { size: Math.min(20, Math.floor((20 * 206) / ctx.measureText(wd.name).width)), weight: 800, font: DISPLAY });
            text(ctx, `Plaque ${s.li + 1} / ${LEVELS.length}`, 28, 86, { size: 13, weight: 700, color: 'rgba(255,255,255,0.78)' });
            progressDots(ctx, 32, 104, 12.4);
            // coups et objectif
            roundRect(ctx, 24, 122, 212, 72, 12);
            ctx.fillStyle = 'rgba(255,255,255,0.06)';
            ctx.fill();
            text(ctx, 'Coups', 40, 144, { size: 12, weight: 700, color: 'rgba(255,255,255,0.7)' });
            text(ctx, String(s.moves), 40, 182, { size: 34, weight: 800, font: DISPLAY, color: s.moves > Lv.par ? '#ffb4a2' : '#ffffff' });
            text(ctx, 'Objectif', 220, 144, { size: 12, weight: 700, align: 'right', color: 'rgba(255,255,255,0.7)' });
            text(ctx, String(Lv.par), 220, 182, { size: 34, weight: 800, font: DISPLAY, align: 'right', color: '#ffd36e' });
            text(ctx, Lv.final ? 'Paillettes et éclat' : 'Paillettes', 28, 216, { size: 12, weight: 700, color: 'rgba(255,255,255,0.7)' });
            itemsRow(ctx, 28, 236, 22);
            text(ctx, 'Temps', 28, 270, { size: 12, weight: 700, color: 'rgba(255,255,255,0.7)' });
            text(ctx, clock(s.time), 28, 294, { size: 22, weight: 800, font: DISPLAY });
            text(ctx, s.tranquil ? 'Tranquille' : 'Score', 220, 270, { size: 12, weight: 700, align: 'right', color: 'rgba(255,255,255,0.7)' });
            text(ctx, s.tranquil ? '∞' : fmt(runningScore()), 220, 294, { size: 22, weight: 800, font: DISPLAY, align: 'right', color: '#ffd36e' });
            btns.forEach((b, i) => Object.assign(b, { x: 24 + (i % 2) * 108, y: 316 + Math.floor(i / 2) * 50, w: 102, h: 42 }));
            if (!coarse) text(ctx, 'Flèches ou ZQSD · clic : vers la case', 130, 426, { size: 11, weight: 600, align: 'center', color: 'rgba(255,255,255,0.5)' });
        } else {
            panelBox(ctx, 10, 10, W - 20, 124, 18);
            const title = `Monde ${Lv.world + 1} · ${wd.name}`;
            const iw = Lv.items.length * 24;
            ctx.font = `800 19px ${DISPLAY}`;
            text(ctx, title, 24, 38, { size: Math.min(19, Math.floor((19 * (W - 60 - iw)) / ctx.measureText(title).width)), weight: 800, font: DISPLAY });
            itemsRow(ctx, W - 22 - iw, 32, 20);
            progressDots(ctx, 30, 60, 25);
            text(ctx, `${s.li + 1} / ${LEVELS.length}`, W - 24, 65, { size: 15, weight: 800, align: 'right', color: '#ffd36e' });
            const cols = [
                ['Coups', String(s.moves), s.moves > Lv.par ? '#ffb4a2' : '#fff'],
                ['Objectif', String(Lv.par), '#ffd36e'],
                ['Temps', clock(s.time), '#fff'],
                [s.tranquil ? 'Tranquille' : 'Score', s.tranquil ? '∞' : fmt(runningScore()), '#ffd36e']
            ];
            cols.forEach(([lab, val, col], i) => {
                const x = 24 + i * ((W - 40) / 4);
                text(ctx, lab, x, 90, { size: 13, weight: 700, color: 'rgba(255,255,255,0.7)' });
                text(ctx, val, x, 121, { size: 27, weight: 800, font: DISPLAY, color: col });
            });
            const bw = (W - 20 - 3 * 8) / 4;
            btns.forEach((b, i) => Object.assign(b, { x: 10 + i * (bw + 8), y: H - 112, w: bw, h: 54 }));
            text(ctx, 'Glisse le doigt dans une direction, ou touche une case', W / 2, H - 28, { size: 15, weight: 700, align: 'center', color: 'rgba(255,255,255,0.62)' });
        }
        btns.forEach((b) => smallButton(ctx, b));
        return btns;
    }

    // bulle d'information : au-dessus du plateau (portrait), en bas de l'écran (paysage, sur le bord de la plaque)
    function drawToast(ctx) {
        if (!s.toast || s.phase !== 'play' || (s.dead && !s.anim)) return;
        const T = s.toast;
        const k = Math.min(1, T.t / 0.2, (T.dur - T.t) / 0.3);
        ctx.globalAlpha = Math.max(0, k);
        const str = T.who ? `${T.who} : ${T.text}` : T.text;
        const fs = portrait ? 16 : 14;
        ctx.font = `700 ${fs}px ${DISPLAY}`;
        const tw = Math.min(portrait ? W - 24 : lay.area.w - 10, ctx.measureText(str).width + 32);
        const x = portrait ? W / 2 : lay.area.x + lay.area.w / 2;
        const y = portrait ? Math.max(142, lay.by - 46) : H - 40;
        roundRect(ctx, x - tw / 2, y, tw, portrait ? 36 : 32, 12);
        ctx.fillStyle = 'rgba(8,16,42,0.9)';
        ctx.fill();
        text(ctx, str, x, y + (portrait ? 24 : 21), { size: Math.min(fs, Math.floor((fs * (tw - 24)) / Math.max(1, ctx.measureText(str).width))), weight: 700, align: 'center', font: DISPLAY });
        ctx.globalAlpha = 1;
    }

    function drawDead(ctx) {
        if (!s.dead || s.anim || s.phase !== 'play') return;
        const x = portrait ? W / 2 : lay.area.x + lay.area.w / 2;
        const y = portrait ? lay.by + lay.bh + 6 : H - 40;
        const msg = coarse ? 'Impasse ! Touche Annuler ou Recommencer.' : 'Impasse : plus aucun chemin. Annule (U) ou recommence (R).';
        const fs = portrait ? 16 : 14;
        ctx.font = `800 ${fs}px ${DISPLAY}`;
        const tw = Math.min(W - 24, ctx.measureText(msg).width + 32);
        roundRect(ctx, x - tw / 2, y, tw, fs + 20, 12);
        ctx.fillStyle = 'rgba(160,40,50,0.92)';
        ctx.fill();
        text(ctx, msg, x, y + fs + 6, { size: fs, weight: 800, align: 'center', font: DISPLAY });
    }

    function drawClear(ctx) {
        const c = s.clear;
        const k = Math.min(1, s.phaseT / 0.25);
        const x = portrait ? W / 2 : lay.area.x + lay.area.w / 2;
        const y = portrait ? lay.by + lay.bh / 2 - 60 : H / 2 - 60;
        ctx.globalAlpha = k;
        roundRect(ctx, x - 170, y, 340, 112, 20);
        ctx.fillStyle = 'rgba(8,16,42,0.92)';
        ctx.fill();
        const title = c.rec.skipped ? 'Plaque passée' : c.perfect ? 'Parfait !' : 'Plaque traversée';
        text(ctx, title, x, y + 40, { size: 28, weight: 800, font: DISPLAY, align: 'center', color: c.perfect ? '#ffd23f' : '#ffffff' });
        text(ctx, c.rec.skipped ? 'Pas de points, mais on continue !' : `${c.rec.moves} coup${c.rec.moves > 1 ? 's' : ''} · objectif ${c.rec.par}`, x, y + 68, { size: 15, weight: 700, align: 'center', color: 'rgba(255,255,255,0.85)' });
        if (!s.tranquil && !c.rec.skipped) text(ctx, `+ ${c.pts} points`, x, y + 94, { size: 16, weight: 800, align: 'center', color: '#7be0a3' });
        ctx.globalAlpha = 1;
    }

    // ---------------------------------------------------------------- la démonstration des cartes
    const demos = {};
    function demoFor(w) {
        if (demos[w]) return demos[w];
        const DL = parse(DEMOS[w].rows);
        let st = initial(DL);
        const steps = [];
        let t = 0.7;
        DEMOS[w].moves.forEach((m) => {
            const r = move(DL, st, m);
            if (!r) return;
            const segs = [];
            let tt = t;
            for (let i = 1; i < r.path.length; i++) {
                const tp = !!r.path[i].tp;
                const dur = tp ? 0.5 : 0.12;
                segs.push({ a: r.path[i - 1].c, b: r.path[i].c, t0: tt, t1: tt + dur, tp });
                tt += dur;
            }
            const pEnd = tt;
            const bsegs = [];
            if (r.push) {
                r.push.path.slice(1).forEach((pp, i) => {
                    bsegs.push({ a: r.push.path[i].c, b: pp.c, t0: tt, t1: tt + 0.14 });
                    tt += 0.14;
                });
                if (r.push.sunk) tt += 0.35;
            }
            if (r.plouf) tt += 0.6;
            steps.push({ from: st, r, segs, bsegs, t0: t, pEnd, t1: tt, d: m });
            st = r.plouf ? initial(DL) : r.st;
            t = tt + 0.8;
        });
        demos[w] = { L: DL, steps, period: t + 0.8, boards: {} };
        return demos[w];
    }
    function drawDemo(ctx, w, x, y, cs) {
        const D = demoFor(w);
        const DL = D.L;
        const t = s.phaseT % D.period;
        const step = [...D.steps].reverse().find((g) => t >= g.t0);
        let st = initial(DL);
        let got = 0;
        let broken = 0;
        let filled = 0;
        let blocks = DL.blocks;
        let P = null;
        let moving = null;
        const pos = (c) => [x + Math.round(cs * 0.32) + ((c % DL.w) + 0.5) * cs, y + Math.round(cs * 0.32) + (Math.floor(c / DL.w) + 0.5) * cs];
        if (step && t >= step.t1) {
            st = step.r.plouf ? initial(DL) : step.r.st;
            ({ got, broken, filled, blocks } = st);
        } else if (step) {
            const r = step.r;
            ({ got, broken, filled } = step.from);
            const k = step.segs.filter((g) => t >= g.t1).length;
            r.got.forEach((g) => g.i <= k && (got |= 1 << g.item));
            r.cracks.forEach((c) => c.i < k && (broken |= 1 << DL.thinIdx[c.c]));
            blocks = r.push ? step.from.blocks.filter((b) => b !== r.push.from) : step.from.blocks;
            const facing = DX[step.d] || 1;
            if (t < step.pEnd) {
                const g = step.segs.find((sg) => t < sg.t1);
                const e = Math.min(1, (t - g.t0) / (g.t1 - g.t0));
                const [ax, ay] = pos(g.a);
                const [bx, by] = pos(g.b);
                P = g.tp
                    ? { x: e < 0.5 ? ax : bx, y: e < 0.5 ? ay : by, sc: e < 0.5 ? 1 - e * 2 : e * 2 - 1, alpha: 1, rot: 0, up: 1, mood: 'normal', facing }
                    : { x: ax + (bx - ax) * e, y: ay + (by - ay) * e, sc: 1, alpha: 1, rot: DX[step.d] * 1.05, up: 1, mood: 'normal', facing };
            } else {
                const [px, py] = pos(r.plouf ? r.path[r.path.length - 1].c : r.st.p);
                const kk = r.plouf ? Math.min(1, (t - step.pEnd) / 0.6) : 0;
                P = { x: px, y: py, sc: 1 - kk * 0.7, alpha: 1 - kk, rot: 0, up: r.plouf ? 1 : 0, mood: 'surprised', facing };
            }
            if (r.push) {
                r.push.cracks.forEach((c) => t >= (step.bsegs[c.i] || step.bsegs[0]).t0 && (broken |= 1 << DL.thinIdx[c.c]));
                const g = step.bsegs.find((sg) => t < sg.t1);
                if (t < step.pEnd || !step.bsegs.length) moving = { c: r.push.from };
                else if (g) {
                    const e = (t - g.t0) / (g.t1 - g.t0);
                    const [ax, ay] = pos(g.a);
                    const [bx, by] = pos(g.b);
                    moving = { x: ax + (bx - ax) * e, y: ay + (by - ay) * e };
                } else if (r.push.sunk) {
                    filled |= 1 << DL.wetIdx[r.push.to];
                    moving = { c: r.push.to, sink: Math.min(1, (t - step.bsegs[step.bsegs.length - 1].t1) / 0.35) };
                } else moving = { c: r.push.to };
            }
        }
        const key = `${broken}|${filled}|${cs}`;
        if (!D.boards[key]) D.boards[key] = paintBoard(DL, broken, filled, cs);
        const B = D.boards[key];
        ctx.drawImage(B.c, x, y, B.c.w, B.c.h);
        DL.items.forEach((c, i) => {
            if ((got >> i) & 1) return;
            const [ix, iy] = pos(c);
            ctx.drawImage(haloGold, ix - cs * 0.55, iy - cs * 0.55, cs * 1.1, cs * 1.1);
            if (c === DL.eclat) ctx.drawImage(shard, ix - cs * 0.28, iy - cs * 0.46, cs * 0.56, cs * 0.72);
            else ctx.drawImage(sparkle, ix - cs * 0.25, iy - cs * 0.25, cs * 0.5, cs * 0.5);
        });
        if (DL.exit !== DL.start || DL.final) {
            const [ex, ey] = pos(DL.exit);
            if (DL.final) ctx.drawImage(sled, ex - cs * 0.55, ey - cs * 0.3, cs * 1.1, cs * 0.8);
            else ctx.drawImage(got === DL.all ? beaconOn : beaconOff, ex - cs * 0.3, ey - cs * 1.05, cs * 0.6, cs);
        }
        blocks.forEach((b) => {
            const [bx, by] = pos(b);
            drawBlock(ctx, bx, by, 1, 1, cs);
        });
        if (moving) {
            const [mx, my] = moving.c != null ? pos(moving.c) : [moving.x, moving.y];
            const k = moving.sink || 0;
            drawBlock(ctx, mx, my + k * cs * 0.1, 1 - k * 0.5, 1 - k, cs);
        }
        if (!P) {
            const [px, py] = pos(st.p);
            P = { x: px, y: py, sc: 1, alpha: 1, rot: 0, up: 0, mood: step && step.r.win && t >= step.t1 ? 'happy' : 'normal', facing: 1 };
        }
        P.carry = DL.final && (got >> DL.itemIdx[DL.eclat]) & 1;
        drawPenguinAt(ctx, P, cs);
        return B.c;
    }

    // texte sur plusieurs lignes (renvoie le nombre de lignes)
    function wrap(ctx, str, x, y, maxW, lh, opts) {
        ctx.font = `${opts.weight || 600} ${opts.size || 15}px ${opts.font || '"DM Sans", system-ui, sans-serif'}`;
        const rows = [];
        let row = '';
        str.split(' ').forEach((wrd) => {
            const t2 = row ? `${row} ${wrd}` : wrd;
            if (ctx.measureText(t2).width > maxW && row) {
                rows.push(row);
                row = wrd;
            } else row = t2;
        });
        rows.push(row);
        const y0 = opts.middle ? y - ((rows.length - 1) * lh) / 2 : y;
        rows.forEach((r, j) => text(ctx, r, x, y0 + j * lh, opts));
        return rows.length;
    }

    function drawCard(ctx) {
        ctx.drawImage(sea, 0, 0, W, H);
        const w = s.cardWorld;
        const wd = WORLDS[w];
        const C = CARDS[w];
        const pw = portrait ? W - 24 : 740;
        const ph = portrait ? 700 : 440;
        const px = (W - pw) / 2;
        const k = Math.min(1, s.phaseT / 0.3);
        const top = (H - ph) / 2 + (1 - k) * 20;
        ctx.globalAlpha = k;
        panelBox(ctx, px, top, pw, ph, 24);
        ctx.fillStyle = 'rgba(8,16,42,0.6)';
        ctx.fill();
        text(ctx, w === WORLDS.length - 1 ? 'Le grand final' : `Monde ${w + 1} sur ${WORLDS.length}`, W / 2, top + 36, { size: portrait ? 16 : 14, weight: 800, align: 'center', color: '#ffd36e' });
        text(ctx, wd.name, W / 2, top + 74, { size: portrait ? 32 : 34, weight: 800, align: 'center', font: DISPLAY });
        const n = LEVELS.filter((l) => l.world === w).length;
        text(ctx, n > 1 ? `${n} plaques` : 'Une seule plaque, la plus grande', W / 2, top + 98, { size: portrait ? 15 : 13, weight: 600, align: 'center', color: 'rgba(255,255,255,0.65)' });
        const fs = portrait ? 18 : 15;
        const colW = portrait ? pw - 100 : 330;
        const lh = portrait ? (C.lines.length > 2 ? 60 : 72) : C.lines.length > 2 ? 48 : 70;
        const y0 = top + (portrait ? 124 : 118);
        C.lines.forEach(([t, line], i) => {
            const y = y0 + i * lh;
            const ix = px + 24;
            const is = 40;
            ctx.drawImage(icon(t), ix, y, is, is);
            if (t === 'item') ctx.drawImage(sparkle, ix + 8, y + 8, 24, 24);
            if (t === 'eclat') ctx.drawImage(shard, ix + 10, y + 4, 20, 26);
            if (t === 'block') ctx.drawImage(block, ix + 4, y + 2, 32, 35);
            if (t === 'sled') ctx.drawImage(sled, ix + 1, y + 8, 38, 28);
            wrap(ctx, line, ix + is + 14, y + 25, colW, fs + 4, { size: fs, weight: 600, color: 'rgba(255,255,255,0.92)', middle: true });
        });
        // la démonstration : à droite (paysage) ou sous les règles (portrait)
        const DL = demoFor(w).L;
        const dcs = portrait ? Math.min(52, Math.floor((pw - 48) / (DL.w + 0.64))) : Math.min(40, Math.floor(300 / (DL.w + 0.64)));
        const dw = DL.w * dcs + 2 * Math.round(dcs * 0.32);
        const dh = DL.h * dcs + 2 * Math.round(dcs * 0.32) + Math.round(dcs * 0.22);
        const dx = portrait ? (W - dw) / 2 : px + pw - 26 - dw;
        const dyBox = portrait ? y0 + C.lines.length * lh + 18 : y0 + 8;
        const dy = portrait ? dyBox + 26 : dyBox + 26 + Math.max(0, (150 - dh) / 2);
        text(ctx, 'En vrai :', dx, dyBox + 14, { size: portrait ? 14 : 12, weight: 800, color: '#bfe3ff' });
        drawDemo(ctx, w, dx, dy, dcs);
        const my = top + ph - (portrait ? 136 : 104);
        const nl = wrap(ctx, `« ${C.mamie} »`, W / 2, my, pw - 50, fs + 4, { size: fs - 1, weight: 600, align: 'center', color: '#bfe3ff' });
        text(ctx, '— Mamie Banquise', W / 2, my + nl * (fs + 4) + 2, { size: portrait ? 14 : 12, weight: 700, align: 'center', color: 'rgba(255,255,255,0.55)' });
        const btn = { id: 'go', label: 'C’est parti !', primary: true, x: W / 2 - 80, y: top + ph - 58, w: 160, h: 42 };
        drawButton(ctx, btn, s.hover === 'go');
        ctx.globalAlpha = 1;
        return [btn];
    }

    // l'écran titre : Flocon fait des allers-retours sur une petite plaque
    let titleBoard = null;
    function drawTitle(ctx) {
        ctx.drawImage(sea, 0, 0, W, H);
        const cs = portrait ? 52 : 34;
        if (!titleBoard) {
            const TL = { w: 7, h: 3, n: 21, tile: new Uint8Array(21), aux: new Int16Array(21).fill(-1), start: -1, final: true, thinIdx: [], wetIdx: [], holeColor: { 15: 0 } };
            TL.tile[0] = 1;
            TL.tile[13] = 2;
            TL.tile[20] = 1;
            TL.tile[15] = 6;
            TL.tile[3] = 4;
            TL.thinIdx = new Int8Array(21).fill(-1);
            TL.thinIdx[3] = 0;
            TL.wetIdx = new Int8Array(21).fill(-1);
            TL.wetIdx[3] = 0;
            titleBoard = paintBoard(TL, 0, 0, cs);
        }
        const bw = titleBoard.c.w;
        const bh = titleBoard.c.h;
        const bx = (W - bw) / 2;
        const by = portrait ? 330 : 150;
        ctx.drawImage(titleBoard.c, bx, by, bw, bh);
        const gx = bx + titleBoard.m;
        const gy = by + titleBoard.m;
        // aller-retour sur la ligne du milieu
        const per = 3.2;
        const ph = (s.t % per) / per;
        const go = ph < 0.5;
        const k = go ? ph * 2 : (ph - 0.5) * 2;
        const e = Math.min(1, k * 2.2);
        const col = go ? 1 + e * 5 : 6 - e * 5;
        const moving = e < 1;
        ctx.drawImage(haloGold, gx + 3.5 * cs - cs * 0.5, gy + 1.5 * cs - cs * 0.5, cs, cs);
        ctx.drawImage(sparkle, gx + 3.5 * cs - cs * 0.25, gy + 1.5 * cs - cs * 0.25 + Math.sin(s.t * 3) * 2, cs * 0.5, cs * 0.5);
        const img = peng[`${moving ? 'normal' : 'happy'}${moving ? 1 : 0}${go ? 1 : -1}`];
        const h = cs * 1.12;
        ctx.save();
        ctx.translate(gx + (col + 0.5) * cs, gy + 1.6 * cs);
        if (moving) ctx.rotate((go ? 1 : -1) * 1.05);
        ctx.drawImage(img, -(h * 112) / 124 / 2, -h * 0.62, (h * 112) / 124, h);
        ctx.restore();

        const ty = portrait ? 84 : 50;
        text(ctx, 'LA GRANDE', W / 2, ty, { size: portrait ? 28 : 22, weight: 800, font: DISPLAY, align: 'center', color: '#bfe3ff' });
        text(ctx, 'GLISSADE', W / 2, ty + (portrait ? 64 : 54), { size: portrait ? 68 : 58, weight: 800, font: DISPLAY, align: 'center', shadow: true });
        text(ctx, 'Les éclats de l’Étoile · la banquise', W / 2, ty + (portrait ? 96 : 80), { size: portrait ? 17 : 14, weight: 700, align: 'center', color: '#ffd36e' });
        const rules = portrait
            ? ['Un éclat de l’Étoile est tombé', 'au cœur de la banquise. Flocon glisse', 'jusqu’au prochain obstacle : paillettes,', 'puis balise, en un minimum de coups.']
            : ['Un éclat de l’Étoile est tombé au cœur de la banquise. Flocon glisse jusqu’au prochain', 'obstacle : les paillettes, puis la balise. 13 plaques, 5 mondes, le moins de coups possible.'];
        rules.forEach((l, i) => text(ctx, l, W / 2, (portrait ? 222 : 312) + i * (portrait ? 24 : 19), { size: portrait ? 18 : 14, weight: 600, align: 'center', color: 'rgba(255,255,255,0.86)' }));
        const yb = portrait ? 560 : 350;
        const btns = [
            { id: 'play', label: 'Jouer', primary: true, x: W / 2 - 160, y: yb, w: 150, h: 42 },
            { id: 'tranquil', label: 'Mode tranquille', x: W / 2 + 10, y: yb, w: 150, h: 42 }
        ];
        // une seule partie officielle (20/12) : pas d'entraînement sur les plaques du jour avant de l'avoir jouée
        if (!officielJoue()) { btns.pop(); btns[0].x = W / 2 - 75; }
        btns.forEach((b) => drawButton(ctx, b, s.hover === b.id));
        const dd = day.split('-').reverse().slice(0, 2).join('/');
        if (portrait) {
            text(ctx, `Banquise du ${dd} : les mêmes plaques`, W / 2, yb + 76, { size: 15, weight: 600, align: 'center', color: 'rgba(255,255,255,0.75)' });
            text(ctx, 'pour tout le monde aujourd’hui.', W / 2, yb + 96, { size: 15, weight: 600, align: 'center', color: 'rgba(255,255,255,0.75)' });
        } else text(ctx, `Banquise du ${dd} : les mêmes plaques pour tout le monde aujourd’hui.`, W / 2, yb + 64, { size: 13, weight: 600, align: 'center', color: 'rgba(255,255,255,0.75)' });
        const q = loadQuest();
        if (q.done[ID]?.score) text(ctx, `Ton meilleur score : ${fmt(q.done[ID].score)}`, W / 2, yb + (portrait ? 124 : 84), { size: portrait ? 15 : 13, weight: 700, align: 'center', color: '#7be0a3' });
        if (gen.idx < LEVELS.length) text(ctx, `Préparation des plaques… ${gen.idx} / ${LEVELS.length}`, portrait ? W / 2 : W - 12, H - 8, { size: 11, weight: 600, align: portrait ? 'center' : 'right', color: 'rgba(255,255,255,0.4)' });
        return btns;
    }

    function drawOutro(ctx) {
        const k = Math.min(1, s.phaseT / 0.4);
        ctx.fillStyle = `rgba(6,10,26,${0.4 * k})`;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = k;
        const pw = portrait ? W - 40 : 470;
        const x = portrait ? W / 2 : lay.area.x + lay.area.w / 2;
        const y = portrait ? lay.by + lay.bh / 2 - 70 : H / 2 - 70;
        panelBox(ctx, x - pw / 2, y, pw, 130, 22);
        ctx.drawImage(haloGold, x - 40, y - 40, 80, 80);
        ctx.drawImage(shard, x - 13, y - 22, 26, 34);
        text(ctx, 'L’éclat est rapporté !', x, y + 50, { size: portrait ? 30 : 32, weight: 800, font: DISPLAY, align: 'center', color: '#ffd23f' });
        wrap(ctx, '« Bravo, mon grand ! Un éclat de plus pour l’Étoile. »', x, y + 82, pw - 40, 19, { size: 15, weight: 600, align: 'center', color: '#bfe3ff' });
        text(ctx, '— Mamie Banquise', x, y + 116, { size: 12, weight: 700, align: 'center', color: 'rgba(255,255,255,0.6)' });
        ctx.globalAlpha = 1;
    }

    function render(ctx) {
        pump(s.phase === 'play' ? 3 : 8);
        if (s.phase === 'title') {
            s.buttons = drawTitle(ctx);
            return;
        }
        if (s.phase === 'card') {
            s.buttons = drawCard(ctx);
            return;
        }
        if (s.phase === 'loading' || !s.cur) {
            ctx.drawImage(sea, 0, 0, W, H);
            text(ctx, 'La banquise se prépare…', W / 2, H / 2, { size: 20, weight: 800, align: 'center', font: DISPLAY });
            s.buttons = [];
            return;
        }
        ctx.drawImage(sea, 0, 0, W, H);
        drawLevel(ctx);
        const btns = drawHud(ctx);
        s.buttons = s.phase === 'play' ? btns.filter((b) => !b.off) : [];
        drawDead(ctx);
        drawToast(ctx);
        if (s.phase === 'clear') drawClear(ctx);
        if (s.phase === 'outro') drawOutro(ctx);
        if (s.phase === 'results' && s.results) s.buttons = drawResults(ctx, W, H, s.results, s.phaseT, s.hover);
    }

    // ---------------------------------------------------------------- commandes
    function press(id) {
        if (id === 'play') start(false);
        else if (id === 'tranquil' && officielJoue()) start(true);
        else if (id === 'go') closeCard();
        else if (id === 'undo') undo();
        else if (id === 'restart') restart();
        else if (id === 'hint') hint();
        else if (id === 'skip') skip();
        else if (id === 'replay') {
            s.phase = 'title';
            s.phaseT = 0;
        } else if (id === 'exit') {
            if (props.onExit) props.onExit();
            else {
                s.phase = 'title';
                s.phaseT = 0;
            }
        }
    }
    // direction d'un point du plateau par rapport à Flocon (clic ou toucher d'une case)
    function dirTo(x, y) {
        if (!s.cur || !lay) return null;
        const px = cx(s.st.p);
        const py = cy(s.st.p);
        const dx = x - px;
        const dy = y - py;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < lay.cs * 0.45) return null;
        if (x < lay.bx - 20 || x > lay.bx + lay.bw + 20 || y < lay.by - 20 || y > lay.by + lay.bh + 20) return null;
        return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3;
    }

    const game = {
        update,
        render,
        canPause: () => s.phase === 'play',
        blur() {
            s.swipe = {};
        },
        keyDown(code, repeat) {
            if (s.phase === 'title' || s.phase === 'card' || s.phase === 'results') {
                if ((code === 'Enter' || code === 'Space') && !repeat) {
                    const primary = (s.buttons || []).find((b) => b.primary);
                    if (primary && (s.phase !== 'results' || s.phaseT > 1)) press(primary.id);
                }
                return;
            }
            if (s.phase === 'clear' && (code === 'Enter' || code === 'Space') && s.phaseT > 0.4) {
                afterClear();
                return;
            }
            if (s.phase !== 'play') return;
            if (code in KEYS) {
                if (!repeat) tryMove(KEYS[code]);
                return;
            }
            if (repeat) return;
            if (code === 'KeyU' || code === 'Backspace') undo();
            else if (code === 'KeyR') restart();
            else if (code === 'KeyH' || code === 'KeyI') hint();
            else if (code === 'KeyN') skip();
        },
        keyUp() {},
        pointerDown(x, y, id) {
            const b = hitButton(s.buttons, x, y);
            if (b) {
                if (s.phase !== 'results' || s.phaseT > 0.8) press(b.id);
                return;
            }
            if (s.phase === 'clear' && s.phaseT > 0.4) {
                afterClear();
                return;
            }
            if (s.phase === 'play') s.swipe[id] = { x, y, done: false };
        },
        pointerMove(x, y, id) {
            const sw = s.swipe[id];
            if (sw && !sw.done && s.phase === 'play') {
                const dx = x - sw.x;
                const dy = y - sw.y;
                if (Math.hypot(dx, dy) > (portrait ? 26 : 22)) {
                    sw.done = true;
                    tryMove(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3);
                }
                return;
            }
            const b = hitButton(s.buttons, x, y);
            s.hover = b ? b.id : null;
            s.hoverDir = s.phase === 'play' && !b ? dirTo(x, y) : null;
        },
        pointerUp(x, y, id) {
            const sw = s.swipe[id];
            delete s.swipe[id];
            if (!sw || sw.done || s.phase !== 'play') return;
            // un simple clic (ou toucher) : vers la case visée
            const d = dirTo(x, y);
            if (d != null) tryMove(d);
        }
    };

    // ---------------------------------------------------------------- console de test
    function bot(opts = {}) {
        const p = { ...PROFILES[opts.profile || 'bon'], ...opts };
        s.auto = { p, rng: makeRng(opts.seed ?? 7), sync: !opts.live, level: -1, wait: null, hintsLeft: p.hints || 0 };
        start(!!opts.tranquil);
        if (opts.live) return 'Le robot joue (banquise.s.auto = null pour l’arrêter).';
        let sim = 0;
        const STEP = 1 / 120;
        while (s.phase !== 'results' && sim < 1800) {
            update(STEP);
            sim += STEP;
        }
        s.auto = null;
        const R = s.results;
        return R ? { ...R.summary, grade: R.grade, realTime: Math.round(sim), rows: R.rows.map((r) => r.join(' : ')), levels: s.recs.map((r, i) => `${i + 1}: ${r.skipped ? 'passée' : `${r.moves}/${r.par}`} ${r.time.toFixed(1)}s`) } : { error: 'partie non finie', phase: s.phase, li: s.li };
    }

    if (__TEST_MODE__) {
        window.banquise = {
            s,
            get L() {
                return s.cur && s.cur.L;
            },
            get day() {
                return day;
            },
            gen: () => ({ day: gen.day, prêtes: gen.idx, ms: Math.round(gen.ms), essais: gen.levels.map((g) => g && g.L.tries), exactes: gen.levels.map((g) => g && g.L.exact) }),
            start: (tranquil = false) => start(tranquil),
            // aller directement à la plaque i (0 à 12)
            level: (i) => {
                start(false);
                ensure(i);
                loadLevel(i);
            },
            // le solveur : la plaque i (par défaut celle en cours)
            solve: (i = s.li) => {
                ensure(i);
                const { L: Lv, sol } = gen.levels[i];
                const so = solution(Lv, sol);
                return { par: sol.par, états: sol.N, impasses: sol.dead, solution: so.dirs.map((d) => DIR_NAMES[d]).join(' '), utilise: so.use, essais: Lv.tries, exacte: Lv.exact };
            },
            ascii: (i = s.li) => {
                ensure(i);
                return ascii(gen.levels[i].L, i === s.li && s.st ? s.st : undefined);
            },
            // où est Flocon dans le repère du jeu (tests de la souris et du doigt)
            pos: () => (s.cur && lay ? { x: cx(s.st.p), y: cy(s.st.p), cs: lay.cs, W, H } : null),
            // les coups optimaux qui restent depuis l'état en cours
            path: () => (s.cur ? solution(s.cur.L, s.cur.sol, s.st).dirs.map((d) => DIR_NAMES[d]) : []),
            move: (d) => tryMove(typeof d === 'string' ? DIR_NAMES.indexOf(d) : d),
            undo,
            restart,
            hint,
            skip: () => {
                s.levelT = Math.max(s.levelT, SKIP_AFTER);
                skip();
            },
            finish,
            step: (n = 1) => {
                for (let i = 0; i < n; i++) update(1 / 120);
            },
            // le robot : joue une partie entière (profil 'expert', 'bon' ou 'moyen' ; { live: true } pour le regarder jouer)
            bot,
            // une autre banquise (une autre date) pour comparer
            newDay: (d) => {
                day = d;
                gen = { day: d, levels: [], idx: 0, it: null, ms: 0 };
                s.phase = 'title';
                return d;
            },
            generate,
            // le moteur, pour les tests : impasses, coups possibles…
            engine: { move, distOf, bestDir, solution, initial },
            game
        };
    }
    return game;
}

// les parties officielles de la porte sont-elles toutes jouées (ou commencées) dans ce navigateur ?
// (porte 21 : 1 partie le matin du 21/12, puis 2 à la demande du commanditaire ; le mode tranquille n'arrive qu'après)
const officielJoue = () => { try { return ((loadQuest().tries || {}).slide || []).length >= (doorByGame('slide')?.tries || 1); } catch (e) { return true; } };

export default function BanquiseGame({ onScore, onStart, now, onExit }) {
    // Date figée à l'ouverture : l'horloge du site avance chaque minute, la partie ne doit pas redémarrer
    const [start] = useState(() => now || new Date());
    // téléphone en portrait : une image en hauteur (le plateau en grand, les boutons en bas)
    const [dims] = useState(() => (typeof window !== 'undefined' && window.innerHeight > window.innerWidth * 1.1 ? [480, 800] : [800, 450]));
    const exitRef = useRef(onExit);
    exitRef.current = onExit;
    const create = useCallback((api) => createBanquise(api, { now: start, onExit: () => exitRef.current && exitRef.current() }), [start]);
    return <GameCanvas pausable fixedStep width={dims[0]} height={dims[1]} create={create} onScore={onScore} onStart={onStart} label="La Grande Glissade" />;
}
