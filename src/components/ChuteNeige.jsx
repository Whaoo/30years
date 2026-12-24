import { useMemo } from 'react';
import '../styles/chute-neige.css';

// En décembre et janvier, cinq clics sur un pingouin font tomber la neige (demande du commanditaire, 24/12) ;
// le reste de l'année, ce sont les confettis (Confetti.jsx). Trois dessins de flocon, tracés une fois, et de petites boules.
export const DUREE_NEIGE = 7600; // la dernière chute finie, l'application retire le tout

const BRAS = [
    'M0 0V-10M0 -6L-2.6 -8.4M0 -6L2.6 -8.4M0 -3.2L-2 -5M0 -3.2L2 -5',
    'M0 0V-10M0 -7L-2 -9M0 -7L2 -9M0 -4L-3.2 -6.6M0 -4L3.2 -6.6',
    'M0 0V-9.5M-1.8 -9.5H1.8M0 -5L-2.4 -7.2M0 -5L2.4 -7.2'
];
const ANGLES = [0, 60, 120, 180, 240, 300];

export default function ChuteNeige() {
    const flocons = useMemo(() => Array.from({ length: 70 }, (_, i) => {
        const boule = i % 5 < 2; // deux boules pour trois flocons : de la profondeur, sans surcharger
        return {
            forme: boule ? null : i % 3,
            style: {
                left: `${(i * 61.8 + Math.random() * 9) % 100}%`,
                '--t': `${boule ? 4 + Math.random() * 3 : 16 + Math.random() * 20}px`,
                '--d': `${(3.6 + Math.random() * 1.8).toFixed(2)}s`,
                '--r': `${(Math.random() * 1.9).toFixed(2)}s`,
                '--x': `${Math.round((Math.random() - 0.5) * 120)}px`,
                '--a': `${Math.round((Math.random() - 0.5) * 300)}deg`,
                '--o': (0.65 + Math.random() * 0.35).toFixed(2)
            }
        };
    }), []);
    return (
        <div className="chute" aria-hidden="true">
            {flocons.map((f, i) => (
                <span key={i} className={f.forme == null ? 'is-boule' : undefined} style={f.style}>
                    {f.forme != null && (
                        <svg viewBox="-11 -11 22 22">
                            {ANGLES.map((a) => <path key={a} d={BRAS[f.forme]} transform={`rotate(${a})`} />)}
                        </svg>
                    )}
                </span>
            ))}
        </div>
    );
}
