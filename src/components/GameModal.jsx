import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import Icon from './Icons';
import { formatScore } from '../games';
import { config, essaisAvant, moi } from '../utils/leaderboard';
import { questionPour } from '../utils/avis';
import AvisPopup from './AvisPopup';
import PseudoGate, { pseudoPlusTard } from './PseudoGate';
import { MALUS_JOUR, MALUS_TXT, QUEST_UNTIL, bonusActif, bonusHeure, day, doorByGame, malusActif } from '../december/calendar';
import { loadQuest, officialOf, setAvant } from '../december/quest';

const Leaderboard = lazy(() => import('./Leaderboard'));

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

// Le bandeau des essais officiels, bien visible au-dessus d'un jeu de porte : seuls les N premiers essais comptent pour
// le classement de la porte et le classement général ; une partie compte dès qu'elle commence, même quittée avant la fin
// (demande du commanditaire) ; ensuite, on rejoue pour le plaisir et le record.
// Avant l'ouverture de la porte (adresse directe /tour…) : partie d'entraînement, hors classement.
function EssaisBandeau({ game, now }) {
    const p = game.december ? doorByGame(game.id) : null;
    if (!p || !now || now >= QUEST_UNTIL) return null;
    const n = p.tries;
    if (now < day(p.d)) {
        return (
            <div className="game-essais is-avant" role="note">
                <Icon name="lock" size={18} />
                <p className="game-essais__long"><strong>Entraînement</strong> La porte {p.d} ouvre {JOURS[day(p.d).getDay()]} {p.d} décembre à 9 h : cette partie ne compte pas pour le classement.</p>
                <p className="game-essais__court"><strong>Entraînement</strong> hors classement, la porte ouvre le {p.d} à 9 h</p>
            </div>
        );
    }
    const q = loadQuest();
    const off = officialOf(game.id, q, game.lowerIsBetter);
    const essais = q.tries[game.id] || [];
    const max = off.max;
    const enCoursOfficiel = off.enCours && off.courant != null;
    const fini = off.enCours ? off.courant == null : off.prochain == null;
    // essais bonus (porte 17) : pour qui avait dépassé ses N essais, 2 parties de plus, commencées après l'heure des bonus
    const une = max === 1; // portes à une seule partie officielle (21 à 23)
    const regle = une ? 'Une seule partie compte' : off.decale ? `Tes ${n} premiers essais et ${off.bonus} essais bonus comptent` : `Seuls tes ${max} premiers essais comptent`;
    const tous = une ? 'Ta partie officielle' : `Tes ${n} essais officiels${off.bonus ? ` et tes ${off.bonus} essais bonus` : ''}`;
    const prochainTxt = off.prochainBonus ? `essai bonus ${off.prochainBonus} sur ${off.bonus}` : une ? 'ta partie officielle' : `essai officiel ${off.prochain} sur ${max}`;
    const courantTxt = off.courantBonus ? `Essai bonus ${off.courantBonus} sur ${off.bonus} en cours` : une ? 'Ta partie officielle est en cours' : `Essai officiel ${off.courant} sur ${max} en cours`;
    const heure = off.bonus ? ` (bonus : parties commencées après ${bonusHeure(p)})` : '';
    const meilleur = off.score != null ? ` Ton score officiel : ${formatScore(game, off.score)}.` : '';
    const officiel = off.score != null ? ` · officiel : ${formatScore(game, off.score)}` : '';
    const abandons = off.abandons ? ` (${off.abandons} abandonné${off.abandons > 1 ? 's' : ''})` : '';
    // après Noël : une partie officielle ne rapporte plus que 80 % des points de sa place au classement général (MALUS)
    const tard = malusActif(now) && p.shards > 0;
    const malus = tard ? `, à ${MALUS_TXT} des points depuis le ${MALUS_JOUR} décembre` : '';
    const malusCourt = tard ? ` · points à ${MALUS_TXT}` : '';
    return (
        <div className={`game-essais${fini ? ' is-fini' : ''}`} role="note" aria-live="polite">
            <span className="game-essais__pips" aria-hidden="true">
                {off.places.map((idx, k) => {
                    const encours = off.enCours && idx === q.encours[game.id];
                    const cls = idx >= essais.length ? '' : encours ? 'is-encours' : essais[idx] == null ? 'is-abandon' : 'is-joue';
                    return <i key={k} className={`${cls}${off.decale && k >= n ? ' is-bonus' : ''}`} />;
                })}
            </span>
            {/* téléphone : la même chose sur une ligne (la règle reste écrite : seuls les N premiers essais comptent) */}
            <p className="game-essais__court">
                {fini ? <><strong>Hors classement</strong> {une ? 'ta partie officielle est jouée' : off.bonus ? 'essais et bonus joués' : `tes ${n} essais officiels sont joués`}{officiel}</>
                    : enCoursOfficiel ? <><strong>{off.courantBonus ? `Essai bonus ${off.courantBonus}/${off.bonus}` : une ? 'Partie officielle' : `Essai ${off.courant}/${max}`} en cours</strong> il compte même quitté{malusCourt}{officiel}</>
                        : off.prochainBonus ? <><strong>Essai bonus {off.prochainBonus}/{off.bonus}</strong> il compte pour le classement{malusCourt}{officiel}</>
                            : une ? <><strong>Une seule partie compte</strong> va jusqu’au bout{malusCourt}{officiel}</>
                                : <><strong>Seuls tes {max} premiers essais comptent</strong> prochain{'\u00a0'}:{'\u00a0'}{off.prochain}/{max}{malusCourt}{officiel}</>}
            </p>
            {fini ? (
                <p className="game-essais__long"><strong>Hors classement</strong> {tous} {une ? 'est jouée' : 'sont joués'}{abandons} : les parties suivantes ne comptent plus pour le classement, seulement pour ton record.{meilleur}</p>
            ) : enCoursOfficiel ? (
                <p className="game-essais__long"><strong>{courantTxt}</strong> Il compte même si tu quittes avant la fin. {regle} pour le classement{heure}{malus}.{meilleur}</p>
            ) : (
                <p className="game-essais__long"><strong>{regle}</strong> pour le classement{heure}{malus} · prochaine partie : {prochainTxt}{abandons}. Une partie compte dès qu’elle commence, même quittée avant la fin.{meilleur}</p>
            )}
        </div>
    );
}

// Fenêtre plein écran qui accueille un mini-jeu (chargé à la demande)
export default function GameModal({ game, best, onScore, onStart, onClose, gameProps, now }) {
    const closeRef = useRef(null);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    // Classement en ligne : affiché seulement si l'API répond (Cloudflare Pages Functions + D1)
    const [enLigne, setEnLigne] = useState(false);
    const [boardOpen, setBoardOpen] = useState(false);
    const [fin, setFin] = useState(null);
    // Avant le jeu : une question éventuelle (avis), puis le pseudo s'il n'y en a pas encore. null = on vérifie.
    const [etape, setEtape] = useState(null);
    const [question] = useState(() => questionPour(game, now));
    const [suggestion, setSuggestion] = useState('');
    const enLigneRef = useRef(false);
    enLigneRef.current = enLigne;
    const pseudoAvant = () => enLigneRef.current && !moi() && !pseudoPlusTard();
    useEffect(() => {
        let vivant = true;
        // l'API ne répond pas vite : on joue sans attendre
        const t = setTimeout(() => vivant && setEtape((e) => e || 'jeu'), 2500);
        config().then((c) => {
            if (!vivant) return;
            setEnLigne(!!c); enLigneRef.current = !!c;
            setEtape((e) => e || (c && question ? 'avis' : pseudoAvant() ? 'pseudo' : 'jeu'));
        });
        return () => { vivant = false; clearTimeout(t); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const apresAvis = (estLaPersonne) => {
        if (estLaPersonne && question) setSuggestion(question.pour);
        setEtape(pseudoAvant() ? 'pseudo' : 'jeu');
    };

    // Jeu à plusieurs classements (Col du Fuji : un par circuit) : le jeu dit lequel est en cours
    const [sous, setSous] = useState(null);
    const choisirSous = useCallback((id) => { setSous(id === game.id ? null : id); }, [game.id]);
    const jeuBoard = sous ? { ...game, id: sous } : game;

    // Fin de partie : record local comme avant (classement principal seulement), puis le classement s'ouvre avec ce score
    const [, setEssai] = useState(0); // redessine le bandeau des essais après chaque partie commencée ou finie
    useEffect(() => {
        const p = game.december ? doorByGame(game.id) : null;
        if (!bonusActif(p)) return;
        let vivant = true;
        essaisAvant(game.id).then((r) => { if (vivant && r && Number.isInteger(r.avant) && setAvant(game.id, r.avant)) setEssai((k) => k + 1); });
        return () => { vivant = false; };
    }, [game.december, game.id]);
    // Le jeu signale le début d'une partie (jeux de porte) : elle compte tout de suite comme un essai officiel
    const handleStart = useCallback((jeu) => {
        if (jeu && jeu !== game.id) return;
        if (onStart) onStart(game.id);
        setEssai((k) => k + 1);
    }, [game.id, onStart]);
    const handleScore = useCallback((score, jeu) => {
        const record = !jeu || jeu === game.id ? onScore(game.id, score) : false;
        setEssai((k) => k + 1);
        if (score > 0 && enLigneRef.current) {
            setFin((f) => ({ score, jeu: jeu || game.id, n: (f?.n || 0) + 1 }));
            setBoardOpen(true);
        }
        return record;
    }, [game.id, onScore]);
    const Game = game.component;

    return (
        <div
            className="game-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="game-title"
            onWheel={(e) => e.stopPropagation()}
        >
            <div className={`game-panel glass${game.december ? ' is-porte' : ''}`}>
                <header className="game-head">
                    <div className="game-head__title">
                        <span className="eyebrow">{game.eyebrow || `Mini-jeu · porte ${game.door}`}</span>
                        <h2 id="game-title" className="game-title">{game.title}</h2>
                    </div>
                    <span className="game-best">
                        <Icon name="trophy" size={18} />
                        <span>Record : {formatScore(game, best)}</span>
                    </span>
                    {enLigne && (
                        <button type="button" className={`game-board-btn${boardOpen ? ' is-on' : ''}`} onClick={() => setBoardOpen((o) => !o)} aria-pressed={boardOpen}>
                            Classement
                        </button>
                    )}
                    <button ref={closeRef} type="button" className="game-close" onClick={onClose} aria-label="Fermer le jeu (Échap)">
                        <Icon name="close" size={22} />
                    </button>
                </header>
                <EssaisBandeau game={game} now={now} />
                <div className={`game-body${boardOpen ? ' has-board' : ''}`}>
                    <div className="game-stage">
                        {etape === 'jeu' ? (
                            <Suspense fallback={<p className="game-loading">Chargement…</p>}>
                                <Game onScore={handleScore} onStart={handleStart} onBoard={choisirSous} {...gameProps} />
                            </Suspense>
                        ) : etape === 'avis' ? (
                            <AvisPopup question={question} jeu={game.id} onDone={apresAvis} />
                        ) : etape === 'pseudo' ? (
                            <PseudoGate game={game} suggestion={suggestion} onDone={() => setEtape('jeu')} />
                        ) : <p className="game-loading">Chargement…</p>}
                    </div>
                    {boardOpen && (
                        <Suspense fallback={null}>
                            <Leaderboard game={jeuBoard} fin={fin && fin.jeu === jeuBoard.id ? fin : null} onClose={() => setBoardOpen(false)} />
                        </Suspense>
                    )}
                </div>
                {game.help && <p className="game-help">{game.help}</p>}
            </div>
        </div>
    );
}
