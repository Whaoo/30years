import { DOORS, RENDUES, SHARDS_TOTAL, bonusActif, day, doorByGame, places, rangBonus, rangOfficiel } from './calendar';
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
        return { done: raw.done || {}, fails: raw.fails || {}, skipped: raw.skipped || {}, tries: raw.tries || {}, encours: raw.encours || {}, avant: raw.avant || {}, films: raw.films || {}, eps: raw.eps || {}, rendues: raw.rendues || [] };
    } catch {
        return { done: {}, fails: {}, skipped: {}, tries: {}, encours: {}, avant: {}, films: {}, eps: {}, rendues: [] };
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
    // essais bonus : on retient combien de parties avaient été commencées avant leur heure (le serveur peut corriger : setAvant)
    if (bonusActif(doorByGame(id)) && q.avant[id] == null) q.avant[id] = list.length;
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
    const k = q.encours[id];
    delete q.encours[id];
    saveQuest(q);
    return { ...officialOf(id, q), dernier: k };
}

// Au chargement du site : une partie restée « en cours » (onglet fermé en pleine partie) devient un abandon
export function abandonAll() {
    const q = loadQuest();
    if (!Object.keys(q.encours).length) return;
    q.encours = {};
    saveQuest(q);
}

// Les parties rendues à ce joueur (RENDUES dans calendar.js) : la première partie abandonnée du jeu sort de ses essais, une fois.
// À appeler après abandonAll (plus aucune partie en cours) ; ne fait rien pour les autres joueurs.
export function rendreParties(pseudo) {
    const q = loadQuest();
    const ici = RENDUES.filter((r) => r.pseudo === pseudo && !q.rendues.includes(r.depart) && (q.tries[r.jeu] || []).includes(null));
    if (!ici.length) return;
    for (const r of ici) {
        const k = q.tries[r.jeu].indexOf(null);
        if (k >= 0) q.tries[r.jeu].splice(k, 1);
        q.rendues.push(r.depart);
    }
    saveQuest(q);
}

// Un essai terminé d'un jeu de porte : son score va dans la partie en cours (ou un nouvel essai, pour un jeu qui ne
// signale pas son départ) ; il compte pour les essais officiels et rend les éclats
export function recordTry(id, score, lowerIsBetter = false) {
    const q = loadQuest();
    const list = q.tries[id] || (q.tries[id] = []);
    const k = q.encours[id];
    const dernier = k != null && list[k] === null ? k : list.length;
    if (k != null && list[k] === null) list[k] = Math.round(score);
    else list.push(Math.round(score));
    delete q.encours[id];
    const best = q.done[id]?.score;
    const better = best == null || (lowerIsBetter ? score < best : score > best);
    if (better) q.done[id] = { score: Math.round(score), at: Date.now() };
    saveQuest(q);
    return { ...officialOf(id, q), dernier };
}

// Le serveur sait combien de parties ce joueur avait commencées avant l'heure des bonus (toutes ses parties, sur tous ses appareils)
export function setAvant(id, n) {
    const q = loadQuest();
    if (q.avant[id] === n) return false;
    q.avant[id] = n;
    saveQuest(q);
    return true;
}

// Score officiel : le meilleur des essais officiels (les N premiers, plus les essais bonus d'une porte qui en a : voir places)
export function officialOf(id, q = loadQuest(), lowerIsBetter = false) {
    const p = doorByGame(id);
    const all = q.tries[id] || [];
    // enCours : une partie est en train de se jouer ; abandons : parties fermées avant la fin (sans score)
    const enCours = q.encours?.[id] != null;
    const avant = bonusActif(p) ? (q.avant?.[id] ?? all.length - (enCours ? 1 : 0)) : null;
    const pl = places(p, avant);
    const max = pl.N + pl.B;
    const rangs = all.map((v, i) => rangOfficiel(pl, i));
    const used = rangs.filter((r) => r != null).length;
    const scores = all.filter((v, i) => v != null && rangs[i] != null);
    const lower = lowerIsBetter || !!LOWER[id];
    const best = scores.length ? (lower ? Math.min(...scores) : Math.max(...scores)) : null;
    const abandons = all.filter((v, i) => v == null && !(enCours && i === q.encours[id])).length;
    const k = enCours ? q.encours[id] : null;
    return {
        used, max, score: best, left: max - used, total: all.length, abandons, enCours,
        base: pl.N, bonus: pl.B, decale: pl.S > pl.N, // decale : le joueur avait dépassé ses N essais, ses bonus viennent après
        places: Array.from({ length: max }, (_, j) => (j < pl.N ? j : pl.S + j - pl.N)), // indice de partie de chaque place officielle
        courant: k != null ? rangOfficiel(pl, k) : null, courantBonus: k != null ? rangBonus(pl, k) : null,
        prochain: rangOfficiel(pl, all.length), prochainBonus: rangBonus(pl, all.length),
        rangDe: (i) => rangOfficiel(pl, i), bonusDe: (i) => rangBonus(pl, i)
    };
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

// Un épisode redevient « pas vu » : le film final regardé sans jouer, puis la porte 24 gagnée (son billet de victoire s'ouvre quand même)
export function oublieEpisode(n) {
    const q = loadQuest();
    delete q.eps[n];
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
    // la partie qui se termine est déjà comptée (commencée) : son indice = le nombre d'essais d'avant
    const avant = (q.tries[gameId] || []).length - (q.encours?.[gameId] != null ? 1 : 0);
    const off = officialOf(gameId, q);
    if (off.rangDe(avant) == null) return { score: off.score ?? score, isFirst: false };
    return { score, isFirst: avant === 0 };
}
