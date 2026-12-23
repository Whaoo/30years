import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { lecteurMusique, lienMusique } from '../december/musiques';
import '../styles/musique.css';

const SERVICES = [['deezer', 'Deezer'], ['spotify', 'Spotify'], ['youtube', 'YouTube']];
const NOTE = {
    deezer: 'Le lecteur Deezer joue un extrait. Morceau entier : ouvre-le dans Deezer.',
    spotify: 'Morceau entier avec Spotify Premium, si tu es connecté dans ce navigateur. Sinon, un extrait.',
    youtube: 'Morceau entier pour tout le monde, avec parfois une publicité.'
};

function Logo({ s }) {
    if (s === 'spotify') return <svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" strokeLinecap="round"><path d="M5 8.6c4.8-1.5 10-1 14 1.3" strokeWidth="2.5" /><path d="M6 12.5c4-1.2 8.3-.8 11.7 1.2" strokeWidth="2.1" /><path d="M7 16.200c3.2-.9 6.5-.6 9.2 1" strokeWidth="1.7" /></g></svg>;
    if (s === 'youtube') return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.500v13L19 12Z" fill="currentColor" /></svg>;
    return <svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><rect x="3" y="14" width="3.2" height="5" rx="1" /><rect x="7.9" y="9" width="3.2" height="10" rx="1" /><rect x="12.9" y="5" width="3.2" height="14" rx="1" /><rect x="17.8" y="11" width="3.2" height="8" rx="1" /></g></svg>;
}

// La musique du jour : l'extrait de 30 secondes pour tous, les trois services, et le lecteur officiel pour le morceau entier.
// Rien n'est demandé à Spotify ni à YouTube tant qu'on n'ouvre pas leur lecteur.
export default function MusiqueDuJour({ m, paused = false }) {
    const [info, setInfo] = useState(null);
    const [etat, setEtat] = useState('arret'); // arret | charge | joue | erreur
    const [part, setPart] = useState(0);
    const [entier, setEntier] = useState(null); // null, ou le service affiché
    const audio = useRef(null);
    const lue = useRef(0); // quand l'adresse de l'extrait a été demandée

    const lire = async () => {
        const r = await fetch(`/api/musique?id=${m.deezer}`);
        if (!r.ok) throw new Error('extrait');
        const d = await r.json();
        lue.current = Date.now();
        setInfo(d);
        return d;
    };
    useEffect(() => { lire().catch(() => {}); // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [m.deezer]);
    const stop = () => { audio.current?.pause(); setEtat((e) => (e === 'joue' ? 'arret' : e)); };
    // un jeu ou un film s'ouvre : la musique se tait
    useEffect(() => { if (paused) { stop(); setEntier(null); } }, [paused]);

    const jouer = async () => {
        const a = audio.current;
        if (etat === 'joue') { stop(); return; }
        setEntier(null);
        setEtat('charge');
        try {
            if (!a.src || Date.now() - lue.current > 9 * 60000) {
                const d = info && Date.now() - lue.current < 9 * 60000 ? info : await lire();
                a.src = d.extrait;
            }
            await a.play();
            setEtat('joue');
        } catch { setEtat('erreur'); }
    };
    const ouvrir = () => { stop(); setEntier((e) => (e ? null : 'spotify')); };
    const sec = Math.floor(part * 30);

    return (
        <section className={`mus${etat === 'joue' ? ' is-joue' : ''}`} aria-label="Beesong du jour">
            <audio ref={audio} preload="none" onTimeUpdate={(e) => setPart(e.target.duration ? e.target.currentTime / e.target.duration : 0)} onEnded={() => { setEtat('arret'); setPart(0); }} />
            <div className="mus__haut">
                <span className="mus__cap">Beesong du jour</span>
                {SERVICES.map(([s, nom]) => m[s] && <a key={s} className={`mus__service is-${s}`} href={lienMusique[s](m[s])} target="_blank" rel="noopener noreferrer" title={`Ouvrir dans ${nom}`} aria-label={`Ouvrir dans ${nom}`}><Logo s={s} /></a>)}
            </div>
            <div className="mus__corps">
                <button type="button" className="mus__disque" onClick={jouer} aria-label={etat === 'joue' ? 'Mettre en pause' : 'Écouter l’extrait de 30 secondes'}>
                    {info?.pochette && <img src={info.pochette} alt="" />}
                    <i><svg viewBox="0 0 24 24" aria-hidden="true">{etat === 'joue' ? <path d="M7 5h3.500v14H7zM13.5 5H17v14h-3.500z" /> : <path d="M8 5v14l11-7Z" />}</svg></i>
                </button>
                <span className="mus__mot"><strong>{m.titre}</strong><small>{etat === 'erreur' ? 'Extrait indisponible : essaie un des trois services.' : m.artiste}</small></span>
            </div>
            <div className="mus__bas">
                <span className="mus__barre"><i style={{ transform: `scaleX(${part})` }} /></span>
                <span className="mus__temps">0:{String(sec).padStart(2, '0')} / 0:30</span>
                <button type="button" className="mus__entier" onClick={ouvrir} aria-expanded={!!entier}>En entier</button>
            </div>
            {entier && createPortal(
                <div className="mus-lecteur" role="dialog" aria-label={`${m.titre}, en entier`}>
                    <div className="mus-lecteur__haut">
                        {SERVICES.map(([s, nom]) => m[s] && <button key={s} type="button" aria-pressed={entier === s} onClick={() => setEntier(s)}>{nom}</button>)}
                        <button type="button" className="mus-lecteur__fermer" onClick={() => setEntier(null)} aria-label="Fermer le lecteur">×</button>
                    </div>
                    <iframe key={entier} className={`is-${entier}`} src={lecteurMusique[entier](m[entier])} title={`Lecteur ${entier}`} allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
                    <p>{NOTE[entier]} <a href={lienMusique[entier](m[entier])} target="_blank" rel="noopener noreferrer">Ouvrir ›</a></p>
                </div>, document.body)}
        </section>
    );
}
