// Avant l'heure, les adresses directes des jeux et des films à venir ne répondent pas (demande du commanditaire, 22/12).
// Le site verrouille déjà ses portes ; ici, c'est le serveur qui garde les fichiers (functions/_middleware.js).
// Seules les adresses de public/_routes.json passent par ce code : y ajouter celles d'une nouvelle page à cacher.
import { DOORS, FINAL_DOOR, day } from '../src/december/calendar.js';

const jeu = (id) => { const d = DOORS.find((q) => q.game === id); return d ? day(d.d) : null; }; // null : aucune porte, jamais ouvert
const FIN = day(FINAL_DOOR.d); // le film du 25 et Sous la banquise s'ouvrent dès la victoire du grand final (porte 23 ou 24, selon le vote)
const PAGES = { chute: () => jeu('chute'), chut: () => jeu('chut'), golem: () => jeu('golem'), abysses: () => FIN };
const episode = (n) => (n > DOORS.length ? FIN : n >= 1 ? day(DOORS[n - 1].d) : new Date(0));

// l'heure d'ouverture d'une adresse : une date, null (fermée), ou undefined (rien à cacher)
export function ouverture(url) {
    let p = url.pathname;
    try { p = decodeURIComponent(p); } catch { /* adresse mal écrite */ }
    p = p.toLowerCase().replace(/\/{2,}/g, '/');
    let m = /^\/jeux\/(chute|chut|golem|abysses)(?:-js\/.*|\.html|\/)?$/.exec(p);
    if (m) return PAGES[m[1]]();
    // pages retirées du site (demande du commanditaire, 22/12) : le Train de Noël, et d'anciennes variantes de décembre des jeux de novembre
    if (/^\/jeux\/train-de-noel(?:\.html|\/)?$/.test(p)) return null;
    if (/^\/jeux\/col-du-fuji(?:\.html|\/)?$/.test(p) && ['village', 'quais', 'golem'].includes(url.searchParams.get('circuit'))) return null;
    if (/^\/jeux\/(?:regate|lanternes|montgolfiere|vol-du-soir)(?:\.html|\/)?$/.test(p) && url.searchParams.has('id')) return null;
    m = /^\/film\/episodes\/ep(\d+)b?\.(?:mp4|jpg)$/.exec(p);
    if (m) return episode(+m[1]);
    if (/^\/jeux\/archipel(?:\.html|\/)?$/.test(p) && url.searchParams.has('episode')) return episode(Math.floor(+url.searchParams.get('episode')) || 0);
    return undefined;
}

// tout reste ouvert sur les préversions des branches (dev.30years.pages.dev) et en local ; le reste, dont les adresses
// à huit caractères de chaque mise en ligne, est verrouillé
export function surveille(host) {
    if (/^(localhost|127\.0\.0\.1)(:|$)/.test(host)) return false;
    const m = /^([^.]+)\.30years\.pages\.dev$/.exec(host);
    return !m || /^[0-9a-f]{8}$/.test(m[1]);
}

export function verrou(url, now = new Date(), force = false) {
    if (!force && !surveille(url.host)) return null;
    const o = ouverture(url);
    if (o === undefined || (o && now >= o)) return null;
    const page = !/\.(mp4|jpg|js|mp3)$/i.test(url.pathname);
    return new Response(page ? null : 'Pas encore…', { status: page ? 302 : 404, headers: { 'Cache-Control': 'no-store', ...(page ? { Location: '/' } : { 'Content-Type': 'text/plain; charset=utf-8' }) } });
}
