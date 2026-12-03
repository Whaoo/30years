import { useCallback, useRef, useState } from 'react';
import GameCanvas from '../GameCanvas';
import { DISPLAY, clamp, roundRect, text, TAU } from '../draw';
import { getBest } from '../scores';
import { scoreCode } from '../../december/seed';
import { drawButton, drawResults, gradeFor, hitButton } from '../../december/results';
import { firstTryOfDay, loadQuest, markWon, passCode } from '../../december/quest';
import { BELT_L, BELT_R, K, ONE_L, ONE_R, ROLES, STEPS_PER_TICK, TPS, WATER, assign, buildLevel, check, createWorld, ring, step } from './engine';
import { DESIGNS, SLOTS, makePlan } from './levels';
import { SOLUTIONS } from './solutions';
import { GRADES, PROFILES, botPlan, levelPts as ptsOf, scoreParts as partsOf } from './score';
import { ARCH, HATCH, SPR, makeArch, makeCave, makeCounterIcon, makeHalo, makeHatch, makeIcicles, makePenguins, makeRoleIcon, makeShard, makeTerrain } from './art';

/* global __TEST_MODE__ */

// « À la queue leu leu » (identifiant `mings`) : grand jeu de décembre, ~4 à 5 min. Les petits de l'école du village
// veulent voir l'éclat de l'Étoile tombé au fond des grottes de glace : ils sortent de la trappe en file et marchent
// tout droit, font demi-tour contre un mur, tombent dans le vide. On leur donne des rôles (en nombre limité) pour
// qu'assez d'entre eux arrivent à l'arche de l'éclat. Six grottes (levels.js), du tutoriel au cœur de la grotte ;
// un manchot qui tombe de trop haut ou dans l'eau glacée « rentre au chaud » (perdu pour le niveau).
// Moteur au pixel et au tic (engine.js), dessins préparés hors écran (art.js), solutions vérifiées (solutions.js).
// Barème et mentions : score.js (40 par manchot arrivé, objectifs, rôles économisés, premier coup, temps de marche).

const ID = 'mings';
const SPEEDS = [1, 2, 4];
const END_DELAY = 1.3;
const fmt = (n) => Math.round(n).toLocaleString('fr-FR');
const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

export const ROLE_INFO = {
    halte: { name: 'Halte !', short: 'Halte !', desc: 'Il s’arrête, nageoires écartées : les autres font demi-tour. Reclique sur lui (Halte ! choisi) pour le laisser repartir.' },
    escalier: { name: 'Escalier', short: 'Escalier', desc: 'Il pose 12 marches de glace qui montent devant lui.' },
    pelle: { name: 'Pelle', short: 'Pelle', desc: 'Il creuse tout droit vers le bas.' },
    pioche: { name: 'Pioche', short: 'Pioche', desc: 'Il creuse un tunnel droit devant lui.' },
    toboggan: { name: 'Toboggan', short: 'Toboggan', desc: 'Il creuse en pente, vers le bas et en avant.' },
    crampons: { name: 'Crampons', short: 'Crampons', desc: 'Il grimpe aux murs (pour tout le niveau). Un plafond le fait retomber.' },
    planeur: { name: 'Planeur', short: 'Planeur', desc: 'Son écharpe s’ouvre : il descend tout doucement, plus de chute trop haute.' }
};

// Ce que chaque grotte apprend (carte avant le niveau) et ce qu'en dit Mamie Banquise
const CARDS = [
    {
        lines: [['trappe', 'Les petits sortent de la trappe et marchent tout seuls. Un mur : demi-tour.'], ['arche', 'Guide-en assez jusqu’à l’arche de l’éclat.'], ['pelle', 'Choisis un rôle en bas, puis clique sur un manchot.']],
        mamie: 'Mes petits veulent voir l’éclat au fond des grottes. Montre-leur le chemin !'
    },
    {
        lines: [['eau', 'Eau glacée : qui tombe dedans rentre au chaud (perdu pour ce niveau).'], ['escalier', ROLE_INFO.escalier.desc], ['halte', ROLE_INFO.halte.desc]],
        mamie: 'Pas de baignade aujourd’hui : un bel escalier, et tout le monde attend son tour.'
    },
    {
        lines: [['roche', 'Roche : rien ne l’entame. Une chute de plus de cinq fois sa taille : rentré au chaud.'], ['pioche', ROLE_INFO.pioche.desc], ['toboggan', ROLE_INFO.toboggan.desc]],
        mamie: 'La neige se creuse, la roche non. Et on ne saute pas de trop haut !'
    },
    {
        lines: [['fine', 'Glace fine : elle casse derrière le premier qui la traverse.'], ['planeur', ROLE_INFO.planeur.desc]],
        mamie: 'Un éclaireur avec son écharpe, et les autres suivront sans bobo.'
    },
    {
        lines: [['striee', 'Glace striée : elle ne se creuse que dans le sens des flèches.'], ['crampons', ROLE_INFO.crampons.desc]],
        mamie: 'Par-dessus, puis par l’autre côté : il y a toujours un chemin.'
    },
    {
        lines: [['tapis', 'Tapis roulant de neige : il emporte les marcheurs ; à contresens, on fait du sur-place.'], ['arche', 'Tout ce que tu as appris, et l’éclat de l’Étoile au bout du chemin !']],
        mamie: 'Le cœur de la grotte… L’éclat est là, tout au fond. Courage, mes petits !'
    }
];

const WHY = {
    épuisé: (r) => `Plus de « ${ROLE_INFO[r].name} » pour cette grotte.`,
    tombe: () => 'Il tombe : attends qu’il touche le sol.',
    grimpe: () => 'Il grimpe : attends qu’il soit en haut.',
    'le fait déjà': () => 'Il le fait déjà.',
    roche: () => 'La Pelle n’entame pas la roche.',
    'a déjà ses crampons': () => 'Il a déjà ses crampons.',
    'a déjà son planeur': () => 'Il a déjà son planeur.',
    personne: () => ''
};

const SHORT_WHY = {
    épuisé: (r) => `Plus de ${ROLE_INFO[r].short}`,
    tombe: () => 'Il tombe',
    grimpe: () => 'Il grimpe',
    'le fait déjà': () => 'Déjà fait',
    roche: () => 'Roche !',
    'a déjà ses crampons': () => 'Déjà fait',
    'a déjà son planeur': () => 'Déjà fait'
};

const LOST_TEXT = { eau: 'Plouf ! Au chaud', chute: 'Trop haut ! Au chaud', bas: 'Au chaud', halte: 'Au chaud', cloche: 'Au chaud', nuit: 'Au chaud' };

function createMings(api, props) {
    const W = api.width;
    const H = api.height;
    const portrait = H > W;
    const now = props.now || new Date();
    let plan = makePlan(now);
    let day = plan.day;
    const coarse = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const NL = SLOTS.length;

    // ---------------------------------------------------------------- images préparées une fois
    const cave = makeCave(W, H);
    const peng = makePenguins();
    const icons = {};
    ROLES.forEach((r) => {
        icons[r] = makeRoleIcon(r);
    });
    const cicons = { trappe: makeCounterIcon('trappe'), arche: makeCounterIcon('arche'), igloo: makeCounterIcon('igloo') };
    const hatch = [makeHatch(false), makeHatch(true)];
    const arch = [makeArch(false), makeArch(true)];
    const haloGold = makeHalo('255,214,90');
    const haloWarm = makeHalo('255,180,90', 0.5);
    const shard = makeShard();
    const swatch = {};
    function swatchFor(kind) {
        // petites vignettes des matières (cartes des grottes)
        if (swatch[kind]) return swatch[kind];
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 64;
        const x = c.getContext('2d');
        const sq = (col) => {
            x.fillStyle = col;
            roundRect(x, 6, 6, 52, 52, 10);
            x.fill();
        };
        if (kind === 'eau') {
            sq('#3f8fd8');
            x.fillStyle = '#a6ddff';
            x.fillRect(6, 24, 52, 5);
            x.fillStyle = 'rgba(255,255,255,0.5)';
            x.fillRect(14, 36, 16, 3);
            x.fillRect(34, 46, 14, 3);
        } else if (kind === 'roche') {
            sq('#4d5b7c');
            x.fillStyle = '#8494b6';
            x.fillRect(6, 14, 52, 5);
            x.fillStyle = '#3d4865';
            x.fillRect(16, 32, 20, 4);
            x.fillRect(30, 44, 18, 4);
        } else if (kind === 'fine') {
            sq('#d6f3fd');
            x.strokeStyle = '#5aa6d2';
            x.lineWidth = 2.5;
            x.beginPath();
            x.moveTo(14, 18);
            x.lineTo(28, 32);
            x.lineTo(22, 46);
            x.moveTo(28, 32);
            x.lineTo(46, 30);
            x.lineTo(52, 44);
            x.stroke();
        } else if (kind === 'striee') {
            sq('#79bfd6');
            x.strokeStyle = '#2f7898';
            x.lineWidth = 5;
            for (let k = 0; k < 2; k++) {
                x.beginPath();
                x.moveTo(40 - k * 18, 16);
                x.lineTo(24 - k * 18 + 6, 32);
                x.lineTo(40 - k * 18, 48);
                x.stroke();
            }
        } else if (kind === 'tapis') {
            sq('#2f3852');
            x.fillStyle = '#ffd36e';
            for (let k = 0; k < 3; k++) {
                x.beginPath();
                x.moveTo(14 + k * 14, 22);
                x.lineTo(24 + k * 14, 32);
                x.lineTo(14 + k * 14, 42);
                x.closePath();
                x.fill();
            }
        }
        swatch[kind] = c;
        return c;
    }
    function iconFor(kind) {
        if (ROLES.includes(kind)) return icons[kind];
        if (cicons[kind]) return cicons[kind];
        return swatchFor(kind);
    }
    // icônes des commandes (pause, vitesse, cloche, recommencer, zoom)
    const ctrlIcons = {};
    function ctrlIcon(kind) {
        if (ctrlIcons[kind]) return ctrlIcons[kind];
        const c = document.createElement('canvas');
        c.width = 72;
        c.height = 72;
        const x = c.getContext('2d');
        x.scale(2.25, 2.25);
        x.fillStyle = '#fff';
        x.strokeStyle = '#fff';
        x.lineCap = 'round';
        x.lineJoin = 'round';
        if (kind === 'pause') {
            roundRect(x, 9, 7, 5, 18, 1.5);
            x.fill();
            roundRect(x, 18, 7, 5, 18, 1.5);
            x.fill();
        } else if (kind === 'play') {
            x.beginPath();
            x.moveTo(10, 6);
            x.lineTo(25, 16);
            x.lineTo(10, 26);
            x.closePath();
            x.fill();
        } else if (kind === 'bell') {
            x.beginPath();
            x.moveTo(8, 23);
            x.quadraticCurveTo(10, 20, 10, 15);
            x.quadraticCurveTo(10, 7, 16, 7);
            x.quadraticCurveTo(22, 7, 22, 15);
            x.quadraticCurveTo(22, 20, 24, 23);
            x.closePath();
            x.fill();
            x.beginPath();
            x.arc(16, 25.5, 2.5, 0, TAU);
            x.fill();
            x.fillRect(15, 4, 2, 3);
        } else if (kind === 'restart') {
            x.lineWidth = 3;
            x.beginPath();
            x.arc(16, 16, 8.5, -0.4, Math.PI * 1.5);
            x.stroke();
            x.beginPath();
            x.moveTo(25, 3);
            x.lineTo(25.5, 12);
            x.lineTo(17, 10.5);
            x.closePath();
            x.fill();
        } else if (kind === 'plus' || kind === 'minus') {
            x.lineWidth = 3.4;
            x.beginPath();
            x.moveTo(8, 16);
            x.lineTo(24, 16);
            if (kind === 'plus') {
                x.moveTo(16, 8);
                x.lineTo(16, 24);
            }
            x.stroke();
        }
        ctrlIcons[kind] = c;
        return c;
    }

    // ---------------------------------------------------------------- mise en page
    const lay = (() => {
        if (!portrait) {
            const view = { x: 0, y: 38, w: W, h: H - 38 - 104 };
            const by = H - 100;
            return {
                view,
                top: 38,
                roles: ROLES.map((r, i) => ({ id: `role:${r}`, role: r, x: 8 + i * 68, y: by, w: 63, h: 92 })),
                ctrls: ['pause', 'speed', 'bell', 'restart'].map((k, i) => ({ id: k, x: 494 + i * 76, y: by, w: 70, h: 92 })),
                mini: { x: 494, y: by - 34, w: 298, h: 26 }
            };
        }
        const VH = H - 74 - 206;
        const view = { x: 0, y: 74, w: W, h: VH };
        const my = 74 + VH + 6;
        const ry = my + 36;
        const cy = ry + 92;
        return {
            view,
            top: 74,
            mini: { x: 10, y: my, w: W - 20, h: 28 },
            roles: ROLES.map((r, i) => ({ id: `role:${r}`, role: r, x: 6 + i * 67.3, y: ry, w: 62, h: 84 })),
            ctrls: ['pause', 'speed', 'minus', 'plus', 'bell', 'restart'].map((k, i) => ({ id: k, x: 6 + i * 78.5, y: cy, w: 72, h: H - cy - 8 }))
        };
    })();

    // ---------------------------------------------------------------- état
    const s = {
        phase: 'title', // title, card, play, end, outro, results
        phaseT: 0,
        t: 0,
        li: 0,
        L: null,
        w: null,
        terrain: null,
        deco: null,
        speed: 1,
        paused: false,
        acc: 0,
        role: 'pelle',
        view: { x: 0, y: 0, z: 2, zMin: 1, zMax: 4 },
        ptr: null, // position du pointeur (souris : survol ; doigt : visée)
        hover: null, // { i, ok, why } : le manchot visé
        aim: null, // doigt posé sur un manchot
        drag: null, // déplacement de la vue
        pinch: null,
        touches: new Map(),
        recs: [],
        attempts: [],
        firstOk: [],
        totalTicks: 0,
        realTime: 0,
        overT: 0,
        fx: [],
        pops: [],
        toast: null,
        confirm: null,
        buttons: [],
        hoverBtn: null,
        end: null,
        results: null,
        told: {},
        auto: null
    };

    // ---------------------------------------------------------------- vue (défilement, zoom)
    const sx = (x) => lay.view.x + (x - s.view.x) * s.view.z;
    const sy = (y) => lay.view.y + (y - s.view.y) * s.view.z;
    const wx = (x) => s.view.x + (x - lay.view.x) / s.view.z;
    const wy = (y) => s.view.y + (y - lay.view.y) / s.view.z;
    function clampView() {
        const v = s.view;
        if (!s.w) return;
        v.z = clamp(v.z, v.zMin, v.zMax);
        const vw = lay.view.w / v.z;
        const vh = lay.view.h / v.z;
        v.x = s.w.W <= vw ? (s.w.W - vw) / 2 : clamp(v.x, 0, s.w.W - vw);
        v.y = s.w.H <= vh ? (s.w.H - vh) / 2 : clamp(v.y, 0, s.w.H - vh);
    }
    function zoomAt(z, px, py) {
        const ax = wx(px);
        const ay = wy(py);
        s.view.z = clamp(z, s.view.zMin, s.view.zMax);
        s.view.x = ax - (px - lay.view.x) / s.view.z;
        s.view.y = ay - (py - lay.view.y) / s.view.z;
        clampView();
    }
    const fits = () => s.w && s.w.W * s.view.z <= lay.view.w + 0.5;
    function initView() {
        const L = s.w;
        const zFit = Math.min(lay.view.h / L.H, lay.view.w / L.W);
        if (!portrait) {
            s.view.zMin = Math.min(zFit, 1.5);
            s.view.zMax = 4;
            s.view.z = Math.max(zFit, 1.7);
        } else {
            s.view.zMin = Math.min(lay.view.w / L.W, lay.view.h / L.H);
            s.view.zMax = Math.max(lay.view.h / L.H, 3.4);
            s.view.z = Math.min(2.6, lay.view.h / L.H);
        }
        // la trappe au tiers de l'écran, du côté où partent les manchots
        const vw = lay.view.w / s.view.z;
        s.view.x = L.L.spawn[0] - (L.L.dir > 0 ? vw * 0.3 : vw * 0.7);
        s.view.y = 0;
        clampView();
    }

    // ---------------------------------------------------------------- partie
    function start() {
        api.reportStart(); // une partie commence : elle compte dès lors comme un essai officiel (jeux de porte)
        Object.assign(s, { li: 0, recs: [], attempts: [], firstOk: [], totalTicks: 0, realTime: 0, results: null, told: {}, fx: [], pops: [] });
        openCard(0);
    }
    function openCard(i) {
        s.li = i;
        s.phase = 'card';
        s.phaseT = 0;
    }
    function levelSpec(i = s.li) {
        const lv = plan.levels[i];
        return { lv, def: DESIGNS[lv.id] };
    }
    function startLevel() {
        const { lv, def } = levelSpec();
        s.L = buildLevel(def, { mirror: lv.mirror, n: lv.n, roles: lv.roles, need: lv.need });
        s.w = createWorld(s.L);
        s.terrain = makeTerrain(s.w);
        s.deco = decoFor(s.w);
        s.icicles = makeIcicles(s.w);
        s.attempts[s.li] = (s.attempts[s.li] || 0) + 1;
        Object.assign(s, { speed: 1, paused: false, acc: 0, overT: 0, fx: [], pops: [], toast: null, confirm: null, hover: null, aim: null, drag: null, pinch: null, end: null });
        const firstNew = SLOTS[s.li].roles.find((r) => s.w.roles[r] > 0);
        s.role = firstNew || ROLES.find((r) => s.w.roles[r] > 0) || 'halte';
        initView();
        s.phase = 'play';
        s.phaseT = 0;
        if (s.li === 0 && s.attempts[0] === 1) say(coarse ? 'Touche « Pelle » en bas, puis un manchot sur la neige.' : 'Choisis « Pelle » en bas (touche 3), puis clique sur un manchot sur la neige.', 6);
    }
    // les tapis et l'eau du niveau (pour les animer) : segments de surface
    function decoFor(w) {
        const belts = [];
        const waters = [];
        const arrows = [];
        for (let k = 0, y = 4; y < w.H; y += 9, k++) {
            for (let x = 3 + (k % 2) * 4; x < w.W; x += 9) {
                const t = w.m[y * w.W + x];
                if (t === ONE_L || t === ONE_R) arrows.push({ x, y, d: t === ONE_R ? 1 : -1, t });
            }
        }
        for (let y = 0; y < w.H; y++) {
            let x = 0;
            while (x < w.W) {
                const t = w.m[y * w.W + x];
                const above = y > 0 ? w.m[(y - 1) * w.W + x] : 0;
                if ((t === BELT_L || t === BELT_R) && above !== t) {
                    let x1 = x;
                    while (x1 + 1 < w.W && w.m[y * w.W + x1 + 1] === t) x1++;
                    belts.push({ x0: x, x1, y, d: t === BELT_R ? 1 : -1 });
                    x = x1 + 1;
                } else if (t === WATER && above !== WATER) {
                    let x1 = x;
                    while (x1 + 1 < w.W && w.m[y * w.W + x1 + 1] === WATER && w.m[(y - 1) * w.W + x1 + 1] !== WATER) x1++;
                    waters.push({ x0: x, x1, y });
                    x = x1 + 1;
                } else x++;
            }
        }
        return { belts, waters, arrows };
    }

    function attemptResult() {
        const w = s.w;
        const ok = w.saved >= w.L.need;
        const rolesLeft = ROLES.reduce((a, r) => a + w.roles[r], 0);
        return { saved: w.saved, n: w.n, need: w.L.need, ok, full: w.saved === w.n, rolesLeft: ok ? rolesLeft : 0, ticks: w.tick };
    }
    const levelPts = (r, li) => ptsOf(r, !!s.firstOk[li]);
    function openEnd() {
        const r = attemptResult();
        if (r.ok && s.attempts[s.li] === 1) s.firstOk[s.li] = true;
        const prev = s.recs[s.li];
        const better = !prev || levelPts({ ...r }, s.li) >= levelPts(prev, s.li);
        if (better) s.recs[s.li] = r;
        s.end = { r, pts: levelPts(r, s.li), kept: !better };
        s.phase = 'end';
        s.phaseT = 0;
    }
    function nextLevel() {
        if (s.li >= NL - 1) {
            const last = s.recs[NL - 1];
            if (last && last.ok) {
                s.phase = 'outro';
                s.phaseT = 0;
            } else finish();
            return;
        }
        openCard(s.li + 1);
    }
    const scoreParts = () => partsOf(s.recs, s.firstOk, s.totalTicks / TPS);
    function finish() {
        const P = scoreParts();
        const best = getBest(ID);
        const isRecord = api.reportScore(P.score) || false;
        const official = firstTryOfDay(ID, day, P.score);
        markWon(ID, P.score);
        const pct = s.recs.map((r) => (r ? Math.round((100 * r.saved) / r.n) : 0));
        const grade = gradeFor(P.score, GRADES);
        s.results = {
            title: P.goals === NL ? 'Tout le monde a vu l’éclat !' : 'Fin de la sortie',
            subtitle: `Grottes du ${day.split('-').reverse().slice(0, 2).join('/')} · ${P.goals} objectif${P.goals > 1 ? 's' : ''} sur ${NL}`,
            score: P.score,
            stars: 1 + (P.goals >= NL ? 1 : 0) + (P.fulls >= 4 && P.goals >= NL ? 1 : 0),
            grade,
            rows: [
                ['Manchots à l’arche', `${P.saved} / ${P.total}  ·  + ${fmt(P.parts.saved)}`],
                ['Par grotte', pct.map((p) => `${p}`).join(' · ') + ' %'],
                [`Objectifs atteints (${P.fulls} à 100 %)`, `${P.goals} / ${NL}  ·  + ${fmt(P.parts.goals)}`],
                ['Rôles économisés', `${P.rolesLeft}  ·  + ${fmt(P.parts.roles)}`],
                ['Du premier coup', `${P.firsts} / ${NL}  ·  + ${fmt(P.parts.firsts)}`],
                ['Temps de marche', `${clock(P.sec)}  ·  + ${fmt(P.parts.time)}`]
            ],
            best,
            isRecord,
            official,
            code: `${scoreCode(ID, day, P.score)} · passage ${passCode(ID)}`,
            buttons: [{ id: 'replay', label: 'Rejouer' }, { id: 'exit', label: props.onExit ? 'Quête ▸' : 'Fermer', primary: true }],
            summary: { score: P.score, grade, parts: P.parts, saved: P.saved, total: P.total, goals: P.goals, fulls: P.fulls, firsts: P.firsts, rolesLeft: P.rolesLeft, simTime: Math.round(P.sec), realTime: Math.round(s.realTime), pct, attempts: s.attempts.slice() }
        };
        s.phase = 'results';
        s.phaseT = 0;
    }

    // ---------------------------------------------------------------- ordres du joueur
    function say(str, dur = 2.6, color = '#ffffff') {
        if (!str) return;
        s.toast = { text: str, t: 0, dur, color };
    }
    function selectRole(r) {
        if (!s.w) return;
        s.role = r;
        if (s.w.roles[r] <= 0) say(WHY['épuisé'](r), 2, '#ffd0c4');
    }
    function giveRole(i) {
        const w = s.w;
        const role = s.role;
        const r = assign(w, i, role);
        const p = w.pens[i];
        if (!r.ok) {
            const msg = WHY[r.why] ? WHY[r.why](role) : r.why;
            if (msg) say(msg, 2, '#ffd0c4');
            return false;
        }
        s.fx.push({ k: 'ring', x: p.x, y: p.y - 5, t: 0, max: 0.45, color: r.release ? '#7be0a3' : '#ffd36e' });
        s.given = { i, t: s.t };
        pop(p.x, p.y - 12, r.release ? 'Il repart !' : ROLE_INFO[role].short, r.release ? '#7be0a3' : '#ffd36e');
        if (role === 'halte' && !r.release && !s.told.halte) {
            s.told.halte = true;
            say(coarse ? 'Pour le laisser repartir : Halte ! choisi, retouche-le.' : 'Pour le laisser repartir : Halte ! choisi, reclique sur lui.', 3.4);
        }
        return true;
    }
    function targetAt(px, py) {
        const w = s.w;
        if (!w || !inView(px, py)) return null;
        const X = wx(px);
        const Y = wy(py);
        const R = (coarse ? 30 : 18) / s.view.z;
        const f = s.acc / STEPS_PER_TICK;
        let best = null;
        let bestD = Infinity;
        for (const p of w.pens) {
            if (p.out) continue;
            const x = p.ox + (p.x - p.ox) * f;
            const y = p.oy + (p.y - p.oy) * f - 5;
            const dx = Math.abs(X - x);
            const dy = Math.abs(Y - y);
            if (dx > R + 2 || dy > R + 6) continue;
            const why = check(w, p.i, s.role);
            const d = dx * dx + dy * dy * 0.5 - (why ? 0 : 1e5);
            if (d < bestD) {
                bestD = d;
                best = { i: p.i, ok: !why, why };
            }
        }
        return best;
    }
    const inView = (x, y) => x >= lay.view.x && x <= lay.view.x + lay.view.w && y >= lay.view.y && y <= lay.view.y + lay.view.h;
    function confirmOr(id, label, fn) {
        if (s.confirm && s.confirm.id === id && s.confirm.t < 2.6) {
            s.confirm = null;
            fn();
        } else {
            s.confirm = { id, t: 0 };
            say(label, 2.6, '#ffd36e');
        }
    }
    function bell() {
        confirmOr('bell', coarse ? 'La cloche du goûter ? Retouche pour finir la grotte.' : 'La cloche du goûter ? Reclique (ou C) : ceux qui restent rentrent au chaud.', () => ring(s.w, 'cloche'));
    }
    function restart() {
        confirmOr('restart', coarse ? 'Recommencer la grotte ? Retouche pour confirmer.' : 'Recommencer la grotte ? Reclique (ou R) pour confirmer.', () => startLevel());
    }
    function togglePause() {
        s.paused = !s.paused;
        if (s.paused && !s.told.pause) {
            s.told.pause = true;
            say('En pause, tu peux donner des rôles tranquillement.', 2.6);
        }
    }
    function cycleSpeed() {
        s.speed = SPEEDS[(SPEEDS.indexOf(s.speed) + 1) % SPEEDS.length];
        if (s.paused) s.paused = false;
    }

    // ---------------------------------------------------------------- effets
    function burst(x, y, n, colors, v = 30, up = -20) {
        for (let k = 0; k < n && s.fx.length < 220; k++) {
            const a = Math.random() * TAU;
            const sp = v * (0.3 + Math.random() * 0.7);
            s.fx.push({ k: 'p', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7 + up * Math.random(), t: 0, max: 0.4 + Math.random() * 0.4, color: colors[k % colors.length], r: 0.6 + Math.random() * 0.7 });
        }
    }
    function pop(x, y, str, color) {
        s.pops.push({ x, y, str, color, t: 0 });
        if (s.pops.length > 12) s.pops.shift();
    }
    function handleEvents() {
        const w = s.w;
        for (const e of w.ev) {
            if (e.k === 'dig') burst(e.x, e.y, 3, ['#ffffff', '#dfeaf6'], 26, -30);
            else if (e.k === 'brick') burst(e.x, e.y, 2, ['#bfe9ff', '#ffffff'], 16, -10);
            else if (e.k === 'clink') {
                burst(e.x, e.y, 5, ['#ffd36e', '#ffffff'], 30, -20);
                pop(e.x, e.y - 6, 'Tchonk !', '#c9d4e6');
            } else if (e.k === 'saved') {
                burst(e.x, e.y - 6, 10, ['#ffd36e', '#ffffff', '#9fe1f1'], 34, -40);
            } else if (e.k === 'lost') {
                if (e.why === 'eau') {
                    burst(e.x, e.y, 14, ['#a6ddff', '#ffffff', '#3f8fd8'], 40, -60);
                    s.fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, max: 0.6, color: '#d8f0ff' });
                }
                if (e.why !== 'halte' && e.why !== 'cloche' && e.why !== 'nuit') pop(e.x, e.y - 12, LOST_TEXT[e.why] || 'Au chaud', '#ffc7a8');
            } else if (e.k === 'break') {
                for (let x = e.x0; x <= e.x1; x += 3) burst(x, e.y, 2, ['#d6f3fd', '#ffffff', '#a9def3'], 22, 10);
            } else if (e.k === 'crack') burst(e.x, e.y, 6, ['#ffffff', '#d6f3fd'], 20, -10);
            else if (e.k === 'bump') pop(e.x, e.y - 12, 'Aïe !', '#c9d4e6');
        }
        w.ev.length = 0;
        if (w.dirty) {
            s.terrain.patch(w.dirty);
            w.dirty = null;
        }
    }

    // ---------------------------------------------------------------- boucle
    function simTick() {
        // robot de test : il s'arrête pile au tic de son prochain ordre
        if (s.auto && autoDue()) return false;
        step(s.w);
        s.totalTicks++;
        handleEvents();
        return true;
    }
    function update(dt) {
        s.t += dt;
        s.phaseT += dt;
        if (s.toast) {
            s.toast.t += dt;
            if (s.toast.t > s.toast.dur) s.toast = null;
        }
        if (s.confirm) {
            s.confirm.t += dt;
            if (s.confirm.t > 2.6) s.confirm = null;
        }
        for (let i = s.fx.length - 1; i >= 0; i--) {
            const f = s.fx[i];
            f.t += dt;
            if (f.k === 'p') {
                f.x += f.vx * dt;
                f.y += f.vy * dt;
                f.vy += 90 * dt;
            }
            if (f.t >= f.max) s.fx.splice(i, 1);
        }
        for (let i = s.pops.length - 1; i >= 0; i--) {
            s.pops[i].t += dt;
            s.pops[i].y -= 8 * dt;
            if (s.pops[i].t > 1.2) s.pops.splice(i, 1);
        }
        if (s.phase !== 'title' && s.phase !== 'results') s.realTime += dt;
        if (s.auto) autopilot(dt);
        if (s.phase === 'play') {
            const w = s.w;
            if (!s.paused && !w.over) {
                s.acc += s.speed;
                while (s.acc >= STEPS_PER_TICK && !w.over) {
                    if (!simTick()) {
                        s.acc = 0;
                        break;
                    }
                    s.acc -= STEPS_PER_TICK;
                }
            }
            if (w.over) {
                s.acc = 0;
                s.overT += dt;
                if (s.overT > END_DELAY) openEnd();
            }
        } else if (s.phase === 'outro') {
            if (s.phaseT > 3.2) finish();
        }
    }

    // ---------------------------------------------------------------- dessin : la grotte en jeu
    function drawWorld(ctx) {
        const w = s.w;
        const z = s.view.z;
        const L = w.L;
        const f = s.paused || w.over ? 1 : s.acc / STEPS_PER_TICK;
        const V = lay.view;
        ctx.save();
        ctx.beginPath();
        ctx.rect(V.x, V.y, V.w, V.h);
        ctx.clip();
        // le fond du niveau, puis le terrain (pixels agrandis, sans lissage)
        ctx.fillStyle = 'rgba(70,110,170,0.16)';
        ctx.fillRect(sx(0), sy(0), w.W * z, w.H * z);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(s.terrain.c, sx(0), sy(0), w.W * z, w.H * z);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(s.icicles, sx(0), sy(0), w.W * z, w.H * z);
        // l'eau qui ondule, les tapis qui défilent
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        for (const wa of s.deco.waters) {
            for (let x = wa.x0 + ((s.t * 6) % 8); x < wa.x1 - 2; x += 8) ctx.fillRect(sx(x), sy(wa.y + 1 + Math.sin(s.t * 3 + x) * 0.6), z * 3, Math.max(1, z * 0.5));
        }
        ctx.fillStyle = '#ffd36e';
        for (const b of s.deco.belts) {
            const off = (((s.t * 20 * b.d) % 6) + 6) % 6;
            for (let x = b.x0 + off; x <= b.x1 - 1; x += 6) {
                const X = sx(x);
                const Y = sy(b.y);
                ctx.beginPath();
                ctx.moveTo(X, Y + 0.2 * z);
                ctx.lineTo(X + b.d * 1.6 * z, Y + z);
                ctx.lineTo(X, Y + 1.8 * z);
                ctx.closePath();
                ctx.fill();
            }
        }
        // glace striée : une flèche blanche sur chaque bloc qui reste
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = Math.max(1.2, z * 0.6);
        ctx.beginPath();
        for (const a of s.deco.arrows) {
            if (w.m[a.y * w.W + a.x] !== a.t) continue;
            const X = sx(a.x + 0.5);
            const Y = sy(a.y + 0.5);
            ctx.moveTo(X - a.d * z * 1.4, Y - z * 2);
            ctx.lineTo(X + a.d * z * 1.4, Y);
            ctx.lineTo(X - a.d * z * 1.4, Y + z * 2);
        }
        ctx.stroke();
        // glace fine : les fissures, et le tremblement avant la casse
        for (const pl of w.plates) {
            if (pl.state === 2) continue;
            const shake = pl.state === 1 ? Math.sin(s.t * 70) * z * 0.4 : 0;
            ctx.strokeStyle = pl.state === 1 ? 'rgba(40,90,140,0.9)' : 'rgba(80,150,200,0.55)';
            ctx.lineWidth = Math.max(1, z * 0.35);
            ctx.beginPath();
            for (let x = pl.x0 + 3; x < pl.x1 - 2; x += 7) {
                ctx.moveTo(sx(x) + shake, sy(pl.y0));
                ctx.lineTo(sx(x + 2) + shake, sy(pl.y0 + 1.5));
                ctx.lineTo(sx(x + 1) + shake, sy(pl.y1 + 1));
            }
            ctx.stroke();
        }
        // la trappe (et sa chaîne), l'arche de l'éclat
        const [hx, hy] = L.spawn;
        ctx.strokeStyle = 'rgba(200,215,235,0.6)';
        ctx.lineWidth = Math.max(1, z * 0.5);
        ctx.beginPath();
        ctx.moveTo(sx(hx + 0.5), sy(0));
        ctx.lineTo(sx(hx + 0.5), sy(hy - 9 - HATCH.h + 1));
        ctx.stroke();
        const open = w.tick >= K.open - 4 ? 1 : 0;
        ctx.drawImage(hatch[open], sx(hx + 0.5) - (HATCH.w / 2) * z, sy(hy - 9) - HATCH.h * z + z * 1.5, HATCH.w * z, HATCH.h * z);
        const [ex, ey] = L.exit;
        const final = s.li === NL - 1;
        const hs = (final ? 34 : 26) * z * (1 + Math.sin(s.t * 3) * 0.05);
        ctx.drawImage(haloWarm, sx(ex + 0.5) - hs / 2, sy(ey - 8) - hs / 2, hs, hs);
        ctx.drawImage(arch[final ? 1 : 0], sx(ex + 0.5) - (ARCH.w / 2) * z, sy(ey + 1) - ARCH.h * z, ARCH.w * z, ARCH.h * z);
        if (final) {
            const bob = Math.sin(s.t * 2.4) * z * 0.8;
            const gs = 16 * z;
            ctx.drawImage(haloGold, sx(ex + 0.5) - gs / 2, sy(ey - 26) - gs / 2 + bob, gs, gs);
            ctx.drawImage(shard, sx(ex + 0.5) - 2.6 * z, sy(ey - 30) + bob, 5.2 * z, 6.7 * z);
        }
        // les manchots
        const hov = s.hover;
        for (const p of w.pens) drawPenguin(ctx, p, f, hov && hov.i === p.i);
        // effets
        for (const e of s.fx) {
            const k = e.t / e.max;
            if (e.k === 'p') {
                ctx.globalAlpha = 1 - k;
                ctx.fillStyle = e.color;
                const r = e.r * z;
                ctx.fillRect(sx(e.x) - r / 2, sy(e.y) - r / 2, r, r);
            } else if (e.k === 'ring') {
                ctx.globalAlpha = (1 - k) * 0.9;
                ctx.strokeStyle = e.color;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.ellipse(sx(e.x + 0.5), sy(e.y), z * (3 + k * 6), z * (3 + k * 6), 0, 0, TAU);
                ctx.stroke();
            }
        }
        ctx.globalAlpha = 1;
        for (const p of s.pops) {
            ctx.globalAlpha = Math.max(0, 1 - p.t / 1.2);
            text(ctx, p.str, sx(p.x + 0.5), sy(p.y), { size: portrait ? 15 : 13, weight: 800, align: 'center', color: p.color, shadow: true });
        }
        ctx.globalAlpha = 1;
        // le manchot visé
        if (hov && s.phase === 'play') drawTarget(ctx, hov, f);
        ctx.restore();
    }

    function poseOf(p) {
        const tk = s.w.tick;
        switch (p.st) {
            case 'walk':
                return (p.t >> 2) & 1 ? 'walk1' : 'walk0';
            case 'fall':
                return 'fall';
            case 'glide':
                return 'glide';
            case 'halte':
                return 'halte';
            case 'build':
                return p.t % K.brickT < 4 ? 'build0' : 'build1';
            case 'shrug':
                return 'shrug';
            case 'pelle':
                return ((tk >> 1) & 1) ? 'pelle1' : 'pelle0';
            case 'pioche':
                return ((tk >> 1) & 1) ? 'pioche1' : 'pioche0';
            case 'toboggan':
                return ((tk >> 1) & 1) ? 'tobo1' : 'tobo0';
            case 'climb':
                return ((tk >> 2) & 1) ? 'climb1' : 'climb0';
            case 'exit':
                return (p.t >> 2) & 1 ? 'exit1' : 'exit0';
            case 'dazed':
                return 'dazed';
            default:
                return (p.t >> 3) & 1 ? 'wave1' : 'wave0';
        }
    }
    function drawPenguin(ctx, p, f, hovered) {
        if (p.hidden) return;
        const z = s.view.z;
        let x = p.ox + (p.x - p.ox) * f;
        let y = p.oy + (p.y - p.oy) * f;
        let alpha = 1;
        let sc = 1;
        if (p.out === 'saved') {
            const k = Math.min(1, (p.t + f) / 14);
            if (k >= 1) return;
            const [ex, ey] = s.w.L.exit;
            x += (ex - x) * k;
            y = ey - Math.sin(k * Math.PI) * 4;
            alpha = 1 - k * 0.9;
            sc = 1 - k * 0.35;
        } else if (p.out === 'lost') {
            if (p.why === 'eau' || p.why === 'bas') return;
            const dur = p.why === 'chute' ? 40 : 26;
            const k = (p.t + f) / dur;
            if (k >= 1) return;
            alpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
        }
        const pose = poseOf(p);
        const img = peng(p.i % 5, pose, p.dir < 0 ? -1 : 1);
        const w = SPR.w * z * sc;
        const h = SPR.h * z * sc;
        const X = sx(x + 0.5);
        const Y = sy(y + 1);
        if (hovered) {
            ctx.globalAlpha = 0.55;
            ctx.fillStyle = 'rgba(255,214,90,0.6)';
            ctx.beginPath();
            ctx.ellipse(X, Y, z * 4.2, z * 1.3, 0, 0, TAU);
            ctx.fill();
        }
        ctx.globalAlpha = alpha;
        ctx.drawImage(img, X - SPR.ax * z * sc, Y - SPR.ay * z * sc, w, h);
        // insignes : crampons, planeur ; marches qui restent
        if (!p.out) {
            let bx = X - (p.climber && p.glider ? 3.2 * z : 0);
            const by = Y - 14.5 * z;
            const bs = Math.max(9, 4.2 * z);
            if (p.climber) {
                ctx.drawImage(icons.crampons, bx - bs / 2, by - bs / 2, bs, bs);
                bx += 6.4 * z;
            }
            if (p.glider && p.st !== 'glide') ctx.drawImage(icons.planeur, bx - bs / 2, by - bs / 2, bs, bs);
            if (p.st === 'build' && p.bricks <= 4) {
                text(ctx, String(p.bricks), X + p.dir * 4 * z, Y - 12 * z, { size: Math.max(11, 4.4 * z), weight: 800, align: 'center', color: p.bricks <= 2 ? '#ff9b8a' : '#ffd36e', shadow: true });
            }
        } else if (p.out === 'lost' && p.why === 'chute') {
            // petites étoiles qui tournent
            for (let k = 0; k < 3; k++) {
                const a = s.t * 5 + (k * TAU) / 3;
                ctx.fillStyle = '#ffd36e';
                ctx.fillRect(X + Math.cos(a) * 3 * z - z / 2, Y - 11 * z + Math.sin(a) * 1.2 * z, z, z);
            }
        }
        ctx.globalAlpha = 1;
    }
    function drawTarget(ctx, hov, f) {
        const p = s.w.pens[hov.i];
        if (!p || p.out) return;
        const z = s.view.z;
        const x = sx(p.ox + (p.x - p.ox) * f + 0.5);
        const y = sy(p.oy + (p.y - p.oy) * f + 1);
        const col = hov.ok ? '#ffd36e' : '#ff8a7a';
        const hw = 5.5 * z;
        const top = y - 13.5 * z;
        const bot = y + 1.2 * z;
        const c = 2.6 * z;
        const pulse = 1 + Math.sin(s.t * 10) * 0.06;
        ctx.save();
        ctx.translate(x, (top + bot) / 2);
        ctx.scale(pulse, pulse);
        ctx.translate(-x, -(top + bot) / 2);
        ctx.strokeStyle = 'rgba(10,20,40,0.6)';
        ctx.lineWidth = 4;
        const corners = () => {
            ctx.beginPath();
            ctx.moveTo(x - hw, top + c);
            ctx.lineTo(x - hw, top);
            ctx.lineTo(x - hw + c, top);
            ctx.moveTo(x + hw - c, top);
            ctx.lineTo(x + hw, top);
            ctx.lineTo(x + hw, top + c);
            ctx.moveTo(x - hw, bot - c);
            ctx.lineTo(x - hw, bot);
            ctx.lineTo(x - hw + c, bot);
            ctx.moveTo(x + hw - c, bot);
            ctx.lineTo(x + hw, bot);
            ctx.lineTo(x + hw, bot - c);
            ctx.stroke();
        };
        corners();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        corners();
        ctx.restore();
        if (s.given && s.given.i === hov.i && s.t - s.given.t < 1) return;
        let label;
        if (hov.ok) label = p.st === 'halte' && s.role === 'halte' ? 'Repars !' : ROLE_INFO[s.role].short;
        else label = SHORT_WHY[hov.why] ? SHORT_WHY[hov.why](s.role) : hov.why;
        text(ctx, label, x, top - 5, { size: portrait ? 15 : 13, weight: 800, align: 'center', color: col, shadow: true });
    }

    // ---------------------------------------------------------------- dessin : interface
    function panel(ctx, x, y, w, h, r = 14, fill = 'rgba(8,16,42,0.86)') {
        roundRect(ctx, x, y, w, h, r);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();
    }
    function drawTop(ctx) {
        const w = s.w;
        ctx.fillStyle = 'rgba(6,12,32,0.82)';
        ctx.fillRect(0, 0, W, lay.top);
        const { def } = levelSpec();
        const sec = w.tick / TPS;
        const title = `Grotte ${s.li + 1}/${NL} · ${def.name}`;
        const counters = (x0, y, sz, withLabel) => {
            const items = [
                ['trappe', `${w.released}/${w.n}`, '#ffffff', ''],
                ['arche', `${w.saved} / ${w.L.need}`, w.saved >= w.L.need ? '#7be0a3' : '#ffd36e', withLabel ? 'objectif' : ''],
                ['igloo', `${w.lost}`, '#ffc7a8', withLabel ? 'au chaud' : '']
            ];
            let x = x0;
            items.forEach(([ic, val, col, lab]) => {
                ctx.drawImage(cicons[ic], x, y - sz + 2, sz, sz);
                text(ctx, val, x + sz + 4, y, { size: sz * 0.72, weight: 800, color: col, font: DISPLAY });
                ctx.font = `800 ${sz * 0.72}px ${DISPLAY}`;
                x += sz + 8 + ctx.measureText(val).width;
                if (lab) {
                    text(ctx, lab, x, y - 1, { size: 11, weight: 600, color: 'rgba(255,255,255,0.5)' });
                    ctx.font = `600 11px "DM Sans", system-ui, sans-serif`;
                    x += ctx.measureText(lab).width + 4;
                }
                x += 10;
            });
            return x;
        };
        if (!portrait) {
            text(ctx, title, 12, 25, { size: 16, weight: 800, font: DISPLAY });
            counters(344, 27, 24, true);
            text(ctx, clock(sec), W - 12, 26, { size: 17, weight: 800, align: 'right', font: DISPLAY, color: w.tick > w.limit - 20 * TPS ? '#ff9b8a' : '#ffffff' });
            if (s.speed > 1) text(ctx, `×${s.speed}`, W - 62, 26, { size: 15, weight: 800, align: 'right', color: '#ffd36e' });
        } else {
            text(ctx, title, 12, 28, { size: 19, weight: 800, font: DISPLAY });
            text(ctx, clock(sec), W - 12, 28, { size: 20, weight: 800, align: 'right', font: DISPLAY, color: w.tick > w.limit - 20 * TPS ? '#ff9b8a' : '#ffffff' });
            counters(12, 62, 28);
            text(ctx, `objectif ${w.L.need} sur ${w.n}`, W - 12, 60, { size: 14, weight: 600, align: 'right', color: 'rgba(255,255,255,0.6)' });
            if (s.speed > 1) text(ctx, `×${s.speed}`, W - 70, 28, { size: 17, weight: 800, align: 'right', color: '#ffd36e' });
        }
    }
    function drawBar(ctx) {
        const w = s.w;
        const btns = [];
        // les rôles
        lay.roles.forEach((b, i) => {
            const r = b.role;
            const n = w.roles[r];
            const sel = s.role === r;
            const off = n <= 0;
            const hovered = s.hoverBtn === b.id;
            roundRect(ctx, b.x, b.y, b.w, b.h, 12);
            ctx.fillStyle = sel ? 'rgba(255,211,110,0.24)' : hovered ? 'rgba(255,255,255,0.13)' : 'rgba(8,16,42,0.82)';
            ctx.fill();
            ctx.lineWidth = sel ? 2.5 : 1;
            ctx.strokeStyle = sel ? '#ffd36e' : 'rgba(255,255,255,0.14)';
            ctx.stroke();
            ctx.globalAlpha = off ? 0.32 : 1;
            const is = portrait ? 34 : 36;
            ctx.drawImage(icons[r], b.x + (b.w - is) / 2, b.y + (portrait ? 12 : 16), is, is);
            text(ctx, ROLE_INFO[r].short, b.x + b.w / 2, b.y + b.h - (portrait ? 10 : 12), { size: portrait ? 12.5 : 11.5, weight: 700, align: 'center', color: sel ? '#ffd36e' : '#ffffff' });
            ctx.globalAlpha = 1;
            // le nombre qui reste
            const cxp = b.x + b.w - 13;
            const cyp = b.y + 13;
            ctx.beginPath();
            ctx.arc(cxp, cyp, 11, 0, TAU);
            ctx.fillStyle = off ? 'rgba(255,255,255,0.12)' : sel ? '#ffd36e' : '#ffffff';
            ctx.fill();
            text(ctx, String(n), cxp, cyp + 5, { size: 14, weight: 800, align: 'center', color: off ? 'rgba(255,255,255,0.5)' : '#15122a', font: DISPLAY });
            if (!coarse) text(ctx, String(i + 1), b.x + 8, b.y + 16, { size: 11, weight: 700, color: 'rgba(255,255,255,0.45)' });
            btns.push(b);
        });
        // les commandes
        lay.ctrls.forEach((b) => {
            const hovered = s.hoverBtn === b.id;
            const confirm = s.confirm && s.confirm.id === b.id;
            const on = (b.id === 'pause' && s.paused) || (b.id === 'speed' && s.speed > 1);
            roundRect(ctx, b.x, b.y, b.w, b.h, 12);
            ctx.fillStyle = confirm ? 'rgba(232,56,79,0.5)' : on ? 'rgba(255,211,110,0.24)' : hovered ? 'rgba(255,255,255,0.13)' : 'rgba(8,16,42,0.82)';
            ctx.fill();
            ctx.lineWidth = on || confirm ? 2 : 1;
            ctx.strokeStyle = confirm ? '#ff8a7a' : on ? '#ffd36e' : 'rgba(255,255,255,0.14)';
            ctx.stroke();
            const label = { pause: s.paused ? 'Reprendre' : 'Pause', speed: 'Vitesse', bell: 'Cloche', restart: 'Recommencer', plus: 'Zoom +', minus: 'Zoom −' }[b.id];
            const small = b.h < 70;
            const is = small ? Math.min(26, b.h - 24) : 30;
            const iy = b.y + (small ? 4 : 16);
            if (b.id === 'speed') text(ctx, `×${s.speed}`, b.x + b.w / 2, iy + is * 0.8, { size: is * 0.8, weight: 800, align: 'center', font: DISPLAY, color: s.speed > 1 ? '#ffd36e' : '#ffffff' });
            else ctx.drawImage(ctrlIcon(b.id === 'pause' && s.paused ? 'play' : b.id), b.x + (b.w - is) / 2, iy, is, is);
            text(ctx, confirm ? 'Sûr ?' : label, b.x + b.w / 2, b.y + b.h - (small ? 6 : 12), { size: b.id === 'restart' ? 10.5 : 11.5, weight: 700, align: 'center', color: confirm ? '#ffd0c4' : '#ffffff' });
            if (!coarse) {
                const key = { pause: 'P', speed: 'F', bell: 'C', restart: 'R' }[b.id];
                if (key) text(ctx, key, b.x + 8, b.y + 16, { size: 11, weight: 700, color: 'rgba(255,255,255,0.45)' });
            }
            btns.push(b);
        });
        // la carte du niveau (quand il ne tient pas en entier)
        const m = lay.mini;
        if (m && (portrait || !fits())) {
            panel(ctx, m.x, m.y, m.w, m.h, 8, 'rgba(8,16,42,0.9)');
            // une bande : toute la largeur du niveau, la hauteur tassée
            const k = (m.w - 8) / w.W;
            const ky = (m.h - 6) / w.H;
            const mx = m.x + 4;
            const my = m.y + 3;
            ctx.drawImage(s.terrain.c, mx, my, w.W * k, w.H * ky);
            ctx.fillStyle = '#ffd36e';
            for (const p of w.pens) if (!p.out) ctx.fillRect(mx + p.x * k - 1.5, my + (p.y - 6) * ky - 2, 3, 4);
            ctx.fillStyle = '#7be0a3';
            ctx.fillRect(mx + w.L.exit[0] * k - 2, my + (w.L.exit[1] - 8) * ky - 2, 4, 5);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            const vw = lay.view.w / s.view.z;
            const vh = lay.view.h / s.view.z;
            ctx.strokeRect(mx + Math.max(0, s.view.x) * k, my + Math.max(0, s.view.y) * ky, Math.min(w.W, vw) * k, Math.min(w.H, vh) * ky);
            btns.push({ id: 'mini', x: m.x, y: m.y, w: m.w, h: m.h, mk: { mx, my, k } });
        }
        return btns;
    }
    function drawToast(ctx) {
        const T = s.toast;
        if (!T) return;
        const k = Math.min(1, T.t / 0.2, (T.dur - T.t) / 0.3);
        ctx.globalAlpha = Math.max(0, k);
        ctx.font = `700 ${portrait ? 16 : 14}px "DM Sans", system-ui, sans-serif`;
        const tw = Math.min(W - 24, ctx.measureText(T.text).width + 32);
        const y = lay.view.y + lay.view.h - (portrait ? 44 : 38);
        panel(ctx, (W - tw) / 2, y, tw, portrait ? 34 : 30, 15, 'rgba(8,16,42,0.9)');
        text(ctx, T.text, W / 2, y + (portrait ? 23 : 20), { size: portrait ? 16 : 14, weight: 700, align: 'center', color: T.color });
        ctx.globalAlpha = 1;
    }
    function drawPauseBanner(ctx) {
        if (!s.paused || s.phase !== 'play') return;
        const y = lay.view.y + 6;
        const msg = coarse ? 'Pause : donne des rôles tranquillement' : 'Pause : donne des rôles tranquillement (P pour reprendre)';
        ctx.font = `800 ${portrait ? 15 : 13}px "DM Sans", system-ui, sans-serif`;
        const tw = ctx.measureText(msg).width + 30;
        panel(ctx, (W - tw) / 2, y, tw, portrait ? 30 : 26, 13, 'rgba(255,211,110,0.9)');
        text(ctx, msg, W / 2, y + (portrait ? 20 : 18), { size: portrait ? 15 : 13, weight: 800, align: 'center', color: '#2a1d05' });
    }
    function drawTutorial(ctx) {
        // grotte 1 : une flèche vers la Pelle tant qu'aucun rôle n'est donné
        if (s.li !== 0 || s.w.used.pelle > 0 || s.phase !== 'play') return;
        const b = lay.roles[ROLES.indexOf('pelle')];
        const bob = Math.sin(s.t * 6) * 5;
        ctx.fillStyle = '#ffd36e';
        ctx.beginPath();
        ctx.moveTo(b.x + b.w / 2, b.y - 6 + bob);
        ctx.lineTo(b.x + b.w / 2 - 10, b.y - 20 + bob);
        ctx.lineTo(b.x + b.w / 2 + 10, b.y - 20 + bob);
        ctx.closePath();
        ctx.fill();
    }
    function drawEnd(ctx) {
        const E = s.end;
        const r = E.r;
        const k = Math.min(1, s.phaseT / 0.3);
        ctx.fillStyle = `rgba(6,10,26,${0.45 * k})`;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = k;
        const pw = portrait ? W - 30 : 440;
        const ph = r.ok ? 250 : 274;
        const px = (W - pw) / 2;
        const py = portrait ? lay.view.y + Math.max(10, (lay.view.h - ph) / 2) : (H - ph) / 2 - 20;
        panel(ctx, px, py, pw, ph, 22, 'rgba(14,22,50,0.96)');
        const pct = Math.round((100 * r.saved) / r.n);
        const why = s.w.why;
        const title = r.ok ? (r.full ? 'Tout le monde est arrivé !' : 'Objectif atteint !') : 'Pas assez de manchots…';
        text(ctx, title, W / 2, py + 40, { size: portrait ? 24 : 26, weight: 800, align: 'center', font: DISPLAY, color: r.ok ? '#ffd23f' : '#ffc7a8' });
        const sub = why === 'cloche' ? 'La cloche du goûter a sonné.' : why === 'nuit' ? 'La nuit est tombée sur la grotte.' : why === 'haltes' ? 'Les manchots en Halte ! sont rentrés au chaud.' : r.ok ? 'Bravo, mes petits !' : `Il en fallait ${r.need}. On réessaie ?`;
        text(ctx, sub, W / 2, py + 64, { size: 14, weight: 600, align: 'center', color: 'rgba(255,255,255,0.7)' });
        const rows = [
            ['Arrivés à l’arche', `${r.saved} / ${r.n}  (${pct} %, objectif ${Math.round((100 * r.need) / r.n)} %)`],
            ['Rôles économisés', r.ok ? `${r.rolesLeft}` : '—'],
            ['Temps de marche', clock(r.ticks / TPS)],
            ['Points de la grotte', `${fmt(E.pts)}${E.kept ? '  (ton essai précédent était meilleur)' : ''}`]
        ];
        rows.forEach(([a, b], i) => {
            const y = py + 98 + i * 25;
            text(ctx, a, px + 26, y, { size: 14, weight: 500, color: 'rgba(255,255,255,0.78)' });
            text(ctx, b, px + pw - 26, y, { size: 14, weight: 700, align: 'right', color: '#ffd36e' });
        });
        const last = s.li === NL - 1;
        const defs = r.ok
            ? [{ id: 'replayLevel', label: 'Rejouer' }, { id: 'next', label: last ? 'Le score ▸' : 'Grotte suivante ▸', primary: true }]
            : [{ id: 'skip', label: last ? 'Le score' : 'Continuer' }, { id: 'retry', label: 'Réessayer', primary: true }];
        const bw = portrait ? (pw - 60) / 2 : 170;
        const btns = defs.map((d, i) => ({ ...d, x: W / 2 - bw - 8 + i * (bw + 16), y: py + ph - 56, w: bw, h: 40 }));
        btns.forEach((b) => drawButton(ctx, b, s.hoverBtn === b.id));
        if (!r.ok) text(ctx, '« Continuer » garde ces manchots, sans le bonus de la grotte.', W / 2, py + ph - 68, { size: 11.5, weight: 600, align: 'center', color: 'rgba(255,255,255,0.5)' });
        ctx.globalAlpha = 1;
        return btns;
    }

    // ---------------------------------------------------------------- écrans : titre, carte, final
    const titleWalk = { pens: Array.from({ length: 7 }, (_, i) => ({ i, d: i * 26 })) };
    function drawTitle(ctx) {
        ctx.drawImage(cave, 0, 0, W, H);
        const z = portrait ? 3.4 : 3;
        const gy = portrait ? 520 : 318;
        // une bande de neige, la trappe, l'arche et la file qui marche
        ctx.fillStyle = '#e8f2fb';
        roundRect(ctx, 30, gy, W - 60, 14 * z * 0.5, 8);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(36, gy, W - 72, 3);
        const span = W - 60 - 40 * z;
        const x0 = 30 + 10 * z;
        ctx.drawImage(hatch[1], x0 - 10 * z * 0.8, gy - 26 * z, 20 * z * 0.8, 12 * z * 0.8);
        const ax = W - 30 - 13 * z;
        ctx.drawImage(haloWarm, ax - 18 * z, gy - 30 * z, 36 * z, 36 * z);
        ctx.drawImage(arch[1], ax - (ARCH.w / 2) * z, gy - ARCH.h * z, ARCH.w * z, ARCH.h * z);
        titleWalk.pens.forEach((p) => {
            const pos = (s.t * 22 + span - p.d) % (span + 60);
            if (pos > span) return;
            const fall = pos < 18;
            const x = x0 + pos;
            const y = fall ? gy - 18 * z + pos * z : gy;
            const img = peng(p.i % 5, fall ? 'fall' : Math.floor(s.t * 5 + p.i) % 2 ? 'walk1' : 'walk0', 1);
            ctx.drawImage(img, x - SPR.ax * z * 0.75, y - SPR.ay * z * 0.75, SPR.w * z * 0.75, SPR.h * z * 0.75);
        });
        const ty = portrait ? 120 : 78;
        text(ctx, 'À LA QUEUE', W / 2, ty, { size: portrait ? 46 : 44, weight: 800, font: DISPLAY, align: 'center', color: '#bfe3ff' });
        text(ctx, 'LEU LEU', W / 2, ty + (portrait ? 66 : 62), { size: portrait ? 66 : 64, weight: 800, font: DISPLAY, align: 'center', shadow: true });
        text(ctx, 'Les éclats de l’Étoile · les grottes de glace', W / 2, ty + (portrait ? 100 : 92), { size: portrait ? 17 : 15, weight: 700, align: 'center', color: '#ffd36e' });
        const rules = portrait
            ? ['Les petits de l’école sortent de la trappe', 'et marchent tout droit. Donne-leur des rôles', 'pour qu’assez d’entre eux arrivent à l’arche', 'de l’éclat. Six grottes, à ton rythme.']
            : ['Les petits de l’école sortent de la trappe et marchent tout droit. Donne-leur des rôles', 'pour qu’assez d’entre eux arrivent à l’arche de l’éclat. Six grottes, de plus en plus malignes.'];
        rules.forEach((l, i) => text(ctx, l, W / 2, (portrait ? 270 : 206) + i * (portrait ? 25 : 21), { size: portrait ? 17 : 15, weight: 600, align: 'center', color: 'rgba(255,255,255,0.86)' }));
        const yb = portrait ? 600 : 368;
        const btn = { id: 'play', label: 'Jouer', primary: true, x: W / 2 - 80, y: yb, w: 160, h: 44 };
        drawButton(ctx, btn, s.hoverBtn === 'play');
        const dd = day.split('-').reverse().slice(0, 2).join('/');
        text(ctx, `Grottes du ${dd} : les mêmes pour tout le monde aujourd’hui.`, W / 2, yb + 70, { size: portrait ? 14 : 13, weight: 600, align: 'center', color: 'rgba(255,255,255,0.7)' });
        const q = loadQuest();
        if (q.done[ID]?.score) text(ctx, `Ton meilleur score : ${fmt(q.done[ID].score)}`, W / 2, yb + 92, { size: portrait ? 15 : 13, weight: 700, align: 'center', color: '#7be0a3' });
        if (!coarse) text(ctx, 'Rôles : touches 1 à 7 · P pause · F accéléré · R recommencer', W / 2, H - 14, { size: 12, weight: 600, align: 'center', color: 'rgba(255,255,255,0.45)' });
        return [btn];
    }
    function wrap(ctx, str, x, y, maxW, lh, opts) {
        ctx.font = `${opts.weight || 600} ${opts.size}px "DM Sans", system-ui, sans-serif`;
        const words = str.split(' ');
        const rows = [];
        let line = '';
        words.forEach((wd) => {
            const tst = line ? `${line} ${wd}` : wd;
            if (ctx.measureText(tst).width > maxW && line) {
                rows.push(line);
                line = wd;
            } else line = tst;
        });
        if (line) rows.push(line);
        const y0 = opts.middle ? y - ((rows.length - 1) * lh) / 2 : y;
        rows.forEach((r, j) => text(ctx, r, x, y0 + j * lh, opts));
        return rows.length;
    }
    function drawCard(ctx) {
        ctx.drawImage(cave, 0, 0, W, H);
        const i = s.li;
        const { lv, def } = levelSpec(i);
        const C = CARDS[i];
        const pw = portrait ? W - 24 : 700;
        const ph = portrait ? H - 60 : 440;
        const px = (W - pw) / 2;
        const k = Math.min(1, s.phaseT / 0.3);
        const top = (H - ph) / 2 + (1 - k) * 20;
        ctx.globalAlpha = k;
        panel(ctx, px, top, pw, ph, 24, 'rgba(8,16,42,0.9)');
        text(ctx, i === NL - 1 ? 'La dernière grotte' : `Grotte ${i + 1} sur ${NL}`, W / 2, top + 36, { size: portrait ? 16 : 14, weight: 800, align: 'center', color: '#ffd36e' });
        text(ctx, def.name, W / 2, top + 74, { size: portrait ? 32 : 34, weight: 800, align: 'center', font: DISPLAY });
        const fs = portrait ? 17 : 15;
        const lh = portrait ? 62 : 46;
        const y0 = top + 98;
        C.lines.forEach(([ic, line], j) => {
            const y = y0 + j * lh;
            const is = portrait ? 44 : 38;
            ctx.drawImage(iconFor(ic), px + 24, y, is, is);
            wrap(ctx, line, px + 24 + is + 14, y + is / 2 + 5, pw - is - 64, fs + 4, { size: fs, weight: 600, color: 'rgba(255,255,255,0.92)', middle: true });
        });
        // les rôles de la grotte et l'objectif
        let y = y0 + C.lines.length * lh + (portrait ? 8 : 2);
        text(ctx, `Objectif : ${lv.need} manchots sur ${lv.n} à l’arche`, W / 2, y + 12, { size: portrait ? 16 : 15, weight: 800, align: 'center', color: '#7be0a3' });
        y += portrait ? 28 : 24;
        const avail = ROLES.filter((r) => lv.roles[r] > 0);
        const cell = portrait ? Math.min(64, (pw - 20) / Math.max(1, avail.length)) : 70;
        const rx = W / 2 - (avail.length * cell) / 2;
        avail.forEach((r, j) => {
            const is = 30;
            const cx = rx + j * cell + cell / 2;
            ctx.drawImage(icons[r], cx - is / 2, y, is, is);
            text(ctx, `${ROLE_INFO[r].short} ×${lv.roles[r]}`, cx, y + is + 15, { size: portrait ? 12 : 11.5, weight: 700, align: 'center', color: SLOTS[i].roles.includes(r) ? '#ffd36e' : 'rgba(255,255,255,0.8)' });
        });
        const my = top + ph - (portrait ? 122 : 92);
        const nl = wrap(ctx, `« ${C.mamie} »`, W / 2, my, pw - 60, fs + 4, { size: fs - 1, weight: 600, align: 'center', color: '#bfe3ff' });
        text(ctx, '— Mamie Banquise', W / 2, my + nl * (fs + 4) + 2, { size: portrait ? 14 : 12, weight: 700, align: 'center', color: 'rgba(255,255,255,0.55)' });
        const btn = { id: 'go', label: 'C’est parti !', primary: true, x: W / 2 - 80, y: top + ph - 58, w: 160, h: 42 };
        drawButton(ctx, btn, s.hoverBtn === 'go');
        ctx.globalAlpha = 1;
        return [btn];
    }
    function drawOutro(ctx) {
        const k = Math.min(1, s.phaseT / 0.4);
        ctx.fillStyle = `rgba(6,10,26,${0.5 * k})`;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = k;
        const pw = portrait ? W - 40 : 480;
        const y = H / 2 - 80;
        panel(ctx, W / 2 - pw / 2, y, pw, 150, 22, 'rgba(14,22,50,0.96)');
        ctx.drawImage(haloGold, W / 2 - 50, y - 50, 100, 100);
        ctx.drawImage(shard, W / 2 - 16, y - 26, 32, 41);
        text(ctx, 'L’éclat de l’Étoile !', W / 2, y + 58, { size: 32, weight: 800, font: DISPLAY, align: 'center', color: '#ffd23f' });
        wrap(ctx, '« Ils l’ont vu briller, et ils le rapportent au village. Bravo ! »', W / 2, y + 92, pw - 40, 19, { size: 15, weight: 600, align: 'center', color: '#bfe3ff' });
        text(ctx, '— Mamie Banquise', W / 2, y + 132, { size: 12, weight: 700, align: 'center', color: 'rgba(255,255,255,0.6)' });
        ctx.globalAlpha = 1;
    }

    function render(ctx) {
        s.hover = null;
        if (s.phase === 'title') {
            s.buttons = drawTitle(ctx);
            return;
        }
        if (s.phase === 'card') {
            s.buttons = drawCard(ctx);
            return;
        }
        ctx.drawImage(cave, 0, 0, W, H);
        if (!s.w) return;
        if (s.phase === 'play' && s.ptr && (s.ptr.mouse || s.aim)) s.hover = targetAt(s.ptr.x, s.ptr.y);
        drawWorld(ctx);
        drawTop(ctx);
        const bar = drawBar(ctx);
        drawTutorial(ctx);
        drawPauseBanner(ctx);
        drawToast(ctx);
        s.buttons = s.phase === 'play' ? bar : [];
        if (s.phase === 'end') s.buttons = drawEnd(ctx);
        if (s.phase === 'outro') drawOutro(ctx);
        if (s.phase === 'results' && s.results) s.buttons = drawResults(ctx, W, H, s.results, s.phaseT, s.hoverBtn);
    }

    // ---------------------------------------------------------------- commandes
    function press(b, x) {
        const id = b.id;
        if (id === 'play') start();
        else if (id === 'go') startLevel();
        else if (id.startsWith('role:')) selectRole(id.slice(5));
        else if (id === 'pause') togglePause();
        else if (id === 'speed') cycleSpeed();
        else if (id === 'bell') bell();
        else if (id === 'restart') restart();
        else if (id === 'plus') zoomAt(s.view.z * 1.25, lay.view.x + lay.view.w / 2, lay.view.y + lay.view.h / 2);
        else if (id === 'minus') zoomAt(s.view.z / 1.25, lay.view.x + lay.view.w / 2, lay.view.y + lay.view.h / 2);
        else if (id === 'mini') miniTo(b, x);
        else if (id === 'next') nextLevel();
        else if (id === 'replayLevel' || id === 'retry') startLevel();
        else if (id === 'skip') nextLevel();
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
    function miniTo(b, x) {
        const { mx, k } = b.mk;
        s.view.x = (x - mx) / k - lay.view.w / s.view.z / 2;
        clampView();
    }
    function pan(dx, dy) {
        s.view.x -= dx / s.view.z;
        s.view.y -= dy / s.view.z;
        clampView();
    }

    const game = {
        update,
        render,
        blur() {
            // la fenêtre perd le focus : pause (et on oublie les doigts posés)
            s.touches.clear();
            s.aim = null;
            s.drag = null;
            s.pinch = null;
            if (s.phase === 'play' && !s.auto) s.paused = true;
        },
        keyDown(code, repeat) {
            if (s.phase === 'title' || s.phase === 'card' || s.phase === 'end' || s.phase === 'results') {
                if ((code === 'Enter' || code === 'Space') && !repeat) {
                    const primary = (s.buttons || []).find((b) => b.primary);
                    if (primary && (s.phase !== 'results' || s.phaseT > 1) && (s.phase !== 'end' || s.phaseT > 0.4)) press(primary);
                }
                return;
            }
            if (s.phase !== 'play') return;
            const dk = /^(Digit|Numpad)([1-7])$/.exec(code);
            if (dk && !repeat) {
                selectRole(ROLES[Number(dk[2]) - 1]);
                return;
            }
            if (code === 'ArrowLeft') pan(40, 0);
            else if (code === 'ArrowRight') pan(-40, 0);
            else if (code === 'ArrowUp') pan(0, 40);
            else if (code === 'ArrowDown') pan(0, -40);
            if (repeat) return;
            if (code === 'KeyP' || code === 'Space') togglePause();
            else if (code === 'KeyF') cycleSpeed();
            else if (code === 'KeyR') restart();
            else if (code === 'KeyC') bell();
            else if (code === 'Equal' || code === 'NumpadAdd') zoomAt(s.view.z * 1.25, lay.view.x + lay.view.w / 2, lay.view.y + lay.view.h / 2);
            else if (code === 'Minus' || code === 'NumpadSubtract') zoomAt(s.view.z / 1.25, lay.view.x + lay.view.w / 2, lay.view.y + lay.view.h / 2);
        },
        keyUp() {},
        pointerDown(x, y, id) {
            s.touches.set(id, { x, y });
            s.ptr = { x, y, mouse: !coarse };
            const b = hitButton(s.buttons, x, y);
            if (b) {
                if (s.phase === 'results' && s.phaseT < 0.8) return;
                if (s.phase === 'end' && s.phaseT < 0.4) return;
                if (b.id === 'mini') {
                    s.drag = { id, mini: b };
                    miniTo(b, x);
                    return;
                }
                press(b, x);
                return;
            }
            if (s.phase !== 'play' || !inView(x, y)) return;
            // deux doigts : zoom
            if (s.touches.size >= 2) {
                const [a, c] = [...s.touches.values()];
                s.pinch = { d0: Math.hypot(a.x - c.x, a.y - c.y), z0: s.view.z };
                s.aim = null;
                s.drag = null;
                return;
            }
            const t = targetAt(x, y);
            if (t) s.aim = { id, x0: x, y0: y };
            else s.drag = { id, x, y, moved: 0 };
        },
        pointerMove(x, y, id) {
            if (s.touches.has(id)) s.touches.set(id, { x, y });
            if (s.pinch && s.touches.size >= 2) {
                const [a, c] = [...s.touches.values()];
                const d = Math.hypot(a.x - c.x, a.y - c.y);
                zoomAt((s.pinch.z0 * d) / Math.max(10, s.pinch.d0), (a.x + c.x) / 2, (a.y + c.y) / 2);
                return;
            }
            if (s.drag && s.drag.id === id) {
                if (s.drag.mini) {
                    miniTo(s.drag.mini, x);
                    return;
                }
                const dx = x - s.drag.x;
                const dy = y - s.drag.y;
                s.drag.moved += Math.abs(dx) + Math.abs(dy);
                s.drag.x = x;
                s.drag.y = y;
                pan(dx, dy);
                return;
            }
            s.ptr = { x, y, mouse: !coarse || !!s.aim };
            const b = hitButton(s.buttons, x, y);
            s.hoverBtn = b ? b.id : null;
        },
        pointerUp(x, y, id) {
            s.touches.delete(id);
            if (s.pinch) {
                if (s.touches.size < 2) s.pinch = null;
                return;
            }
            if (s.drag && s.drag.id === id) {
                s.drag = null;
                return;
            }
            if (s.aim && s.aim.id === id) {
                s.aim = null;
                if (s.phase === 'play') {
                    const t = targetAt(x, y);
                    if (t) giveRole(t.i);
                }
                if (coarse) s.ptr = null;
            }
        }
    };

    // ---------------------------------------------------------------- robot de test (la solution, à un rythme humain)
    function autoDue() {
        const a = s.auto;
        if (!a.acts || a.k >= a.acts.length) return false;
        if (s.w.tick >= a.acts[a.k][0]) {
            if (!s.paused) {
                s.paused = true;
                a.wait = a.p.act;
            }
            return true;
        }
        return false;
    }
    function autopilot(dt) {
        const a = s.auto;
        const P = a.p;
        if (s.phase === 'title') {
            start();
            return;
        }
        if (s.phase === 'card') {
            if (s.phaseT >= P.card) startLevel();
            return;
        }
        if (s.phase === 'end') {
            if (s.phaseT >= P.end) press({ id: s.end.r.ok ? 'next' : a.giveUp ? 'skip' : 'retry' });
            return;
        }
        if (s.phase !== 'play') return;
        const key = `${s.li}|${s.attempts[s.li]}`;
        if (a.key !== key) {
            a.key = key;
            const { lv } = levelSpec();
            let acts = (SOLUTIONS[lv.id] || []).slice();
            const bp = a.plan || { botch: [], lose: [], waste: [] };
            const botch = !!bp.botch[s.li] && s.attempts[s.li] === 1;
            if (botch) acts = acts.slice(0, -1);
            a.acts = acts;
            a.k = 0;
            a.botch = botch;
            a.giveUp = s.attempts[s.li] >= 3;
            // manchots perdus : la cloche sonne quand il n'en reste plus que ce nombre (jamais sous l'objectif)
            a.lose = botch ? 0 : Math.min(bp.lose[s.li] || 0, s.w.n - s.w.L.need);
            // rôles gaspillés : pris dans ceux que la solution n'utilise pas
            let waste = botch ? 0 : bp.waste[s.li] || 0;
            const need = {};
            acts.forEach(([, , r]) => {
                need[r] = (need[r] || 0) + 1;
            });
            ROLES.forEach((r) => {
                while (waste > 0 && s.w.roles[r] > (need[r] || 0)) {
                    s.w.roles[r]--;
                    s.w.used[r]++;
                    waste--;
                }
            });
            s.paused = true;
            s.speed = 1;
            a.wait = P.look;
            return;
        }
        if (s.paused) {
            a.wait -= dt;
            if (a.wait > 0) return;
            while (a.k < a.acts.length && a.acts[a.k][0] <= s.w.tick) {
                const [, i, role] = a.acts[a.k++];
                s.role = role;
                giveRole(i);
            }
            s.paused = false;
            if (a.k >= a.acts.length) s.speed = P.fast;
            return;
        }
        if (a.lose > 0 && !s.w.over && s.w.saved >= s.w.n - a.lose && s.w.saved >= s.w.L.need) ring(s.w, 'cloche');
        // essai raté exprès : la cloche 25 s (de marche) après le dernier ordre si rien ne bouge plus
        if (a.botch && a.k >= a.acts.length && s.w.tick > (a.acts.length ? a.acts[a.acts.length - 1][0] : 0) + 25 * TPS) ring(s.w, 'cloche');
    }
    function bot(opts = {}) {
        const name = opts.profile || 'bon';
        const p = { ...PROFILES[name], ...opts };
        s.auto = { p, plan: botPlan(p, day, NL, name), key: null, acts: null, k: 0, wait: 0 };
        s.phase = 'title';
        if (opts.live) return 'Le robot joue (mings.stop() pour l’arrêter).';
        let steps = 0;
        const STEP = 1 / 120;
        const per = [];
        let lastLi = -1;
        let t0 = 0;
        while (s.phase !== 'results' && steps < 120 * 1800) {
            update(STEP);
            steps++;
            if (s.li !== lastLi && s.phase === 'card') {
                if (lastLi >= 0) per.push(Math.round((steps - t0) / 120));
                lastLi = s.li;
                t0 = steps;
            }
        }
        per.push(Math.round((steps - t0) / 120));
        s.auto = null;
        const R = s.results;
        if (!R) return { error: 'partie non finie', phase: s.phase, li: s.li };
        return { ...R.summary, realTime: Math.round(steps / 120), perLevel: per, rows: R.rows.map((r) => r.join(' : ')), levels: plan.levels.map((l) => `${l.id}${l.mirror ? '↔' : ''}×${l.n}`) };
    }

    if (__TEST_MODE__) {
        window.mings = {
            s,
            get w() {
                return s.w;
            },
            get plan() {
                return plan;
            },
            get day() {
                return day;
            },
            start,
            // aller directement à la grotte n (1 à 6)
            level: (n = 1) => {
                if (s.phase === 'title') start();
                s.li = clamp(n, 1, NL) - 1;
                startLevel();
                return levelSpec().lv;
            },
            state: () => {
                const w = s.w;
                return {
                    phase: s.phase,
                    grotte: s.li + 1,
                    niveau: w && levelSpec().lv,
                    tic: w && w.tick,
                    temps: w && clock(w.tick / TPS),
                    arrivés: w && w.saved,
                    perdus: w && w.lost,
                    objectif: w && w.L.need,
                    rôles: w && { ...w.roles },
                    pause: s.paused,
                    vitesse: s.speed,
                    vue: { ...s.view },
                    manchots: w && w.pens.filter((p) => !p.out).map((p) => `#${p.i} ${p.st} ${p.x},${p.y}`),
                    score: scoreParts()
                };
            },
            // la solution de la grotte en cours, jouée à l'écran depuis le début (profil 'expert' sans pause)
            solve: () => {
                startLevel();
                s.auto = { p: { ...PROFILES.expert, look: 0.3, act: 0.25, card: 0, end: 99 }, plan: null, key: null, acts: null, k: 0, wait: 0 };
                return SOLUTIONS[levelSpec().lv.id];
            },
            stop: () => {
                s.auto = null;
            },
            // donner un rôle au manchot i (comme un clic)
            give: (i, role) => {
                if (role) s.role = role;
                return giveRole(i);
            },
            pause: togglePause,
            speed: (k) => {
                s.speed = SPEEDS.includes(k) ? k : 1;
            },
            ring: () => s.w && ring(s.w, 'cloche'),
            finish,
            // où est le manchot i à l'écran (tests de la souris et du doigt)
            screenOf: (i) => {
                const p = s.w && s.w.pens[i];
                return p ? { x: sx(p.x + 0.5), y: sy(p.y - 4), z: s.view.z, W, H } : null;
            },
            // le robot : joue la partie entière ({ profile: 'expert' | 'bon' | 'moyen', live })
            bot,
            // une autre journée (date AAAA-MM-JJ)
            newDay: (d) => {
                plan = makePlan(new Date(`${d}T10:00:00Z`));
                day = plan.day;
                s.phase = 'title';
                return plan.levels.map((l) => `${l.id}${l.mirror ? '↔' : ''}×${l.n}`);
            },
            grades: GRADES,
            game
        };
    }
    return game;
}

export default function MingsGame({ onScore, onStart, now, onExit }) {
    // Date figée à l'ouverture : l'horloge du site avance chaque minute, la partie ne doit pas redémarrer
    const [start] = useState(() => now || new Date());
    // téléphone tenu droit : le jeu passe en portrait, à la hauteur que laisse l'écran ; sinon paysage 800 × 480
    const [dims] = useState(() => {
        if (typeof window === 'undefined' || window.innerHeight <= window.innerWidth * 1.1) return { w: 800, h: 480 };
        const h = (480 * (window.innerHeight - 250)) / Math.max(200, window.innerWidth - 24);
        return { w: 480, h: Math.round(clamp(h, 720, 920)) };
    });
    const exitRef = useRef(onExit);
    exitRef.current = onExit;
    const create = useCallback((api) => createMings(api, { now: start, onExit: () => exitRef.current && exitRef.current() }), [start]);
    return <GameCanvas fixedStep width={dims.w} height={dims.h} create={create} onScore={onScore} onStart={onStart} label="À la queue leu leu" />;
}
