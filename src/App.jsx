import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Background from './components/Background';
import WeatherParticles from './components/WeatherParticles';
import Header from './components/Header';
import Countdown from './components/Countdown';
import UpcomingList from './components/UpcomingList';
import GameTiles from './components/GameTiles';
import GamesList from './components/GamesList';
import GameModal from './components/GameModal';
import { ABYSSES, ADVENTURE, ALL_GAMES, CANDLES, CULTURE, DECEMBER_GAMES, FREE_GAMES, GAMES, GEO, MONTS, PAPI, QUIZ, dailyGames, getGame, isUnlocked } from './games';
import { abandonAll, abandonTry, isCleared, loadQuest, oublieEpisode, recordTry, rendreParties, shardCount, shardTotal, startTry } from './december/quest';
import { parisDay } from './december/seed';
import { DOORS as DOORS_BY_EP, FINAL_DAY, FINAL_DOOR, QUEST_UNTIL, currentDoor, day, doorByGame, episodeNumber, isQuestSeason } from './december/calendar';
import { clearBests, loadBests, saveScore } from './games/scores';
import Pellicule from './components/Pellicule';
import Gags from './components/Gags';
import Confetti from './components/Confetti';
import ChuteNeige, { DUREE_NEIGE } from './components/ChuteNeige';
import Dial from './components/Dial';
import { MONTHS, birthdays, getSortedBirthdays } from './utils/birthdayLogic';
import { agendaPeople } from './utils/agenda';
import { notYetAdded } from './utils/agendaStore';
import { adventState } from './utils/advent';
import { resolveTheme, themeStyle } from './utils/theme';
import { useWeather } from './hooks/useWeather';
import { DATE_PARAM, nowWithOffset, useNow } from './hooks/useNow';
import { useDialMode } from './hooks/useDialMode';
import { usePenguinPlay } from './hooks/usePenguinPlay';
import { config as classementEnLigne, envoyerDepart, importerSiBesoin, moi, viderAttente } from './utils/leaderboard';
import { recapDu } from './utils/recap';
import GamesNews from './components/GamesNews';
import { ENVERS_BOARD, ENVERS_FROM, formatTime } from './envers/config';
import { dismissGamesNews, gamesNewsActive } from './utils/gamesNews';
import { SONDAGE, resultatDu, resultatVu, sondageAsked, sondageDu } from './utils/sondage';
import { TEASER, TEASER_DAY, teaserDue, teaserLater, teaserSeen, teaserWindow } from './components/teaserWindow';
import { FINAL_EP, episodeDate, episodeFilmId, episodeOut, episodePoster, filmEpisode, finalEarly, finalSansJouer, golemFini, hasVideo } from './december/episodes';

const HOUR = 3600000;

/* global __TEST_MODE__ */
// Panneau « Test » : seulement en mode test (npm run dev, préversion dev). Sur main il n'est pas inclus dans le site.
const TestPanel = __TEST_MODE__ ? lazy(() => import('./components/TestPanel')) : null;
const BoardModal = lazy(() => import('./components/BoardModal'));
// La carte de la grande quête de décembre : chargée à l'ouverture
const QuestModal = lazy(() => import('./components/QuestModal'));
// Les vidéos en mode cinéma (le teaser du 30 novembre, les épisodes déjà filmés), les épisodes pas encore filmés
// (archipel 3D en direct), leur grande annonce et la liste « Les épisodes »
const FilmPlayer = lazy(() => import('./components/FilmPlayer'));
const EpisodePlayer = lazy(() => import('./components/EpisodePlayer'));
const FilmPromo = lazy(() => import('./components/FilmPromo'));
const BilletEtoile = lazy(() => import('./components/BilletEtoile'));
// le vote « bigpapa » (le grand final le 23 ou le 24 ?) et ses résultats (/bigpapa)
const SondagePopup = lazy(() => import('./components/SondagePopup'));
const VoteGagnant = lazy(() => import('./components/VoteGagnant'));
const SondageResultats = lazy(() => import('./components/SondagePopup').then((m) => ({ default: m.SondageResultats })));
const EpisodesList = lazy(() => import('./components/EpisodesList'));
// « Dans mon agenda » : les anniversaires à ajouter à l'agenda du téléphone ; /agenda ou ?agenda l'ouvre directement (lien à partager, QR code)
const AgendaModal = lazy(() => import('./components/AgendaModal'));
const AnneeModal = lazy(() => import('./components/AnneeModal'));
const RecapDecembre = lazy(() => import('./components/RecapDecembre'));
// La cave d'Halloween (« L'Envers ») : de retour dans le menu « Plus », chargée seulement quand on y descend
const EnversGame = lazy(() => import('./envers/EnversGame'));
// …et dans la liste « Novembre et bonus » (ordinateur comme téléphone), à sa date de sortie du 12 novembre
const ENVERS_ENTRY = { ...ENVERS_BOARD, icon: 'lantern', from: ENVERS_FROM, pitch: 'La cave d’Halloween : éclaire-la et retrouve les 11 lettres du message.' };
const agendaAsked = () => window.location.pathname.replace(/\/+$/, '') === '/agenda' || new URLSearchParams(window.location.search).has('agenda');
// le calendrier des anniversaires de l'année (AnneeModal.jsx) : bouton « Toute l'année », menu « Plus », ou l'adresse /annee (à partager)
const anneeAsked = () => window.location.pathname.replace(/\/+$/, '') === '/annee' || new URLSearchParams(window.location.search).has('annee');
const AGENDA_PEOPLE = agendaPeople(birthdays);
// Le teaser du 30 novembre (annonce givrée de 13 h 30 au 1er décembre 9 h)
const TeaserPopup = lazy(() => import('./components/TeaserPopup'));
// L'épisode n (1 à 18 : les portes ; 19 : le film final du 25) : titre, sur-titre et jeu de sa porte
function episodeInfo(n) {
    if (n === 19) return { ep: 19, title: 'L’Étoile sur le sapin', eyebrow: 'Le film final · 25 décembre', game: null };
    const p = DOORS_BY_EP[n - 1];
    const d = day(p.d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' });
    return { ep: n, title: p.title, eyebrow: `Épisode ${n} · ${d}`, game: getGame(p.game) };
}
// L'annonce du jour : le dernier épisode ouvert (ou le film final à partir du 25), tant qu'il n'est pas vu
function episodePromo(now) {
    if (!isQuestSeason(now)) return null;
    // le film final : le 25, ou dès la victoire de la porte 24 (demande du commanditaire, 21/12)
    // (déjà vu avant le 25, il laisse la place à l'épisode d'une porte ouverte après le grand final : le jeu bonus du 24)
    if (now >= FINAL_DAY || (finalEarly(now) && !(loadQuest().eps[19] && currentDoor(now) !== FINAL_DOOR))) {
        return { ep: 19, eyebrow: now >= FINAL_DAY ? 'Le film final · 25 décembre' : 'Le film final · débloqué par ta victoire', title: 'L’Étoile sur le sapin', poster: episodePoster(19),
            text: 'Le Père Noël a rouvert le grand livre de décembre, et c’est votre histoire qu’il raconte. Approche, il fait meilleur près du feu. Avec le son !' };
    }
    const p = currentDoor(now);
    if (!p) return null;
    const n = episodeNumber(p);
    return { ep: n, eyebrow: episodeInfo(n).eyebrow, title: p.title, poster: episodePoster(n),
        text: n === 1
            ? `Cette nuit, l’Étoile de Noël s’est brisée en vingt-quatre éclats, tombés aux quatre coins de l’archipel. Le premier épisode${hasVideo(1) ? '' : ', en 3D'}, avec le son, puis la première course.`
            : `${/[.!?…]$/.test(p.pitch) ? p.pitch : `${p.pitch}.`} L’épisode, puis à toi de jouer : ${!p.shards ? 'un jeu bonus, pour le plaisir.' : p.shards > 1 ? `${p.shards} éclats à rapporter.` : 'un éclat à rapporter.'}` };
}
const laterKey = (now) => `30years:episodeLater:${parisDay(now)}`;

// la pastille « Général » de la fenêtre « Classements » (GeneralBoard.jsx, /api/quete)
const GENERAL_BOARD = { id: 'general', title: 'Le classement général de décembre', short: 'Général', general: true };
// Adresses directes, pratiques pour tester (et à partager pour les jeux libres) : /aventure, /monts, /reveillon, /chrono, /banquise, /tour, /relais, /farandole, /petards, /mings, /bougies, /quiz, /culture, /ou-est-ce
const FUTURS_OFFICIELS = new Set(['tower', 'relais', 'slide', 'mings']);
const PATH_GAMES = { '/aventure': ADVENTURE.id, '/monts': MONTS.id, '/reveillon': 'reveillon', '/chrono': 'chrono', '/banquise': 'slide', '/tour': 'tower', '/relais': 'relais', '/farandole': 'farandole', '/petards': 'petards', '/mings': 'mings', '/bougies': CANDLES.id, '/quiz': QUIZ.id, '/culture': CULTURE.id, '/ou-est-ce': GEO.id };
function pathGame() {
    return PATH_GAMES[window.location.pathname.replace(/\/+$/, '')] || null;
}

function greeting(now, isToday) {
    if (isToday) return 'C’est le grand jour !';
    const h = now.getHours();
    if (h < 12) return 'Bonjour !';
    if (h < 18) return 'Salut !';
    return 'Bonsoir !';
}

function plural(n, word) {
    return `${n} ${word}${n > 1 ? 's' : ''}`;
}

function App() {
    const now = useNow();
    const { weather } = useWeather();
    const advent = adventState(now);
    // vue compacte (Speed Dial, panneau web de Vivaldi) ; en décembre, aussi les fenêtres étroites d'un ordinateur
    const isDial = useDialMode(advent.isDecember);

    const weatherCode = weather?.hourlyData?.hourly?.weathercode?.[new Date().getHours()] ?? null;
    const theme = useMemo(() => resolveTheme(now, weatherCode), [now, weatherCode]);
    const sorted = useMemo(() => getSortedBirthdays(now), [now]);

    const [view, setView] = useState(null);
    const [questOpen, setQuestOpen] = useState(false);
    // filmOpen : identifiant du film joué en mode cinéma ('teaser', 'ep01'… ; null : aucun) ;
    // episodeOpen : numéro de l'épisode joué en 3D (0 : aucun) ; episodesOpen : la liste « Les épisodes »
    const [filmOpen, setFilmOpen] = useState(null);
    const [episodeOpen, setEpisodeOpen] = useState(0);
    const [episodesOpen, setEpisodesOpen] = useState(false);
    const film = useMemo(() => (filmOpen === TEASER.id ? TEASER : filmEpisode(filmOpen)), [filmOpen]);
    // Grande annonce du film le plus récent, tant qu'il n'est pas vu (« Plus tard » : jusqu'au lendemain)
    const [promoHidden, setPromoHidden] = useState(() => {
        try {
            return !!window.localStorage.getItem(laterKey(nowWithOffset()));
        } catch {
            return false;
        }
    });
    const promoEp = episodePromo(now);
    // le billet du film final ouvert par un bouton : 'gagne' (fin de la première partie du Golem) ou 'sansJouer' (accueil, même billet, autre mot)
    const [billet, setBillet] = useState(null);
    const [sondage, setSondage] = useState(() => (sondageAsked() ? 'resultats' : sondageDu(nowWithOffset()) ? 'question' : resultatDu(nowWithOffset()) ? 'gagnant' : null));
    const fermerSondage = useCallback(() => setSondage((s) => { if (s === 'gagnant') resultatVu(); return null; }), []);
    const showSondage = sondage === 'resultats' || sondage === 'gagnant' || (sondage === 'question' && now < SONDAGE.fin);
    const showPromo = !showSondage && !promoHidden && !filmOpen && !episodeOpen && !!promoEp && !loadQuest().eps[promoEp.ep];
    const [teaserHidden, setTeaserHidden] = useState(false);
    const showTeaser = !teaserHidden && !filmOpen && !episodeOpen && teaserDue(now, loadQuest().films.teaser || teaserSeen());
    const [disco, setDisco] = useState(false);
    const [shake, setShake] = useState(false);
    const [toast, setToast] = useState('');
    const [confetti, setConfetti] = useState(0);
    const [neige, setNeige] = useState(0); // la neige des pingouins (décembre et janvier)
    const [gag, setGag] = useState(null);
    const [bests, setBests] = useState(() => loadBests(ALL_GAMES.map((g) => g.id)));
    // ?jeu=snowball ouvre directement un jeu (s'il est débloqué, ou toujours en mode test), /aventure ouvre le jeu d'aventure
    const [gameId, setGameId] = useState(() => {
        const fromPath = pathGame();
        // en production, une adresse directe n'ouvre qu'un jeu ouvert : ni porte fermée, ni jeu retiré (/aventure), ni bougies hors anniversaire
        const fermee = !__TEST_MODE__ && !isUnlocked(getGame(fromPath), advent, now, { isBirthday: sorted[0].days === 0 });
        if (fromPath && !fermee) return fromPath;
        const id = new URLSearchParams(window.location.search).get('jeu');
        const g = getGame(id);
        if (!g) return null;
        return __TEST_MODE__ || isUnlocked(g, advent, now, { isBirthday: sorted[0].days === 0 }) ? g.id : null;
    });
    // Numéro d'essai donné aux pages de porte qui en tiennent compte (`withEssai`, ?essai=N : parties finies à cette porte + 1).
    // Figé à l'ouverture du jeu : sinon le cadre se rechargerait dès que le score de la partie est noté.
    // La première partie du Golem enchaîne sur le billet et le film, sans « Rejouer » (?suite=1) ; figé à l'ouverture, sinon le cadre se rechargerait au score
    const suiteAtOpen = useMemo(() => { const n = nowWithOffset(); return gameId === FINAL_DOOR.game && n >= day(FINAL_DOOR.d) && n < QUEST_UNTIL && !golemFini(); }, [gameId]);
    const essaiAtOpen = useMemo(() => (gameId ? (loadQuest().tries[gameId] || []).length + 1 : 1), [gameId]);

    const [gamesNewsHidden, setGamesNewsHidden] = useState(false);
    const [gamesList, setGamesList] = useState(false);
    const [agendaOpen, setAgendaOpen] = useState(agendaAsked);
    const [anneeOpen, setAnneeOpen] = useState(anneeAsked);
    // « Le point du jour » (RecapDecembre.jsx) : au premier lancement d'un jeu de porte de la journée, par-dessus le jeu
    const [recap, setRecap] = useState(null);
    const closeAnnee = useCallback(() => {
        setAnneeOpen(false);
        if (anneeAsked()) {
            const q = new URLSearchParams(window.location.search);
            q.delete('annee');
            window.history.replaceState(null, '', '/' + (q.toString() ? '?' + q : ''));
        }
    }, []);
    // anniversaires pas encore ajoutés à l'agenda depuis ce navigateur (null : jamais rien ajouté) ; relu à la fermeture de la fenêtre
    const agendaNew = useMemo(() => (agendaOpen ? null : notYetAdded(AGENDA_PEOPLE)), [agendaOpen]);
    const agendaCount = agendaNew ? agendaNew.length : 0;
    const closeAgenda = useCallback(() => {
        setAgendaOpen(false);
        if (agendaAsked()) {
            const q = new URLSearchParams(window.location.search);
            q.delete('agenda');
            window.history.replaceState(null, '', '/' + (q.toString() ? '?' + q : ''));
        }
    }, []); // fenêtre « Tous les jeux »
    // Classements en ligne : disponibles si l'API répond
    const [enLigne, setEnLigne] = useState(false);
    const [board, setBoard] = useState(null); // fenêtre des classements : { jeu, fin }
    const [envers, setEnvers] = useState(false); // la cave, ouverte depuis le menu « Plus »
    const [enversCovered, setEnversCovered] = useState(false); // la page reste visible pendant la première seconde de la chute
    useEffect(() => {
        classementEnLigne().then((c) => setEnLigne(!!c));
        importerSiBesoin(); // anciens records de ce navigateur, pour ceux qui ont déjà un pseudo
        // parties et scores gardés pendant une coupure du classement : renvoyés au chargement, puis toutes les 2 minutes
        viderAttente();
        const t = setInterval(() => { if (document.visibilityState === 'visible') viderAttente(); }, 120000);
        return () => clearInterval(t);
    }, []);

    const gameOpen = useRef(false);
    gameOpen.current = !!gameId || !!board || envers; // partie, cave ou classements ouverts : pas de rechargement
    const reloadPending = useRef(false);
    const toastTimer = useRef();
    const confettiTimer = useRef();
    const gagTimer = useRef();
    const gagCount = useRef(0);
    const gagBusy = useRef(false);
    const logoClicks = useRef(0);
    const lockTries = useRef(0);

    const flash = useCallback((text) => {
        clearTimeout(toastTimer.current);
        setToast(text);
        // le temps de lire : plus long pour les messages longs (essais officiels)
        toastTimer.current = setTimeout(() => setToast(''), Math.min(7000, Math.max(2800, text.length * 55)));
    }, []);
    // un message gardé pour la fermeture de la fenêtre de jeu (les éclats rapportés)
    const pendingToast = useRef('');

    const boom = useCallback(() => {
        clearTimeout(confettiTimer.current);
        setConfetti((k) => k + 1);
        confettiTimer.current = setTimeout(() => setConfetti(0), 3400);
    }, []);

    // Cinq clics sur un pingouin : la neige tombe en décembre et janvier, des confettis le reste de l'année
    const neigeTimer = useRef();
    const hiver = now.getMonth() === 11 || now.getMonth() === 0;
    const fetePingouin = useCallback(() => {
        if (!hiver) { boom(); return; }
        clearTimeout(neigeTimer.current);
        setNeige((k) => k + 1);
        neigeTimer.current = setTimeout(() => setNeige(0), DUREE_NEIGE);
    }, [hiver, boom]);
    const play = usePenguinPlay(fetePingouin);
    const { wave, say } = play;

    const first = sorted[0];
    const group = sorted.filter((p) => p.days === first.days);
    const isToday = first.days === 0;
    const firstId = first.id;

    // Rechargement toutes les heures (écran affiché en continu) pour récupérer les mises à jour,
    // repoussé à la fin de la partie si un mini-jeu est ouvert
    useEffect(() => {
        const id = setInterval(() => {
            if (gameOpen.current) reloadPending.current = true;
            else window.location.reload();
        }, HOUR);
        return () => clearInterval(id);
    }, []);

    const closeGame = useCallback(() => {
        // Fermé pendant une partie d'une porte : l'essai reste compté, sans score (toute partie commencée compte)
        const ab = gameIdRef.current ? abandonTry(gameIdRef.current) : null;
        if (ab) {
            const r = ab.rangDe(ab.dernier), b = ab.bonusDe(ab.dernier);
            pendingToast.current = r == null
                ? 'Partie abandonnée (hors classement : tes essais officiels étaient déjà joués)'
                : ab.max === 1 ? 'Partie abandonnée : c’était ta seule partie officielle, elle reste sans score'
                    : `Partie abandonnée : elle compte comme ${b ? `l’essai bonus ${b}/${ab.bonus}` : `l’essai officiel ${r}/${ab.max}`}, sans score`;
        }
        setGameId(null);
        if (pendingToast.current) {
            flash(pendingToast.current);
            pendingToast.current = '';
        }
        // Arrivé par une adresse directe (/aventure…) : on revient à l'accueil sans recharger la page
        if (pathGame()) window.history.replaceState(null, '', '/');
        if (reloadPending.current) window.location.reload();
    }, [flash]);

    const nowRef = useRef(now);
    nowRef.current = now;
    const gameIdRef = useRef(gameId);
    gameIdRef.current = gameId;
    // Au chargement : une partie restée en cours (onglet fermé en pleine partie) devient un essai abandonné
    useEffect(() => { abandonAll(); rendreParties(moi()?.pseudo); }, []);
    // Une partie d'une porte ouverte commence (le jeu le signale) : elle compte tout de suite comme un essai officiel,
    // ici et au classement (POST /api/depart). Renvoie l'état des essais, ou null hors porte.
    const onGameStart = useCallback((id) => {
        const p = doorByGame(id);
        if (!p || nowRef.current < day(p.d) || nowRef.current >= QUEST_UNTIL) return null;
        const off = startTry(id);
        envoyerDepart(id);
        return off;
    }, []);
    const onGameScore = useCallback((id, score) => {
        const g = getGame(id);
        // Un score nul n'est jamais un record (partie ratée d'entrée)
        if (!g?.lowerIsBetter && score <= 0) return false;
        // Jeu d'une porte ouverte : l'essai compte (les N premiers sont officiels) et la première partie finie rapporte les éclats
        const p = doorByGame(id);
        if (p && nowRef.current >= day(p.d) && nowRef.current < QUEST_UNTIL) {
            const first = !isCleared(loadQuest(), id);
            const off = recordTry(id, score, g?.lowerIsBetter);
            // Le message dit toujours où on en est des essais officiels : seuls les N premiers comptent pour le classement
            // essais bonus (porte 17) : 2 parties de plus pour tout le monde, au-delà des N premières (voir calendar.js)
            const r = off.rangDe(off.dernier), b = off.bonusDe(off.dernier);
            const tous = `tes ${off.base} essais officiels${off.bonus ? ` et tes ${off.bonus} essais bonus` : ''}`;
            const essais = off.max === 1 ? (r == null ? 'Partie hors classement : ta partie officielle est déjà jouée' : 'C’était ta partie officielle : les suivantes ne compteront plus pour le classement')
                : r == null
                ? `Partie hors classement : ${tous} sont déjà joués`
                : off.left === 0
                    ? `Dernier essai officiel joué (${b ? `bonus ${b}/${off.bonus}` : `${r}/${off.max}`}) : les parties suivantes ne compteront plus pour le classement`
                    : `${b ? `Essai bonus ${b}/${off.bonus}` : `Essai officiel ${r}/${off.max}`} : encore ${off.left} qui compte${off.left > 1 ? 'nt' : ''} pour le classement`;
            pendingToast.current = first && p.shards ? `Porte ${p.d} : ${p.shards > 1 ? `${p.shards} éclats rapportés` : 'éclat rapporté'} ! ${essais}.` : `${essais}.`;
            // la porte du grand final gagnée : le film final est débloqué tout de suite (son annonce s'ouvre en fermant le jeu)
            if (first && p === FINAL_DOOR && finalEarly(nowRef.current)) {
                pendingToast.current = `Porte ${p.d} gagnée : le film final est débloqué ! ${essais}.`;
                oublieEpisode(FINAL_EP);
                setPromoHidden(false);
            }
        }
        const record = saveScore(id, score, g?.lowerIsBetter);
        if (record) setBests((b) => ({ ...b, [id]: score }));
        return record;
    }, []);

    useEffect(() => () => {
        clearTimeout(toastTimer.current);
        clearTimeout(confettiTimer.current);
        clearTimeout(neigeTimer.current);
        clearTimeout(gagTimer.current);
    }, []);

    // Le pingouin du prochain anniversaire salue à l'arrivée
    const greetRef = useRef({ id: firstId, text: greeting(now, isToday), party: isToday });
    useEffect(() => {
        const { id, text, party } = greetRef.current;
        const t = setTimeout(() => {
            wave(id);
            say(id, text, 'happy', 3000);
            if (party) boom();
        }, 700);
        return () => clearTimeout(t);
    }, [wave, say, boom]);

    // Le jour J, le pingouin star refait coucou régulièrement
    useEffect(() => {
        if (!isToday) return undefined;
        const id = setInterval(() => wave(firstId), 20000);
        return () => clearInterval(id);
    }, [isToday, firstId, wave]);

    // Les classements de tous les jeux ouverts (bouton « Classements »)
    // Jeux libres déjà sortis (les jeux du jour s'ouvrent à leur date) et le dernier jeu du jour
    const freeGames = FREE_GAMES.filter((g) => isUnlocked(g, advent, now));
    // en décembre, le « jeu du jour » est celui de la porte : plus de jeux du jour de novembre
    const todays = advent.isDecember ? [] : dailyGames(now);
    // Historique : les jeux de novembre, les anciens mini-jeux de l'Avent et les bonus, hors quête
    // Jamais dans les bonus : les anciens mini-jeux devenus des portes de décembre (la tour : porte 8, le relais : 15, la banquise : 21,
    // « À la queue leu leu » : 23) ; le chœur du réveillon fait doublon avec l'air de Papi, qu'on garde.
    const bonusGames = GAMES.filter((g) => !FUTURS_OFFICIELS.has(g.id));
    const historyGames = advent.isDecember ? [...freeGames, ...bonusGames, PAPI, ENVERS_ENTRY] : freeGames;
    // Le 30 novembre, pas de jeu du jour : la tuile annonce le teaser (13 h 30), puis permet de le (re)voir
    const teaserTile = now >= TEASER_DAY && now < TEASER.until
        ? (teaserWindow(now)
            ? { eyebrow: 'Vidéo', title: 'Le teaser', label: `Quelque chose arrive… ${now.getMonth() === 11 ? 'ce matin' : 'demain'} 9 h`, onClick: () => setFilmOpen(TEASER.id) }
            : { eyebrow: 'Aujourd’hui · 13 h 30', title: 'Le teaser', label: 'Pas de jeu aujourd’hui : rendez-vous à 13 h 30', onClick: () => flash('Patience : rendez-vous à 13 h 30.') })
        : null;
    const doorNow = isQuestSeason(now) ? currentDoor(now) : null;
    const doorGame = doorNow ? getGame(doorNow.game) : null;
    const today = todays[0] || null;
    // en décembre, les jeux des portes d'abord (le plus récent en tête), puis les autres
    const doorBoards = DECEMBER_GAMES.filter((g) => isUnlocked(g, advent, now)).reverse();
    // en tête en décembre : le classement général de la quête (points de place cumulés sur les portes ouvertes)
    const general = isQuestSeason(now) && doorBoards.length ? [GENERAL_BOARD] : [];
    // rangés en rubriques dans la fenêtre « Classements » (BoardModal.jsx) : trop de pastilles d'un coup sinon
    const boardGroups = enLigne
        ? [
            // la plongée du 25 : son classement se voit dès le 25, même sans les 24 éclats
            { id: 'decembre', title: 'Décembre', games: [...general, ...(now >= FINAL_DAY || finalEarly(now) ? [ABYSSES] : []), ...doorBoards] },
            { id: 'novembre', title: 'Novembre', games: [...todays, ...freeGames.filter((g) => !todays.includes(g)), ENVERS_BOARD] },
            { id: 'bonus', title: 'Bonus', games: advent.isDecember ? [QUIZ, CANDLES, ...bonusGames] : [QUIZ, CANDLES] },
        ].filter((gr) => gr.games.length)
        : [];
    const boardGames = boardGroups.flatMap((gr) => gr.games);
    const openBoards = boardGames.length ? () => { setGamesList(false); setBoard({ jeu: (doorGame || today || boardGames[0]).id, fin: null }); } : null;
    // Bandeau des jeux libres (du 18 au 30 novembre)
    const newsGames = todays.length ? todays : [CULTURE, GEO];
    const newsId = todays.length ? todays.map((g) => g.id).join('+') : 'quiz-geo';
    const gamesNews = gamesNewsActive(now, isToday, newsId) && !gamesNewsHidden && !showTeaser;

    useEffect(() => {
        if (!envers) {
            setEnversCovered(false);
            return undefined;
        }
        const t = setTimeout(() => setEnversCovered(true), 1100);
        return () => clearTimeout(t);
    }, [envers]);
    const closeEnvers = useCallback((result) => {
        setEnvers(false);
        if (result?.kind === 'win') {
            const record = saveScore('envers', Math.round(result.time), true);
            classementEnLigne().then((c) => { if (c) setBoard({ jeu: ENVERS_BOARD.id, fin: { jeu: ENVERS_BOARD.id, score: Math.round(result.time), n: Date.now() } }); });
            boom();
            flash(`Bravo ! Cave éclairée et message retrouvé en ${formatTime(result.time)}${record ? ' · nouveau record' : ''}.`);
        } else if (result?.kind === 'quit') {
            flash(`Retour à la surface : ${result.found} lettre${result.found > 1 ? 's' : ''} sur 11 gardée${result.found > 1 ? 's' : ''} pour la prochaine fois.`);
        }
        // une victoire ouvre le classement (le score y part) : le rechargement horaire attend qu'on le ferme
        if (reloadPending.current && result?.kind !== 'win') window.location.reload();
    }, [boom, flash]);

    // Molette : pas de scroll, mais des gags
    const onWheel = useCallback((e) => {
        if (gameOpen.current) return;
        if (gagBusy.current) return;
        gagBusy.current = true;
        gagCount.current += 1;
        const n = gagCount.current;
        let kind = n % 2 === 1 ? 'slide' : 'peek';
        if (e.deltaY < 0) kind = 'drop';
        setGag({ kind, n });
        gagTimer.current = setTimeout(() => {
            gagBusy.current = false;
            setGag(null);
        }, 2900);
        if (n === 7) {
            setDisco(true);
            setShake(true);
            flash('Sept scrolls pour rien ? Mode aurore débloqué.');
            setTimeout(() => setShake(false), 700);
        }
    }, [flash]);

    const closeBoard = useCallback(() => {
        setBoard(null);
        if (reloadPending.current) window.location.reload();
    }, []);

    const onLogo = useCallback(() => {
        logoClicks.current += 1;
        if (logoClicks.current < 5) return;
        logoClicks.current = 0;
        const on = !disco;
        setDisco(on);
        flash(on ? 'Mode aurore activé.' : 'Retour à la normale.');
    }, [disco, flash]);

    if (isDial) return <Dial theme={theme} sorted={sorted} advent={advent} now={now} news={teaserWindow(now)} />;

    // En décembre, le calendrier de l'Avent est affiché par défaut
    const isAvent = advent.isDecember && (view ?? 'avent') === 'avent';

    const onHome = () => setView('home');
    const onAvent = () => {
        if (advent.isDecember) {
            setView('avent');
            return;
        }
        lockTries.current += 1;
        const d = advent.daysToStart;
        flash(lockTries.current >= 3
            ? `Le pingouin gardien t’a à l’œil. Toujours J-${d}.`
            : `Patience : ouverture le 1er décembre, dans ${plural(d, 'jour')}.`);
    };

    const openGame = (id) => {
        const g = getGame(id);
        if (!g) return;
        if (!__TEST_MODE__ && !isUnlocked(g, advent, now, { isBirthday: isToday })) {
            if (g.door) {
                flash(`${g.title} : porte du ${g.door} décembre, ouverture à 9 h.`);
                return;
            }
            if (g.needShards && now >= g.from) {
                const manque = g.needShards - shardCount();
                flash(`${g.title} : rapporte les ${g.needShards} éclats pour plonger (il t’en manque ${manque}).`);
                return;
            }
            flash(g.birthdayOnly ? 'Ce jeu n’apparaît que le jour d’un anniversaire.'
                : g.from ? `${g.title} : disponible ${g.from.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à 9 h.`
                : `${g.title} : disponible le ${g.door} décembre.`);
            return;
        }
        setQuestOpen(false);
        setEpisodeOpen(0);
        setFilmOpen(null);
        setEpisodesOpen(false);
        setGameId(id);
        if (g.door && isQuestSeason(now) && recapDu(now)) setRecap(id);
    };
    // Un épisode : sa vidéo s'il en a une, sinon l'épisode joué en direct dans l'archipel 3D ; jamais avant son jour (9 h)
    const openEpisode = (n) => {
        if (!__TEST_MODE__ && !episodeOut(n, now)) {
            flash(`${n === FINAL_EP ? 'Le film final' : `L’épisode ${n}`} sort le ${episodeDate(n).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })} à 9 h.`);
            return;
        }
        setQuestOpen(false);
        if (hasVideo(n)) setFilmOpen(episodeFilmId(n));
        else setEpisodeOpen(n);
    };
    const lancerFinal = () => { setBillet(null); setFilmOpen(episodeFilmId(FINAL_EP)); };
    // « Plus tard » : l'annonce revient le lendemain
    const promoLater = () => {
        try {
            window.localStorage.setItem(laterKey(now), '1');
        } catch {
            /* stockage indisponible : l'annonce reviendra au prochain chargement */
        }
        setPromoHidden(true);
    };
    // la liste « Les épisodes », dès la sortie du premier (le 1er décembre à 9 h)
    const openEpisodes = episodeOut(1, now) ? () => { setGamesList(false); setEpisodesOpen(true); } : null;

    // Les jeux de la quête reçoivent la date (graine du jour) et un retour vers la carte de la quête
    // fin de la première partie du Golem : le score, puis son bouton ferme le jeu et ouvre le billet du film (un rechargement prévu attend)
    const onSuite = () => {
        pendingToast.current = '';
        reloadPending.current = false;
        closeGame();
        setBillet('gagne');
    };
    const gameProps = (id) => {
        if (id === CANDLES.id) return { people: isToday ? group : [] };
        const g = getGame(id);
        // en mode test, la date simulée suit dans le cadre (le Col du Fuji ouvre ses circuits selon la date)
        if (g?.frame) {
            const params = [suiteAtOpen && 'suite=1', g.withEssai && `essai=${essaiAtOpen}`, DATE_PARAM && `date=${encodeURIComponent(DATE_PARAM)}`].filter(Boolean);
            const src = params.length ? `${g.frame}${g.frame.includes('?') ? '&' : '?'}${params.join('&')}` : g.frame;
            return { src, title: g.title, gameId: g.id, onSuite: suiteAtOpen ? onSuite : undefined };
        }
        if (g?.quest) {
            return {
                now,
                golemOnly: !!g.golemOnly,
                onExit: () => {
                    closeGame();
                    setQuestOpen(true);
                }
            };
        }
        return undefined;
    };

    const onWish = () => {
        if (!isToday) return; // seulement le jour de l'anniversaire
        boom();
        group.forEach((p) => {
            wave(p.id);
            say(p.id, 'Merci, on fête ça !', 'happy');
        });
    };

    // Vue « Anniversaires » : le prochain anniversaire en grand, puis la liste « Ensuite »
    const listItems = sorted.slice(group.length, group.length + 4);
    const shownCount = group.length + 4;
    const restCount = Math.max(0, sorted.length - shownCount);
    const lastMonth = sorted[sorted.length - 1].nextBirthday.getMonth();
    const horizon = lastMonth === now.getMonth() ? 'dans l’année' : `d’ici ${MONTHS[lastMonth]}`;
    const restLabel = restCount > 0
        ? `Et ${restCount} ${restCount > 1 ? 'autres' : 'autre'} ${horizon}.`
        : null;
    // le menu du téléphone (bouton « Jeux » de l'en-tête, et de l'accueil de décembre)
    const menuGames = [...(isToday ? [CANDLES] : []), ...(advent.isDecember ? [doorGame, QUIZ].filter(Boolean) : [...todays, QUIZ, ...freeGames.filter((g) => !todays.includes(g))])].map((g) => ({ id: g.id, title: g.title, icon: g.icon, onPlay: () => openGame(g.id) }))
        .concat(openEpisodes ? [{ id: 'episodes', title: 'Les épisodes', icon: 'film', onPlay: openEpisodes }] : [])
        .concat(historyGames.length ? [{ id: 'historique', title: advent.isDecember ? 'Novembre et bonus' : 'Historique', icon: 'history', onPlay: () => setGamesList(true) }] : [])
        .concat([{ id: 'annee', title: 'Calendrier annuel', icon: 'grid', onPlay: () => setAnneeOpen(true) }])
        .concat([{ id: 'agenda', title: agendaCount ? `Agenda : ${agendaCount} nouveau${agendaCount > 1 ? 'x' : ''}` : 'Dans mon agenda', icon: 'calendar', badge: agendaCount > 0, onPlay: () => setAgendaOpen(true) }])
        .concat(openBoards ? [{ id: 'classements', title: 'Classements', icon: 'trophy', onPlay: openBoards }] : [])
        .concat([{ id: 'envers', title: 'L’Envers, la cave', icon: 'lantern', onPlay: () => { setGamesList(false); setEnvers(true); } }]);
    // une fenêtre par-dessus l'accueil : l'accueil de décembre ne recharge rien et ignore les flèches du clavier
    const covered = !!gameId || !!board || !!filmOpen || episodeOpen > 0 || questOpen || gamesList || episodesOpen || agendaOpen || anneeOpen;

    return (
        <div className={`app${gameId || filmOpen || episodeOpen || enversCovered ? ' is-gaming' : ''}`} style={themeStyle(theme)} onWheel={onWheel}>
            {isAvent ? (
                // Décembre : « La Pellicule, version Noël » (l'épisode du jour, son jeu, son classement, les anniversaires, les 31 jours)
                <Pellicule
                    now={now}
                    sorted={sorted}
                    weather={weather}
                    night={theme.timeOfDay === 'night'}
                    play={play}
                    paused={covered}
                    disco={disco}
                    shake={shake}
                    menu={menuGames}
                    onPlay={openGame}
                    onEpisode={openEpisode}
                    onEpisodes={openEpisodes}
                    onPlonger={isUnlocked(ABYSSES, advent, now, { isBirthday: isToday }) ? () => openGame(ABYSSES.id) : null}
                    onFilmSansJouer={finalSansJouer(now) ? () => setBillet('sansJouer') : null}
                    onQuest={isQuestSeason(now) ? () => setQuestOpen(true) : null}
                    onHistory={historyGames.length ? () => setGamesList(true) : null}
                    onBoards={openBoards ? (jeu) => { setGamesList(false); setBoard({ jeu: jeu && boardGames.some((g) => g.id === jeu) ? jeu : (doorGame || boardGames[0]).id, fin: null }); } : null}
                    onHome={onHome}
                    onLogo={onLogo}
                    onAgenda={() => setAgendaOpen(true)}
                    onAnnee={() => setAnneeOpen(true)}
                    agendaNew={agendaCount}
                    onWish={() => {
                        onWish();
                        wave('noel');
                        say('noel', 'Joyeux anniversaire !', 'happy', 3000);
                    }}
                />
            ) : (
                <>
                    <Background theme={theme} disco={disco} />
                    {!gameId && <WeatherParticles type={theme.weatherParticles} />}

                    <div className={`layout${shake ? ' is-shaking' : ''}`}>
                        <Header
                            theme={theme}
                            weather={weather}
                            isAvent={isAvent}
                            isDecember={advent.isDecember}
                            daysToStart={advent.daysToStart}
                            onHome={onHome}
                            onAvent={onAvent}
                            onLogo={onLogo}
                            onQuest={isQuestSeason(now) ? () => setQuestOpen(true) : null}
                            onHistory={historyGames.length ? () => setGamesList(true) : null}
                            games={menuGames}
                            onBoards={openBoards}
                        />

                        <main className="main">
                            <Countdown group={group} now={now} play={play} onWish={onWish} onCandles={() => openGame(CANDLES.id)} />
                            <aside className="side">
                                <UpcomingList
                                    onAgenda={() => setAgendaOpen(true)}
                                    onAnnee={() => setAnneeOpen(true)}
                                    agendaNew={agendaCount}
                                    title="Ensuite"
                                    items={listItems}
                                    restLabel={restLabel}
                                    play={play}
                                    onQuiz={() => openGame(QUIZ.id)}
                                />
                                <GameTiles todays={todays} games={freeGames} bests={bests} onPlay={openGame} onHistory={() => setGamesList(true)}
                                    teaser={teaserTile} />
                            </aside>
                        </main>

                        <footer className="footer-hint hide-short">
                            <p className="glass">Psst : les pingouins ont des secrets.</p>
                        </footer>
                    </div>
                </>
            )}

            {gamesList && !gameId && !board && (
                <GamesList games={historyGames} groups={advent.isDecember ? [{ id: 'novembre', title: 'Novembre', games: [...freeGames, ENVERS_ENTRY] }, { id: 'decembre', title: 'Décembre', games: [...bonusGames, PAPI] }] : null} todays={todays} bests={{ ...bests, ...loadBests([ENVERS_ENTRY.id]) }} now={now} onPlay={(id) => { setGamesList(false); if (id === ENVERS_ENTRY.id) setEnvers(true); else openGame(id); }} onBoards={openBoards} onClose={() => setGamesList(false)} />
            )}
            {episodesOpen && !gameId && !board && (
                <Suspense fallback={null}>
                    <EpisodesList now={now} onWatch={openEpisode} onTeaser={() => setFilmOpen(TEASER.id)} onClose={() => setEpisodesOpen(false)} />
                </Suspense>
            )}
            {agendaOpen && !gameId && (
                <Suspense fallback={null}>
                    <AgendaModal people={AGENDA_PEOPLE} onClose={closeAgenda} />
                </Suspense>
            )}
            {anneeOpen && !gameId && !agendaOpen && (
                <Suspense fallback={null}>
                    <AnneeModal now={now} onClose={closeAnnee} />
                </Suspense>
            )}
            {gamesNews && !gameId && !board && !gamesList && !agendaOpen && !anneeOpen && (
                <GamesNews
                    games={newsGames}
                    daily={!!today}
                    onAll={() => { dismissGamesNews(newsId); setGamesNewsHidden(true); setGamesList(true); }}
                    onPlay={(id) => {
                        dismissGamesNews(newsId);
                        setGamesNewsHidden(true);
                        openGame(id);
                    }}
                    onBoards={openBoards}
                    onClose={() => {
                        dismissGamesNews(newsId);
                        setGamesNewsHidden(true);
                    }}
                />
            )}
            {toast && (
                <div className="toast-wrap" role="status">
                    <span className="toast">{toast}</span>
                </div>
            )}
            {confetti > 0 && <Confetti key={confetti} />}
            {neige > 0 && <ChuteNeige key={neige} />}
            <Gags gag={gag} people={sorted} />
            {envers && (
                <Suspense fallback={<div className="envers envers--loading" />}>
                    <EnversGame onClose={closeEnvers} />
                </Suspense>
            )}
            {TestPanel && !gameId && !envers && (
                <Suspense fallback={null}>
                    <TestPanel
                        now={now}
                        sorted={sorted}
                        onPlay={setGameId}
                        onClearBests={() => {
                            const ids = ALL_GAMES.map((g) => g.id);
                            clearBests(ids);
                            setBests(loadBests(ids));
                            flash('Records effacés.');
                        }}
                    />
                </Suspense>
            )}
            {gameId && (
                <GameModal
                    game={getGame(gameId)}
                    best={bests[gameId]}
                    onScore={onGameScore}
                    onStart={onGameStart}
                    onClose={closeGame}
                    gameProps={gameProps(gameId)}
                    now={now}
                />
            )}
            {recap && gameId === recap && (
                <Suspense fallback={null}>
                    <RecapDecembre now={now} doors={doorBoards} current={recap} onDone={() => setRecap(null)} />
                </Suspense>
            )}
            {questOpen && !gameId && !filmOpen && !episodeOpen && (
                <Suspense fallback={null}>
                    <QuestModal now={now} onPlay={openGame} onEpisode={openEpisode} onClose={() => setQuestOpen(false)} />
                </Suspense>
            )}
            {showTeaser && !gameId && !board && !gamesList && (
                <Suspense fallback={null}>
                    <TeaserPopup
                        now={now}
                        onWatch={() => setFilmOpen(TEASER.id)}
                        onLater={() => {
                            teaserLater();
                            setTeaserHidden(true);
                        }}
                    />
                </Suspense>
            )}
            {showSondage && !gameId && !filmOpen && !episodeOpen && !questOpen && !board && !gamesList && !episodesOpen && (
                <Suspense fallback={null}>
                    {sondage === 'resultats' ? <SondageResultats onClose={fermerSondage} /> : sondage === 'gagnant' ? <VoteGagnant now={now} onClose={fermerSondage} /> : <SondagePopup now={now} onClose={fermerSondage} />}
                </Suspense>
            )}
            {billet && !gameId && !filmOpen && (
                <Suspense fallback={null}>
                    <BilletEtoile gagne={billet === 'gagne'} sansJouer={billet === 'sansJouer'} poster={episodePoster(FINAL_EP)} onWatch={lancerFinal} onLater={() => { if (billet === 'gagne') promoLater(); setBillet(null); }} />
                </Suspense>
            )}
            {showPromo && !billet && !gameId && !questOpen && !board && !gamesList && !episodesOpen && (
                <Suspense fallback={null}>
                    {/* le film final a sa propre annonce : l'Étoile recollée */}
                    {promoEp.ep === 19 ? (
                        <BilletEtoile gagne={now < FINAL_DAY} sansJouer={!golemFini()} poster={promoEp.poster} onWatch={() => openEpisode(19)} onLater={promoLater} />
                    ) : (
                        <FilmPromo promo={promoEp} watchLabel={`Regarder l’épisode ${promoEp.ep}`} onWatch={() => openEpisode(promoEp.ep)} onLater={promoLater} />
                    )}
                </Suspense>
            )}
            {film && (
                <Suspense fallback={<div className="cinema" />}>
                    <FilmPlayer
                        key={filmOpen}
                        film={film}
                        onClose={() => {
                            setFilmOpen(null);
                            setPromoHidden(true);
                        }}
                        // le film final : la plongée sous la banquise, pour qui a les 24 éclats (sinon, combien il en manque)
                        dive={film.final ? { ok: shardCount() >= shardTotal, manque: shardTotal - shardCount() } : null}
                        // pas encore joué à la porte 24 : la fin du film y invite
                        dernierJeu={film.final && !golemFini() ? () => { setPromoHidden(true); openGame(FINAL_DOOR.game); } : null}
                        onDive={() => {
                            setFilmOpen(null);
                            setPromoHidden(true);
                            openGame(ABYSSES.id);
                        }}
                        onPlay={() => {
                            setFilmOpen(null);
                            setPromoHidden(true);
                            // un épisode : le jeu de sa porte ; le teaser : la quête
                            const g = film.ep ? episodeInfo(film.ep).game : null;
                            if (g) openGame(g.id);
                            else setQuestOpen(true);
                        }}
                    />
                </Suspense>
            )}
            {episodeOpen > 0 && (
                <Suspense fallback={<div className="cinema" />}>
                    <EpisodePlayer
                        key={episodeOpen}
                        {...episodeInfo(episodeOpen)}
                        onClose={() => {
                            setEpisodeOpen(0);
                            setPromoHidden(true);
                        }}
                        onPlay={() => {
                            const g = episodeInfo(episodeOpen).game;
                            setPromoHidden(true);
                            if (g) openGame(g.id);
                        }}
                        onQuest={() => {
                            setEpisodeOpen(0);
                            setPromoHidden(true);
                            setQuestOpen(true);
                        }}
                    />
                </Suspense>
            )}
            {board && (
                <Suspense fallback={null}>
                    <BoardModal groups={boardGroups} jeu={board.jeu} fin={board.fin} onPick={(jeu) => setBoard((b) => ({ ...b, jeu }))} onClose={closeBoard} />
                </Suspense>
            )}
        </div>
    );
}

export default App;
