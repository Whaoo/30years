import { useEffect, useState } from 'react';
import Icon from './Icons';
import { moi } from '../utils/leaderboard';
import { MALUS_JOUR, MALUS_TXT } from '../december/calendar';

// Le classement général de décembre (la quête) dans la fenêtre « Classements » : pastille « Général », en tête.
// GET /api/quete : pour chaque porte ouverte, ta place au classement officiel rapporte des points
// (100 au premier, un peu moins pour chaque suivant), additionnés sur toutes les portes ; à égalité, le plus d'éclats.
// `tard` : portes comptées à 80 % (parties officielles jouées à partir du 26, voir MALUS dans calendar.js).
// Même allure que les autres classements (podium en marches puis la liste) ; rechargé toutes les 30 s tant que
// l'onglet est visible, au plus 10 min.
const rangTxt = (r) => (r === 1 ? '1er' : `${r}e`);
const pts = (n) => `${n.toLocaleString('fr-FR')} pts`;

// rangs avec ex aequo : même points et mêmes éclats, même place
export function rangsGeneral(joueurs) {
    return joueurs.map((j, i) => {
        const k = joueurs.findIndex((x) => x.points === j.points && x.eclats === j.eclats);
        return { ...j, rang: (k < 0 ? i : k) + 1 };
    });
}

async function charger() {
    const r = await fetch('/api/quete', { cache: 'no-store' });
    const d = r.ok ? await r.json() : null;
    if (!d || !Array.isArray(d.joueurs)) throw new Error('quete');
    return rangsGeneral(d.joueurs);
}

export default function GeneralBoard({ onClose }) {
    const [rows, setRows] = useState(null);
    const [etat, setEtat] = useState('chargement');
    const me = moi()?.pseudo || null;

    useEffect(() => {
        let live = true;
        let n = 0;
        const go = () => charger().then((r) => { if (live) { setRows(r); setEtat('pret'); } }).catch(() => { if (live && !n) setEtat('erreur'); });
        go();
        const t = setInterval(() => { if (document.visibilityState === 'visible' && ++n <= 20) go(); }, 30000);
        return () => { live = false; clearInterval(t); };
    }, []);

    const moiRow = me ? rows?.find((r) => r.pseudo === me) : null;
    const podium = rows ? rows.slice(0, 3) : [];
    const reste = rows ? rows.slice(3) : [];
    let titre = null;
    if (moiRow) titre = `Tu es ${rangTxt(moiRow.rang)} sur ${rows.length}, avec ${pts(moiRow.points)}${moiRow.tard ? `, dont ${moiRow.tard} porte${moiRow.tard > 1 ? 's' : ''} à ${MALUS_TXT}` : ''}.`;
    else if (rows && rows.length && me) titre = 'Pas encore classé : finis une partie d’une porte ouverte pour entrer au général.';

    return (
        <aside className="lb lb--general" aria-label="Le classement général de décembre">
            <div className="lb__head">
                <h3 className="lb__title"><Icon name="trophy" size={18} /> Général de décembre</h3>
                <button type="button" className="lb__close" onClick={onClose} aria-label="Fermer le classement"><Icon name="close" size={18} /></button>
            </div>
            <p className="lb__msg">Chaque porte rapporte des points selon ta place au classement officiel : 100 au premier, un peu moins pour chaque suivant. Ils s’additionnent sur toutes les portes.{MALUS_TXT && ` À partir du ${MALUS_JOUR} décembre, une partie officielle rapporte ${MALUS_TXT} des points de sa place ; les points déjà gagnés sont gardés.`}</p>
            {titre && <p className="lb__titre">{titre}</p>}
            {etat === 'chargement' && <p className="lb__vide">Chargement…</p>}
            {etat === 'erreur' && <p className="lb__vide">Le classement ne répond pas pour le moment.</p>}
            {etat === 'pret' && rows.length === 0 && <p className="lb__vide">Personne n’a encore de score officiel : à toi l’honneur !</p>}
            {etat === 'pret' && rows.length > 0 && (
                <>
                    <ol className="lb__podium" aria-label="Podium">
                        {[0, 1, 2].map((k) => {
                            const l = podium[k];
                            if (!l) return <li key={k} className={`lb__marche is-vide is-m${k + 1}`} aria-hidden="true"><span className="lb__nom">libre</span><span className="lb__socle">{rangTxt(k + 1)}</span></li>;
                            return (
                                <li key={k} className={`lb__marche is-m${k + 1}${l.pseudo === me ? ' is-moi' : ''}`}>
                                    <span className="lb__nom" title={l.pseudo}>{l.pseudo}</span>
                                    <span className="lb__score">{pts(l.points)}</span>
                                    <span className="lb__socle">{rangTxt(l.rang)}</span>
                                </li>
                            );
                        })}
                    </ol>
                    {reste.length > 0 && (
                        <ol className="lb__list">
                            {reste.map((l) => (
                                <li key={l.pseudo} className={`lb__li${l.pseudo === me ? ' is-moi' : ''}`}>
                                    <span className="lb__rang">{l.rang}</span>
                                    <span className="lb__nom">{l.pseudo}</span>
                                    <span className="lb__score">{pts(l.points)}</span>
                                </li>
                            ))}
                        </ol>
                    )}
                    <p className="lb__pied">
                        {rows.length} joueur{rows.length > 1 ? 's' : ''} au général{me ? ` · tu joues en tant que ${me}` : ''}
                    </p>
                </>
            )}
        </aside>
    );
}
