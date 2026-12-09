import { Suspense, lazy, useEffect, useRef } from 'react';

const Leaderboard = lazy(() => import('./Leaderboard'));
const GeneralBoard = lazy(() => import('./GeneralBoard'));

// Les classements hors fenêtre de jeu : bouton « Classements » de l'en-tête (tous les jeux ouverts),
// et classement de la cave à la remontée (fin = le temps qui vient d'être fait).
// groups : les jeux rangés en rubriques ({ id, title, games }) ; jeu : celui affiché ; onPick(id) pour changer.
// Trop de pastilles d'un coup (35 le 9 décembre) : en haut les rubriques (Décembre, Novembre, Bonus), puis seulement
// les pastilles de la rubrique du jeu affiché. Changer de rubrique rouvre le dernier jeu vu dans celle-ci (sinon le premier).
// En décembre, la première pastille est le classement général de la quête (`general: true`, GeneralBoard.jsx),
// puis les portes, la plus récente en tête (« 9 · Blind test »).
const lastSeen = {};
export default function BoardModal({ groups, jeu, fin, onPick, onClose }) {
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);
    const all = groups.flatMap((g) => g.games);
    const game = all.find((g) => g.id === jeu) || all[0];
    const group = groups.find((gr) => gr.games.some((g) => g.id === game?.id)) || groups[0];
    if (group && game) lastSeen[group.id] = game.id;
    // sur téléphone, les pastilles tiennent sur une ligne qui défile : celle du jeu choisi reste en vue
    const strip = useRef(null);
    useEffect(() => {
        const s = strip.current;
        const b = s?.querySelector('[aria-pressed="true"]');
        if (!b || s.scrollWidth <= s.clientWidth) return;
        const rs = s.getBoundingClientRect(), rb = b.getBoundingClientRect();
        s.scrollLeft += rb.left - rs.left - (rs.width - rb.width) / 2;
    }, [game?.id]);
    if (!game) return null;
    const label = (g) => (g.door ? <><i>{g.door}</i>{g.short || g.title}</> : (g.short || g.title));
    return (
        <div className="game-modal board-modal" role="dialog" aria-modal="true" aria-label={`Classement : ${game.title}`} onWheel={(e) => e.stopPropagation()}
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="board-box">
                {(groups.length > 1 || group.games.length > 1) && (
                    <div className="board-choix">
                        {groups.length > 1 && (
                            <div className="board-rubriques" role="group" aria-label="Rubrique">
                                {groups.map((gr) => (
                                    <button key={gr.id} type="button" aria-pressed={gr.id === group.id}
                                        onClick={() => { if (gr.id !== group.id) onPick(lastSeen[gr.id] && gr.games.some((g) => g.id === lastSeen[gr.id]) ? lastSeen[gr.id] : gr.games[0].id); }}>
                                        {gr.title} <span>{gr.games.length}</span>
                                    </button>
                                ))}
                            </div>
                        )}
                        {group.games.length > 1 && (
                            <div className="board-jeux" role="group" aria-label={`Jeux : ${group.title}`} ref={strip}>
                                {group.games.map((g) => (
                                    <button key={g.id} type="button" aria-pressed={g.id === game.id} title={g.door ? `Porte ${g.door} : ${g.title}` : g.title} onClick={() => onPick(g.id)}>
                                        {label(g)}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}
                <Suspense fallback={null}>
                    {/* key : un panneau neuf à chaque jeu (onglet, pseudo, place) */}
                    {game.general
                        ? <GeneralBoard onClose={onClose} />
                        : <Leaderboard key={game.id} game={game} fin={fin && fin.jeu === game.id ? fin : null} onClose={onClose} />}
                </Suspense>
            </div>
        </div>
    );
}
