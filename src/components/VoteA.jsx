import { useEffect, useRef, useState } from 'react';
import { lireVotes } from '../utils/leaderboard';
import { SONDAGE } from '../utils/sondage';
import { parisDay } from '../december/seed';
import { VOTE, day } from '../december/calendar';
import '../styles/vote-a.css';

// Le carton de victoire, version A : « l'éphéméride ». Un calendrier mural : les pages s'arrachent jusqu'au jour choisi,
// qu'on entoure au crayon, sur le papier cadeau rayé de l'accueil ; le score est compté en bâtons, comme au dépouillement.
// Mêmes props que VoteGagnant (SondagePopup.jsx). Transform et opacity seulement ; sans animation avec prefers-reduced-motion.

// les bâtons du dépouillement, par paquets de cinq
function Batons({ n, className }) {
    const large = Math.floor((n - 1) / 5) * 46 + (n % 5 === 0 ? 36 : (((n - 1) % 5) + 1) * 8 + 2);
    return (
        <svg className={className} viewBox={`0 0 ${large} 34`} style={{ width: `${large / 34}em` }} aria-hidden="true">
            {Array.from({ length: n }, (_, i) => {
                const x = Math.floor(i / 5) * 46, k = i % 5, t = ((i * 7) % 5) - 2;
                return k === 4 ? <path key={i} d={`M${x + 1} 25L${x + 34} ${9 + t * 0.6}`} /> : <path key={i} d={`M${x + 5 + k * 8 + t * 0.4} ${4 + t * 0.5}Q${x + 4 + k * 8} 17 ${x + 5 + k * 8 - t * 0.5} ${30 + t * 0.4}`} />;
            })}
        </svg>
    );
}

export default function VoteA({ now, onClose }) {
    const [r, setR] = useState(null);
    const [arrache, setArrache] = useState(false); // les vieilles pages sont tombées : on les retire
    const boite = useRef(null);
    useEffect(() => { boite.current?.focus({ preventScroll: true }); }, []);
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        lireVotes(SONDAGE.id).then(setR, () => {});
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);
    const j = parisDay(now), ouvert = now >= day(VOTE), jour = VOTE === 23 ? 'mercredi' : 'jeudi';
    const quand = ouvert ? 'C’est ouvert !' : j === `2026-12-${VOTE}` ? 'Rendez-vous ce matin à 9 h.' : j === `2026-12-${VOTE - 1}` ? 'Rendez-vous demain à 9 h.' : `Rendez-vous ${jour} à 9 h.`;
    const pour = r ? r.choix[VOTE] : 0, contre = r ? r.total - pour : 0;

    return (
        <div className={`voa${arrache ? ' is-pose' : ''}`} ref={boite} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="voa-titre">
            <div className="voa__bloc">
                {/* le crayon qui a entouré la date, pendu à sa ficelle */}
                <svg className="voa__pendu" viewBox="0 0 60 430" aria-hidden="true">
                    <path d="M30 0C24 60 38 120 30 190" fill="none" stroke="#e9e2d0" strokeWidth="2.5" />
                    <path d="M21 200h18v150H21Z" fill="#d3222a" /><path d="M21 200h6v150h-6Z" fill="#e8555a" /><path d="M33 200h6v150h-6Z" fill="#a5161d" />
                    <path d="M21 186h18v16H21Z" fill="#cfd6d8" /><path d="M21 191h18M21 197h18" stroke="#8f999c" strokeWidth="1.6" />
                    <path d="M21 350h18L30 392Z" fill="#f0cf9f" /><path d="M33 350h6L30 392Z" fill="#d9b07a" /><path d="M26.2 374h7.6L30 392Z" fill="#c01b23" />
                </svg>
                <div className="voa__liasse" aria-hidden="true" />
                <div className="voa__page">
                    <div className="voa__date">
                        <b>{VOTE}</b>
                        <svg className="voa__crayon" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
                            <path d="M318 40C250 6 128 8 62 58C2 104 4 196 66 246C138 300 286 296 350 236C408 180 398 92 330 48C272 12 168 14 92 50C40 76 12 120 18 166" />
                            <path className="voa__eclats" d="M322 12L330 -5M349 30L364 11M371 58L391 45" />
                        </svg>
                    </div>
                    <div className="voa__texte">
                        <h2 id="voa-titre">Le grand final, c’est {jour}&nbsp;!</h2>
                        <div className="voa__score">
                            {pour > contre && <><Batons n={pour} className="is-pour" /><p>{pour} voix{contre ? ` contre ${contre}` : ''}</p>{contre > 0 && <Batons n={contre} className="is-contre" />}</>}
                        </div>
                        <p className="voa__mot"><strong>{quand}</strong> {VOTE === 23 ? 'Le dernier jeu d’abord, puis la vidéo de fin pour ceux qui le terminent.' : 'D’ici là, le jeu de mercredi t’attend à 9 h.'}</p>
                        <button type="button" className="voa__ok" onClick={onClose}>{ouvert ? 'J’y vais' : 'J’y serai'}</button>
                    </div>
                </div>
                {/* les jours qui s'arrachent */}
                {!arrache && [VOTE - 1, VOTE - 2].map((n, i) => <div key={n} className={`voa__feuille is-${i}`} aria-hidden="true" onAnimationEnd={i ? undefined : () => setArrache(true)}><b>{n}</b></div>)}
                <div className="voa__souches" aria-hidden="true" />
                <p className="voa__reliure"><i aria-hidden="true" />Vous avez choisi<i aria-hidden="true" /></p>
            </div>
        </div>
    );
}
