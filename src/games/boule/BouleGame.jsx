import { useCallback, useRef, useState } from 'react';
import GameCanvas from '../GameCanvas';
import { DISPLAY, TAU, circle, drawOverlay, hudPill, roundRect, text } from '../draw';
import { getBest } from '../scores';
import { dailyRng, scoreCode } from '../../december/seed';
import { drawResults, gradeFor, hitButton } from '../../december/results';
import { firstTryOfDay } from '../../december/quest';
import { CELL, GW, WH, WW, cellAt, makeWorld } from './world';
import { makeTrail, paintBall, paintFlocon, paintObjects, paintWorld } from './art';
import { lookFromUrl, pixelSmoothing, setLook } from '../crayon/sprites';

/* global __TEST_MODE__ */

// Mission du 1er décembre · « La grande boule » (Le Réveillon de Mamie, jour du tirage).
// Vue de dessus : Flocon pousse une boule de neige dans le village jusqu'à la place.
// Elle grossit sur la neige fraîche (moins sur les rues tassées, pas du tout sur la glace),
// emporte les objets assez petits pour elle et perd de la neige si elle cogne trop fort.
// Le village (rues, maisons, objets) est celui du jour : le même pour tout le monde.
// Score = diamètre × 10 (× 0,5 si elle n'arrive pas sur la place) + objets + 10 par seconde d'avance.

const ID = 'boule';
const TIME = 180;
const R0 = 16;
const RMAX = 150;

function createBoule(api, props) {
    const W = api.width;
    const H = api.height;
    const { day, rng } = dailyRng(ID, props.now);
    const world = makeWorld(rng);
    setLook(lookFromUrl('crayon'));
    const map = paintWorld(world);
    const ms = map.width / WW;
    const trail = makeTrail();
    const tctx = trail.getContext('2d');
    const OBJ = paintObjects();
    const BALL = paintBall();
    const FLO = paintFlocon();

    const s = {
        phase: 'ready', phaseT: 0, t: 0, time: TIME,
        x: world.start.x, y: world.start.y, vx: 0, vy: 0, r: R0, roll: 0, dir: 1, face: 1, stampX: 0, stampY: 0,
        stuck: [], objPts: 0, chocs: 0, arrived: false,
        cam: { x: world.start.x, y: world.start.y, z: 1.1 },
        keys: new Set(), pointer: null, parts: [], popups: [], hint: 0,
        results: null, buttons: [], hover: null
    };
    let objects = world.objects.map((o) => ({ ...o }));
    let snow = world.snow.slice();

    function reset() {
        Object.assign(s, {
            phase: 'play', phaseT: 0, time: TIME, x: world.start.x, y: world.start.y, vx: 0, vy: 0, r: R0, roll: 0,
            stuck: [], objPts: 0, chocs: 0, arrived: false, parts: [], popups: [], results: null
        });
        s.cam = { x: world.start.x, y: world.start.y, z: 1.1 };
        objects = world.objects.map((o) => ({ ...o }));
        snow = world.snow.slice();
        tctx.clearRect(0, 0, trail.width, trail.height);
    }

    const popup = (str, col = '#ffd36e') => s.popups.push({ str, col, t: 0, x: s.x, y: s.y - s.r - 20 });

    // ---------------------------------------------------------------- physique
    function collideRect(b) {
        const nx = Math.max(b.x, Math.min(s.x, b.x + b.w));
        const ny = Math.max(b.y, Math.min(s.y, b.y + b.h));
        const dx = s.x - nx;
        const dy = s.y - ny;
        const d = Math.hypot(dx, dy);
        if (d >= s.r || d === 0) return;
        const ux = dx / d;
        const uy = dy / d;
        bounce(ux, uy, s.r - d);
    }
    function collideCircle(cx, cy, cr) {
        const dx = s.x - cx;
        const dy = s.y - cy;
        const d = Math.hypot(dx, dy);
        if (d >= s.r + cr || d === 0) return false;
        bounce(dx / d, dy / d, s.r + cr - d);
        return true;
    }
    function bounce(ux, uy, pen) {
        s.x += ux * pen;
        s.y += uy * pen;
        const vn = s.vx * ux + s.vy * uy;
        if (vn >= 0) return;
        s.vx -= 1.35 * vn * ux;
        s.vy -= 1.35 * vn * uy;
        const impact = -vn;
        if (impact > 150 && s.r > 24) {
            const loss = Math.min(0.1, (impact - 150) / 1800);
            s.r *= 1 - loss;
            s.chocs += 1;
            popup('Aïe !', '#ff8f8f');
            for (let i = 0; i < 10; i++) {
                const a = Math.random() * TAU;
                s.parts.push({ x: s.x - ux * s.r, y: s.y - uy * s.r, vx: Math.cos(a) * 120 + ux * 60, vy: Math.sin(a) * 120 + uy * 60, t: 0, r: 2 + Math.random() * 4 });
            }
        }
    }

    function finish(arrived) {
        s.arrived = arrived;
        const diam = Math.round(s.r * 2);
        const diamPts = Math.round(diam * 10 * (arrived ? 1 : 0.5));
        const timePts = arrived ? Math.round(s.time) * 10 : 0;
        const score = diamPts + s.objPts + timePts;
        const best = getBest(ID);
        const isRecord = api.reportScore(score) || false;
        const official = firstTryOfDay(ID, day, score);
        const big = s.stuck.reduce((m, o) => (o.pts > m.pts ? o : m), { pts: 0, kind: '' });
        s.results = {
            title: arrived ? 'La boule est sur la place !' : 'Le temps est écoulé…',
            subtitle: arrived ? `Village du ${day.split('-').reverse().slice(0, 2).join('/')}` : 'Elle n’est pas arrivée : son diamètre compte à moitié',
            score,
            stars: 1 + (diam >= 150 ? 1 : 0) + (arrived && diam >= 220 ? 1 : 0),
            grade: gradeFor(score, { S: 4800, A: 3600, B: 2400 }),
            rows: [
                ['Diamètre', `${diam} cm  ·  ${diamPts}`],
                ['Objets collés', `${s.stuck.length}  ·  + ${s.objPts}${big.pts ? `  (le plus gros : ${big.label})` : ''}`],
                ['Arrivée sur la place', arrived ? `${Math.round(s.time)} s d’avance  ·  + ${timePts}` : 'non'],
                ['Chocs contre les murs', `${s.chocs}`]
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
        s.popups.forEach((p) => (p.t += dt));
        s.popups = s.popups.filter((p) => p.t < 1.2);
        s.parts.forEach((p) => {
            p.t += dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= 0.92;
            p.vy *= 0.92;
        });
        s.parts = s.parts.filter((p) => p.t < 0.7);
        if (s.phase === 'arrive' && s.phaseT > 1.6) finish(true);
        if (s.phase !== 'play') return;

        s.time -= dt;
        if (s.time <= 0) {
            s.time = 0;
            finish(false);
            return;
        }
        // direction voulue : clavier, ou doigt / souris maintenus
        let ix = 0;
        let iy = 0;
        const k = s.keys;
        if (k.has('ArrowLeft') || k.has('KeyA') || k.has('KeyQ')) ix -= 1;
        if (k.has('ArrowRight') || k.has('KeyD')) ix += 1;
        if (k.has('ArrowUp') || k.has('KeyW') || k.has('KeyZ')) iy -= 1;
        if (k.has('ArrowDown') || k.has('KeyS')) iy += 1;
        if (s.pointer) {
            const wx = s.cam.x + (s.pointer.x - W / 2) / s.cam.z;
            const wy = s.cam.y + (s.pointer.y - H / 2) / s.cam.z;
            const dx = wx - s.x;
            const dy = wy - s.y;
            const d = Math.hypot(dx, dy);
            if (d > s.r * 0.6) {
                ix = dx / d;
                iy = dy / d;
            }
        }
        const il = Math.hypot(ix, iy);
        const cell = cellAt(s.x, s.y);
        const onIce = world.ice.some((p) => Math.hypot(s.x - p.x, s.y - p.y) < p.r * 0.85);
        if (il > 0) {
            const acc = (560 / (1 + s.r / 55)) * (onIce ? 0.35 : 1);
            s.vx += (ix / il) * acc * dt;
            s.vy += (iy / il) * acc * dt;
        }
        const fr = Math.exp(-(onIce ? 0.25 : 1.15) * dt);
        s.vx *= fr;
        s.vy *= fr;
        const sp = Math.hypot(s.vx, s.vy);
        const vmax = 300;
        if (sp > vmax) {
            s.vx *= vmax / sp;
            s.vy *= vmax / sp;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.roll += (sp * dt) / s.r;
        if (Math.abs(s.vx) > 8) s.face = s.vx > 0 ? 1 : -1;

        // la boule grossit sur la neige, et la neige s'en va
        if (cell >= 0 && sp > 15) {
            const sn = snow[cell];
            if (sn > 0.01) {
                s.r = Math.min(RMAX, s.r + (0.034 * sn * sp * dt) / Math.pow(s.r, 0.6));
                snow[cell] = Math.max(0, sn - 0.5 * dt * (sp / 200) * (s.r / CELL));
                // et les cases voisines sous la boule
                const reach = Math.ceil(s.r / CELL);
                const ci = cell % GW;
                const cj = Math.floor(cell / GW);
                for (let dj = -reach; dj <= reach; dj++) {
                    for (let di = -reach; di <= reach; di++) {
                        if (!di && !dj) continue;
                        const ni = ci + di;
                        const nj = cj + dj;
                        if (ni < 0 || nj < 0 || ni >= GW || nj * CELL >= WH) continue;
                        const ccx = (ni + 0.5) * CELL;
                        const ccy = (nj + 0.5) * CELL;
                        if ((ccx - s.x) ** 2 + (ccy - s.y) ** 2 > s.r * s.r) continue;
                        snow[nj * GW + ni] = Math.max(0, snow[nj * GW + ni] - 0.25 * dt * (sp / 200));
                    }
                }
                // une empreinte tous les quelques pas (et non à chaque image : sinon le sillage sature)
                if (Math.hypot(s.x - s.stampX, s.y - s.stampY) > Math.max(6, s.r * 0.35)) {
                    s.stampX = s.x;
                    s.stampY = s.y;
                    tctx.fillStyle = `rgba(160,176,212,${0.05 + 0.06 * sn})`;
                    tctx.beginPath();
                    tctx.arc(s.x / 2, s.y / 2, (s.r * 0.75) / 2, 0, TAU);
                    tctx.fill();
                }
            }
        }

        // bords du village, maisons, sapins
        s.x = Math.max(s.r, Math.min(WW - s.r, s.x));
        s.y = Math.max(s.r, Math.min(WH - s.r, s.y));
        world.houses.forEach(collideRect);
        world.trees.forEach((t) => collideCircle(t.x, t.y, t.r * 0.7));
        // objets : on les emporte s'ils sont assez petits, sinon ils bloquent
        for (const o of objects) {
            if (o.stuck) continue;
            const d = Math.hypot(o.x - s.x, o.y - s.y);
            if (d > s.r + o.size * 0.6) continue;
            if (s.r >= o.need) {
                o.stuck = true;
                s.objPts += o.pts;
                s.r = Math.min(RMAX, s.r + o.size * 0.05);
                s.stuck.push({ kind: o.kind, pts: o.pts, label: o.label || o.kind, a: Math.random() * TAU, b: Math.random() * 2 - 1, size: o.size });
                popup(`+${o.pts}`);
            } else if (collideCircle(o.x, o.y, o.size * 0.6) && s.hint <= 0) {
                popup('Trop gros pour l’instant', '#c9d4e6');
                s.hint = 2.5;
            }
        }
        s.hint -= dt;

        // arrivée sur la place
        if (Math.hypot(s.x - world.square.x, s.y - world.square.y) < world.square.r - s.r * 0.3) {
            s.phase = 'arrive';
            s.phaseT = 0;
            popup('Sur la place !', '#7be0a3');
        }

        // caméra : recule quand la boule grossit, regarde un peu devant
        const zt = Math.max(0.6, Math.min(1.1, 1.18 - s.r * 0.0042));
        s.cam.z += (zt - s.cam.z) * Math.min(1, dt * 1.5);
        const tx = s.x + s.vx * 0.3;
        const ty = s.y + s.vy * 0.3;
        s.cam.x += (tx - s.cam.x) * Math.min(1, dt * 4);
        s.cam.y += (ty - s.cam.y) * Math.min(1, dt * 4);
        const hw = W / 2 / s.cam.z;
        const hh = H / 2 / s.cam.z;
        s.cam.x = Math.max(hw, Math.min(WW - hw, s.cam.x));
        s.cam.y = Math.max(hh, Math.min(WH - hh, s.cam.y));
    }

    // ---------------------------------------------------------------- rendu
    function drawBall(ctx) {
        const r = s.r;
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = '#2a2f5a';
        ctx.beginPath();
        ctx.ellipse(s.x + r * 0.25, s.y + r * 0.3, r * 1.02, r * 0.9, 0, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.drawImage(BALL, s.x - r * 1.1, s.y - r * 1.1, r * 2.2, r * 2.2);
        // objets collés : ils tournent avec la boule (face visible seulement)
        const sp = Math.hypot(s.vx, s.vy);
        const ux = sp > 1 ? s.vx / sp : s.face;
        const uy = sp > 1 ? s.vy / sp : 0;
        s.stuck.forEach((o) => {
            const ph = o.a + s.roll;
            const front = Math.cos(ph);
            if (front < 0) return;
            const along = Math.sin(ph) * r * 0.78;
            const across = o.b * r * 0.55;
            const px = s.x + ux * along - uy * across;
            const py = s.y + uy * along + ux * across;
            const img = OBJ[o.kind];
            const sz = o.size * 1.6 * (0.6 + 0.4 * front);
            ctx.globalAlpha = 0.55 + 0.45 * front;
            ctx.drawImage(img, px - sz / 2, py - sz / 2, sz, sz);
        });
        ctx.globalAlpha = 1;
    }

    function render(ctx) {
        const z = s.cam.z;
        const vw = W / z;
        const vh = H / z;
        const vx = s.cam.x - vw / 2;
        const vy = s.cam.y - vh / 2;
        ctx.fillStyle = '#eef2fa';
        ctx.fillRect(0, 0, W, H);
        pixelSmoothing(ctx);
        ctx.save();
        ctx.scale(z, z);
        ctx.translate(-vx, -vy);
        ctx.drawImage(map, vx * ms, vy * ms, vw * ms, vh * ms, vx, vy, vw, vh);
        ctx.drawImage(trail, vx / 2, vy / 2, vw / 2, vh / 2, vx, vy, vw, vh);
        for (const o of objects) {
            if (o.stuck || o.x < vx - 80 || o.x > vx + vw + 80 || o.y < vy - 80 || o.y > vy + vh + 80) continue;
            const img = OBJ[o.kind];
            const sz = img.lw;
            ctx.save();
            ctx.translate(o.x, o.y);
            ctx.rotate(o.rot);
            ctx.drawImage(img, -sz / 2, -sz / 2, sz, sz);
            ctx.restore();
            if (s.r < o.need && s.phase === 'play' && Math.hypot(o.x - s.x, o.y - s.y) < 260) {
                ctx.globalAlpha = 0.5;
                ctx.strokeStyle = '#ff8f8f';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(o.x, o.y, o.size * 0.9, 0, TAU);
                ctx.stroke();
                ctx.globalAlpha = 1;
            }
        }
        // Flocon pousse derrière la boule
        const sp = Math.hypot(s.vx, s.vy);
        const ux = sp > 4 ? s.vx / sp : s.face;
        const uy = sp > 4 ? s.vy / sp : 0;
        const fx = s.x - ux * (s.r + 16);
        const fy = s.y - uy * (s.r + 16) + 6;
        const frame = FLO[Math.floor(s.t * (sp > 20 ? 7 : 1.5)) % 2];
        const fs = 0.42;
        const behindBall = uy > 0.3;
        if (behindBall) {
            ctx.save();
            ctx.translate(fx, fy);
            ctx.scale(s.face * fs, fs);
            ctx.drawImage(frame, -60, -150, 120, 170);
            ctx.restore();
        }
        drawBall(ctx);
        if (!behindBall) {
            ctx.save();
            ctx.translate(fx, fy);
            ctx.scale(s.face * fs, fs);
            ctx.drawImage(frame, -60, -150, 120, 170);
            ctx.restore();
        }
        s.parts.forEach((p) => {
            ctx.globalAlpha = 1 - p.t / 0.7;
            circle(ctx, p.x, p.y, p.r, '#ffffff');
        });
        ctx.globalAlpha = 1;
        s.popups.forEach((p) => {
            ctx.globalAlpha = 1 - p.t / 1.2;
            text(ctx, p.str, p.x, p.y - p.t * 40, { size: 20 / z, weight: 800, font: DISPLAY, color: p.col, align: 'center', shadow: true });
        });
        ctx.globalAlpha = 1;
        ctx.restore();

        // flèche vers la place quand elle est hors de l'écran
        const sx = (world.square.x - vx) * z;
        const sy = (world.square.y - vy) * z;
        if (s.phase === 'play' && (sx < 0 || sx > W || sy < 0 || sy > H)) {
            const a = Math.atan2(sy - H / 2, sx - W / 2);
            const ax = W / 2 + Math.cos(a) * (W / 2 - 46);
            const ay = Math.max(70, Math.min(H - 40, H / 2 + Math.sin(a) * (H / 2 - 40)));
            ctx.save();
            ctx.translate(ax, ay);
            ctx.rotate(a);
            ctx.fillStyle = 'rgba(10,14,34,0.6)';
            ctx.beginPath();
            ctx.arc(0, 0, 22, 0, TAU);
            ctx.fill();
            ctx.fillStyle = '#ffd36e';
            ctx.beginPath();
            ctx.moveTo(14, 0);
            ctx.lineTo(-8, -9);
            ctx.lineTo(-8, 9);
            ctx.fill();
            ctx.restore();
            const dist = Math.round(Math.hypot(world.square.x - s.x, world.square.y - s.y) / 10);
            text(ctx, `place · ${dist} m`, ax, ay + 38, { size: 12, weight: 700, align: 'center', color: '#2b2233' });
        }

        // tableau de bord
        const m = Math.floor(s.time / 60);
        const sec = String(Math.floor(s.time % 60)).padStart(2, '0');
        hudPill(ctx, 16, 12, 'Temps', `${m}:${sec}`);
        hudPill(ctx, W / 2 - 80, 12, 'Diamètre', `${Math.round(s.r * 2)} cm`);
        hudPill(ctx, W - 16, 12, 'Objets', `${s.stuck.length} · ${s.objPts}`, 'right');
        if (s.time < 20 && s.phase === 'play') {
            roundRect(ctx, 16, 52, 150, 6, 3);
            ctx.fillStyle = '#ff5d5d';
            ctx.fill();
        }

        if (s.phase === 'ready') {
            drawOverlay(ctx, W, H, 'La grande boule', [
                'Le jour du tirage, la tradition veut que les enfants',
                'roulent la plus grosse boule de neige jusqu’à la place.',
                'Elle grossit sur la neige fraîche et emporte ce qui est assez petit.',
                'Gare aux murs : un choc trop fort et elle perd de la neige !',
                { text: 'Flèches ou ZQSD, ou maintiens le doigt / la souris pour la diriger', size: 14, color: 'rgba(255,255,255,0.7)' },
                { text: 'Clic ou Espace pour commencer', weight: 700, color: '#ffd36e' }
            ], 580);
        } else if (s.phase === 'results' && s.results) {
            s.buttons = drawResults(ctx, W, H, s.results, s.phaseT, s.hover);
        }
    }

    const begin = () => {
        api.reportStart(); // une partie commence : elle compte dès lors comme un essai officiel (jeux de porte)
        reset();
    };
    const game = {
        canPause: () => s.phase === 'play',
        update,
        render,
        blur() {
            s.keys.clear();
            s.pointer = null;
        },
        keyDown(code) {
            if ((code === 'Space' || code === 'Enter') && (s.phase === 'ready' || (s.phase === 'results' && s.phaseT > 1))) {
                begin();
                return;
            }
            s.keys.add(code);
        },
        keyUp(code) {
            s.keys.delete(code);
        },
        pointerDown(x, y) {
            if (s.phase === 'ready') {
                begin();
                return;
            }
            if (s.phase === 'results') {
                const b = hitButton(s.buttons, x, y);
                if (b && b.id === 'replay' && s.phaseT > 0.8) begin();
                return;
            }
            s.pointer = { x, y };
        },
        pointerMove(x, y) {
            if (s.phase === 'results') {
                const b = hitButton(s.buttons, x, y);
                s.hover = b ? b.id : null;
                return;
            }
            if (s.pointer) s.pointer = { x, y };
        },
        pointerUp() {
            s.pointer = null;
        }
    };

    if (__TEST_MODE__) {
        // console : window.boule.bot() conduit la boule toute seule (neige d'abord, puis la place)
        let botOn = false;
        let stuckT = 0;
        let detour = 0;
        let detourA = 0;
        const origUpdate = game.update;
        game.update = (dt) => {
            if (botOn && s.phase === 'play') {
                stuckT = Math.hypot(s.vx, s.vy) < 40 ? stuckT + dt : 0;
                if (stuckT > 0.8) {
                    detour = 1.4;
                    detourA = Math.random() * TAU;
                    stuckT = 0;
                }
                const sq = world.square;
                const goPlace = s.time < 55 || s.r > 115;
                let tx = sq.x;
                let ty = sq.y;
                if (!goPlace) {
                    // l'objet emportable le plus proche, sinon la neige la plus fraîche devant
                    let best = null;
                    let bd = 1e9;
                    for (const o of objects) {
                        if (o.stuck || o.need > s.r) continue;
                        const d = Math.hypot(o.x - s.x, o.y - s.y);
                        if (d < bd) {
                            bd = d;
                            best = o;
                        }
                    }
                    if (best && bd < 500) {
                        tx = best.x;
                        ty = best.y;
                    } else {
                        tx = s.x + 300;
                        ty = s.y + Math.sin(s.t * 0.7) * 300;
                    }
                }
                if (detour > 0) {
                    detour -= dt;
                    tx = s.x + Math.cos(detourA) * 300;
                    ty = s.y + Math.sin(detourA) * 300;
                }
                const sxp = W / 2 + (tx - s.cam.x) * s.cam.z;
                const syp = H / 2 + (ty - s.cam.y) * s.cam.z;
                s.pointer = { x: sxp, y: syp };
            }
            origUpdate(dt);
        };
        window.boule = {
            s,
            world,
            start: begin,
            bot: (on = true) => {
                botOn = on;
                if (on && s.phase !== 'play') begin();
            },
            finish,
            game
        };
    }
    return game;
}

export default function BouleGame({ onScore, onStart, now }) {
    const [start] = useState(() => now || new Date());
    const nowRef = useRef(start);
    const create = useCallback((api) => createBoule(api, { now: nowRef.current }), []);
    return <GameCanvas pausable fixedStep create={create} onScore={onScore} onStart={onStart} label="La grande boule" />;
}
