import Icon from './Icons';
import { decemberGames, formatScore } from '../games';
import { shardCount, shardTotal } from '../december/quest';

// Tuile « Les jeux de décembre » de la vue Avent : les 18 jeux des portes, chacun verrouillé jusqu'à sa porte (9 h).
// En bas, deux barres de même largeur : la quête (carte et classement) et l'Historique
// (les jeux de novembre et les mini-jeux d'avant, hors classement de la quête).
export default function GamesTile({ now = new Date(), bests, onPlay, onHistory, onQuest }) {
    const games = decemberGames();
    const open = games.filter((g) => now >= g.from).length;
    return (
        <div className="tile glass games-tile">
            <div className="games-tile__head">
                <span className="games-tile__title">Les jeux de décembre</span>
                <span className="games-tile__meta">{open}/{games.length} ouverts</span>
            </div>
            <div className="games-tile__grid">
                {games.map((g) => {
                    const ok = now >= g.from;
                    return (
                        <button
                            key={g.id}
                            type="button"
                            className={`gbtn${ok ? '' : ' gbtn--locked'}`}
                            aria-disabled={!ok}
                            aria-label={ok ? `Jouer à ${g.title}` : `${g.title}, porte du ${g.door} décembre`}
                            title={g.title}
                            onClick={() => onPlay(g.id)}
                        >
                            <Icon name={ok ? g.icon : 'lock'} size={20} />
                            <span className="gbtn__name">{g.short}</span>
                            <span className="gbtn__meta">{ok ? formatScore(g, bests[g.id]) : `${g.door} déc.`}</span>
                        </button>
                    );
                })}
            </div>
            {onQuest && (
                <button type="button" className="games-tile__bar games-tile__quest" onClick={onQuest}>
                    <Icon name="shard" size={16} />
                    <span>La quête : {shardCount()}/{shardTotal} éclats · carte et classement</span>
                    <span aria-hidden="true">›</span>
                </button>
            )}
            {onHistory && (
                <button type="button" className="games-tile__bar games-tile__more" onClick={onHistory}>
                    <Icon name="history" size={16} />
                    <span>Novembre et bonus : les autres jeux, hors quête</span>
                    <span aria-hidden="true">›</span>
                </button>
            )}
        </div>
    );
}
