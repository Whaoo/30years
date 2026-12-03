import { useCallback, useRef, useState } from 'react';
import GameCanvas from '../GameCanvas';
import { DISPLAY, TAU, roundRect, text } from '../draw';
import { getBest } from '../scores';
import { dailyRng, scoreCode } from '../../december/seed';
import { drawButton, drawResults, gradeFor, hitButton } from '../../december/results';
import { firstTryOfDay, passCode } from '../../december/quest';
import { doorByGame } from '../../december/calendar';
import {
    BLOCK, BREAKING, BURST, DEAD_T, FOES, FUSE, GH, GRADES, GW, HURRY, ITEMS, LIVES, MAX_BOMBS, MAX_RANGE, PTS, SLEEP_T, SPEEDS,
    STAGES, STEP, TIME_LIMIT, WALL, ascii, createWorld, idx, liveScore, loadStage, makeLevels, nextStage, scoreOf, stepWorld
} from './rules.js';
import { botTick, makeBot } from './bot.js';
import { P_FEET, P_H, TALL, makeArt, makeBackground } from './art.js';

/* global __TEST_MODE__ */

// « Pétards de neige » (`petards`) : mini-jeu de la porte 14, 2 à 4 minutes.
// Vue de dessus, une grille : Flocon pose des pétards de neige (boules tassées à la mèche de givre) qui éclatent en
// croix en gerbes de poudreuse : elles cassent les congères, révèlent les bonus et endorment les grincheux de l'hiver.
// Gare à sa propre gerbe ! Quand tous les grincheux du jardin dorment, l'arche de givre (cachée sous une congère)
// s'ouvre. 4 jardins du jour (graine = date de Paris), un chrono de 4 minutes pour la partie, 3 vies.
// Les règles et la simulation sont dans rules.js (déterministes, à pas fixe), le robot de test dans bot.js,
// les dessins (tous peints une fois hors écran) dans art.js. Score détaillé : scoreOf (rules.js).

const ID = 'petards';
const KEYS = { ArrowRight: 0, KeyD: 0, ArrowDown: 1, KeyS: 1, ArrowLeft: 2, KeyA: 2, ArrowUp: 3, KeyW: 3 };
const PLACE = new Set(['Space', 'Enter', 'NumpadEnter', 'KeyX', 'KeyE']);
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const nf = (n) => Math.round(n).toLocaleString('fr-FR');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const TIPS = {
    start: 'Espace pose un pétard de neige. Il éclate en croix : file te cacher hors de sa ligne !',
    startTouch: 'Le bouton rouge pose un pétard de neige. Il éclate en croix : file te cacher hors de sa ligne !',
    block: 'Les congères cachent des bonus… et l’arche de givre.',
    curious: 'Les bonshommes grognons sont curieux : ils viennent renifler les pétards !',
    exitShown: 'L’arche de givre ! Elle s’ouvre quand tous les grincheux dorment.',
    exitOpen: 'Tout le monde dort : l’arche est ouverte, files-y !',
    exitOpenHidden: 'Tout le monde dort ! Reste à trouver l’arche sous une congère.',
    glint: 'Une congère scintille… l’arche serait-elle dessous ?',
    gerbe: 'Aïe, ta propre gerbe ! Flocon se secoue et repart.',
    foe: 'Attrapé par un grincheux ! Flocon se secoue et repart.',
    hurry: 'Plus que 30 secondes !',
    windup: 'Le crabe lève les pinces : il va foncer, sors de sa ligne !',
    hat: 'Le Bougon a perdu son chapeau… et sa patience !',
    chain: 'Plusieurs d’un coup : chaque grincheux de plus rapporte 100 de mieux !'
};

const CARDS = [
    { foe: 'grognon', lines: ['Deux bonshommes grognons boudent dans le potager.', 'Endors-les avec tes pétards de neige,', 'puis trouve l’arche de givre sous une congère.'] },
    { foe: 'crabe', lines: ['Un crabe des glaces patrouille sur les quais :', 's’il te voit, il lève les pinces et fonce !', 'Un pétard sur son chemin l’arrête net.'] },
    { foe: 'froufrou', lines: ['Des chauves-souris de givre volent', 'par-dessus les congères et te suivent.', 'Attends-les à l’abri, le pétard prêt.'] },
    { foe: 'bougon', lines: ['Le Bougon garde l’éclat de l’Étoile.', 'Il faut deux gerbes : la première lui fait', 'perdre son chapeau… et sa patience.'] }
];

const RULES = [
    'Flèches ou ZQSD : marcher. Espace : poser un pétard de neige.',
    'Il éclate en croix : la gerbe casse les congères et endort les grincheux.',
    'Ne reste pas dans ta propre gerbe ! 3 vies, un chrono de 4 minutes.',
    'Tout le monde dort : l’arche de givre s’ouvre. 4 jardins, puis l’éclat.'
];
const RULES_TOUCH = [
    'La croix : marcher. Le bouton rouge : poser un pétard.',
    'Il éclate en croix : la gerbe casse les congères',
    'et endort les grincheux. Ne reste pas dedans !',
    '3 vies, 4 minutes, 4 jardins : l’arche s’ouvre',
    'quand tout le monde dort.'
];

function layoutFor(W, H, portrait) {
    const cols = GW - 2;
    const rows = GH - 2;
    if (portrait) {
        const cs = Math.floor(Math.min((W - 24) / (cols + 0.8), 46));
        const fw = Math.round(cs * 0.4);
        const bw = cols * cs;
        const bh = rows * cs;
        const bx = Math.round((W - bw) / 2);
        const by = 96 + fw;
        const strip = by + bh + fw + 8;
        const cy = Math.round((strip + 62 + H) / 2);
        return {
            cs, fw, cols, rows, bx, by, bw, bh, strip,
            pad: { x: 118, y: cy, r: clamp((H - strip - 60) / 2.2, 70, 96) },
            btn: { x: W - 100, y: cy, r: clamp((H - strip - 60) / 3, 52, 70) }
        };
    }
    const cs = Math.floor(Math.min((H - 28) / (rows + 0.8), (W - 300) / (cols + 0.8)));
    const fw = Math.round(cs * 0.4);
    const bw = cols * cs;
    const bh = rows * cs;
    const bx = W - bw - fw - 14;
    const by = Math.round((H - bh) / 2);
    const panel = { x: 12, y: 12, w: bx - fw - 26, h: H - 24 };
    return {
        cs, fw, cols, rows, bx, by, bw, bh, panel,
        pad: { x: panel.x + 76, y: H - 84, r: 60 },
        btn: { x: panel.x + panel.w - 50, y: H - 76, r: 44 }
    };
}

function createPetards(api, props) {
    const W = api.width;
    const H = api.height;
    const portrait = H > W;
    const now = props.now || new Date();
    let { day } = dailyRng(ID, now);
    const coarse = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const touchUI = coarse || portrait;
    const door = doorByGame(ID);
    const lay = layoutFor(W, H, portrait);
    const cs = lay.cs;
    const art = makeArt(cs);
    const bgs = {};
    const bgFor = (key) => bgs[key] || (bgs[key] = makeBackground(W, H, lay, key, portrait));
    let titleBg = null;
    let levels = makeLevels(day);
    const dd = () => day.split('-').reverse().slice(0, 2).join('/');

    const s = {
        phase: 'title', // title, card, play, clear, ending, results
        phaseT: 0,
        t: 0,
        w: null,
        keys: [],
        pad: { id: null, dir: -1 },
        btnT: 0,
        buttons: [],
        hover: null,
        parts: [],
        pops: [],
        toast: null,
        toastQ: [],
        told: {},
        shake: 0,
        results: null,
        bot: null,
        clearInfo: null,
        ending: null
    };

    // ---------------------------------------------------------------- repères
    const X = (x) => lay.bx + (x - 1) * cs; // bord gauche de la case
    const Y = (y) => lay.by + (y - 1) * cs; // bord haut
    const CX = (x) => X(x) + cs / 2;
    const CY = (y) => Y(y) + cs / 2;

    function tell(key, force = false) {
        if (s.told[key] && !force) return;
        s.told[key] = true;
        const str = TIPS[key] || key;
        if (s.toastQ.length > 2) s.toastQ.shift();
        s.toastQ.push({ str, t: 0, dur: Math.max(3, str.length / 24) });
    }
    function pop(x, y, str, color = '#ffd36e', size = 18) {
        s.pops.push({ x, y, str, color, size, t: 0 });
    }
    function puff(x, y, n, spread = 60, life = 0.6) {
        if (s.parts.length > 260) return;
        for (let i = 0; i < n; i++) {
            const a = Math.random() * TAU;
            const v = spread * (0.3 + Math.random() * 0.7);
            s.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 10, t: 0, life: life * (0.6 + Math.random() * 0.6), r: cs * (0.12 + Math.random() * 0.14), img: art.puff });
        }
    }
    function sparkle(x, y, n) {
        for (let i = 0; i < n; i++) {
            const a = Math.random() * TAU;
            s.parts.push({ x, y, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70 - 30, t: 0, life: 0.7, r: cs * 0.16, img: art.sparkle });
        }
    }

    // ---------------------------------------------------------------- la partie
    function startGame() {
        api.reportStart(); // une partie commence : elle compte dès lors comme un essai officiel (jeux de porte)
        s.w = createWorld(levels);
        s.parts = [];
        s.pops = [];
        s.toast = null;
        s.toastQ = [];
        s.told = {};
        s.results = null;
        s.ending = null;
        s.keys = [];
        s.pad = { id: null, dir: -1 };
        openCard();
    }
    function openCard() {
        s.phase = 'card';
        s.phaseT = 0;
    }
    function play() {
        s.phase = 'play';
        s.phaseT = 0;
        const i = s.w.stageIdx;
        if (i === 0) tell(touchUI ? 'startTouch' : 'start');
    }

    function finish() {
        const w = s.w;
        const sc = scoreOf(w);
        const st = w.stats;
        const best = getBest(ID);
        const isRecord = api.reportScore(sc.total) || false;
        const official = firstTryOfDay(ID, day, sc.total);
        const stagesPts = st.stages * PTS.stage;
        s.results = {
            title: sc.won ? 'L’éclat est rapporté !' : w.stats.reason === 'time' ? 'Le chrono est fini' : 'Flocon est tout givré',
            subtitle: `Jardins du ${dd()} · ${st.stages} / ${STAGES.length} traversé${st.stages > 1 ? 's' : ''} · ${clock(w.time)}`,
            score: sc.total,
            stars: null,
            grade: gradeFor(sc.total, GRADES),
            rows: [
                ['Grincheux endormis', `${st.foes} / ${st.foesTotal}${st.chainPts ? ` (+${nf(st.chainPts)} en série)` : ''}  ·  ${nf(sc.foes)}`],
                ['Congères cassées', `${st.blocks}  ·  ${nf(sc.blocks)}`],
                ['Bonus ramassés', `${st.items}  ·  ${nf(sc.items)}`],
                ['Jardins traversés', `${st.stages} / ${STAGES.length}  ·  ${nf(stagesPts)}${sc.eclat ? ` + éclat ${sc.eclat}` : ''}`],
                ['Temps', sc.won ? `${clock(w.time)}, reste ${clock(sc.left)}  ·  +${nf(sc.timePts)}` : `${clock(w.time)}  ·  0`],
                ['Vies gardées', sc.won ? `${w.lives} / ${LIVES}  ·  +${nf(sc.livesPts)}` : `${w.lives} / ${LIVES}  ·  0`]
            ],
            best,
            isRecord,
            official,
            code: `${scoreCode(ID, day, sc.total)}${door ? ` · passage ${passCode(ID)}` : ''}`,
            buttons: door ? [{ id: 'replay', label: 'Rejouer' }, { id: 'exit', label: 'Quête ▸', primary: true }] : [{ id: 'replay', label: 'Rejouer', primary: true }],
            summary: { score: sc.total, grade: gradeFor(sc.total, GRADES), won: sc.won, time: clock(w.time), seconds: Math.round(w.time), stages: st.stages, lives: w.lives, deaths: st.deaths, foes: st.foes, blocks: st.blocks, items: st.items, reason: st.reason, stageTimes: st.stageTimes.map((t) => Math.round(t)) }
        };
        s.phase = 'results';
        s.phaseT = 0;
    }

    // les événements de la simulation : effets, bulles, messages
    function handleEvents() {
        const w = s.w;
        for (const e of w.events) {
            switch (e.type) {
                case 'bomb':
                    break;
                case 'burst': {
                    s.shake = Math.max(s.shake, 0.12);
                    const n = 1 + e.arms.reduce((a, b) => a + b, 0);
                    puff(CX(e.x), CY(e.y), Math.min(8, 3 + n), cs * 2.2, 0.5);
                    for (let d = 0; d < 4; d++) {
                        for (let k = 1; k <= e.arms[d]; k++) puff(CX(e.x + [1, 0, -1, 0][d] * k), CY(e.y + [0, 1, 0, -1][d] * k), 1, cs * 1.2, 0.45);
                    }
                    break;
                }
                case 'block':
                    puff(CX(e.x), CY(e.y), 5, cs * 1.6, 0.6);
                    if (!s.told.block && w.stats.blocks >= 2) tell('block');
                    break;
                case 'reveal':
                    sparkle(CX(e.x), CY(e.y), 4);
                    break;
                case 'exitShown':
                    sparkle(CX(e.x), CY(e.y), 8);
                    tell(e.open ? 'exitOpen' : 'exitShown');
                    break;
                case 'exitOpen':
                    if (e.shown) {
                        sparkle(CX(w.exit.x), CY(w.exit.y), 10);
                        tell('exitOpen', true);
                    } else tell('exitOpenHidden');
                    break;
                case 'glint':
                    if (!w.exit.open || !w.exit.shown) tell('glint');
                    break;
                case 'pickup':
                    sparkle(CX(e.x), CY(e.y), 6);
                    pop(CX(e.x), Y(e.y), `${ITEMS[e.item].name} !`, '#bfe9ff', 17);
                    break;
                case 'foeHit':
                    sparkle(CX(e.x), CY(e.y), 6);
                    pop(CX(e.x), Y(e.y) - cs * 0.2, e.bonus ? `+${e.pts} +${e.bonus}` : `+${e.pts}`, e.bonus ? '#ff9ad5' : '#ffd36e', e.bonus ? 20 : 18);
                    if (e.k === 2) tell('chain');
                    break;
                case 'foeHat':
                    puff(CX(e.x), Y(e.y), 6, cs * 1.4, 0.5);
                    pop(CX(e.x), Y(e.y) - cs * 0.3, 'Son chapeau !', '#ff9ad5', 16);
                    tell('hat');
                    break;
                case 'dead':
                    s.shake = 0.35;
                    tell(e.cause === 'gerbe' ? 'gerbe' : 'foe', true);
                    puff(CX(e.x), CY(e.y), 8, cs * 1.5, 0.6);
                    break;
                case 'respawn':
                    break;
                case 'hurry':
                    tell('hurry');
                    break;
                case 'clear':
                case 'won': {
                    const t = w.stats.stageTimes[w.stats.stageTimes.length - 1] || 0;
                    s.clearInfo = { stage: w.stageIdx, time: t, final: e.type === 'won' };
                    sparkle(CX(w.exit.x), CY(w.exit.y), 14);
                    s.phase = e.type === 'won' ? 'ending' : 'clear';
                    s.phaseT = 0;
                    if (e.type === 'won') s.ending = 'won';
                    break;
                }
                case 'over':
                    s.phase = 'ending';
                    s.phaseT = 0;
                    s.ending = e.reason;
                    break;
                default:
                    break;
            }
        }
        w.events.length = 0;
    }

    // ---------------------------------------------------------------- boucle
    function inputDir() {
        if (s.keys.length) return s.keys[s.keys.length - 1];
        return s.pad.dir;
    }
    function update(dt) {
        s.t += dt;
        s.phaseT += dt;
        if (s.shake > 0) s.shake = Math.max(0, s.shake - dt);
        if (s.btnT > 0) s.btnT = Math.max(0, s.btnT - dt);
        const w = s.w;
        if (s.phase === 'card' && s.phaseT > 6.5) play();
        if (s.phase === 'play' && w) {
            if (s.bot) botTick(w, s.bot, dt);
            else w.input.dir = inputDir();
            stepWorld(w, dt);
            handleEvents();
            // le crabe qui lève les pinces : un conseil, la première fois
            if (!s.told.windup && w.foes.some((f) => f.windup > 0)) tell('windup');
            if (!s.told.curious && w.stageIdx === 0 && w.foes.some((f) => f.sniff)) tell('curious');
        }
        if (s.phase === 'clear' && s.phaseT > 2.2) {
            nextStage(w);
            openCard();
        }
        if (s.phase === 'ending' && s.phaseT > 2.4) finish();
        // effets
        for (let i = s.parts.length - 1; i >= 0; i--) {
            const p = s.parts[i];
            p.t += dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= 1 - 2.5 * dt;
            p.vy *= 1 - 2.5 * dt;
            if (p.t >= p.life) s.parts.splice(i, 1);
        }
        for (let i = s.pops.length - 1; i >= 0; i--) {
            s.pops[i].t += dt;
            s.pops[i].y -= 28 * dt;
            if (s.pops[i].t > 1.1) s.pops.splice(i, 1);
        }
        if (!s.toast && s.toastQ.length) s.toast = s.toastQ.shift();
        if (s.toast) {
            s.toast.t += dt;
            if (s.toast.t > s.toast.dur) s.toast = null;
        }
    }

    // ---------------------------------------------------------------- dessin du jardin
    const rowsBuf = Array.from({ length: GH }, () => []);
    function drawBoard(ctx) {
        const w = s.w;
        const key = STAGES[w.stageIdx].key;
        const pil = art.pillars[key];
        const blk = art.blocks[key];
        const tall = cs * TALL;
        rowsBuf.forEach((r) => { r.length = 0; });
        // grincheux et Flocon, rangés par ligne
        for (const f of w.foes) if (f.state !== 'gone') rowsBuf[clamp(Math.floor(f.y + 0.5), 1, GH - 2)].push(f);
        rowsBuf[clamp(Math.floor(w.p.y + 0.5), 1, GH - 2)].push(w.p);
        const breaking = {};
        for (const br of w.breaking) breaking[br.c] = br.t;
        const glintOn = w.exit.glint && !w.exit.shown && (s.t % 1.6) < 0.55;
        for (let y = 1; y < GH - 1; y++) {
            for (let x = 1; x < GW - 1; x++) {
                const c = idx(x, y);
                const g = w.grid[c];
                const px = X(x);
                const py = Y(y);
                if (g === WALL) {
                    ctx.drawImage(pil[(x * 7 + y * 3) % 3], px, py - tall, cs, cs + tall);
                } else if (g === BLOCK) {
                    ctx.drawImage(blk[(x * 5 + y * 11) % 3], px, py - tall, cs, cs + tall);
                    if (glintOn && c === w.exit.c) {
                        const k = (s.t % 1.6) / 0.55;
                        const r = cs * (0.25 + 0.35 * Math.sin(k * Math.PI));
                        ctx.drawImage(art.sparkle, px + cs * 0.62 - r, py - tall * 0.4 - r, r * 2, r * 2);
                    }
                } else if (g === BREAKING) {
                    const k = clamp((breaking[c] ?? 0) / BURST, 0, 1);
                    ctx.globalAlpha = k;
                    const hh = (cs + tall) * (0.35 + 0.65 * k);
                    ctx.drawImage(blk[(x * 5 + y * 11) % 3], px + cs * (1 - k) * 0.1, py + cs - hh + (1 - k) * cs * 0.1, cs * (1 - (1 - k) * 0.2), hh);
                    ctx.globalAlpha = 1;
                } else {
                    if (c === w.exit.c && w.exit.shown) drawExit(ctx, px, py, w);
                    const it = w.shown[c];
                    if (it) {
                        const bob = Math.sin(s.t * 4 + x) * cs * 0.05;
                        ctx.drawImage(art.items[it], px + cs * 0.06, py + cs * 0.02 + bob, cs * 0.88, cs * 0.88);
                    }
                }
            }
            // les pétards de la rangée
            for (const b of w.bombs) {
                if (b.y !== y) continue;
                const hurry = 1 - b.fuse / FUSE;
                const sp = 7 + hurry * 16;
                const k = 1 + Math.sin(b.t * sp) * (0.05 + hurry * 0.06);
                const fr = Math.sin(b.t * sp) > 0.3 ? 1 : 0;
                const sz = cs * k;
                ctx.drawImage(art.petard[fr], CX(b.x) - sz / 2, Y(b.y) + cs - sz, sz, sz);
            }
            // les personnages de la rangée (de gauche à droite)
            const row = rowsBuf[y];
            if (row.length > 1) row.sort((a, b) => a.y - b.y);
            for (const e of row) {
                if (e === w.p) drawFlocon(ctx, w);
                else drawFoe(ctx, e);
            }
        }
        // les gerbes, par-dessus
        for (const bu of w.bursts) {
            const k = bu.t / BURST;
            ctx.globalAlpha = clamp(1.15 - k * k, 0, 1);
            const grow = 0.85 + 0.15 * Math.min(1, k * 5);
            for (let d = 0; d < 4; d++) {
                for (let j = 1; j <= bu.arms[d]; j++) {
                    const gx = bu.x + [1, 0, -1, 0][d] * j;
                    const gy = bu.y + [0, 1, 0, -1][d] * j;
                    const img = j === bu.arms[d] ? art.gerbe.cap[d] : art.gerbe.arm[d];
                    const sz = cs * (d % 2 ? 1 : grow);
                    const sh = cs * (d % 2 ? grow : 1);
                    ctx.drawImage(img, CX(gx) - sz / 2, CY(gy) - sh / 2 - cs * 0.1, sz, sh);
                }
            }
            const cz = cs * 1.3 * (0.8 + 0.25 * Math.min(1, k * 4));
            ctx.drawImage(art.gerbe.center, CX(bu.x) - cz / 2, CY(bu.y) - cz / 2 - cs * 0.1, cz, cz);
            ctx.globalAlpha = 1;
        }
    }

    function drawExit(ctx, px, py, w) {
        const final = STAGES[w.stageIdx].final;
        const tall = cs * TALL;
        if (w.exit.open) {
            const hz = cs * (2 + 0.2 * Math.sin(s.t * 3));
            ctx.globalAlpha = 0.85;
            ctx.drawImage(final ? art.haloGold : art.haloIce, px + cs / 2 - hz / 2, py + cs * 0.35 - hz / 2, hz, hz);
            ctx.globalAlpha = 1;
        }
        if (final) ctx.drawImage(art.eclat[w.exit.open ? 1 : 0], px, py - tall + (w.exit.open ? Math.sin(s.t * 3) * cs * 0.06 : 0), cs, cs + tall);
        else ctx.drawImage(art.arch[w.exit.open ? 1 : 0], px, py - tall, cs, cs + tall);
    }

    function drawFlocon(ctx, w) {
        const p = w.p;
        const x = CX(p.x);
        const feet = Y(p.y) + cs * 0.86;
        const ph = cs * P_H;
        const top = feet - cs * P_FEET;
        if (w.state === 'dead' || s.ending === 'lives') {
            const k = Math.min(1, p.deadT / DEAD_T);
            const jig = k > 0.7 ? Math.sin(p.deadT * 60) * cs * 0.04 : 0;
            ctx.drawImage(art.floconFrozen, x - cs / 2 + jig, top, cs, ph);
            return;
        }
        if ((s.phase === 'clear' || s.phase === 'ending') && s.ending !== 'lives' && s.ending !== 'time') {
            ctx.drawImage(art.floconHappy, x - cs / 2, top - Math.abs(Math.sin(s.phaseT * 7)) * cs * 0.15, cs, ph);
            return;
        }
        if (p.inv > 0 && Math.floor(p.inv * 10) % 2 === 0) ctx.globalAlpha = 0.35;
        const fr = p.moving ? Math.floor(p.walk * 9) % 4 : 0;
        ctx.drawImage(art.flocon[p.dir][fr], x - cs / 2, top, cs, ph);
        ctx.globalAlpha = 1;
    }

    function drawFoe(ctx, f) {
        const sp = art.foes[f.type];
        const x = CX(f.x);
        const feet = Y(f.y) + cs * 0.86;
        const ph = cs * P_H;
        let top = feet - cs * P_FEET;
        if (f.state === 'asleep') {
            const k = f.t / SLEEP_T;
            ctx.globalAlpha = clamp(1.6 - k * 1.6, 0, 1);
            ctx.drawImage(sp.asleep, x - cs / 2, top + k * cs * 0.12, cs, ph);
            ctx.globalAlpha = clamp(1 - k, 0, 1);
            text(ctx, 'z', x + cs * 0.2 + k * cs * 0.2, top + cs * 0.2 - k * cs * 0.5, { size: Math.round(cs * 0.34), weight: 800, color: '#bfe9ff', font: DISPLAY });
            text(ctx, 'z', x + cs * 0.4 + k * cs * 0.3, top - k * cs * 0.6, { size: Math.round(cs * 0.26), weight: 800, color: '#bfe9ff', font: DISPLAY });
            ctx.globalAlpha = 1;
            return;
        }
        let img;
        if (f.type === 'crabe') img = f.windup > 0 ? sp.windup : sp.walk[Math.floor(f.t * (f.charge ? 12 : 6)) % 2];
        else if (f.type === 'froufrou') {
            img = sp.walk[Math.floor(f.t * 7) % 2];
            top += Math.sin(f.t * 5) * cs * 0.06;
        } else if (f.type === 'bougon') img = f.hp === 1 ? sp.angry[Math.floor(f.t * 7) % 2] : sp.walk[Math.floor(f.t * 3) % 2];
        else img = sp.walk[f.moving ? Math.floor(f.t * 4) % 2 : 0];
        const jig = f.stun > 0 ? Math.sin(f.t * 50) * cs * 0.05 : 0;
        ctx.drawImage(img, x - cs / 2 + jig, top, cs, ph);
        // un petit signe au-dessus de la tête
        let mark = null;
        if (f.sniff) mark = '?';
        else if (f.windup > 0) mark = '!';
        else if (f.wait > 0.4 && f.type !== 'froufrou') mark = '…';
        if (mark) text(ctx, mark, x + cs * 0.28, top + cs * 0.12, { size: Math.round(cs * 0.36), weight: 800, color: mark === '!' ? '#ff5470' : '#ffffff', font: DISPLAY, align: 'center', shadow: true });
    }

    function drawParts(ctx) {
        for (const p of s.parts) {
            const k = p.t / p.life;
            ctx.globalAlpha = clamp(1 - k, 0, 1);
            const r = p.r * (1 + k * 0.6);
            ctx.drawImage(p.img, p.x - r, p.y - r, r * 2, r * 2);
        }
        ctx.globalAlpha = 1;
        for (const p of s.pops) {
            ctx.globalAlpha = clamp(1.3 - p.t, 0, 1);
            text(ctx, p.str, p.x, p.y, { size: p.size, weight: 800, font: DISPLAY, color: p.color, align: 'center', shadow: true });
        }
        ctx.globalAlpha = 1;
    }

    // ---------------------------------------------------------------- tableau de bord
    function foeIcon(ctx, type, x, y, size, asleep) {
        const sp = art.foes[type];
        ctx.globalAlpha = asleep ? 0.45 : 1;
        ctx.drawImage(asleep ? sp.asleep : type === 'bougon' && s.w && s.w.foes.some((f) => f.type === 'bougon' && f.hp === 1) ? sp.angry[0] : sp.walk[0], x - size / 2, y - size * 0.85, size, size * P_H);
        ctx.globalAlpha = 1;
    }
    function hud(ctx) {
        const w = s.w;
        const st = STAGES[w.stageIdx];
        const left = Math.max(0, TIME_LIMIT - w.time);
        const hurry = left <= HURRY;
        const score = liveScore(w);
        if (portrait) {
            // en haut : chrono, score, vies ; puis le jardin et les grincheux
            roundRect(ctx, 10, 8, W - 20, 82, 16);
            ctx.fillStyle = 'rgba(6,12,30,0.5)';
            ctx.fill();
            text(ctx, 'Chrono', 24, 30, { size: 13, weight: 700, color: 'rgba(255,255,255,0.7)' });
            text(ctx, clock(left), 24, 58, { size: 30, weight: 800, font: DISPLAY, color: hurry && Math.floor(s.t * 3) % 2 ? '#ff6b81' : '#ffffff' });
            text(ctx, 'Score', W / 2, 30, { size: 13, weight: 700, color: 'rgba(255,255,255,0.7)', align: 'center' });
            text(ctx, nf(score), W / 2, 58, { size: 28, weight: 800, font: DISPLAY, color: '#ffd36e', align: 'center' });
            for (let i = 0; i < Math.max(LIVES, w.lives); i++) {
                ctx.globalAlpha = i < w.lives ? 1 : 0.25;
                ctx.drawImage(art.flocon[1][0], W - 52 - i * 30, 22, 30, 30 * P_H);
            }
            ctx.globalAlpha = 1;
            text(ctx, `Jardin ${w.stageIdx + 1}/${STAGES.length} · ${st.name}`, 24, 82, { size: 13, weight: 700, color: '#bfe3ff' });
            w.foes.forEach((f, i) => foeIcon(ctx, f.type, W - 30 - i * 26, 84, 24, f.state !== 'awake'));
            // sous le jardin : pouvoirs et arche
            powers(ctx, 16, lay.strip + 20, 34);
            const open = w.exit.open;
            text(ctx, open ? (w.exit.shown ? 'Arche ouverte !' : 'Arche : à trouver') : 'Arche fermée', W - 16, lay.strip + 30, { size: 15, weight: 800, align: 'right', color: open ? '#7be0a3' : 'rgba(255,255,255,0.7)' });
            return;
        }
        const P = lay.panel;
        const x0 = P.x + 16;
        text(ctx, 'PÉTARDS DE NEIGE', x0, P.y + 30, { size: 19, weight: 800, font: DISPLAY, color: '#bfe3ff' });
        text(ctx, `Jardin ${w.stageIdx + 1} sur ${STAGES.length}`, x0, P.y + 52, { size: 13, weight: 700, color: '#ffd36e' });
        text(ctx, st.name, x0, P.y + 72, { size: 16, weight: 800, font: DISPLAY });
        // chrono et score
        roundRect(ctx, x0 - 4, P.y + 84, P.w - 24, 62, 14);
        ctx.fillStyle = hurry ? 'rgba(255,80,110,0.18)' : 'rgba(255,255,255,0.07)';
        ctx.fill();
        text(ctx, 'Chrono', x0 + 8, P.y + 104, { size: 12, weight: 700, color: 'rgba(255,255,255,0.7)' });
        text(ctx, clock(left), x0 + 8, P.y + 136, { size: 30, weight: 800, font: DISPLAY, color: hurry && Math.floor(s.t * 3) % 2 ? '#ff6b81' : '#ffffff' });
        text(ctx, 'Score', P.x + P.w - 24, P.y + 104, { size: 12, weight: 700, color: 'rgba(255,255,255,0.7)', align: 'right' });
        text(ctx, nf(score), P.x + P.w - 24, P.y + 136, { size: 26, weight: 800, font: DISPLAY, color: '#ffd36e', align: 'right' });
        // vies
        text(ctx, 'Vies', x0, P.y + 176, { size: 12, weight: 700, color: 'rgba(255,255,255,0.7)' });
        for (let i = 0; i < Math.max(LIVES, w.lives); i++) {
            ctx.globalAlpha = i < w.lives ? 1 : 0.25;
            ctx.drawImage(art.flocon[1][0], x0 + 40 + i * 30, P.y + 150, 30, 30 * P_H);
        }
        ctx.globalAlpha = 1;
        powers(ctx, x0, P.y + 222, 30);
        // les grincheux du jardin
        const fy = P.y + 264;
        text(ctx, 'Grincheux', x0, fy, { size: 12, weight: 700, color: 'rgba(255,255,255,0.7)' });
        w.foes.forEach((f, i) => foeIcon(ctx, f.type, x0 + 90 + i * 30, fy + 8, 28, f.state !== 'awake'));
        const open = w.exit.open;
        text(ctx, open ? (w.exit.shown ? 'L’arche est ouverte !' : 'Ouverte… mais où est-elle ?') : 'Arche fermée : endors-les tous.', x0, fy + 30, { size: 12.5, weight: 700, color: open ? '#7be0a3' : 'rgba(255,255,255,0.65)' });
        if (!touchUI && !s.toast) {
            text(ctx, 'Flèches ou ZQSD : marcher', x0, P.y + P.h - 54, { size: 12, weight: 600, color: 'rgba(255,255,255,0.55)' });
            text(ctx, 'Espace : poser un pétard', x0, P.y + P.h - 36, { size: 12, weight: 600, color: 'rgba(255,255,255,0.55)' });
            text(ctx, 'P : pause', x0, P.y + P.h - 18, { size: 12, weight: 600, color: 'rgba(255,255,255,0.55)' });
        }
    }
    function powers(ctx, x, y, size) {
        const w = s.w;
        const list = [
            ['bomb', `${w.power.bombs}`, w.power.bombs >= MAX_BOMBS],
            ['range', `${w.power.range}`, w.power.range >= MAX_RANGE],
            ['speed', `${w.power.speed}`, w.power.speed >= SPEEDS.length - 1]
        ];
        list.forEach(([k, v, max], i) => {
            const xx = x + i * (size + 40);
            ctx.drawImage(art.items[k], xx, y - size * 0.7, size, size);
            text(ctx, v, xx + size + 4, y + size * 0.2, { size: Math.round(size * 0.55), weight: 800, font: DISPLAY, color: max ? '#7be0a3' : '#ffffff' });
        });
    }

    function drawToast(ctx) {
        const tt = s.toast;
        if (!tt) return;
        const a = clamp(Math.min(tt.t / 0.25, (tt.dur - tt.t) / 0.4), 0, 1);
        ctx.globalAlpha = a;
        // où : sous le jardin (téléphone tenu droit), dans le panneau (paysage), sinon en bas du jardin
        const inPanel = !portrait && !touchUI;
        const fs = portrait ? 13.5 : 14;
        ctx.font = `700 ${fs}px ${DISPLAY}`;
        const maxW = portrait ? W - 24 : inPanel ? lay.panel.w - 16 : lay.bw + lay.fw;
        const words = tt.str.split(' ');
        const lines = [];
        let cur = '';
        for (const wd of words) {
            const t2 = cur ? `${cur} ${wd}` : wd;
            if (ctx.measureText(t2).width > maxW - 40 && cur) {
                lines.push(cur);
                cur = wd;
            } else cur = t2;
        }
        if (cur) lines.push(cur);
        const bw = inPanel ? maxW : Math.min(maxW, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 34);
        const bh = 12 + lines.length * (fs + 5);
        const cx = portrait ? W / 2 : inPanel ? lay.panel.x + lay.panel.w / 2 : lay.bx + lay.bw / 2;
        const by = portrait ? lay.strip + 32 : inPanel ? lay.panel.y + 312 : lay.by + lay.bh - bh - 8;
        roundRect(ctx, cx - bw / 2, by, bw, bh, 12);
        ctx.fillStyle = 'rgba(10,16,40,0.86)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(191,233,255,0.4)';
        ctx.lineWidth = 1;
        ctx.stroke();
        lines.forEach((l, i) => text(ctx, l, cx, by + 7 + (i + 1) * (fs + 5) - 4, { size: fs, weight: 700, font: DISPLAY, align: 'center' }));
        ctx.globalAlpha = 1;
    }

    function drawTouch(ctx) {
        if (!touchUI || s.phase !== 'play') return;
        const { pad, btn } = lay;
        ctx.globalAlpha = 0.9;
        circleFill(ctx, pad.x, pad.y, pad.r, 'rgba(10,16,40,0.55)');
        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.lineWidth = 2;
        ctx.stroke();
        const on = s.pad.dir;
        for (let d = 0; d < 4; d++) {
            const a = [0, Math.PI / 2, Math.PI, -Math.PI / 2][d];
            const cx = pad.x + Math.cos(a) * pad.r * 0.58;
            const cy = pad.y + Math.sin(a) * pad.r * 0.58;
            circleFill(ctx, cx, cy, pad.r * 0.3, on === d ? 'rgba(191,233,255,0.85)' : 'rgba(255,255,255,0.16)');
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * pad.r * 0.16, cy + Math.sin(a) * pad.r * 0.16);
            ctx.lineTo(cx + Math.cos(a + 2.2) * pad.r * 0.13, cy + Math.sin(a + 2.2) * pad.r * 0.13);
            ctx.lineTo(cx + Math.cos(a - 2.2) * pad.r * 0.13, cy + Math.sin(a - 2.2) * pad.r * 0.13);
            ctx.closePath();
            ctx.fillStyle = on === d ? '#0f2a44' : '#ffffff';
            ctx.fill();
        }
        const ready = s.w && s.w.bombs.length < s.w.power.bombs && s.w.state === 'play';
        const pr = s.btnT > 0 ? 0.92 : 1;
        circleFill(ctx, btn.x, btn.y + 4, btn.r * pr, 'rgba(120,20,40,0.5)');
        circleFill(ctx, btn.x, btn.y, btn.r * pr, ready ? '#e33a55' : 'rgba(140,60,80,0.6)');
        ctx.drawImage(art.petard[ready ? 1 : 0], btn.x - btn.r * 0.62, btn.y - btn.r * 0.7, btn.r * 1.24, btn.r * 1.24);
        text(ctx, `${s.w ? s.w.power.bombs - s.w.bombs.length : 0}`, btn.x + btn.r * 0.62, btn.y + btn.r * 0.75, { size: Math.round(btn.r * 0.42), weight: 800, font: DISPLAY, align: 'center', shadow: true });
        ctx.globalAlpha = 1;
    }
    function circleFill(ctx, x, y, r, color) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fillStyle = color;
        ctx.fill();
    }

    // ---------------------------------------------------------------- écrans
    function panel(ctx, pw, ph) {
        const px = (W - pw) / 2;
        const py = (H - ph) / 2;
        roundRect(ctx, px, py, pw, ph, 22);
        ctx.fillStyle = 'rgba(10,16,40,0.92)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1;
        ctx.stroke();
        return { px, py };
    }
    function drawTitle(ctx) {
        if (!titleBg) titleBg = makeBackground(W, H, lay, 'aurore', portrait, true);
        ctx.drawImage(titleBg, 0, 0, W, H);
        const ty = portrait ? 92 : 62;
        text(ctx, 'PÉTARDS', W / 2, ty, { size: portrait ? 54 : 50, weight: 800, font: DISPLAY, align: 'center', shadow: true });
        text(ctx, 'DE NEIGE', W / 2, ty + (portrait ? 48 : 42), { size: portrait ? 36 : 32, weight: 800, font: DISPLAY, align: 'center', color: '#bfe3ff', shadow: true });
        text(ctx, 'Les éclats de l’Étoile · le dédale de Flocon', W / 2, ty + (portrait ? 80 : 70), { size: portrait ? 16 : 14, weight: 700, align: 'center', color: '#ffd36e' });
        // la troupe
        const z = portrait ? 1.7 : 1.45;
        const sz = cs * z;
        const iy = portrait ? 214 : 146;
        const cast = [art.flocon[1][0], art.petard[1], art.foes.grognon.walk[0], art.foes.crabe.walk[0], art.foes.froufrou.walk[0], art.foes.bougon.walk[0]];
        const gap = Math.min(sz * 1.05, (W - 40) / cast.length);
        cast.forEach((img, i) => {
            const x = W / 2 + (i - (cast.length - 1) / 2) * gap;
            const bob = Math.sin(s.t * 3 + i) * 3;
            const h = img === art.petard[1] ? sz : sz * P_H;
            ctx.drawImage(img, x - sz / 2, iy + bob + (img === art.petard[1] ? sz * 0.3 : 0), sz, h);
        });
        const rules = touchUI ? RULES_TOUCH : RULES;
        const ry = portrait ? 410 : 262;
        rules.forEach((l, i) => text(ctx, l, W / 2, ry + i * (portrait ? 26 : 21), { size: portrait ? 16 : 14, weight: 600, align: 'center', color: 'rgba(255,255,255,0.88)' }));
        const yb = portrait ? ry + rules.length * 26 + 34 : 356;
        const b = { id: 'play', label: 'Jouer', primary: true, x: W / 2 - 90, y: yb, w: 180, h: 46 };
        drawButton(ctx, b, s.hover === 'play');
        s.buttons = [b];
        const best = getBest(ID);
        text(ctx, `Jardins du ${dd()} : les mêmes pour tout le monde${best ? ` · record ${nf(best)}` : ''}`, W / 2, yb + 74, { size: portrait ? 14 : 13, weight: 600, align: 'center', color: 'rgba(255,255,255,0.6)' });
    }
    function drawCard(ctx) {
        const w = s.w;
        const i = w.stageIdx;
        const C = CARDS[i];
        const sz = cs * (portrait ? 2 : 1.6);
        const lh = portrait ? 23 : 21;
        const pw = portrait ? W - 28 : 560;
        const ph = 96 + sz * P_H + 34 + C.lines.length * lh + 86;
        const { px, py } = panel(ctx, pw, ph);
        text(ctx, i === STAGES.length - 1 ? 'Le dernier jardin' : `Jardin ${i + 1} sur ${STAGES.length}`, W / 2, py + 36, { size: 14, weight: 800, align: 'center', color: '#ffd36e' });
        text(ctx, STAGES[i].name, W / 2, py + 74, { size: portrait ? 30 : 32, weight: 800, align: 'center', font: DISPLAY });
        const sp = art.foes[C.foe];
        ctx.drawImage(sp.walk[Math.floor(s.t * 4) % 2], W / 2 - sz / 2, py + 84 + Math.sin(s.t * 3) * 3, sz, sz * P_H);
        const ty = py + 96 + sz * P_H;
        text(ctx, FOES[C.foe].name, W / 2, ty + 6, { size: 15, weight: 800, align: 'center', color: '#bfe9ff' });
        C.lines.forEach((l, k) => text(ctx, l, W / 2, ty + 34 + k * lh, { size: portrait ? 15 : 14.5, weight: 600, align: 'center', color: 'rgba(255,255,255,0.88)' }));
        const b = { id: 'go', label: 'C’est parti !', primary: true, x: W / 2 - 90, y: py + ph - 64, w: 180, h: 44 };
        drawButton(ctx, b, s.hover === 'go');
        s.buttons = [b];
        // la barre d'attente (départ tout seul)
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(px + 30, py + ph - 10, pw - 60, 3);
        ctx.fillStyle = '#ffd36e';
        ctx.fillRect(px + 30, py + ph - 10, (pw - 60) * clamp(s.phaseT / 6.5, 0, 1), 3);
    }
    function drawClear(ctx) {
        const info = s.clearInfo;
        const k = clamp(s.phaseT / 0.3, 0, 1);
        ctx.globalAlpha = k;
        const pw = portrait ? W - 60 : 420;
        const { py } = panel(ctx, pw, 118);
        text(ctx, 'Jardin traversé !', W / 2, py + 46, { size: 30, weight: 800, align: 'center', font: DISPLAY, color: '#7be0a3' });
        text(ctx, `${STAGES[info.stage].name} en ${clock(info.time)}  ·  +${PTS.stage}`, W / 2, py + 82, { size: 15, weight: 700, align: 'center' });
        ctx.globalAlpha = 1;
    }
    function drawEnding(ctx) {
        const k = clamp(s.phaseT / 0.3, 0, 1);
        ctx.globalAlpha = k;
        const pw = portrait ? W - 50 : 460;
        const { py } = panel(ctx, pw, 120);
        const won = s.ending === 'won';
        text(ctx, won ? 'L’éclat de l’Étoile !' : s.ending === 'time' ? 'Le chrono est fini' : 'Plus de vies…', W / 2, py + 48, { size: 30, weight: 800, align: 'center', font: DISPLAY, color: won ? '#ffd23f' : '#bfe3ff' });
        text(ctx, won ? 'Le Bougon ronfle, l’éclat brille : bravo Flocon !' : 'Les grincheux ont gagné cette fois. On compte les points…', W / 2, py + 84, { size: 14, weight: 700, align: 'center' });
        ctx.globalAlpha = 1;
    }

    function render(ctx) {
        if (s.phase === 'title') {
            drawTitle(ctx);
            return;
        }
        const w = s.w;
        const sh = s.shake > 0 ? s.shake * 10 : 0;
        ctx.save();
        if (sh) ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
        ctx.drawImage(bgFor(STAGES[w.stageIdx].key), 0, 0, W, H);
        drawBoard(ctx);
        drawParts(ctx);
        ctx.restore();
        hud(ctx);
        if (s.phase === 'play') {
            drawToast(ctx);
            drawTouch(ctx);
        }
        s.buttons = [];
        if (s.phase === 'card') {
            ctx.fillStyle = 'rgba(6,10,28,0.45)';
            ctx.fillRect(0, 0, W, H);
            drawCard(ctx);
        }
        if (s.phase === 'clear') drawClear(ctx);
        if (s.phase === 'ending') drawEnding(ctx);
        if (s.phase === 'results' && s.results) s.buttons = drawResults(ctx, W, H, s.results, s.phaseT, s.hover);
    }

    // ---------------------------------------------------------------- commandes
    function press(id) {
        if (id === 'play') startGame();
        else if (id === 'go') play();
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
    function placeBomb() {
        if (s.phase !== 'play' || !s.w || s.bot) return;
        s.w.input.place = true;
        s.btnT = 0.15;
    }
    function padDir(x, y) {
        const dx = x - lay.pad.x;
        const dy = y - lay.pad.y;
        if (Math.hypot(dx, dy) < lay.pad.r * 0.18) return -1;
        return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3;
    }

    const game = {
        update,
        render,
        canPause: () => s.phase === 'play',
        blur() {
            s.keys = [];
            s.pad = { id: null, dir: -1 };
        },
        keyDown(code, repeat) {
            if (s.phase === 'title' || s.phase === 'card' || s.phase === 'results') {
                if ((code === 'Enter' || code === 'Space') && !repeat) {
                    const primary = (s.buttons || []).find((b) => b.primary);
                    if (primary && (s.phase !== 'results' || s.phaseT > 1)) press(primary.id);
                }
                return;
            }
            if (s.phase !== 'play') return;
            if (code in KEYS) {
                const d = KEYS[code];
                s.keys = s.keys.filter((k) => k !== d);
                s.keys.push(d);
                return;
            }
            if (PLACE.has(code) && !repeat) placeBomb();
        },
        keyUp(code) {
            if (code in KEYS) {
                const d = KEYS[code];
                // une autre touche de la même direction peut rester enfoncée (flèche + lettre) : tant pis, on relâche
                s.keys = s.keys.filter((k) => k !== d);
            }
        },
        pointerDown(x, y, id) {
            const b = hitButton(s.buttons, x, y);
            if (b) {
                if (s.phase !== 'results' || s.phaseT > 0.8) press(b.id);
                return;
            }
            if (s.phase === 'card' && s.phaseT > 0.5) {
                play();
                return;
            }
            if (s.phase !== 'play' || !touchUI) return;
            if (Math.hypot(x - lay.pad.x, y - lay.pad.y) < lay.pad.r * 1.35) {
                s.pad = { id, dir: padDir(x, y) };
                return;
            }
            if (Math.hypot(x - lay.btn.x, y - lay.btn.y) < lay.btn.r * 1.35) placeBomb();
        },
        pointerMove(x, y, id) {
            if (s.pad.id === id && s.pad.id != null) {
                s.pad.dir = padDir(x, y);
                return;
            }
            const b = hitButton(s.buttons, x, y);
            s.hover = b ? b.id : null;
        },
        pointerUp(x, y, id) {
            if (s.pad.id === id) s.pad = { id: null, dir: -1 };
        }
    };

    // ---------------------------------------------------------------- console de test
    function runBot(opts = {}) {
        // une partie entière, sans attendre l'écran (les écrans de passage sont sautés)
        startGame();
        s.bot = makeBot({ profile: opts.profile || 'bon', seed: opts.seed ?? 7 });
        if (opts.live) {
            play();
            return 'Le robot joue (petards.stop() pour l’arrêter).';
        }
        let sim = 0;
        play();
        while (s.phase !== 'results' && sim < 600) {
            if (s.phase === 'card') play();
            if (s.phase === 'clear') {
                nextStage(s.w);
                play();
            }
            if (s.phase === 'ending') finish();
            update(STEP);
            sim += STEP;
        }
        s.bot = null;
        const R = s.results;
        return R ? { ...R.summary, rows: R.rows.map((r) => r.join(' : ')) } : { error: 'partie non finie', phase: s.phase };
    }

    if (__TEST_MODE__) {
        window.petards = {
            s,
            // mise en page (tests de la croix et du bouton) : repère du jeu W × H
            lay,
            size: { W, H, portrait, touchUI },
            get w() {
                return s.w;
            },
            get day() {
                return day;
            },
            get levels() {
                return levels;
            },
            // l'état de la partie en cours
            state: () => {
                const w = s.w;
                if (!w) return { phase: s.phase };
                return {
                    phase: s.phase, jardin: w.stageIdx + 1, état: w.state, temps: clock(w.time), reste: clock(Math.max(0, TIME_LIMIT - w.time)),
                    vies: w.lives, score: liveScore(w), pouvoirs: { ...w.power }, flocon: { x: +w.p.x.toFixed(2), y: +w.p.y.toFixed(2) },
                    grincheux: w.foes.map((f) => `${f.type} ${f.state} (${f.x.toFixed(1)}, ${f.y.toFixed(1)})`), arche: { ...w.exit }, pétards: w.bombs.length
                };
            },
            // un jardin en texte (# pilier, o congère, A arche, + bonus, G/C/V/B grincheux, @ Flocon, * pétard)
            ascii: (i = s.w ? s.w.stageIdx : 0) => (s.w && i === s.w.stageIdx ? ascii(levels[i], s.w) : ascii(levels[i])),
            // la vérification des 4 jardins du jour (essais de génération, distances, coup d'ouverture)
            verify: () => levels.map((L, i) => ({ jardin: i + 1, essais: L.tries, ok: L.check.ok, poche: L.check.pocket, arche: L.check.exitDist, grincheux: L.check.foeDist, ouverture: L.check.opening })),
            start: () => {
                startGame();
                play();
            },
            // aller directement au jardin i (0 à 3)
            stage: (i) => {
                startGame();
                loadStage(s.w, i);
                play();
            },
            // le robot : joue une partie entière (profil 'expert', 'bon' ou 'moyen' ; { live: true } pour le regarder jouer)
            bot: runBot,
            stop: () => {
                s.bot = null;
            },
            finish: () => {
                if (!s.w) startGame();
                finish();
            },
            step: (n = 1) => {
                for (let i = 0; i < n; i++) update(STEP);
            },
            // d'autres jardins (une autre date) pour comparer
            newDay: (d) => {
                day = d;
                levels = makeLevels(d);
                s.phase = 'title';
                return d;
            },
            grades: GRADES,
            game
        };
    }
    return game;
}

export default function PetardsGame({ onScore, onStart, now, onExit }) {
    // Date figée à l'ouverture : l'horloge du site avance chaque minute, la partie ne doit pas redémarrer
    const [start] = useState(() => now || new Date());
    // téléphone tenu droit : une image en hauteur (le jardin en haut, la croix et le bouton en bas) ; sinon paysage
    const [dims] = useState(() => {
        if (typeof window === 'undefined' || window.innerHeight <= window.innerWidth * 1.1) return { w: 800, h: 450 };
        const h = (480 * (window.innerHeight - 270)) / Math.max(200, window.innerWidth - 36);
        return { w: 480, h: Math.round(clamp(h, 740, 900)) };
    });
    const exitRef = useRef(onExit);
    exitRef.current = onExit;
    const create = useCallback((api) => createPetards(api, { now: start, onExit: () => exitRef.current && exitRef.current() }), [start]);
    return <GameCanvas pausable fixedStep width={dims.w} height={dims.h} create={create} onScore={onScore} onStart={onStart} label="Pétards de neige" />;
}
