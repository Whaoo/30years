import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { afficheClip, lecteurMusique, lienMusique } from '../december/musiques';
import '../styles/musique.css';

// Le lecteur officiel est dans la tuile : un clic sur son bouton lance l'extrait, sans fenêtre (demande du commanditaire, 24/12).
// Rien n'est pris à Deezer par nous-mêmes : ni extrait ni pochette (interdit par ses conditions).
// YouTube exige une vidéo visible d'au moins 200 × 200 : le clip s'ouvre dans une petite fenêtre flottante
// en bas à droite de l'écran ; les étiquettes ne bougent pas (demande du commanditaire, 24/12).
const SERVICES = [['deezer', 'Deezer'], ['spotify', 'Spotify'], ['youtube', 'YouTube']];

function Logo({ s }) {
    if (s === 'spotify') return <svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" strokeLinecap="round"><path d="M5 8.6c4.8-1.5 10-1 14 1.3" strokeWidth="2.5" /><path d="M6 12.5c4-1.2 8.3-.8 11.7 1.2" strokeWidth="2.1" /><path d="M7 16.200c3.2-.9 6.5-.6 9.2 1" strokeWidth="1.7" /></g></svg>;
    if (s === 'youtube') return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.500v13L19 12Z" fill="currentColor" /></svg>;
    return <svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><rect x="3" y="14" width="3.2" height="5" rx="1" /><rect x="7.9" y="9" width="3.2" height="10" rx="1" /><rect x="12.9" y="5" width="3.2" height="14" rx="1" /><rect x="17.8" y="11" width="3.2" height="8" rx="1" /></g></svg>;
}

const Cadre = ({ s, m, src, cadre }) => <iframe ref={cadre} className={`mus__cadre is-${s}`} src={src} title={`Lecteur ${s} : ${m.titre}`} allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />;

// Le clip : le lecteur officiel de YouTube, sans rien poser dessus. On écoute seulement ce qu'il annonce :
// il joue (l'affiche s'efface), il a fini (la fenêtre se ferme), il ne peut pas lire (on propose YouTube).
const YT = 'https://www.youtube-nocookie.com';
function Clip({ m, onFin, onErreur }) {
    const cadre = useRef(null);
    const fin = useRef(onFin);
    fin.current = onFin;
    const [pret, setPret] = useState(false);
    useEffect(() => {
        const dire = (o) => cadre.current?.contentWindow?.postMessage(JSON.stringify({ id: 'beesong', channel: 'widget', ...o }), YT);
        const ecouter = (e) => {
            if (e.origin !== YT || e.source !== cadre.current?.contentWindow) return;
            let d; try { d = JSON.parse(e.data); } catch { return; }
            clearInterval(salut);
            if (d.event === 'onError') { setPret(true); onErreur(); return; }
            const etat = d.event === 'onStateChange' ? d.info : d.info?.playerState;
            if (etat === 1) setPret(true); else if (etat === 0) fin.current();
        };
        window.addEventListener('message', ecouter);
        // le lecteur ne parle qu'à qui s'est présenté : on se présente jusqu'à ce qu'il soit là
        const salut = setInterval(() => { dire({ event: 'listening' }); ['onStateChange', 'onError'].forEach((x) => dire({ event: 'command', func: 'addEventListener', args: [x] })); }, 400);
        const assez = setTimeout(() => clearInterval(salut), 12000);
        // lecture refusée par le navigateur (iPhone) : l'affiche s'efface quand même, le bouton de YouTube est dessous
        const secours = setTimeout(() => setPret(true), 5000);
        return () => { window.removeEventListener('message', ecouter); clearInterval(salut); clearTimeout(assez); clearTimeout(secours); };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
    return (
        <div className={`mus-clip__video${pret ? ' is-pret' : ''}`}>
            <Cadre cadre={cadre} s="youtube" m={m} src={`${lecteurMusique.youtube(m.youtube)}&autoplay=1&playsinline=1&hl=fr&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`} />
            <img className="mus-clip__affiche" src={afficheClip(m.youtube)} alt="" />
        </div>
    );
}

export default function MusiqueDuJour({ m, paused = false }) {
    const dispo = SERVICES.filter(([s]) => m[s]);
    const premier = dispo.find(([s]) => s !== 'youtube')?.[0];
    const [service, setService] = useState(premier);
    const [clip, setClip] = useState(false);
    const [erreur, setErreur] = useState(false); // YouTube refuse de lire le clip ici
    const [tour, setTour] = useState(0);
    const boite = useRef(null);
    const bouton = useRef(null);
    const tuile = useRef(null);
    // un jeu ou un film s'ouvre : le clip se ferme et le lecteur est rechargé, la musique se tait
    useEffect(() => { if (paused) { setClip(false); setTour((t) => t + 1); } }, [paused]);
    // le clavier suit : sur la croix à l'ouverture (Échap ferme), sur le bouton YouTube au retour
    const fermer = () => { setClip(false); requestAnimationFrame(() => bouton.current?.focus({ preventScroll: true })); };
    useEffect(() => {
        if (!clip) return undefined;
        boite.current.querySelector('.mus-clip__fermer').focus({ preventScroll: true });
        const touche = (e) => { if (e.key === 'Escape') fermer(); };
        window.addEventListener('keydown', touche);
        // on clique dans le lecteur de la tuile : le clip se ferme, jamais deux musiques à la fois
        const deux = setInterval(() => { if (tuile.current?.contains(document.activeElement) && document.activeElement.tagName === 'IFRAME') setClip(false); }, 250);
        return () => { window.removeEventListener('keydown', touche); clearInterval(deux); };
    }, [clip]);
    // le lecteur de la tuile est rechargé : il se tait quand le clip commence
    const ouvrir = () => { if (clip) return; setErreur(false); setTour((t) => t + 1); setClip(true); };
    const choisir = (s) => { if (s === 'youtube') ouvrir(); else { setService(s); setClip(false); } };

    return (
        <>
            <section ref={tuile} className="mus mus--tuile" aria-label={`Beesong du jour : ${m.titre}, ${m.artiste}`}>
                <div className="mus__haut">
                    <span className="mus__cap">Beesong du jour</span>
                    {dispo.map(([s, nom]) => <button key={s} ref={s === 'youtube' ? bouton : undefined} type="button" className={`mus__service is-${s}`} aria-pressed={service === s} onClick={() => choisir(s)} title={s === 'youtube' ? 'Voir le clip' : `Écouter avec ${nom}`} aria-label={s === 'youtube' ? 'Voir le clip YouTube' : `Écouter avec ${nom}`}><Logo s={s} /></button>)}
                </div>
                <p className="mus__ligne"><strong>{m.titre}</strong> · {m.artiste}</p>
                <div className="mus__boite">{service && <Cadre key={service + tour} s={service} m={m} src={lecteurMusique[service](m[service])} />}</div>
            </section>
            {clip && createPortal(
                <section ref={boite} className="mus-clip" style={{ '--format': m.format || 16 / 9 }} aria-label={`Le clip : ${m.titre}, ${m.artiste}`}>
                    <div className="mus-clip__haut">
                        <p><strong>{m.titre}</strong><small>{m.artiste}</small></p>
                        <button type="button" className="mus-clip__fermer" onClick={fermer} aria-label="Fermer le clip" title="Fermer le clip"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" /></svg></button>
                    </div>
                    <Clip m={m} onErreur={() => setErreur(true)} onFin={fermer} />
                    {erreur && <a href={lienMusique.youtube(m.youtube)} target="_blank" rel="noopener noreferrer">Le clip ne se lit pas ici : le voir sur YouTube ›</a>}
                </section>, document.body)}
        </>
    );
}
