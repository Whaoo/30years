import { useEffect, useMemo, useRef, useState } from 'react';
import '../styles/billet-d.css';

// Billet d'or, version D : « le billet dégelé » (la version A, givrée). Le billet doré arrive pris dans la glace ; la chaleur part
// de la médaille et le givre recule jusqu'aux bords. La souche est un bloc de glace, avec ses stalactites : c'est le bouton.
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
    { id: 'bid-r1', d: courbe(16, 81, 17), n: 16, k: 10, w: 0.3 },
    { id: 'bid-r2', d: courbe(24, 70, 13), n: 24, k: 8, w: 0.3 },
    { id: 'bid-r3', d: courbe(9, 74, 11, 5, 27), n: 9, k: 12, w: 0.34 },
];

// Le givre : des fougères de glace qui poussent depuis les deux bords d'un angle (0, 0). Tirage fixe, donc toujours le même dessin.
function givre(graine, large, haut) {
    let s = graine;
    const h = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const traits = [[], [], []];
    const pousse = (x, y, a, l, n) => {
        const pas = n === 0 ? 11 : 6, courbe = (h() - 0.5) * 0.09, pts = [[x, y]];
        for (let i = 1; i <= pas; i++) {
            a += courbe; x += (Math.cos(a) * l) / pas; y += (Math.sin(a) * l) / pas; pts.push([x, y]);
            if (n < 2 && i > (n ? 1 : 0) && i < pas) for (const c of [-1, 1]) pousse(x, y, a + c * (0.85 + h() * 0.25), l * (n ? 0.3 : 0.4) * (1.05 - i / pas) * (0.7 + h() * 0.6), n + 1);
        }
        traits[n].push(`M${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}`);
    };
    for (let x = 6; x < large; x += 17 + h() * 15) pousse(x, -3, Math.PI / 2 + (h() - 0.35) * 0.8, (28 + h() * 34) + 74 * (1 - x / large) ** 2.4, 0);
    for (let y = 12; y < haut; y += 17 + h() * 15) pousse(-3, y, (h() - 0.35) * 0.8, (26 + h() * 30) + 74 * (1 - y / haut) ** 2.4, 0);
    return traits.map((t) => t.join(''));
}
const GIVRES = [givre(41, 520, 250), givre(977, 520, 250)];
// les stalactites sous la souche : position, largeur, longueur
const GLACONS = [[22, 44, 40], [58, 40, 64], [96, 46, 30], [140, 42, 52], [182, 40, 24], [226, 44, 44], [268, 38, 22], [312, 42, 34], [352, 40, 60], [396, 44, 28], [440, 40, 20], [486, 42, 36], [530, 40, 24], [574, 44, 56], [618, 40, 30], [662, 42, 42], [706, 40, 22], [750, 44, 34], [792, 40, 62], [836, 42, 26], [878, 40, 46], [922, 44, 30], [962, 40, 58], [988, 24, 26]];

function Rosace({ id, d, n, k, w, className }) {
    return (
        <svg className={`bid__rosace ${className}`} viewBox="-100 -100 200 200" aria-hidden="true">
            <defs><path id={id} d={d} /></defs>
            <g fill="none" stroke="currentColor" strokeWidth={w}>{Array.from({ length: k }, (_, i) => <use key={i} href={`#${id}`} transform={`rotate(${((360 / n) * i) / k})`} />)}</g>
        </svg>
    );
}

const etoile = (r) => Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; return `${(q * Math.cos(a)).toFixed(1)},${(q * Math.sin(a)).toFixed(1)}`; }).join(' ');

export default function BilletD({ gagne, poster, onWatch, onLater }) {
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
    // les flocons d'or tombés avec le dégel
    const pastilles = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ left: `${4 + ((i * 37.3) % 92)}%`, '--d': `${(1.5 + ((i * 7) % 11) * 0.05).toFixed(2)}s`, '--x': `${((i * 53) % 90) - 45}px`, '--s': 0.6 + ((i * 11) % 9) / 11 })), []);
    const sur = gagne ? 'Tu as réchauffé le Golem' : 'Joyeux Noël';

    return (
        <div className={`bid${dechire ? ' is-dechire' : ''}`} ref={boite} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="bid-titre" onWheel={(e) => e.stopPropagation()}>
            <div className="bid__fenetre" aria-hidden="true" />
            <div className="bid__billet">
                <div className="bid__ombre" aria-hidden="true" />
                <div className="bid__corps">
                    <div className="bid__bords" aria-hidden="true">
                        <div className="bid__papier">
                            {ROSACES.map((r, i) => <Rosace key={r.id} {...r} className={`is-${i + 1}`} />)}
                            <i className="bid__filet" /><i className="bid__brume" />
                            {[0, 1, 2, 3].map((i) => <svg key={i} className={`bid__givre is-c${i}`} viewBox="0 0 520 250" fill="none" stroke="#fff" strokeLinecap="round">{GIVRES[i % 2].map((d, k) => <path key={k} d={d} strokeWidth={[2.1, 1.15, 0.7][k]} />)}</svg>)}
                            <i className="bid__lueur" /><i className="bid__glace" />
                        </div>
                    </div>
                    <h2 id="bid-titre" className={gagne ? '' : 'is-court'}>
                        <span className="bid__mot is-g">{gagne ? <><b>Le film</b> <b>final</b></> : <b>Le film</b>}</span>{' '}
                        <span className="bid__mot is-d">{gagne ? <><b>est</b> <b>à toi</b></> : <b>final</b>}</span>
                    </h2>
                    <button type="button" className="bid__medaille" onClick={lancer} aria-label="Regarder le film final">
                        {image && <img src={poster} alt="" onError={() => setImage(false)} />}
                        <svg viewBox="-200 -200 400 400" aria-hidden="true">
                            <defs>
                                <path id="bid-arc" d="M-174 0A174 174 0 0 1 174 0" />
                                <linearGradient id="bid-anneau" x1="0.1" y1="0" x2="0.9" y2="1"><stop offset="0" stopColor="#fbfeff" /><stop offset="0.3" stopColor="#c4e7f3" /><stop offset="0.52" stopColor="#f2fbfe" /><stop offset="0.75" stopColor="#8fcbe1" /><stop offset="1" stopColor="#e4f6fc" /></linearGradient>
                            </defs>
                            <circle r="181" fill="none" stroke="url(#bid-anneau)" strokeWidth="35" />
                            <circle r="197.5" fill="none" stroke="#c98a1b" strokeWidth="4" /><circle r="163.5" fill="none" stroke="#c98a1b" strokeWidth="4" /><circle r="193" fill="none" stroke="#fff" strokeWidth="2" opacity="0.9" />
                            <text className="bid__legende"><textPath href="#bid-arc" startOffset="50%" textAnchor="middle">{sur}</textPath></text>
                            {[-64, -32, 0, 32, 64].map((a, i) => <polygon key={a} points={etoile(i === 2 ? 13 : 8)} fill="#b87910" transform={`rotate(${a}) translate(0 181)`} />)}
                        </svg>
                    </button>
                    <p className="bid__lu">{sur}</p>
                    <p className="bid__phrase is-g">Le Père Noël a ouvert le grand livre de décembre.</p>
                    <p className="bid__phrase is-d">C’est votre histoire qu’il raconte.</p>
                </div>
                <button type="button" className="bid__souche" onClick={lancer} aria-label="Regarder le film" aria-describedby="bid-son">
                    <span className="bid__bords"><span className="bid__bloc">
                        <span className="bid__go">
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4.5v-15L7 9Z" fill="currentColor" /><path d="M15.2 8.6a4.8 4.8 0 0 1 0 6.8M17.9 5.6a9 9 0 0 1 0 12.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                            Regarder le film
                        </span>
                        <span className="bid__avec" id="bid-son">La vidéo a du son : monte le volume.</span>
                    </span></span>
                    <svg className="bid__glacons" viewBox="0 0 1000 70" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
                        <defs><linearGradient id="bid-glacon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1c6296" /><stop offset="0.22" stopColor="#5fb0d6" /><stop offset="0.6" stopColor="#b9e4f4" /><stop offset="1" stopColor="#f8feff" /></linearGradient></defs>
                        {GLACONS.map(([x, l, h]) => <path key={x} d={`M${x - l * 0.62} 0C${x - l * 0.3} ${h * 0.12} ${x - l * 0.17} ${h * 0.55} ${x - 1.6} ${h - 1}Q${x} ${h + 1.5} ${x + 1.6} ${h - 1}C${x + l * 0.15} ${h * 0.55} ${x + l * 0.3} ${h * 0.12} ${x + l * 0.62} 0Z`} fill="url(#bid-glacon)" />)}
                        {GLACONS.map(([x, l, h]) => <path key={x} d={`M${x - l * 0.14} 3Q${x - l * 0.06} ${h * 0.45} ${x - 0.6} ${h * 0.8}`} fill="none" stroke="#fff" strokeWidth="1.7" opacity="0.8" />)}
                    </svg>
                </button>
            </div>
            <div className="bid__pastilles" aria-hidden="true">{pastilles.map((s, i) => <i key={i} style={s} />)}</div>
            <button type="button" className="bid__tard" onClick={onLater}>Plus tard</button>
        </div>
    );
}
