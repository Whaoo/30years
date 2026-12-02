// « À la queue leu leu » : le barème et les profils du robot de test (partagés par le jeu et tools/mings/calibrer.mjs).
//
// Score = 40 par manchot arrivé à l'arche
//       + 150 par grotte dont l'objectif est atteint, + 100 si tous sont arrivés
//       + 20 par rôle économisé (rôles restants, grottes réussies seulement)
//       + 150 par grotte réussie du premier coup
//       + 4 par seconde de « temps de marche » sous 6 min (temps des manchots, essais ratés compris ; ni la pause, ni l'accéléré n'y changent rien)
import { hash32, makeRng } from '../../december/seed.js';

export const PTS = { saved: 40, goal: 150, full: 100, role: 20, first: 150, perSec: 4, budget: 360 };

// Mentions, calées avec le robot sur 31 jours (node tools/mings/calibrer.mjs)
export const GRADES = { S: 5700, A: 5000, B: 4100 };

// points d'une grotte (le meilleur essai) ; first : réussie au premier essai
export function levelPts(r, first) {
    if (!r) return 0;
    let p = r.saved * PTS.saved;
    if (r.ok) p += PTS.goal + (r.full ? PTS.full : 0) + r.rolesLeft * PTS.role + (first ? PTS.first : 0);
    return p;
}

// recs : meilleur essai de chaque grotte { saved, n, need, ok, full, rolesLeft } ; firstOk : réussie au premier essai ; sec : temps de marche total
export function scoreParts(recs, firstOk, sec) {
    let saved = 0;
    let total = 0;
    let goals = 0;
    let fulls = 0;
    let rolesLeft = 0;
    let firsts = 0;
    recs.forEach((r, i) => {
        if (!r) return;
        saved += r.saved;
        total += r.n;
        if (r.ok) {
            goals++;
            if (r.full) fulls++;
            rolesLeft += r.rolesLeft;
            if (firstOk[i]) firsts++;
        }
    });
    const time = Math.max(0, Math.round(PTS.budget - sec)) * PTS.perSec;
    const parts = { saved: saved * PTS.saved, goals: goals * PTS.goal + fulls * PTS.full, roles: rolesLeft * PTS.role, firsts: firsts * PTS.first, time };
    const score = parts.saved + parts.goals + parts.roles + parts.firsts + parts.time;
    return { score, parts, saved, total, goals, fulls, rolesLeft, firsts, sec };
}

// Profils du robot (temps en secondes réelles) :
//   card : lecture de la carte avant la grotte ; look : coup d'œil au début (en pause) ; act : réflexion avant chaque ordre (en pause) ;
//   fast : vitesse une fois tous les ordres donnés ; end : écran de fin de grotte ;
//   botch : nombre de grottes (les dernières) ratées au premier essai ; lose : [manchots perdus, nombre de grottes] ;
//   waste : [rôles gaspillés, nombre de grottes]
export const PROFILES = {
    expert: { card: 3, look: 3, act: 0.6, fast: 4, end: 1.5, botch: 0, lose: [0, 0], waste: [0, 0] },
    bon: { card: 5, look: 6, act: 1.5, fast: 2, end: 2.5, botch: 1, lose: [1, 2], waste: [1, 2] },
    moyen: { card: 8, look: 10, act: 2.5, fast: 2, end: 3, botch: 2, lose: [2, 3], waste: [1, 4] },
    debutant: { card: 10, look: 14, act: 3.5, fast: 1, end: 3, botch: 3, lose: [2, 5], waste: [2, 5] }
};

// Ce que le robot rate, pour une journée et un profil : grottes ratées au premier essai (les dernières),
// manchots perdus (la cloche sonne quand il n'en reste que ce nombre) et rôles gaspillés, tirés par la date
export function botPlan(P, day, nl = 6, name = '') {
    const rng = makeRng(hash32(`${day}|${name}|robot`));
    const pickLevels = (k) => rng.shuffle([...Array(nl).keys()]).slice(0, k);
    const lose = Array(nl).fill(0);
    pickLevels(P.lose[1]).forEach((i) => {
        lose[i] = P.lose[0];
    });
    const waste = Array(nl).fill(0);
    pickLevels(P.waste[1]).forEach((i) => {
        waste[i] = P.waste[0];
    });
    const botch = Array.from({ length: nl }, (_, i) => i >= nl - P.botch);
    return { lose, waste, botch };
}
