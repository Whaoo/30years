import { useEffect, useRef, useState } from 'react';
import '../styles/pixel-bande.css';

// Le clin d'œil en pixels (demande du commanditaire, 22/12) : un bonhomme de neige et la grenouille « fricthefrog »,
// assis sur la carte des anniversaires de l'accueil de décembre, dès le 23. Un clic : ils sautent et la grenouille parle.
// Personnages originaux du projet, dessinés ici, un caractère par pixel.
const C = { W: '#eef5fc', S: '#bcd3ec', K: '#1a1e2e', O: '#f2894a', Y: '#ffd36e', y: '#d9a53f', G: '#7cc77a', g: '#4c9a58', L: '#dcf2c4', R: '#d8413f', r: '#a92d31', T: '#8a6146', P: '#6f7fa8', p: '#4f5d84', F: '#f5a9a0' };
const NEIGE = [
    '......PPPPPPp.....',
    '......PPPPPPp.....',
    '......PPPPPPp.....',
    '.....pppppppppp...',
    '......SWWWWWW.....',
    '.....SWWKWWKWW....',
    '.....SWWWWWOOOO...',
    '.....SWWWWWWWW....',
    '......SWKKKWW.....',
    '.....RRRRRRRRRr...',
    'T...SWWRRWWWWWW..T',
    '.T.SWWWRRWWKWWWWT.',
    '..TSWWWrRWWWWWWT..',
    '...SWWWWWWWKWWWW..',
    '...SSWWWWWWWWWWS..',
    '..SSWWWWWWWWWWWWS.',
    '.SSWWWWWWWWKWWWWWS',
    '.SSWWWWWWWWWWWWWWS',
    '.SSWWWWWWWWWWWWWWS',
    '.SSSWWWWWWWWWWWWSS',
    '..SSSSWWWWWWWWSSS.'
];
const FROG = [
    '..GGG....GGG....',
    '.GWWWG..GWWWG...',
    '.GWKWGGGGWKWG...',
    '.GGGGGGGGGGGG...',
    'GGGGGGGGGGGGGG..',
    'GFGGGGGGGGGGFG..',
    'GGgGGGGGGGGgGG..',
    '.GGggggggggGG...',
    '.YYYYYYYYYYYYy..',
    '.GGYYLLLLLLGG...',
    'GGGyYLLLLLLGGGg.',
    'GGgGGLLLLLGGgGGg',
    'gGGgGGGGGGGgGGGg',
    'GGGG.GG..GG.GGGG'
];

// un tracé par couleur : chaque suite de pixels identiques d'une ligne est un rectangle
function traces(rows) {
    const par = {};
    rows.forEach((l, y) => {
        for (let x = 0; x < l.length;) {
            let n = 1;
            while (l[x + n] === l[x]) n++;
            if (C[l[x]]) par[l[x]] = `${par[l[x]] || ''}M${x} ${y}h${n}v1h-${n}z`;
            x += n;
        }
    });
    return { w: rows[0].length, h: rows.length, d: Object.entries(par) };
}
const BANDE = [['neige', traces(NEIGE)], ['frog', traces(FROG)]];
const MOTS = ['fricthefrog dit coucou !', 'fait avec Claude Code', 'joyeux Noël !'];

export default function PixelBande() {
    const [n, setN] = useState(0); // nombre de clics ; 0 : au repos
    const [mot, setMot] = useState(null);
    const fin = useRef(0);
    useEffect(() => () => clearTimeout(fin.current), []);
    const saluer = () => {
        setMot(MOTS[n % MOTS.length]);
        setN(n + 1);
        clearTimeout(fin.current);
        fin.current = setTimeout(() => setMot(null), 3200);
    };
    return (
        <button type="button" className={`pixb${mot ? ' is-saut' : ''}`} onClick={saluer} aria-label="Un bonhomme de neige et fricthefrog la grenouille : cliquer pour les saluer">
            {mot && <span className="pixb__bulle" key={`b${n}`} role="status">{mot}</span>}
            {BANDE.map(([id, s]) => (
                <span className={`pixb__p pixb__${id}`} key={`${id}${n}`}>
                    <svg viewBox={`0 0 ${s.w} ${s.h}`} style={{ '--w': s.w, '--h': s.h }} shapeRendering="crispEdges" aria-hidden="true">
                        {s.d.map(([c, d]) => <path key={c} fill={C[c]} d={d} />)}
                    </svg>
                </span>
            ))}
        </button>
    );
}
