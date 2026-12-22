import { useEffect, useMemo, useRef, useState } from 'react';
import '../styles/billet-dore.css';

// L'annonce du film final (demande du commanditaire, 22/12 : dorée, bien visible, différente des autres fenêtres).
// Les 24 éclats convergent, l'Étoile se recolle dans un éclair, puis un grand billet de cinéma en or se déplie.
// Tout est en transform et opacity ; sans animation si le système le demande (prefers-reduced-motion).
const NOMBRE = 24;

function Etoile({ className }) {
    return (
        <svg className={className} viewBox="-50 -50 100 100" aria-hidden="true">
            <defs>
                <linearGradient id="dore-et" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stopColor="#fffbe2" /><stop offset="0.5" stopColor="#ffd84f" /><stop offset="1" stopColor="#e79a1c" /></linearGradient>
            </defs>
            <path d="M0-46 13-15 46-13 20 8 29 41 0 22-29 41-20 8-46-13-13-15Z" fill="url(#dore-et)" stroke="#fff6cf" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M0-46 0 22M46-13 0 4M29 41 0 4M-29 41 0 4M-46-13 0 4M13-15 0 4M-13-15 0 4M20 8 0 4M-20 8 0 4" stroke="#c97f12" strokeOpacity="0.45" strokeWidth="1.2" fill="none" />
        </svg>
    );
}

export default function BilletDore({ gagne, poster, onWatch, onLater }) {
    const [image, setImage] = useState(!!poster);
    const boite = useRef(null);
    useEffect(() => { boite.current?.focus({ preventScroll: true }); }, []);
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onLater(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onLater]);
    const eclats = useMemo(() => Array.from({ length: NOMBRE }, (_, i) => {
        const a = (i / NOMBRE) * 2 * Math.PI + (i % 3) * 0.13, r = 52 + (i * 37) % 26;
        return { '--x': `${(Math.cos(a) * r).toFixed(1)}vmax`, '--y': `${(Math.sin(a) * r * 0.7).toFixed(1)}vmax`, '--r': `${(i * 97) % 360}deg`, '--d': `${((i * 7) % 12) * 0.03}s` };
    }), []);
    const pluie = useMemo(() => Array.from({ length: 34 }, (_, i) => ({ left: `${(i * 29.7) % 100}%`, '--d': `${1.5 + ((i * 13) % 34) / 8}s`, '--t': `${4.2 + ((i * 7) % 10) / 3}s`, '--s': 0.6 + ((i * 11) % 10) / 12 })), []);

    return (
        <div className="dore" ref={boite} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="dore-titre" onWheel={(e) => e.stopPropagation()}>
            <div className="dore__rayons" aria-hidden="true" />
            <div className="dore__pluie" aria-hidden="true">{pluie.map((s, i) => <i key={i} style={s} />)}</div>
            <div className="dore__eclats" aria-hidden="true">{eclats.map((s, i) => <i key={i} style={s} />)}</div>
            <div className="dore__eclair" aria-hidden="true" />
            <div className="dore__scene">
                <Etoile className="dore__etoile" />
                <div className="dore__billet">
                    <div className="dore__reflet" aria-hidden="true" />
                    <button type="button" className="dore__image" onClick={onWatch} aria-label="Regarder le film final">
                        {image && <img src={poster} alt="" onError={() => setImage(false)} />}
                        <span className="dore__play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.2v13.6L19 12Z" /></svg></span>
                    </button>
                    <div className="dore__texte">
                        <p className="dore__sur">{gagne ? 'Tu as réchauffé le Golem' : 'Joyeux Noël'}</p>
                        <h2 id="dore-titre">Le film final{gagne ? <><br />est à toi</> : null}</h2>
                        <p className="dore__mot">Le Père Noël a ouvert le grand livre de décembre. C’est votre histoire qu’il raconte.</p>
                        <button type="button" className="dore__go" onClick={onWatch} aria-label="Regarder le film, avec le son">
                            <svg className="dore__son" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4.5v-15L7 9Z" fill="currentColor" /><path d="M15.2 8.6a4.8 4.8 0 0 1 0 6.8M17.9 5.6a9 9 0 0 1 0 12.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                            Regarder le film
                        </button>
                        <p className="dore__avec">La vidéo a du son : monte le volume.</p>
                        <button type="button" className="dore__tard" onClick={onLater}>Plus tard</button>
                    </div>
                    <div className="dore__talon" aria-hidden="true"><span>Une place · avec le son</span></div>
                </div>
            </div>
        </div>
    );
}
