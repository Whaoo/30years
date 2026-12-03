import { DOORS, SHARDS_TOTAL, day, doorByGame } from './calendar';
import { hash32 } from './seed';

// Progression de la quête, gardée dans ce navigateur (localStorage `30years:quest`).
// - done[jeu] : la porte est finie (une partie terminée, quel que soit le score) : ses éclats sont gagnés ;
// - tries[jeu] : les essais, dans l'ordre (les N premiers sont les essais officiels) : une partie compte dès qu'elle
//   commence (null tant qu'elle n'est pas finie ; fermée avant la fin, elle reste un essai utilisé, sans score) ;
// - encours[jeu] : le rang de la partie en cours dans tries (effacé à la fin, à l'abandon et au chargement du site) ;
// - skipped[jeu] : « Passer » après 3 échecs (les éclats sont rendus, sans score) ;
// - films / eps : vidéos et épisodes déjà vus.
// Un code de passage par porte permet de reporter une porte finie sur un autre navigateur.
const KEY = '30years:quest';
export const SKIP_AFTER_FAILS = 3;

export function loadQuest() {
    try {
        const raw = JSON.parse(window.localStorage.getItem(KEY) || '{}');
        return { done: raw.done || {}, fails: raw.fails || {}, skipped: raw.skipped || {}, tries: raw.tries || {}, encours: raw.encours || {}, films: raw.films || {}, eps: raw.eps || {} };
    } catch {
        return { done: {}, fails: {}, skipped: {}, tries: {}, encours: {}, films: {}, eps: {} };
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

// Une partie commencée d'un jeu de porte (demande du commanditaire : toute partie commencée compte) : l'essai est
// utilisé tout de suite, sans score ; la fin de la partie y mettra le score (recordTry), un abandon le laisse vide.
export function startTry(id) {
    const q = loadQuest();
    const list = q.tries[id] || (q.tries[id] = []);
    list.push(null);
    q.encours[id] = list.length - 1;
    saveQuest(q);
    return officialOf(id, q);
}

// La fenêtre du jeu se ferme pendant une partie : l'essai reste compté, sans score. Renvoie l'état des essais
// s'il y avait une partie en cours, sinon null.
export function abandonTry(id) {
    const q = loadQuest();
    if (q.encours[id] == null) return null;
    delete q.encours[id];
    saveQuest(q);
    return officialOf(id, q);
}

// Au chargement du site : une partie restée « en cours » (onglet fermé en pleine partie) devient un abandon
export function abandonAll() {
    const q = loadQuest();
    if (!Object.keys(q.encours).length) return;
    q.encours = {};
    saveQuest(q);
}

// Un essai terminé d'un jeu de porte : son score va dans la partie en cours (ou un nouvel essai, pour un jeu qui ne
// signale pas son départ) ; il compte pour les essais officiels et rend les éclats
export function recordTry(id, score, lowerIsBetter = false) {
    const q = loadQuest();
    const list = q.tries[id] || (q.tries[id] = []);
    const k = q.encours[id];
    if (k != null && list[k] === null) list[k] = Math.round(score);
    else list.push(Math.round(score));
    delete q.encours[id];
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
    const all = q.tries[id] || [];
    const list = all.slice(0, n);
    const scores = list.filter((v) => v != null);
    const lower = lowerIsBetter || !!LOWER[id];
    const best = scores.length ? (lower ? Math.min(...scores) : Math.max(...scores)) : null;
    // total : toutes les parties commencées (au-delà de n, elles ne comptent plus pour le classement) ;
    // abandons : parties fermées avant la fin (sans score) ; enCours : une partie est en train de se jouer
    const enCours = q.encours?.[id] != null;
    const abandons = all.filter((v, i) => v == null && !(enCours && i === q.encours[id])).length;
    return { used: Math.min(list.length, n), max: n, score: best, left: Math.max(0, n - list.length), total: all.length, abandons, enCours };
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
    // la partie qui se termine est déjà comptée (commencée) : on ne regarde que les essais d'avant
    const avant = (q.tries[gameId] || []).length - (q.encours?.[gameId] != null ? 1 : 0);
    if (avant >= n) return { score: officialOf(gameId, q).score ?? score, isFirst: false };
    return { score, isFirst: avant === 0 };
}
