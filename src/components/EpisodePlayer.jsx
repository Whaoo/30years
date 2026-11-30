import { useEffect, useRef, useState } from 'react';
import Icon from './Icons';
import { markEpisodeSeen } from '../december/quest';

// Un épisode de « Les éclats de l'Étoile » pas encore filmé (sinon : sa vidéo dans FilmPlayer, voir src/december/episodes.js),
// joué en direct dans l'archipel 3D (public/jeux/archipel.html?episode=N),
// en pleine page sur fond noir, comme le mode cinéma. Ouvert depuis un clic : ce geste autorise le son.
// La page prévient quand l'épisode est fini (postMessage { type: '30years:episode', ep, state: 'end' }) :
// l'écran de fin propose le jeu de la porte (« À toi de jouer ! »), de revoir l'épisode, ou de fermer.
export default function EpisodePlayer({ ep, title, eyebrow, game, onPlay, onQuest, onClose }) {
    const frame = useRef(null);
    const [run, setRun] = useState(0); // « Revoir » recharge le cadre
    const [ended, setEnded] = useState(false);
    const [ready, setReady] = useState(false);

    useEffect(() => {
        const onMessage = (e) => {
            if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
            const d = e.data;
            if (!d || d.type !== '30years:episode' || d.ep !== ep) return;
            if (d.state === 'start') setReady(true);
            if (d.state === 'end') {
                markEpisodeSeen(ep);
                setEnded(true);
            }
        };
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('message', onMessage);
        window.addEventListener('keydown', onKey);
        return () => {
            window.removeEventListener('message', onMessage);
            window.removeEventListener('keydown', onKey);
        };
    }, [ep, onClose]);

    const again = () => {
        setEnded(false);
        setReady(false);
        setRun((n) => n + 1);
    };

    return (
        <div className="cinema cinema--episode is-chrome" role="dialog" aria-modal="true" aria-label={title} onWheel={(e) => e.stopPropagation()}>
            <iframe
                key={run}
                ref={frame}
                className="cinema__frame"
                src={`/jeux/archipel.html?episode=${ep}`}
                title={title}
                allow="autoplay; fullscreen"
                onLoad={() => frame.current?.focus()}
            />
            {!ready && !ended && (
                <div className="cinema__wait" aria-hidden="true">
                    <span className="eyebrow">{eyebrow}</span>
                    <b>{title}</b>
                    <small>L’archipel se prépare…</small>
                </div>
            )}
            <button type="button" className="cinema__close" onClick={onClose} aria-label="Fermer l’épisode (Échap)">
                <Icon name="close" size={24} />
            </button>
            {ended && (
                <div className="cinema__end">
                    <p className="cinema__eyebrow">{game ? `${eyebrow} · ${game.title}` : eyebrow}</p>
                    {game && onPlay ? (
                        <button type="button" className="btn btn--primary btn--icon cinema__go" onClick={onPlay}>
                            <Icon name="play" size={20} />
                            À toi de jouer !
                        </button>
                    ) : (
                        <button type="button" className="btn btn--primary btn--icon cinema__go" onClick={onQuest || onClose}>
                            <Icon name="map" size={20} />
                            {onQuest ? 'Voir l’archipel et la quête' : 'Fermer'}
                        </button>
                    )}
                    <button type="button" className="btn btn--ghost" onClick={again}>Revoir l’épisode</button>
                </div>
            )}
        </div>
    );
}
