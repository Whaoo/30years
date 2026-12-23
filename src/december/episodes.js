import { DOORS, FINAL_DAY, FINAL_DOOR, day } from './calendar';
import { loadQuest } from './quest';

// Les épisodes en vidéo : public/film/episodes/epNN.mp4, avec leur affiche epNN.jpg.
// Une vidéo prête ? Déposer le fichier (H.264 720p, environ 2 Mb/s, moins de 12 Mo, -movflags +faststart)
// et ajouter ici sa durée. Sans vidéo, l'épisode se joue comme avant, en direct dans l'archipel 3D (EpisodePlayer).
// L'épisode 1 recevra une nouvelle musique : il suffira de remplacer ep01.mp4 (même nom).
// (durées lues dans les fichiers : 85,0 s ; 50,0 s ; 45,0 s ; 49,0 s ; 45,5 s ; 44,5 s ; 44,5 s ; 44,5 s)
const VIDEOS = { 1: '1 min 25', 2: '50 s', 3: '45 s', 4: '49 s', 5: '46 s', 6: '45 s', 7: '45 s', 8: '45 s', 9: '48 s', 10: '47 s', 11: '47 s', 12: '47 s', 13: '47 s', 14: '47 s', 15: '47 s', 16: '47 s', 17: '47 s', 18: '47 s', 19: '2 min 37' };

export const FINAL_EP = DOORS.length + 1; // 19 : le film final du 25
const nn = (n) => String(n).padStart(2, '0');

export const hasVideo = (n) => !!VIDEOS[n];
export const episodePoster = (n) => `/film/episodes/ep${nn(n)}.jpg`;
// durée affichée : celle de la vidéo, sinon celle de l'épisode en 3D
export const episodeLength = (n) => VIDEOS[n] || (n === 1 ? '1 min 20' : n === FINAL_EP ? '35 s' : '20 s');
export const episodeTitle = (n) => (n === FINAL_EP ? 'L’Étoile sur le sapin' : DOORS[n - 1]?.title || '');
// sortie de l'épisode : 9 h (heure de Paris) le jour de sa porte, le 25 pour le film final ; on peut le revoir ensuite sans limite
export const episodeDate = (n) => (n === FINAL_EP ? FINAL_DAY : day(DOORS[n - 1].d));
// Le film final se débloque dès la victoire de la porte 24 (demande du commanditaire, 21/12) ; pour les autres, le 25 à 9 h.
// Victoire = une partie finie de la porte 24 depuis son ouverture (`done`, posé par recordTry) ; « La nuit du Golem » va toujours au bout.
export function finalEarly(now, q = loadQuest()) {
    const w = q.done[FINAL_DOOR.game], test = typeof __TEST_MODE__ !== 'undefined' && __TEST_MODE__;
    return now >= day(FINAL_DOOR.d) && now < FINAL_DAY && !!w && (test || w.at >= +day(FINAL_DOOR.d));
}
// « La nuit du Golem » déjà finie depuis l'ouverture de sa porte, quel que soit le jour
export function golemFini(q = loadQuest()) {
    const w = q.done[FINAL_DOOR.game], test = typeof __TEST_MODE__ !== 'undefined' && __TEST_MODE__;
    return !!w && (test || w.at >= +day(FINAL_DOOR.d));
}
// Le film final en avant-première, sans avoir joué (demande du commanditaire, 23/12) : dès l'ouverture de la porte 24, par un bouton de l'accueil
export const finalSansJouer = (now, q = loadQuest()) => now >= day(FINAL_DOOR.d) && now < FINAL_DAY && !golemFini(q);
export const episodeOut = (n, now) => n >= 1 && n <= FINAL_EP && (now >= episodeDate(n) || (n === FINAL_EP && finalEarly(now)));
// l'affiche d'un épisode déjà sorti ; avant l'heure, celle du dernier sorti (en production, le serveur garde les autres : classement/verrou.js)
export function posterAt(n, now) {
    let k = n;
    while (k > 1 && !episodeOut(k, now)) k--;
    return episodePoster(k);
}

// identifiant du film d'un épisode pour le mode cinéma (FilmPlayer) : 'ep01'…
export const episodeFilmId = (n) => `ep${nn(n)}`;
export function episodeFilm(n) {
    if (!VIDEOS[n]) return null;
    return {
        id: episodeFilmId(n),
        ep: n,
        title: episodeTitle(n),
        length: VIDEOS[n],
        sources: [{ src: `/film/episodes/${episodeFilmId(n)}.mp4`, type: 'video/mp4' }],
        poster: episodePoster(n),
        final: n === FINAL_EP // le film final : « Joyeux Noël à toute l’équipe ! » et « Fermer » à la fin, pas de jeu
    };
}
export function filmEpisode(id) {
    const m = /^ep(\d{2})$/.exec(String(id || ''));
    return m ? episodeFilm(Number(m[1])) : null;
}

// Tous les épisodes, dans l'ordre : { n, title, date, out, video }
export function allEpisodes(now) {
    return Array.from({ length: FINAL_EP }, (_, i) => {
        const n = i + 1;
        return { n, title: episodeTitle(n), date: episodeDate(n), out: episodeOut(n, now), video: hasVideo(n) };
    });
}
