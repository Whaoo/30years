import { useEffect, useRef, useState } from 'react';
import Icon from './Icons';
import { markEpisodeSeen, markFilmSeen } from '../december/quest';
import { nowWithOffset } from '../hooks/useNow';

// Mode cinéma : une vidéo (le teaser du 30 novembre, un épisode de décembre) en pleine page, sur fond noir,
// dans la fenêtre du navigateur, la vidéo aux bords arrondis et fondus.
// Ouvert depuis un clic (grande annonce, porte du calendrier, liste des épisodes) : ce geste autorise le son.
// Échap ou la croix referment ; à la fin, « À toi de jouer ! » ouvre le jeu de la porte (ou la quête après le teaser).
// Sur téléphone, un bouton « Plein écran » (en plus de celui de la vidéo), qui passe l'écran en paysage quand c'est possible.
const clampTime = (v, t) => Math.max(0, Math.min((v.duration || t) - 0.1, t));

export default function FilmPlayer({ film, onClose, onPlay, dive, onDive, onAlt }) {
    const wrapRef = useRef(null);
    const videoRef = useRef(null);
    const hideTimer = useRef(0);
    const [ended, setEnded] = useState(false);
    const [chrome, setChrome] = useState(true);
    // onClose change à chaque rendu de la page : gardé dans une référence pour ne pas relancer le film
    const closeRef = useRef(onClose);
    closeRef.current = onClose;

    useEffect(() => {
        markFilmSeen(film.id);
        if (film.ep) markEpisodeSeen(film.ep);
        const v = videoRef.current;
        const play = v && v.play();
        if (play && play.catch) play.catch(() => {});
        const onKey = (e) => {
            if (e.key === 'Escape') closeRef.current();
            if (!v) return;
            if (e.code === 'Space') {
                e.preventDefault();
                if (v.paused) v.play();
                else v.pause();
            }
            // ← → : reculer / avancer de 5 secondes
            if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
                e.preventDefault();
                v.currentTime = clampTime(v, v.currentTime + (e.code === 'ArrowLeft' ? -5 : 5));
            }
        };
        // Avancer et reculer dans la vidéo demande que le serveur sache envoyer un morceau du fichier
        // (requêtes « Range », le cas de Cloudflare). Sinon (serveur local), une fois la vidéo ouverte, on télécharge
        // le film entier en arrière-plan, puis on bascule sur cette copie à l'endroit exact où on en est.
        // Avec un serveur normal, rien de plus n'est téléchargé (important sur téléphone).
        const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        let blobUrl = '';
        const fullySeekable = () => v.seekable.length > 0 && v.seekable.start(0) <= 0.5 && v.seekable.end(0) >= (v.duration || 0) - 1;
        const ensureSeekable = () => {
            if (fullySeekable()) return;
            fetch(film.sources[0].src, ctrl ? { signal: ctrl.signal } : undefined)
                .then((r) => (r.ok ? r.blob() : null))
                .then((blob) => {
                    if (!blob || !videoRef.current || fullySeekable()) return;
                    blobUrl = URL.createObjectURL(blob);
                    const at = v.currentTime;
                    const wasPlaying = !v.paused;
                    v.addEventListener('loadedmetadata', () => {
                        v.currentTime = at;
                        if (wasPlaying) v.play().catch(() => {});
                    }, { once: true });
                    v.src = blobUrl;
                })
                .catch(() => { /* hors ligne ou fenêtre fermée : on garde la lecture en continu */ });
        };
        if (v.readyState >= 1) ensureSeekable();
        else v.addEventListener('loadedmetadata', ensureSeekable, { once: true });
        // plein écran sur téléphone : on tente de basculer en paysage (Android ; l'iPhone le fait tout seul)
        const onFullscreen = () => {
            const o = window.screen && window.screen.orientation;
            if (!o) return;
            try {
                if (document.fullscreenElement) { const r = o.lock && o.lock('landscape'); if (r && r.catch) r.catch(() => {}); }
                else if (o.unlock) o.unlock();
            } catch { /* verrouillage non permis : tant pis */ }
        };
        window.addEventListener('keydown', onKey);
        document.addEventListener('fullscreenchange', onFullscreen);
        return () => {
            window.removeEventListener('keydown', onKey);
            document.removeEventListener('fullscreenchange', onFullscreen);
            v.removeEventListener('loadedmetadata', ensureSeekable);
            clearTimeout(hideTimer.current);
            if (ctrl) ctrl.abort();
            if (blobUrl) URL.revokeObjectURL(blobUrl);
        };
    }, [film]);

    const fullscreen = () => {
        const v = videoRef.current;
        if (!v) return;
        if (v.requestFullscreen) v.requestFullscreen().catch(() => {});
        else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); // iPhone
        if (v.paused) v.play().catch(() => {});
    };

    // Les boutons s'effacent pendant la lecture et reviennent quand la souris bouge
    const wake = () => {
        setChrome(true);
        clearTimeout(hideTimer.current);
        hideTimer.current = setTimeout(() => setChrome(false), 2200);
    };

    return (
        <div ref={wrapRef} className={`cinema${chrome || ended ? ' is-chrome' : ''}`} role="dialog" aria-modal="true" aria-label={film.title} onMouseMove={wake} onTouchStart={wake} onWheel={(e) => e.stopPropagation()}>
            <video
                ref={videoRef}
                className="cinema__video"
                controls
                playsInline
                preload="auto"
                poster={film.poster}
                onPlay={wake}
                onEnded={() => setEnded(true)}
            >
                {film.sources.map((s) => <source key={s.src} src={s.src} type={s.type} />)}
            </video>
            {film.ep && (
                <p className="cinema__caption">
                    <span>Épisode {film.ep}</span>
                    <b>{film.title}</b>
                </p>
            )}
            <button type="button" className="cinema__close" onClick={() => closeRef.current()} aria-label={film.ep ? 'Fermer l’épisode (Échap)' : 'Fermer le film (Échap)'}>
                <Icon name="close" size={24} />
            </button>
            {!ended && (
                <button type="button" className="cinema__full" onClick={fullscreen}>
                    <Icon name="expand" size={18} />
                    Plein écran
                </button>
            )}
            {ended && (
                <div className="cinema__end">
                    <p className="cinema__eyebrow">{film.teaser ? (nowWithOffset() < film.until ? 'Rendez-vous demain, 1er décembre, à 9 h' : 'Le calendrier de l’Avent est ouvert') : film.final ? 'Joyeux Noël à toute l’équipe !' : film.ep ? `Épisode ${film.ep} · ${film.title}` : 'La Grande Quête de Flocon'}</p>
                    {film.final && dive && (dive.ok && dive.demain ? (
                        <p className="cinema__note">Tes 24 éclats sont rapportés : la plongée sous la banquise ouvre demain, 25 décembre, à 9 h.</p>
                    ) : dive.ok ? (
                        <button type="button" className="btn btn--primary btn--icon cinema__go" onClick={onDive}>
                            <Icon name="fish" size={20} />
                            Plonger sous la banquise
                        </button>
                    ) : (
                        <p className="cinema__note">Rapporte les 24 éclats pour plonger sous la banquise : il t’en manque {dive.manque}.</p>
                    ))}
                    {film.final && dive?.ok && !dive.demain ? null : film.final || film.teaser || !onPlay ? (
                        <button type="button" className="btn btn--primary btn--icon cinema__go" onClick={onClose}>
                            <Icon name="close" size={20} />
                            Fermer
                        </button>
                    ) : (
                        <button type="button" className="btn btn--primary btn--icon cinema__go" onClick={onPlay}>
                            <Icon name="play" size={20} />
                            À toi de jouer !
                        </button>
                    )}
                    <button type="button" className="btn btn--ghost" onClick={() => { setEnded(false); videoRef.current.currentTime = 0; videoRef.current.play(); }}>
                        {film.ep && !film.final ? 'Revoir l’épisode' : 'Revoir le film'}
                    </button>
                    {film.hasAlt && onAlt && (
                        <button type="button" className="btn btn--ghost" onClick={onAlt}>
                            {film.alt ? 'Voir la version en 3D' : 'Voir l’autre version : le livre animé'}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
