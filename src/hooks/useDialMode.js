import { useEffect, useState } from 'react';

// Vue compacte (Dial.jsx) : vignette du Speed Dial de Vivaldi et petit panneau web.
// - forcée avec ?dial ou /dial
// - automatique quand la fenêtre est un petit carré (≤ 480 × 480)
// - wide = vrai (en décembre) : aussi une fenêtre étroite (≤ 520 px de large) sur un ordinateur (souris, pas d'écran tactile),
//   c'est-à-dire un panneau web de Vivaldi plus haut que large ; un téléphone garde la page complète, qui défile.
function detect(wide) {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.has('dial')) return true;
    if (window.location.pathname.replace(/\/+$/, '') === '/dial') return true;
    if (window.innerWidth <= 480 && window.innerHeight <= 480) return true;
    return !!wide && window.innerWidth <= 520 && !!window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

export function useDialMode(wide = false) {
    const [dial, setDial] = useState(() => detect(wide));

    useEffect(() => {
        const onResize = () => setDial(detect(wide));
        onResize();
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, [wide]);

    return dial;
}
