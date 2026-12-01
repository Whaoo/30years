import { useEffect, useState } from 'react';
import Icon from './Icons';
import { dayLabel, formatScore } from '../games';

// Historique : tous les jeux de novembre déjà sortis, jouables même après leur jour (ceux du jour en tête),
// avec la date de sortie et le record de ce navigateur (et, pour le Col du Fuji, le circuit du jour : game.note).
// En décembre (`groups`), deux rubriques repliées : « Novembre » et « Décembre » ; un clic sur l'une la déplie.
export default function GamesList({ games, groups = null, todays, bests, now, onPlay, onBoards, onClose }) {
    const [open, setOpen] = useState({});
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);
    const byDate = (list) => [...list].sort((a, b) => (b.from || 0) - (a.from || 0));
    const autres = byDate(games.filter((g) => !todays.includes(g)));
    const liste = [...todays, ...autres];
    const item = (g) => (
        <li key={g.id}>
            <button type="button" className="glist__item" onClick={() => onPlay(g.id)}>
                <span className="glist__icon"><Icon name={g.icon} size={22} /></span>
                <span className="glist__txt">
                    <b>{g.title}{todays.includes(g) ? <em>Jeu du jour</em> : <i>{g.from ? dayLabel(g) : 'bonus'}</i>}</b>
                    <span>{g.pitch || g.help?.split('. ')[0]}</span>
                    {g.note && g.note(now) && <span className="glist__note">{g.note(now)}</span>}
                </span>
                <span className="glist__rec">{bests[g.id] != null ? formatScore(g, bests[g.id]) : 'à toi'}</span>
            </button>
        </li>
    );
    return (
        <div className="game-modal board-modal" role="dialog" aria-modal="true" aria-label="Historique des jeux" onWheel={(e) => e.stopPropagation()}
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="glist">
                <div className="glist__head">
                    <h3 className="glist__title"><Icon name="history" size={18} /> Historique · novembre et bonus</h3>
                    <button type="button" className="lb__close" onClick={onClose} aria-label="Fermer"><Icon name="close" size={18} /></button>
                </div>
                {groups ? (
                    <div className="glist__list">
                        {groups.filter((gr) => gr.games.length).map((gr) => {
                            const ouvert = !!open[gr.id];
                            return (
                                <section key={gr.id} className={`glist__groupe${ouvert ? ' is-open' : ''}`}>
                                    <button type="button" className="glist__rubrique" aria-expanded={ouvert} onClick={() => setOpen((o) => ({ ...o, [gr.id]: !o[gr.id] }))}>
                                        <span className="glist__chevron" aria-hidden="true">▸</span>
                                        <b>{gr.title}</b>
                                        <i>{gr.games.length} jeu{gr.games.length > 1 ? 'x' : ''}</i>
                                    </button>
                                    {ouvert && <ul className="glist__sous">{byDate(gr.games).map(item)}</ul>}
                                </section>
                            );
                        })}
                    </div>
                ) : (
                    <ul className="glist__list">{liste.map(item)}</ul>
                )}
                {onBoards && <button type="button" className="glist__boards" onClick={onBoards}><Icon name="trophy" size={16} /> Classements et podiums</button>}
                <p className="glist__pied">Les jeux de novembre et les mini-jeux d’avant restent jouables ici, à tout moment. Leurs points ne comptent pas pour la quête de décembre.</p>
            </div>
        </div>
    );
}
