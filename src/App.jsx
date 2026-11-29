import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Background from './components/Background';
import WeatherParticles from './components/WeatherParticles';
import Header from './components/Header';
import Countdown from './components/Countdown';
import UpcomingList from './components/UpcomingList';
import Icon from './components/Icons';
import GameTiles from './components/GameTiles';
import GamesList from './components/GamesList';
import GamesTile from './components/GamesTile';
import GameModal from './components/GameModal';
import { ADVENTURE, ALL_GAMES, CANDLES, CULTURE, FREE_GAMES, GAMES, GEO, MONTS, QUEST_GAMES, QUIZ, dailyGames, getGame, isUnlocked } from './games';
import { episodeState, latestOpenFilm, loadQuest } from './december/quest';
import { parisDay } from './december/seed';
import { filmById, isQuestSeason, questEpisode } from './december/calendar';
import { clearBests, loadBests, saveScore } from './games/scores';
import AdventCalendar from './components/AdventCalendar';
import Gags from './components/Gags';
import Confetti from './components/Confetti';
import Dial from './components/Dial';
import { MONTHS, getSortedBirthdays } from './utils/birthdayLogic';
import { adventState } from './utils/advent';
import { resolveTheme, themeStyle } from './utils/theme';
import { useWeather } from './hooks/useWeather';
import { useNow } from './hooks/useNow';
import { useDialMode } from './hooks/useDialMode';
import { usePenguinPlay } from './hooks/usePenguinPlay';
import { config as classementEnLigne, importerSiBesoin } from './utils/leaderboard';
import GamesNews from './components/GamesNews';
import { dismissGamesNews, gamesNewsActive } from './utils/gamesNews';
import { TEASER, teaserDue, teaserLater, teaserWindow } from './components/teaserWindow';

const HOUR = 3600000;

/* global __TEST_MODE__ */
// Panneau « Test » : seulement en mode test (npm run dev, préversion dev). Sur main il n'est pas inclus dans le site.
const TestPanel = __TEST_MODE__ ? lazy(() => import('./components/TestPanel')) : null;
const BoardModal = lazy(() => import('./components/BoardModal'));
// La carte de la grande quête de décembre : chargée à l'ouverture
const QuestModal = lazy(() => import('./components/QuestModal'));
// Les films de la quête en mode cinéma, et leur grande annonce (le 1er décembre, puis le jour de chaque épisode)
const FilmPlayer = lazy(() => import('./components/FilmPlayer'));
const FilmPromo = lazy(() => import('./components/FilmPromo'));
// Le teaser du 30 novembre (annonce givrée de 13 h 30 au 1er décembre 9 h)
const TeaserPopup = lazy(() => import('./components/TeaserPopup'));
const laterKey = (now) => `30years:filmLater:${parisDay(now)}`;

// Adresses directes, pratiques pour tester (et à partager pour les jeux libres) : /aventure, /bougies, /quiz, /culture, /ou-est-ce
const PATH_GAMES = { '/aventure': ADVENTURE.id, '/monts': MONTS.id, '/reveillon': 'reveillon', '/chrono': 'chrono', '/bougies': CANDLES.id, '/quiz': QUIZ.id, '/culture': CULTURE.id, '/ou-est-ce': GEO.id };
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
    const isDial = useDialMode();

    const weatherCode = weather?.hourlyData?.hourly?.weathercode?.[new Date().getHours()] ?? null;
    const theme = useMemo(() => resolveTheme(now, weatherCode), [now, weatherCode]);
    const sorted = useMemo(() => getSortedBirthdays(now), [now]);
    const advent = adventState(now);

    const [view, setView] = useState(null);
    const [questOpen, setQuestOpen] = useState(false);
    // filmOpen : identifiant du film joué en mode cinéma (null : aucun)
    const [filmOpen, setFilmOpen] = useState(null);
    // Grande annonce du film le plus récent, tant qu'il n'est pas vu (« Plus tard » : jusqu'au lendemain)
    const [promoHidden, setPromoHidden] = useState(() => {
        try {
            return !!window.localStorage.getItem(laterKey(new Date()));
        } catch {
            return false;
        }
    });
    const promoFilm = isQuestSeason(now) ? latestOpenFilm(now) : null;
    const showPromo = !promoHidden && !filmOpen && !!promoFilm && !loadQuest().films[promoFilm.id];
    const [teaserHidden, setTeaserHidden] = useState(false);
    const showTeaser = !teaserHidden && !filmOpen && teaserDue(now, loadQuest().films.teaser);
    const [disco, setDisco] = useState(false);
    const [shake, setShake] = useState(false);
    const [toast, setToast] = useState('');
    const [confetti, setConfetti] = useState(0);
    const [gag, setGag] = useState(null);
    const [bests, setBests] = useState(() => loadBests(ALL_GAMES.map((g) => g.id)));
    // ?jeu=snowball ouvre directement un jeu (s'il est débloqué, ou toujours en mode test), /aventure ouvre le jeu d'aventure
    const [gameId, setGameId] = useState(() => {
        const fromPath = pathGame();
        if (fromPath) return fromPath;
        const id = new URLSearchParams(window.location.search).get('jeu');
        const g = getGame(id);
        if (!g) return null;
        return __TEST_MODE__ || isUnlocked(g, advent, now, { isBirthday: sorted[0].days === 0 }) ? g.id : null;
    });

    const [gamesNewsHidden, setGamesNewsHidden] = useState(false);
    const [gamesList, setGamesList] = useState(false); // fenêtre « Tous les jeux »
    // Classements en ligne : disponibles si l'API répond
    const [enLigne, setEnLigne] = useState(false);
    const [board, setBoard] = useState(null); // fenêtre des classements : { jeu, fin }
    useEffect(() => {
        classementEnLigne().then((c) => setEnLigne(!!c));
        importerSiBesoin(); // anciens records de ce navigateur, pour ceux qui ont déjà un pseudo
    }, []);

    const gameOpen = useRef(false);
    gameOpen.current = !!gameId || !!board; // partie ou classements ouverts : pas de rechargement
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
        toastTimer.current = setTimeout(() => setToast(''), 2800);
    }, []);

    const boom = useCallback(() => {
        clearTimeout(confettiTimer.current);
        setConfetti((k) => k + 1);
        confettiTimer.current = setTimeout(() => setConfetti(0), 3400);
    }, []);

    const play = usePenguinPlay(boom);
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
        setGameId(null);
        // Arrivé par une adresse directe (/aventure…) : on revient à l'accueil sans recharger la page
        if (pathGame()) window.history.replaceState(null, '', '/');
        if (reloadPending.current) window.location.reload();
    }, []);

    const onGameScore = useCallback((id, score) => {
        const g = getGame(id);
        // Un score nul n'est jamais un record (partie ratée d'entrée)
        if (!g?.lowerIsBetter && score <= 0) return false;
        const record = saveScore(id, score, g?.lowerIsBetter);
        if (record) setBests((b) => ({ ...b, [id]: score }));
        return record;
    }, []);

    useEffect(() => () => {
        clearTimeout(toastTimer.current);
        clearTimeout(confettiTimer.current);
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
    const todays = dailyGames(now);
    const today = todays[0] || null;
    const boardGames = enLigne
        ? [
            ...todays,
            ...freeGames.filter((g) => !todays.includes(g)), QUIZ, CANDLES,
            ...[...QUEST_GAMES, ...GAMES].filter((g) => isUnlocked(g, advent, now))
        ]
        : [];
    const openBoards = boardGames.length ? () => { setGamesList(false); setBoard({ jeu: (today || boardGames[0]).id, fin: null }); } : null;
    // Bandeau des jeux libres (du 18 au 30 novembre)
    const newsGames = todays.length ? todays : [CULTURE, GEO];
    const newsId = todays.length ? todays.map((g) => g.id).join('+') : 'quiz-geo';
    const gamesNews = gamesNewsActive(now, isToday, newsId) && !gamesNewsHidden && !showTeaser;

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

    if (isDial) return <Dial theme={theme} sorted={sorted} advent={advent} news={teaserWindow(now)} />;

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
            if (g.quest) {
                const ep = questEpisode(g.quest);
                flash(episodeState(g.quest, now) === 'locked-prev'
                    ? `Épisode ${ep.ep} : termine d’abord l’épisode ${ep.ep - 1} (ou attends deux jours).`
                    : `Épisode ${ep.ep} : ouverture le ${g.door} décembre.`);
                return;
            }
            flash(g.birthdayOnly ? 'Ce jeu n’apparaît que le jour d’un anniversaire.'
                : g.from ? `${g.title} : disponible ${g.from.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à 9 h.`
                : `${g.title} : disponible le ${g.door} décembre.`);
            return;
        }
        setQuestOpen(false);
        setGameId(id);
    };

    // Les jeux de la quête reçoivent la date (graine du jour) et un retour vers la carte de la quête
    const gameProps = (id) => {
        if (id === CANDLES.id) return { people: isToday ? group : [] };
        const g = getGame(id);
        if (g?.frame) return { src: g.frame, title: g.title, gameId: g.id };
        if (g?.quest) {
            return {
                now,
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

    // Vue Avent : pas de liste des anniversaires (elle reste dans l'onglet « Anniversaires »), sauf un rappel le jour J
    const listItems = sorted.slice(group.length, group.length + 4);
    const shownCount = group.length + 4;
    const todayNames = group.map((p) => p.name).join(' et ');
    const restCount = Math.max(0, sorted.length - shownCount);
    const lastMonth = sorted[sorted.length - 1].nextBirthday.getMonth();
    const horizon = lastMonth === now.getMonth() ? 'dans l’année' : `d’ici ${MONTHS[lastMonth]}`;
    const restLabel = restCount > 0
        ? `Et ${restCount} ${restCount > 1 ? 'autres' : 'autre'} ${horizon}.`
        : null;


    return (
        <div className={`app${gameId || filmOpen ? ' is-gaming' : ''}`} style={themeStyle(theme)} onWheel={onWheel}>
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
                    onHistory={freeGames.length ? () => setGamesList(true) : null}
                    games={[...todays, QUIZ, ...freeGames.filter((g) => !todays.includes(g))].map((g) => ({ id: g.id, title: g.title, icon: g.icon, onPlay: () => openGame(g.id) }))
                        .concat(freeGames.length ? [{ id: 'historique', title: 'Historique', icon: 'history', onPlay: () => setGamesList(true) }] : [])
                        .concat(openBoards ? [{ id: 'classements', title: 'Classements', icon: 'trophy', onPlay: openBoards }] : [])}
                    onBoards={openBoards}
                />

                <main className={`main${isAvent ? ' main--avent' : ''}`}>
                    {isAvent
                        ? <AdventCalendar now={now} bests={bests} onPlay={openGame} onQuest={() => setQuestOpen(true)} />
                        : <Countdown group={group} now={now} play={play} onWish={onWish} onCandles={() => openGame(CANDLES.id)} />}
                    {isAvent ? (
                        <aside className={`side side--avent${isToday ? ' has-bday' : ''}`}>
                            {isToday && (
                                <button type="button" className="tile glass bday-strip" onClick={onHome}>
                                    <Icon name="cake" size={22} />
                                    <span>
                                        <strong>Aujourd’hui : {todayNames} !</strong>
                                        <span>Voir l’anniversaire</span>
                                    </span>
                                </button>
                            )}
                            <GamesTile openCount={advent.openCount} now={now} bests={bests} onPlay={openGame} />
                        </aside>
                    ) : (
                        <aside className="side">
                            <UpcomingList
                                title="Ensuite"
                                items={listItems}
                                restLabel={restLabel}
                                play={play}
                                onQuiz={() => openGame(QUIZ.id)}
                            />
                            <GameTiles todays={todays} games={freeGames} bests={bests} onPlay={openGame} onHistory={() => setGamesList(true)} />
                        </aside>
                    )}
                </main>

                <footer className="footer-hint hide-short">
                    <p className="glass">Psst : les pingouins ont des secrets.</p>
                </footer>
            </div>

            {gamesList && !gameId && !board && (
                <GamesList games={freeGames} todays={todays} bests={bests} onPlay={(id) => { setGamesList(false); openGame(id); }} onBoards={openBoards} onClose={() => setGamesList(false)} />
            )}
            {gamesNews && !gameId && !board && !gamesList && (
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
            <Gags gag={gag} people={sorted} />
            {TestPanel && !gameId && (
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
                    onClose={closeGame}
                    gameProps={gameProps(gameId)}
                    now={now}
                />
            )}
            {questOpen && !gameId && !filmOpen && (
                <Suspense fallback={null}>
                    <QuestModal now={now} onPlay={openGame} onClose={() => setQuestOpen(false)} onFilm={(id) => setFilmOpen(id)} available={(id) => !!getGame(id)} />
                </Suspense>
            )}
            {showTeaser && !gameId && !board && !gamesList && (
                <Suspense fallback={null}>
                    <TeaserPopup
                        onWatch={() => setFilmOpen(TEASER.id)}
                        onLater={() => {
                            teaserLater();
                            setTeaserHidden(true);
                        }}
                    />
                </Suspense>
            )}
            {showPromo && !gameId && !questOpen && (
                <Suspense fallback={null}>
                    <FilmPromo
                        film={promoFilm}
                        onWatch={() => setFilmOpen(promoFilm.id)}
                        onLater={() => {
                            try {
                                window.localStorage.setItem(laterKey(now), '1');
                            } catch {
                                /* stockage indisponible : l'annonce reviendra au prochain chargement */
                            }
                            setPromoHidden(true);
                        }}
                    />
                </Suspense>
            )}
            {filmOpen && (
                <Suspense fallback={<div className="cinema" />}>
                    <FilmPlayer
                        key={filmOpen}
                        film={filmOpen === TEASER.id ? TEASER : filmById(filmOpen)}
                        onClose={() => {
                            setFilmOpen(null);
                            setPromoHidden(true);
                        }}
                        onPlay={() => {
                            setFilmOpen(null);
                            setPromoHidden(true);
                            setQuestOpen(true);
                        }}
                    />
                </Suspense>
            )}
            {board && (
                <Suspense fallback={null}>
                    <BoardModal games={boardGames} jeu={board.jeu} fin={board.fin} onPick={(jeu) => setBoard((b) => ({ ...b, jeu }))} onClose={closeBoard} />
                </Suspense>
            )}
        </div>
    );
}

export default App;
