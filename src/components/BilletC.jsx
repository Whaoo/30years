import { useEffect, useMemo, useRef, useState } from 'react';
import '../styles/billet-c.css';

// Billet d'or, version C : « la première ». Pas de carte : l'écran devient une salle de cinéma. Un rideau de satin doré s'ouvre
// sur l'image du film, en plein écran, et le titre s'inscrit en grandes lettres d'or.
// Mêmes props que BilletDore.jsx. Transform et opacity seulement ; sans animation avec prefers-reduced-motion.
// Le satin doré : de l'ombre du pli (0) au reflet (1)
const TONS = [[74, 38, 2], [138, 82, 10], [205, 144, 36], [244, 196, 84], [255, 238, 176]];
function satin(v) {
    const x = Math.max(0, Math.min(0.999, v)) * 4, i = Math.floor(x), t = x - i;
    return `rgb(${TONS[i].map((c, k) => Math.round(c + (TONS[i + 1][k] - c) * t)).join(',')})`;
}
// un pli : montée douce, reflet étroit, creux profond ; chaque pli a sa largeur
const PLIS = [0.13, 0.17, 0.1, 0.15, 0.12, 0.16, 0.09, 0.08];
const BANDES = PLIS.flatMap((l, i) => {
    const x0 = PLIS.slice(0, i).reduce((a, b) => a + b, 0), n = 9;
    return Array.from({ length: n }, (_, k) => {
        const u = (k + 0.5) / n;
        return { a: x0 + (l * k) / n, b: x0 + (l * (k + 1)) / n, c: satin(0.06 + 0.62 * Math.sin(Math.PI * u) ** 1.3 + (0.3 + (i % 3) * 0.08) * Math.exp(-(((u - 0.36) / 0.13) ** 2))) };
    });
});
// le bord du rideau retenu par son embrasse, aux deux tiers de la hauteur : tous les plis suivent la même courbe
const bord = (u, retour) => {
    const x = (v) => (v * u).toFixed(2);
    return retour ? `L${x(88)} 100C${x(84)} 86 ${x(62)} 76 ${x(55)} 66C${x(66)} 50 ${x(100)} 34 ${x(100)} 0` : `M${x(100)} 0C${x(100)} 34 ${x(66)} 50 ${x(55)} 66C${x(62)} 76 ${x(84)} 86 ${x(88)} 100`;
};
const PAN = BANDES.map((b) => ({ d: `${bord(b.a)}${bord(b.b, true)}Z`, c: b.c }));
// le rideau fermé, plis droits : c'est lui qui s'ouvre, puis il laisse la place aux pans retenus
const DROIT = `linear-gradient(90deg, ${BANDES.map((b) => `${b.c} ${(((b.a + b.b) / 2) * 100).toFixed(1)}%`).join(', ')})`;
// un feston du lambrequin : des plis en chaînette, tendus entre deux attaches
const FESTON = Array.from({ length: 26 }, (_, i) => {
    const p = (k) => 6 + 88 * (k / 26) ** 0.9, u = (i / 26) * 4.3;
    return { d: `M0 0Q50 ${(p(i) * 2).toFixed(1)} 100 0L100 0Q50 ${(p(i + 1) * 2).toFixed(1)} 0 0Z`, c: satin(0.1 + 0.62 * Math.abs(Math.sin(Math.PI * u)) ** 1.2 + 0.25 * (i / 26)) };
});
const Pan = ({ cote }) => (
    <div className={`bic__rideau is-${cote}`} aria-hidden="true">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">{PAN.map((b, i) => <path key={i} d={b.d} fill={b.c} stroke={b.c} strokeWidth="0.25" />)}</svg>
    </div>
);

export default function BilletC({ gagne, poster, onWatch, onLater }) {
    const [image, setImage] = useState(!!poster);
    const [part, setPart] = useState(false);
    const boite = useRef(null), minuterie = useRef(0);
    useEffect(() => { boite.current?.focus({ preventScroll: true }); return () => clearTimeout(minuterie.current); }, []);
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onLater(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onLater]);
    // le rideau finit de s'ouvrir et la salle s'éteint, puis le film se lance
    const lancer = () => {
        if (part) return;
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { onWatch(); return; }
        setPart(true);
        minuterie.current = setTimeout(onWatch, 520);
    };
    // la poussière d'or dans le faisceau du projecteur
    const poussiere = useMemo(() => Array.from({ length: 22 }, (_, i) => ({ left: `${12 + ((i * 41.7) % 76)}%`, top: `${8 + ((i * 23.9) % 62)}%`, '--d': `${-((i * 1.7) % 9)}s`, '--t': `${7 + ((i * 5) % 6)}s`, '--s': 0.5 + ((i * 7) % 10) / 10 })), []);
    const lignes = gagne ? [['Le', 'film', 'final'], ['est', 'à', 'toi']] : [['Le', 'film', 'final']];

    return (
        <div className={`bic${part ? ' is-part' : ''}${gagne ? '' : ' is-court'}`} ref={boite} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="bic-titre" onWheel={(e) => e.stopPropagation()}>
            <div className="bic__ecran" aria-hidden="true">
                {image && <img src={poster} alt="" onError={() => setImage(false)} />}
            </div>
            <div className="bic__nuit" aria-hidden="true" />
            <div className="bic__poussiere" aria-hidden="true">{poussiere.map((s, i) => <i key={i} style={s} />)}</div>
            <Pan cote="g" /><Pan cote="d" />
            <div className="bic__droit is-g" aria-hidden="true"><i style={{ background: DROIT }} /></div><div className="bic__droit is-d" aria-hidden="true"><i style={{ background: DROIT }} /></div>
            <div className="bic__embrasse is-g" aria-hidden="true" /><div className="bic__embrasse is-d" aria-hidden="true" />
            <div className="bic__lambrequin" aria-hidden="true">
                {Array.from({ length: 7 }, (_, i) => (
                    <svg key={i} viewBox="0 0 100 100" preserveAspectRatio="none">{FESTON.map((b, k) => <path key={k} d={b.d} fill={b.c} stroke={b.c} strokeWidth="0.4" />)}<path d="M0 0Q50 188 100 0" fill="none" stroke="#a3161f" strokeWidth="5" vectorEffect="non-scaling-stroke" /></svg>
                ))}
            </div>
            <div className="bic__texte">
                <p className="bic__sur">{gagne ? 'Tu as réchauffé le Golem' : 'Joyeux Noël'}</p>
                <h2 id="bic-titre">{lignes.map((l, k) => <span key={k}>{k ? ' ' : ''}{l.map((m, i) => <span key={m}>{i ? ' ' : ''}<b style={{ '--i': k * 3 + i }}>{m}</b></span>)}</span>)}</h2>
                <p className="bic__mot">Le Père Noël a ouvert le grand livre de décembre. C’est votre histoire qu’il raconte.</p>
                <div className="bic__bas">
                    <button type="button" className="bic__go" onClick={lancer}>
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4.5v-15L7 9Z" fill="currentColor" /><path d="M15.2 8.6a4.8 4.8 0 0 1 0 6.8M17.9 5.6a9 9 0 0 1 0 12.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                        Regarder le film
                    </button>
                    <p className="bic__avec">La vidéo a du son : monte le volume.</p>
                    <button type="button" className="bic__tard" onClick={onLater}>Plus tard</button>
                </div>
            </div>
        </div>
    );
}
