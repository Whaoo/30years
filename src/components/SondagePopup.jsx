import { useEffect, useState } from 'react';
import { lireVotes, voter } from '../utils/leaderboard';
import { SONDAGE, aVote, votant } from '../utils/sondage';
import { parisDay } from '../december/seed';
import { VOTE, day } from '../december/calendar';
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

// Le carton de victoire : le jour qui a gagné, le score du vote, et le rendez-vous
export function VoteGagnant({ now, onClose }) {
    const [r, setR] = useState(null);
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        lireVotes(SONDAGE.id).then(setR, () => {});
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);
    const j = parisDay(now), ouvert = now >= day(VOTE);
    const quand = ouvert ? 'C’est ouvert !' : j === `2026-12-${VOTE}` ? 'Rendez-vous ce matin à 9 h.' : j === `2026-12-${VOTE - 1}` ? 'Rendez-vous demain à 9 h.' : `Rendez-vous ${VOTE === 23 ? 'mercredi' : 'jeudi'} à 9 h.`;
    const pour = r ? r.choix[VOTE] : 0, contre = r ? r.total - pour : 0;
    return (
        <div className="vote" role="dialog" aria-modal="true" aria-labelledby="vote-titre">
            <div className={`vote__carte vote__gagne is-${VOTE}`}>
                <div className="vote__confettis" aria-hidden="true">{Array.from({ length: 26 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, '--d': `${0.5 + ((i * 7) % 12) / 9}s`, '--r': `${(i * 83) % 360}deg` }} />)}</div>
                <p className="vote__sur">Vous avez choisi</p>
                <b className="vote__jour">{VOTE}</b>
                <h2 id="vote-titre">Le grand final, c’est {VOTE === 23 ? 'mercredi' : 'jeudi'}&nbsp;!</h2>
                {pour > contre && <p className="vote__score">{pour} voix{contre ? ` contre ${contre}` : ''}</p>}
                <p>{quand} {VOTE === 23 ? 'Le dernier jeu d’abord, puis la vidéo de fin pour ceux qui le terminent.' : 'D’ici là, le jeu de mercredi t’attend à 9 h.'}</p>
                <button type="button" className="vote__ok" onClick={onClose}>{ouvert ? 'J’y vais' : 'J’y serai'}</button>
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
