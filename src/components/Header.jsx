import { useEffect, useRef, useState } from 'react';
import Icon from './Icons';
import WeatherWidget from './WeatherWidget';

function LogoMark() {
    return (
        <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true" focusable="false">
            <circle cx="17" cy="17" r="16" style={{ fill: 'var(--accent)' }} />
            <path d="M17 6C12 6 9 10 9 16C9 22 12 27 17 27C22 27 25 22 25 16C25 10 22 6 17 6Z" fill="#1d2542" />
            <ellipse cx="17" cy="21" rx="5.5" ry="6" fill="#f4f7fb" />
            <circle cx="14" cy="14" r="1.8" fill="#fff" />
            <circle cx="20" cy="14" r="1.8" fill="#fff" />
            <path d="M15 16.5Q17 15.5 19 16.5Q18.5 18.5 17 18.7Q15.5 18.5 15 16.5Z" fill="#ff9f43" />
        </svg>
    );
}

// Sur téléphone, la colonne de droite (et ses liens vers les jeux) est masquée : un bouton « Plus » bien visible les remplace
// (aussi utilisé par l'accueil de décembre, Pellicule.jsx)
export function GamesMenu({ games }) {
    const [open, setOpen] = useState(false);
    const box = useRef(null);
    useEffect(() => {
        if (!open) return undefined;
        const away = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
        const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('pointerdown', away);
        window.addEventListener('keydown', esc);
        return () => { document.removeEventListener('pointerdown', away); window.removeEventListener('keydown', esc); };
    }, [open]);
    return (
        <div className="jeux-menu" ref={box}>
            <button type="button" className="jeux-menu__btn glass" aria-expanded={open} aria-label="Plus : jeux, épisodes, agenda, classements" title="Plus" onClick={() => setOpen((o) => !o)}>
                <Icon name="menu" size={20} />
                <span className="jeux-menu__txt">Plus</span>
                {games.some((g) => g.badge) && <span className="jeux-menu__dot" aria-hidden="true" />}
            </button>
            {open && (
                <div className="jeux-menu__list" role="menu">
                    {games.map((g) => (
                        <button key={g.id} type="button" role="menuitem" onClick={() => { setOpen(false); g.onPlay(); }}>
                            <Icon name={g.icon} size={18} />
                            {g.title}
                            {g.badge && <span className="jeux-menu__dot jeux-menu__dot--item" aria-hidden="true" />}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

export default function Header({ theme, weather, isAvent, isDecember, daysToStart, onHome, onAvent, onLogo, onAdventure, onQuest, onBoards, onHistory, games = [] }) {
    return (
        <header className="header">
            <div className="header__left">
                <button type="button" className="logo glass" onClick={onLogo} aria-label="30years">
                    <LogoMark />
                    <span>30years</span>
                </button>
                <span className="chip glass-soft hide-sm">
                    <span className="chip__dot" />
                    <span>{theme.label} · {theme.timeLabel}</span>
                </span>
                <WeatherWidget weather={weather} night={theme.timeOfDay === 'night'} />
            </div>
            <div className="header__right">
                {onQuest && (
                    <button type="button" className="adv-btn" onClick={onQuest} aria-label="Ouvrir la Grande Quête de Flocon">
                        <Icon name="map" size={18} />
                        <span>La quête</span>
                    </button>
                )}
                {onHistory && (
                    <button type="button" className="boards-btn glass hide-sm" onClick={onHistory} aria-label="Historique des jeux de novembre" title="Historique des jeux">
                        <Icon name="history" size={20} />
                    </button>
                )}
                {onBoards && (
                    <button type="button" className="boards-btn glass hide-sm" onClick={onBoards} aria-label="Classements de tous les jeux" title="Classements">
                        <Icon name="trophy" size={20} />
                    </button>
                )}
                <nav className="segs glass" aria-label="Choix de la vue">
                    <button type="button" className="seg" aria-pressed={!isAvent} onClick={onHome}>
                        Anniversaires
                    </button>
                    <button
                        type="button"
                        className="seg"
                        aria-pressed={isAvent}
                        aria-disabled={!isDecember}
                        onClick={onAvent}
                    >
                        <span className="seg__long">Calendrier de l&apos;Avent</span>
                        <span className="seg__short">Avent</span>
                        {!isDecember && (
                            <span className="seg__lock">
                                <Icon name="lock" size={13} />
                                <span>J-{daysToStart}</span>
                            </span>
                        )}
                    </button>
                </nav>
                {games.length > 0 && <GamesMenu games={games} />}
            </div>
        </header>
    );
}
