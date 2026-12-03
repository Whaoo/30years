import { useCallback, useRef, useState } from 'react';
import GameCanvas from '../GameCanvas';
import { DISPLAY, TAU, circle, drawOverlay, hudPill, roundRect, text } from '../draw';
import { getBest } from '../scores';
import { dailyRng, scoreCode } from '../../december/seed';
import { drawResults, gradeFor, hitButton } from '../../december/results';
import { firstTryOfDay } from '../../december/quest';
import { lookFromUrl, pixelSmoothing, setLook } from '../crayon/sprites';
import { ITEMS, YARN, paintBackground, paintClients, paintCrate, paintItems, paintMamie, paintTable, paintYarn } from './art';

/* global __TEST_MODE__ */

// Mission du 3 décembre · « Le stand du marché » (Le Réveillon de Mamie).
// Le comité des fêtes a refusé un chalet à Mamie : elle vend ses tricots sur une simple table.
// 1) choisir une pelote (couleur), 2) choisir un modèle : Mamie tricote, rang par rang —
// on tape quand l'aiguille passe dans la zone verte (au centre : maille parfaite) ;
// 3) le tricot fini va sur l'étagère : on le donne au client qui le demande (clic, ou glisser).
// Trois heures de marché, de plus en plus fréquentées. Les clients du jour sont les mêmes pour tout le monde.
// Score = sous × 5 + clients ravis × 15 + meilleure série × 20.

const ID = 'stand';
const HOUR = 60;
const HOURS = 3;
const SHELF = 4;
const SLOTS = [600, 680, 760];
const BALLS = [[118, 312], [158, 304], [198, 312], [138, 286], [178, 284]];
const MODELS = [[268, 392], [328, 392], [388, 392]];
const SHELF_X = [420, 452, 484, 516];
const BAR = { x: 180, y: 96, w: 260, h: 18 };

function createStand(api, props) {
    const W = api.width;
    const H = api.height;
    const { day, rng } = dailyRng(ID, props.now);
    setLook(lookFromUrl('crayon'));
    const BG = paintBackground(W, H);
    const TABLE = paintTable();
    const MAMIE = paintMamie();
    const CLIENTS = paintClients();
    const ITEM = paintItems();
    const YARNS = paintYarn();
    const CRATE = paintCrate();

    // le programme des clients du jour (graine) : heure par heure
    const trend = rng.int(0, YARN.length - 1);
    const plan = [];
    for (let h = 0; h < HOURS; h++) {
        const every = [7.2, 5.4, 4.1][h];
        for (let t = 1.5; t < HOUR - 2; t += every * rng.range(0.75, 1.25)) {
            const color = rng.chance(0.38) ? trend : rng.int(0, YARN.length - 1);
            const r = rng.next();
            const item = r < 0.42 ? 0 : r < 0.72 ? 2 : 1;
            plan.push({ at: h * HOUR + t, color, item, patience: [30, 26, 22][h] * rng.range(0.9, 1.15), look: rng.int(0, CLIENTS.length - 1) });
        }
    }

    const s = {
        phase: 'ready', phaseT: 0, t: 0, clock: 0, hour: 0, interlude: 0,
        coins: 0, ravis: 0, partis: 0, streak: 0, bestStreak: 0, perfects: 0,
        stock: YARN.map(() => 3), order: 0, color: 0,
        knit: null, shelf: [], sel: null, drag: null,
        queue: [], next: 0, popups: [], results: null, buttons: [], hover: null, mamieT: 0
    };

    function reset() {
        api.reportStart(); // une partie commence : elle compte dès lors comme un essai officiel (jeux de porte)
        Object.assign(s, {
            phase: 'play', phaseT: 0, clock: 0, hour: 0, interlude: 0, coins: 0, ravis: 0, partis: 0, streak: 0, bestStreak: 0, perfects: 0,
            stock: YARN.map(() => 3), order: 0, color: 0, knit: null, shelf: [], sel: null, drag: null, queue: [], next: 0, popups: [], results: null
        });
    }
    const said = {};
    const popup = (str, x, y, col = '#ffd36e') => {
        if (said[str] != null && s.t - said[str] < 1.1) return;
        said[str] = s.t;
        s.popups.push({ str, x, y, col, t: 0 });
    };
    // défaire un tricot dont personne ne veut : Mamie récupère sa pelote
    function recycle(si) {
        const it = s.shelf[si];
        if (!it) return;
        s.shelf.splice(si, 1);
        s.stock[it.color] += 1;
        if (s.sel === si) s.sel = null;
        popup('Mamie défait le tricot : pelote récupérée', 150, 330, '#c9d4e6');
    }
    const onCrate = (x, y) => x < 100 && y > 355;

    // ---------------------------------------------------------------- tricot
    function startKnit(item) {
        if (s.knit || s.phase !== 'play') return;
        if (s.shelf.length >= SHELF) {
            popup('L’étagère est pleine !', 470, 250, '#ff8f8f');
            return;
        }
        if (s.stock[s.color] <= 0) {
            popup(`Plus de laine ${YARN[s.color].f}`, 170, 250, '#ff8f8f');
            return;
        }
        s.stock[s.color] -= 1;
        s.knit = { item, color: s.color, rows: 0, perfect: true, pos: 0, dir: 1, zone: newZone(), cool: 0, flash: 0 };
    }
    function newZone() {
        const w = [0.26, 0.22, 0.18][s.hour];
        const c = 0.18 + Math.random() * 0.64;
        return { a: c - w / 2, b: c + w / 2, p: w * 0.32 };
    }
    function stitch() {
        const k = s.knit;
        if (!k || k.cool > 0) return;
        const mid = (k.zone.a + k.zone.b) / 2;
        if (k.pos >= k.zone.a && k.pos <= k.zone.b) {
            const perfect = Math.abs(k.pos - mid) <= k.zone.p / 2;
            if (!perfect) k.perfect = false;
            k.rows += 1;
            k.flash = 1;
            popup(perfect ? 'Parfait !' : 'Bien', BAR.x + BAR.w * k.pos, BAR.y - 10, perfect ? '#7be0a3' : '#ffd36e');
            k.zone = newZone();
            if (k.rows >= ITEMS[k.item].rows) {
                s.shelf.push({ item: k.item, color: k.color, perfect: k.perfect });
                if (k.perfect) s.perfects += 1;
                s.knit = null;
            }
        } else {
            k.cool = 0.6;
            k.perfect = false;
            popup('Maille ratée', BAR.x + BAR.w * k.pos, BAR.y - 10, '#ff8f8f');
        }
    }

    // ---------------------------------------------------------------- service
    function give(si, ci) {
        const it = s.shelf[si];
        const c = s.queue.find((q) => q.slot === ci && q.state === 'wait');
        if (!it || !c) return;
        if (it.item === c.item && it.color === c.color) {
            const tip = Math.round(6 * (c.patience / c.max)) + (it.perfect ? 4 : 0);
            const pay = ITEMS[it.item].price + tip;
            s.coins += pay;
            s.ravis += 1;
            s.streak += 1;
            s.bestStreak = Math.max(s.bestStreak, s.streak);
            s.shelf.splice(si, 1);
            c.state = 'happy';
            c.t = 0;
            popup(`+${pay} sous`, SLOTS[ci], 200);
        } else {
            c.patience = Math.max(0.5, c.patience - 3);
            c.no = 0.8;
            popup('Pas celui-là !', SLOTS[ci], 200, '#ff8f8f');
        }
        s.sel = null;
    }
    function clientAt(x, y) {
        return s.queue.find((q) => q.state === 'wait' && Math.abs(x - SLOTS[q.slot]) < 38 && y > 180 && y < 410);
    }
    function shelfAt(x, y) {
        for (let i = 0; i < s.shelf.length; i++) if (Math.abs(x - SHELF_X[i]) < 16 && Math.abs(y - 312) < 20) return i;
        return -1;
    }

    function finish() {
        const score = s.coins * 5 + s.ravis * 15 + s.bestStreak * 20;
        const best = getBest(ID);
        const isRecord = api.reportScore(score) || false;
        const official = firstTryOfDay(ID, day, score);
        const total = s.ravis + s.partis;
        s.results = {
            title: 'Le marché ferme !',
            subtitle: `Couleur à la mode aujourd’hui : ${YARN[trend].name}`,
            score,
            stars: 1 + (s.ravis >= 18 ? 1 : 0) + (s.ravis >= 26 && s.partis <= 3 ? 1 : 0),
            grade: gradeFor(score, { S: 3600, A: 2700, B: 1800 }),
            rows: [
                ['Sous gagnés', `${s.coins}  ·  ${s.coins * 5}`],
                ['Clients ravis', `${s.ravis}${total ? ` / ${total}` : ''}  ·  + ${s.ravis * 15}`],
                ['Meilleure série', `${s.bestStreak}  ·  + ${s.bestStreak * 20}`],
                ['Tricots parfaits', `${s.perfects}`]
            ],
            best, isRecord, official,
            code: scoreCode(ID, day, score),
            buttons: [{ id: 'replay', label: 'Rejouer', primary: true }]
        };
        s.phase = 'results';
        s.phaseT = 0;
    }

    function update(dt) {
        s.t += dt;
        s.phaseT += dt;
        s.mamieT += dt;
        s.popups.forEach((p) => (p.t += dt));
        s.popups = s.popups.filter((p) => p.t < 1.1);
        if (s.phase !== 'play') return;
        if (s.interlude > 0) {
            s.interlude -= dt;
            return;
        }
        s.clock += dt;
        const hour = Math.min(HOURS - 1, Math.floor(s.clock / HOUR));
        if (hour !== s.hour) {
            s.hour = hour;
            s.interlude = 2.4;
            return;
        }
        if (s.clock >= HOUR * HOURS) {
            finish();
            return;
        }
        // arrivées
        while (s.next < plan.length && plan[s.next].at <= s.clock) {
            const p = plan[s.next];
            const free = [0, 1, 2].find((i) => !s.queue.some((q) => q.slot === i && q.state !== 'gone'));
            if (free == null) break;
            s.queue.push({ ...p, slot: free, max: p.patience, state: 'walk', x: W + 60, t: 0, no: 0 });
            s.next += 1;
        }
        s.queue.forEach((q) => {
            q.t += dt;
            q.no = Math.max(0, q.no - dt);
            const tx = SLOTS[q.slot];
            if (q.state === 'walk') {
                q.x -= 220 * dt;
                if (q.x <= tx) {
                    q.x = tx;
                    q.state = 'wait';
                }
            } else if (q.state === 'wait') {
                q.patience -= dt;
                if (q.patience <= 0) {
                    q.state = 'sad';
                    q.t = 0;
                    s.partis += 1;
                    s.streak = 0;
                    popup('Trop long…', tx, 200, '#ff8f8f');
                }
            } else if (q.state === 'happy' || q.state === 'sad') {
                if (q.t > 0.6) q.x += 200 * dt;
                if (q.x > W + 80) q.state = 'gone';
            }
        });
        s.queue = s.queue.filter((q) => q.state !== 'gone');
        // le tricot : l'aiguille fait des allers-retours, de plus en plus vite
        const k = s.knit;
        if (k) {
            k.cool = Math.max(0, k.cool - dt);
            k.flash = Math.max(0, k.flash - dt * 3);
            if (k.cool <= 0) {
                k.pos += k.dir * [0.85, 1.05, 1.25][s.hour] * dt;
                if (k.pos > 1) {
                    k.pos = 1;
                    k.dir = -1;
                } else if (k.pos < 0) {
                    k.pos = 0;
                    k.dir = 1;
                }
            }
        }
        // la commande de laine arrive
        if (s.order > 0) {
            s.order -= dt;
            if (s.order <= 0) {
                s.stock = s.stock.map((n) => n + 2);
                popup('La laine est arrivée !', 150, 250, '#7be0a3');
            }
        }
    }

    // ---------------------------------------------------------------- rendu
    function render(ctx) {
        pixelSmoothing(ctx);
        ctx.drawImage(BG, 0, 0, W, H);
        // guirlande qui scintille (pas de dégradé recalculé : de simples disques)
        for (let i = 0; i < 16; i++) {
            const x = (i + 0.5) * (W / 16);
            const y = 70 + Math.sin(((i + 0.5) / 16) * Math.PI * 3) * 14;
            const on = Math.sin(s.t * 3 + i * 1.7) > -0.3;
            circle(ctx, x, y, on ? 7 : 4, on ? ['rgba(255,90,80,0.35)', 'rgba(255,215,94,0.35)', 'rgba(127,247,255,0.35)'][i % 3] : 'rgba(0,0,0,0)');
            circle(ctx, x, y, 3.2, ['#ff5d5d', '#ffd75e', '#7ff7ff'][i % 3]);
        }
        // Mamie derrière sa table
        const mi = s.knit ? Math.floor(s.mamieT * 8) % 2 : 0;
        ctx.drawImage(MAMIE[mi], 225, 150, 170, 210);
        ctx.drawImage(TABLE, 80, 290, 470, 120);
        // pelotes
        BALLS.forEach(([x, y], i) => {
            if (i === s.color) {
                circle(ctx, x, y, 22, 'rgba(255,215,94,0.45)');
            }
            ctx.drawImage(YARNS[i], x - 20, y - 20, 40, 40);
            roundRect(ctx, x + 8, y + 8, 18, 15, 7);
            ctx.fillStyle = s.stock[i] > 0 ? 'rgba(10,14,34,0.75)' : '#c0392b';
            ctx.fill();
            text(ctx, String(s.stock[i]), x + 17, y + 20, { size: 11, weight: 800, align: 'center' });
        });
        // les trois modèles, sur le devant de la nappe
        MODELS.forEach(([x, y], i) => {
            roundRect(ctx, x - 26, y - 26, 52, 52, 14);
            ctx.fillStyle = s.knit && s.knit.item === i ? 'rgba(255,215,94,0.9)' : 'rgba(255,253,246,0.92)';
            ctx.fill();
            ctx.drawImage(ITEM[`${ITEMS[i].id}:${YARN[s.color].id}`], x - 22, y - 24, 44, 44);
            text(ctx, ITEMS[i].name, x, y + 40, { size: 11, weight: 700, align: 'center', color: '#2b2233' });
        });
        text(ctx, '6', MODELS[0][0] - 20, MODELS[0][1] - 14, { size: 10, weight: 800, color: '#8a7a6a' });
        text(ctx, '7', MODELS[1][0] - 20, MODELS[1][1] - 14, { size: 10, weight: 800, color: '#8a7a6a' });
        text(ctx, '8', MODELS[2][0] - 20, MODELS[2][1] - 14, { size: 10, weight: 800, color: '#8a7a6a' });
        // étagère des tricots finis
        for (let i = 0; i < SHELF; i++) {
            roundRect(ctx, SHELF_X[i] - 15, 296, 30, 32, 8);
            ctx.fillStyle = 'rgba(80,50,30,0.25)';
            ctx.fill();
        }
        s.shelf.forEach((it, i) => {
            if (s.drag && s.drag.si === i) return;
            const x = SHELF_X[i];
            if (s.sel === i) circle(ctx, x, 312, 20, 'rgba(255,215,94,0.55)');
            if (it.perfect) circle(ctx, x, 312, 16 + Math.sin(s.t * 5) * 1.5, 'rgba(255,255,255,0.35)');
            ctx.drawImage(ITEM[`${ITEMS[it.item].id}:${YARN[it.color].id}`], x - 16, 296, 32, 32);
        });
        // caisse de laine
        ctx.drawImage(CRATE, 14, 360, 80, 64);
        text(ctx, s.sel != null || s.drag ? 'défaire ici' : s.order > 0 ? `arrive dans ${Math.ceil(s.order)} s` : 'Laine · 20 sous', 54, 440, { size: 11, weight: 700, align: 'center', color: s.sel != null || s.drag ? '#8b3fd0' : '#2b2233' });
        // la barre de tricot
        const k = s.knit;
        if (k) {
            roundRect(ctx, BAR.x - 8, BAR.y - 26, BAR.w + 16, BAR.h + 40, 12);
            ctx.fillStyle = 'rgba(10,14,34,0.72)';
            ctx.fill();
            text(ctx, `${ITEMS[k.item].name} ${YARN[k.color][ITEMS[k.item].g]} · rang ${k.rows + 1} / ${ITEMS[k.item].rows}`, BAR.x + BAR.w / 2, BAR.y - 9, { size: 12, weight: 700, align: 'center' });
            roundRect(ctx, BAR.x, BAR.y, BAR.w, BAR.h, 9);
            ctx.fillStyle = k.cool > 0 ? '#5a3a4a' : '#2a3150';
            ctx.fill();
            ctx.fillStyle = '#2bb673';
            ctx.fillRect(BAR.x + BAR.w * k.zone.a, BAR.y + 2, BAR.w * (k.zone.b - k.zone.a), BAR.h - 4);
            const mid = (k.zone.a + k.zone.b) / 2;
            ctx.fillStyle = '#9ff0c0';
            ctx.fillRect(BAR.x + BAR.w * (mid - k.zone.p / 2), BAR.y + 2, BAR.w * k.zone.p, BAR.h - 4);
            const nx = BAR.x + BAR.w * k.pos;
            ctx.fillStyle = '#ffd36e';
            ctx.fillRect(nx - 2, BAR.y - 4, 4, BAR.h + 8);
            if (k.flash > 0) {
                ctx.globalAlpha = k.flash * 0.5;
                roundRect(ctx, BAR.x, BAR.y, BAR.w, BAR.h, 9);
                ctx.fillStyle = '#ffffff';
                ctx.fill();
                ctx.globalAlpha = 1;
            }
        }
        // clients
        s.queue.forEach((q) => {
            const happy = q.state === 'happy';
            const img = CLIENTS[q.look][happy ? 1 : 0];
            const bob = happy ? Math.abs(Math.sin(q.t * 10)) * 10 : q.state === 'walk' ? Math.abs(Math.sin(q.t * 9)) * 3 : 0;
            const shake = q.no > 0 ? Math.sin(q.t * 40) * 4 : 0;
            ctx.drawImage(img, q.x - 52 + shake, 248 - bob, 104, 148);
            if (q.state === 'wait') {
                const bx = q.x;
                const by = 196;
                roundRect(ctx, bx - 30, by - 30, 60, 52, 14);
                ctx.fillStyle = '#fffdf6';
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(bx - 6, by + 22);
                ctx.lineTo(bx + 4, by + 34);
                ctx.lineTo(bx + 8, by + 22);
                ctx.fill();
                ctx.drawImage(ITEM[`${ITEMS[q.item].id}:${YARN[q.color].id}`], bx - 22, by - 28, 44, 44);
                // patience : un anneau qui se vide
                const r = q.patience / q.max;
                ctx.strokeStyle = r > 0.5 ? '#2bb673' : r > 0.25 ? '#ffb43a' : '#ff5d5d';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.arc(bx + 26, by - 26, 9, -Math.PI / 2, -Math.PI / 2 + TAU * r);
                ctx.stroke();
            } else if (q.state === 'sad') {
                text(ctx, '…', q.x, 205, { size: 22, weight: 800, align: 'center', color: '#2b2233' });
            }
        });
        // tricot qu'on glisse
        if (s.drag) {
            const it = s.shelf[s.drag.si];
            if (it) ctx.drawImage(ITEM[`${ITEMS[it.item].id}:${YARN[it.color].id}`], s.drag.x - 20, s.drag.y - 20, 40, 40);
        }
        s.popups.forEach((p) => {
            ctx.globalAlpha = 1 - p.t / 1.1;
            text(ctx, p.str, p.x, p.y - p.t * 30, { size: 17, weight: 800, font: DISPLAY, color: p.col, align: 'center', shadow: true });
        });
        ctx.globalAlpha = 1;
        // tableau de bord
        const left = Math.max(0, HOUR * HOURS - s.clock);
        const inHour = HOUR - (s.clock % HOUR);
        hudPill(ctx, 16, 12, 'Sous', s.coins);
        hudPill(ctx, 150, 12, 'Ravis', s.ravis);
        hudPill(ctx, W - 16, 12, `Heure ${s.hour + 1} / ${HOURS}`, `${Math.ceil(s.phase === 'play' ? inHour : left)} s`, 'right');
        if (s.streak >= 3) text(ctx, `Série × ${s.streak}`, 280, 36, { size: 15, weight: 800, font: DISPLAY, color: '#ffd36e', shadow: true });
        if (s.phase === 'play' && s.interlude > 0) {
            roundRect(ctx, W / 2 - 170, 150, 340, 70, 18);
            ctx.fillStyle = 'rgba(10,14,34,0.82)';
            ctx.fill();
            text(ctx, `Heure ${s.hour + 1} : il y a plus de monde !`, W / 2, 192, { size: 20, weight: 800, font: DISPLAY, align: 'center' });
        }

        if (s.phase === 'ready') {
            drawOverlay(ctx, W, H, 'Le stand du marché', [
                'Pas de chalet pour Mamie : elle vend ses tricots sur une table.',
                '1. Choisis une pelote  ·  2. Choisis un modèle : Mamie tricote.',
                'Tape (clic ou Espace) quand l’aiguille passe dans le vert.',
                '3. Donne le tricot au bon client (clic ou glisser).',
                { text: 'Personne n’en veut ? Glisse-le sur la caisse : Mamie le défait.', size: 14, color: 'rgba(255,255,255,0.7)' },
                { text: 'Touches 1 à 5 : pelotes  ·  6, 7, 8 : modèles', size: 14, color: 'rgba(255,255,255,0.7)' },
                { text: 'Clic ou Espace pour ouvrir le stand', weight: 700, color: '#ffd36e' }
            ], 600);
        } else if (s.phase === 'results' && s.results) {
            s.buttons = drawResults(ctx, W, H, s.results, s.phaseT, s.hover);
        }
    }

    function orderYarn() {
        if (s.order > 0 || s.coins < 20) {
            if (s.coins < 20 && s.order <= 0) popup('Il faut 20 sous', 60, 340, '#ff8f8f');
            return;
        }
        s.coins -= 20;
        s.order = 6;
    }

    const game = {
        canPause: () => s.phase === 'play',
        update,
        render,
        keyDown(code) {
            if ((code === 'Space' || code === 'Enter') && (s.phase === 'ready' || (s.phase === 'results' && s.phaseT > 1))) {
                reset();
                return;
            }
            if (s.phase !== 'play') return;
            const d = code.startsWith('Digit') ? Number(code.slice(5)) : code.startsWith('Numpad') ? Number(code.slice(6)) : 0;
            if (d >= 1 && d <= 5) s.color = d - 1;
            else if (d >= 6 && d <= 8) startKnit(d - 6);
            else if (code === 'Space') stitch();
        },
        pointerDown(x, y) {
            if (s.phase === 'ready') {
                reset();
                return;
            }
            if (s.phase === 'results') {
                const b = hitButton(s.buttons, x, y);
                if (b && b.id === 'replay' && s.phaseT > 0.8) reset();
                return;
            }
            if (s.phase !== 'play' || s.interlude > 0) return;
            const ball = BALLS.findIndex(([bx, by]) => Math.hypot(x - bx, y - by) < 22);
            if (ball >= 0) {
                s.color = ball;
                return;
            }
            const model = MODELS.findIndex(([mx, my]) => Math.abs(x - mx) < 28 && Math.abs(y - my) < 28);
            if (model >= 0) {
                startKnit(model);
                return;
            }
            if (onCrate(x, y)) {
                if (s.sel != null) recycle(s.sel);
                else orderYarn();
                return;
            }
            const si = shelfAt(x, y);
            if (si >= 0) {
                s.sel = si;
                s.drag = { si, x, y, moved: false };
                return;
            }
            const c = clientAt(x, y);
            if (c && s.sel != null) {
                give(s.sel, c.slot);
                return;
            }
            // ailleurs : une maille (pratique au doigt)
            if (s.knit) stitch();
        },
        pointerMove(x, y) {
            if (s.phase === 'results') {
                const b = hitButton(s.buttons, x, y);
                s.hover = b ? b.id : null;
                return;
            }
            if (s.drag) {
                s.drag.x = x;
                s.drag.y = y;
                s.drag.moved = true;
            }
        },
        pointerUp(x, y) {
            if (!s.drag) return;
            const d = s.drag;
            s.drag = null;
            if (!d.moved) return;
            const c = clientAt(x, y);
            if (c) give(d.si, c.slot);
            else if (onCrate(x, y)) recycle(d.si);
        }
    };

    if (__TEST_MODE__) {
        // console : window.stand.bot() tient le stand tout seul (tricote pour le premier client, sert)
        let botOn = false;
        const orig = game.update;
        game.update = (dt) => {
            if (botOn && s.phase === 'play' && s.interlude <= 0) {
                const waiting = s.queue.filter((q) => q.state === 'wait').sort((a, b) => a.patience - b.patience);
                // servir si un tricot correspond
                for (const q of waiting) {
                    const si = s.shelf.findIndex((it) => it.item === q.item && it.color === q.color);
                    if (si >= 0) {
                        give(si, q.slot);
                        break;
                    }
                }
                if (s.shelf.length >= SHELF) {
                    const useless = s.shelf.findIndex((it) => !waiting.some((q) => q.item === it.item && q.color === it.color));
                    if (useless >= 0) recycle(useless);
                }
                if (!s.knit) {
                    const want = waiting.find((q) => !s.shelf.some((it) => it.item === q.item && it.color === q.color));
                    if (want && s.stock[want.color] > 0) {
                        s.color = want.color;
                        startKnit(want.item);
                    } else if (s.stock.some((n) => n === 0)) orderYarn();
                } else {
                    const kk = s.knit;
                    const mid = (kk.zone.a + kk.zone.b) / 2;
                    if (Math.abs(kk.pos - mid) < kk.zone.p * 0.4) stitch();
                }
            }
            orig(dt);
        };
        window.stand = { s, plan, game, start: reset, finish, bot: (on = true) => { botOn = on; if (on && s.phase !== 'play') reset(); } };
    }
    return game;
}

export default function StandGame({ onScore, onStart, now }) {
    const [start] = useState(() => now || new Date());
    const nowRef = useRef(start);
    const create = useCallback((api) => createStand(api, { now: nowRef.current }), []);
    return <GameCanvas pausable fixedStep create={create} onScore={onScore} onStart={onStart} label="Le stand du marché" />;
}
