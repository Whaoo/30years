import { useCallback, useRef, useState } from 'react';
import GameCanvas from '../GameCanvas';
import { BODY, DISPLAY, TAU, circle, roundRect, text } from '../draw';
import { getBest } from '../scores';
import { parisDay, scoreCode } from '../../december/seed';
import { drawButton, drawResults, gradeFor, hitButton } from '../../december/results';
import { firstTryOfDay, loadQuest } from '../../december/quest';
import { doorByGame } from '../../december/calendar';
import { BOOSTS, COLS, EVENTS, GRADES, ID, PAY, ROWS, SERVICES, SPECIALS, itemName, makePlan } from './rules.js';
import { createSim } from './sim.js';
import { LEVELS, makeBot, simulate } from './bot.js';
import { makeBackground, makeBag, makeBin, makeClientSprites, makeItemSprites, makeMamie, makeMouette } from './art.js';
import { LAND, PORT, wantsPortrait } from './layout.js';

/* global __TEST_MODE__ */

// « Relais Express », grand jeu de la porte 15 : le relais colis du port, avant le Réveillon.
// Jeu de fusion en quatre services (9 h, 12 h, 15 h, 18 h ; ~4 min 50) qui ajoutent chacun des mécaniques :
// l'ouverture (sac, fusion, service), le courrier de midi (électro, colis groupés, clients pressés),
// la tempête (cases gelées, Monsieur le Maire, objets spéciaux, la liste de Mamie), le rush du réveillon
// (colis de trois, arrivées plus rapides, dernière levée). Un imprévu par service à partir de midi, un renfort
// à choisir entre deux services. Tout se joue au glisser-déposer (souris ou doigt) ; toucher un objet le sélectionne.
// Règles et scénario du jour : rules.js ; la partie sans dessin : sim.js ; le robot de test : bot.js.

const fmt = (n) => Math.round(n).toLocaleString('fr-FR');
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
const starsText = (a) => '★'.repeat(Math.floor(a + 0.25)) + (a - Math.floor(a + 0.25) >= 0.25 ? '½' : '');

function createRelais(api, props) {
    const L = props.portrait ? PORT : LAND;
    const { W, H } = L;
    const B = L.board;
    const now = props.now || new Date();
    const day = parisDay(now);
    const dd = day.split('-').reverse().slice(0, 2).join('/');
    const plan = makePlan(day);
    const door = doorByGame(ID);
    const { sprites: SP } = makeItemSprites();
    const coarse = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const CLIENT = makeClientSprites();
    const MAMIE = makeMamie();
    const GULL = makeMouette();
    const BAG = makeBag();
    const BIN = makeBin();
    // décors peints à la taille exacte du canvas (repeints si la fenêtre change de taille)
    const BG = new Map();
    let px = [Math.round(W * 1.5), Math.round(H * 1.5)];
    const bgFor = (svc, rows = 4) => {
        const key = `${svc}|${rows}|${px[0]}x${px[1]}`;
        let c = BG.get(key);
        if (!c) {
            if (BG.size > 6) BG.clear();
            c = makeBackground(L, svc, rows, px[0], px[1]);
            BG.set(key, c);
        }
        return c;
    };

    let sim = null;
    const ui = {
        phase: 'title', // title, brief, play, between, ending, results
        phaseT: 0,
        t: 0,
        buttons: [],
        hover: null,
        drag: null,
        sel: null,
        over: null,
        interlude: 0,
        interTotal: 0,
        popups: [],
        sparks: [],
        radio: { text: '', t: 99, kind: 'info' },
        tuto: { bag: false, merge: false, serve: false },
        bagPop: 0,
        shake: 0,
        results: null,
        pick: null
    };

    // ---------------------------------------------------------------- repères
    const cellXY = (i) => [B.x + (i % COLS) * B.cell + B.cell / 2, B.y + Math.floor(i / COLS) * B.cell + B.cell / 2];
    const cellAt = (x, y) => {
        const cx = Math.floor((x - B.x) / B.cell);
        const cy = Math.floor((y - B.y) / B.cell);
        return cx >= 0 && cy >= 0 && cx < COLS && cy < ROWS ? cy * COLS + cx : -1;
    };
    const lockerXY = (i) => [L.lockers.x + i * (L.lockers.size + L.lockers.gap) + L.lockers.size / 2, L.lockers.y + L.lockers.size / 2];
    const refXY = (r) => (r.z === 'c' ? cellXY(r.i) : lockerXY(r.i));
    const mamieSlot = (k) => [L.mamie.x + 86 + k * 54, L.mamie.y + L.mamie.h / 2 + 4];
    function bubbleRect(c, i) {
        const n = c.order.length;
        const w = Math.max(70, n * (L.icon + 6) + 14);
        const x = Math.max(L.zone.x + 4, Math.min(L.zone.x + L.zone.w - 4 - w, L.spots[i] - w / 2));
        return { x, y: L.bubbleY, w, h: L.bubbleH };
    }
    // où l'on lâche un objet
    function targetAt(x, y) {
        const s = sim.s;
        if (y > L.zone.y && y < L.counterY + 24 && x >= L.zone.x && x <= L.zone.x + L.zone.w) {
            let best = -1;
            let bd = Infinity;
            L.spots.forEach((sx, i) => {
                const d = Math.abs(x - sx);
                if (s.spots[i] && s.spots[i].state === 'wait' && d < L.spotW * 0.6 && d < bd) {
                    bd = d;
                    best = i;
                }
            });
            if (best >= 0) return { kind: 'spot', i: best };
        }
        if (s.panier && x >= L.mamie.x && x <= L.mamie.x + L.mamie.w && y >= L.mamie.y - 6 && y <= L.mamie.y + L.mamie.h + 6) return { kind: 'mamie' };
        if (Math.hypot(x - L.bin.x, y - L.bin.y) < L.bin.r + 14) return { kind: 'bin' };
        for (let i = 0; i < s.lockers.length; i++) {
            const [lx, ly] = lockerXY(i);
            if (Math.abs(x - lx) < L.lockers.size / 2 + 3 && Math.abs(y - ly) < L.lockers.size / 2 + 3) return { kind: 'locker', i };
        }
        const c = cellAt(x, y);
        if (c >= 0) return { kind: 'cell', i: c };
        return null;
    }
    function refAt(x, y) {
        const t = targetAt(x, y);
        if (!t) return null;
        if (t.kind === 'cell') return { z: 'c', i: t.i };
        if (t.kind === 'locker') return { z: 'l', i: t.i };
        return null;
    }

    // ---------------------------------------------------------------- petits effets
    const popup = (x, y, str, col = '#ffd36e', size = 16) => ui.popups.push({ x, y, str, col, size, t: 0 });
    const sparks = (x, y, col = '#ffd36e', n = 10) => {
        for (let k = 0; k < n; k++) {
            const a = Math.random() * TAU;
            const v = 40 + Math.random() * 90;
            ui.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: 0, col });
        }
        if (ui.sparks.length > 160) ui.sparks.splice(0, ui.sparks.length - 160);
    };
    const say = (str, kind = 'info') => {
        ui.radio = { text: str, t: 0, kind };
    };
    const spotTop = (i) => [L.spots[i], L.bubbleY + L.bubbleH + 14];

    function handleFx(f) {
        const s = sim.s;
        switch (f.type) {
            case 'spawn':
                ui.bagPop = 0.22;
                ui.tuto.bag = true;
                break;
            case 'noenergy':
                popup(L.bag.x, L.bag.y - L.bag.r - 8, 'Plus d’énergie !', '#ff9f9f', 14);
                if (ui.radio.t > 6) say(`L’énergie revient toute seule (1 ⚡ toutes les ${s.every.toFixed(1).replace('.', ',')} s). Servir un client en rend aussi.`);
                break;
            case 'full':
                popup(B.x + (COLS * B.cell) / 2, B.y + 20, 'Établi plein ! Fusionne ou jette.', '#ff9f9f', 14);
                break;
            case 'merge': {
                const [x, y] = refXY(f.ref);
                sparks(x, y, f.lv >= 4 ? '#ffd23f' : '#ffffff', f.lv >= 4 ? 16 : 8);
                if (f.lv >= 3) popup(x, y - 22, itemName(f.fam, f.lv), '#ffffff', 13);
                ui.tuto.merge = true;
                break;
            }
            case 'upgrade': {
                const [x, y] = refXY(f.ref);
                sparks(x, y, '#ffd23f', 16);
                popup(x, y - 22, `Ruban : ${itemName(f.fam, f.lv)}`, '#ffd36e', 13);
                break;
            }
            case 'cut': {
                const [x, y] = refXY(f.ref);
                sparks(x, y, '#c9d4e6', 10);
                break;
            }
            case 'nope': {
                const [x, y] = refXY(f.ref);
                popup(x, y - 20, f.text, '#ff9f9f', 13);
                break;
            }
            case 'give':
                ui.tuto.serve = true;
                break;
            case 'paid': {
                const [x, y] = spotTop(f.spot);
                popup(x, y + 8, `+${fmt(f.pay + f.tip + f.bonus)}`, '#ffd36e', 20);
                if (f.tip) popup(x, y + 30, f.tip >= f.pay * 0.25 ? 'Pourboire !' : 'Petit pourboire', '#7be0a3', 12);
                sparks(x, y + 40, '#ffd23f', 12);
                ui.tuto.serve = true;
                if (f.vip) say('Monsieur le Maire est ravi : il paye double et laisse un ruban doré sur l’établi.');
                break;
            }
            case 'angry': {
                const [x, y] = spotTop(f.spot);
                popup(x, y + 10, f.vip ? 'Le Maire s’en va ! −2 ★' : 'Trop long ! −1 ★', '#ff8f8f', 15);
                ui.shake = 0.3;
                break;
            }
            case 'angryOutside':
                say(f.vip ? 'Le Maire en avait assez d’attendre dehors : −2 ★.' : 'Un client en avait assez d’attendre dehors : −1 ★.');
                break;
            case 'refuse': {
                const [x, y] = spotTop(f.spot);
                popup(x, y + 10, 'Ce n’est pas ma commande !', '#ff9f9f', 13);
                break;
            }
            case 'refusePanier':
                popup(L.mamie.x + L.mamie.w / 2, L.mamie.y - 4, 'Pas sur la liste de Mamie', '#ff9f9f', 13);
                break;
            case 'panier': {
                const [x, y] = mamieSlot(f.slot);
                popup(x, y - 30, `+${fmt(f.pay)}`, '#ffd36e', 18);
                sparks(x, y, '#ffd23f', 10);
                if (f.full) {
                    popup(L.mamie.x + L.mamie.w / 2, L.mamie.y - 18, `Panier complet ! +${f.full}`, '#7be0a3', 16);
                    say('Un panier de plus pour le réveillon de Mamie : + 150. Sa liste continue…');
                }
                break;
            }
            case 'recycle':
                popup(L.bin.x, L.bin.y - L.bin.r - 6, f.back ? `+${f.back} ⚡` : 'Jeté', f.back ? '#ffe9b0' : '#c9d4e6', 14);
                break;
            case 'thermos':
                popup(L.bag.x, L.bag.y - L.bag.r - 8, '+8 ⚡', '#ffe9b0', 18);
                break;
            case 'sablier':
                say('Le sablier fige l’horloge : 10 s sans que personne ne s’impatiente.');
                break;
            case 'radio':
                say(`Dans 5 s · ${EVENTS[f.id].line}`, 'event');
                break;
            case 'event':
                if (f.id === 'chocolat') popup(L.bag.x, L.bag.y - L.bag.r - 8, '+6 ⚡', '#ffe9b0', 18);
                say(EVENTS[f.id].line, 'event');
                break;
            case 'crack':
            case 'thaw':
            case 'unwrap': {
                const [x, y] = cellXY(f.i);
                sparks(x, y, f.type === 'unwrap' ? '#e9d7b0' : '#cfe9ff', f.type === 'crack' ? 6 : 12);
                if (f.type === 'unwrap') popup(x, y - 22, 'Colis ouvert !', '#ffffff', 13);
                break;
            }
            case 'gift': {
                const [x, y] = cellXY(f.i);
                sparks(x, y, '#ffd23f', 14);
                break;
            }
            case 'enter':
                if (f.vip) say('Monsieur le Maire est au comptoir : il paye double, mais il déteste attendre (−2 ★ s’il part).');
                break;
            default:
        }
    }
    function drainFx() {
        if (!sim) return;
        const list = sim.s.fx;
        for (let k = 0; k < list.length; k++) handleFx(list[k]);
        list.length = 0;
    }

    // ---------------------------------------------------------------- la partie
    function newRun() {
        api.reportStart(); // une partie commence : elle compte dès lors comme un essai officiel (jeux de porte)
        sim = createSim(day, plan);
        ui.drag = null;
        ui.sel = null;
        ui.popups = [];
        ui.sparks = [];
        ui.results = null;
        ui.interTotal = 0;
        ui.tuto = { bag: false, merge: false, serve: false };
        say('Le relais ouvre ! Touche le sac postal pour sortir un objet.', 'tuto');
        if (__TEST_MODE__ && window.relais) window.relais.sim = sim;
        if (botOn) botTick = makeBot(sim, botLevel);
    }
    function startPlay(inter = 2.2) {
        ui.phase = 'play';
        ui.phaseT = 0;
        ui.interlude = inter;
    }

    function finish() {
        const f = sim.s.final;
        const score = f.score;
        const best = getBest(ID);
        const isRecord = api.reportScore(score) || false;
        const official = firstTryOfDay(ID, day, score);
        const ratio = f.total ? f.served / f.total : 0;
        const avis = (Math.round(f.avis * 4) / 4).toLocaleString('fr-FR');
        ui.results = {
            title: 'Le relais ferme !',
            subtitle: `Relais du ${dd} · ${f.angry ? `${plural(f.angry, 'client')} fâché${f.angry > 1 ? 's' : ''}` : 'aucun client fâché'}${f.missed ? ` · ${f.missed} pas servi${f.missed > 1 ? 's' : ''}` : ''}`,
            score,
            stars: 1 + (ratio >= 0.8 ? 1 : 0) + (ratio >= 0.92 && f.avis >= 4 ? 1 : 0),
            grade: gradeFor(score, GRADES),
            rows: [
                ['Clients servis', `${f.served} / ${f.total}  ·  ${fmt(f.commandes)}`],
                ['Pourboires (servis vite)', `+ ${fmt(f.pourboires)}`],
                [`Série (record : ${f.bestStreak} d’affilée)`, `+ ${fmt(f.serie)}`],
                ['Liste de Mamie', `${plural(f.mamie, 'objet')} · ${plural(f.paniers, 'panier')}  ·  + ${fmt(f.panier)}`],
                ['Avis des clients', `${avis} ★  ·  × ${f.mult.toFixed(2).replace('.', ',')}`],
                ['Plus belle fusion', f.bestFam ? itemName(f.bestFam, f.best) : '—']
            ],
            best,
            isRecord,
            official,
            code: scoreCode(ID, day, score),
            buttons: door && props.hasExit ? [{ id: 'replay', label: 'Rejouer' }, { id: 'exit', label: 'Quête ▸', primary: true }] : [{ id: 'replay', label: 'Rejouer', primary: true }]
        };
        ui.phase = 'results';
        ui.phaseT = 0;
        if (__TEST_MODE__ && window.relais) {
            const duration = Math.round(sim.s.time + ui.interTotal);
            window.relais.last = { score, duration, grade: ui.results.grade, served: f.served, total: f.total, angry: f.angry, missed: f.missed, avis: f.avis, mamie: f.mamie, commandes: f.commandes, pourboires: f.pourboires, serie: f.serie, panier: f.panier, boosts: f.boosts };
            if (botOn) {
                console.info(`Relais Express · robot « ${botName} » : ${score} pts (${ui.results.grade}), ${f.served}/${f.total} clients, partie de ${clock(duration)}`);
                botOn = false;
                botSpeed = 1;
            }
        }
    }

    // ---------------------------------------------------------------- gestes du joueur
    function dropOn(ref, tg) {
        if (!tg) return false;
        if (tg.kind === 'spot') return sim.serve(ref, tg.i);
        if (tg.kind === 'mamie') return sim.toPanier(ref);
        if (tg.kind === 'bin') return sim.recycle(ref);
        if (tg.kind === 'locker') return sim.move(ref, { z: 'l', i: tg.i });
        if (tg.kind === 'cell') return sim.move(ref, { z: 'c', i: tg.i });
        return false;
    }
    function tapAt(x, y) {
        // toucher : sélectionner un objet, puis toucher où il va (pratique au doigt)
        const s = sim.s;
        const ref = refAt(x, y);
        const obj = ref ? sim.get(ref) : null;
        if (ui.sel) {
            const sel = ui.sel;
            ui.sel = null;
            if (ref && sel.z === ref.z && sel.i === ref.i) return;
            const selObj = sim.get(sel);
            if (!selObj) return;
            // un autre objet touché : fusion s'ils sont pareils (ou ruban, ciseaux), sinon il devient la sélection
            if (obj && obj.k === 'item' && selObj.k === 'item' && !(obj.fam === selObj.fam && obj.lv === selObj.lv && obj.lv < 5)) {
                ui.sel = ref;
                return;
            }
            dropOn(sel, targetAt(x, y));
            return;
        }
        if (ref && ref.z === 'c' && (s.ice[ref.i] || (obj && obj.k === 'parcel'))) {
            const [x0, y0] = cellXY(ref.i);
            popup(x0, y0 - 24, s.ice[ref.i] ? 'Fusionne juste à côté pour casser la glace' : 'Fusionne juste à côté pour l’ouvrir', '#ffffff', 12);
            return;
        }
        if (!obj || obj.k === 'parcel' || !sim.valid(ref)) return;
        if (obj.k === 'sp' && (obj.sp === 'thermos' || obj.sp === 'sablier')) {
            sim.use(ref);
            return;
        }
        if (s.phase === 'play') ui.sel = ref;
    }

    // ---------------------------------------------------------------- boutons des écrans
    function press(id) {
        if (id === 'play') {
            newRun();
            ui.phase = 'brief';
            ui.phaseT = 0;
        } else if (id === 'go') startPlay(1.6);
        else if (id === 'replay') {
            ui.phase = 'title';
            ui.phaseT = 0;
        } else if (id === 'exit') {
            if (props.onExit) props.onExit();
            else ui.phase = 'title';
        } else if (id.startsWith('boost:')) {
            if (sim.chooseBoost(id.slice(6))) startPlay();
        }
    }

    // ---------------------------------------------------------------- robot de test
    let botOn = false;
    let botSpeed = 1;
    let botName = 'bon';
    let botLevel = 'bon';
    let botTick = null;
    function botScreens() {
        if (ui.phase === 'title') press('play');
        else if (ui.phase === 'brief' && ui.phaseT > 0.5) press('go');
    }

    // ---------------------------------------------------------------- le temps
    function tick(dt) {
        ui.t += dt;
        ui.phaseT += dt;
        ui.bagPop = Math.max(0, ui.bagPop - dt);
        ui.shake = Math.max(0, ui.shake - dt);
        ui.radio.t += dt;
        for (let k = ui.popups.length - 1; k >= 0; k--) {
            ui.popups[k].t += dt;
            if (ui.popups[k].t > 1.3) ui.popups.splice(k, 1);
        }
        for (let k = ui.sparks.length - 1; k >= 0; k--) {
            const p = ui.sparks[k];
            p.t += dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 260 * dt;
            if (p.t > 0.7) ui.sparks.splice(k, 1);
        }
        if (botOn) botScreens();
        if (!sim || ['title', 'brief', 'results'].includes(ui.phase)) return;
        if (ui.interlude > 0) {
            ui.interlude -= dt;
            ui.interTotal += dt;
            return;
        }
        if (botOn && botTick) botTick(dt);
        sim.step(dt);
        drainFx();
        const s = sim.s;
        if (ui.phase === 'play' && s.phase === 'between') {
            ui.phase = 'between';
            ui.phaseT = 0;
            ui.drag = null;
            ui.sel = null;
        } else if (ui.phase === 'between' && s.phase === 'play') startPlay();
        else if (ui.phase === 'play' && s.phase === 'done') {
            ui.phase = 'ending';
            ui.phaseT = 0;
            ui.drag = null;
            ui.sel = null;
        } else if (ui.phase === 'ending' && ui.phaseT > 1.4) finish();
    }
    function update(dt) {
        const n = botOn ? botSpeed : 1;
        for (let k = 0; k < n; k++) tick(dt);
    }

    // ---------------------------------------------------------------- dessin
    function itemSprite(o) {
        if (o.k === 'item') return SP[`${o.fam}${o.lv}`];
        if (o.k === 'sp') return SP[`sp:${o.sp}`];
        return SP.parcel;
    }
    function popScale(o) {
        const age = sim.s.time - (o.t0 || -9);
        if (age >= 0.24 || age < 0) return 1;
        const k = age / 0.24;
        return 0.55 + 0.45 * k + 0.22 * Math.sin(k * Math.PI);
    }
    const matches = (o, line) => o && o.k === 'item' && line.fam === o.fam && line.lv === o.lv;

    function drawHud(ctx) {
        const s = sim.s;
        const S = SERVICES[s.svc];
        ctx.fillStyle = 'rgba(12,16,36,0.92)';
        ctx.fillRect(0, 0, W, L.hudH);
        const left = Math.max(0, S.dur - s.t);
        const fr = Math.min(1, s.t / S.dur);
        const barCol = left < 10 ? '#ff8f8f' : sim.lastLevee() ? '#ffd23f' : '#7fc8ff';
        text(ctx, `${S.clock} · ${S.name}`, 12, 15, { size: 13, weight: 800, font: DISPLAY });
        ctx.font = `800 13px ${DISPLAY}`;
        const nameW = ctx.measureText(`${S.clock} · ${S.name}`).width;
        text(ctx, `service ${s.svc + 1}/4`, 18 + nameW, 15, { size: 11, weight: 700, color: 'rgba(255,255,255,0.55)' });
        const barW = L.portrait ? W - 70 : 220;
        roundRect(ctx, 12, 21, barW, 7, 3.5);
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.fill();
        roundRect(ctx, 12, 21, Math.max(7, barW * (1 - fr)), 7, 3.5);
        ctx.fillStyle = barCol;
        ctx.fill();
        text(ctx, clock(left), 20 + barW, 29, { size: 12, weight: 800, color: left < 10 ? '#ff9f9f' : '#ffffff' });
        // pièces, série, avis
        const st = s.stats;
        const coins = st.commandes + st.pourboires + st.serie + st.panier;
        const y2 = L.portrait ? 45 : 24;
        let x = L.portrait ? 12 : 300;
        circle(ctx, x + 7, y2 - 5, 7, '#ffd23f');
        circle(ctx, x + 7, y2 - 5, 4, '#e0a51c');
        text(ctx, fmt(coins), x + 19, y2, { size: 16, weight: 800, font: DISPLAY, color: '#ffd36e' });
        x += 86;
        text(ctx, s.streak >= 2 ? `Série × ${s.streak}` : 'Série', x, y2, { size: 13, weight: 800, color: s.streak >= 5 ? '#7be0a3' : 'rgba(255,255,255,0.75)' });
        x += 78;
        for (let k = 0; k < 5; k++) {
            const fill = Math.max(0, Math.min(1, s.avis - k));
            const sx = x + k * 15;
            text(ctx, '★', sx, y2, { size: 15, weight: 800, color: 'rgba(255,255,255,0.22)' });
            if (fill > 0) {
                ctx.save();
                ctx.beginPath();
                ctx.rect(sx - 1, y2 - 16, 14 * fill + 1, 20);
                ctx.clip();
                text(ctx, '★', sx, y2, { size: 15, weight: 800, color: '#ffd23f' });
                ctx.restore();
            }
        }
        // effets en cours (étiquettes à droite)
        const chips = [];
        if (sim.lastLevee()) chips.push(['Levée × 1,5', '#ffd23f']);
        if (s.inspectT > 0) chips.push([`Inspection ${Math.ceil(s.inspectT)} s`, '#7fc8ff']);
        if (s.perceT > 0) chips.push([`Sac percé ${Math.ceil(s.perceT)} s`, '#ffb15e']);
        if (s.freezeT > 0) chips.push([`Sablier ${Math.ceil(s.freezeT)} s`, '#cfe9ff']);
        let cx = W - 10;
        const cy = L.portrait ? 32 : 10;
        chips.forEach(([str, col]) => {
            ctx.font = `800 11px ${BODY}`;
            const w = ctx.measureText(str).width + 14;
            cx -= w;
            roundRect(ctx, cx, cy, w, 17, 8.5);
            ctx.fillStyle = col;
            ctx.globalAlpha = str.startsWith('Levée') ? 0.75 + 0.25 * Math.sin(ui.t * 6) : 1;
            ctx.fill();
            ctx.globalAlpha = 1;
            text(ctx, str, cx + 7, cy + 12.5, { size: 11, weight: 800, color: '#15122a' });
            cx -= 5;
        });
        if (!chips.length && !L.portrait) text(ctx, 'RELAIS EXPRESS', W - 12, 24, { size: 14, weight: 800, align: 'right', font: DISPLAY, color: 'rgba(255,255,255,0.75)' });
    }

    function drawClients(ctx) {
        const s = sim.s;
        const drag = ui.drag && ui.drag.moved ? sim.get(ui.drag.from) : ui.sel ? sim.get(ui.sel) : null;
        // les clients derrière le comptoir (on ne voit que le haut)
        ctx.save();
        ctx.beginPath();
        ctx.rect(L.zone.x, L.zone.y, L.zone.w, L.counterY - L.zone.y);
        ctx.clip();
        s.spots.forEach((c, i) => {
            if (!c) return;
            const ratio = c.max ? c.patience / c.max : 1;
            let x = L.spots[i];
            let alpha = 1;
            if (c.state === 'wait' && c.enter < 0.45) x -= (1 - c.enter / 0.45) * 140;
            if (c.state === 'happy') x += Math.max(0, c.leave - 0.25) * 320;
            if (c.state === 'angry' || c.state === 'bye') {
                x -= Math.max(0, c.leave - 0.15) * 360;
                alpha = Math.max(0, 1 - c.leave * 0.9);
            }
            const mood = c.state === 'happy' ? 'happy' : c.state === 'angry' || ratio < 0.25 ? 'surprised' : 'normal';
            const img = CLIENT(c.look, c.type, mood);
            const k = L.penH / 112;
            const bob = c.state === 'happy' ? Math.abs(Math.sin(c.leave * 14)) * 6 : 0;
            const shake = (c.no > 0 || (c.state === 'wait' && ratio < 0.15)) ? Math.sin(ui.t * 50) * 2.5 : 0;
            ctx.globalAlpha = alpha;
            ctx.drawImage(img, x - 55 * k + shake, L.feetY - 134 * k - bob, 110 * k, 140 * k);
            ctx.globalAlpha = 1;
        });
        // la Cheffe Mouette inspecte, au bout du comptoir
        if (s.inspectT > 0) ctx.drawImage(GULL, L.zone.x + L.zone.w - 58, L.counterY - 44, 48, 48);
        ctx.restore();
        // les bulles de commande
        s.spots.forEach((c, i) => {
            if (!c) return;
            const R = bubbleRect(c, i);
            if (c.state !== 'wait') {
                if (c.leave < 0.8) {
                    const str = c.state === 'happy' ? 'Merci !' : c.state === 'bye' ? 'C’est fermé…' : 'Trop long !';
                    ctx.globalAlpha = 1 - c.leave;
                    roundRect(ctx, L.spots[i] - 46, R.y + 20, 92, 26, 13);
                    ctx.fillStyle = c.state === 'happy' ? '#e9fff1' : '#ffe3e3';
                    ctx.fill();
                    text(ctx, str, L.spots[i], R.y + 38, { size: 13, weight: 800, align: 'center', color: c.state === 'happy' ? '#1f7a47' : '#b3261e' });
                    ctx.globalAlpha = 1;
                }
                return;
            }
            const ratio = c.patience / c.max;
            const hot = drag && c.order.some((o) => !o.done && matches(drag, o));
            const appear = Math.min(1, c.enter / 0.3);
            ctx.globalAlpha = appear;
            roundRect(ctx, R.x, R.y, R.w, R.h, 14);
            ctx.fillStyle = c.type === 'vip' ? '#fff6d6' : '#ffffff';
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(L.spots[i] - 7, R.y + R.h - 1);
            ctx.lineTo(L.spots[i], R.y + R.h + 9);
            ctx.lineTo(L.spots[i] + 7, R.y + R.h - 1);
            ctx.fill();
            if (c.type === 'vip' || hot) {
                ctx.strokeStyle = hot ? '#ffb300' : '#e0a51c';
                ctx.lineWidth = hot ? 4 : 2.5;
                roundRect(ctx, R.x, R.y, R.w, R.h, 14);
                ctx.stroke();
            }
            c.order.forEach((o, j) => {
                const ix = R.x + 7 + j * (L.icon + 6) + (R.w - 14 - c.order.length * (L.icon + 6) + 6) / 2;
                ctx.globalAlpha = appear * (o.done ? 0.35 : 1);
                ctx.drawImage(SP[`${o.fam}${o.lv}`], ix, R.y + 5, L.icon, L.icon);
                if (o.done) {
                    ctx.globalAlpha = appear;
                    circle(ctx, ix + L.icon / 2, R.y + 5 + L.icon / 2, 10, '#2bb673');
                    text(ctx, '✓', ix + L.icon / 2, R.y + 10 + L.icon / 2, { size: 14, weight: 800, align: 'center' });
                }
            });
            ctx.globalAlpha = appear;
            // patience
            const bw = R.w - 18;
            roundRect(ctx, R.x + 9, R.y + R.h - 15, bw, 7, 3.5);
            ctx.fillStyle = 'rgba(29,37,66,0.15)';
            ctx.fill();
            roundRect(ctx, R.x + 9, R.y + R.h - 15, Math.max(5, bw * ratio), 7, 3.5);
            ctx.fillStyle = s.freezeT > 0 ? '#9fd4ff' : ratio > 0.5 ? '#2bb673' : ratio > 0.25 ? '#ffa62b' : '#ff5d5d';
            ctx.fill();
            // pressé, VIP
            if (c.type === 'presse') {
                circle(ctx, R.x + 4, R.y + 4, 10, '#ff9f43');
                circle(ctx, R.x + 4, R.y + 5, 6, '#ffffff');
                ctx.strokeStyle = '#1d2542';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(R.x + 4, R.y + 5);
                ctx.lineTo(R.x + 4, R.y + 1.5);
                ctx.moveTo(R.x + 4, R.y + 5);
                ctx.lineTo(R.x + 6.5, R.y + 6);
                ctx.stroke();
            } else if (c.type === 'vip') {
                roundRect(ctx, R.x + R.w / 2 - 17, R.y - 9, 34, 15, 7.5);
                ctx.fillStyle = '#e0a51c';
                ctx.fill();
                text(ctx, 'VIP', R.x + R.w / 2, R.y + 2.5, { size: 10, weight: 800, align: 'center', color: '#1d1405' });
            }
            ctx.globalAlpha = 1;
        });
        // la file dehors
        const D = L.dehors;
        const banner = L.portrait && radioFresh();
        if (!banner) {
            ctx.globalAlpha = 0.95;
            if (s.queue.length) {
                text(ctx, `Dehors (${s.queue.length}) :`, D.x, D.y + 18, { size: 12, weight: 800, color: '#ffe9b0' });
                let qx = D.x + 92;
                for (const c of s.queue) {
                    const w = c.order.length * 24 + 6;
                    if (qx + w > D.x + D.w) {
                        text(ctx, '…', qx + 2, D.y + 18, { size: 14, weight: 800, color: '#ffe9b0' });
                        break;
                    }
                    roundRect(ctx, qx, D.y + 2, w, 24, 7);
                    ctx.fillStyle = c.type === 'vip' ? 'rgba(224,165,28,0.55)' : c.type === 'presse' ? 'rgba(255,159,67,0.4)' : 'rgba(255,255,255,0.16)';
                    ctx.fill();
                    c.order.forEach((o, j) => ctx.drawImage(SP[`${o.fam}${o.lv}`], qx + 3 + j * 24, D.y + 4, 21, 21));
                    qx += w + 6;
                }
            } else {
                text(ctx, s.next < plan.services[s.svc].clients.length ? 'Personne dehors pour l’instant.' : 'Plus personne dehors : le service se termine.', D.x, D.y + 18, { size: 12, weight: 600, color: 'rgba(255,233,176,0.6)' });
            }
            ctx.globalAlpha = 1;
        }
    }

    function drawBoard(ctx) {
        const s = sim.s;
        const d = ui.drag && ui.drag.moved ? ui.drag : null;
        const held = d ? sim.get(d.from) : ui.sel ? sim.get(ui.sel) : null;
        const src = d ? d.from : ui.sel;
        const over = d ? ui.over : null;
        const size = B.cell - 6;
        for (let i = 0; i < COLS * s.rows; i++) {
            const o = s.cells[i];
            const [cx, cy] = cellXY(i);
            const isSrc = src && src.z === 'c' && src.i === i;
            if (o) {
                // cible possible : objet identique (fusion), ou objet à améliorer (ruban, ciseaux)
                if (held && !isSrc && !s.ice[i] && o.k === 'item') {
                    const twin = held.k === 'item' && held.fam === o.fam && held.lv === o.lv && o.lv < 5;
                    const tool = held.k === 'sp' && ((held.sp === 'ruban' && o.lv < 5) || (held.sp === 'ciseaux' && o.lv > 1));
                    if (twin || tool) {
                        roundRect(ctx, cx - size / 2 - 2, cy - size / 2 - 2, size + 4, size + 4, 12);
                        ctx.fillStyle = over && over.kind === 'cell' && over.i === i ? '#ffb300' : 'rgba(255,211,110,0.85)';
                        ctx.fill();
                    }
                }
                if (isSrc && d) ctx.globalAlpha = 0.25;
                const k = popScale(o);
                const sz = size * k;
                ctx.drawImage(itemSprite(o), cx - sz / 2, cy - sz / 2, sz, sz);
                ctx.globalAlpha = 1;
                if (isSrc && !d) {
                    ctx.strokeStyle = '#ffb300';
                    ctx.lineWidth = 3;
                    roundRect(ctx, cx - size / 2 - 1, cy - size / 2 - 1, size + 2, size + 2, 11);
                    ctx.stroke();
                }
            } else if (over && over.kind === 'cell' && over.i === i && !s.ice[i]) {
                roundRect(ctx, cx - size / 2, cy - size / 2, size, size, 10);
                ctx.fillStyle = 'rgba(255,211,110,0.45)';
                ctx.fill();
            }
            if (s.ice[i]) ctx.drawImage(SP[`ice${s.ice[i]}`], cx - size / 2 - 1, cy - size / 2 - 1, size + 2, size + 2);
        }
    }

    function radioFresh() {
        return !!ui.radio.text && (ui.radio.t < 5 || (ui.radio.kind === 'tuto' && sim.s.svc === 0));
    }
    function radioText() {
        const s = sim.s;
        if (s.svc === 0 && ui.radio.kind === 'tuto' && ui.radio.text) return ui.radio.text;
        if (ui.radio.t < 9 && ui.radio.text) return ui.radio.text;
        // sinon, un conseil du service en cours (change toutes les 8 s)
        const news = SERVICES[s.svc].news;
        const k = Math.floor(ui.t / 8) % news.length;
        return news[k][1];
    }
    const wrapCache = new Map();
    function wrap(ctx, str, maxW, size, weight = 600) {
        const key = `${size}|${weight}|${maxW}|${str}`;
        let out = wrapCache.get(key);
        if (out) return out;
        ctx.font = `${weight} ${size}px ${BODY}`;
        out = [];
        let line = '';
        for (const w of str.split(' ')) {
            const t = line ? `${line} ${w}` : w;
            if (ctx.measureText(t).width > maxW && line) {
                out.push(line);
                line = w;
            } else line = t;
        }
        if (line) out.push(line);
        if (wrapCache.size > 300) wrapCache.clear();
        wrapCache.set(key, out);
        return out;
    }

    function drawBottom(ctx) {
        const s = sim.s;
        const d = ui.drag && ui.drag.moved ? ui.drag : null;
        const held = d ? sim.get(d.from) : ui.sel ? sim.get(ui.sel) : null;
        // le sac postal et l'énergie (anneau)
        const G = L.bag;
        const pop = 1 + ui.bagPop * 0.5;
        ctx.drawImage(BAG, G.x - G.r * pop, G.y - G.r * pop, G.r * 2 * pop, G.r * 2 * pop);
        const fr = Math.min(1, s.energy / s.emax);
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.arc(G.x, G.y, G.r + 8, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = s.energy < 1 ? '#ff5d5d' : '#ffd23f';
        ctx.beginPath();
        ctx.arc(G.x, G.y, G.r + 8, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.01, fr));
        ctx.stroke();
        if (s.energy < s.emax) {
            ctx.lineWidth = 2;
            ctx.strokeStyle = 'rgba(255,255,255,0.7)';
            ctx.beginPath();
            ctx.arc(G.x, G.y, G.r + 14, -Math.PI / 2, -Math.PI / 2 + TAU * (s.regen / s.every));
            ctx.stroke();
        }
        if (s.perceT > 0) {
            circle(ctx, G.x + G.r * 0.7, G.y - G.r * 0.7, 13, '#ffb15e');
            text(ctx, '×2', G.x + G.r * 0.7, G.y - G.r * 0.7 + 5, { size: 12, weight: 800, align: 'center', color: '#1d1405' });
        }
        text(ctx, `⚡ ${s.energy} / ${s.emax}`, G.x, G.y + G.r + (L.portrait ? 34 : 30), { size: 14, weight: 800, align: 'center', color: s.energy < 1 ? '#ff9f9f' : '#ffe9b0' });
        // la poubelle
        const R = L.bin;
        const binHot = d && ui.over && ui.over.kind === 'bin';
        if (held && held.k !== 'parcel') circle(ctx, R.x, R.y, R.r + 8, binHot ? 'rgba(255,143,143,0.55)' : 'rgba(255,255,255,0.12)');
        ctx.drawImage(BIN, R.x - R.r, R.y - R.r * 1.1, R.r * 2, R.r * 2.25);
        text(ctx, s.recycleFull ? 'Recyclerie' : 'Poubelle', R.x, R.y + R.r + 22, { size: 12, weight: 800, align: 'center', color: '#e9f5ec' });
        text(ctx, s.recycleFull ? 'rend tout − 1 ⚡' : 'rend ½ ⚡', R.x, R.y + R.r + 36, { size: 11, weight: 600, align: 'center', color: 'rgba(233,245,236,0.7)' });
        // la consigne
        if (s.lockers.length) {
            const K = L.lockers;
            text(ctx, 'Consigne', K.x, K.y - 4, { size: 11, weight: 800, color: '#ffe9b0' });
            s.lockers.forEach((o, i) => {
                const [lx, ly] = lockerXY(i);
                const hot = d && ui.over && ui.over.kind === 'locker' && ui.over.i === i;
                roundRect(ctx, lx - K.size / 2, ly - K.size / 2, K.size, K.size, 9);
                ctx.fillStyle = hot ? 'rgba(255,211,110,0.7)' : 'rgba(255,255,255,0.14)';
                ctx.fill();
                ctx.strokeStyle = 'rgba(255,233,176,0.5)';
                ctx.lineWidth = 1.5;
                ctx.stroke();
                const isSrc = (d && d.from.z === 'l' && d.from.i === i) || (!d && ui.sel && ui.sel.z === 'l' && ui.sel.i === i);
                if (o) {
                    ctx.globalAlpha = d && isSrc ? 0.25 : 1;
                    ctx.drawImage(itemSprite(o), lx - K.size / 2 + 2, ly - K.size / 2 + 2, K.size - 4, K.size - 4);
                    ctx.globalAlpha = 1;
                    if (isSrc && !d) {
                        ctx.strokeStyle = '#ffb300';
                        ctx.lineWidth = 3;
                        roundRect(ctx, lx - K.size / 2, ly - K.size / 2, K.size, K.size, 9);
                        ctx.stroke();
                    }
                }
            });
        }
        // la liste de Mamie
        const M = L.mamie;
        if (s.panier) {
            const hot = held && held.k === 'item' && s.panier.some((o) => matches(held, o));
            roundRect(ctx, M.x, M.y, M.w, M.h, 14);
            ctx.fillStyle = hot ? '#fff1c2' : '#fbf3e0';
            ctx.fill();
            if (hot) {
                ctx.strokeStyle = '#ffb300';
                ctx.lineWidth = 3;
                ctx.stroke();
            }
            ctx.drawImage(MAMIE, M.x + 4, M.y + (M.h - 56) / 2 + 4, 52, 52);
            text(ctx, 'Liste de Mamie', M.x + 62, M.y + 14, { size: 11, weight: 800, color: '#5b3a22' });
            s.panier.forEach((o, k) => {
                const [mx, my] = mamieSlot(k);
                const sz = L.portrait ? 40 : 42;
                const age = s.time - o.t0;
                const kk = age < 0.3 ? 0.6 + age / 0.75 : 1;
                ctx.drawImage(SP[`${o.fam}${o.lv}`], mx - (sz * kk) / 2, my - (sz * kk) / 2, sz * kk, sz * kk);
            });
            // paniers : 4 objets = 1 panier
            const n = s.stats.mamie % 4;
            for (let k = 0; k < 4; k++) circle(ctx, M.x + M.w - 40 + k * 9, M.y + 14 - 4, 3.2, k < n ? '#e0a51c' : 'rgba(91,58,34,0.25)');
            text(ctx, `Paniers : ${Math.floor(s.stats.mamie / 4)}`, M.x + M.w - 8, M.y + M.h - 7, { size: 10, weight: 800, align: 'right', color: '#8a5a34' });
        } else if (!L.portrait || s.svc >= 1) {
            roundRect(ctx, M.x, M.y, M.w, M.h, 14);
            ctx.fillStyle = 'rgba(255,255,255,0.06)';
            ctx.fill();
            ctx.globalAlpha = 0.45;
            ctx.drawImage(MAMIE, M.x + 4, M.y + (M.h - 56) / 2 + 4, 52, 52);
            ctx.globalAlpha = 1;
            const lines = wrap(ctx, 'À 15 h, Mamie passe sa liste pour le réveillon.', M.w - 70, 11, 600);
            lines.forEach((ln, k) => text(ctx, ln, M.x + 62, M.y + 26 + k * 14, { size: 11, weight: 600, color: 'rgba(255,233,176,0.55)' }));
        }
        // la radio du port (paysage) ; sur téléphone, un bandeau au-dessus de l'établi
        if (!L.portrait) {
            const Rd = L.radio;
            roundRect(ctx, Rd.x, Rd.y, Rd.w, Rd.h, 14);
            ctx.fillStyle = ui.radio.kind === 'event' && ui.radio.t < 9 ? 'rgba(60,30,10,0.75)' : 'rgba(10,14,34,0.55)';
            ctx.fill();
            ctx.drawImage(GULL, Rd.x + 6, Rd.y + 4, 34, 34);
            text(ctx, s.svc === 0 && ui.radio.kind === 'tuto' ? 'La Cheffe Mouette' : 'Radio du port', Rd.x + 42, Rd.y + 24, { size: 12, weight: 800, color: '#ffd36e' });
            const lines = wrap(ctx, radioText(), Rd.w - 22, 12, 600);
            lines.slice(0, 6).forEach((ln, k) => text(ctx, ln, Rd.x + 11, Rd.y + 52 + k * 16, { size: 12, weight: 600, color: 'rgba(255,255,255,0.92)' }));
        } else if (radioFresh()) {
            const Bn = L.banner;
            const lines = wrap(ctx, ui.radio.text, Bn.w - 54, 12, 700).slice(0, 3);
            const h = Math.max(Bn.h, 12 + lines.length * 15);
            roundRect(ctx, Bn.x, Bn.y, Bn.w, h, 12);
            ctx.fillStyle = ui.radio.kind === 'event' ? 'rgba(60,30,10,0.94)' : 'rgba(10,14,34,0.92)';
            ctx.fill();
            ctx.drawImage(GULL, Bn.x + 4, Bn.y + (h - 36) / 2, 36, 36);
            lines.forEach((ln, k) => text(ctx, ln, Bn.x + 44, Bn.y + 18 + k * 15, { size: 12, weight: 700 }));
        }
    }

    // le tutoriel du matin : une flèche vers le geste à faire
    function drawTuto(ctx) {
        const s = sim.s;
        if (s.svc !== 0 || ui.phase !== 'play' || ui.interlude > 0) return;
        const T = ui.tuto;
        const bounce = Math.sin(ui.t * 6) * 5;
        const arrow = (x, y) => {
            ctx.fillStyle = '#ffd23f';
            ctx.beginPath();
            ctx.moveTo(x, y + bounce);
            ctx.lineTo(x - 11, y - 16 + bounce);
            ctx.lineTo(x - 4, y - 16 + bounce);
            ctx.lineTo(x - 4, y - 30 + bounce);
            ctx.lineTo(x + 4, y - 30 + bounce);
            ctx.lineTo(x + 4, y - 16 + bounce);
            ctx.lineTo(x + 11, y - 16 + bounce);
            ctx.closePath();
            ctx.fill();
        };
        const dashed = (x1, y1, x2, y2) => {
            ctx.strokeStyle = '#ffd23f';
            ctx.lineWidth = 3;
            ctx.setLineDash([8, 7]);
            ctx.lineDashOffset = -ui.t * 30;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
            ctx.setLineDash([]);
            circle(ctx, x2, y2, 6, '#ffd23f');
        };
        if (!T.bag) {
            arrow(L.bag.x, L.bag.y - L.bag.r - 12);
            if (ui.radio.kind !== 'tuto' || !ui.radio.text.startsWith('Le relais')) say('Le relais ouvre ! Touche le sac postal pour sortir un objet (1 ⚡).', 'tuto');
            return;
        }
        if (!T.merge) {
            const seen = {};
            for (let i = 0; i < COLS * s.rows; i++) {
                const o = s.cells[i];
                if (!o || o.k !== 'item' || s.ice[i]) continue;
                const k = `${o.fam}${o.lv}`;
                if (seen[k] != null) {
                    const [x1, y1] = cellXY(seen[k]);
                    const [x2, y2] = cellXY(i);
                    dashed(x2, y2, x1, y1);
                    break;
                }
                seen[k] = i;
            }
            if (!ui.radio.text.startsWith('Glisse un objet')) say('Glisse un objet sur son jumeau : ils fusionnent en l’objet du niveau suivant (2 billes = 1 toupie).', 'tuto');
            return;
        }
        if (!T.serve) {
            for (let si = 0; si < 3; si++) {
                const c = s.spots[si];
                if (!c || c.state !== 'wait') continue;
                const line = c.order.find((o) => !o.done);
                for (let i = 0; i < COLS * s.rows; i++) {
                    if (matches(s.cells[i], line)) {
                        const [x1, y1] = cellXY(i);
                        const R = bubbleRect(c, si);
                        dashed(x1, y1, R.x + R.w / 2, R.y + R.h);
                        si = 3;
                        break;
                    }
                }
            }
            if (!ui.radio.text.startsWith('Glisse l’objet')) say('Glisse l’objet demandé sur le client (ou touche l’objet, puis le client). Servi vite : pourboire !', 'tuto');
            return;
        }
        if (ui.radio.kind === 'tuto') say('Bravo ! Les clients d’affilée font une série, les fâchés coûtent des étoiles d’avis. Garde un œil sur l’énergie.', 'info');
    }

    function drawEffects(ctx) {
        ui.sparks.forEach((p) => {
            ctx.globalAlpha = Math.max(0, 1 - p.t / 0.7);
            ctx.fillStyle = p.col;
            ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
        });
        ui.popups.forEach((p) => {
            ctx.globalAlpha = Math.max(0, Math.min(1, (1.3 - p.t) * 2));
            text(ctx, p.str, p.x, p.y - p.t * 26, { size: p.size, weight: 800, font: DISPLAY, color: p.col, align: 'center', shadow: true });
        });
        ctx.globalAlpha = 1;
        // nom de l'objet sous la souris
        if (ui.point && !ui.drag && ui.phase === 'play') {
            const o = sim.get(ui.point);
            if (o && o.k !== 'parcel') {
                const [px, py] = refXY(ui.point);
                const str = o.k === 'item' ? `${itemName(o.fam, o.lv)} · niveau ${o.lv}` : `${SPECIALS[o.sp].name} : ${SPECIALS[o.sp].help}`;
                ctx.font = `700 11px ${BODY}`;
                const w = ctx.measureText(str).width + 14;
                const tx = Math.max(4, Math.min(W - w - 4, px - w / 2));
                const ty = py - B.cell / 2 - 22;
                roundRect(ctx, tx, ty, w, 18, 9);
                ctx.fillStyle = 'rgba(10,14,34,0.92)';
                ctx.fill();
                text(ctx, str, tx + 7, ty + 13, { size: 11, weight: 700, color: o.k === 'item' ? '#ffffff' : '#ffd36e' });
            }
        }
        const d = ui.drag;
        if (d && d.moved) {
            const o = sim.get(d.from);
            if (o) {
                const sz = B.cell + 4;
                ctx.drawImage(itemSprite(o), d.x - sz / 2, d.y - sz / 2 - (L.portrait ? 18 : 0), sz, sz);
            }
        }
    }

    function drawPlay(ctx) {
        const s = sim.s;
        const sh = ui.shake > 0 ? Math.sin(ui.t * 60) * ui.shake * 6 : 0;
        ctx.save();
        if (sh) ctx.translate(sh, 0);
        ctx.drawImage(bgFor(s.svc, s.rows), 0, 0, W, H);
        if (sim.lastLevee()) {
            ctx.strokeStyle = `rgba(255,210,63,${0.55 + 0.35 * Math.sin(ui.t * 6)})`;
            ctx.lineWidth = 4;
            ctx.strokeRect(L.zone.x + 2, L.zone.y + 2, L.zone.w - 4, L.counterY - L.zone.y);
        }
        drawClients(ctx);
        drawBoard(ctx);
        drawBottom(ctx);
        drawHud(ctx);
        drawTuto(ctx);
        drawEffects(ctx);
        ctx.restore();
        if (ui.phase === 'play' && ui.interlude > 0) {
            const S = SERVICES[s.svc];
            const a = Math.min(1, ui.interlude * 2.5);
            ctx.globalAlpha = a;
            ctx.fillStyle = 'rgba(6,10,26,0.55)';
            ctx.fillRect(0, 0, W, H);
            const pw = Math.min(W - 40, 420);
            roundRect(ctx, W / 2 - pw / 2, H / 2 - 70, pw, 130, 22);
            ctx.fillStyle = '#121a36';
            ctx.fill();
            text(ctx, `Service ${s.svc + 1} / 4`, W / 2, H / 2 - 36, { size: 14, weight: 700, align: 'center', color: '#ffd36e' });
            text(ctx, `${S.clock} · ${S.name}`, W / 2, H / 2 + 4, { size: 28, weight: 800, font: DISPLAY, align: 'center' });
            text(ctx, s.event ? `Imprévu du jour : ${EVENTS[s.event.id].name.toLowerCase()}` : 'Ouverture des portes…', W / 2, H / 2 + 36, { size: 13, weight: 600, align: 'center', color: 'rgba(255,255,255,0.75)' });
            ctx.globalAlpha = 1;
        }
    }

    // ---------------------------------------------------------------- écrans (titre, consignes, bilan)
    function panel(ctx, w, h, y = null) {
        const x = (W - w) / 2;
        const py = y ?? (H - h) / 2;
        roundRect(ctx, x, py, w, h, 22);
        ctx.fillStyle = '#121a36';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();
        return [x, py];
    }
    function newsIcon(ctx, id, x, y) {
        const map = { bag: null, merge: 'toy2', serve: 'sweet3', elec: 'elec3', carton: 'deco2', presse: null, ice: 'ice2', vip: null, panier: null, triple: 'toy3', last: null };
        const k = map[id];
        if (id === 'bag') ctx.drawImage(BAG, x - 18, y - 18, 36, 36);
        else if (id === 'vip') ctx.drawImage(CLIENT(0, 'vip', 'happy'), x - 18, y - 24, 36, 46);
        else if (id === 'panier') ctx.drawImage(MAMIE, x - 18, y - 18, 36, 36);
        else if (id === 'presse' || id === 'last') {
            circle(ctx, x, y, 15, id === 'last' ? '#ffd23f' : '#ff9f43');
            text(ctx, id === 'last' ? '×1,5' : '⏱', x, y + 5, { size: id === 'last' ? 10 : 14, weight: 800, align: 'center', color: '#1d1405' });
        } else if (k === 'ice2') {
            ctx.drawImage(SP.toy2, x - 16, y - 16, 32, 32);
            ctx.drawImage(SP.ice2, x - 17, y - 17, 34, 34);
        } else if (k) ctx.drawImage(SP[k], x - 16, y - 16, 32, 32);
    }
    function drawTitle(ctx) {
        ctx.drawImage(bgFor(3, 5), 0, 0, W, H);
        ctx.fillStyle = L.portrait ? 'rgba(6,12,30,0.86)' : 'rgba(6,12,30,0.76)';
        ctx.fillRect(0, 0, W, H);
        // la file des clients du jour, en bas
        const queue = [[3, 'normal'], [12, 'normal'], [0, 'vip'], [4, 'normal'], [21, 'normal'], [30, 'normal']];
        const qn = L.portrait ? 4 : 6;
        const step = W / (qn + 0.6);
        for (let k = 0; k < qn; k++) {
            const [look, type] = queue[k];
            const img = CLIENT(look, type, k % 2 ? 'happy' : 'normal');
            const hop = Math.abs(Math.sin(ui.t * 3 + k * 1.3)) * 5;
            ctx.drawImage(img, step * (k + 0.8) - 50, H - 128 - hop, 100, 127);
        }
        ctx.drawImage(MAMIE, W - (L.portrait ? 84 : 92), L.portrait ? 40 : 18, 70, 70);
        ctx.drawImage(GULL, L.portrait ? 18 : 26, L.portrait ? 46 : 22, 56, 56);
        const cy = L.portrait ? 236 : 92;
        text(ctx, 'RELAIS EXPRESS', W / 2, cy, { size: L.portrait ? 40 : 52, weight: 800, align: 'center', font: DISPLAY, shadow: true });
        text(ctx, 'Le relais colis du port, avant le Réveillon · grand jeu', W / 2, cy + 30, { size: L.portrait ? 12 : 14, weight: 600, align: 'center', color: '#ffd36e' });
        // la chaîne des jouets, pour montrer le principe
        const chain = ['toy1', 'toy2', 'toy3', 'toy4', 'toy5'];
        const sz = L.portrait ? 50 : 54;
        const gap = L.portrait ? 30 : 46;
        const x0 = W / 2 - (chain.length * sz + (chain.length - 1) * gap) / 2;
        chain.forEach((k, i) => {
            const bob = Math.sin(ui.t * 3 + i) * 3;
            ctx.drawImage(SP[k], x0 + i * (sz + gap), cy + 52 + bob, sz, sz);
            if (i < chain.length - 1) text(ctx, '→', x0 + i * (sz + gap) + sz + gap / 2, cy + 52 + sz / 2 + 7, { size: 20, weight: 800, align: 'center', color: '#ffd36e' });
        });
        text(ctx, 'Deux objets pareils = l’objet suivant. Sers les clients, quatre services.', W / 2, cy + 52 + sz + 32, { size: L.portrait ? 12 : 14, weight: 600, align: 'center', color: 'rgba(255,255,255,0.88)' });
        const by = cy + 52 + sz + 56;
        const btns = [{ id: 'play', label: 'Ouvrir le relais', primary: true, x: W / 2 - 95, y: by, w: 190, h: 44 }];
        btns.forEach((b) => drawButton(ctx, b, ui.hover === b.id));
        const info = wrap(ctx, `Relais du ${dd} : les mêmes clients et les mêmes imprévus pour tout le monde aujourd’hui.`, W - 40, 12, 600);
        info.forEach((ln, k) => text(ctx, ln, W / 2, by + 72 + k * 16, { size: 12, weight: 600, align: 'center', color: 'rgba(255,255,255,0.75)' }));
        const best = getBest(ID);
        const q = loadQuest();
        const mine = q.done[ID]?.score;
        if (best || mine) text(ctx, `Ton record : ${fmt(Math.max(best || 0, mine || 0))}`, W / 2, by + 78 + info.length * 16, { size: 13, weight: 700, align: 'center', color: '#7be0a3' });
        return btns;
    }
    function drawBrief(ctx) {
        ctx.drawImage(bgFor(0, 5), 0, 0, W, H);
        ctx.fillStyle = 'rgba(6,12,30,0.6)';
        ctx.fillRect(0, 0, W, H);
        const pw = Math.min(W - 24, 600);
        const ph = L.portrait ? 520 : 390;
        const [px, py] = panel(ctx, pw, ph);
        const S = SERVICES[0];
        text(ctx, 'Service 1 / 4', W / 2, py + 32, { size: 13, weight: 700, align: 'center', color: '#ffd36e' });
        text(ctx, `${S.clock} · ${S.name}`, W / 2, py + 64, { size: 28, weight: 800, align: 'center', font: DISPLAY });
        let y = py + 104;
        S.news.forEach(([id, line]) => {
            newsIcon(ctx, id, px + 40, y);
            const lines = wrap(ctx, line, pw - 96, 14, 600);
            lines.forEach((ln, k) => text(ctx, ln, px + 74, y + 5 - (lines.length - 1) * 9 + k * 18, { size: 14, weight: 600 }));
            y += L.portrait ? 62 : 50;
        });
        const tips = [
            'Glisser-déposer à la souris ou au doigt ; ou toucher un objet, puis sa destination.',
            'Les clients d’affilée font une série ; un client fâché coûte une étoile d’avis.',
            'Pas assez de place ? La poubelle rend la moitié de l’énergie de l’objet.'
        ];
        tips.forEach((t) => {
            const lines = wrap(ctx, t, pw - 60, 12, 600);
            lines.forEach((ln) => {
                text(ctx, ln, W / 2, y + 2, { size: 12, weight: 600, align: 'center', color: 'rgba(255,255,255,0.7)' });
                y += 16;
            });
            y += 4;
        });
        const btns = [{ id: 'go', label: 'C’est parti !', primary: true, x: W / 2 - 85, y: py + ph - 60, w: 170, h: 42 }];
        btns.forEach((b) => drawButton(ctx, b, ui.hover === b.id));
        return btns;
    }
    function drawBetween(ctx) {
        const s = sim.s;
        ctx.fillStyle = 'rgba(6,10,26,0.66)';
        ctx.fillRect(0, 0, W, H);
        const per = s.per[s.per.length - 1];
        const S = SERVICES[per.svc];
        const N = SERVICES[per.svc + 1];
        const pw = Math.min(W - 20, 660);
        const ph = L.portrait ? 700 : 420;
        const [px, py] = panel(ctx, pw, ph);
        text(ctx, `Fin du service ${per.svc + 1} · ${S.name}`, W / 2, py + 34, { size: L.portrait ? 20 : 22, weight: 800, align: 'center', font: DISPLAY });
        text(ctx, `${per.served} / ${per.arrived} clients servis  ·  + ${fmt(per.coins)} pièces  ·  avis ${(Math.round(per.avis * 4) / 4).toLocaleString('fr-FR')} ★`, W / 2, py + 58, { size: 13, weight: 700, align: 'center', color: '#ffd36e' });
        text(ctx, 'Choisis un renfort pour la suite :', W / 2, py + 88, { size: 14, weight: 700, align: 'center', color: 'rgba(255,255,255,0.85)' });
        const offer = s.offer || [];
        const cw = L.portrait ? pw - 40 : 270;
        const ch = L.portrait ? 92 : 104;
        const btns = offer.map((id, i) => ({
            id: `boost:${id}`,
            x: L.portrait ? W / 2 - cw / 2 : W / 2 - cw - 10 + i * (cw + 20),
            y: L.portrait ? py + 104 + i * (ch + 12) : py + 102,
            w: cw,
            h: ch,
            card: id
        }));
        btns.forEach((b) => {
            const Bo = BOOSTS[b.card];
            const hov = ui.hover === b.id;
            roundRect(ctx, b.x, b.y + 3, b.w, b.h, 16);
            ctx.fillStyle = '#c98a12';
            ctx.fill();
            roundRect(ctx, b.x, b.y + (hov ? 1 : 0), b.w, b.h, 16);
            ctx.fillStyle = hov ? '#fff1c2' : '#fbf3e0';
            ctx.fill();
            text(ctx, Bo.name, b.x + b.w / 2, b.y + 32, { size: 19, weight: 800, align: 'center', font: DISPLAY, color: '#2a1d05' });
            text(ctx, Bo.l1, b.x + b.w / 2, b.y + 58, { size: 13, weight: 600, align: 'center', color: '#5b3a22' });
            text(ctx, Bo.l2, b.x + b.w / 2, b.y + 77, { size: 13, weight: 600, align: 'center', color: '#5b3a22' });
        });
        let y = L.portrait ? py + 104 + 2 * (ch + 12) + 22 : py + 238;
        text(ctx, `Ensuite : ${N.clock} · ${N.name}`, W / 2, y, { size: 16, weight: 800, align: 'center', color: '#ffd36e' });
        y += 26;
        N.news.forEach(([id, line]) => {
            newsIcon(ctx, id, px + 40, y + 4);
            const lines = wrap(ctx, line, pw - 92, 13, 600);
            lines.forEach((ln, k) => text(ctx, ln, px + 70, y + 9 - (lines.length - 1) * 8 + k * 16, { size: 13, weight: 600, color: 'rgba(255,255,255,0.9)' }));
            y += L.portrait ? 52 : 42;
        });
        const ev = plan.events[per.svc + 1];
        if (ev) text(ctx, `Radio du port : un imprévu est annoncé (${EVENTS[ev.id].name.toLowerCase()}).`, W / 2, Math.min(py + ph - 14, y + 6), { size: 12, weight: 600, align: 'center', color: 'rgba(255,255,255,0.6)' });
        return btns;
    }

    function render(ctx) {
        px = [ctx.canvas.width, ctx.canvas.height];
        if (ui.phase === 'title') {
            ui.buttons = drawTitle(ctx);
            return;
        }
        if (ui.phase === 'brief') {
            ui.buttons = drawBrief(ctx);
            return;
        }
        drawPlay(ctx);
        ui.buttons = [];
        if (ui.phase === 'between') ui.buttons = drawBetween(ctx);
        if (ui.phase === 'ending') {
            const a = Math.min(1, ui.phaseT * 2);
            ctx.globalAlpha = a;
            const pw = Math.min(W - 40, 380);
            roundRect(ctx, W / 2 - pw / 2, H / 2 - 40, pw, 80, 20);
            ctx.fillStyle = '#121a36';
            ctx.fill();
            text(ctx, 'Le relais ferme ses portes !', W / 2, H / 2 + 9, { size: 22, weight: 800, font: DISPLAY, align: 'center' });
            ctx.globalAlpha = 1;
        }
        if (ui.phase === 'results' && ui.results) {
            const ph = 300 + ui.results.rows.length * 24;
            const k = Math.min(1, (H - 12) / ph, (W - 10) / 460);
            ctx.save();
            ctx.scale(k, k);
            const btns = drawResults(ctx, W / k, H / k, ui.results, ui.phaseT, ui.hover);
            ctx.restore();
            ui.buttons = btns.map((b) => ({ ...b, x: b.x * k, y: b.y * k, w: b.w * k, h: b.h * k }));
        }
    }

    // ---------------------------------------------------------------- souris, doigt, clavier
    const game = {
        update,
        render,
        canPause: () => ui.phase === 'play' && ui.interlude <= 0,
        blur() {
            ui.drag = null;
        },
        keyDown(code, repeat) {
            if (repeat) return;
            if ((code === 'Enter' || code === 'Space') && ['title', 'brief', 'results'].includes(ui.phase)) {
                const primary = (ui.buttons || []).find((b) => b.primary);
                if (primary && (ui.phase !== 'results' || ui.phaseT > 1)) press(primary.id);
                return;
            }
            if (ui.phase === 'between' && (code === 'Digit1' || code === 'Digit2')) {
                const id = sim.s.offer && sim.s.offer[Number(code.slice(5)) - 1];
                if (id) press(`boost:${id}`);
                return;
            }
            if (ui.phase === 'play' && ui.interlude <= 0) {
                if (code === 'Space' || code === 'KeyB') sim.tapBag();
                if (code === 'Escape') {
                    ui.sel = null;
                    ui.drag = null;
                }
            }
        },
        keyUp() {},
        pointerDown(x, y, id) {
            const b = hitButton(ui.buttons, x, y);
            if (b) {
                if (ui.phase !== 'results' || ui.phaseT > 0.8) press(b.id);
                return;
            }
            if (ui.phase !== 'play' || ui.interlude > 0 || !sim || ui.drag) return;
            if (Math.hypot(x - L.bag.x, y - L.bag.y) < L.bag.r + 10) {
                ui.sel = null;
                sim.tapBag();
                return;
            }
            const ref = refAt(x, y);
            const obj = ref ? sim.get(ref) : null;
            if (ui.sel) {
                // un objet est sélectionné : toucher sa destination (client, case, poubelle…) ; un autre objet se glisse normalement
                const selObj = sim.get(ui.sel);
                const same = ref && ui.sel.z === ref.z && ui.sel.i === ref.i;
                const combine = obj && selObj && obj.k === 'item' && ((selObj.k === 'item' && obj.fam === selObj.fam && obj.lv === selObj.lv && obj.lv < 5) || (selObj.k === 'sp' && (selObj.sp === 'ruban' || selObj.sp === 'ciseaux')));
                if (!obj || same || combine || !sim.valid(ref) || obj.k === 'parcel') {
                    tapAt(x, y);
                    return;
                }
                ui.sel = null;
            }
            if (ref && obj && obj.k !== 'parcel' && sim.valid(ref)) {
                ui.drag = { from: ref, x, y, x0: x, y0: y, moved: false, id };
                ui.over = null;
            }
        },
        pointerMove(x, y, id) {
            const d = ui.drag;
            if (d && (d.id === id || d.id == null)) {
                d.x = x;
                d.y = y;
                if (!d.moved && Math.hypot(x - d.x0, y - d.y0) > 9) d.moved = true;
                if (d.moved) ui.over = targetAt(x, L.portrait ? y - 18 : y);
                return;
            }
            const b = hitButton(ui.buttons, x, y);
            ui.hover = b ? b.id : null;
            ui.point = ui.phase === 'play' && !coarse ? refAt(x, y) : null;
        },
        pointerUp(x, y, id) {
            const d = ui.drag;
            if (!d || (d.id != null && id != null && d.id !== id)) return;
            ui.drag = null;
            ui.over = null;
            if (ui.phase !== 'play' || !sim) return;
            if (!d.moved) {
                tapAt(x, y);
                return;
            }
            ui.sel = null;
            dropOn(d.from, targetAt(x, L.portrait ? y - 18 : y));
        }
    };

    if (__TEST_MODE__) {
        // console de test : window.relais.bot('expert'|'bon'|'moyen'|'debutant', vitesse) joue une partie entière ;
        // relais.simulate(n, niveau) joue n parties sans affichage (aujourd'hui puis les jours suivants) ; relais.state()
        const api2 = {
            ui,
            plan,
            day,
            sim: null,
            last: null,
            get s() {
                return sim ? sim.s : null;
            },
            start() {
                newRun();
                startPlay(0);
                return 'Partie lancée';
            },
            bot(level = 'bon', speed = 1) {
                botName = typeof level === 'string' ? level : 'perso';
                botLevel = typeof level === 'string' && !LEVELS[level] ? 'bon' : level;
                botSpeed = Math.max(1, Math.round(speed));
                botOn = true;
                if (!sim || ui.phase === 'results' || ui.phase === 'title') {
                    newRun();
                    ui.phase = 'brief';
                    ui.phaseT = 1;
                }
                botTick = makeBot(sim, botLevel);
                return `Le robot « ${botName} » joue (× ${botSpeed}) : résultat dans relais.last`;
            },
            stop() {
                botOn = false;
                botSpeed = 1;
                return 'Robot arrêté';
            },
            speed(n = 1) {
                botSpeed = Math.max(1, Math.round(n));
            },
            // aller directement au service k (0 à 3) : le robot joue les précédents sans affichage
            jump(k = 1, level = 'bon') {
                newRun();
                const b = makeBot(sim, level, Math.random);
                let n = 0;
                while ((sim.s.svc < k || sim.s.phase !== 'play') && sim.s.phase !== 'done' && n < 120 * 600) {
                    b(1 / 120);
                    sim.step(1 / 120);
                    sim.s.fx.length = 0;
                    n += 1;
                }
                ui.popups = [];
                ui.sparks = [];
                ui.tuto = { bag: true, merge: true, serve: true };
                ui.radio = { text: '', t: 99, kind: 'info' };
                startPlay(0);
                return `Service ${sim.s.svc + 1}`;
            },
            // jusqu'au bilan du service en cours, ou jusqu'à la fin (robot sans affichage)
            skip(level = 'bon') {
                if (!sim) newRun();
                const b = makeBot(sim, level, Math.random);
                const svc = sim.s.svc;
                let n = 0;
                while (sim.s.svc === svc && sim.s.phase === 'play' && n < 120 * 200) {
                    b(1 / 120);
                    sim.step(1 / 120);
                    sim.s.fx.length = 0;
                    n += 1;
                }
                return sim.s.phase;
            },
            simulate(n = 6, level = 'bon') {
                const out = [];
                for (let k = 0; k < n; k++) {
                    const d = new Date(now.getTime() + k * 86400000);
                    const r = simulate(createSim, parisDay(d), level, k + 1);
                    out.push({ jour: parisDay(d), score: r.score, mention: gradeFor(r.score, GRADES), servis: `${r.served}/${r.total}`, fâchés: r.angry, avis: r.avis, mamie: r.mamie, durée: `${clock(r.duration)}` });
                }
                console.table(out);
                return out;
            },
            state() {
                if (!sim) return { phase: ui.phase };
                const s = sim.s;
                const st = s.stats;
                return {
                    phase: ui.phase, service: s.svc + 1, t: Math.round(s.t), énergie: `${s.energy}/${s.emax}`, avis: s.avis, série: s.streak,
                    pièces: st.commandes + st.pourboires + st.serie + st.panier, servis: st.served, arrivés: st.arrived, fâchés: st.angry,
                    établi: s.cells.slice(0, COLS * s.rows).map((o) => (o ? (o.k === 'item' ? `${o.fam}${o.lv}` : o.k === 'sp' ? o.sp : 'colis') : '·')).join(' '),
                    renforts: s.boosts.join(', '), mamie: st.mamie
                };
            },
            game,
            PAY,
            SPECIALS
        };
        window.relais = api2;
    }
    return game;
}

export default function RelaisGame({ onScore, onStart, now, onExit }) {
    // Date figée à l'ouverture (graine du jour) et orientation choisie une fois (téléphone droit : mise en page portrait)
    const [start] = useState(() => now || new Date());
    const [portrait] = useState(wantsPortrait);
    const exitRef = useRef(onExit);
    exitRef.current = onExit;
    const hasExit = !!onExit;
    const create = useCallback(
        (api) => createRelais(api, { now: start, portrait, hasExit, onExit: () => exitRef.current && exitRef.current() }),
        [start, portrait, hasExit]
    );
    const L = portrait ? PORT : LAND;
    return <GameCanvas pausable fixedStep width={L.W} height={L.H} create={create} onScore={onScore} onStart={onStart} label="Relais Express" />;
}
