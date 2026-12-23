// API des classements, servie par Cloudflare Pages Functions sur la même adresse que le site (/api/…) :
// functions/api/[[route]].js ne fait qu'appeler onRequest d'ici (le code reste testable hors Cloudflare).
// Base : D1, reliée au projet Pages sous le nom DB (schéma : classement/schema.sql).
// Variables du projet (facultatives) : TURNSTILE_SITEKEY + TURNSTILE_SECRET (captcha à la création d'un pseudo),
// ADMIN_KEY (effacer un score ou un pseudo), CIRCUITS_OUVERTS ('1' ou '0' : voir ouvertureCircuit).
//
//   GET  /api/config                                → { captcha: clé publique Turnstile ou null }
//   POST /api/pseudo        { pseudo, captcha }      → { pseudo, jeton, code }  (le jeton reste dans le navigateur)
//   POST /api/retrouver     { pseudo, code }         → { pseudo, jeton }        (même pseudo sur un autre appareil)
//   POST /api/score         { jeu, score } + jeton   → { rang, total, record, meilleur, jour: { rang, total } }
//   GET  /api/classement?jeu=…&portee=tout|jour|officiel[&score=…] (+ jeton facultatif) → { top, total, moi, potentiel }
//   GET  /api/essais?jeu=… + jeton → { avant } : parties commencées avant l'heure des essais bonus d'une porte (null : pas de bonus)
//   GET  /api/quete         → { joueurs: [{ pseudo, points, eclats, portes, tard }] } : le classement de la quête de décembre (tard : portes comptées à 80 %)
//   POST /api/depart        { jeu } + jeton       → une partie d'une porte commence : elle compte comme un essai officiel
//   POST /api/import        { records: { jeu: score } } + jeton → records déjà faits dans ce navigateur
//   POST /api/admin         { action, … } + clé admin
//   POST /api/avis          { question, note, commentaire, jeu } (+ jeton facultatif) → réponse à une question posée avant un jeu
//   POST /api/fantome       { jeu, score, data } + jeton → le fantôme du record d'un joueur (Col du Fuji), gardé s'il colle à son record
//   GET  /api/fantome?jeu=… → le fantôme du meilleur record qui en a un : { pseudo, temps, premier, data }

import { musique } from './musique.js';
import { DOORS, MALUS, QUEST_UNTIL, RENDUES, VOTE, YEAR, day } from '../src/december/calendar.js';

// Les jeux du site (src/games/index.js) et un score maximal plausible pour chacun (garde-fou contre les envois trafiqués)
const JEUX = {
    snowball: 20000, chorale: 500, fishing: 20000, fort: 50000, flappy: 5000, traineau: 50000, curling: 20000,
    guirlande: 50000, runner: 100000, collegue: 20000, memory: 20000,
    sled: 100000, ice: 100000, reveillon: 100000, chrono: 60000, aventure: 200000,
    // Les Monts Givrés : au plus 256 poissons, 3 dorés, 3 cadeaux, 38 monstres et 4 800 de temps (même en 0 s) = 11 060
    monts: 15000,
    // La Grande Glissade (ex-banquise glissante, même identifiant) : 13 plaques × (100 + 100 au coup près) + 300 (l'éclat)
    // + 3 par seconde sous 8 min (1 440 au plus) + 150 (indices gardés) = 4 490 au plus
    slide: 5000,
    // La Tour des bonshommes (grand jeu, jour à choisir) : le robot parfait fait ~10 300 (série plafonnée à 60 par parfait,
    // bonshommes, paliers, éclat, essais et rythme) ; un très bon joueur ~7 000
    tower: 15000,
    quiz: 1500, bougies: 20000, culture: 1500, geo: 10000,
    // jeux du jour (un par jour ouvré du 20 au 30 novembre)
    vol: 20000, fuji: 60000, golf: 3000, montgolfiere: 3000, regate: 90000, tokyo: 6000, train: 8000, lanternes: 3000,
    // Le Grand Sapin : 10 pts par mètre + bonus (le pilote d'essai parfait dépasse 2 000 m, soit ~30 000 pts) ; l'enquête : 1 000 au plus
    sapin: 200000, mouettes: 1000,
    // missions de décembre (Le Réveillon de Mamie)
    boule: 15000, stand: 12000, choeur: 60000, papi: 40000,
    // les jeux des portes de décembre (« Les éclats de l'Étoile », src/december/calendar.js) qui ont leur propre classement
    course: 80000, 'circuit-lac': 90000, 'circuit-village': 90000, 'circuit-quais': 90000, 'circuit-golem': 90000,
    // livraisons (porte 7) : 18 commandes × (100 + 3 pts par seconde d'avance + série jusqu'à +100) ; personne ne dépasse ~4 000
    livraisons: 8000, blindtest: 5000, 'train-tri': 8000, 'regate-colis': 90000, 'vol-nord': 20000, 'lanternes-fort': 3000, golem: 9000,
    // porte 16, « Le village en devinettes » : 1 000 (énigmes) + 125 (flocons gardés) + 360 (chrono) au plus
    enigmes: 1600,
    abysses: 8500, // Sous la banquise : 13 photos (4 700) + 12 éclats (2 400 au plus) + 2 par mètre jusqu'à 320 m + 2 par seconde d'air rapportée (356 s au plus)
    chute: 11000, // La chute de l'Étoile : au plus ~10 330 (40 voiles en piqué, série de 40, 156 paillettes, 28 lanternes, tous les frôlés, lumière, cime, temps)
    chut: 5000, // Chut, le Golem dort : 4 salles (1 200) + jamais vu (600) + 16 paillettes (800) + 3 cœurs (600) + 3 par seconde sous 5 min
    // « Relais Express », grand jeu de décembre (jour à choisir) : le robot expert fait ~10 000 à 12 000 (tous les clients,
    // avis plein × 1,30) ; même en servant tout le monde avec pourboire et en vidant la liste de Mamie, on reste sous 20 000
    relais: 25000,
    // « La Farandole de Flocon », mini-jeu façon Snake (jour à choisir) : le robot expert fait ~3 500 ; même en pêchant
    // jusqu'au bout de chaque chrono (poissons, longueur, dorés, manches), on reste sous 6 000
    farandole: 8000,
    // « Pétards de neige » (mini-jeu de décembre, jour à choisir) : 12 grincheux (1 950) + séries, congères (10 chacune),
    // bonus (50), 4 jardins (1 200) + l'éclat (500), 10 par seconde gardée et 300 par vie gardée (partie gagnée) ;
    // le robot fait 7 300 au mieux, le plafond théorique (impossible à atteindre) est sous 11 000
    petards: 12000,
    // « À la queue leu leu », grand jeu de décembre (jour à choisir) : au plus 6 grottes × (14 manchots × 50 + 300 + 75)
    // + les rôles en trop (une quinzaine × 10) + 990 de temps ; une partie parfaite fait ~6 500
    mings: 10000
};
// Jeux où le plus petit score gagne (un temps, en secondes), avec le temps minimal plausible
// La cave (L'Envers) : record = temps total pour éclairer la cave et retrouver le message.
// Un habitué qui connaît les cachettes la boucle en moins de 30 s (record à 27 s) : le seuil n'écarte que l'absurde.
// Col du Fuji : 3 tours en centièmes de seconde (le pilote d'essai le plus rapide fait 3:01)
// Régate du lac : centièmes de seconde aussi (le barreur d'essai fait un peu plus de 3 min)
const CHRONOS = { envers: { min: 10 }, fuji: { min: 16000 }, regate: { min: 12000 },
    // décembre : circuits et régate en centièmes (seuils larges, seuls les temps absurdes sont écartés ;
    // le tour du lac en bob : 10 s, à la demande du commanditaire, pas d'autre contrôle)
    'circuit-lac': { min: 1000 }, 'circuit-village': { min: 4000 }, 'circuit-quais': { min: 4000 }, 'circuit-golem': { min: 4000 }, 'regate-colis': { min: 6000 } };
// Col du Fuji, les 10 autres circuits (fuji-2 à fuji-11) : un classement chacun ; temps minimal = 80 % du pilote d'essai rapide
const MIN_CIRCUITS = {2: 11200, 3: 14600, 4: 9800, 5: 13100, 6: 16000, 7: 11100, 8: 6200, 9: 9100, 10: 9200, 11: 11700};
for (const [n, min] of Object.entries(MIN_CIRCUITS)) { JEUX['fuji-' + n] = 60000; CHRONOS['fuji-' + n] = { min }; }
// Un circuit de plus chaque jour à 9 h, heure de Paris : le 2 le mercredi 25 novembre… le 11 le vendredi 4 décembre
// (mêmes dates que `boards` dans src/games/index.js et CIRCUITS dans la page du jeu). Avant, son classement refuse chronos,
// records importés et fantômes. Les préversions (*.30years.pages.dev) et le serveur local ouvrent tout pour tester ;
// la variable CIRCUITS_OUVERTS force l'un ou l'autre ('1' : tout ouvert, '0' : le calendrier, même en préversion).
const SORTIE_CIRCUIT_2 = Date.UTC(2026, 10, 25);
export function ouvertureCircuit(jeu) {
    const m = /^fuji-(\d{1,2})$/.exec(String(jeu));
    if (!m || !MIN_CIRCUITS[m[1]]) return null;
    return new Date(SORTIE_CIRCUIT_2 + (Number(m[1]) - 2) * 86400000).toISOString().slice(0, 10); // AAAA-MM-JJ
}
const heureDeParis = (now) => Number(new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: 'numeric', hourCycle: 'h23' }).formatToParts(now).find((p) => p.type === 'hour').value);
export function circuitOuvert(jeu, now = new Date()) {
    const o = ouvertureCircuit(jeu);
    if (!o) return true;
    const jour = parisJour(now);
    return jour > o || (jour === o && heureDeParis(now) >= 9);
}
// null si l'on peut jouer ce classement maintenant, sinon le message à montrer
function pasEncoreOuvert(env, url, jeu) {
    if (env.CIRCUITS_OUVERTS === '1') return null;
    if (env.CIRCUITS_OUVERTS !== '0' && /\.30years\.pages\.dev$|^localhost$|^127\.0\.0\.1$/.test(url.hostname)) return null;
    const now = env.MAINTENANT ? new Date(env.MAINTENANT) : new Date(); // MAINTENANT : pour les tests
    if (circuitOuvert(jeu, now)) return null;
    const jour = new Date(ouvertureCircuit(jeu) + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
    return `Ce circuit ouvre ${jour} à 9 h : ton chrono comptera à partir de là.`;
}
JEUX.envers = 6 * 3600;
// Jeux de la quête : le classement du jour retient le premier essai (comme le « score officiel » du site)
const PREMIER_ESSAI = new Set(['aventure']);
// Décembre : le classement « Officiel » de chaque porte = le meilleur des N premiers essais de chaque joueur
// depuis l'ouverture de la porte (N = 2 pour les grands jeux, 4 sinon), même joués en rattrapage
const OFFICIEL = Object.fromEntries(DOORS.map((p) => [p.game, { essais: p.tries, depuis: `${YEAR}-12-${String(p.d).padStart(2, '0')}`, eclats: p.shards, d: p.d,
    // essais bonus (porte 17) : heure en UTC au format de la colonne `cree` (datetime('now') de SQLite)
    bonus: p.bonus ? { n: p.bonus.n, depuis: new Date(p.bonus.depuis).toISOString().slice(0, 19).replace('T', ' ') } : null }]));
// Essais bonus (voir calendar.js) : m = parties commencées après l'heure des bonus, jusqu'à celle du score comprise ;
// n − m = parties commencées avant. Le score compte s'il est dans les N premiers, ou dans les B parties qui suivent
// max(N, n − m) : 4 essais de base, puis 2 de plus pour tout le monde, même pour qui en avait déjà joué 50.
const sqlCompte = (o) => (o.bonus ? `(n <= ${o.essais} OR (m > 0 AND n - 1 >= MAX(${o.essais}, n - m) AND n - 1 < MAX(${o.essais}, n - m) + ${o.bonus.n}))` : `n <= ${o.essais}`);
const compte = (o, n, m) => n <= o.essais || (!!o.bonus && m > 0 && n - 1 >= Math.max(o.essais, n - m) && n - 1 < Math.max(o.essais, n - m) + o.bonus.n);
// Toute partie commencée compte (demande du commanditaire, 3/12) : le site envoie POST /api/depart au début de chaque
// partie d'une porte (table `departs`). Le rang d'essai d'un score = les parties commencées avant lui (`apres` < id du score :
// il appartient à la dernière) + les scores arrivés sans départ (avant ce changement, ou envoi du départ raté), lui compris.
// Une partie fermée avant la fin a son départ sans score : elle prend une place parmi les N essais, sans rien rapporter.
// Une seule lecture des scores et des départs (jamais de sous-requête par score : le 17/12, un recomptage des départs
// pour chaque score, multiplié par les rechargements du classement toutes les 20 s, a dépassé le quota gratuit de D1,
// 5 millions de lignes lues par jour). Scores et départs sont rangés ensemble dans l'ordre où ils sont arrivés :
// un départ (apres = plus grand id de score à ce moment) passe avant tout score d'id plus grand (clés 2 × id et 2 × apres + 1).
// Pour chaque score : k = départs du joueur sur ce jeu avant lui, m = ceux d'après l'heure des essais bonus,
// n = son rang d'essai (k, plus les scores arrivés sans aucun départ avant eux : avant le 3/12, ou envoi raté).
// parti = jour du dernier départ avant ce score (pour une partie commencée le 25 et finie après minuit : voir quete).
// jeux(a) : condition SQL sur la table d'alias a (jeu et ouverture de la porte) ; bonus(a) : heure des essais bonus.
// Une partie rendue (RENDUES : plantage) est ignorée : son départ ne prend plus de place.
const sqlRendues = RENDUES.map((r) => ` AND NOT (d.id = ${Number(r.depart)} AND d.jeu = '${r.jeu}')`).join('');
function sqlEssais(jeux, bonus = () => "'9999'") {
    return `SELECT e.*, e.k + SUM(CASE WHEN e.k = 0 THEN 1 ELSE 0 END) OVER (PARTITION BY e.jeu, e.joueur ORDER BY e.id ROWS UNBOUNDED PRECEDING) AS n FROM (
        SELECT v.*, SUM(v.dep) OVER w AS k, SUM(v.depb) OVER w AS m, MAX(CASE WHEN v.dep = 1 THEN v.jour END) OVER w AS parti FROM (
            SELECT s.id, s.jeu, s.joueur, s.score, s.jour, s.id * 2 AS cle, 0 AS dep, 0 AS depb FROM scores s WHERE ${jeux('s')}
            UNION ALL
            SELECT NULL, d.jeu, d.joueur, NULL, d.jour, d.apres * 2 + 1, 1, CASE WHEN d.cree >= ${bonus('d')} THEN 1 ELSE 0 END FROM departs d WHERE ${jeux('d')}${sqlRendues}
        ) v WINDOW w AS (PARTITION BY v.jeu, v.joueur ORDER BY v.cle ROWS UNBOUNDED PRECEDING)
    ) e WHERE e.dep = 0`;
}
function sqlOfficiel(jeu) {
    const o = OFFICIEL[jeu];
    return `SELECT joueur, ${auMoins(jeu) ? 'MIN' : 'MAX'}(score) AS score FROM (${sqlEssais((a) => `${a}.jeu = ?1 AND ${a}.jour >= '${o.depuis}'`, () => (o.bonus ? `'${o.bonus.depuis}'` : "'9999'"))}) WHERE ${sqlCompte(o)} GROUP BY joueur`;
}
const SQL_DEPARTS = `CREATE TABLE IF NOT EXISTS departs (
    id INTEGER PRIMARY KEY, joueur INTEGER NOT NULL REFERENCES joueurs(id) ON DELETE CASCADE, jeu TEXT NOT NULL,
    jour TEXT NOT NULL, apres INTEGER NOT NULL, cree TEXT NOT NULL DEFAULT (datetime('now')))`;
// La table se crée toute seule (rien à coller dans la console D1), une fois par instance du serveur
let departsPrets = null;
// Une petite mémoire dans le serveur (l'isolat qui répond) : les rechargements des classements de tous les joueurs se partagent
// un même calcul pendant quelques secondes. Un score qui arrive efface ce qui le concerne (oublierMemo). CACHE_MS = 0 : sans mémoire.
const MEMO = new Map();
async function memo(env, cle, ms, calcul) {
    const duree = env.CACHE_MS != null ? Number(env.CACHE_MS) : ms;
    const h = MEMO.get(cle), t = Date.now();
    if (duree > 0 && h && h.db === env.DB && t - h.t < duree) return h.v;
    const v = await calcul();
    if (duree > 0) { if (MEMO.size > 200) MEMO.clear(); MEMO.set(cle, { t, v, db: env.DB }); }
    return v;
}
const oublierMemo = (jeu) => { for (const k of MEMO.keys()) if (k.startsWith('quete|') || k.startsWith(`liste|${jeu}|`)) MEMO.delete(k); };
// La liste d'un onglet (officiel ou du jour) : chaque joueur une fois, du meilleur au moins bon, avec son pseudo
function listePortee(env, jeu, portee, jour) {
    return memo(env, `liste|${jeu}|${portee}|${portee === 'officiel' ? '' : jour}`, 20000, async () => {
        const q = env.DB.prepare(`SELECT d.joueur, d.score, j.pseudo FROM (${sqlPortee(jeu, portee)}) d JOIN joueurs j ON j.id = d.joueur ORDER BY d.score ${sens(jeu)}`);
        return (await (portee === 'officiel' ? q.bind(jeu) : q.bind(jeu, jour)).all()).results;
    });
}
// rang qu'aurait un score dans une liste (1 + ceux qui font mieux)
const rangDans = (jeu, liste, score) => 1 + liste.filter((t) => estMieux(jeu, t.score, score)).length;

async function tableDeparts(env) {
    if (departsPrets === env.DB) return;
    await env.DB.batch([env.DB.prepare(SQL_DEPARTS), env.DB.prepare('CREATE INDEX IF NOT EXISTS departs_jeu ON departs (jeu, joueur)'),
        env.DB.prepare('CREATE INDEX IF NOT EXISTS departs_joueur ON departs (joueur, cree)')]); // le rythme des départs, sans lire toute la table
    departsPrets = env.DB;
}
async function depart(env, request) {
    const joueur = await joueurDuJeton(env, request);
    if (!joueur) return erreur('Pseudo inconnu : choisis-en un pour entrer au classement.', 401);
    const corps = await lireCorps(request);
    if (!corps) return erreur('Requête illisible.');
    const p = DOORS.find((d) => d.game === corps.jeu);
    if (!p || !OFFICIEL[p.game]) return erreur('Jeu inconnu.');
    const now = env.MAINTENANT ? new Date(env.MAINTENANT) : new Date(); // MAINTENANT : pour les tests
    // porte pas encore ouverte (adresse directe /tour…) ou quête finie : partie d'entraînement, rien à compter
    if (now < day(p.d) || now >= QUEST_UNTIL) return json({ compte: false });
    const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM departs WHERE joueur = ? AND cree > datetime('now', '-10 minutes')").bind(joueur.id).first();
    if (r.n >= 3 * ENVOIS_MAX) return erreur('Doucement ! Trop de parties commencées d\'un coup, réessaie dans quelques minutes.', 429);
    await env.DB.prepare('INSERT INTO departs (joueur, jeu, jour, apres) VALUES (?1, ?2, ?3, (SELECT COALESCE(MAX(id), 0) FROM scores))')
        .bind(joueur.id, p.game, parisJour(now)).run();
    return json({ compte: true });
}
// GET /api/essais?jeu=… (+ jeton) : pour une porte à essais bonus, combien de parties ce joueur avait commencées avant leur heure
// (le site en déduit ses places officielles, comme le serveur : voir sqlCompte)
async function essaisAvant(env, request, url) {
    const joueur = await joueurDuJeton(env, request);
    if (!joueur) return erreur('Pseudo inconnu.', 401);
    const o = OFFICIEL[url.searchParams.get('jeu')];
    if (!o) return erreur('Jeu inconnu.');
    if (!o.bonus) return json({ avant: null });
    const r = await env.DB.prepare(`SELECT
        (SELECT COUNT(*) FROM departs d WHERE d.joueur = ?1 AND d.jeu = ?2 AND d.jour >= ?3 AND d.cree < ?4) +
        (SELECT COUNT(*) FROM scores s WHERE s.joueur = ?1 AND s.jeu = ?2 AND s.jour >= ?3 AND s.cree < ?4
            AND NOT EXISTS (SELECT 1 FROM departs d WHERE d.joueur = s.joueur AND d.jeu = s.jeu AND d.jour >= ?3 AND d.apres < s.id)) AS avant`)
        .bind(joueur.id, url.searchParams.get('jeu'), o.depuis, o.bonus.depuis).first();
    return json({ avant: r.avant, depuis: o.bonus.depuis });
}
const porteeDe = (jeu, brut) => (brut === 'officiel' && OFFICIEL[jeu] ? 'officiel' : brut === 'jour' ? 'jour' : 'tout');
const sqlPortee = (jeu, portee) => (portee === 'officiel' ? sqlOfficiel(jeu) : sqlDuJour(jeu));
const auMoins = (jeu) => Object.prototype.hasOwnProperty.call(CHRONOS, jeu);
// « meilleur que » selon le jeu : > pour les points, < pour les temps
const mieux = (jeu) => (auMoins(jeu) ? '<' : '>');
const sens = (jeu) => (auMoins(jeu) ? 'ASC' : 'DESC');
const scoreValide = (jeu, score) => Number.isFinite(score) && score > 0 && score <= JEUX[jeu] && (!auMoins(jeu) || score >= CHRONOS[jeu].min);
const estMieux = (jeu, a, b) => (auMoins(jeu) ? a < b : a > b);
const TOP = 10;
const ENVOIS_MAX = 20; // parties enregistrées au plus par joueur et par tranche de 10 minutes

const MOTS_INTERDITS = ['admin', 'moderateur', 'connard', 'connasse', 'salope', 'pute', 'encule', 'enculé', 'merde', 'nazi', 'hitler', 'bite', 'couille', 'pd', 'negro', 'nègre', 'fdp', 'ntm'];

const json = (data, status = 200, extra = {}) =>
    new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra } });
const erreur = (message, status = 400) => json({ erreur: message }, status);

export function parisJour(now = new Date()) {
    return new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

// « Zoé  B. » et « zoe b » sont le même pseudo
export function cleDuPseudo(p) {
    return p.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function pseudoValide(brut) {
    if (typeof brut !== 'string') return { erreur: 'Choisis un pseudo.' };
    const pseudo = brut.normalize('NFC').replace(/\s+/g, ' ').trim();
    if (pseudo.length < 2 || pseudo.length > 20) return { erreur: 'Ton pseudo doit faire entre 2 et 20 caractères.' };
    if (!/^[\p{L}\p{N} ._'’-]+$/u.test(pseudo)) return { erreur: 'Lettres, chiffres, espaces et . _ - \' seulement.' };
    const cle = cleDuPseudo(pseudo);
    if (cle.length < 2) return { erreur: 'Il faut au moins deux lettres ou chiffres.' };
    if (MOTS_INTERDITS.some((m) => cle.includes(cleDuPseudo(m)) && (cleDuPseudo(m).length > 3 || cle === cleDuPseudo(m)))) return { erreur: 'Ce pseudo n\'est pas possible, choisis-en un autre.' };
    return { pseudo, cle };
}

async function empreinte(texte) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function aleatoire(n, alphabet) {
    const v = crypto.getRandomValues(new Uint8Array(n));
    return [...v].map((x) => alphabet[x % alphabet.length]).join('');
}
const nouveauJeton = () => aleatoire(40, 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789');
// code lisible à recopier : 8 lettres sans 0/O ni 1/I
const nouveauCode = () => aleatoire(8, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789');
const normCode = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

async function lireCorps(request) {
    try {
        const t = await request.text();
        if (t.length > 2000) return null;
        return JSON.parse(t);
    } catch {
        return null;
    }
}

async function joueurDuJeton(env, request) {
    const h = request.headers.get('Authorization') || '';
    const jeton = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
    if (!jeton || jeton.length > 100) return null;
    return env.DB.prepare('SELECT j.id, j.pseudo FROM cles c JOIN joueurs j ON j.id = c.joueur WHERE c.jeton = ?').bind(await empreinte(jeton)).first();
}

async function verifierCaptcha(env, jeton, request) {
    if (!env.TURNSTILE_SECRET) return true; // captcha pas encore configuré : on laisse passer
    if (!jeton) return false;
    const form = new FormData();
    form.append('secret', env.TURNSTILE_SECRET);
    form.append('response', jeton);
    const ip = request.headers.get('CF-Connecting-IP');
    if (ip) form.append('remoteip', ip);
    try {
        const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
        const d = await r.json();
        return !!d.success;
    } catch {
        return false;
    }
}

// ------------------------------------------------------------------ les routes

async function creerPseudo(env, request) {
    const corps = await lireCorps(request);
    if (!corps) return erreur('Requête illisible.');
    const v = pseudoValide(corps.pseudo);
    if (v.erreur) return erreur(v.erreur);
    if (!(await verifierCaptcha(env, corps.captcha, request))) return erreur('La vérification anti-robot a échoué, réessaie.', 403);
    const deja = await env.DB.prepare('SELECT id FROM joueurs WHERE pseudo_cle = ?').bind(v.cle).first();
    if (deja) return erreur('Ce pseudo est déjà pris. Si c\'est le tien, utilise ton code pour le retrouver.', 409);
    const jeton = nouveauJeton(), code = nouveauCode();
    let id;
    try {
        id = (await env.DB.prepare('INSERT INTO joueurs (pseudo, pseudo_cle, code) VALUES (?, ?, ?) RETURNING id')
            .bind(v.pseudo, v.cle, await empreinte(code)).first()).id;
    } catch {
        return erreur('Ce pseudo vient d\'être pris, choisis-en un autre.', 409);
    }
    await env.DB.prepare('INSERT INTO cles (jeton, joueur) VALUES (?, ?)').bind(await empreinte(jeton), id).run();
    return json({ pseudo: v.pseudo, jeton, code: code.slice(0, 4) + '-' + code.slice(4) });
}

async function retrouver(env, request) {
    const corps = await lireCorps(request);
    if (!corps || typeof corps.pseudo !== 'string') return erreur('Requête illisible.');
    const j = await env.DB.prepare('SELECT id, pseudo, code FROM joueurs WHERE pseudo_cle = ?').bind(cleDuPseudo(corps.pseudo)).first();
    if (!j || j.code !== (await empreinte(normCode(corps.code)))) return erreur('Pseudo ou code incorrect.', 403);
    // une clé de plus pour ce nouvel appareil ; les autres appareils gardent la leur
    const jeton = nouveauJeton();
    await env.DB.prepare('INSERT INTO cles (jeton, joueur) VALUES (?, ?)').bind(await empreinte(jeton), j.id).run();
    return json({ pseudo: j.pseudo, jeton });
}

async function rangTout(env, jeu, score) {
    const r = await env.DB.prepare(`SELECT (SELECT COUNT(*) FROM records WHERE jeu = ?1 AND score ${mieux(jeu)} ?2) + 1 AS rang, (SELECT COUNT(*) FROM records WHERE jeu = ?1) AS total`)
        .bind(jeu, score).first();
    return { rang: r.rang, total: r.total };
}

// Scores du jour retenus : le meilleur de chaque joueur, ou son premier essai pour les jeux de la quête
function sqlDuJour(jeu) {
    return PREMIER_ESSAI.has(jeu)
        ? 'SELECT s.joueur, s.score FROM scores s WHERE s.id IN (SELECT MIN(id) FROM scores WHERE jeu = ?1 AND jour = ?2 GROUP BY joueur)'
        : `SELECT s.joueur, ${auMoins(jeu) ? 'MIN' : 'MAX'}(s.score) AS score FROM scores s WHERE s.jeu = ?1 AND s.jour = ?2 GROUP BY s.joueur`;
}

async function rangJour(env, jeu, jour, score) {
    const r = await env.DB.prepare(`SELECT (SELECT COUNT(*) FROM (${sqlDuJour(jeu)}) WHERE score ${mieux(jeu)} ?3) + 1 AS rang, (SELECT COUNT(*) FROM (${sqlDuJour(jeu)})) AS total`)
        .bind(jeu, jour, score).first();
    return { rang: r.rang, total: r.total };
}

async function envoyerScore(env, request, url) {
    const joueur = await joueurDuJeton(env, request);
    if (!joueur) return erreur('Pseudo inconnu : choisis-en un pour entrer au classement.', 401);
    const corps = await lireCorps(request);
    if (!corps) return erreur('Requête illisible.');
    const { jeu } = corps;
    const score = Math.round(Number(corps.score));
    if (!Object.prototype.hasOwnProperty.call(JEUX, jeu)) return erreur('Jeu inconnu.');
    if (!scoreValide(jeu, score)) return erreur('Score refusé.');
    const ferme = pasEncoreOuvert(env, url, jeu);
    if (ferme) return erreur(ferme, 403);
    // une seule requête pour le rythme d'envoi et l'ancien record
    const etat = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM scores WHERE joueur = ?1 AND cree > datetime('now', '-10 minutes')) AS n, (SELECT score FROM records WHERE jeu = ?2 AND joueur = ?1) AS avant")
        .bind(joueur.id, jeu).first();
    if (etat.n >= ENVOIS_MAX) return erreur('Doucement ! Trop de parties envoyées d\'un coup, réessaie dans quelques minutes.', 429);
    const jour = parisJour();
    const avant = etat.avant == null ? null : { score: etat.avant };
    const record = !avant || estMieux(jeu, score, avant.score);
    const ecritures = [env.DB.prepare('INSERT INTO scores (joueur, jeu, score, jour) VALUES (?, ?, ?, ?)').bind(joueur.id, jeu, score, jour)];
    if (record) {
        ecritures.push(env.DB.prepare(`INSERT INTO records (jeu, joueur, score, quand) VALUES (?1, ?2, ?3, datetime('now')) ON CONFLICT (jeu, joueur) DO UPDATE SET score = excluded.score, quand = excluded.quand WHERE excluded.score ${mieux(jeu)} records.score`)
            .bind(jeu, joueur.id, score));
    }
    await env.DB.batch(ecritures);
    oublierMemo(jeu);
    const meilleur = record ? score : avant.score;
    const m = mieux(jeu);
    const portee = porteeDe(jeu, corps.portee);
    // le rang « Toujours » (records, indexés) ; l'onglet de la porte ou du jour : sa liste, calculée une fois
    const r = await env.DB.prepare(`SELECT (SELECT COUNT(*) FROM records WHERE jeu = ?1 AND score ${m} ?2) + 1 AS rang, (SELECT COUNT(*) FROM records WHERE jeu = ?1) AS total`)
        .bind(jeu, meilleur).first();
    const liste = portee === 'tout' ? null : await listePortee(env, jeu, portee, jour);
    const mien = liste ? liste.find((t) => t.joueur === joueur.id) : null;
    if (liste) { r.jscore = mien ? mien.score : null; r.jtotal = liste.length; r.jrang = mien ? rangDans(jeu, liste, mien.score) : liste.length + 1; }
    // et le classement à afficher tout de suite, pour éviter un deuxième appel
    const top = liste ? liste.slice(0, TOP).map((t, i) => ({ rang: i + 1, pseudo: t.pseudo, score: t.score, moi: t.joueur === joueur.id })) : await topListe(env, jeu, portee, jour, joueur.id);
    const moi = portee === 'tout' ? { pseudo: joueur.pseudo, score: meilleur, rang: r.rang } : { pseudo: joueur.pseudo, score: r.jscore ?? score, rang: r.jrang };
    return json({
        pseudo: joueur.pseudo, score, record, meilleur, rang: r.rang, total: r.total,
        jour: { rang: r.jrang, total: r.jtotal, score: r.jscore ?? score },
        classement: { jeu, portee, jour, top, total: portee === 'tout' ? r.total : r.jtotal, moi, potentiel: null }
    });
}

async function topListe(env, jeu, portee, jour, joueurId) {
    const r = portee === 'tout'
        ? await env.DB.prepare(`SELECT j.pseudo, r.score, r.joueur FROM records r JOIN joueurs j ON j.id = r.joueur WHERE r.jeu = ? ORDER BY r.score ${sens(jeu)}, r.quand ASC LIMIT ?`).bind(jeu, TOP).all()
        : await env.DB.prepare(`SELECT j.pseudo, d.score, d.joueur FROM (${sqlPortee(jeu, portee)}) d JOIN joueurs j ON j.id = d.joueur ORDER BY d.score ${sens(jeu)} LIMIT ?3`).bind(jeu, jour, TOP).all();
    return r.results.map((t, i) => ({ rang: i + 1, pseudo: t.pseudo, score: t.score, moi: joueurId != null && t.joueur === joueurId }));
}

// Les records déjà faits avant le classement (gardés dans le navigateur) : ajoutés au classement « Toujours » seulement.
// Repasser un import ne fait que garder le meilleur ; chaque valeur est bornée comme un score normal.
async function importer(env, request, url) {
    const joueur = await joueurDuJeton(env, request);
    if (!joueur) return erreur('Pseudo inconnu.', 401);
    const corps = await lireCorps(request);
    const recs = corps && corps.records;
    if (!recs || typeof recs !== 'object' || Array.isArray(recs)) return erreur('Requête illisible.');
    const ecritures = [];
    const gardes = [];
    for (const [jeu, brut] of Object.entries(recs).slice(0, 40)) {
        if (!Object.prototype.hasOwnProperty.call(JEUX, jeu) || pasEncoreOuvert(env, url, jeu)) continue;
        const score = Math.round(Number(brut));
        if (!scoreValide(jeu, score)) continue;
        gardes.push(jeu);
        ecritures.push(env.DB.prepare(`INSERT INTO records (jeu, joueur, score, quand) VALUES (?1, ?2, ?3, datetime('now')) ON CONFLICT (jeu, joueur) DO UPDATE SET score = excluded.score, quand = excluded.quand WHERE excluded.score ${mieux(jeu)} records.score`)
            .bind(jeu, joueur.id, score));
    }
    if (ecritures.length) await env.DB.batch(ecritures);
    return json({ importes: gardes });
}

async function classement(env, request, url) {
    const jeu = url.searchParams.get('jeu');
    if (!Object.prototype.hasOwnProperty.call(JEUX, jeu)) return erreur('Jeu inconnu.');
    const portee = porteeDe(jeu, url.searchParams.get('portee'));
    const jour = parisJour();
    const joueur = await joueurDuJeton(env, request);
    const brut = Math.round(Number(url.searchParams.get('score')));
    const essai = scoreValide(jeu, brut) ? brut : null;
    if (portee !== 'tout') {
        // onglets officiel et du jour : la liste est calculée une fois (et partagée quelques secondes), tout le reste s'en déduit
        const liste = await listePortee(env, jeu, portee, jour);
        const mien = joueur ? liste.find((t) => t.joueur === joueur.id) : null;
        const top = liste.slice(0, TOP).map((t, i) => ({ rang: i + 1, pseudo: t.pseudo, score: t.score, moi: !!joueur && t.joueur === joueur.id }));
        const moi = mien ? { pseudo: joueur.pseudo, score: mien.score, rang: rangDans(jeu, liste, mien.score) } : null;
        return json({ jeu, portee, jour, top, total: liste.length, moi, potentiel: essai == null ? null : rangDans(jeu, liste, essai) });
    }
    const top = await topListe(env, jeu, portee, jour, joueur ? joueur.id : null);
    // une seule requête pour le total, ma place et la place qu'aurait un score pas encore envoyé (« tu serais 3e »)
    const m = mieux(jeu);
    const source = portee === 'tout' ? 'SELECT joueur, score FROM records WHERE jeu = ?1' : sqlPortee(jeu, portee);
    const r = await env.DB.prepare(`WITH d AS (${source})
        SELECT (SELECT COUNT(*) FROM d) AS total,
               (SELECT score FROM d WHERE joueur = ?3) AS mon_score,
               (SELECT COUNT(*) FROM d WHERE score ${m} (SELECT score FROM d WHERE joueur = ?3)) + 1 AS mon_rang,
               (SELECT COUNT(*) FROM d WHERE score ${m} ?4) + 1 AS potentiel`)
        .bind(jeu, jour, joueur ? joueur.id : -1, essai ?? 0).first();
    const moi = joueur && r.mon_score != null ? { pseudo: joueur.pseudo, score: r.mon_score, rang: r.mon_rang } : null;
    return json({ jeu, portee, jour, top, total: r.total, moi, potentiel: essai == null ? null : r.potentiel });
}

// Avis demandés à quelqu'un avant un jeu (« Laura, tu as pensé quoi de Hunger Games ? ») : une note de 1 à 5 et un commentaire.
// Même base que les scores ; la table se crée toute seule à la première réponse (rien à coller dans la console).
const QUESTIONS_AVIS = { 'hunger-games': { pour: 'Laura', max: 40 } };
const SQL_AVIS = `CREATE TABLE IF NOT EXISTS avis (
    id INTEGER PRIMARY KEY, question TEXT NOT NULL, pseudo TEXT NOT NULL, joueur TEXT, jeu TEXT,
    note INTEGER NOT NULL, commentaire TEXT NOT NULL DEFAULT '', jour TEXT NOT NULL, cree TEXT NOT NULL DEFAULT (datetime('now')))`;
async function avis(env, request) {
    const corps = await lireCorps(request);
    if (!corps) return erreur('Requête illisible.');
    const q = QUESTIONS_AVIS[corps.question];
    if (!q) return erreur('Question inconnue.');
    const note = Math.round(Number(corps.note));
    if (!(note >= 1 && note <= 5)) return erreur('Choisis une note de 1 à 5 étoiles.');
    const commentaire = typeof corps.commentaire === 'string' ? corps.commentaire.trim().slice(0, 600) : '';
    const jeu = typeof corps.jeu === 'string' && Object.prototype.hasOwnProperty.call(JEUX, corps.jeu) ? corps.jeu : null;
    await env.DB.prepare(SQL_AVIS).run();
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM avis WHERE question = ?').bind(corps.question).first();
    if (n.n >= q.max) return erreur('Merci, on a déjà assez de réponses à cette question !', 429);
    // pseudo = la personne à qui la question est posée ; joueur = le pseudo du classement de ce navigateur, s'il y en a un
    const joueur = await joueurDuJeton(env, request);
    await env.DB.prepare('INSERT INTO avis (question, pseudo, joueur, jeu, note, commentaire, jour) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)')
        .bind(corps.question, q.pour, joueur ? joueur.pseudo : null, jeu, note, commentaire, parisJour()).run();
    return json({ ok: true });
}

// Votes (demande du commanditaire, 22/12) : une voix par pseudo, sinon par navigateur ; revoter remplace sa voix.
// La lecture ne donne que des totaux, jamais qui a voté quoi.
const SONDAGES = { bigpapa: { choix: ['23', '24'], fin: '2026-12-23T09:00:00+01:00', max: 400 } };
const SQL_VOTES = `CREATE TABLE IF NOT EXISTS votes (
    sondage TEXT NOT NULL, votant TEXT NOT NULL, choix TEXT NOT NULL, quand TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY (sondage, votant))`;
async function voteEnvoi(env, request) {
    const corps = await lireCorps(request);
    if (!corps) return erreur('Requête illisible.');
    const s = Object.prototype.hasOwnProperty.call(SONDAGES, corps.sondage) ? SONDAGES[corps.sondage] : null;
    if (!s || !s.choix.includes(corps.choix)) return erreur('Choix inconnu.');
    if (!/^[a-f0-9]{24}$/.test(String(corps.votant))) return erreur('Requête illisible.');
    if (VOTE || (env.MAINTENANT ? new Date(env.MAINTENANT) : new Date()) >= new Date(s.fin)) return erreur('Le vote est terminé, merci !', 403);
    await env.DB.prepare(SQL_VOTES).run();
    const joueur = await joueurDuJeton(env, request);
    const nav = `n:${corps.votant}`, qui = joueur ? `j:${joueur.id}` : nav;
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM votes WHERE sondage = ?').bind(corps.sondage).first();
    if (n.n >= s.max) return erreur('Merci, on a déjà assez de réponses !', 429);
    const suite = [env.DB.prepare(`INSERT INTO votes (sondage, votant, choix) VALUES (?1, ?2, ?3)
        ON CONFLICT (sondage, votant) DO UPDATE SET choix = excluded.choix, quand = datetime('now')`).bind(corps.sondage, qui, corps.choix)];
    // il avait voté sans pseudo dans ce navigateur : une seule voix
    if (joueur) suite.push(env.DB.prepare('DELETE FROM votes WHERE sondage = ? AND votant = ?').bind(corps.sondage, nav));
    await env.DB.batch(suite);
    return json({ ok: true });
}
async function voteLecture(env, url) {
    const id = url.searchParams.get('sondage');
    if (!Object.prototype.hasOwnProperty.call(SONDAGES, id)) return erreur('Vote inconnu.', 404);
    await env.DB.prepare(SQL_VOTES).run();
    const r = await env.DB.prepare("SELECT choix, COUNT(*) AS n, SUM(CASE WHEN votant LIKE 'j:%' THEN 1 ELSE 0 END) AS j FROM votes WHERE sondage = ? GROUP BY choix").bind(id).all();
    const choix = Object.fromEntries(SONDAGES[id].choix.map((c) => [c, 0]));
    let total = 0, avecPseudo = 0;
    for (const t of r.results) { choix[t.choix] = t.n; total += t.n; avecPseudo += t.j; }
    return json({ sondage: id, total, avecPseudo, choix });
}

// Le classement de la quête : pour chaque porte ouverte, les joueurs sont classés sur leur score officiel ;
// la place rapporte round(100 × (N − place + 1) / N) points (N = joueurs classés sur cette porte), additionnés sur toutes les portes.
// Éclats : ceux des portes où le joueur a fini au moins une partie (le site, lui, compte aussi les codes de passage).
// Malus (MALUS dans calendar.js) : jusqu'au 25, tout est comme ci-dessus. Ensuite, pour chaque porte :
//   - les points gagnés jusqu'au 25 sont acquis : places comptées entre les seuls scores faits à temps, un rattrapage ne les baisse pas ;
//   - un essai officiel joué à partir du 26 rapporte round(80 % des points de sa place au classement officiel complet) ;
//   - le joueur garde le meilleur des deux : rejouer après le 25 ne fait jamais perdre de points.
// Sans la première règle, sur une porte à 3 joueurs, un rattrapage gagnant (80) passerait devant l'ancien premier (75).
// Une partie commencée le 25 et finie le 26 est à temps (`parti`).
const VEILLE_MALUS = new Date(Date.parse(MALUS.depuis + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10);
const enRetard = (t) => t.jour >= MALUS.depuis && !(t.jour === MALUS.depuis && t.parti === VEILLE_MALUS);
const pointsDePlace = (n, rang) => Math.round(100 * (n - rang + 1) / n);
export async function quete(env, now = new Date()) {
    const portes = DOORS.filter((p) => p.shards && now >= day(p.d) && JEUX[p.game]); // un jeu bonus (aucun éclat) ne compte pas
    if (!portes.length) return json({ joueurs: [] });
    await tableDeparts(env);
    const ids = portes.map((p) => `'${p.game}'`).join(', ');
    // l'ouverture de chaque porte (les essais ne comptent qu'à partir d'elle) ; n = rang d'essai (voir sqlEssais)
    const depuis = (a) => `CASE ${a}.jeu ${portes.map((p) => `WHEN '${p.game}' THEN '${OFFICIEL[p.game].depuis}'`).join(' ')} END`;
    const bonus = (a) => `CASE ${a}.jeu ${portes.map((p) => `WHEN '${p.game}' THEN '${OFFICIEL[p.game].bonus ? OFFICIEL[p.game].bonus.depuis : '9999'}'`).join(' ')} END`;
    // tous les joueurs se partagent ce calcul pendant 30 s (refait dès qu'un score d'une porte arrive : voir envoyerScore)
    const r = await memo(env, `quete|${portes.map((p) => p.d).join(',')}`, 30000, async () => (await env.DB.prepare(`SELECT e.jeu, e.joueur, e.score, e.jour, e.n, e.m, e.parti, j.pseudo
        FROM (${sqlEssais((a) => `${a}.jeu IN (${ids}) AND ${a}.jour >= ${depuis(a)}`, bonus)}) e JOIN joueurs j ON j.id = e.joueur ORDER BY e.id`).all()));
    const par = new Map(); // jeu → (joueur → { temps, tard } : son meilleur essai officiel jusqu'au 25, et depuis)
    const pseudos = new Map();
    for (const t of r.results) {
        const o = OFFICIEL[t.jeu];
        if (!o || t.jour < o.depuis || !compte(o, t.n, t.m)) continue;
        pseudos.set(t.joueur, t.pseudo);
        if (!par.has(t.jeu)) par.set(t.jeu, new Map());
        const m = par.get(t.jeu);
        if (!m.has(t.joueur)) m.set(t.joueur, { temps: null, tard: null });
        const l = m.get(t.joueur), k = enRetard(t) ? 'tard' : 'temps';
        if (l[k] == null || estMieux(t.jeu, t.score, l[k])) l[k] = t.score;
    }
    const tot = new Map();
    for (const p of portes) {
        const m = par.get(p.game);
        if (!m) continue;
        const lignes = [...m].map(([joueur, l]) => ({ joueur, ...l, score: l.temps == null || (l.tard != null && estMieux(p.game, l.tard, l.temps)) ? l.tard : l.temps }));
        const aTemps = lignes.filter((l) => l.temps != null);
        lignes.forEach((l) => {
            // place = 1 + ceux qui font mieux (ex aequo : même place)
            const acquis = l.temps == null ? 0 : pointsDePlace(aTemps.length, 1 + aTemps.filter((x) => estMieux(p.game, x.temps, l.temps)).length);
            const rattrape = l.tard == null ? 0 : Math.round(MALUS.part * pointsDePlace(lignes.length, 1 + lignes.filter((x) => x !== l && estMieux(p.game, x.score, l.tard)).length));
            const t = tot.get(l.joueur) || { pseudo: pseudos.get(l.joueur), points: 0, eclats: 0, portes: 0, tard: 0 };
            t.points += Math.max(acquis, rattrape); t.eclats += p.shards; t.portes += 1;
            if (rattrape > acquis) t.tard += 1;
            tot.set(l.joueur, t);
        });
    }
    const joueurs = [...tot.values()].sort((a, b) => b.points - a.points || b.eclats - a.eclats).slice(0, 50);
    return json({ joueurs });
}

async function admin(env, request) {
    if (!env.ADMIN_KEY || request.headers.get('X-Admin-Key') !== env.ADMIN_KEY) return erreur('Accès refusé.', 403);
    const corps = await lireCorps(request);
    if (!corps) return erreur('Requête illisible.');
    if (corps.action === 'effacer-pseudo' && typeof corps.pseudo === 'string') {
        const cle = cleDuPseudo(corps.pseudo);
        const j = await env.DB.prepare('SELECT id FROM joueurs WHERE pseudo_cle = ?').bind(cle).first();
        if (!j) return erreur('Pseudo introuvable.', 404);
        await env.DB.batch([
            env.DB.prepare('DELETE FROM scores WHERE joueur = ?').bind(j.id),
            env.DB.prepare('DELETE FROM records WHERE joueur = ?').bind(j.id),
            env.DB.prepare('DELETE FROM cles WHERE joueur = ?').bind(j.id),
            env.DB.prepare('DELETE FROM joueurs WHERE id = ?').bind(j.id)
        ]);
        return json({ ok: true });
    }
    if (corps.action === 'effacer-scores' && typeof corps.pseudo === 'string' && JEUX[corps.jeu]) {
        const j = await env.DB.prepare('SELECT id FROM joueurs WHERE pseudo_cle = ?').bind(cleDuPseudo(corps.pseudo)).first();
        if (!j) return erreur('Pseudo introuvable.', 404);
        await env.DB.batch([
            env.DB.prepare('DELETE FROM scores WHERE joueur = ? AND jeu = ?').bind(j.id, corps.jeu),
            env.DB.prepare('DELETE FROM records WHERE joueur = ? AND jeu = ?').bind(j.id, corps.jeu)
        ]);
        return json({ ok: true });
    }
    if (corps.action === 'avis') {
        await env.DB.prepare(SQL_AVIS).run();
        const r = await env.DB.prepare('SELECT * FROM avis ORDER BY id DESC').all();
        return json({ avis: r.results });
    }
    return erreur('Action inconnue.');
}

// Fantômes du Col du Fuji : le parcours du record de chaque joueur (10 positions par seconde), pour courir contre le n° 1
// d'un circuit. Table créée par l'API au premier usage (rien à coller dans la console). Un fantôme n'est gardé que s'il
// correspond exactement au record du joueur, et n'est servi que tant que ce record tient (sinon le suivant prend la place).
const FANTOMES = /^fuji(-\d{1,2})?$/;
const SQL_FANTOMES = `CREATE TABLE IF NOT EXISTS fantomes (
    jeu TEXT NOT NULL, joueur INTEGER NOT NULL REFERENCES joueurs(id) ON DELETE CASCADE, temps INTEGER NOT NULL,
    data TEXT NOT NULL, quand TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY (jeu, joueur))`;
const FANTOME_MAX = 150000; // octets : 3 tours d'environ 3 min font 40 ko
async function envoyerFantome(env, request, url) {
    const joueur = await joueurDuJeton(env, request);
    if (!joueur) return erreur('Pseudo inconnu.', 401);
    let corps = null;
    try {
        const t = await request.text();
        if (t.length > FANTOME_MAX) return erreur('Fantôme trop lourd.', 413);
        corps = JSON.parse(t);
    } catch { /* illisible */ }
    if (!corps) return erreur('Requête illisible.');
    const { jeu } = corps;
    if (!FANTOMES.test(String(jeu)) || !Object.prototype.hasOwnProperty.call(JEUX, jeu)) return erreur('Jeu inconnu.');
    const ferme = pasEncoreOuvert(env, url, jeu);
    if (ferme) return erreur(ferme, 403);
    const score = Math.round(Number(corps.score));
    const g = corps.data || {};
    const n = Array.isArray(g.pr) ? g.pr.length : 0;
    const nombres = (a) => Array.isArray(a) && a.length === n && a.every((v) => typeof v === 'number' && Number.isFinite(v));
    if (n < 50 || n > 9000 || !nombres(g.pr) || !nombres(g.d) || !nombres(g.psi)) return erreur('Fantôme illisible.');
    // 10 positions par seconde : sa durée doit coller au chrono
    if (Math.abs(n / 10 - score / 100) > 1.5) return erreur('Le fantôme ne correspond pas au chrono.');
    const r = await env.DB.prepare('SELECT score FROM records WHERE jeu = ? AND joueur = ?').bind(jeu, joueur.id).first();
    if (!r || r.score !== score) return erreur('Ce chrono n\'est pas ton record.', 409);
    const data = JSON.stringify({ car: String(g.car || '').slice(0, 12), pr: g.pr, d: g.d, psi: g.psi });
    await env.DB.prepare(SQL_FANTOMES).run();
    await env.DB.prepare(`INSERT INTO fantomes (jeu, joueur, temps, data, quand) VALUES (?1, ?2, ?3, ?4, datetime('now'))
        ON CONFLICT (jeu, joueur) DO UPDATE SET temps = excluded.temps, data = excluded.data, quand = excluded.quand`).bind(jeu, joueur.id, score, data).run();
    return json({ ok: true });
}
async function fantome(env, url) {
    const jeu = url.searchParams.get('jeu');
    if (!FANTOMES.test(String(jeu)) || !Object.prototype.hasOwnProperty.call(JEUX, jeu)) return erreur('Jeu inconnu.');
    await env.DB.prepare(SQL_FANTOMES).run();
    const f = await env.DB.prepare(`SELECT f.temps, f.data, f.joueur, j.pseudo FROM fantomes f
        JOIN records r ON r.jeu = f.jeu AND r.joueur = f.joueur AND r.score = f.temps JOIN joueurs j ON j.id = f.joueur
        WHERE f.jeu = ? ORDER BY f.temps ASC, f.quand ASC LIMIT 1`).bind(jeu).first();
    if (!f) return json({ jeu, data: null });
    const premier = await env.DB.prepare(`SELECT joueur FROM records WHERE jeu = ? ORDER BY score ${sens(jeu)}, quand ASC LIMIT 1`).bind(jeu).first();
    return json({ jeu, pseudo: f.pseudo, temps: f.temps, premier: !!premier && premier.joueur === f.joueur, data: JSON.parse(f.data) });
}

export async function onRequest(context) {
    const { request, env } = context;
    if (new URL(request.url).pathname === '/api/musique') return musique(new URL(request.url));
    if (!env.DB) return erreur('Classement pas encore branché (base D1 « DB » manquante).', 503);
    const url = new URL(request.url);
    const route = url.pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '');
    const m = request.method;
    try {
        // les essais officiels comptent les parties commencées : la table des départs doit exister avant ces requêtes
        if (route === 'classement' || route === 'score' || route === 'quete' || route === 'depart' || route === 'essais') await tableDeparts(env);
        if (route === 'essais' && m === 'GET') return await essaisAvant(env, request, url);
        if (route === 'depart' && m === 'POST') return await depart(env, request);
        if (route === 'config' && m === 'GET') return json({ captcha: env.TURNSTILE_SECRET && env.TURNSTILE_SITEKEY ? env.TURNSTILE_SITEKEY : null });
        if (route === 'pseudo' && m === 'POST') return await creerPseudo(env, request);
        if (route === 'retrouver' && m === 'POST') return await retrouver(env, request);
        if (route === 'score' && m === 'POST') return await envoyerScore(env, request, url);
        if (route === 'classement' && m === 'GET') return await classement(env, request, url);
        if (route === 'import' && m === 'POST') return await importer(env, request, url);
        if (route === 'admin' && m === 'POST') return await admin(env, request);
        if (route === 'avis' && m === 'POST') return await avis(env, request);
        if (route === 'vote' && m === 'POST') return await voteEnvoi(env, request);
        if (route === 'vote' && m === 'GET') return await voteLecture(env, url);
        if (route === 'fantome' && m === 'POST') return await envoyerFantome(env, request, url);
        if (route === 'fantome' && m === 'GET') return await fantome(env, url);
        if (route === 'quete' && m === 'GET') return await quete(env);
        return erreur('Adresse inconnue.', 404);
    } catch (e) {
        // quota gratuit du jour dépassé ou base indisponible : les jeux continuent, seul le classement fait une pause
        return erreur('Classement indisponible pour le moment.', 503);
    }
}
