import { Suspense, lazy, useEffect, useRef } from 'react';

const Leaderboard = lazy(() => import('./Leaderboard'));
const GeneralBoard = lazy(() => import('./GeneralBoard'));

// Les classements hors fenêtre de jeu : bouton « Classements » de l'en-tête (tous les jeux ouverts),
// et classement de la cave à la remontée (fin = le temps qui vient d'être fait).
// games : les jeux proposés (pastilles en haut) ; jeu : celui affiché ; onPick(id) pour changer.
// En décembre, la première pastille est le classement général de la quête (`general: true`, GeneralBoard.jsx).
export default function BoardModal({ games, jeu, fin, onPick, onClose }) {
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);
    const game = games.find((g) => g.id === jeu) || games[0];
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
    return (
        <div className="game-modal board-modal" role="dialog" aria-modal="true" aria-label={`Classement : ${game.title}`} onWheel={(e) => e.stopPropagation()}
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="board-box">
                {games.length > 1 && (
                    <div className="board-jeux" role="group" aria-label="Choix du jeu" ref={strip}>
                        {games.map((g) => (
                            <button key={g.id} type="button" aria-pressed={g.id === game.id} title={g.title} onClick={() => onPick(g.id)}>
                                {g.short || g.title}
                            </button>
                        ))}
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
