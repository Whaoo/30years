// Le teaser du 30 novembre : une annonce givrée à partir de 13 h 30 (heure de Paris) jusqu'au lancement du calendrier,
// le 1er décembre à 9 h. Elle s'affiche tant que la vidéo n'a pas été vue (« Plus tard » : elle revient 3 h après).
// La vidéo se joue dans le mode cinéma des films (FilmPlayer), qui la marque comme vue.
export const TEASER = {
    id: 'teaser',
    title: 'Something is coming.',
    length: '20 s',
    teaser: true,
    from: new Date('2026-11-30T13:30:00+01:00'),
    until: new Date('2026-12-01T09:00:00+01:00'),
    sources: [{ src: '/film/teaser.mp4', type: 'video/mp4' }],
    poster: '/film/teaser.jpg'
};

// le jour du teaser (pas de jeu du jour ce jour-là : la tuile des jeux l'annonce dès minuit)
export const TEASER_DAY = new Date('2026-11-30T00:00:00+01:00');

const LATER = '30years:teaser:plus-tard';
const LATER_MS = 3 * 3600000;

export function teaserWindow(now) {
    return now >= TEASER.from && now < TEASER.until;
}

// À montrer : dans sa fenêtre, pas encore vu, et pas reporté il y a moins de 3 h
export function teaserDue(now, seen) {
    if (!teaserWindow(now) || seen) return false;
    try {
        const t = Number(window.localStorage.getItem(LATER) || 0);
        return !t || Date.now() - t > LATER_MS;
    } catch {
        return true;
    }
}

const SEEN = '30years:teaser:vu';
export function teaserSeen() {
    try {
        return window.localStorage.getItem(SEEN) === '1';
    } catch {
        return false;
    }
}
export function markTeaserSeen() {
    try {
        window.localStorage.setItem(SEEN, '1');
    } catch {
        /* stockage indisponible */
    }
}

export function teaserLater() {
    try {
        window.localStorage.setItem(LATER, String(Date.now()));
    } catch {
        /* stockage indisponible : l'annonce reviendra au prochain chargement */
    }
}
