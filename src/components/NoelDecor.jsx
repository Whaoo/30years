// Décor de Noël de l'accueil de décembre (La Pellicule) : neige douce et guirlande lumineuse.
// Tout est calculé une fois (graine fixe) ; la neige ne bouge qu'en transform (voir .noel-flake dans noel.css).

function seeded(seed) {
    let g = seed;
    return () => (g = (g * 16807) % 2147483647) / 2147483647;
}

const FLAKES = (() => {
    const r = seeded(11);
    return Array.from({ length: 54 }, () => {
        const s = 2 + r() * 4;
        const dur = 14 + r() * 16;
        return {
            left: `${(r() * 100).toFixed(1)}%`, width: `${s.toFixed(1)}px`, height: `${s.toFixed(1)}px`, opacity: +(0.25 + r() * 0.5).toFixed(2),
            '--dx': `${(r() * 60 - 30).toFixed(0)}px`, animationDuration: `${dur.toFixed(1)}s`, animationDelay: `-${(r() * dur).toFixed(1)}s`
        };
    });
})();

export function Snow({ count = FLAKES.length }) {
    return (
        <div className="noel-snow" aria-hidden="true">
            {FLAKES.slice(0, count).map((style, i) => <i key={i} className="noel-flake" style={style} />)}
        </div>
    );
}

// une guirlande : un fil en festons et une ampoule tous les `pas` pixels
const BULBS = ['#ffd36e', '#e2575f', '#7fd4a8', '#fff3d6'];
function garland(width, pas, creux) {
    let d = 'M0 4';
    for (let x = 0; x < width; x += pas * 2) d += `Q${x + pas} ${4 + creux * 2} ${x + pas * 2} 4`;
    const bulbs = [];
    for (let x = pas / 2, i = 0; x < width; x += pas, i++) {
        const t = (x % (pas * 2)) / (pas * 2);
        const y = 4 + creux * 2 * 2 * t * (1 - t) + 5;
        bulbs.push({ x, y, c: BULBS[i % 4] });
    }
    return { d, bulbs, h: creux + 26 };
}
const G = garland(3600, 44, 9);

export function Garland() {
    return (
        <svg className="noel-garland" viewBox={`0 0 3600 ${G.h}`} width="3600" height={G.h} aria-hidden="true" focusable="false">
            <path d={G.d} fill="none" stroke="#3a4266" strokeWidth="1.5" />
            {G.bulbs.map((b) => (
                <g key={b.x}>
                    <circle cx={b.x} cy={b.y} r="9" fill={b.c} opacity=".18" />
                    <rect x={b.x - 2} y={b.y - 6} width="4" height="4" rx="1" fill="#3a4266" />
                    <ellipse cx={b.x} cy={b.y + 1} rx="3.6" ry="4.6" fill={b.c} />
                </g>
            ))}
        </svg>
    );
}

// la petite bougie des pastilles d'anniversaire
export function Candle() {
    return (
        <svg className="noel-candle" viewBox="0 0 10 12" aria-hidden="true" focusable="false">
            <path d="M5 0c1.4 1.6 1.4 2.8 0 3.6C3.6 2.8 3.6 1.6 5 0z" />
            <rect x="3.6" y="4.6" width="2.8" height="7.4" />
        </svg>
    );
}
