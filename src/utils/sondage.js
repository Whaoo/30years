// Le vote « bigpapa » (demande du commanditaire, 22/12) : la vidéo et le grand final, le 23 ou le 24 ?
// Une fenêtre à l'arrivée sur l'accueil (SondagePopup.jsx), un vote par personne (POST /api/vote), résultats en direct sur /bigpapa.
import { VOTE, day } from '../december/calendar';

export const SONDAGE = { id: 'bigpapa', fin: new Date('2026-12-23T09:00:00+01:00') };
const KEY = '30years:vote:bigpapa', NAV = '30years:votant';

export const sondageAsked = () => window.location.pathname.replace(/\/+$/, '') === '/bigpapa';
export function sondageDu(now) {
    if (VOTE || now >= SONDAGE.fin) return false;
    try {
        return !window.localStorage.getItem(KEY);
    } catch {
        return true;
    }
}
// Le vote est clos : le carton du résultat, une fois par navigateur, jusqu'au soir du 23 (gagnant : 23) ou à l'ouverture du 24
const KEY_VU = '30years:vote:resultat';
export function resultatDu(now) {
    if (!VOTE || now >= (VOTE === 23 ? day(24, 0) : day(24))) return false;
    try { return !window.localStorage.getItem(KEY_VU); } catch { return true; }
}
export function resultatVu() {
    try { window.localStorage.setItem(KEY_VU, '1'); } catch { /* il reviendra au prochain chargement */ }
}
export function aVote(choix) {
    try { window.localStorage.setItem(KEY, choix); } catch { /* navigation privée : la question reviendra */ }
}
// un numéro au hasard par navigateur, pour ne compter qu'une fois ceux qui n'ont pas de pseudo
let nav = null;
export function votant() {
    try { nav = window.localStorage.getItem(NAV) || nav; } catch { /* rien */ }
    if (!nav) nav = [...window.crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');
    try { window.localStorage.setItem(NAV, nav); } catch { /* rien */ }
    return nav;
}
