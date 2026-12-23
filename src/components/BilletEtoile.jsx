import { useEffect, useRef, useState } from 'react';
import '../styles/billet-etoile.css';

// L'annonce du film final, version E : « l'Étoile recollée ». Dans la nuit polaire, les 24 éclats de glace se rassemblent et l'or coule dans
// les fêlures pour les recoller. Le film se voit à travers la glace ; le titre est taillé dans la même glace, veiné d'or.
// Transform et opacity seulement ; sans animation avec prefers-reduced-motion.

// --- l'étoile : 5 branches de 4 éclats, et le cœur en 4 éclats (repère centré, rayon 100)
const rad = (d) => (d * Math.PI) / 180;
const pol = (r, d) => [r * Math.cos(rad(d)), r * Math.sin(rad(d))];
const entre = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const POINTE = [0, 1, 2, 3, 4].map((i) => pol(100, -90 + 72 * i));
const CREUX = [0, 1, 2, 3, 4].map((i) => pol(51, -54 + 72 * i));
const M = [[-3, -45], [36, -15], [30, 34], [-22, 40], [-41, -11]]; // le pied de chaque branche, un peu de travers
const COEUR = [4, 3];
const DORES = [0, 6, 8, 14, 16]; // ces éclats-là sont en or massif
const ECLATS = (() => {
    const e = [];
    POINTE.forEach((t, i) => {
        const g = CREUX[(i + 4) % 5], d = CREUX[i], a = entre(t, g, [0.46, 0.6, 0.4, 0.58, 0.44][i]), b = entre(t, d, [0.58, 0.42, 0.6, 0.44, 0.62][i]);
        e.push([t, b, a], [a, M[i], g], [a, b, M[i]], [b, d, M[i]]);
    });
    e.push([COEUR, M[4], CREUX[4], M[0]], [COEUR, M[0], CREUX[0], M[1], CREUX[1]], [COEUR, CREUX[1], M[2], CREUX[2], M[3]], [COEUR, M[3], CREUX[3], M[4]]);
    return e.map((p, i) => {
        const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y;
        const cx = x + w / 2, cy = y + h / 2, l = Math.hypot(cx, cy) || 1, c = i >= 20, k = (i * 37) % 11;
        return {
            or: DORES.includes(i), pts: p.map((q) => q.map((v) => v.toFixed(2)).join(' ')).join(','), box: [x, y, w, h], c,
            // la réfraction : dans chaque éclat, l'image est un peu décalée
            dx: c ? (k % 3) - 1 : ((k * 1.7) % 7) - 3, dy: c ? (k % 2) * 0.8 : ((k * 2.3) % 6) - 3, a: (i * 67) % 180, o: c ? 0.07 : i < 4 ? 0.16 : 0.42 + (k % 5) * 0.06, vue: c ? 1 : i < 4 ? 0.95 : 0.2,
            // la taille : deux facettes, une claire et une sombre, de part et d'autre du centre de l'éclat
            taille: p.map((q, n) => [q, p[(n + 1) % p.length], [cx + ((k % 3) - 1) * 2, cy + ((k % 4) - 1.5) * 1.6]].map((r) => r.map((v) => v.toFixed(2)).join(' ')).join(',')),
            style: { left: `${((x + 105) / 210) * 100}%`, top: `${((y + 105) / 210) * 100}%`, width: `${(w / 210) * 100}%`, height: `${(h / 210) * 100}%`, '--x': `${((cx / l) * (46 + ((i * 29) % 40))).toFixed(1)}vmax`, '--y': `${((cy / l) * (34 + ((i * 17) % 34))).toFixed(1)}vmax`, '--r': `${((i * 83) % 320) - 160}deg`, '--d': `${(0.1 + ((i * 7) % 12) * 0.028).toFixed(2)}s` },
        };
    });
})();
// --- les coulures d'or : chaque arête partagée par deux éclats, avec un léger tremblé
const COUTURES = (() => {
    const vues = {}, cle = (p) => p.map((v) => v.toFixed(1)).join();
    const poly = [];
    POINTE.forEach((t, i) => { const g = CREUX[(i + 4) % 5], d = CREUX[i], a = entre(t, g, [0.46, 0.6, 0.4, 0.58, 0.44][i]), b = entre(t, d, [0.58, 0.42, 0.6, 0.44, 0.62][i]); poly.push([a, b], [a, M[i]], [b, M[i]], [M[i], g], [M[i], d]); });
    [M[0], CREUX[1], M[3], M[4]].forEach((p) => poly.push([COEUR, p]));
    return poly.filter(([a, b]) => { const k = [cle(a), cle(b)].sort().join('|'); if (vues[k]) return false; vues[k] = 1; return true; }).map(([a, b], i) => {
        const nx = -(b[1] - a[1]) * 0.05, ny = (b[0] - a[0]) * 0.05, s = i % 2 ? 1 : -1, p = entre(a, b, 0.33), q = entre(a, b, 0.7);
        return { d: `M${a.map((v) => v.toFixed(2)).join(' ')}C${(p[0] + nx * s).toFixed(2)} ${(p[1] + ny * s).toFixed(2)} ${(q[0] - nx * s).toFixed(2)} ${(q[1] - ny * s).toFixed(2)} ${b.map((v) => v.toFixed(2)).join(' ')}`, w: 0.85 + (i % 4) * 0.28 };
    });
})();
const NOEUDS = [COEUR, ...M];
const CONTOUR = POINTE.flatMap((t, i) => [t, CREUX[i]]).map((p) => p.map((v) => v.toFixed(2)).join(' ')).join(',');
// les fêlures d'or qui filent dans la banquise, depuis les pointes
const FELURES = ['M0 -100L6 -124 -3 -150 9 -186', 'M95 -31L103 -35 108 -30', 'M59 81L74 98 70 118 92 146', 'M-59 81L-78 92 -83 118 -110 134M-78 92L-104 88', 'M-95 -31L-117 -27 -136 -44 -176 -40'];

function Or({ className }) {
    return (
        <svg className={className} viewBox="-105 -105 210 210" aria-hidden="true">
            <g fill="none" strokeLinecap="round">
                {COUTURES.map((c, i) => <path key={i} d={c.d} stroke="#4a2602" strokeWidth={c.w + 0.7} opacity="0.5" transform="translate(0.25 0.45)" />)}
                {COUTURES.map((c, i) => <path key={i} d={c.d} stroke="url(#bie-or)" strokeWidth={c.w} />)}
                {COUTURES.map((c, i) => <path key={i} d={c.d} stroke="#fffbe0" strokeWidth="0.26" opacity="0.9" transform="translate(-0.16 -0.2)" />)}
            </g>
            {NOEUDS.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={i ? 1.35 : 2} fill="url(#bie-or)" />)}
        </svg>
    );
}

export default function BilletEtoile({ gagne, sansJouer, poster, onWatch, onLater }) {
    const [image, setImage] = useState(!!poster);
    const [part, setPart] = useState(false);
    const boite = useRef(null), minuterie = useRef(0);
    useEffect(() => { boite.current?.focus({ preventScroll: true }); return () => clearTimeout(minuterie.current); }, []);
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onLater(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onLater]);
    // la glace éclate vers nous, puis le film se lance
    const lancer = () => {
        if (part) return;
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { onWatch(); return; }
        setPart(true);
        minuterie.current = setTimeout(onWatch, 500);
    };

    return (
        <div className={`bie${part ? ' is-part' : ''}`} ref={boite} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="bie-titre" onWheel={(e) => e.stopPropagation()}>
            <div className="bie__nuit" aria-hidden="true" />
            <div className="bie__scene" aria-hidden="true" onClick={lancer}>
                <div className="bie__lueur" />
                <svg className="bie__felures" viewBox="-105 -105 210 210">
                    <defs><linearGradient id="bie-or" gradientUnits="userSpaceOnUse" x1="-90" y1="-90" x2="90" y2="90"><stop offset="0" stopColor="#ffe9a0" /><stop offset="0.16" stopColor="#e5a229" /><stop offset="0.3" stopColor="#ffe48c" /><stop offset="0.45" stopColor="#d18a17" /><stop offset="0.6" stopColor="#ffdf80" /><stop offset="0.76" stopColor="#e09a22" /><stop offset="1" stopColor="#fff0b8" /></linearGradient></defs>
                    {FELURES.map((d, i) => <path key={i} d={d} fill="none" stroke="#e9ab35" strokeWidth={[0.8, 0.95, 0.8, 0.8, 0.9][i]} strokeLinejoin="round" strokeLinecap="round" />)}
                </svg>
                {ECLATS.map((e, i) => (
                    <div key={i} className="bie__eclat" style={e.style}>
                        <svg viewBox={e.box.map((v) => v.toFixed(2)).join(' ')} preserveAspectRatio="none">
                            <defs>
                                <clipPath id={`bie-c${i}`}><polygon points={e.pts} /></clipPath>
                                <linearGradient id={`bie-g${i}`} gradientTransform={`rotate(${e.a} 0.5 0.5)`}>{(e.or ? [[0, '#fff4c4', 1], [0.34, '#f7cb5a', 1], [0.36, '#ffe59a', 1], [0.7, '#dd9a24', 1], [1, '#b87212', 1]] : [[0, '#f6fdff', e.o * 1.5], [0.4, '#8fd6f2', e.o * 0.95], [0.42, '#d3f2fd', e.o * 1.2], [1, '#1f8ac6', e.o * 1.1]]).map(([o, t, a]) => <stop key={o} offset={o} stopColor={t} stopOpacity={Math.min(1, a)} />)}</linearGradient>
                            </defs>
                            <g clipPath={`url(#bie-c${i})`}>
                                <rect x={e.box[0]} y={e.box[1]} width={e.box[2]} height={e.box[3]} fill={e.or ? '#eeb23a' : '#1b6f9f'} />
                                {image && !e.or && <image href={poster} x={-116 + e.dx} y={-78 + e.dy} width="313" height="176" opacity={e.vue} preserveAspectRatio="none" onError={i === 23 ? () => setImage(false) : undefined} />}
                                <rect x={e.box[0]} y={e.box[1]} width={e.box[2]} height={e.box[3]} fill={`url(#bie-g${i})`} />
                                {!e.c && e.taille.map((t, n) => <polygon key={n} points={t} fill={n % 3 === 0 ? '#fff' : n % 3 === 1 ? (e.or ? '#7a4204' : '#083f66') : (e.or ? '#fff0b0' : '#7fd3f2')} opacity={(i < 4 && !e.or ? 0.5 : 1) * [0.34, 0.26, 0.16][n % 3]} />)}
                                <polygon points={e.pts} fill="none" stroke="#f3fcff" strokeWidth={e.c ? 1.1 : 1.8} opacity={e.c ? 0.45 : 0.6} />
                            </g>
                        </svg>
                    </div>
                ))}
                <svg className="bie__bord" viewBox="-105 -105 210 210"><polygon points={CONTOUR} fill="none" stroke="#dff6ff" strokeWidth="1.5" strokeLinejoin="round" /></svg>
                <Or className="bie__or" />
                <Or className="bie__or is-vif" />
            </div>
            <div className="bie__eclair" aria-hidden="true" />
            <div className="bie__texte">
                <p className="bie__sur">{sansJouer ? 'Joyeux Noël, même sans avoir joué' : gagne ? 'Tu as réchauffé le Golem' : 'Joyeux Noël'}</p>
                <h2 id="bie-titre"><span>Le film <i>final</i></span>{gagne && !sansJouer && <> <span>est à toi</span></>}</h2>
                <p className="bie__mot">Le Père Noël a ouvert le grand livre de décembre. C’est votre histoire qu’il raconte.{sansJouer && <strong>Je compte sur toi pour faire le dernier jeu !</strong>}</p>
                <button type="button" className="bie__go" onClick={lancer}>
                    <span>
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4.5v-15L7 9Z" fill="currentColor" /><path d="M15.2 8.6a4.8 4.8 0 0 1 0 6.8M17.9 5.6a9 9 0 0 1 0 12.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                        Regarder le film
                    </span>
                </button>
                <p className="bie__avec">{sansJouer && 'Attention, spoilers ! '}La vidéo a du son : monte le volume.</p>
                <button type="button" className="bie__tard" onClick={onLater}>Plus tard</button>
            </div>
        </div>
    );
}
