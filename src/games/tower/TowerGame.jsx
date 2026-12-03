import { useCallback, useRef, useState } from 'react';
import GameCanvas from '../GameCanvas';
import { DISPLAY, TAU, circle, hudPill, makeFlakes, roundRect, text, updateFlakes } from '../draw';
import { getBest } from '../scores';
import { dailyRng, scoreCode } from '../../december/seed';
import { drawButton, drawResults, gradeFor, hitButton } from '../../december/results';
import { firstTryOfDay, passCode } from '../../december/quest';
import { doorByGame } from '../../december/calendar';
import {
    DUR, EVENTS, KINDS, LIFE_STREAK, LIVES, STAGES, STEP, UNIT, balance, canSwap, createWorld, dropItem, effX, goalAlt,
    hangX, hookAlt, liveScore, makeScenario, reserveOpen, scoreOf, stage, stageScn, stepWorld, swapReserve, topAlt, topItem
} from './rules.js';
import { botTick, makeBot } from './bot.js';
import { SKY_TOP, drawSpr, makeArt } from './art.js';

/* global __TEST_MODE__ */

// La Tour des bonshommes (`tower`) : grand jeu de décembre, 3 à 6 minutes.
// Un éclat de l'Étoile s'est accroché sous l'aurore, au-dessus du village : on empile des bonshommes de neige
// jusqu'à lui. Un seul geste (lâcher au bon moment : clic, Espace, doigt), plus la réserve (Maj, ↑, ou la case).
// 5 étapes avec un objectif de hauteur chacune, un palier à la fin de chacune ; des mécaniques qui s'ajoutent :
// 1. le jardin (boules moyennes, parfaits, niveau à bulle) ; 2. les toits (petites/grosses boules, réserve) ;
// 3. le clocher (carottes, écharpes, chapeaux : un chapeau finit le bonhomme et le rend solide) ;
// 4. le vent du large (rafales : la boule dérive, la tour se balance) ; 5. l'aurore (glaçons, grue qui se déplace,
// et Flocon qui monte sur la dernière boule chercher l'éclat). Imprévus du jour sur les étapes 2 à 4.
// Les règles et la simulation sont dans rules.js (déterministes, à pas fixe), le robot de test dans bot.js,
// les dessins (tous peints une fois hors écran) dans art.js. Score détaillé : voir scoreOf (rules.js).

const ID = 'tower';
// mentions calées avec le robot (bot.js) sur 12 jours : S ≈ très précis (σ 20 ms), A ≈ bon joueur qui finit proprement,
// B ≈ tour finie ; en dessous, la tour s'est arrêtée avant l'éclat. Jeu parfait : ~10 300.
const GRADES = { S: 7000, A: 5800, B: 4300 };
const SPEAKERS = { Mamie: 'Mamie Banquise', Maire: 'Monsieur le Maire', Flocon: 'Flocon', Radio: 'Radio Banquise' };
const fmtTime = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
const fmtM = (m) => m.toFixed(1).replace('.', ',');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k) => 1 - (1 - clamp(k, 0, 1)) ** 3;
const nf = (n) => Math.round(n).toLocaleString('fr-FR');

// les bulles d'aide (une fois par partie)
const TIPS = {
    start: ['Mamie', 'Clic, Espace ou un doigt sur l’écran : la boule tombe tout droit. Vise le haut de la tour !'],
    perfect: ['Flocon', 'Pile au centre : parfait ! Enchaîne-les, chaque parfait de la série rapporte plus.'],
    lean: ['Maire', 'Ça penche ! Le niveau à bulle montre de quel côté : pose la suivante de l’autre côté.'],
    collapse: ['Mamie', 'Patatras ! Trop penché, tout le haut est tombé. Un essai de moins.'],
    miss: ['Mamie', 'Raté, elle a roulé ! Au troisième essai perdu, la tour s’arrête.'],
    life: ['Mamie', `${LIFE_STREAK} parfaits d’affilée : je te rends un essai !`],
    stage1: ['Mamie', 'Petites boules légères, grosses boules lourdes mais larges. Maj, ↑ ou la case Réserve : garde une boule pour plus tard.'],
    stage1touch: ['Mamie', 'Petites boules légères, grosses boules lourdes mais larges. Touche la case Réserve pour garder une boule pour plus tard.'],
    stage2: ['Maire', 'Des chapeaux ! Un chapeau finit le bonhomme et le rend solide. Avec carotte et écharpe, il vaut double.'],
    stage3: ['Radio', 'Rafales sur le large ! La boule dérive dans le sens du vent en tombant : vise contre le vent, ou attends le calme.'],
    stage4: ['Flocon', 'Un glaçon qui n’est pas parfait glisse, et la grue se promène. L’éclat est juste là-haut !'],
    final: ['Mamie', 'L’éclat est à portée ! Flocon monte sur la dernière boule : pose-le bien.'],
    head: ['Maire', 'Il faut une tête pour ça : garde-le en réserve pour le prochain bonhomme.'],
    twice: ['Mamie', 'Ce bonhomme en a déjà un ! Garde-le en réserve pour le suivant.'],
    palier: ['Maire', 'Palier ! Tout ce qui est dessous ne bougera plus, et chaque palier rend un essai perdu. On grimpe !'],
    bonhomme: ['Maire', 'Bonhomme fini, et solide ! Plus il a de boules, plus il rapporte.'],
    mouette: ['Radio', 'Une mouette farceuse rôde : si elle touche la boule qui tombe, elle la pousse. Laisse-la passer !'],
    collante: ['Mamie', 'La neige colle aujourd’hui : les parfaits sont plus faciles, profites-en !'],
    grue: ['Maire', 'La grue fait des siennes : elle accélère puis ralentit sans prévenir.'],
    rafales: ['Radio', 'Premières rafales, légères : la boule dérive un peu en tombant.'],
    grosses: ['Mamie', 'J’ai roulé plein de grosses boules : lourdes, mais larges pour poser dessus.']
};

const RULES = [
    'Lâche la boule (clic, Espace, ou un doigt) quand elle passe au-dessus de la tour.',
    'Pile au centre : « parfait ». La série rapporte de plus en plus ; 5 d’affilée rendent un essai.',
    'Le niveau à bulle montre si la tour penche : trop penchée, tout le haut s’écroule.',
    'Réserve (Maj, ↑ ou la case) : garder une boule ou un accessoire pour plus tard.',
    'Un chapeau finit le bonhomme et le rend solide ; avec carotte et écharpe, il vaut double.',
    '3 essais : un raté ou un écroulement en coûte un, chaque palier en rend un. 5 étapes, l’éclat tout en haut.'
];

function createTower(api, props) {
    const W = api.width;
    const H = api.height;
    const portrait = H > W;
    const Z = portrait ? 0.75 : 0.85; // unités du monde → pixels du canvas
    const viewHalf = W / 2 / Z;
    const now = props.now || new Date();
    const { day, rng } = dailyRng(ID, now);
    const scn = makeScenario(rng);
    const art = makeArt(W, H);
    const coarse = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const door = doorByGame(ID);
    const dd = day.split('-').reverse().slice(0, 2).join('/');

    // L'interface (textes, jauges, boutons) est dessinée dans un repère UW × UH : en portrait, tout y est agrandi
    // de U = 1,25 pour rester lisible sur un téléphone. Mise en page : paysage (ordinateur, téléphone couché) ou portrait.
    const U = portrait ? 1.25 : 1;
    const UW = W / U;
    const UH = H / U;
    const HOOK_Y = portrait ? 196 : 104; // hauteur de l'objet suspendu à l'écran (pixels du canvas)
    const LAY = portrait
        ? { reserve: { x: 10, y: UH - 96, w: 98, h: 86 }, level: { x: UW - 166, y: UH - 42 }, gauge: { x: 16, y: 172, h: Math.max(160, UH - 172 - 228) },
            next: { x: UW - 10, y: 52 }, toast: { x: 10, y: UH - 190, w: UW - 20 }, wind: { x: UW / 2, y: 114 } }
        : { reserve: { x: 12, y: UH - 100, w: 106, h: 88 }, level: { x: UW - 190, y: UH - 46 }, gauge: { x: 22, y: 142, h: 196 },
            next: { x: UW - 12, y: 56 }, toast: { x: 132, y: UH - 82, w: UW - 336 }, wind: { x: UW / 2, y: 40 } };

    // décor qui ne dépend pas de la partie : nuages, et la petite tour de l'écran titre
    const cr = (() => {
        let a = 4242;
        return () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);
    })();
    const clouds = Array.from({ length: 14 }, (_, i) => ({ alt: 1700 + i * 95 + cr() * 60, x0: -800 + cr() * 1600, k: i % 3, sc: 0.8 + cr() * 0.6, v: 6 + cr() * 10 }));
    const demo = (() => {
        const t = [];
        let y = KINDS.base.h;
        t.push({ type: 'base', kind: 'base', x: 0, y: 0, w: KINDS.base.w, h: KINDS.base.h });
        const seq = [['L', 0], ['M', 0], ['S', 0], ['hat', 0], ['L', 1], ['M', 1], ['hat', 1], ['M', 2], ['S', 2], ['hat', 2]];
        const bhs = [{ carrot: true, scarf: true, scarfCol: 0, hat: true }, { carrot: true, scarf: true, scarfCol: 1, hat: true }, { carrot: true, scarf: false, hat: true }];
        let xx = 0;
        seq.forEach(([type, bh], i) => {
            const k = KINDS[type];
            xx += [0, 4, -5, 0, 6, -3, 0, 2, -4, 0][i];
            t.push({ type, kind: k.kind, x: xx, y, w: k.w, h: k.h, bh, col: [0, 3, 1][bh] });
            y += k.h;
        });
        return { tower: t, bonhommes: bhs };
    })();

    const s = {
        phase: 'title', // title, rules, intro, play, ending, results
        phaseT: 0,
        t: 0,
        hover: null,
        buttons: [],
        w: null,
        cam: { alt: -70, x: 0 },
        fallers: [],
        parts: [],
        pops: [],
        toast: null,
        toastQ: [],
        told: {},
        banner: null,
        flakes: makeFlakes(portrait ? 46 : 40, W, H),
        bot: null,
        speed: 1,
        tilt: null,
        squash: 0,
        cheer: 0,
        shake: 0,
        swapT: 0,
        results: null,
        ended: false
    };

    let lastStage = -1; // pour les bulles de début d'étape
    let lastState = '';

    // ---------------------------------------------------------------- outils
    const sxOf = (x) => W / 2 + (x - s.cam.x) * Z;
    const syOf = (alt) => H - (alt - s.cam.alt) * Z;

    function tell(key, force = false) {
        if (s.told[key] && !force) return;
        s.told[key] = true;
        const [who, str] = TIPS[key];
        if (s.toastQ.length > 2) s.toastQ.shift();
        s.toastQ.push({ who, text: str, t: 0, dur: Math.max(3.4, str.length / 26) });
    }
    function pop(x, alt, str, color = '#ffd36e', size = 22) {
        s.pops.push({ x, alt, str, color, size, t: 0 });
    }
    function banner(title, sub = '', color = '#d7263d', dur = 2.2) {
        s.banner = { title, sub, color, t: 0, dur };
    }
    function puff(x, alt, n, color = 'rgba(255,255,255,0.9)', spread = 160) {
        for (let i = 0; i < n; i++) {
            s.parts.push({ x, alt, vx: (Math.random() - 0.5) * spread, vy: Math.random() * spread * 0.6, life: 0.5 + Math.random() * 0.4, t: 0, r: 2 + Math.random() * 3, color });
        }
    }
    function confetti(x, alt, n) {
        const cols = ['#ffd36e', '#ff6b6b', '#7be0a3', '#7fc8ff', '#f472b6'];
        for (let i = 0; i < n; i++) {
            s.parts.push({ x, alt, vx: (Math.random() - 0.5) * 420, vy: 200 + Math.random() * 380, life: 1.4 + Math.random(), t: 0, r: 2.5 + Math.random() * 2.5, color: cols[i % 5], g: 520 });
        }
    }
    function addFaller(type, col, x, alt, vx, vy, vr, face = 'head') {
        s.fallers.push({ type, col, x, alt, vx, vy, rot: 0, vr, face });
    }

    // ---------------------------------------------------------------- partie
    function startGame(skipIntro = false) {
        api.reportStart(); // une partie commence : elle compte dès lors comme un essai officiel (jeux de porte)
        s.w = createWorld(scn);
        s.fallers = [];
        s.parts = [];
        s.pops = [];
        s.toast = null;
        s.toastQ = [];
        s.told = {};
        s.banner = null;
        s.tilt = null;
        s.results = null;
        s.ended = false;
        s.cam = { alt: -70, x: 0 };
        lastStage = -1;
        lastState = '';
        s.phase = skipIntro ? 'play' : 'intro';
        s.phaseT = 0;
    }

    function finish() {
        const w = s.w;
        const sc = scoreOf(w);
        const best = getBest(ID);
        const isRecord = api.reportScore(sc.total) || false;
        const official = firstTryOfDay(ID, day, sc.total);
        const st = w.stats;
        s.results = {
            title: sc.won ? 'L’éclat est à nous !' : 'La tour s’arrête là',
            subtitle: `Tour du ${dd} · ${fmtM(sc.meters)} m · ${fmtTime(w.time)}`,
            score: sc.total,
            stars: null,
            grade: gradeFor(sc.total, GRADES),
            rows: [
                ['Hauteur', `${fmtM(sc.meters)} m  ·  ${nf(sc.heightPts)}`],
                ['Paliers', `${st.paliers} / ${STAGES.length} (${st.sansFaute} sans faute)  ·  ${nf(sc.palier)}`],
                ['Parfaits', `${st.perfects} (série de ${st.bestStreak})  ·  ${nf(sc.perfect)}`],
                ['Bonshommes', `${st.bonhommes} (${st.complets} complet${st.complets > 1 ? 's' : ''})  ·  ${nf(sc.bonhomme)}`],
                ['L’éclat', st.eclat ? `${st.eclatPerfect ? 'attrapé, parfait !' : 'attrapé'}  ·  ${nf(sc.eclat)}` : 'pas atteint  ·  0'],
                ['Essais restants', sc.won ? `${w.lives} / ${LIVES}  ·  +${nf(sc.livesPts)}` : '0'],
                ['Rythme', sc.won ? `${fmtTime(w.time)}  ·  +${nf(sc.timePts)}` : `${fmtTime(w.time)}  ·  0`]
            ],
            best,
            isRecord,
            official,
            code: `${scoreCode(ID, day, sc.total)}${door ? ` · passage ${passCode(ID)}` : ''}`,
            buttons: door ? [{ id: 'replay', label: 'Rejouer' }, { id: 'exit', label: 'Quête ▸', primary: true }] : [{ id: 'replay', label: 'Rejouer', primary: true }]
        };
        s.phase = 'results';
        s.phaseT = 0;
    }

    // les événements de la simulation : effets, bulles, bannières
    function handleEvents() {
        const w = s.w;
        for (const ev of w.events) {
            switch (ev.type) {
                case 'perfect':
                    pop(ev.x, ev.alt + 26, ev.streak > 1 ? `Parfait ×${ev.streak} +${ev.pts}` : `Parfait ! +${ev.pts}`, '#ffd36e', ev.streak >= 5 ? 26 : 22);
                    puff(ev.x, ev.alt, 10, 'rgba(255,236,170,0.95)', 220);
                    s.squash = 1;
                    s.cheer = 1.2;
                    if (ev.streak === 1) tell('perfect');
                    break;
                case 'land':
                    puff(ev.x, ev.alt - 4, 6);
                    s.squash = 1;
                    break;
                case 'streakLost':
                    pop(topItem(w).x, topAlt(w) + 30, `Série de ${ev.streak} finie`, 'rgba(255,255,255,0.75)', 15);
                    break;
                case 'life':
                    banner('Un essai rendu !', `${LIFE_STREAK} parfaits d’affilée`, '#2f9e6b', 2);
                    tell('life');
                    break;
                case 'miss': {
                    const it = KINDS[ev.item];
                    addFaller(ev.item, ev.col, ev.x + ev.dir * 6, ev.alt, ev.dir * 150, 60, ev.dir * 3.2);
                    puff(ev.x, ev.alt, 5);
                    if (ev.solid) {
                        pop(ev.x, ev.alt + 40, 'Raté !', '#ff9ad5');
                        s.shake = 0.25;
                        tell('miss');
                    } else if (ev.reason === 'head') {
                        pop(ev.x, ev.alt + 40, 'Pas de tête !', '#ffffff', 17);
                        tell('head');
                    } else if (ev.reason === 'twice') {
                        pop(ev.x, ev.alt + 40, 'Déjà fait !', '#ffffff', 17);
                        tell('twice');
                    } else pop(ev.x, ev.alt + 40, it.kind === 'acc' || ev.item === 'hat' ? 'Raté (sans perte)' : 'Raté !', '#ffffff', 16);
                    break;
                }
                case 'acc':
                    pop(ev.x, ev.alt + 34, ev.item === 'carrot' ? 'Une carotte !' : 'Une écharpe !', '#ffb066', 18);
                    puff(ev.x, ev.alt, 6, 'rgba(255,190,120,0.9)');
                    if (ev.complet) pop(ev.x, ev.alt + 58, 'Plus qu’un chapeau !', '#ffffff', 15);
                    break;
                case 'bonhomme':
                    pop(ev.x, ev.alt + 30, `${ev.complet ? 'Bonhomme complet' : 'Bonhomme fini'} +${ev.pts}`, ev.complet ? '#7be0a3' : '#ffd36e', ev.complet ? 24 : 20);
                    confetti(ev.x, ev.alt, ev.complet ? 26 : 12);
                    s.cheer = 1.5;
                    tell('bonhomme');
                    break;
                case 'collapse': {
                    const c = w.collapse;
                    s.tilt = { from: c.from, items: c.items.map((it) => ({ ...it })), dir: c.dir, px: w.tower[c.from].x + c.dir * KINDS[w.tower[c.from].type].w * 0.3, palt: c.pivotAlt, heads: c.items.map((_, i) => i === c.items.length - 1 || c.items[i + 1].bh !== c.items[i].bh || c.items[i + 1].kind === 'hat') };
                    s.shake = 0.5;
                    pop(c.pivotX, c.pivotAlt + 60, 'Patatras !', '#ff9ad5', 26);
                    tell('collapse');
                    break;
                }
                case 'palier':
                    if (ev.final) {
                        banner('Le sommet !', `+${ev.pts}${ev.clean ? ' · sans faute' : ''}${ev.life ? ' · +1 essai' : ''}`, '#c98a12', 2.4);
                        tell('final');
                    } else {
                        banner('Palier !', `+${ev.pts}${ev.clean ? ' · sans faute' : ''}${ev.life ? ' · +1 essai' : ''}`, '#2f6f9e', 2.2);
                        tell('palier');
                    }
                    break;
                case 'eclat':
                    s.cheer = 3;
                    break;
                case 'bump':
                    pop(ev.x, ev.alt + 40, 'Kiaaa !', '#ffffff', 18);
                    puff(ev.x, ev.alt, 8, 'rgba(230,235,245,0.95)', 120);
                    break;
                case 'swap':
                    s.swapT = 0.3;
                    break;
                default:
                    break;
            }
        }
        w.events.length = 0;
    }

    // ---------------------------------------------------------------- boucle
    function update(dt) {
        s.t += dt;
        s.phaseT += dt;
        updateFlakes(s.flakes, dt, W, H, s.w ? s.w.wind * 40 + 6 : 6);
        if (s.phase === 'play') {
            const w = s.w;
            for (let k = 0; k < s.speed; k++) {
                if (s.bot) botTick(w, s.bot);
                stepWorld(w, STEP);
                handleEvents();
                if (w.state === 'won' || w.state === 'over') break;
            }
            // bulles d'étape, au début de chaque étape
            if (w.stageIdx !== lastStage && w.state === 'card') {
                lastStage = w.stageIdx;
                if (w.stageIdx === 0) tell('start');
                if (w.stageIdx === 1) tell(coarse ? 'stage1touch' : 'stage1');
                if (w.stageIdx >= 2) tell(`stage${w.stageIdx}`);
                const ev = stageScn(w).event;
                if (ev) tell(ev);
            }
            if (w.state !== lastState) {
                if (lastState === 'collapse' && s.tilt) {
                    // l'écroulement fini : les boules tombent pour de bon
                    const t = s.tilt;
                    t.items.forEach((it, i) => {
                        const k = (i + 1) / t.items.length;
                        addFaller(it.type, it.col, it.x + t.dir * 30 * k, it.y + 10, t.dir * (90 + 160 * k), 80 + 60 * k, t.dir * (1.5 + k * 2.5), t.heads[i] ? 'head' : 'body');
                    });
                    s.tilt = null;
                }
                lastState = w.state;
            }
            if (Math.abs(balance(w.tower, w.baseIdx).worst) > 0.55 && w.state === 'aim') tell('lean');
            if (w.state === 'won' || w.state === 'over') {
                s.phase = 'ending';
                s.phaseT = 0;
                if (w.state === 'won') confetti(topItem(w).x, topAlt(w) + 120, 60);
                else banner('La tour s’arrête là', `${fmtM(topAlt(w) / UNIT)} m de haut`, '#5a4a8a', 2.4);
            }
        } else if (s.phase === 'intro') {
            if (s.phaseT > 6.5) {
                s.phase = 'play';
                s.phaseT = 0;
            }
        } else if (s.phase === 'ending') {
            if (s.phaseT > (s.w.state === 'won' ? 2.6 : 2.2)) finish();
        }
        // caméra (cosmétique)
        if (s.w) {
            const w = s.w;
            let target = hookAlt(w) + 30 - (H - HOOK_Y) / Z;
            if (w.state === 'final' || (s.phase === 'ending' && w.state === 'won')) target += 120;
            target = Math.max(-70, target);
            s.cam.alt += (target - s.cam.alt) * Math.min(1, dt * 3);
            s.cam.x += (w.cx - s.cam.x) * Math.min(1, dt * 2);
        }
        // effets
        s.squash = Math.max(0, s.squash - dt * 6);
        s.cheer = Math.max(0, s.cheer - dt);
        s.shake = Math.max(0, s.shake - dt);
        s.swapT = Math.max(0, s.swapT - dt);
        for (let i = s.fallers.length - 1; i >= 0; i--) {
            const f = s.fallers[i];
            f.vy -= 1900 * dt;
            f.alt += f.vy * dt;
            f.x += f.vx * dt;
            f.rot += f.vr * dt;
            if (f.alt < s.cam.alt - 300) s.fallers.splice(i, 1);
        }
        for (let i = s.parts.length - 1; i >= 0; i--) {
            const p = s.parts[i];
            p.t += dt;
            p.vy -= (p.g || 300) * dt;
            p.x += p.vx * dt;
            p.alt += p.vy * dt;
            if (p.t > p.life) s.parts.splice(i, 1);
        }
        for (let i = s.pops.length - 1; i >= 0; i--) {
            s.pops[i].t += dt;
            s.pops[i].alt += 34 * dt;
            if (s.pops[i].t > 1.3) s.pops.splice(i, 1);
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
    }

    // ---------------------------------------------------------------- dessin : décor
    function drawBackdrop(ctx, camAlt, camX) {
        const viewH = H / Z;
        const topA = camAlt + viewH;
        const shH = (1024 * viewH) / SKY_TOP;
        const sy0 = clamp(1024 * (1 - topA / SKY_TOP), 0, 1024 - shH);
        ctx.drawImage(art.sky, 0, sy0, 2, shH, 0, 0, W, H);
        const starA = clamp((camAlt - 1500) / 900, 0, 0.95);
        if (starA > 0) {
            ctx.globalAlpha = starA;
            const oy = ((camAlt * 0.08) % H + H) % H;
            ctx.drawImage(art.stars, 0, oy - H, W, H);
            ctx.drawImage(art.stars, 0, oy, W, H);
            ctx.globalAlpha = 1;
        }
        // la lune et l'aurore, très loin (elles descendent lentement)
        if (camAlt > 1700) {
            const k = clamp((camAlt - 1700) / 700, 0, 1);
            const my = H * 0.2 + (camAlt - 2600) * Z * 0.12;
            ctx.globalAlpha = k;
            ctx.drawImage(art.haloBlue, W * 0.78 - 60, my - 60, 120, 120);
            circle(ctx, W * 0.78, my, 17, '#f3f6ff');
            circle(ctx, W * 0.78 + 6, my - 4, 14, 'rgba(200,210,240,0.35)');
            const ay = H * 0.98 + (camAlt - 2650) * Z * 0.35;
            const aw = art.aurora.w * Z * 0.9;
            const ah = art.aurora.h * Z * 0.9;
            ctx.globalAlpha = k * (0.75 + 0.25 * Math.sin(s.t * 0.7));
            ctx.drawImage(art.aurora.c, W / 2 - aw / 2 + Math.sin(s.t * 0.13) * 40, ay - ah, aw, ah);
            ctx.globalAlpha = 1;
        }
        ctx.save();
        ctx.translate(W / 2 - camX * Z, H + camAlt * Z);
        ctx.scale(Z, Z);
        const vis = (a0, a1) => a1 > camAlt - 40 && a0 < topA + 40;
        // nuages (étapes 4 et 5), poussés par le vent
        const windDir = s.w ? s.w.wind : 0;
        for (const cl of clouds) {
            const spr = art.clouds[cl.k];
            if (!vis(cl.alt - 60 * cl.sc, cl.alt + 60 * cl.sc)) continue;
            const span = 1700;
            const x = ((((cl.x0 + s.t * (cl.v + windDir * 18)) % span) + span) % span) - span / 2 + camX * 0.2;
            ctx.globalAlpha = 0.62;
            drawSpr(ctx, spr, x, cl.alt, cl.sc);
        }
        ctx.globalAlpha = 1;
        // le clocher, à gauche (étape 3)
        const clx = -viewHalf + (portrait ? 60 : 84);
        if (vis(0, 1660)) drawSpr(ctx, art.clocher, camX + clx, -10, 1.4);
        // collines lointaines (parallaxe), maisons du village, jardin
        if (camAlt < 900) drawSpr(ctx, art.far, camX * 0.5, 40 + camAlt * 0.5);
        if (vis(0, 1300)) drawSpr(ctx, art.roofs, 0, -10, portrait ? 0.85 : 1);
        if (camAlt < 400) {
            drawSpr(ctx, art.ground, 0, 0);
            const ppl = art.people;
            const ch = s.cheer > 0 ? Math.abs(Math.sin(s.t * 10)) * 6 : 0;
            drawSpr(ctx, s.cheer > 0 ? ppl.mamieCheer : ppl.mamie, -170, ch);
            drawSpr(ctx, ppl.crowd[0], 150, ch * 0.7);
            drawSpr(ctx, ppl.crowd[1], 196, 0);
            drawSpr(ctx, ppl.crowd[3], 236, ch * 0.5);
            drawSpr(ctx, ppl.maire, -235, 0);
        }
        ctx.restore();
    }

    // ---------------------------------------------------------------- dessin : la tour
    function pieceSprite(type, col, head) {
        if (type === 'ice') return art.ice;
        if (type === 'hat') return art.hats[col % art.hats.length];
        if (type === 'carrot') return art.carrot;
        if (type === 'scarf') return art.scarves.M[col % 4];
        const b = art.balls[type === 'flocon' ? 'S' : type];
        return head ? b.head : b.body;
    }

    function drawPiece(ctx, it, x, head, bh, squash = 0) {
        const t = it.type;
        if (t === 'base') {
            drawSpr(ctx, art.base, x, it.y);
            return;
        }
        if (t === 'palier') {
            drawSpr(ctx, art.palier, x, it.y);
            return;
        }
        if (squash > 0) {
            ctx.save();
            ctx.translate(x, -it.y);
            ctx.scale(1 + 0.1 * squash, 1 - 0.14 * squash);
            ctx.translate(-x, it.y);
        }
        drawSpr(ctx, pieceSprite(t, it.col || 0, head), x, it.y);
        if (head && bh && (it.kind === 'ball' || it.kind === 'ice' || t === 'flocon')) {
            const size = t === 'flocon' ? 'S' : it.kind === 'ice' ? 'M' : t;
            if (bh.scarf) drawSpr(ctx, art.scarves[size][bh.scarfCol % 4], x, it.y + it.h * 0.3);
            if (bh.carrot) drawSpr(ctx, art.carrot, x + 1, it.y + it.h * 0.5);
        }
        if (squash > 0) ctx.restore();
    }

    function isHead(tower, i) {
        const it = tower[i];
        const nx = tower[i + 1];
        if (!(it.kind === 'ball' || it.kind === 'ice' || it.kind === 'flocon')) return false;
        return !nx || nx.kind === 'hat' || nx.kind === 'palier' || nx.bh !== it.bh;
    }

    function drawTowerOf(ctx, tower, bonhommes, w) {
        const viewTop = s.cam.alt + H / Z + 80;
        const viewBot = s.cam.alt - 120;
        const n = tower.length;
        const skipFrom = w && s.tilt ? s.tilt.from : n;
        for (let i = 0; i < n; i++) {
            const it = tower[i];
            if (i > skipFrom) break;
            if (it.y > viewTop || it.y + it.h + 50 < viewBot) continue;
            const x = w ? effX(w, it) : it.x;
            let y = it.y;
            // le palier qui descend
            if (w && it.type === 'palier' && i === n - 1 && w.state === 'palier') {
                const k = ease(w.stateT / 1.1);
                y += (1 - k) * 320;
            }
            if (y !== it.y) {
                drawSpr(ctx, art.palier, x, y);
                continue;
            }
            const bh = it.bh >= 0 ? bonhommes[it.bh] : null;
            drawPiece(ctx, it, x, isHead(tower, i), bh, w && i === n - 1 ? s.squash : 0);
            // les habitants sur chaque palier
            if (it.type === 'palier' && !(w && i === n - 1 && w.state === 'palier' && w.stateT < 1.1)) {
                const ppl = art.people.crowd;
                drawSpr(ctx, ppl[(i + 2) % 4], x - 84, it.y + it.h, 0.8);
                drawSpr(ctx, ppl[(i + 3) % 4], x + 84, it.y + it.h, 0.8);
            }
        }
        // l'écroulement : le haut bascule autour du bord de la jointure
        if (s.tilt && w) {
            const t = s.tilt;
            const k = w.state === 'collapse' ? clamp(w.stateT / DUR.collapse, 0, 1) : 1;
            const ang = t.dir * k * k * 0.75;
            ctx.save();
            ctx.translate(t.px, -t.palt);
            ctx.rotate(ang);
            ctx.translate(-t.px, t.palt);
            t.items.forEach((it, i) => drawPiece(ctx, it, it.x, t.heads[i], it.bh >= 0 ? bonhommes[it.bh] : null));
            ctx.restore();
        }
    }

    function drawCrack(ctx, w) {
        if (w.state !== 'aim' && w.state !== 'fall' && w.state !== 'reload') return;
        const b = balance(w.tower, w.baseIdx);
        if (Math.abs(b.worst) < 0.7 || b.worstJ < 0) return;
        const it = w.tower[b.worstJ];
        if (it.kind !== 'ball' && it.kind !== 'ice') return;
        ctx.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(s.t * (Math.abs(b.worst) > 0.9 ? 12 : 6)));
        drawSpr(ctx, art.crack, effX(w, it) + Math.sign(b.worst) * it.w * 0.18, it.y + it.h);
        ctx.globalAlpha = 1;
    }

    function drawHanging(ctx, w) {
        const st = stage(w);
        const beamAlt = s.cam.alt + (H - 18) / Z;
        const piv = (st.pivot ? st.pivot * Math.sin(0.5 * w.stageT + stageScn(w).pivot0) : 0) + w.cx;
        let item = null;
        let x = hangX(w);
        let alt = hookAlt(w);
        if (w.state === 'reload' || w.state === 'aim') {
            item = w.hang;
            if (w.state === 'reload') alt += (1 - ease(w.stateT / DUR.reload)) * 260;
        }
        if (s.swapT > 0) alt += s.swapT * 140;
        const k = item ? KINDS[item.type] : null;
        const hookTop = item ? alt + (item.type === 'flocon' ? k.h + 40 : k.h) + 6 : alt + 40;
        if (!item) x = piv + (x - piv) * 0.6;
        // le câble
        ctx.strokeStyle = 'rgba(40,46,70,0.85)';
        ctx.lineWidth = 2.2 / Z;
        ctx.beginPath();
        ctx.moveTo(piv, -beamAlt);
        ctx.lineTo(x, -hookTop);
        ctx.stroke();
        // le crochet
        ctx.strokeStyle = '#6b7389';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, -hookTop + 5, 5, -0.3, Math.PI + 0.3, true);
        ctx.stroke();
        if (!item) return;
        if (item.type === 'flocon') {
            drawPiece(ctx, { type: 'flocon', kind: 'flocon', y: alt, h: k.h, col: 0 }, x, true, null);
            drawSpr(ctx, art.people.flocon, x - 2, alt + k.h - 2);
            return;
        }
        drawPiece(ctx, { type: item.type, kind: k.kind, y: alt, h: k.h, col: item.col }, x, true, null);
        const tag = { carrot: 'carotte', scarf: 'écharpe', hat: 'chapeau', ice: 'glaçon' }[item.type];
        if (tag) text(ctx, tag, x, -alt + 18 / Z, { size: 13 / Z, weight: 800, color: '#ffffff', align: 'center', shadow: true });
    }

    function drawFalling(ctx, w) {
        const f = w.falling;
        if (!f) return;
        const k = KINDS[f.type];
        drawPiece(ctx, { type: f.type, kind: k.kind, y: f.y, h: k.h, col: f.col }, f.x, true, null);
        if (f.type === 'flocon') drawSpr(ctx, art.people.floconJump, f.x, f.y + k.h - 2);
    }

    // le saut final de Flocon : il monte jusqu'à l'éclat, l'attrape et redescend sur la tour en le brandissant
    function floconJump(w) {
        const base = topAlt(w);
        const sAlt = goalAlt(w) + 240;
        const fk = w.state === 'won' ? 1 : w.stateT / DUR.final;
        const peak = Math.max(base + 60, sAlt - 60);
        let alt = base - 2;
        let up = false;
        if (fk > 0.18 && fk < 0.5) {
            const u = (fk - 0.18) / 0.32;
            alt = base + (peak - base) * (1 - (1 - u) ** 2);
            up = true;
        } else if (fk >= 0.5 && fk < 0.78) {
            const u = (fk - 0.5) / 0.28;
            alt = peak - (peak - base) * u * u;
            up = true;
        }
        return { alt, up, got: fk >= 0.48 };
    }

    function drawShard(ctx, w) {
        if (w.stageIdx !== STAGES.length - 1) return;
        let x = w.cx;
        let alt = goalAlt(w) + 240 + Math.sin(s.t * 2) * 6;
        if (w.state === 'final' || w.state === 'won') {
            const j = floconJump(w);
            if (j.got) {
                x = topItem(w).x;
                alt = j.alt + 84 + Math.sin(s.t * 4) * 3;
            }
        }
        const pulse = 1 + 0.08 * Math.sin(s.t * 3);
        ctx.globalAlpha = 0.9;
        ctx.drawImage(art.halo, x - 70 * pulse, -alt - 70 * pulse, 140 * pulse, 140 * pulse);
        ctx.globalAlpha = 1;
        drawSpr(ctx, art.shard, x, alt - 28, 1.2);
    }

    function drawFinal(ctx, w) {
        if (w.state !== 'final' && w.state !== 'won') return;
        const j = floconJump(w);
        drawSpr(ctx, j.up || j.got ? art.people.floconJump : art.people.flocon, topItem(w).x, j.alt, 1.3);
    }

    function drawGull(ctx, w) {
        const g = w.gull;
        if (!g) return;
        if (g.warn) {
            // elle arrive : un petit signal au bord de l'écran
            if (Math.floor(s.t * 6) % 2) return;
            const ex = g.dir > 0 ? s.cam.x - viewHalf + 26 : s.cam.x + viewHalf - 26;
            circle(ctx, ex, -g.alt, 13, 'rgba(255,255,255,0.85)');
            ctx.fillStyle = '#d7263d';
            ctx.font = `800 18px ${DISPLAY}`;
            ctx.textAlign = 'center';
            ctx.fillText('!', ex, -g.alt + 6);
            return;
        }
        const fr = art.gull[Math.floor(s.t * 8) % 2];
        ctx.save();
        ctx.translate(g.x, -g.alt);
        ctx.scale(g.dir, 1);
        ctx.drawImage(fr.c, -fr.ax * 1.2, -fr.ay * 1.2, fr.w * 1.2, fr.h * 1.2);
        ctx.restore();
    }

    function drawWorld(ctx) {
        const w = s.w;
        const shake = s.shake > 0 ? (Math.random() - 0.5) * 10 * s.shake : 0;
        drawBackdrop(ctx, s.cam.alt, s.cam.x);
        ctx.save();
        ctx.translate(W / 2 - s.cam.x * Z + shake, H + s.cam.alt * Z);
        ctx.scale(Z, Z);
        // la ligne du palier à atteindre
        const gA = goalAlt(w);
        if (!w.finalReady && w.stageIdx < STAGES.length - 1) {
            ctx.strokeStyle = 'rgba(255,255,255,0.55)';
            ctx.lineWidth = 2;
            ctx.setLineDash([10, 10]);
            ctx.beginPath();
            ctx.moveTo(w.cx - 160, -gA);
            ctx.lineTo(w.cx + 160, -gA);
            ctx.stroke();
            ctx.setLineDash([]);
            text(ctx, `palier · ${fmtM(gA / UNIT)} m`, w.cx + 166, -gA + 5, { size: 14, weight: 800, color: 'rgba(255,255,255,0.85)', shadow: true });
        }
        drawShard(ctx, w);
        drawTowerOf(ctx, w.tower, w.bonhommes, w);
        drawCrack(ctx, w);
        drawFinal(ctx, w);
        for (const f of s.fallers) {
            ctx.save();
            ctx.translate(f.x, -f.alt);
            ctx.rotate(f.rot);
            ctx.translate(-f.x, f.alt);
            const k = KINDS[f.type];
            drawPiece(ctx, { type: f.type, kind: k.kind, y: f.alt, h: k.h, col: f.col }, f.x, f.face === 'head', null);
            ctx.restore();
        }
        drawFalling(ctx, w);
        if (s.phase === 'play' || s.phase === 'intro') drawHanging(ctx, w);
        drawGull(ctx, w);
        for (const p of s.parts) {
            ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x - p.r, -p.alt - p.r, p.r * 2, p.r * 2);
        }
        ctx.globalAlpha = 1;
        for (const p of s.pops) {
            ctx.globalAlpha = clamp(1.3 - p.t, 0, 1);
            text(ctx, p.str, p.x, -p.alt, { size: p.size / Z, weight: 800, font: DISPLAY, color: p.color, align: 'center', shadow: true });
        }
        ctx.globalAlpha = 1;
        ctx.restore();
        // la poutre de la grue
        ctx.drawImage(art.crane.c, 0, -2, W, art.crane.h);
        const st = stage(w);
        const piv = (st.pivot ? st.pivot * Math.sin(0.5 * w.stageT + stageScn(w).pivot0) : 0) + w.cx;
        roundRect(ctx, sxOf(piv) - 16, 4, 32, 16, 4);
        ctx.fillStyle = '#3d4560';
        ctx.fill();
        circle(ctx, sxOf(piv), 18, 5, '#9aa3ba');
    }

    // ---------------------------------------------------------------- dessin : interface
    function drawItemIcon(ctx, type, col, cx, by, k) {
        const spr = pieceSprite(type, col, true);
        const sc = k * (type === 'carrot' ? 1.5 : 1);
        ctx.drawImage(spr.c, cx - spr.ax * sc, by - spr.ay * sc, spr.w * sc, spr.h * sc);
        if (type === 'flocon') {
            const p = art.people.flocon;
            ctx.drawImage(p.c, cx - p.ax * k, by - KINDS.S.h * k - p.ay * k, p.w * k, p.h * k);
        }
    }

    function drawHud(ctx) {
        const W = UW; // repère de l'interface (agrandi en portrait)
        const w = s.w;
        hudPill(ctx, 12, 10, 'Score', nf(liveScore(w)));
        const st = stage(w);
        text(ctx, `Étape ${w.stageIdx + 1}/${STAGES.length} · ${st.name}`, 16, 66, { size: 13, weight: 800, color: '#ffffff', shadow: true });
        const ev = stageScn(w).event;
        let ly = 84;
        if (ev) {
            text(ctx, `Imprévu : ${EVENTS[ev].name}`, 16, ly, { size: 12, weight: 700, color: '#ffd36e', shadow: true });
            ly += 18;
        }
        if (w.streak >= 2) text(ctx, `Série ×${w.streak}`, 16, ly + 2, { size: 16, weight: 800, font: DISPLAY, color: '#ffd36e', shadow: true });
        // essais : trois têtes de bonhomme
        for (let i = 0; i < LIVES; i++) {
            const x = W - 26 - i * 30;
            const on = i < w.lives;
            circle(ctx, x, 28, 12, on ? '#ffffff' : 'rgba(255,255,255,0.22)');
            if (on) {
                circle(ctx, x - 4, 26, 1.8, '#1b1f33');
                circle(ctx, x + 4, 26, 1.8, '#1b1f33');
                ctx.fillStyle = '#ff8a2a';
                ctx.beginPath();
                ctx.moveTo(x, 29);
                ctx.lineTo(x + 8, 31);
                ctx.lineTo(x, 32);
                ctx.fill();
            }
        }
        // ensuite : les deux prochains objets
        const nq = stageScn(w).queue;
        const nc = stageScn(w).cols;
        const nx = LAY.next.x;
        const ny = LAY.next.y;
        roundRect(ctx, nx - 112, ny - 8, 112, 58, 12);
        ctx.fillStyle = 'rgba(10,14,34,0.55)';
        ctx.fill();
        text(ctx, 'Ensuite', nx - 104, ny + 6, { size: 11, weight: 700, color: 'rgba(255,255,255,0.75)' });
        if (!w.finalReady) {
            for (let i = 0; i < 2; i++) {
                const qi = (w.qi + i) % nq.length;
                drawItemIcon(ctx, nq[qi], nc[qi], nx - 84 + i * 50, ny + 44, i ? 0.32 : 0.4);
            }
        } else text(ctx, 'l’éclat !', nx - 56, ny + 34, { size: 15, weight: 800, color: '#ffd36e', align: 'center' });
        // hauteur : jauge jusqu'au palier
        const g = LAY.gauge;
        const base = w.stageBaseAlt;
        const goal = goalAlt(w);
        const k = clamp((topAlt(w) - base) / (goal - base), 0, 1);
        roundRect(ctx, g.x, g.y, 12, g.h, 6);
        ctx.fillStyle = 'rgba(10,14,34,0.45)';
        ctx.fill();
        roundRect(ctx, g.x + 2, g.y + 2 + (g.h - 4) * (1 - k), 8, (g.h - 4) * k, 4);
        ctx.fillStyle = w.finalReady ? '#ffd36e' : '#7fc8ff';
        ctx.fill();
        text(ctx, `${fmtM(topAlt(w) / UNIT)} m`, g.x - 4, g.y + g.h + 20, { size: 14, weight: 800, font: DISPLAY, color: '#ffffff', shadow: true });
        text(ctx, w.finalReady ? 'éclat' : `${fmtM(goal / UNIT)}`, g.x - 2, g.y - 8, { size: 12, weight: 700, color: 'rgba(255,255,255,0.85)', shadow: true });
        // la réserve
        if (reserveOpen(w)) {
            const r = LAY.reserve;
            const usable = canSwap(w);
            roundRect(ctx, r.x, r.y, r.w, r.h, 14);
            ctx.fillStyle = s.hover === 'reserve' && usable ? 'rgba(40,56,110,0.8)' : 'rgba(10,14,34,0.58)';
            ctx.fill();
            ctx.strokeStyle = usable ? 'rgba(255,211,110,0.85)' : 'rgba(255,255,255,0.25)';
            ctx.lineWidth = 2;
            ctx.stroke();
            text(ctx, 'Réserve', r.x + 10, r.y + 18, { size: 12, weight: 800, color: '#ffffff' });
            if (!coarse) text(ctx, 'Maj', r.x + r.w - 10, r.y + 18, { size: 11, weight: 700, color: 'rgba(255,255,255,0.6)', align: 'right' });
            if (w.reserve) drawItemIcon(ctx, w.reserve.type, w.reserve.col, r.x + r.w / 2, r.y + r.h - 12, 0.5);
            else text(ctx, 'vide', r.x + r.w / 2, r.y + r.h / 2 + 16, { size: 13, weight: 600, color: 'rgba(255,255,255,0.5)', align: 'center' });
        }
        // le niveau à bulle
        const lv = LAY.level;
        const lw = art.level.w;
        text(ctx, 'Équilibre', lv.x + lw / 2, lv.y - 8, { size: 12, weight: 800, color: '#ffffff', align: 'center', shadow: true });
        ctx.drawImage(art.level.c, lv.x, lv.y, lw, art.level.h);
        const b = balance(w.tower, w.baseIdx);
        const v = clamp(b.worst, -1.2, 1.2);
        const bx = lv.x + lw / 2 + v * (lw / 2) * 0.8;
        ctx.beginPath();
        ctx.ellipse(bx, lv.y + 11, 10, 7, 0, 0, TAU);
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(20,28,60,0.6)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // l'éclat, tout en haut (étape 5), tant qu'on ne le voit pas encore
        if (w.stageIdx === STAGES.length - 1 && w.state !== 'final' && w.state !== 'won') {
            const sAlt = goalAlt(w) + 240;
            const sy = syOf(sAlt);
            if (sy < 60 * U) {
                const ix = portrait ? UW - 74 : LAY.wind.x + 150;
                const iy = portrait ? LAY.next.y + 74 : LAY.wind.y;
                ctx.drawImage(art.halo, ix - 22, iy - 24, 44, 44);
                ctx.drawImage(art.shard.c, ix - 8, iy - 13, 16, 22);
                text(ctx, `↑ ${fmtM((sAlt - topAlt(w)) / UNIT)} m`, ix + 14, iy + 5, { size: 13, weight: 800, color: '#ffd36e', shadow: true });
            }
        }
        // le vent
        const sc = stageScn(w);
        if (sc.wind) {
            const wd = LAY.wind;
            const str = Math.abs(w.wind);
            const dir = Math.sign(w.wind) || (w.windWarn ? w.windWarn.dir : 1);
            let label = 'Calme';
            let col = 'rgba(255,255,255,0.8)';
            if (str > 0.2) {
                label = `Rafale ${'›'.repeat(Math.round(str))}`;
                if (dir < 0) label = `${'‹'.repeat(Math.round(str))} Rafale`;
                col = '#ffd36e';
            } else if (w.windWarn) {
                label = w.windWarn.dir > 0 ? 'Rafale bientôt ›' : '‹ Rafale bientôt';
                col = Math.floor(s.t * 5) % 2 ? '#ffd36e' : '#ffffff';
            }
            roundRect(ctx, wd.x - 80, wd.y - 15, 160, 26, 13);
            ctx.fillStyle = 'rgba(10,14,34,0.55)';
            ctx.fill();
            text(ctx, label, wd.x, wd.y + 4, { size: 14, weight: 800, color: col, align: 'center' });
        }
    }

    function drawToast(ctx) {
        const tst = s.toast;
        if (!tst) return;
        const k = Math.min(1, tst.t / 0.25, (tst.dur - tst.t) / 0.3);
        if (k <= 0) return;
        const L = LAY.toast;
        ctx.globalAlpha = k;
        const pw = L.w;
        const px = L.x;
        const py = L.y;
        ctx.font = `600 13px "DM Sans", system-ui, sans-serif`;
        const words = tst.text.split(' ');
        const lines = [''];
        words.forEach((wd) => {
            const tryL = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${wd}` : wd;
            if (ctx.measureText(tryL).width > pw - 74 && lines[lines.length - 1]) lines.push(wd);
            else lines[lines.length - 1] = tryL;
        });
        const ph = Math.max(58, 22 + lines.length * 17);
        roundRect(ctx, px, py, pw, ph, 14);
        ctx.fillStyle = 'rgba(255,248,230,0.97)';
        ctx.fill();
        const face = art.people.faces[tst.who];
        ctx.drawImage(face.c, px + 8, py + ph - face.h - 2, face.w, face.h);
        const name = SPEAKERS[tst.who];
        ctx.font = `800 11px "DM Sans", system-ui, sans-serif`;
        const nw = ctx.measureText(name).width + 18;
        roundRect(ctx, px + 58, py - 9, nw, 19, 9.5);
        ctx.fillStyle = '#ffd36e';
        ctx.fill();
        text(ctx, name, px + 58 + nw / 2, py + 4.5, { size: 11, weight: 800, align: 'center', color: '#2a1d05' });
        lines.slice(0, 4).forEach((l, i) => text(ctx, l, px + 62, py + 26 + i * 17, { size: 13, weight: 600, color: '#2a2f45' }));
        ctx.globalAlpha = 1;
    }

    function drawBanner(ctx) {
        const W = UW; // repère de l'interface (agrandi en portrait)
        const H = UH;
        const b = s.banner;
        if (!b) return;
        const k = Math.min(1, b.t / 0.2, (b.dur - b.t) / 0.3);
        if (k <= 0) return;
        ctx.globalAlpha = k;
        const pw = Math.min(W - 40, 340);
        const y = portrait ? H * 0.42 : H * 0.36;
        roundRect(ctx, W / 2 - pw / 2, y - (1 - k) * 12, pw, b.sub ? 70 : 52, 16);
        ctx.fillStyle = b.color;
        ctx.fill();
        text(ctx, b.title, W / 2, y + 36 - (1 - k) * 12, { size: 30, weight: 800, font: DISPLAY, align: 'center' });
        if (b.sub) text(ctx, b.sub, W / 2, y + 58 - (1 - k) * 12, { size: 14, weight: 700, align: 'center', color: 'rgba(255,255,255,0.92)' });
        ctx.globalAlpha = 1;
    }

    function drawCard(ctx) {
        const W = UW; // repère de l'interface (agrandi en portrait)
        const H = UH;
        const w = s.w;
        if (w.state !== 'card') return;
        const k = Math.min(1, w.stateT / 0.3, (DUR.card - w.stateT) / 0.35);
        if (k <= 0) return;
        const st = stage(w);
        const ev = stageScn(w).event;
        const bh = portrait ? 200 : 168;
        const y0 = portrait ? H * 0.3 : H * 0.27;
        ctx.globalAlpha = k;
        ctx.fillStyle = 'rgba(8,12,32,0.74)';
        ctx.fillRect(0, y0, W, bh);
        text(ctx, `Étape ${w.stageIdx + 1} / ${STAGES.length}`, W / 2, y0 + 30, { size: 15, weight: 800, align: 'center', color: '#ffd36e' });
        text(ctx, st.name, W / 2, y0 + 70, { size: portrait ? 32 : 36, weight: 800, font: DISPLAY, align: 'center' });
        text(ctx, `Objectif : +${st.goal} m (palier à ${fmtM(goalAlt(w) / UNIT)} m)`, W / 2, y0 + 98, { size: 14, weight: 700, align: 'center', color: 'rgba(255,255,255,0.9)' });
        const news = st.news;
        if (portrait && news.length > 46) {
            const cut = news.lastIndexOf(' ', Math.floor(news.length / 2) + 6);
            text(ctx, news.slice(0, cut), W / 2, y0 + 124, { size: 13, weight: 600, align: 'center', color: 'rgba(255,255,255,0.8)' });
            text(ctx, news.slice(cut + 1), W / 2, y0 + 142, { size: 13, weight: 600, align: 'center', color: 'rgba(255,255,255,0.8)' });
        } else text(ctx, news, W / 2, y0 + 124, { size: 13, weight: 600, align: 'center', color: 'rgba(255,255,255,0.8)' });
        if (ev) text(ctx, `Imprévu du jour : ${EVENTS[ev].name}`, W / 2, y0 + bh - 16, { size: 14, weight: 800, align: 'center', color: '#ffd36e' });
        ctx.globalAlpha = 1;
    }

    function drawTitle(ctx) {
        s.cam.alt = -70 + Math.sin(s.t * 0.3) * 6;
        drawBackdrop(ctx, s.cam.alt, 0);
        ctx.save();
        ctx.translate(W / 2 + (portrait ? 0 : 150), H + s.cam.alt * Z);
        ctx.scale(Z, Z);
        drawTowerOf(ctx, demo.tower, demo.bonhommes, null);
        ctx.restore();
        ctx.fillStyle = 'rgba(8,12,32,0.35)';
        ctx.fillRect(0, 0, W, H);
    }

    function drawTitleUI(ctx) {
        const W = UW; // repère de l'interface (agrandi en portrait)
        const cx = portrait ? W / 2 : W * 0.36;
        const ty = portrait ? 96 : 92;
        text(ctx, 'LA TOUR DES', cx, ty, { size: 24, weight: 800, font: DISPLAY, align: 'center', shadow: true });
        text(ctx, 'BONSHOMMES', cx, ty + 54, { size: portrait ? 46 : 60, weight: 800, font: DISPLAY, align: 'center', shadow: true });
        text(ctx, 'Les éclats de l’Étoile · grand jeu', cx, ty + 86, { size: 15, weight: 700, align: 'center', color: '#ffd36e', shadow: true });
        const by = ty + 112;
        const btns = [
            { id: 'play', label: 'Jouer', primary: true, x: cx - 160, y: by, w: 150, h: 42 },
            { id: 'rules', label: 'Les règles', x: cx + 10, y: by, w: 150, h: 42 }
        ];
        btns.forEach((b) => drawButton(ctx, b, s.hover === b.id));
        s.buttons = btns;
        let y = by + 74;
        text(ctx, `Tour du ${dd} : la même pour tout le monde aujourd’hui.`, cx, y, { size: 13, weight: 700, align: 'center', color: '#ffffff', shadow: true });
        y += 24;
        text(ctx, 'Imprévus du jour', cx, y, { size: 13, weight: 800, align: 'center', color: '#ffd36e', shadow: true });
        [1, 2, 3].forEach((si) => {
            y += 19;
            text(ctx, `Étape ${si + 1} : ${EVENTS[scn.events[si]].name}`, cx, y, { size: 13, weight: 600, align: 'center', color: 'rgba(255,255,255,0.92)', shadow: true });
        });
        const best = getBest(ID);
        if (best) text(ctx, `Ton record : ${nf(best)}`, cx, y + 26, { size: 13, weight: 800, align: 'center', color: '#7be0a3', shadow: true });
    }

    function drawRules(ctx) {
        const W = UW; // repère de l'interface (agrandi en portrait)
        const H = UH;
        const pw = Math.min(W - 24, 620);
        const px = (W - pw) / 2;
        const lines = [];
        ctx.font = `600 14px "DM Sans", system-ui, sans-serif`;
        RULES.forEach((r) => {
            const words = r.split(' ');
            let cur = '';
            const out = [];
            words.forEach((wd) => {
                const t = cur ? `${cur} ${wd}` : wd;
                if (ctx.measureText(t).width > pw - 70 && cur) {
                    out.push(cur);
                    cur = wd;
                } else cur = t;
            });
            out.push(cur);
            lines.push(out);
        });
        const ph = 120 + lines.reduce((n, l) => n + l.length * 19 + 8, 0);
        const py = Math.max(10, (H - ph) / 2);
        roundRect(ctx, px, py, pw, ph, 22);
        ctx.fillStyle = '#121a36';
        ctx.fill();
        text(ctx, 'Les règles', W / 2, py + 40, { size: 26, weight: 800, font: DISPLAY, align: 'center' });
        let y = py + 70;
        lines.forEach((l, i) => {
            circle(ctx, px + 30, y - 5, 4, ['#ffd36e', '#7be0a3', '#7fc8ff', '#ff9ad5', '#ffb066', '#c9b6ff'][i]);
            l.forEach((str) => {
                text(ctx, str, px + 44, y, { size: 14, weight: 600, color: 'rgba(255,255,255,0.9)' });
                y += 19;
            });
            y += 8;
        });
        const b = { id: 'play', label: 'Jouer', primary: true, x: W / 2 - 75, y: py + ph - 54, w: 150, h: 40 };
        drawButton(ctx, b, s.hover === 'play');
        s.buttons = [b];
    }

    function drawIntro(ctx) {
        const W = UW; // repère de l'interface (agrandi en portrait)
        const k = s.phaseT;
        const [who, str] = k < 3.2
            ? ['Mamie', 'Un éclat de l’Étoile s’est accroché tout là-haut, sous l’aurore ! Pas d’échelle assez haute… alors on empile des bonshommes.']
            : ['Flocon', 'Je tiens la grue, Mamie roule les boules. Allez, on monte !'];
        s.toast = { who, text: str, t: Math.min(1, (k % 3.2) + 0.3), dur: 99 };
        drawToast(ctx);
        s.toast = null;
        text(ctx, coarse ? 'Touche pour passer' : 'Espace ou clic pour passer', W - 16, portrait ? 100 : 74, { size: 12, weight: 700, align: 'right', color: 'rgba(255,255,255,0.8)', shadow: true });
    }

    function ui(ctx, fn) {
        ctx.save();
        ctx.scale(U, U);
        fn(ctx);
        ctx.restore();
        s.btnScale = U;
    }

    function render(ctx) {
        if (s.phase === 'title') {
            drawTitle(ctx);
            ui(ctx, drawTitleUI);
            return;
        }
        if (s.phase === 'rules') {
            drawBackdrop(ctx, -70, 0);
            ctx.fillStyle = 'rgba(8,12,32,0.6)';
            ctx.fillRect(0, 0, W, H);
            ui(ctx, drawRules);
            return;
        }
        drawWorld(ctx);
        for (let i = 0; i < s.flakes.length; i++) {
            const f = s.flakes[i];
            ctx.fillStyle = 'rgba(255,255,255,0.75)';
            ctx.fillRect(f.x - f.r * 0.7, f.y - f.r * 0.7, f.r * 1.4, f.r * 1.4);
        }
        if (s.phase === 'intro') {
            ui(ctx, drawIntro);
            return;
        }
        ui(ctx, (c) => {
            drawHud(c);
            drawCard(c);
            drawToast(c);
            drawBanner(c);
            if (s.phase === 'ending' && s.w.state === 'won') {
                c.globalAlpha = Math.min(1, s.phaseT / 0.4);
                text(c, 'L’éclat est à nous !', UW / 2, portrait ? UH * 0.4 : UH * 0.36, { size: portrait ? 34 : 42, weight: 800, font: DISPLAY, align: 'center', shadow: true });
                c.globalAlpha = 1;
            }
        });
        if (s.phase === 'results' && s.results) {
            s.buttons = drawResults(ctx, W, H, s.results, s.phaseT, s.hover);
            s.btnScale = 1;
        }
    }

    // ---------------------------------------------------------------- commandes
    function press(id) {
        if (id === 'play') startGame(false);
        else if (id === 'rules') {
            s.phase = 'rules';
            s.phaseT = 0;
        } else if (id === 'replay') {
            s.phase = 'title';
            s.phaseT = 0;
        } else if (id === 'exit') {
            if (props.onExit) props.onExit();
            else s.phase = 'title';
        }
    }
    const inReserve = (cx, cy) => {
        const r = LAY.reserve;
        const x = cx / U;
        const y = cy / U;
        return s.w && reserveOpen(s.w) && x >= r.x - 6 && x <= r.x + r.w + 6 && y >= r.y - 6 && y <= r.y + r.h + 6;
    };
    function act(kind) {
        if (s.phase !== 'play' || s.bot) return;
        if (kind === 'swap') swapReserve(s.w);
        else dropItem(s.w);
    }

    const game = {
        update,
        render,
        canPause: () => s.phase === 'play',
        blur() {},
        keyDown(code, repeat) {
            if (repeat) return;
            if (s.phase === 'intro') {
                if (code === 'Space' || code === 'Enter' || code === 'ArrowDown') {
                    s.phase = 'play';
                    s.phaseT = 0;
                }
                return;
            }
            if ((code === 'Enter' || code === 'Space') && ['title', 'rules', 'results'].includes(s.phase)) {
                const primary = (s.buttons || []).find((b) => b.primary);
                if (primary && (s.phase !== 'results' || s.phaseT > 1)) press(primary.id);
                return;
            }
            if (s.phase !== 'play') return;
            if (code === 'Space' || code === 'Enter' || code === 'ArrowDown' || code === 'KeyS') act('drop');
            else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'ArrowUp' || code === 'KeyR' || code === 'KeyC' || code === 'KeyW') act('swap');
        },
        keyUp() {},
        pointerDown(x, y) {
            if (s.phase === 'intro') {
                s.phase = 'play';
                s.phaseT = 0;
                return;
            }
            if (s.phase === 'play') {
                act(inReserve(x, y) ? 'swap' : 'drop');
                return;
            }
            const k = s.btnScale || 1;
            const b = hitButton(s.buttons, x / k, y / k);
            if (b && (s.phase !== 'results' || s.phaseT > 0.8)) press(b.id);
        },
        pointerMove(x, y) {
            if (s.phase === 'play') {
                s.hover = inReserve(x, y) ? 'reserve' : null;
                return;
            }
            const k = s.btnScale || 1;
            const b = hitButton(s.buttons, x / k, y / k);
            s.hover = b ? b.id : null;
        },
        pointerUp() {}
    };

    if (__TEST_MODE__) {
        // console de test : window.tower
        window.tower = {
            s,
            scn,
            day,
            get w() {
                return s.w;
            },
            start: (skipIntro = true) => startGame(skipIntro),
            // état lisible : phase, étape, temps, score détaillé
            state: () => {
                const w = s.w;
                if (!w) return { phase: s.phase };
                const sc = scoreOf(w);
                return { phase: s.phase, état: w.state, étape: w.stageIdx + 1, temps: fmtTime(w.time), secondes: Math.round(w.time), essais: w.lives, hauteur: sc.meters, score: sc.total, détail: sc, stats: { ...w.stats }, imprévus: scn.events };
            },
            // le robot joue la partie à l'écran (sigma : erreur de timing en s ; speed : pas de simulation par image)
            bot: (opts = {}) => {
                if (!s.w || s.phase !== 'play') startGame(true);
                s.bot = makeBot(opts);
                s.speed = opts.speed || 1;
                return 'Le robot joue.';
            },
            stop: () => {
                s.bot = null;
                s.speed = 1;
            },
            drop: () => s.w && dropItem(s.w),
            swap: () => s.w && swapReserve(s.w),
            speed: (k = 1) => {
                s.speed = k;
            },
            // partie entière sans dessin, même scénario du jour : durée et score
            sim: (opts = {}) => {
                const w = createWorld(scn);
                const bot = makeBot(opts);
                let guard = 0;
                while (!['won', 'over'].includes(w.state) && guard++ < 120 * 1500) {
                    botTick(w, bot);
                    stepWorld(w, STEP);
                    w.events.length = 0;
                }
                const sc = scoreOf(w);
                return { état: w.state, temps: fmtTime(w.time), secondes: Math.round(w.time), score: sc.total, mention: gradeFor(sc.total, GRADES), détail: sc, stats: w.stats };
            },
            // avance d'un coup jusqu'au début de l'étape n (1 à 5), avec le robot parfait
            stage: (n) => {
                if (!s.w || s.phase !== 'play') startGame(true);
                const w = s.w;
                const bot = makeBot({ sigma: 0, think: 0.05 });
                let guard = 0;
                while (w.stageIdx < n - 1 && !['won', 'over'].includes(w.state) && guard++ < 120 * 1500) {
                    botTick(w, bot);
                    stepWorld(w, STEP);
                    handleEvents();
                }
                s.fallers = [];
                s.pops = [];
                s.parts = [];
                s.toast = null;
                s.toastQ = [];
                s.banner = null;
                s.cam.alt = hookAlt(w) + 30 - (H - HOOK_Y) / Z;
                return `Étape ${w.stageIdx + 1}`;
            },
            finish: () => {
                if (!s.w) startGame(true);
                finish();
            },
            grades: GRADES,
            game
        };
    }
    return game;
}

export default function TowerGame({ onScore, onStart, now, onExit }) {
    // Date figée à l'ouverture : l'horloge du site avance chaque minute, la partie ne doit pas redémarrer
    const [start] = useState(() => now || new Date());
    // téléphone tenu droit : le jeu passe en portrait (la tour se voit mieux), à la hauteur que laisse l'écran ; sinon paysage
    const [dims] = useState(() => {
        if (typeof window === 'undefined' || window.innerHeight <= window.innerWidth * 1.1) return { w: 800, h: 480 };
        const h = (480 * (window.innerHeight - 270)) / Math.max(200, window.innerWidth - 36);
        return { w: 480, h: Math.round(clamp(h, 720, 900)) };
    });
    const exitRef = useRef(onExit);
    exitRef.current = onExit;
    const create = useCallback((api) => createTower(api, { now: start, onExit: () => exitRef.current && exitRef.current() }), [start]);
    return <GameCanvas pausable fixedStep width={dims.w} height={dims.h} create={create} onScore={onScore} onStart={onStart} label="La Tour des bonshommes" />;
}
