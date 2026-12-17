import { useCallback, useRef, useState } from 'react';
import GameCanvas from '../GameCanvas';
import { DISPLAY, TAU, drawFlakes, makeFlakes, roundRect, text, updateFlakes } from '../draw';
import { getBest } from '../scores';
import { dailyRng, scoreCode } from '../../december/seed';
import { drawButton, drawResults, gradeFor, hitButton } from '../../december/results';
import { firstTryOfDay, passCode } from '../../december/quest';
import { doorByGame } from '../../december/calendar';
import {
    DIR_NAMES, GRADES, HOLE, ID, MANCHES, N, PTS, REFREEZE, SEA, SLOW, THIN, WATER,
    ascii, createWorld, cx, cy, go, lengthOf, nextManche, scoreOf, startManche, timeLeft, turn, update as stepWorld
} from './engine';
import { PROFILES, botDecide, makeBot, simulate } from './bot';
import { VARIANTS, makeBoard, makeCast, makeChoc, makeCrack, makeFish, makeGate, makeGold, makeHalo, makeSky, makeTileIcon, makeWater } from './art';

/* global __TEST_MODE__ */

// « La Farandole de Flocon » (`farandole`) : mini-jeu de décembre façon « Snake », 2 à 4 minutes.
// Flocon mène une farandole de manchots sur la banquise : la file avance toute seule, on choisit où elle tourne
// (flèches, ZQSD ; sur téléphone : glisser le doigt ou la croix). Chaque chose ramassée ajoute un manchot au bout ;
// au moindre choc (obstacle, eau, la file elle-même), la partie s'arrête. 4 manches de plus en plus serrées :
// objectif de longueur, puis l'arche de glace s'ouvre ; chrono par manche. Glace fine, trous de pêche,
// éclats dorés, chocolat chaud. Règles, arènes du jour et score : engine.js ; robot : bot.js ; dessins : art.js.

const KEYS = { ArrowRight: 0, KeyD: 0, ArrowDown: 1, KeyS: 1, ArrowLeft: 2, KeyA: 2, ArrowUp: 3, KeyW: 3 };
const READY_T = 2.4; // compte à rebours avant le départ (une flèche part tout de suite)
const EXIT_SPEED = 14; // cases par seconde quand la farandole passe l'arche
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const nf = (n) => Math.round(n).toLocaleString('fr-FR');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const plural = (n, a, b = `${a}s`) => (n > 1 ? b : a);

const CAUSES = {
    mer: ['Plouf ! La farandole est tombée à l’eau.', 'tombée à l’eau'],
    plouf: ['Plouf ! La glace fine avait cassé.', 'glace cassée'],
    emmelee: ['La farandole s’est emmêlée !', 'emmêlée'],
    rocher: ['Flocon s’est cogné à un rocher !', 'un rocher'],
    rochers: ['Flocon s’est cogné aux rochers !', 'des rochers'],
    sapin: ['Flocon a embrassé un sapin !', 'un sapin'],
    congere: ['Tout le monde dans la congère !', 'une congère'],
    igloo: ['Flocon a foncé dans un igloo !', 'un igloo'],
    arche: ['L’arche est encore fermée !', 'arche fermée']
};

// ce que chaque manche apprend (carte de la manche) et ce qu'en dit Mamie Banquise
const CARDS = [
    {
        lines: [['fish', 'Chaque poisson ajoute un manchot au bout de la farandole.'], ['gold', 'Les éclats dorés s’éteignent vite : + 50.'], ['gate', 'Longueur atteinte : l’arche s’ouvre, entre dedans !']],
        mamie: 'La farandole ne s’arrête jamais, mon grand : à toi de choisir où elle tourne !'
    },
    {
        lines: [['thin', 'Glace fine : elle casse quand le dernier manchot la quitte.'], ['water', 'Cassée, c’est de l’eau : elle regèle en 9 secondes.']],
        mamie: 'Sur la glace fine, ne repasse pas tout de suite derrière toi !'
    },
    {
        lines: [['hole', 'Trou de pêche : plouf… et on ressort du trou de la même couleur.'], ['choc', 'Chocolat chaud : tout ralentit 6 s, le chrono aussi.']],
        mamie: 'Les trous de pêche sont reliés par en dessous. Garde le cap en ressortant !'
    },
    {
        lines: [['sea', 'La banquise a rétréci : le bord est plus près.'], ['rock', 'Plus d’obstacles, plus de vitesse, et tout à la fois.']],
        mamie: 'La dernière, la plus serrée. Je t’attends à l’arche avec la plus longue farandole !'
    }
];

const RULES = [
    'Flocon mène la farandole : elle avance toute seule, tu choisis où elle tourne.',
    'Chaque poisson ramassé ajoute un manchot au bout de la file.',
    'Longueur atteinte : l’arche de glace s’ouvre, entre dedans avant la fin du chrono.',
    'Au moindre choc (rocher, eau, ta propre file), la partie s’arrête !',
    '4 manches de plus en plus serrées ; éclats dorés et chocolat chaud en bonus.'
];

function createFarandole(api, props) {
    const W = api.width;
    const H = api.height;
    const portrait = H > W;
    const now = props.now || new Date();
    let { day } = dailyRng(ID, now);
    const door = doorByGame(ID);
    const coarse = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const dd = () => day.split('-').reverse().slice(0, 2).join('/');

    // ---------------------------------------------------------------- mise en page
    const cs = portrait ? 30 : 27;
    const bx = portrait ? 15 : Math.round((W - N * cs) / 2);
    const by = portrait ? 128 : 20;
    const BS = N * cs;
    // portrait : le bouton Pause du bandeau du haut (on le touche largement : rayon de prise 30)
    const PAUSE = portrait ? { x: W - 38, y: 44, r: 22, hit: 32 } : null;
    // la croix directionnelle : sous le plateau (portrait : grosses touches, gauche et droite sur toute la hauteur,
    // haut et bas l'un sur l'autre au milieu), dans le panneau de droite (paysage sur écran tactile). 4 rectangles { d, x, y, w, h }.
    const PAD = portrait
        ? (() => {
            const T = by + BS + 72;
            const h = Math.max(96, H - 8 - T);
            const cw = 116;
            const sw = 126;
            const g = 8;
            const x0 = W / 2;
            return [
                { d: 0, x: x0 + cw / 2 + g, y: T, w: sw, h },
                { d: 1, x: x0 - cw / 2, y: T + h / 2 + 3, w: cw, h: h / 2 - 3 },
                { d: 2, x: x0 - cw / 2 - g - sw, y: T, w: sw, h },
                { d: 3, x: x0 - cw / 2, y: T, w: cw, h: h / 2 - 3 }
            ];
        })()
        : coarse
            ? (() => {
                const x0 = bx + BS + 14 + 85;
                const y0 = 340;
                const b = 46;
                const g = 4;
                return [
                    { d: 0, x: x0 + b / 2 + g, y: y0 - b / 2, w: b, h: b },
                    { d: 1, x: x0 - b / 2, y: y0 + b / 2 + g, w: b, h: b },
                    { d: 2, x: x0 - b * 1.5 - g, y: y0 - b / 2, w: b, h: b },
                    { d: 3, x: x0 - b / 2, y: y0 - b * 1.5 - g, w: b, h: b }
                ];
            })()
            : null;

    // ---------------------------------------------------------------- images préparées une fois
    const sky = makeSky(W, H);
    const cast = makeCast(cs);
    const fishImg = makeFish(cs);
    const goldImg = makeGold(cs);
    const chocImg = makeChoc(cs);
    const gateClosed = makeGate(cs, false);
    const gateOpen = makeGate(cs, true);
    const haloGold = makeHalo('255,214,90');
    const haloIce = makeHalo('150,220,255');
    const haloWarm = makeHalo('255,150,110');
    const water = makeWater(cs);
    const crack = makeCrack(cs);
    const ICON = 22;
    const icons = {
        fish: makeFish(ICON / 0.95),
        gold: makeGold(ICON / 0.9),
        choc: makeChoc(ICON / 0.9),
        thin: makeTileIcon(THIN, ICON),
        hole: makeTileIcon(HOLE, ICON),
        sea: makeTileIcon(SEA, ICON),
        gate: makeGate(ICON / 1.3, true),
        water: makeWater(ICON)
    };
    const boards = [];
    const boardOf = (m) => boards[m] || (boards[m] = makeBoard(s.w.arenas[m], cs));

    const s = {
        phase: 'title', // title, card, ready, play, exit, timeout, crash, results
        phaseT: 0,
        t: 0,
        w: null,
        hover: null,
        buttons: [],
        toast: null,
        toastQ: [],
        told: {},
        banner: null,
        pops: [],
        parts: [],
        flakes: makeFlakes(portrait ? 36 : 30, W, H),
        shake: 0,
        joy: 0,
        exit: null,
        results: null,
        auto: null,
        speed: 1,
        swipe: {},
        padHit: null,
        botPlayed: false
    };

    // ---------------------------------------------------------------- outils
    const px = (c) => bx + (cx(c) + 0.5) * cs;
    const py = (c) => by + (cy(c) + 0.5) * cs;
    function tell(key, str, force = false) {
        if (s.told[key] && !force) return;
        s.told[key] = true;
        if (s.toastQ.length > 2) s.toastQ.shift();
        s.toastQ.push({ text: str, t: 0, dur: Math.max(3, str.length / 22) });
    }
    function pop(x, y, str, color = '#ffd36e', size = 20) {
        s.pops.push({ x, y, str, color, size, t: 0 });
    }
    function burst(x, y, n, colors, spread = 120) {
        for (let i = 0; i < n; i++) {
            const a = Math.random() * TAU;
            const v = spread * (0.3 + Math.random() * 0.7);
            s.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0.5 + Math.random() * 0.4, t: 0, r: 1.5 + Math.random() * 2.5, color: colors[i % colors.length] });
        }
    }
    // grande bannière (sortie, accident, temps écoulé) : du côté du plateau opposé à l'action (c : la case à laisser visible)
    function banner(title, sub = '', color = '#2f9e6b', dur = 2, c = -1) {
        s.banner = { title, sub, color, t: 0, dur, top: c >= 0 && cy(c) >= N / 2 };
    }
    function setPhase(p) {
        s.phase = p;
        s.phaseT = 0;
    }

    // ---------------------------------------------------------------- partie
    function startGame() {
        api.reportStart(); // une partie commence : elle compte dès lors comme un essai officiel (jeux de porte)
        s.w = createWorld(day);
        Object.assign(s, { toast: null, toastQ: [], told: {}, banner: null, pops: [], parts: [], results: null, exit: null, shake: 0, botPlayed: !!s.auto });
        openManche(0);
    }
    function openManche(m) {
        if (m === 0) startManche(s.w, 0);
        else nextManche(s.w);
        s.w.events.length = 0;
        boardOf(m);
        setPhase('card');
    }
    function closeCard() {
        setPhase('ready');
        const m = s.w.m;
        if (m === 0) tell('start', coarse ? 'Glisse le doigt (ou la croix) pour tourner : la farandole avance toute seule !' : 'Flèches ou ZQSD pour tourner : la farandole avance toute seule !');
        if (m === 3) tell('m4', 'La banquise a rétréci : attention au bord !');
        if (s.auto) {
            s.w.brain = (w) => botDecide(w, s.auto.bot);
        }
    }
    function startPlay() {
        go(s.w);
        setPhase('play');
    }
    function steer(d) {
        if (!s.w || s.auto) return;
        if (s.phase === 'ready') {
            if (!turn(s.w, d)) go(s.w);
            setPhase('play');
            return;
        }
        if (s.phase === 'play') turn(s.w, d);
    }

    // après une manche : la suivante, ou la fin
    function afterManche() {
        const w = s.w;
        if (w.state === 'crash' || w.m >= MANCHES.length - 1) finish();
        else openManche(w.m + 1);
    }

    function finish() {
        const w = s.w;
        w.state = 'over';
        const sc = scoreOf(w);
        const st = w.stats;
        const best = getBest(ID);
        // une partie du robot ne compte pas (record, classement)
        const isRecord = s.botPlayed ? false : api.reportScore(sc.total) || false;
        const official = s.botPlayed ? null : firstTryOfDay(ID, day, sc.total);
        const cr = w.crash;
        const title = sc.ok === MANCHES.length ? 'Quelle farandole !' : cr ? 'Patatras !' : 'La farandole s’arrête là';
        s.results = {
            title,
            subtitle: `Banquise du ${dd()}${cr ? ` · manche ${cr.m + 1} : ${(CAUSES[cr.cause] || CAUSES.rocher)[1]}` : ''}${s.botPlayed ? ' · robot' : ''}`,
            score: sc.total,
            stars: null,
            grade: gradeFor(sc.total, GRADES),
            rows: [
                ['Farandole la plus longue', `${st.maxLen} manchots  ·  ${nf(sc.lenPts)}`],
                ['Poissons', `${st.fish} × ${PTS.fish}  ·  ${nf(sc.fishPts)}`],
                ['Éclats dorés, chocolats', `${st.golds} / ${st.goldsSeen}, ${st.chocs} / ${st.chocsSeen}  ·  ${nf(sc.goldPts + sc.chocPts)}`],
                ['Manches réussies', `${sc.ok} / ${MANCHES.length}  ·  ${nf(sc.manchePts)}`],
                ['Temps', `${clock(w.time)}, ${sc.lead} s d’avance  ·  ${nf(sc.speedPts)}`],
                ['Grande farandole (4 manches)', sc.grand ? `+ ${sc.grand}` : '—']
            ],
            best,
            isRecord,
            official,
            code: `${scoreCode(ID, day, sc.total)}${door ? ` · passage ${passCode(ID)}` : ''}`,
            buttons: door ? [{ id: 'replay', label: 'Rejouer' }, { id: 'exit', label: 'Quête ▸', primary: true }] : [{ id: 'replay', label: 'Rejouer', primary: true }],
            summary: { score: sc.total, mention: gradeFor(sc.total, GRADES), secondes: Math.round(w.time), durée: clock(w.time), manches: w.manches.map((r) => r && `${r.how} ${Math.round(r.t)} s (longueur ${r.len})`), détail: sc, stats: { ...st } }
        };
        setPhase('results');
    }

    // les événements du moteur : effets, bulles, bannières
    function handleEvents() {
        const w = s.w;
        for (const ev of w.events) {
            switch (ev.type) {
                case 'fish':
                    pop(px(ev.c), py(ev.c) - cs * 0.6, `+${ev.pts}`);
                    burst(px(ev.c), py(ev.c), 8, ['#bfe3ff', '#ffffff', '#7fb8ec']);
                    s.joy = 0.5;
                    if (w.stats.fish === 1) tell('fish', `Un manchot de plus ! Objectif : une farandole de ${MANCHES[w.m].goal}.`);
                    break;
                case 'gold':
                    pop(px(ev.c), py(ev.c) - cs * 0.6, `+${ev.pts}`, '#ffd23f', 24);
                    burst(px(ev.c), py(ev.c), 14, ['#ffd23f', '#fff4b8', '#ffb627'], 170);
                    s.joy = 0.8;
                    break;
                case 'choc':
                    pop(px(ev.c), py(ev.c) - cs * 0.6, 'Ralenti !', '#ffb4a0', 20);
                    burst(px(ev.c), py(ev.c), 10, ['#e5484d', '#ffffff', '#6b3a1e']);
                    s.joy = 0.6;
                    break;
                case 'spawn':
                    if (ev.what === 'gold') {
                        burst(px(ev.c), py(ev.c), 8, ['#ffd23f', '#fff4b8'], 80);
                        tell('gold', 'Un éclat doré ! Il s’éteint dans quelques secondes : vite !');
                    } else if (ev.what === 'choc') tell('choc', 'Le chocolat chaud de Mamie : tout ralentit pendant 6 s, le chrono aussi.');
                    break;
                case 'gate':
                    pop(px(ev.c), py(ev.c) - cs * 0.9, 'Ouverte !', '#ffd23f', 20);
                    burst(px(ev.c), py(ev.c), 18, ['#ffd23f', '#7ef0c4', '#ffffff'], 160);
                    tell('gate', `L’arche est ouverte : chaque seconde d’avance rapporte ${PTS.perSec}. Encore des poissons ? À toi de voir !`);
                    break;
                case 'creak':
                    tell('thin', 'Ça craque ! La glace fine cassera quand le dernier manchot l’aura quittée.');
                    break;
                case 'crack':
                    burst(px(ev.c), py(ev.c), 6, ['#d9f0fb', '#7fc8ff'], 70);
                    break;
                case 'hole':
                    burst(px(ev.from), py(ev.from), 8, ['#7fc8ff', '#ffffff'], 90);
                    burst(px(ev.to), py(ev.to), 8, ['#7fc8ff', '#ffffff'], 90);
                    tell('hole', 'Plouf… et hop ! La farandole ressort du trou de la même couleur.');
                    break;
                case 'crash': {
                    s.shake = 0.5;
                    const c = ev.c >= 0 ? ev.c : w.body[0].c;
                    burst(px(c), py(c), 16, ['#ffffff', '#bfe3ff', '#ff6b6b'], 180);
                    const [line] = CAUSES[ev.cause] || CAUSES.rocher;
                    banner('Patatras !', line, '#d7263d', 2.4, c);
                    break;
                }
                case 'exit': {
                    const r = w.manches[w.m];
                    banner('Manche réussie !', `+ ${PTS.manche}  ·  ${Math.floor(r.timeLeft)} s d’avance (+ ${Math.floor(r.timeLeft) * PTS.perSec})`, '#2f9e6b', 2, ev.c);
                    burst(px(ev.c), py(ev.c), 22, ['#ffd23f', '#7ef0c4', '#ffffff', '#ff6b6b'], 200);
                    break;
                }
                case 'timeout':
                    banner('Le temps est écoulé !', w.m < MANCHES.length - 1 ? 'Pas d’arche cette fois : on passe à la manche suivante.' : 'La dernière manche s’arrête là.', '#7a5cff', 2.4, w.body[0].c);
                    break;
                default:
                    break;
            }
        }
        w.events.length = 0;
    }

    // ---------------------------------------------------------------- mise à jour
    function update(dt) {
        s.t += dt;
        for (let k = 0; k < s.speed; k++) tick(dt);
    }
    function tick(dt) {
        s.phaseT += dt;
        updateFlakes(s.flakes, dt, W, H, 6);
        for (let i = s.parts.length - 1; i >= 0; i--) {
            const p = s.parts[i];
            p.t += dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 260 * dt;
            if (p.t > p.life) s.parts.splice(i, 1);
        }
        for (let i = s.pops.length - 1; i >= 0; i--) {
            s.pops[i].t += dt;
            s.pops[i].y -= 34 * dt;
            if (s.pops[i].t > 1) s.pops.splice(i, 1);
        }
        if (s.banner) {
            s.banner.t += dt;
            if (s.banner.t > s.banner.dur) s.banner = null;
        }
        if (!s.toast && s.toastQ.length) s.toast = s.toastQ.shift();
        if (s.toast) {
            s.toast.t += dt;
            if (s.toast.t > s.toast.dur) s.toast = null;
        }
        s.shake = Math.max(0, s.shake - dt);
        s.joy = Math.max(0, s.joy - dt);
        const w = s.w;
        if (s.phase === 'title') {
            if (s.auto && s.phaseT > 0.6) startGame();
            return;
        }
        if (s.phase === 'card') {
            if (s.auto && s.phaseT > 0.9) closeCard();
            return;
        }
        if (s.phase === 'ready') {
            if (s.phaseT >= READY_T || (s.auto && s.phaseT > 0.5)) startPlay();
            return;
        }
        if (s.phase === 'play') {
            stepWorld(w, dt);
            if (timeLeft(w) < 10 && w.state === 'play') tell(`dix${w.m}`, 'Plus que 10 secondes avant la fin de la manche !');
            handleEvents();
            if (w.state === 'exit') {
                s.exit = { body: w.body.map((b) => ({ ...b })), prev: w.prev.slice(), acc: 0, gate: w.A.gate };
                setPhase('exit');
            } else if (w.state === 'timeout') setPhase('timeout');
            else if (w.state === 'crash') setPhase('crash');
            return;
        }
        if (s.phase === 'exit') {
            const e = s.exit;
            e.acc += dt * EXIT_SPEED;
            while (e.acc >= 1) {
                e.acc -= 1;
                e.prev = e.body.map((b) => b.c);
                e.body.unshift({ c: e.gate, via: -1 });
                e.body.pop();
            }
            const inside = e.body.every((b) => b.c === e.gate);
            if (inside && s.phaseT > 1.6) afterManche();
            return;
        }
        if (s.phase === 'timeout' && s.phaseT > 2.4) afterManche();
        if (s.phase === 'crash' && s.phaseT > 2.4) afterManche();
    }

    // ---------------------------------------------------------------- dessin
    function panelBox(ctx, x, y, w, h, r = 16, alpha = 0.6) {
        roundRect(ctx, x, y, w, h, r);
        ctx.fillStyle = `rgba(8,16,40,${alpha})`;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1;
        ctx.stroke();
    }
    function wrap(ctx, str, x, y, maxW, lh, opts) {
        ctx.font = `${opts.weight || 600} ${opts.size || 14}px ${opts.font || '"DM Sans", system-ui, sans-serif'}`;
        const words = str.split(' ');
        let line = '';
        let n = 0;
        for (const wd of words) {
            const test = line ? `${line} ${wd}` : wd;
            if (ctx.measureText(test).width > maxW && line) {
                text(ctx, line, x, y + n * lh, opts);
                n++;
                line = wd;
            } else line = test;
        }
        if (line) {
            text(ctx, line, x, y + n * lh, opts);
            n++;
        }
        return n;
    }

    // position affichée d'un manchot de la file (entre deux cases, plongeon dans un trou de pêche)
    function segPos(from, to, via, f) {
        const fx = cx(from);
        const fy = cy(from);
        const tx = cx(to);
        const ty = cy(to);
        if (Math.abs(tx - fx) + Math.abs(ty - fy) <= 1) return [fx + (tx - fx) * f, fy + (ty - fy) * f, 1];
        if (via >= 0) {
            if (f < 0.5) {
                const k = f * 2;
                return [fx + (cx(via) - fx) * k, fy + (cy(via) - fy) * k, 1 - k * 0.8];
            }
            return [tx, ty, 0.2 + (f - 0.5) * 1.6];
        }
        return [tx, ty, 1];
    }
    function dirOf(a, b) {
        const ddx = cx(b) - cx(a);
        const ddy = cy(b) - cy(a);
        if (ddx === 0 && ddy === 0) return -1;
        if (Math.abs(ddx) >= Math.abs(ddy)) return ddx > 0 ? 0 : 2;
        return ddy > 0 ? 1 : 3;
    }

    const drawList = [];
    function drawFarandole(ctx, body, prev, f, gateCell = -1) {
        const w = s.w;
        drawList.length = 0;
        let lastDir = w.dir;
        for (let i = 0; i < body.length; i++) {
            const to = body[i].c;
            const from = prev[i] ?? to;
            if (gateCell >= 0 && to === gateCell && from === gateCell) continue;
            const via = body[i].via;
            let [gx, gy, sc] = segPos(from, to, via, f);
            if (gateCell >= 0 && to === gateCell) sc = Math.max(0.1, 1 - f);
            // le sens de la marche : vers la case suivante (vers le trou de pêche pendant un plongeon) ; à l'arrêt, vers le voisin de devant
            const adjacent = Math.abs(cx(to) - cx(from)) + Math.abs(cy(to) - cy(from)) === 1;
            let d = adjacent ? dirOf(from, to) : via >= 0 && from !== to ? dirOf(from, via) : -1;
            if (d < 0) d = i === 0 ? w.dir : body[i - 1] && Math.abs(cx(body[i - 1].c) - cx(to)) + Math.abs(cy(body[i - 1].c) - cy(to)) === 1 ? dirOf(to, body[i - 1].c) : lastDir;
            lastDir = d;
            drawList.push({ i, x: bx + (gx + 0.5) * cs, y: by + (gy + 0.5) * cs + cs * 0.3, sc, d });
        }
        // les nageoires se tiennent : un petit ruban entre deux manchots voisins
        ctx.strokeStyle = 'rgba(255,214,110,0.85)';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let k = 1; k < drawList.length; k++) {
            const a = drawList[k - 1];
            const b = drawList[k];
            if (a.i !== b.i - 1 || Math.hypot(a.x - b.x, a.y - b.y) > cs * 1.3 || a.sc < 0.9 || b.sc < 0.9) continue;
            ctx.moveTo(a.x, a.y - cs * 0.42);
            ctx.lineTo(b.x, b.y - cs * 0.42);
        }
        ctx.stroke();
        drawList.sort((a, b) => a.y - b.y);
        const dizzy = s.phase === 'crash';
        const mood = dizzy ? 'dizzy' : s.joy > 0 ? 'happy' : 'normal';
        for (const p of drawList) {
            const imgs = p.i === 0 ? cast.flocon[mood] : cast.chicks[(p.i - 1) % VARIANTS.length];
            const img = imgs[p.d];
            const phase = (w.stepN + f) * Math.PI + p.i * 1.3;
            const rot = dizzy ? 0 : Math.sin(phase) * 0.11;
            const bob = dizzy ? 0 : Math.abs(Math.sin(phase)) * 1.6;
            const k = p.sc;
            ctx.save();
            ctx.translate(p.x, p.y - bob);
            if (rot) ctx.rotate(rot);
            if (k !== 1) ctx.scale(k, k);
            ctx.globalAlpha = clamp(p.sc, 0, 1);
            ctx.drawImage(img, -img.ax, -img.ay, img.w, img.h);
            ctx.restore();
        }
        ctx.globalAlpha = 1;
    }

    function drawBoard(ctx) {
        const w = s.w;
        const A = w.A;
        const B = boardOf(w.m);
        ctx.drawImage(B.c, bx - B.ox, by - B.oy, B.c.w, B.c.h);
        // l'eau de la glace cassée (elle s'éclaircit en regelant), les fissures sous la farandole
        for (const p of A.thin || []) {
            for (let y = p.y; y < p.y + p.h; y++) {
                for (let x = p.x; x < p.x + p.w; x++) {
                    const c = y * N + x;
                    if (w.cells[c] === WATER) {
                        ctx.globalAlpha = clamp((w.water[c] / REFREEZE) * 1.5, 0.3, 1);
                        ctx.drawImage(water, bx + x * cs, by + y * cs, cs, cs);
                    }
                }
            }
        }
        ctx.globalAlpha = 1;
        for (const b of w.body) {
            if (w.cells[b.c] === THIN) ctx.drawImage(crack, bx + cx(b.c) * cs, by + cy(b.c) * cs, cs, cs);
        }
        // l'arche
        const g = A.gate;
        const gi = w.gateOpen ? gateOpen : gateClosed;
        if (w.gateOpen) {
            const pul = 1 + Math.sin(s.t * 5) * 0.12;
            const hs = cs * 2.6 * pul;
            ctx.drawImage(haloGold, px(g) - hs / 2, py(g) - hs / 2, hs, hs);
        }
        ctx.drawImage(gi, px(g) - gi.w / 2, by + (cy(g) + 1) * cs - gi.ay, gi.w, gi.h);
        // objets
        const bobF = Math.sin(s.t * 4) * 2;
        if (w.fish >= 0) {
            ctx.drawImage(haloIce, px(w.fish) - cs * 0.8, py(w.fish) - cs * 0.8, cs * 1.6, cs * 1.6);
            ctx.drawImage(fishImg, px(w.fish) - fishImg.w / 2, py(w.fish) - fishImg.h / 2 + bobF, fishImg.w, fishImg.h);
        }
        if (w.gold) {
            const left = w.gold.until - w.t;
            const blink = left < 2 && Math.floor(s.t * 8) % 2 === 0;
            const pul = 1 + Math.sin(s.t * 7) * 0.15;
            const hs = cs * 2.2 * pul;
            ctx.drawImage(haloGold, px(w.gold.c) - hs / 2, py(w.gold.c) - hs / 2, hs, hs);
            if (!blink) {
                ctx.save();
                ctx.translate(px(w.gold.c), py(w.gold.c));
                ctx.rotate(Math.sin(s.t * 3) * 0.25);
                ctx.drawImage(goldImg, -goldImg.w / 2, -goldImg.h / 2, goldImg.w, goldImg.h);
                ctx.restore();
            }
            // le temps qui reste : un petit arc
            ctx.strokeStyle = 'rgba(255,214,90,0.9)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(px(w.gold.c), py(w.gold.c), cs * 0.56, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(left / w.gold.life, 0, 1));
            ctx.stroke();
        }
        if (w.choc) {
            const c = w.choc.c;
            ctx.drawImage(haloWarm, px(c) - cs * 0.9, py(c) - cs * 0.9, cs * 1.8, cs * 1.8);
            ctx.drawImage(chocImg, px(c) - chocImg.w / 2, py(c) - chocImg.h / 2 + bobF * 0.5, chocImg.w, chocImg.h);
            ctx.fillStyle = 'rgba(255,255,255,0.6)';
            for (let k = 0; k < 2; k++) {
                const ph = (s.t * 0.9 + k * 0.5) % 1;
                ctx.globalAlpha = 1 - ph;
                ctx.beginPath();
                ctx.arc(px(c) - cs * 0.06 + k * cs * 0.12 + Math.sin(ph * 6 + k) * 2, py(c) - cs * 0.35 - ph * cs * 0.5, 2 + ph * 2, 0, TAU);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        }
    }

    function drawWorld(ctx) {
        const w = s.w;
        ctx.save();
        if (s.shake > 0) ctx.translate((Math.random() - 0.5) * 10 * s.shake, (Math.random() - 0.5) * 10 * s.shake);
        drawBoard(ctx);
        if (s.phase === 'exit' && s.exit) drawFarandole(ctx, s.exit.body, s.exit.prev, s.exit.acc, s.exit.gate);
        else drawFarandole(ctx, w.body, w.prev, s.phase === 'play' ? clamp(w.acc, 0, 1) : 1);
        // particules, +10
        for (const p of s.parts) {
            ctx.globalAlpha = clamp(1 - p.t / p.life, 0, 1);
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r);
        }
        ctx.globalAlpha = 1;
        for (const p of s.pops) {
            ctx.globalAlpha = clamp(1.2 - p.t, 0, 1);
            text(ctx, p.str, p.x, p.y, { size: p.size, weight: 800, font: DISPLAY, color: p.color, align: 'center', shadow: true });
        }
        ctx.globalAlpha = 1;
        ctx.restore();
    }

    // ---------------------------------------------------------------- l'interface
    function bar(ctx, x, y, w, h, k, color, back = 'rgba(255,255,255,0.14)') {
        roundRect(ctx, x, y, w, h, h / 2);
        ctx.fillStyle = back;
        ctx.fill();
        if (k > 0) {
            roundRect(ctx, x, y, Math.max(h, w * clamp(k, 0, 1)), h, h / 2);
            ctx.fillStyle = color;
            ctx.fill();
        }
    }
    function iconRow(ctx, img, x, y, label, size = ICON) {
        if (img) ctx.drawImage(img, x, y - size * 0.75, size, (size * img.h) / img.w);
        text(ctx, label, x + size + 8, y, { size: 15, weight: 700 });
    }

    function hudLandscape(ctx) {
        const w = s.w;
        const M = MANCHES[w.m];
        const lx = 14;
        const lw = bx - 28;
        panelBox(ctx, lx, 20, lw, 410, 18, 0.55);
        text(ctx, `MANCHE ${w.m + 1} / ${MANCHES.length}`, lx + 14, 46, { size: 13, weight: 800, color: '#ffd36e' });
        wrap(ctx, M.name, lx + 14, 72, lw - 24, 22, { size: 19, weight: 800, font: DISPLAY });
        // chrono
        const left = timeLeft(w);
        const urgent = left < 10 && s.phase === 'play';
        text(ctx, 'Chrono', lx + 14, 132, { size: 12, weight: 700, color: 'rgba(255,255,255,0.65)' });
        text(ctx, clock(Math.ceil(left)), lx + 14, 172, { size: 40, weight: 800, font: DISPLAY, color: urgent && Math.floor(s.t * 4) % 2 ? '#ff8a8a' : '#ffffff' });
        bar(ctx, lx + 14, 184, lw - 28, 7, left / M.time, urgent ? '#ff6b6b' : '#7fc8ff');
        // farandole
        const len = lengthOf(w);
        text(ctx, 'Farandole', lx + 14, 226, { size: 12, weight: 700, color: 'rgba(255,255,255,0.65)' });
        text(ctx, `${len}`, lx + 14, 264, { size: 34, weight: 800, font: DISPLAY, color: w.gateOpen ? '#ffd23f' : '#ffffff' });
        ctx.font = `800 34px ${DISPLAY}`;
        const lwid = ctx.measureText(`${len}`).width;
        text(ctx, `/ ${M.goal}`, lx + 20 + lwid, 264, { size: 18, weight: 700, color: 'rgba(255,255,255,0.7)' });
        bar(ctx, lx + 14, 276, lw - 28, 7, len / M.goal, w.gateOpen ? '#ffd23f' : '#7be0a3');
        if (w.gateOpen && s.phase === 'play') {
            ctx.globalAlpha = 0.75 + Math.sin(s.t * 6) * 0.25;
            text(ctx, 'Arche ouverte !', lx + 14, 306, { size: 15, weight: 800, color: '#ffd23f' });
            ctx.globalAlpha = 1;
        } else text(ctx, `${Math.max(0, M.goal - len)} à ramasser`, lx + 14, 306, { size: 13, weight: 600, color: 'rgba(255,255,255,0.65)' });
        // en bas du panneau : la bulle d'aide en cours, sinon la vitesse et les commandes
        if (s.toast) drawToastIn(ctx, lx + 14, 326, lw - 28);
        else {
            text(ctx, `Vitesse : ${String(M.speed).replace('.', ',')} cases/s`, lx + 14, 384, { size: 12, weight: 600, color: 'rgba(255,255,255,0.5)' });
            wrap(ctx, coarse ? 'Glisse le doigt ou la croix · P : pause' : 'Flèches ou ZQSD · P : pause', lx + 14, 404, lw - 28, 16, { size: 12, weight: 600, color: 'rgba(255,255,255,0.5)' });
        }

        // panneau de droite : score, objets, légende (ou la croix sur un écran tactile)
        const rx = bx + BS + 14;
        const rw = W - rx - 14;
        panelBox(ctx, rx, 20, rw, 410, 18, 0.55);
        const sc = scoreOf(w);
        text(ctx, 'Score', rx + 14, 46, { size: 13, weight: 700, color: 'rgba(255,255,255,0.65)' });
        text(ctx, nf(sc.total), rx + 14, 84, { size: 34, weight: 800, font: DISPLAY });
        iconRow(ctx, icons.fish, rx + 14, 122, `× ${w.stats.fish}`);
        iconRow(ctx, icons.gold, rx + 14, 152, `× ${w.stats.golds}`);
        if (w.stats.chocsSeen || M.chocs) iconRow(ctx, icons.choc, rx + 14, 182, `× ${w.stats.chocs}`);
        if (w.slow > 0) {
            text(ctx, 'Ralenti', rx + 84, 182, { size: 14, weight: 800, color: '#ffb4a0' });
            bar(ctx, rx + 84, 190, rw - 98, 6, w.slow / SLOW.dur, '#ff9a7a');
        }
        if (!PAD) {
            text(ctx, 'Sur la banquise', rx + 14, 222, { size: 12, weight: 800, color: '#bfe3ff' });
            const legend = [[icons.gate, 'L’arche : la sortie'], [icons.gold, 'Doré : + 50, vite !']];
            if (w.m >= 1) legend.push([icons.thin, 'Glace fine : casse']);
            if (w.m >= 2) legend.push([icons.hole, 'Trou : plouf et hop']);
            if (w.m >= 3) legend.push([icons.sea, 'Bord : la mer']);
            legend.forEach(([img, str], i) => {
                const y = 250 + i * 30;
                if (img) ctx.drawImage(img, rx + 14, y - 16, 20, (20 * img.h) / img.w);
                text(ctx, str, rx + 42, y, { size: 13, weight: 600, color: 'rgba(255,255,255,0.85)' });
            });
        }
    }

    function hudPortrait(ctx) {
        const w = s.w;
        const M = MANCHES[w.m];
        panelBox(ctx, 10, 8, W - 20, 112, 16, 0.6);
        text(ctx, `MANCHE ${w.m + 1} / ${MANCHES.length}`, 24, 32, { size: 14, weight: 800, color: '#ffd36e' });
        text(ctx, M.name, 24, 58, { size: 21, weight: 800, font: DISPLAY });
        const sc = scoreOf(w);
        text(ctx, 'Score', W - 74, 32, { size: 13, weight: 700, color: 'rgba(255,255,255,0.65)', align: 'right' });
        text(ctx, nf(sc.total), W - 74, 60, { size: 26, weight: 800, font: DISPLAY, align: 'right' });
        // le bouton Pause, dans le bandeau (sur téléphone, il n'y a plus de bouton sous le jeu)
        const pz = PAUSE;
        ctx.beginPath(); ctx.arc(pz.x, pz.y, pz.r, 0, Math.PI * 2);
        ctx.fillStyle = s.padHit && s.padHit.d === 'pause' && s.t - s.padHit.t < 0.2 ? 'rgba(255,214,110,0.55)' : 'rgba(255,255,255,0.16)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(pz.x - 7, pz.y - 8, 5, 16); ctx.fillRect(pz.x + 2, pz.y - 8, 5, 16);
        // chrono, farandole, objets
        const left = timeLeft(w);
        const urgent = left < 10 && s.phase === 'play';
        text(ctx, clock(Math.ceil(left)), 24, 104, { size: 30, weight: 800, font: DISPLAY, color: urgent && Math.floor(s.t * 4) % 2 ? '#ff8a8a' : '#ffffff' });
        const len = lengthOf(w);
        const fx0 = 112;
        text(ctx, w.gateOpen && s.phase === 'play' ? 'Arche ouverte !' : 'Farandole', fx0, 86, { size: 13, weight: 800, color: w.gateOpen ? '#ffd23f' : 'rgba(255,255,255,0.7)' });
        text(ctx, `${len} / ${M.goal}`, fx0 + 190, 86, { size: 15, weight: 800, align: 'right', color: w.gateOpen ? '#ffd23f' : '#ffffff' });
        bar(ctx, fx0, 96, 190, 9, len / M.goal, w.gateOpen ? '#ffd23f' : '#7be0a3');
        if (w.slow > 0) bar(ctx, fx0, 110, 190, 4, w.slow / SLOW.dur, '#ff9a7a', 'rgba(0,0,0,0)');
        ctx.drawImage(icons.fish, 320, 80, ICON, (ICON * icons.fish.h) / icons.fish.w);
        text(ctx, `${w.stats.fish}`, 348, 96, { size: 16, weight: 800 });
        ctx.drawImage(icons.gold, 386, 79, ICON, ICON);
        text(ctx, `${w.stats.golds}`, 414, 96, { size: 16, weight: 800 });
        if (w.slow > 0) {
            ctx.drawImage(icons.choc, 432, 79, ICON, ICON);
        }
    }

    function drawPad(ctx) {
        if (!PAD) return;
        const w = s.w;
        for (const b of PAD) {
            const on = w && w.dir === b.d && (s.phase === 'play' || s.phase === 'ready');
            const hit = s.padHit && s.padHit.d === b.d && s.t - s.padHit.t < 0.15;
            roundRect(ctx, b.x, b.y + 3, b.w, b.h, 14);
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.fill();
            roundRect(ctx, b.x, b.y + (hit ? 2 : 0), b.w, b.h, 14);
            ctx.fillStyle = hit ? 'rgba(255,214,110,0.55)' : on ? 'rgba(127,200,255,0.32)' : 'rgba(255,255,255,0.15)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.28)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            const a = Math.min(b.w, b.h) * 0.24;
            ctx.save();
            ctx.translate(b.x + b.w / 2, b.y + b.h / 2 + (hit ? 2 : 0));
            ctx.rotate((b.d * Math.PI) / 2);
            ctx.beginPath();
            ctx.moveTo(a, 0);
            ctx.lineTo(-a * 0.7, -a * 0.9);
            ctx.lineTo(-a * 0.7, a * 0.9);
            ctx.closePath();
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.restore();
        }
    }
    // la touche de la croix sous le doigt (marge de 10 : on vise vite, sans regarder)
    function padDir(x, y) {
        if (!PAD) return -1;
        const b = PAD.find((r) => x >= r.x - 10 && x <= r.x + r.w + 10 && y >= r.y - 10 && y <= r.y + r.h + 10);
        return b ? b.d : -1;
    }

    function toastLines(ctx, str, maxW, fs) {
        ctx.font = `700 ${fs}px "DM Sans", system-ui, sans-serif`;
        const lines = [];
        let line = '';
        for (const wd of str.split(' ')) {
            const test = line ? `${line} ${wd}` : wd;
            if (ctx.measureText(test).width > maxW && line) {
                lines.push(line);
                line = wd;
            } else line = test;
        }
        lines.push(line);
        return lines;
    }
    const toastAlpha = (t) => clamp(Math.min(t.t / 0.25, (t.dur - t.t) / 0.35), 0, 1);
    // portrait : une bulle entre le plateau et la croix
    function drawToast(ctx) {
        const t = s.toast;
        if (!t || !portrait) return;
        ctx.globalAlpha = toastAlpha(t);
        const fs = 15;
        const lines = toastLines(ctx, t.text, W - 58, fs);
        const tw = Math.min(W - 30, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 28);
        const th = 12 + lines.length * (fs + 5);
        const x = W / 2;
        const y = by + BS + 10;
        roundRect(ctx, x - tw / 2, y, tw, th, 12);
        ctx.fillStyle = 'rgba(10,18,44,0.88)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,214,110,0.5)';
        ctx.lineWidth = 1;
        ctx.stroke();
        lines.forEach((l, i) => text(ctx, l, x, y + 6 + fs + i * (fs + 5), { size: fs, weight: 700, align: 'center' }));
        ctx.globalAlpha = 1;
    }
    // paysage : dans le bas du panneau de gauche (le plateau reste entièrement visible)
    function drawToastIn(ctx, x, y, maxW) {
        const t = s.toast;
        ctx.globalAlpha = toastAlpha(t);
        const fs = 13;
        const lines = toastLines(ctx, t.text, maxW - 4, fs).slice(0, 6);
        roundRect(ctx, x - 6, y - 4, maxW + 12, 10 + lines.length * (fs + 4), 10);
        ctx.fillStyle = 'rgba(255,214,110,0.12)';
        ctx.fill();
        roundRect(ctx, x - 6, y - 4, 3, 10 + lines.length * (fs + 4), 1.5);
        ctx.fillStyle = '#ffd36e';
        ctx.fill();
        lines.forEach((l, i) => text(ctx, l, x + 2, y + fs + 1 + i * (fs + 4), { size: fs, weight: 700, color: '#fff4d6' }));
        ctx.globalAlpha = 1;
    }

    function drawBanner(ctx) {
        const b = s.banner;
        if (!b) return;
        const k = clamp(Math.min(b.t / 0.2, (b.dur - b.t) / 0.3), 0, 1);
        ctx.globalAlpha = k;
        const x = bx + BS / 2;
        const y = b.top ? by + 16 : by + BS - 112;
        const pw = Math.min(BS - 20, 380);
        panelBox(ctx, x - pw / 2, y, pw, 96, 20, 0.88);
        roundRect(ctx, x - pw / 2, y, pw, 8, 4);
        ctx.fillStyle = b.color;
        ctx.fill();
        text(ctx, b.title, x, y + 46, { size: 28, weight: 800, font: DISPLAY, align: 'center' });
        if (b.sub) wrap(ctx, b.sub, x, y + 74, pw - 30, 18, { size: 14, weight: 600, align: 'center', color: 'rgba(255,255,255,0.82)' });
        ctx.globalAlpha = 1;
    }

    function drawReady(ctx) {
        const left = READY_T - s.phaseT;
        const n = Math.ceil(left / (READY_T / 3));
        const k = 1 - ((left / (READY_T / 3)) % 1);
        const x = bx + BS / 2;
        const y = by + BS / 2;
        ctx.fillStyle = 'rgba(6,12,30,0.35)';
        ctx.fillRect(bx, by, BS, BS);
        ctx.globalAlpha = clamp(1.3 - k, 0, 1);
        text(ctx, String(clamp(n, 1, 3)), x, y + 20 - k * 10, { size: 64 + k * 20, weight: 800, font: DISPLAY, align: 'center', shadow: true });
        ctx.globalAlpha = 1;
        text(ctx, coarse ? 'Glisse le doigt pour partir' : 'Une flèche pour partir tout de suite', x, y + 70, { size: 15, weight: 700, align: 'center', color: '#ffd36e', shadow: true });
    }

    function drawCard(ctx) {
        const w = s.w;
        const m = w.m;
        const M = MANCHES[m];
        const C = CARDS[m];
        ctx.fillStyle = 'rgba(6,10,26,0.55)';
        ctx.fillRect(0, 0, W, H);
        const pw = portrait ? W - 24 : 580;
        const ph = portrait ? 540 : 418;
        const x0 = (W - pw) / 2;
        const y0 = portrait ? Math.max(40, (H - ph) / 2 - 40) : (H - ph) / 2;
        const k = Math.min(1, s.phaseT / 0.3);
        ctx.globalAlpha = k;
        panelBox(ctx, x0, y0 + (1 - k) * 20, pw, ph, 24, 0.92);
        const top = y0 + (1 - k) * 20;
        text(ctx, m === MANCHES.length - 1 ? 'La dernière manche' : `Manche ${m + 1} sur ${MANCHES.length}`, W / 2, top + 36, { size: portrait ? 16 : 14, weight: 800, align: 'center', color: '#ffd36e' });
        text(ctx, M.name, W / 2, top + 74, { size: portrait ? 30 : 32, weight: 800, align: 'center', font: DISPLAY });
        text(ctx, `Objectif : une farandole de ${M.goal}  ·  ${M.time} s`, W / 2, top + 102, { size: portrait ? 16 : 15, weight: 700, align: 'center', color: '#bfe3ff' });
        const fs = portrait ? 17 : 15;
        const lh = portrait ? 64 : 44;
        const y1 = top + 130;
        C.lines.forEach(([ic, str], i) => {
            const yy = y1 + i * lh;
            const img = ic === 'rock' ? null : icons[ic];
            if (img) ctx.drawImage(img, x0 + 34, yy - 4, 30, (30 * img.h) / img.w);
            else if (ic === 'rock') {
                ctx.fillStyle = '#7d8aa3';
                ctx.beginPath();
                ctx.ellipse(x0 + 49, yy + 12, 14, 11, 0, 0, TAU);
                ctx.fill();
                ctx.fillStyle = '#fff';
                ctx.beginPath();
                ctx.ellipse(x0 + 46, yy + 5, 9, 4, 0, 0, TAU);
                ctx.fill();
            }
            wrap(ctx, str, x0 + 80, yy + 14, pw - 110, fs + 5, { size: fs, weight: 600, color: 'rgba(255,255,255,0.92)' });
        });
        const my = top + ph - (portrait ? 150 : 122);
        const n = wrap(ctx, `«\u00a0${C.mamie}\u00a0»`, W / 2, my, pw - 60, fs + 4, { size: fs - 1, weight: 600, align: 'center', color: '#bfe3ff' });
        text(ctx, '— Mamie Banquise', W / 2, my + n * (fs + 4) + 2, { size: portrait ? 14 : 12, weight: 700, align: 'center', color: 'rgba(255,255,255,0.55)' });
        const btn = { id: 'go', label: 'C’est parti !', primary: true, x: W / 2 - 90, y: top + ph - 62, w: 180, h: 44 };
        drawButton(ctx, btn, s.hover === 'go');
        ctx.globalAlpha = 1;
        return [btn];
    }

    // l'écran titre : une farandole qui fait le tour du titre
    function drawTitle(ctx) {
        ctx.drawImage(sky, 0, 0, W, H);
        drawFlakes(ctx, s.flakes, 0.7);
        const cxT = W / 2;
        const cyT = portrait ? 196 : 150;
        const rxT = portrait ? 210 : 300;
        const ryT = portrait ? 112 : 82;
        const n = 9;
        const items = [];
        for (let i = 0; i < n; i++) {
            const a = s.t * 0.45 - i * 0.3;
            const x = cxT + Math.cos(a) * rxT;
            const y = cyT + Math.sin(a) * ryT;
            const vx = -Math.sin(a);
            const vy = Math.cos(a);
            const d = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 0 : 2) : vy > 0 ? 1 : 3;
            items.push({ i, x, y, d });
        }
        items.sort((a, b) => a.y - b.y);
        for (const p of items) {
            const img = p.i === 0 ? cast.flocon.happy[p.d] : cast.chicks[(p.i - 1) % VARIANTS.length][p.d];
            const ph = s.t * 7 + p.i * 1.3;
            ctx.save();
            ctx.translate(p.x, p.y - Math.abs(Math.sin(ph)) * 2);
            ctx.rotate(Math.sin(ph) * 0.1);
            ctx.drawImage(img, -img.ax, -img.ay, img.w, img.h);
            ctx.restore();
        }
        const ty = portrait ? 186 : 128;
        text(ctx, 'LA FARANDOLE', W / 2, ty, { size: portrait ? 42 : 54, weight: 800, font: DISPLAY, align: 'center', shadow: true });
        text(ctx, 'de Flocon', W / 2, ty + (portrait ? 42 : 40), { size: portrait ? 28 : 26, weight: 800, font: DISPLAY, align: 'center', color: '#bfe3ff' });
        text(ctx, 'Les éclats de l’Étoile · sur la banquise', W / 2, ty + (portrait ? 72 : 66), { size: portrait ? 15 : 14, weight: 700, align: 'center', color: '#ffd36e' });
        const ry = portrait ? 374 : 268;
        const rw = portrait ? W - 50 : 620;
        let yy = ry;
        RULES.forEach((l) => {
            yy += wrap(ctx, l, W / 2, yy, rw, portrait ? 21 : 19, { size: portrait ? 15 : 14, weight: 600, align: 'center', color: 'rgba(255,255,255,0.88)' }) * (portrait ? 21 : 19) + (portrait ? 6 : 2);
        });
        const btn = { id: 'play', label: 'Jouer', primary: true, x: W / 2 - 80, y: portrait ? Math.min(H - 96, yy + 18) : 380, w: 160, h: 44 };
        drawButton(ctx, btn, s.hover === 'play');
        const best = getBest(ID);
        const info = `${coarse ? 'Glisse le doigt ou la croix' : 'Flèches ou ZQSD'} · P : pause${best != null ? `  ·  ton record : ${nf(best)}` : ''}`;
        text(ctx, info, W / 2, btn.y + 66, { size: 13, weight: 600, align: 'center', color: 'rgba(255,255,255,0.6)' });
        return [btn];
    }

    function render(ctx) {
        if (s.phase === 'title') {
            s.buttons = drawTitle(ctx);
            return;
        }
        ctx.drawImage(sky, 0, 0, W, H);
        drawFlakes(ctx, s.flakes, 0.45);
        drawWorld(ctx);
        if (portrait) hudPortrait(ctx);
        else hudLandscape(ctx);
        drawPad(ctx);
        drawToast(ctx);
        if (s.phase === 'ready') drawReady(ctx);
        drawBanner(ctx);
        s.buttons = [];
        if (s.phase === 'card') s.buttons = drawCard(ctx);
        if (s.phase === 'results' && s.results) s.buttons = drawResults(ctx, W, H, s.results, s.phaseT, s.hover);
    }

    // ---------------------------------------------------------------- commandes
    function press(id) {
        if (id === 'play') startGame();
        else if (id === 'go') closeCard();
        else if (id === 'replay') {
            s.auto = null;
            setPhase('title');
        } else if (id === 'exit') {
            if (props.onExit) props.onExit();
            else setPhase('title');
        }
    }

    const game = {
        update,
        render,
        canPause: () => s.phase === 'play' || s.phase === 'ready',
        blur() {
            s.swipe = {};
        },
        keyDown(code, repeat) {
            if (code in KEYS) {
                if (!repeat) steer(KEYS[code]);
                if (s.phase === 'card' && !repeat && s.phaseT > 0.3) closeCard();
                return;
            }
            if ((code === 'Enter' || code === 'Space') && !repeat && s.phase === 'ready') {
                steer(s.w.dir);
                return;
            }
            if ((code === 'Enter' || code === 'Space') && !repeat && ['title', 'card', 'results'].includes(s.phase)) {
                const primary = (s.buttons || []).find((b) => b.primary);
                if (primary && (s.phase !== 'results' || s.phaseT > 1)) press(primary.id);
            }
        },
        keyUp() {},
        pointerDown(x, y, id) {
            const b = hitButton(s.buttons, x, y);
            if (b) {
                if (s.phase !== 'results' || s.phaseT > 0.8) press(b.id);
                return;
            }
            if (PAUSE && (s.phase === 'play' || s.phase === 'ready') && Math.hypot(x - PAUSE.x, y - PAUSE.y) < PAUSE.hit) {
                s.padHit = { d: 'pause', t: s.t };
                s.swipe = {};
                if (api.pause) api.pause();
                return;
            }
            if (s.phase === 'play' || s.phase === 'ready') {
                const d = padDir(x, y);
                if (d >= 0) {
                    s.padHit = { d, t: s.t };
                    steer(d);
                    return;
                }
                s.swipe[id] = { x, y };
            }
        },
        pointerMove(x, y, id) {
            const sw = s.swipe[id];
            if (sw && (s.phase === 'play' || s.phase === 'ready')) {
                const ddx = x - sw.x;
                const ddy = y - sw.y;
                if (Math.hypot(ddx, ddy) > (portrait ? 22 : 18)) {
                    steer(Math.abs(ddx) > Math.abs(ddy) ? (ddx > 0 ? 0 : 2) : ddy > 0 ? 1 : 3);
                    // le doigt continue : un nouveau glissé repart d'ici (virages enchaînés sans lever le doigt)
                    sw.x = x;
                    sw.y = y;
                }
                return;
            }
            const b = hitButton(s.buttons, x, y);
            s.hover = b ? b.id : null;
        },
        pointerUp(x, y, id) {
            delete s.swipe[id];
        }
    };

    // ---------------------------------------------------------------- console de test
    if (__TEST_MODE__) {
        window.farandole = {
            s,
            get w() {
                return s.w;
            },
            get day() {
                return day;
            },
            manches: MANCHES,
            grades: GRADES,
            profiles: Object.keys(PROFILES),
            start: () => startGame(),
            // état lisible : phase, manche, chrono, longueur, score détaillé
            state: () => {
                const w = s.w;
                if (!w) return { phase: s.phase };
                const sc = scoreOf(w);
                return { phase: s.phase, état: w.state, manche: w.m + 1, chrono: clock(timeLeft(w)), longueur: lengthOf(w), objectif: MANCHES[w.m].goal, arche: w.gateOpen, direction: DIR_NAMES[w.dir], score: sc.total, détail: sc, stats: { ...w.stats }, temps: clock(w.time) };
            },
            ascii: () => (s.w ? ascii(s.w) : ''),
            // la croix directionnelle (repère du jeu) : tests du doigt
            pad: () => (PAD ? { rects: PAD, W, H } : null),
            turn: (d) => steer(typeof d === 'string' ? DIR_NAMES.indexOf(d) : d),
            // aller directement à la manche n (1 à 4), sur l'écran de la manche
            manche: (n = 1) => {
                startGame();
                for (let m = 1; m < n; m++) {
                    s.w.manches[m - 1] = { m: m - 1, ok: false, how: 'saut', timeLeft: 0, len: 3, t: 0 };
                    nextManche(s.w);
                }
                s.w.events.length = 0;
                boardOf(s.w.m);
                setPhase('card');
                return MANCHES[s.w.m].name;
            },
            // le robot : partie entière d'un coup (profil 'expert', 'bon' ou 'moyen') ; { live: true } pour le regarder jouer
            bot: (opts = {}) => {
                const profile = opts.profile || 'expert';
                if (opts.live) {
                    s.auto = { bot: makeBot({ profile, seed: opts.seed ?? 7 }) };
                    s.speed = opts.speed || 1;
                    // { live: true, manche: 3 } : le robot commence à la manche 3
                    if (opts.manche > 1) window.farandole.manche(opts.manche);
                    else startGame();
                    return 'Le robot joue (farandole.stop() pour l’arrêter).';
                }
                const t0 = performance.now();
                const w = simulate(day, { profile, seed: opts.seed ?? 7 });
                s.w = w;
                s.botPlayed = true;
                s.toastQ = [];
                s.toast = null;
                s.banner = null;
                w.events.length = 0;
                boardOf(w.m);
                finish();
                const R = s.results;
                const écrans = w.manches.filter(Boolean).length * 5;
                return { ...R.summary, réel: clock(w.time + écrans), calcul: `${Math.round(performance.now() - t0)} ms`, lignes: R.rows.map((r) => r.join(' : ')) };
            },
            stop: () => {
                s.auto = null;
                s.speed = 1;
                if (s.w) s.w.brain = null;
            },
            speed: (k = 1) => {
                s.speed = k;
            },
            finish: () => {
                if (!s.w) startGame();
                finish();
            },
            // une autre date (une autre banquise) : AAAA-MM-JJ
            newDay: (d) => {
                day = d;
                boards.length = 0;
                setPhase('title');
                return d;
            },
            game
        };
    }
    return game;
}

export default function FarandoleGame({ onScore, onStart, now, onExit }) {
    // Date figée à l'ouverture : l'horloge du site avance chaque minute, la partie ne doit pas redémarrer
    const [start] = useState(() => now || new Date());
    // téléphone tenu droit : portrait (plateau en haut, croix en bas), à la hauteur que laisse l'écran ; sinon paysage
    const [dims] = useState(() => {
        if (typeof window === 'undefined' || window.innerHeight <= window.innerWidth * 1.1) return { w: 800, h: 450 };
        // la place laissée par la fenêtre du jeu (le bouton Pause est dans le jeu : rien en dessous)
        const st = document.querySelector('.game-stage');
        const aw = st && st.clientWidth > 100 ? st.clientWidth : window.innerWidth - 38;
        const ah = st && st.clientHeight > 100 ? st.clientHeight : window.innerHeight - 190;
        return { w: 480, h: Math.round(clamp((480 * ah) / Math.max(200, aw), 760, 900)) };
    });
    const exitRef = useRef(onExit);
    exitRef.current = onExit;
    const create = useCallback((api) => createFarandole(api, { now: start, onExit: () => exitRef.current && exitRef.current() }), [start]);
    return <GameCanvas pausable pauseInside={dims.h > dims.w} fixedStep width={dims.w} height={dims.h} create={create} onScore={onScore} onStart={onStart} label="La Farandole de Flocon" />;
}
