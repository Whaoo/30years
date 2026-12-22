import { useEffect, useRef, useState } from 'react';
import { lireVotes } from '../utils/leaderboard';
import { SONDAGE } from '../utils/sondage';
import { parisDay } from '../december/seed';
import { VOTE, day } from '../december/calendar';
import { Garland, Snow } from './NoelDecor';
import Penguin from './Penguin';
import '../styles/vote-gagnant.css';

// Le carton de victoire du vote, « le panneau de la banquise » (choix du commanditaire, 22/12). Un panneau à palettes dans la nuit du site : la guirlande, la neige,
// le ruban rayé et le pingouin de l'accueil. Les chiffres défilent, hésitent sur le 23 et s'arrêtent sur le jour choisi ;
// le score est une petite guirlande, une ampoule allumée par voix gagnante.
// Transform et opacity seulement ; sans animation avec prefers-reduced-motion.

// Une palette : elle passe par chaque signe de `suite` et s'arrête sur le dernier. debut, pas : en secondes.
function Palette({ suite, debut = 0.3, pas = 0.1, frein = 1.25 }) {
    const signes = [...suite], fin = signes[signes.length - 1];
    let t = debut;
    const tours = signes.slice(1).map((s, i) => { const d = pas * frein ** i, r = { de: signes[i], vers: s, t, d }; t += d; return r; });
    return (
        <span className="vob__palette" aria-hidden="true">
            <span className="vob__moitie is-haut"><b>{fin}</b></span>
            <span className="vob__moitie is-bas"><b>{signes[0]}</b></span>
            {[...tours].reverse().map((r, i) => <span key={`h${i}`} className="vob__moitie is-haut is-part" style={{ '--t': `${r.t.toFixed(3)}s`, '--d': `${(r.d / 2).toFixed(3)}s` }}><b>{r.de}</b></span>)}
            {tours.map((r, i) => <span key={`b${i}`} className="vob__moitie is-bas is-vient" style={{ '--t': `${(r.t + r.d / 2).toFixed(3)}s`, '--d': `${(r.d / 2).toFixed(3)}s` }}><b>{r.vers}</b></span>)}
        </span>
    );
}
const AVANT = 'KROSNAPTELUVIM';
const AMPOULES = ['#ffd36e', '#e2575f', '#7fd4a8', '#fff3d6'];

// le score en guirlande : une ampoule par voix, éteinte pour l'autre jour
function Score({ pour, contre }) {
    const n = pour + contre, l = n * 24;
    return (
        <svg className="vob__ampoules" viewBox={`0 0 ${l} 34`} style={{ width: `${l}px` }} aria-hidden="true">
            <path d={`M0 5${Array.from({ length: n }, (_, i) => `Q${i * 24 + 12} 13 ${i * 24 + 24} 5`).join('')}`} fill="none" stroke="#5a659a" strokeWidth="1.6" />
            {Array.from({ length: n }, (_, i) => {
                const c = AMPOULES[i % 4], x = i * 24 + 12;
                return i < pour
                    ? <g key={i} className="vob__ampoule" style={{ '--t': `${(1.75 + i * 0.07).toFixed(2)}s` }}><circle cx={x} cy="19" r="12" fill={c} opacity="0.24" /><path d={`M${x - 2.4} 8h4.8v5h-4.8Z`} fill="#5a659a" /><ellipse cx={x} cy="19" rx="5.4" ry="7" fill={c} /></g>
                    : <g key={i}><path d={`M${x - 2.4} 8h4.8v5h-4.8Z`} fill="#5a659a" /><ellipse cx={x} cy="19" rx="5" ry="6.6" fill="#1b2654" stroke="#5a659a" strokeWidth="1.5" /></g>;
            })}
        </svg>
    );
}

// la banquise : trois dunes de neige et leurs sapins
const SAPIN = 'M0 -100C6 -84 16 -74 26 -66Q20 -62 14 -63C20 -48 32 -38 42 -32Q34 -27 24 -29C30 -14 42 -5 54 0Q0 12 -54 0C-42 -5 -30 -14 -24 -29Q-34 -27 -42 -32C-32 -38 -20 -48 -14 -63Q-20 -62 -26 -66C-16 -74 -6 -84 0 -100Z';
const LUMIERES = [[-3, -78], [9, -66], [-13, -52], [5, -46], [21, -38], [-27, -32], [-6, -26], [16, -18], [34, -8], [-36, -8], [-12, -4], [10, 0]];
function Banquise() {
    return (
        <svg className="vob__banquise" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
            <path d="M0 200C220 120 420 150 640 190S1120 210 1320 150 1540 150 1600 170V420H0Z" fill="#1a2660" />
            {[[250, 180, 1.1], [420, 178, 0.8], [1240, 190, 0.9], [1370, 172, 1.2]].map(([x, y, s], i) => <path key={i} d={SAPIN} transform={`translate(${x} ${y}) scale(${s})`} fill="#131d4c" />)}
            <path d="M0 270C260 190 460 260 720 268S1180 200 1600 262V420H0Z" fill="#2b3b80" />
            {[[92, 300, 2.5], [1512, 296, 2.3]].map(([x, y, s], i) => (
                <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
                    <path d={SAPIN} fill="#0f2a45" />
                    {LUMIERES.map(([a, b], k) => <g key={k}><circle cx={a} cy={b} r="4.6" fill={AMPOULES[(k + i) % 4]} opacity="0.22" /><circle cx={a} cy={b} r="1.9" fill={AMPOULES[(k + i) % 4]} /></g>)}
                </g>
            ))}
            <path d="M0 330C300 260 560 340 860 336S1340 280 1600 320V420H0Z" fill="#5368b4" />
            <path d="M0 330C300 260 560 340 860 336S1340 280 1600 320" fill="none" stroke="#a9bbec" strokeWidth="5" />
        </svg>
    );
}

export default function VoteGagnant({ now, onClose }) {
    const [r, setR] = useState(null);
    const [fete, setFete] = useState(false); // le pingouin salue quand le jour est tombé
    const boite = useRef(null);
    useEffect(() => { boite.current?.focus({ preventScroll: true }); const t = setTimeout(() => setFete(true), 1750); return () => clearTimeout(t); }, []);
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        lireVotes(SONDAGE.id).then(setR, () => {});
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);
    const j = parisDay(now), ouvert = now >= day(VOTE), jour = VOTE === 23 ? 'mercredi' : 'jeudi';
    const quand = ouvert ? 'C’est ouvert !' : j === `2026-12-${VOTE}` ? 'Rendez-vous ce matin à 9 h.' : j === `2026-12-${VOTE - 1}` ? 'Rendez-vous demain à 9 h.' : `Rendez-vous ${jour} à 9 h.`;
    // le 24 : la phrase suit l'heure, le jeu de mercredi ouvre le 23 à 9 h
    const dici = VOTE === 23 ? 'Le dernier jeu d’abord, puis la vidéo de fin pour ceux qui le terminent.' : ouvert ? '' : now >= day(23) ? 'D’ici là, le jeu de mercredi est ouvert.' : 'D’ici là, le jeu de mercredi t’attend à 9 h.';
    const pour = r ? r.choix[VOTE] : 0, contre = r ? r.total - pour : 0;

    return (
        <div className="vob" ref={boite} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="vob-titre">
            <div className="vob__ciel" aria-hidden="true"><Banquise /><Snow count={40} /><Garland /></div>
            <div className="vob__panneau">
                <div className="vob__cordes" aria-hidden="true" />
                <div className="vob__ping" aria-hidden="true"><Penguin hat="beanie" hatColor="#d63a3a" scarf="#ffd36e" mood={fete ? 'happy' : 'normal'} wave={fete} size="var(--ping)" /></div>
                <p className="vob__sur">Vous avez choisi</p>
                <div className="vob__jour">
                    <span className="vob__lu">{VOTE}</span>
                    <Palette suite="8102" debut={0.4} pas={0.16} />
                    <Palette suite={VOTE === 23 ? '791243' : '7801234'} debut={0.4} pas={0.11} frein={1.3} />
                </div>
                <div className="vob__texte">
                    <h2 id="vob-titre"><span>Le grand final, c’est</span> <span className="vob__lu">{jour}&nbsp;!</span><span className="vob__mots">{[...jour].map((c, i) => <Palette key={i} suite={`${AVANT[(i * 5) % 14]}${AVANT[(i * 3 + 4) % 14]}${AVANT[(i * 7 + 2) % 14]}${c.toUpperCase()}`} debut={0.75 + i * 0.1} pas={0.11} />)}<Palette suite=" M !" debut={0.85 + jour.length * 0.1} pas={0.11} /></span></h2>
                    <div className="vob__score">{pour > contre && <>{pour + contre <= 12 && <Score pour={pour} contre={contre} />}<p>{pour} voix{contre ? ` contre ${contre}` : ''}</p></>}</div>
                    <p className="vob__mot"><strong>{quand}</strong> {dici}</p>
                    <button type="button" className="vob__ok" onClick={onClose}>{ouvert ? 'J’y vais' : 'J’y serai'}</button>
                </div>
            </div>
        </div>
    );
}
