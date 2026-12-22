import { DOORS, FINAL_DAY, YEAR, day, doorByDay, doorOpen, episodeNumber } from './calendar';
import { finalEarly } from './episodes';
import { isCleared, loadQuest } from './quest';
import { parisDay } from './seed';
import { birthdays } from '../utils/birthdayLogic';

// « La Pellicule » : l'accueil de décembre (src/components/Pellicule.jsx). Ce fichier décrit les 31 jours du mois
// tels que la page les montre, à partir des vraies données : portes (calendar.js), progression (quest.js), anniversaires.

// Les îles de l'archipel (noms de tools/archipel/src/3-islands.js)
export const ISLANDS = { igloo: 'L’igloo de Mamie', mont: 'Les Monts Givrés', etoile: 'Le village de Noël', port: 'L’Archipel du Tri', sapins: 'Le fort du Golem' };

const WEEKDAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const SHORT = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const dow = (d) => new Date(YEAR, 11, d).getDay();
export const longDate = (d) => `${WEEKDAYS[dow(d)]} ${d}${d === 1 ? 'er' : ''} décembre`;

// Le jour de décembre en cours, heure de Paris (0 hors de décembre)
export function decemberToday(now) {
    const [y, m, d] = parisDay(now).split('-').map(Number);
    return y === YEAR && m === 12 ? d : 0;
}

// Les anniversaires de décembre (« Noël » est l'entrée du 25 : le film final s'en charge)
const DEC_BIRTHDAYS = birthdays.filter((b) => b.date.endsWith('-12') && b.name !== 'Noël')
    .map((b) => ({ name: b.name, d: Number(b.date.slice(0, 2)) }));
export const birthdaysOn = (d) => DEC_BIRTHDAYS.filter((b) => b.d === d).map((b) => b.name);

// La porte « à l'affiche » : la dernière ouverte (son affiche sert de fond les jours sans porte)
export function lastOpenDoor(now) {
    const o = DOORS.filter((p) => doorOpen(p, now));
    return o.length ? o[o.length - 1] : null;
}

// Les 31 jours. state, pour un jour à porte :
//   'ferme'     pas encore ouverte (9 h, heure de Paris, le jour dit)
//   'jour'      la porte du jour, ouverte
//   'fait'      porte passée, éclats rapportés
//   'rattraper' porte passée, rien de fini (tout reste jouable jusqu'au 8 janvier)
// time : 'passe' | 'jour' | 'avenir' par rapport à aujourd'hui (heure de Paris).
export function decemberDays(now, q = loadQuest()) {
    const today = decemberToday(now);
    const days = [];
    for (let d = 1; d <= 31; d++) {
        const w = dow(d);
        const door = doorByDay(d);
        const j = {
            d, abbr: SHORT[w], weekend: w === 0 || w === 6, door, births: birthdaysOn(d),
            final: d === 25, time: !today ? (now < day(1, 0) ? 'avenir' : 'passe') : d < today ? 'passe' : d === today ? 'jour' : 'avenir'
        };
        if (door) {
            j.ep = episodeNumber(door);
            if (now < day(d)) j.state = 'ferme';
            else if (d === today) j.state = 'jour';
            else if (!door.shards) j.state = 'bonus'; // jeu bonus : rien à rattraper
            else j.state = isCleared(q, door.game) ? 'fait' : 'rattraper';
            j.done = isCleared(q, door.game);
        }
        if (j.final) { j.out = now >= FINAL_DAY || finalEarly(now, q); j.tot = j.out && now < FINAL_DAY; }   // tot : débloqué le 24 par la victoire
        days.push(j);
    }
    return days;
}
