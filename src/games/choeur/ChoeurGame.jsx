import { useCallback, useRef, useState } from 'react';
import GameCanvas from '../GameCanvas';
import { DISPLAY, TAU, circle, drawOverlay, hudPill, roundRect, text } from '../draw';
import { getBest } from '../scores';
import { dailyRng, scoreCode } from '../../december/seed';
import { drawResults, gradeFor, hitButton } from '../../december/results';
import { firstTryOfDay } from '../../december/quest';
import { EDITION1, PAPI, buildChart } from './songs';
import { createAudio } from './audio';
import { lookFromUrl, pixelSmoothing, setLook } from '../crayon/sprites';
import { LANE_COL, LANE_NAME, paintCave, paintLantern, paintNotes, paintRehearsal, paintSingers, paintYeti } from './art';

/* global __TEST_MODE__ */

// Missions du 3 et du 23 décembre · « Le chœur du réveillon » et « L'air de Papi » (Le Réveillon de Mamie).
// Un seul jeu, deux missions (deux classements : leurs scores ne se comparent pas).
// Jeu de rythme : les notes glissent vers les choristes, on chante (on tape) quand elles arrivent sur la ligne.
// Trois couloirs : sopranos (↑, J, 1), altos (→, K, 2), basses (↓, L, 3) — ou toucher le couloir.
// Une note réussie fait chanter la voix (synthétisée), une note manquée reste muette ; l'accompagnement continue.
// Édition 1 (jusqu'au 22) : la répétition chez Mamie, trois chants courts. Édition 2 (à partir du 23) :
// « L'air de Papi » devant la caverne du Yéti, plus long et plus dense.
// Score : parfait 100, bien 60, × (1 + série/30) plafonné à × 2.

const ID = 'choeur';
const LANES = [150, 235, 320];
const HIT_X = 178;
const PERFECT = 0.06;
const GOOD = 0.14;
const EMPTY = 0.25;
const KEYS = { ArrowUp: 0, KeyJ: 0, Digit1: 0, Numpad1: 0, ArrowRight: 1, ArrowLeft: 1, KeyK: 1, Digit2: 1, Numpad2: 1, ArrowDown: 2, KeyL: 2, Digit3: 2, Numpad3: 2 };

// l'édition vient du registre (« Le chœur du réveillon » = 1, « L'air de Papi » = 2) ; en mode test, &ed=1 ou &ed=2 la force
function editionFor(fixed) {
    if (__TEST_MODE__) {
        const q = new URLSearchParams(window.location.search).get('ed');
        if (q === '1' || q === '2') return Number(q);
    }
    return fixed === 2 ? 2 : 1;
}

function createChoeur(api, props) {
    const W = api.width;
    const H = api.height;
    let edition = editionFor(props.edition);
    const gid = () => (edition === 2 ? 'papi' : ID);
    let day;
    let songs;
    let speed;
    const art = {};
    const paint = () => {
        setLook(lookFromUrl('crayon'));
        art.bg = edition === 2 ? paintCave(W, H) : paintRehearsal(W, H);
        art.singers = paintSingers(edition === 2);
        art.notes = art.notes || paintNotes();
        art.lantern = art.lantern || paintLantern();
        art.yeti = art.yeti || paintYeti();
    };
    const setup = () => {
        const r = dailyRng(gid(), props.now);
        day = r.day;
        songs = edition === 2 ? [PAPI] : r.rng.shuffle(EDITION1);
        speed = edition === 2 ? 300 : 250;
        s.rng = r.rng;
        paint();
    };
    let audio = null;
    let noAudio = false;

    const s = {
        phase: 'ready', phaseT: 0, t: 0, gclock: 0, idx: 0, chart: null, songStart: 0, nextAcc: 0,
        score: 0, combo: 0, bestCombo: 0, perfect: 0, good: 0, miss: 0, total: 0, maxScore: 0,
        mouth: [0, 0, 0], flash: [0, 0, 0], popups: [], bursts: [], results: null, buttons: [], hover: null,
        muted: false, suspended: false, rng: null
    };
    setup();

    const clock = () => (audio ? audio.now() : s.gclock);
    const songTime = () => clock() - s.songStart;

    function startSong(i) {
        s.idx = i;
        const level = edition === 2 ? 2 : 1;
        s.chart = buildChart(songs[i], s.rng, level, 0);
        s.chart.notes.forEach((n) => (n.judged = null));
        s.total += s.chart.notes.length;
        // score maximal (tout parfait, série jamais cassée) : sert à la mention
        let combo = s.maxCombo || 0;
        s.chart.notes.forEach(() => {
            s.maxScore += Math.round(100 * (1 + Math.min(combo, 30) / 30));
            combo += 1;
        });
        s.maxCombo = combo;
        s.songStart = clock() + 2.4;
        s.nextAcc = 0;
        s.phase = 'song';
        s.phaseT = 0;
    }
    function begin() {
        if (!audio && !noAudio) {
            audio = createAudio();
            if (audio) audio.setMuted(s.muted);
        }
        if (audio) audio.resume();
        Object.assign(s, { score: 0, combo: 0, bestCombo: 0, perfect: 0, good: 0, miss: 0, total: 0, maxScore: 0, maxCombo: 0, popups: [], bursts: [], results: null });
        setup();
        startSong(0);
    }

    function judge(lane, at) {
        if (s.phase !== 'song') return;
        s.mouth[lane] = 0.12;
        let best = null;
        let bd = 1e9;
        for (const n of s.chart.notes) {
            if (n.lane !== lane || n.judged) continue;
            const d = Math.abs(n.t - at);
            if (d < bd) {
                bd = d;
                best = n;
            }
            if (n.t - at > EMPTY) break;
        }
        if (!best || bd > GOOD) {
            if (!best || bd > EMPTY) {
                s.combo = 0;
                s.popups.push({ str: 'À vide', lane, t: 0, col: 'rgba(255,255,255,0.6)' });
            }
            return;
        }
        const perfect = bd <= PERFECT;
        best.judged = perfect ? 'perfect' : 'good';
        const mult = 1 + Math.min(s.combo, 30) / 30;
        s.score += Math.round((perfect ? 100 : 60) * mult);
        s.combo += 1;
        s.bestCombo = Math.max(s.bestCombo, s.combo);
        if (perfect) s.perfect += 1;
        else s.good += 1;
        s.mouth[lane] = Math.max(0.3, best.dur);
        s.flash[lane] = 1;
        s.bursts.push({ lane, t: 0 });
        s.popups.push({ str: perfect ? 'Parfait !' : 'Bien', lane, t: 0, col: perfect ? '#7be0a3' : '#ffd36e' });
        if (audio) audio.voice(best.midi, audio.now(), Math.max(0.2, best.dur - bd), lane);
    }

    function finish() {
        const judged = s.perfect + s.good + s.miss;
        const acc = judged ? Math.round(((s.perfect + s.good * 0.6) / judged) * 100) : 0;
        const score = s.score;
        const best = getBest(ID);
        const isRecord = api.reportScore(score) || false;
        const official = firstTryOfDay(gid(), day, score);
        const open = acc >= 50;
        s.results = {
            title: edition === 2 ? (open ? 'Le Yéti a ouvert sa porte !' : 'La porte est restée close…') : 'La répétition est finie !',
            subtitle: edition === 2 ? (open ? 'Il a reconnu l’air de Papi.' : '…mais il a écouté jusqu’au bout. Réessaie !') : `Madame Mi est ${acc >= 80 ? 'ravie' : acc >= 55 ? 'contente' : 'patiente'}.`,
            score,
            stars: 1 + (acc >= 70 ? 1 : 0) + (acc >= 88 ? 1 : 0),
            grade: gradeFor(score, { S: Math.round(s.maxScore * 0.85), A: Math.round(s.maxScore * 0.68), B: Math.round(s.maxScore * 0.5) }),
            rows: [
                ['Justesse', `${acc} %`],
                ['Notes parfaites', `${s.perfect}`],
                ['Bien chantées', `${s.good}`],
                ['Manquées', `${s.miss}`],
                ['Meilleure série', `${s.bestCombo}`]
            ],
            best, isRecord, official,
            code: scoreCode(gid(), day, score),
            buttons: [{ id: 'replay', label: 'Rechanter', primary: true }]
        };
        s.phase = 'results';
        s.phaseT = 0;
    }

    function update(dt) {
        s.t += dt;
        s.phaseT += dt;
        s.gclock += dt;
        for (let i = 0; i < 3; i++) {
            s.mouth[i] = Math.max(0, s.mouth[i] - dt);
            s.flash[i] = Math.max(0, s.flash[i] - dt * 4);
        }
        s.popups.forEach((p) => (p.t += dt));
        s.popups = s.popups.filter((p) => p.t < 0.7);
        s.bursts.forEach((b) => (b.t += dt));
        s.bursts = s.bursts.filter((b) => b.t < 0.4);
        if (s.phase === 'between' && s.phaseT > 1.6) startSong(s.idx + 1);
        if (s.phase !== 'song') return;
        if (s.suspended && audio) {
            audio.resume();
            s.suspended = false;
        }
        const st = songTime();
        // accompagnement : programmé un peu à l'avance sur l'horloge du son
        const acc = s.chart.acc;
        while (s.nextAcc < acc.length && acc[s.nextAcc].t <= st + 0.3) {
            if (audio && acc[s.nextAcc].t >= st - 0.05) audio.acc({ ...acc[s.nextAcc], t: s.songStart + acc[s.nextAcc].t });
            s.nextAcc += 1;
        }
        // notes passées sans être chantées
        for (const n of s.chart.notes) {
            if (n.judged) continue;
            if (n.t > st) break;
            if (st - n.t > GOOD + 0.02) {
                n.judged = 'miss';
                s.miss += 1;
                s.combo = 0;
                s.popups.push({ str: 'Raté', lane: n.lane, t: 0, col: '#ff8f8f' });
            }
        }
        if (st > s.chart.duration) {
            if (s.idx + 1 < songs.length) {
                s.phase = 'between';
                s.phaseT = 0;
            } else finish();
        }
    }

    function render(ctx) {
        pixelSmoothing(ctx);
        ctx.drawImage(art.bg, 0, 0, W, H);
        const playing = s.phase === 'song' || s.phase === 'between';
        const st = playing ? songTime() : -10;
        const judged = s.perfect + s.good + s.miss;
        const accNow = judged ? (s.perfect + s.good * 0.6) / judged : 1;
        // édition 2 : les lanternes du village s'allument avec la justesse, et le Yéti finit par sortir
        if (edition === 2) {
            const lit = Math.round(accNow * 10 * Math.min(1, judged / 20));
            for (let i = 0; i < 10; i++) {
                const lx = 40 + i * 42;
                const ly = 34 + Math.sin(i * 1.3) * 6;
                if (i < lit) circle(ctx, lx + 15, ly + 24, 16, 'rgba(255,210,120,0.35)');
                ctx.globalAlpha = i < lit ? 1 : 0.35;
                ctx.drawImage(art.lantern, lx, ly, 30, 46);
                ctx.globalAlpha = 1;
            }
            if (s.chart && playing) {
                const k = Math.min(1, Math.max(0, (st - (s.chart.duration - 14)) / 4)) * (accNow >= 0.5 ? 1 : 0.25);
                if (k > 0) {
                    ctx.globalAlpha = k;
                    ctx.drawImage(art.yeti, 560, 210, 200, 240);
                    ctx.globalAlpha = 1;
                }
            }
        }
        // les trois portées
        LANES.forEach((y, lane) => {
            roundRect(ctx, HIT_X - 40, y - 30, W - HIT_X + 20, 60, 30);
            ctx.fillStyle = `rgba(255,252,244,${0.32 + s.flash[lane] * 0.25})`;
            ctx.fill();
            ctx.strokeStyle = 'rgba(80,60,90,0.25)';
            ctx.lineWidth = 1;
            for (let l = -2; l <= 2; l++) {
                ctx.beginPath();
                ctx.moveTo(HIT_X - 20, y + l * 8);
                ctx.lineTo(W - 10, y + l * 8);
                ctx.stroke();
            }
            ctx.strokeStyle = LANE_COL[lane];
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(HIT_X, y, 22, 0, TAU);
            ctx.stroke();
        });
        // notes
        if (s.chart && playing) {
            for (const n of s.chart.notes) {
                const x = HIT_X + (n.t - st) * speed;
                if (x > W + 30) break;
                if (x < -30) continue;
                if (n.judged === 'perfect' || n.judged === 'good') continue;
                const y = LANES[n.lane];
                // les notes longues ont une traîne
                if (n.dur > 0.6) {
                    ctx.globalAlpha = n.judged === 'miss' ? 0.2 : 0.45;
                    roundRect(ctx, x, y - 5, n.dur * speed * 0.8, 10, 5);
                    ctx.fillStyle = LANE_COL[n.lane];
                    ctx.fill();
                }
                ctx.globalAlpha = n.judged === 'miss' ? 0.3 : 1;
                ctx.drawImage(art.notes[n.lane], x - 18, y - 42, 40, 56);
                ctx.globalAlpha = 1;
            }
        }
        s.bursts.forEach((b) => {
            const y = LANES[b.lane];
            ctx.globalAlpha = 1 - b.t / 0.4;
            ctx.strokeStyle = LANE_COL[b.lane];
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(HIT_X, y, 22 + b.t * 70, 0, TAU);
            ctx.stroke();
            ctx.globalAlpha = 1;
        });
        // les choristes, à gauche de la ligne
        LANES.forEach((y, lane) => {
            const open = s.mouth[lane] > 0 ? 1 : 0;
            ctx.drawImage(art.singers[lane][open], 40, y - 78, 110, 130);
            text(ctx, LANE_NAME[lane], 95, y + 50, { size: 10, weight: 800, align: 'center', color: 'rgba(43,34,51,0.75)' });
        });
        s.popups.forEach((p) => {
            ctx.globalAlpha = 1 - p.t / 0.7;
            text(ctx, p.str, HIT_X + 40, LANES[p.lane] - 26 - p.t * 30, { size: 16, weight: 800, font: DISPLAY, color: p.col, shadow: true });
        });
        ctx.globalAlpha = 1;
        // tableau de bord
        hudPill(ctx, 16, 12, 'Score', s.score.toLocaleString('fr-FR'));
        if (s.combo >= 4) hudPill(ctx, 200, 12, 'Série', `× ${s.combo}`);
        if (s.chart) {
            const prog = Math.max(0, Math.min(1, st / s.chart.duration));
            const tw = 220;
            text(ctx, `${songs.length > 1 ? `Chant ${s.idx + 1} / ${songs.length} · ` : ''}${s.chart.song.title}`, W - 16, 26, { size: 13, weight: 800, align: 'right', color: '#2b2233' });
            roundRect(ctx, W - 16 - tw, 34, tw, 6, 3);
            ctx.fillStyle = 'rgba(43,34,51,0.2)';
            ctx.fill();
            roundRect(ctx, W - 16 - tw, 34, Math.max(6, tw * prog), 6, 3);
            ctx.fillStyle = '#8b3fd0';
            ctx.fill();
        }
        text(ctx, s.muted ? 'son coupé (M)' : 'M : couper le son', W / 2, H - 12, { size: 11, weight: 600, align: 'center', color: edition === 2 ? 'rgba(43,34,51,0.6)' : 'rgba(255,240,228,0.8)' });
        // carton de titre avant chaque chant
        if (s.phase === 'song' && st < 0) {
            roundRect(ctx, W / 2 - 190, 170, 380, 80, 20);
            ctx.fillStyle = 'rgba(10,14,34,0.8)';
            ctx.fill();
            text(ctx, s.chart.song.title, W / 2, 206, { size: 24, weight: 800, font: DISPLAY, align: 'center' });
            text(ctx, st < -1 ? 'Préparez-vous…' : `${Math.ceil(-st)}`, W / 2, 234, { size: 15, weight: 700, align: 'center', color: '#ffd36e' });
        }
        if (s.phase === 'ready') {
            drawOverlay(ctx, W, H, edition === 2 ? 'L’air de Papi' : 'Le chœur du réveillon', [
                edition === 2 ? 'Devant la caverne, toute la chorale chante l’air de Papi.' : 'Répétition chez Mamie : Madame Mi fait chanter la chorale.',
                'Chante (tape) quand la note arrive dans le cercle de sa voix.',
                'Sopranos : ↑ J 1  ·  Altos : → K 2  ·  Basses : ↓ L 3',
                { text: 'Ou touche le couloir de la voix. Le son compte : monte le volume !', size: 14, color: 'rgba(255,255,255,0.7)' },
                { text: 'Clic ou Espace pour commencer', weight: 700, color: '#ffd36e' }
            ], 580);
        } else if (s.phase === 'results' && s.results) {
            s.buttons = drawResults(ctx, W, H, s.results, s.phaseT, s.hover);
        }
    }

    const game = {
        canPause: () => s.phase === 'song',
        update,
        render,
        blur() {
            if (audio && s.phase === 'song') {
                audio.suspend();
                s.suspended = true;
            }
        },
        destroy() {
            if (audio) audio.close();
        },
        keyDown(code, repeat) {
            if (repeat) return;
            if (code === 'KeyM' || code === 'Semicolon') {
                s.muted = !s.muted;
                if (audio) audio.setMuted(s.muted);
                return;
            }
            if ((code === 'Space' || code === 'Enter') && (s.phase === 'ready' || (s.phase === 'results' && s.phaseT > 1))) {
                begin();
                return;
            }
            const lane = KEYS[code];
            if (lane != null) judge(lane, songTime());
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
            if (s.phase !== 'song') return;
            let lane = 0;
            let bd = 1e9;
            LANES.forEach((ly, i) => {
                if (Math.abs(y - ly) < bd) {
                    bd = Math.abs(y - ly);
                    lane = i;
                }
            });
            if (bd < 60) judge(lane, songTime());
        },
        pointerMove(x, y) {
            if (s.phase === 'results') {
                const b = hitButton(s.buttons, x, y);
                s.hover = b ? b.id : null;
            }
        }
    };

    if (__TEST_MODE__) {
        // console : window.choeur.autoplay(0.9) chante tout seul (justesse visée), choeur.edition(2) passe à l'air de Papi
        let auto = 0;
        const orig = game.update;
        game.update = (dt) => {
            if (auto > 0 && s.phase === 'song') {
                const st = songTime();
                for (const n of s.chart.notes) {
                    if (n.judged) continue;
                    if (n.t > st + 0.01) break;
                    if (Math.random() < auto) judge(n.lane, n.t + (Math.random() - 0.5) * 0.04);
                    else n.judged = n.judged || null;
                }
            }
            orig(dt);
        };
        window.choeur = {
            s,
            get songs() {
                return songs;
            },
            start: begin,
            autoplay: (p = 1) => {
                auto = p;
                if (s.phase !== 'song') begin();
            },
            edition: (n) => {
                edition = n;
                setup();
                s.phase = 'ready';
            },
            finish,
            game,
            // tests automatiques : partie sans son (l'horloge du jeu remplace celle du son)
            set noAudio(v) {
                noAudio = v;
            }
        };
    }
    return game;
}

export default function ChoeurGame({ onScore, now, edition = 1 }) {
    const [start] = useState(() => now || new Date());
    const nowRef = useRef(start);
    const create = useCallback((api) => createChoeur(api, { now: nowRef.current, edition }), [edition]);
    return <GameCanvas pausable fixedStep create={create} onScore={onScore} label={edition === 2 ? 'L’air de Papi' : 'Le chœur du réveillon'} />;
}
