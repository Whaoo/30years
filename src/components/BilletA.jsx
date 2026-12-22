import { useEffect, useMemo, useRef, useState } from 'react';
import '../styles/billet-a.css';

// Billet d'or, version A : « le billet à souche ». Un vrai billet imprimé comme un billet de banque : papier doré, encre verte,
// guillochis, médaille au centre. Le bas du billet est la souche : c'est le bouton, elle se déchire quand on lance le film.
// Mêmes props que BilletDore.jsx. Transform et opacity seulement ; sans animation avec prefers-reduced-motion.

// Une courbe de guillochis : r = R + A·cos(nθ) ; la même, tournée k fois, tisse la rosace.
function courbe(n, R, A, B = 0, m = 0) {
    const N = n * 26, p = [];
    for (let i = 0; i < N; i++) {
        const t = (i / N) * 2 * Math.PI, r = R + A * Math.cos(n * t) + B * Math.cos(m * t);
        p.push(`${(r * Math.cos(t)).toFixed(2)} ${(r * Math.sin(t)).toFixed(2)}`);
    }
    return `M${p.join('L')}Z`;
}
const ROSACES = [
    { id: 'bia-r1', d: courbe(16, 81, 17), n: 16, k: 10, w: 0.3 },
    { id: 'bia-r2', d: courbe(24, 70, 13), n: 24, k: 8, w: 0.3 },
    { id: 'bia-r3', d: courbe(9, 74, 11, 5, 27), n: 9, k: 12, w: 0.34 },
];

function Rosace({ id, d, n, k, w, className }) {
    return (
        <svg className={`bia__rosace ${className}`} viewBox="-100 -100 200 200" aria-hidden="true">
            <defs><path id={id} d={d} /></defs>
            <g fill="none" stroke="currentColor" strokeWidth={w}>{Array.from({ length: k }, (_, i) => <use key={i} href={`#${id}`} transform={`rotate(${((360 / n) * i) / k})`} />)}</g>
        </svg>
    );
}

const etoile = (r) => Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; return `${(q * Math.cos(a)).toFixed(1)},${(q * Math.sin(a)).toFixed(1)}`; }).join(' ');

export default function BilletA({ gagne, poster, onWatch, onLater }) {
    const [image, setImage] = useState(!!poster);
    const [dechire, setDechire] = useState(false);
    const boite = useRef(null), minuterie = useRef(0);
    useEffect(() => { boite.current?.focus({ preventScroll: true }); return () => clearTimeout(minuterie.current); }, []);
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onLater(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onLater]);
    // la souche se déchire, puis le film se lance
    const lancer = () => {
        if (dechire) return;
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { onWatch(); return; }
        setDechire(true);
        minuterie.current = setTimeout(onWatch, 480);
    };
    // les pastilles d'or tombées des perforations
    const pastilles = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ left: `${4 + ((i * 37.3) % 92)}%`, '--d': `${(1.5 + ((i * 7) % 11) * 0.05).toFixed(2)}s`, '--x': `${((i * 53) % 90) - 45}px`, '--s': 0.6 + ((i * 11) % 9) / 11 })), []);
    const sur = gagne ? 'Tu as réchauffé le Golem' : 'Joyeux Noël';

    return (
        <div className={`bia${dechire ? ' is-dechire' : ''}`} ref={boite} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="bia-titre" onWheel={(e) => e.stopPropagation()}>
            <div className="bia__halo" aria-hidden="true" />
            <div className="bia__billet">
                <div className="bia__ombre" aria-hidden="true" />
                <div className="bia__corps">
                    <div className="bia__bords" aria-hidden="true">
                        <div className="bia__papier">
                            {ROSACES.map((r, i) => <Rosace key={r.id} {...r} className={`is-${i + 1}`} />)}
                            <i className="bia__filet" /><i className="bia__lueur" />
                        </div>
                    </div>
                    <h2 id="bia-titre" className={gagne ? '' : 'is-court'}>
                        <span className="bia__mot is-g">{gagne ? <><b>Le film</b> <b>final</b></> : <b>Le film</b>}</span>{' '}
                        <span className="bia__mot is-d">{gagne ? <><b>est</b> <b>à toi</b></> : <b>final</b>}</span>
                    </h2>
                    <button type="button" className="bia__medaille" onClick={lancer} aria-label="Regarder le film final">
                        {image && <img src={poster} alt="" onError={() => setImage(false)} />}
                        <svg viewBox="-200 -200 400 400" aria-hidden="true">
                            <defs><path id="bia-arc" d="M-174 0A174 174 0 0 1 174 0" /></defs>
                            <circle r="181" fill="none" stroke="#0d3a2c" strokeWidth="35" />
                            <circle r="197.5" fill="none" stroke="#ffeeb0" strokeWidth="2" /><circle r="164" fill="none" stroke="#ffeeb0" strokeWidth="3" />
                            <text className="bia__legende"><textPath href="#bia-arc" startOffset="50%" textAnchor="middle">{sur}</textPath></text>
                            {[-64, -32, 0, 32, 64].map((a, i) => <polygon key={a} points={etoile(i === 2 ? 13 : 8)} fill="#ffdf83" transform={`rotate(${a}) translate(0 181)`} />)}
                        </svg>
                    </button>
                    <p className="bia__lu">{sur}</p>
                    <p className="bia__phrase is-g">Le Père Noël a ouvert le grand livre de décembre.</p>
                    <p className="bia__phrase is-d">C’est votre histoire qu’il raconte.</p>
                </div>
                <button type="button" className="bia__souche" onClick={lancer} aria-label="Regarder le film" aria-describedby="bia-son">
                    <span className="bia__bords"><span className="bia__rouge">
                        <span className="bia__go">
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4.5v-15L7 9Z" fill="currentColor" /><path d="M15.2 8.6a4.8 4.8 0 0 1 0 6.8M17.9 5.6a9 9 0 0 1 0 12.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                            Regarder le film
                        </span>
                        <span className="bia__avec" id="bia-son">La vidéo a du son : monte le volume.</span>
                    </span></span>
                </button>
            </div>
            <div className="bia__pastilles" aria-hidden="true">{pastilles.map((s, i) => <i key={i} style={s} />)}</div>
            <button type="button" className="bia__tard" onClick={onLater}>Plus tard</button>
        </div>
    );
}
