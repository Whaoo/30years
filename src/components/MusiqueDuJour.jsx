import { useEffect, useRef, useState } from 'react';
import { lecteurMusique } from '../december/musiques';
import '../styles/musique.css';

// Le lecteur officiel est dans la tuile : un clic sur son bouton lance l'extrait, sans fenêtre (demande du commanditaire, 24/12).
// Rien n'est pris à Deezer par nous-mêmes : ni extrait ni pochette (interdit par ses conditions).
// YouTube exige une vidéo visible d'au moins 200 × 200 : la tuile s'agrandit sur place, par-dessus le classement du jour.
const DANS_LA_TUILE = [['deezer', 'Deezer'], ['spotify', 'Spotify'], ['youtube', 'YouTube']];

function Logo({ s }) {
    if (s === 'spotify') return <svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" strokeLinecap="round"><path d="M5 8.6c4.8-1.5 10-1 14 1.3" strokeWidth="2.5" /><path d="M6 12.5c4-1.2 8.3-.8 11.7 1.2" strokeWidth="2.1" /><path d="M7 16.200c3.2-.9 6.5-.6 9.2 1" strokeWidth="1.7" /></g></svg>;
    if (s === 'youtube') return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.500v13L19 12Z" fill="currentColor" /></svg>;
    return <svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><rect x="3" y="14" width="3.2" height="5" rx="1" /><rect x="7.9" y="9" width="3.2" height="10" rx="1" /><rect x="12.9" y="5" width="3.2" height="14" rx="1" /><rect x="17.8" y="11" width="3.2" height="8" rx="1" /></g></svg>;
}

export default function MusiqueDuJour({ m, paused = false }) {
    const dispo = DANS_LA_TUILE.filter(([s]) => m[s]);
    const [service, setService] = useState(dispo[0]?.[0]);
    const [tour, setTour] = useState(0);
    const [lance, setLance] = useState(false); // YouTube démarre au clic sur son bouton, jamais tout seul
    // un jeu ou un film s'ouvre : on recharge le lecteur, la musique se tait
    useEffect(() => { if (paused) { setLance(false); setTour((t) => t + 1); } }, [paused]);
    const tuile = useRef(null);
    const [haut, setHaut] = useState(0); // la hauteur des étiquettes avant YouTube : rien ne bouge autour quand la tuile s'agrandit
    const choisir = (s) => {
        if (s === service) return;
        setHaut(s === 'youtube' ? tuile.current.parentElement.offsetHeight : 0);
        setLance(s === 'youtube');
        setService(s);
    };

    return (
        <section ref={tuile} style={haut ? { '--haut': `${haut}px` } : undefined} className={`mus mus--tuile${service === 'youtube' ? ' is-grand' : ''}`} aria-label={`Beesong du jour : ${m.titre}, ${m.artiste}`}>
            <div className="mus__haut">
                <span className="mus__cap">Beesong du jour</span>
                {dispo.map(([s, nom]) => <button key={s} type="button" className={`mus__service is-${s}`} aria-pressed={service === s} onClick={() => choisir(s)} title={`Écouter avec ${nom}`} aria-label={`Écouter avec ${nom}`}><Logo s={s} /></button>)}
            </div>
            <p className="mus__ligne"><strong>{m.titre}</strong> · {m.artiste}</p>
            {service && <div className="mus__boite"><iframe key={service + tour} className={`mus__cadre is-${service}`} src={lecteurMusique[service](m[service]) + (service === 'youtube' ? `&playsinline=1${lance ? '&autoplay=1' : ''}` : '')} title={`Lecteur ${service} : ${m.titre}`} allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>}
        </section>
    );
}
