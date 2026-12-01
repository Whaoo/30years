import { useEffect, useRef, useState } from 'react';
import { classement, config, moi } from '../utils/leaderboard';

// Le podium d'un classement pour l'accueil de décembre (La Pellicule) : les 3 premiers et ta place.
// key : l'identifiant d'un jeu de porte (classement « Officiel » de /api/classement) ou 'quete' (/api/quete).
// Rien d'inventé : sans API (npm run dev, base absente), etat = 'hors' et la page affiche un état vide.
// Peu d'appels : un cache d'une minute par classement, rechargé au retour sur l'onglet et après une partie (paused → false).
const cache = new Map(); // key → { t, data }
const FRESH = 60000;

async function load(key) {
    if (!(await config())) return { etat: 'hors' };
    try {
        if (key === 'quete') {
            const r = await fetch('/api/quete');
            const d = r.ok ? await r.json() : null;
            if (!d || !Array.isArray(d.joueurs)) return { etat: 'hors' };
            const me = moi()?.pseudo;
            const i = me ? d.joueurs.findIndex((j) => j.pseudo === me) : -1;
            // ex aequo (mêmes points, mêmes éclats) : même place, comme dans GeneralBoard.jsx
            const rows = d.joueurs.map((j, k) => ({ rang: 1 + d.joueurs.findIndex((x) => x.points === j.points && x.eclats === j.eclats), pseudo: j.pseudo, score: j.points, moi: k === i }));
            return { etat: 'pret', top: rows.slice(0, 3), total: rows.length, moi: i >= 0 ? rows[i] : null };
        }
        const b = await classement(key, 'officiel');
        return { etat: 'pret', top: (b.top || []).slice(0, 3), total: b.total || 0, moi: b.moi || null };
    } catch {
        return { etat: 'hors' };
    }
}

export function usePodium(key, paused = false) {
    const [res, setRes] = useState(() => (key && cache.has(key) ? { key, ...cache.get(key).data } : null));
    const [tick, setTick] = useState(0);
    const wasPaused = useRef(paused);

    useEffect(() => {
        const onVis = () => { if (document.visibilityState === 'visible') setTick((t) => t + 1); };
        document.addEventListener('visibilitychange', onVis);
        return () => document.removeEventListener('visibilitychange', onVis);
    }, []);

    useEffect(() => {
        const afterGame = wasPaused.current && !paused; // une partie ou un classement vient de se fermer
        wasPaused.current = paused;
        if (!key) return undefined;
        const c = cache.get(key);
        if (c) setRes({ key, ...c.data });
        if (paused || (c && !afterGame && Date.now() - c.t < FRESH)) return undefined;
        let live = true;
        load(key).then((data) => {
            cache.set(key, { t: Date.now(), data });
            if (live) setRes({ key, ...data });
        });
        return () => { live = false; };
    }, [key, paused, tick]);

    if (!key) return { etat: 'aucun' };
    return res && res.key === key ? res : { key, etat: 'chargement' };
}
