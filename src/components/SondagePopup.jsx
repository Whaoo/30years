import { useEffect, useState } from 'react';
import { lireVotes, voter } from '../utils/leaderboard';
import { SONDAGE, aVote, votant } from '../utils/sondage';
import { parisDay } from '../december/seed';
import '../styles/sondage.css';

// La question aux joueurs : le grand final le 23 ou le 24 ? (src/utils/sondage.js)
export default function SondagePopup({ now, onClose }) {
    const [envoi, setEnvoi] = useState('');
    const [err, setErr] = useState('');
    const [merci, setMerci] = useState(false);
    const demain = parisDay(now) === '2026-12-22';
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);
    useEffect(() => {
        if (!merci) return undefined;
        const t = setTimeout(onClose, 2200);
        return () => clearTimeout(t);
    }, [merci, onClose]);
    const choisir = async (choix) => {
        if (envoi) return;
        setEnvoi(choix); setErr('');
        try {
            await voter({ sondage: SONDAGE.id, choix, votant: votant() });
            aVote(choix);
            setMerci(true);
        } catch (e) {
            setErr(e.message === 'Classement indisponible pour le moment.' ? 'Ton vote n’est pas passé, réessaie dans un instant.' : e.message);
        } finally {
            setEnvoi('');
        }
    };
    return (
        <div className="vote" role="dialog" aria-modal="true" aria-labelledby="vote-titre">
            <div className="vote__carte">
                {merci ? (
                    <div role="status"><h2 id="vote-titre">C’est noté, merci !</h2><p>Réponse très vite, ici même.</p></div>
                ) : (
                    <>
                        <h2 id="vote-titre">Le grand final, on l’ouvre quand&nbsp;?</h2>
                        <p>Le dernier jeu et la vidéo de fin sont prêts. Choisis le jour où tu auras le temps d’en profiter.</p>
                        <div className="vote__choix">
                            <button type="button" disabled={!!envoi} onClick={() => choisir('23')}><b>23</b><span>{demain ? 'Demain, mercredi' : 'Mercredi'}</span></button>
                            <button type="button" disabled={!!envoi} onClick={() => choisir('24')}><b>24</b><span>Jeudi</span></button>
                        </div>
                        {err && <p className="vote__err" role="alert">{err}</p>}
                        <button type="button" className="vote__tard" onClick={onClose}>Répondre plus tard</button>
                    </>
                )}
            </div>
        </div>
    );
}

// /bigpapa : les résultats en direct (rechargés toutes les 15 s tant que l'onglet est visible)
export function SondageResultats({ onClose }) {
    const [r, setR] = useState(null);
    const [err, setErr] = useState('');
    useEffect(() => {
        let vivant = true;
        const lire = () => {
            if (document.hidden) return;
            lireVotes(SONDAGE.id).then((d) => { if (vivant) { setR(d); setErr(''); } }, () => { if (vivant) setErr('Les votes ne répondent pas, nouvel essai dans 15 secondes.'); });
        };
        lire();
        const t = setInterval(lire, 15000);
        document.addEventListener('visibilitychange', lire);
        return () => { vivant = false; clearInterval(t); document.removeEventListener('visibilitychange', lire); };
    }, []);
    const lignes = [['23', 'Mercredi 23'], ['24', 'Jeudi 24']];
    return (
        <div className="vote" role="dialog" aria-modal="true" aria-labelledby="vote-titre">
            <div className="vote__carte">
                <h2 id="vote-titre">bigpapa</h2>
                <p>{r ? `${r.total} vote${r.total > 1 ? 's' : ''}, dont ${r.avecPseudo} avec un pseudo` : err ? '' : 'Lecture des votes…'}</p>
                {r && lignes.map(([c, nom]) => (
                    <div className="vote__ligne" key={c}>
                        <span>{nom}</span><b>{r.choix[c]}</b>
                        <i><em style={{ transform: `scaleX(${r.total ? r.choix[c] / r.total : 0})` }} /></i>
                    </div>
                ))}
                {err && <p className="vote__err" role="alert">{err}</p>}
                <button type="button" className="vote__tard" onClick={onClose}>Aller sur le site</button>
            </div>
        </div>
    );
}
