import { DOORS, SHARDS_TOTAL, day, doorByGame } from './calendar';
import { hash32 } from './seed';

// Progression de la quête, gardée dans ce navigateur (localStorage `30years:quest`).
// - done[jeu] : la porte est finie (une partie terminée, quel que soit le score) : ses éclats sont gagnés ;
// - tries[jeu] : les scores des essais terminés, dans l'ordre (les N premiers sont les essais officiels) ;
// - skipped[jeu] : « Passer » après 3 échecs (les éclats sont rendus, sans score) ;
// - films / eps : vidéos et épisodes déjà vus.
// Un code de passage par porte permet de reporter une porte finie sur un autre navigateur.
const KEY = '30years:quest';
export const SKIP_AFTER_FAILS = 3;

export function loadQuest() {
    try {
        const raw = JSON.parse(window.localStorage.getItem(KEY) || '{}');
        return { done: raw.done || {}, fails: raw.fails || {}, skipped: raw.skipped || {}, tries: raw.tries || {}, films: raw.films || {}, eps: raw.eps || {} };
    } catch {
        return { done: {}, fails: {}, skipped: {}, tries: {}, films: {}, eps: {} };
    }
}

function saveQuest(q) {
    try {
        window.localStorage.setItem(KEY, JSON.stringify(q));
    } catch {
        /* navigation privée : la progression ne sera pas gardée */
    }
    return q;
}

export function isCleared(q, id) {
    return !!(q.done[id] || q.skipped[id]);
}

// Un essai terminé d'un jeu de porte : compte pour les essais officiels et rend les éclats
export function recordTry(id, score, lowerIsBetter = false) {
    const q = loadQuest();
    const list = q.tries[id] || (q.tries[id] = []);
    list.push(Math.round(score));
    const best = q.done[id]?.score;
    const better = best == null || (lowerIsBetter ? score < best : score > best);
    if (better) q.done[id] = { score: Math.round(score), at: Date.now() };
    saveQuest(q);
    return officialOf(id, q);
}

// Score officiel : le meilleur des N premiers essais (N = tries de la porte)
export function officialOf(id, q = loadQuest(), lowerIsBetter = false) {
    const p = doorByGame(id);
    const n = p ? p.tries : 1;
    const list = (q.tries[id] || []).slice(0, n);
    const lower = lowerIsBetter || !!LOWER[id];
    const best = list.length ? (lower ? Math.min(...list) : Math.max(...list)) : null;
    // total : toutes les parties finies (au-delà de n, elles ne comptent plus pour le classement)
    const total = (q.tries[id] || []).length;
    return { used: Math.min(list.length, n), max: n, score: best, left: Math.max(0, n - list.length), total };
}
// jeux de porte où le plus petit score gagne (chronos en centièmes)
const LOWER = { 'circuit-lac': 1, 'circuit-golem': 1 };

// Compatibilité avec les grands jeux (Monts, Réveillon, Chrono, Aventure) qui notent eux-mêmes leur victoire
export function markWon(id, score) {
    const q = loadQuest();
    const best = q.done[id]?.score ?? -Infinity;
    q.done[id] = { score: Math.max(best, score), at: Date.now() };
    return saveQuest(q);
}

export function markFail(id) {
    const q = loadQuest();
    q.fails[id] = (q.fails[id] || 0) + 1;
    saveQuest(q);
    return q.fails[id];
}

export function markSkipped(id) {
    const q = loadQuest();
    q.skipped[id] = true;
    return saveQuest(q);
}

export function markFilmSeen(id) {
    const q = loadQuest();
    q.films[id] = true;
    return saveQuest(q);
}

export function markEpisodeSeen(n) {
    const q = loadQuest();
    q.eps[n] = true;
    return saveQuest(q);
}

// Éclats gagnés (sur 24)
export function shardCount(q = loadQuest()) {
    return DOORS.filter((p) => isCleared(q, p.game)).reduce((n, p) => n + p.shards, 0);
}
export const shardTotal = SHARDS_TOTAL;

// État d'une porte pour ce joueur : 'locked', 'open' (rien joué), 'started' (essais en cours), 'done' (éclats gagnés)
export function doorState(p, now, q = loadQuest()) {
    if (!p || now < day(p.d)) return 'locked';
    if (isCleared(q, p.game)) return 'done';
    return (q.tries[p.game] || []).length ? 'started' : 'open';
}

// Code de passage d'une porte : 4 lettres fixes, données à la fin d'une partie
const LETTERS = 'BCDFGHJKLMNPRSTVWXZ';
export function passCode(id) {
    let h = hash32(`quete|${id}|flocon-2026`);
    let s = '';
    for (let i = 0; i < 4; i++) {
        s += LETTERS[h % LETTERS.length];
        h = Math.floor(h / LETTERS.length);
    }
    return s;
}

// Saisie d'un code : valide la porte correspondante. Renvoie la porte, ou null.
export function redeemCode(code) {
    const c = String(code || '').trim().toUpperCase();
    const p = DOORS.find((d) => passCode(d.game) === c);
    if (!p) return null;
    const q = loadQuest();
    if (!q.done[p.game]) q.done[p.game] = { score: 0, at: Date.now(), code: true };
    saveQuest(q);
    return p;
}

// « Score officiel » d'une partie, pour l'écran de fin des grands jeux : le meilleur des essais officiels
// (les jeux l'appellent avec le score qu'ils viennent de faire, avant que la fenêtre l'enregistre)
export function firstTryOfDay(gameId, dayKey, score) {
    const q = loadQuest();
    const p = doorByGame(gameId);
    const n = p ? p.tries : 1;
    const list = q.tries[gameId] || [];
    if (list.length >= n) return { score: officialOf(gameId, q).score ?? score, isFirst: false };
    return { score, isFirst: list.length === 0 };
}
