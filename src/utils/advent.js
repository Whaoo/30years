import { daysBetween } from './birthdayLogic';
import { DOORS, YEAR, day, doorByDay } from '../december/calendar';

// Le contenu de chaque porte du calendrier de l'Avent, tiré du calendrier de décembre (src/december/calendar.js) :
// les jours ouvrés ont un épisode et un jeu ; le week-end, pas de porte (les éclats tombés sont rapportés le lundi) ;
// le 25, le film final.
const WEEKEND = {
    kind: 'Week-end',
    title: 'Pas de porte aujourd’hui',
    text: 'Le week-end, les éclats tombent sans bruit. Ceux de samedi et de dimanche seront rapportés lundi : la porte du lundi en rend trois.',
    weekend: true
};
const FINAL = {
    kind: 'Film final',
    title: 'L’Étoile sur le sapin',
    text: 'Les 24 éclats sont réunis : l’Étoile se reconstitue au sommet du grand sapin. Le film final, puis l’archipel en fête, à visiter librement.',
    final: true
};

export function teaserFor(n) {
    if (n === 25) return FINAL;
    const p = doorByDay(n);
    if (!p) return WEEKEND;
    return { kind: p.kind, title: p.title, text: p.pitch, game: p.game, door: p, shards: p.shards };
}

// Ordre d'affichage des portes dans la grille 5 × 5
export const DOOR_ORDER = [7, 19, 3, 14, 22, 11, 1, 25, 9, 17, 24, 5, 16, 2, 12, 20, 8, 13, 23, 4, 15, 21, 6, 18, 10];

// L'accueil de décembre reste affiché après les fêtes, jusqu'au lundi 4 à 9 h, heure de Paris
const FIN_ACCUEIL = new Date(`${YEAR + 1}-01-04T09:00:00+01:00`);

// Une porte s'ouvre à 9 h, heure de Paris, le jour dit
export function adventState(now) {
    const mois = now.getMonth() === 11 && now.getFullYear() === YEAR;
    const isDecember = mois || (now >= day(31) && now < FIN_ACCUEIL);
    let openCount = 0;
    if (isDecember) for (let n = 1; n <= 25; n++) if (now >= day(n)) openCount = n;
    const dayN = now.getDate();
    return {
        isDecember,
        day: dayN,
        openCount,
        todayDoor: mois && dayN <= 25 ? dayN : 0,
        daysToStart: isDecember ? 0 : daysBetween(now, new Date(now.getFullYear(), 11, 1))
    };
}

export const WEEKDAY_DOORS = DOORS.map((p) => p.d);
