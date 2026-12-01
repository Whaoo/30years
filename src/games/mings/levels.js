// « À la queue leu leu » : les niveaux, dessinés à la main, et la partie du jour.
// Six étapes (SLOTS), du tutoriel au difficile ; chacune apporte une mécanique. Pour chaque étape, un ou deux
// niveaux dessinés (DESIGNS) ; la graine du jour choisit le niveau, le sens (miroir), le nombre de manchots et
// les rôles en plus de ce qu'il faut. Chaque niveau a sa solution (solutions.js), vérifiée pour toutes ces variantes
// par node tools/mings/verifier.mjs.
//
// Coordonnées en pixels du monde (x à droite, y en bas), hauteur 160. Formes : voir buildLevel (engine.js).
import { dailyRng } from '../../december/seed.js';
import { ROLES } from './engine.js';

export const SEED_VERSION = 1;

// rôles : [minimum, maximum] (le minimum suffit à la solution ; la graine ajoute 0 à max − min)
export const DESIGNS = {
    // -------------------------------------------------------------- 1. Premiers pas : la Pelle
    'pas-a': {
        slot: 0,
        name: 'Premiers pas',
        w: 320,
        h: 160,
        shapes: [
            ['rect', 'rock', 0, 0, 320, 8],
            ['rect', 'rock', 0, 148, 320, 12],
            ['rect', 'snow', 0, 120, 320, 28],
            ['rect', 'rock', 30, 26, 10, 62],
            ['rect', 'rock', 210, 26, 10, 62],
            ['rect', 'snow', 40, 74, 170, 14],
            ['ell', 'snow', 270, 122, 30, 6]
        ],
        spawn: [80, 30],
        dir: 1,
        exit: [292, 119],
        n: 8,
        ns: [8, 10],
        need: 0.75,
        rate: 24,
        limit: 120,
        roles: { pelle: [1, 3] }
    },
    'pas-b': {
        slot: 0,
        name: 'Les deux planchers',
        w: 320,
        h: 160,
        shapes: [
            ['rect', 'rock', 0, 0, 320, 8],
            ['rect', 'rock', 0, 148, 320, 12],
            ['rect', 'snow', 0, 128, 320, 20],
            ['rect', 'rock', 40, 20, 10, 52],
            ['rect', 'rock', 180, 20, 10, 52],
            ['rect', 'snow', 50, 60, 130, 12],
            ['rect', 'rock', 90, 74, 10, 34],
            ['rect', 'rock', 250, 74, 10, 34],
            ['rect', 'snow', 100, 96, 150, 12]
        ],
        spawn: [110, 24],
        dir: 1,
        exit: [290, 127],
        n: 8,
        ns: [8, 10],
        need: 0.75,
        rate: 24,
        limit: 120,
        roles: { pelle: [2, 3] }
    },
    // -------------------------------------------------------------- 2. Le chenal : l'Escalier et le Halte !
    'chenal-a': {
        slot: 1,
        name: 'Le chenal',
        w: 352,
        h: 160,
        shapes: [
            ['rect', 'rock', 0, 0, 352, 8],
            ['rect', 'rock', 0, 150, 352, 10],
            ['rect', 'snow', 0, 100, 150, 50],
            ['rect', 'water', 150, 112, 24, 38],
            ['rect', 'snow', 174, 100, 178, 50],
            ['rect', 'rock', 0, 30, 12, 70],
            ['rect', 'rock', 340, 30, 12, 70]
        ],
        spawn: [60, 60],
        dir: 1,
        exit: [300, 99],
        n: 10,
        ns: [10, 12],
        need: 0.8,
        rate: 24,
        limit: 150,
        roles: { halte: [1, 2], escalier: [1, 3] }
    },
    'chenal-b': {
        slot: 1,
        name: 'Le grand chenal',
        w: 384,
        h: 160,
        shapes: [
            ['rect', 'rock', 0, 0, 384, 8],
            ['rect', 'rock', 0, 150, 384, 10],
            ['rect', 'snow', 0, 100, 140, 50],
            ['rect', 'water', 140, 114, 42, 36],
            ['rect', 'snow', 182, 100, 202, 50],
            ['rect', 'rock', 0, 30, 12, 70],
            ['rect', 'rock', 372, 30, 12, 70]
        ],
        spawn: [56, 60],
        dir: 1,
        exit: [330, 99],
        n: 10,
        ns: [10, 12],
        need: 0.8,
        rate: 24,
        limit: 150,
        roles: { halte: [1, 2], escalier: [2, 3] }
    },
    // -------------------------------------------------------------- 3. La roche : Pioche et Toboggan
    'roche-a': {
        slot: 2,
        name: 'Le mur de neige',
        w: 384,
        h: 160,
        shapes: [
            ['rect', 'rock', 0, 0, 384, 10],
            ['rect', 'rock', 0, 90, 200, 70],
            ['rect', 'snow', 120, 30, 24, 60],
            ['rect', 'rock', 120, 10, 24, 20],
            ['rect', 'snow', 200, 90, 60, 60],
            ['rect', 'rock', 200, 150, 184, 10],
            ['rect', 'rock', 372, 40, 12, 110]
        ],
        spawn: [50, 50],
        dir: 1,
        exit: [340, 149],
        n: 10,
        ns: [10, 12],
        need: 0.8,
        rate: 24,
        limit: 150,
        roles: { pioche: [1, 2], toboggan: [1, 2], halte: [0, 1], pelle: [0, 1] }
    },
    'roche-b': {
        slot: 2,
        name: 'Sous le rocher',
        w: 352,
        h: 160,
        shapes: [
            ['rect', 'rock', 0, 0, 352, 10],
            ['rect', 'rock', 0, 80, 352, 80],
            ['rect', 'snow', 0, 60, 200, 20],
            ['rect', 'snow', 150, 80, 120, 60],
            ['rect', 'rock', 200, 10, 152, 70],
            ['rect', 'air', 270, 40, 82, 100],
            ['rect', 'rock', 0, 10, 56, 50]
        ],
        spawn: [96, 24],
        dir: 1,
        exit: [322, 139],
        n: 10,
        ns: [10, 12],
        need: 0.8,
        rate: 24,
        limit: 150,
        roles: { toboggan: [1, 2], pioche: [1, 2], pelle: [0, 1], halte: [0, 1] }
    },
    // -------------------------------------------------------------- 4. La glace fine : le Planeur
    'fine-a': {
        slot: 3,
        name: 'La glace fine',
        w: 384,
        h: 160,
        shapes: [
            ['rect', 'rock', 0, 0, 384, 10],
            ['rect', 'rock', 0, 60, 170, 12],
            ['thin', 170, 60, 30, 3],
            ['rect', 'rock', 200, 60, 184, 12],
            ['rect', 'rock', 250, 10, 12, 50],
            ['rect', 'rock', 0, 116, 384, 44],
            ['rect', 'rock', 0, 72, 40, 44],
            ['rect', 'rock', 344, 72, 40, 44]
        ],
        spawn: [60, 24],
        dir: 1,
        exit: [310, 115],
        n: 10,
        ns: [10, 12],
        need: 0.8,
        rate: 24,
        limit: 160,
        roles: { planeur: [1, 2], halte: [1, 2], escalier: [1, 2], pelle: [0, 1] }
    },
    'fine-b': {
        slot: 3,
        name: 'La crevasse',
        w: 352,
        h: 160,
        shapes: [
            ['rect', 'rock', 0, 0, 352, 10],
            ['rect', 'rock', 0, 50, 200, 12],
            ['thin', 200, 50, 30, 3],
            ['rect', 'rock', 230, 50, 122, 12],
            ['rect', 'rock', 0, 10, 140, 40],
            ['rect', 'rock', 340, 10, 12, 40],
            ['rect', 'rock', 0, 106, 352, 54],
            ['rect', 'rock', 0, 62, 140, 44],
            ['rect', 'rock', 340, 62, 12, 44]
        ],
        spawn: [296, 16],
        dir: -1,
        exit: [318, 105],
        n: 10,
        ns: [10, 12],
        need: 0.8,
        rate: 24,
        limit: 160,
        roles: { planeur: [1, 2], halte: [1, 2], escalier: [1, 2], pelle: [0, 1] }
    },
    // -------------------------------------------------------------- 5. Sens unique : les Crampons
    'sens-a': {
        slot: 4,
        name: 'La glace striée',
        w: 352,
        h: 160,
        shapes: [
            ['rect', 'rock', 0, 0, 352, 10],
            ['rect', 'rock', 0, 120, 352, 40],
            ['rect', 'air', 196, 132, 100, 18],
            ['rect', 'snow', 196, 120, 76, 12],
            ['rect', 'oneL', 170, 80, 26, 40],
            ['rect', 'rock', 0, 10, 50, 110],
            ['rect', 'rock', 50, 98, 12, 5],
            ['rect', 'rock', 272, 10, 80, 110],
            ['rect', 'rock', 260, 98, 12, 5]
        ],
        spawn: [104, 80],
        dir: 1,
        exit: [280, 149],
        n: 10,
        ns: [10, 12],
        need: 0.8,
        rate: 24,
        limit: 170,
        roles: { crampons: [1, 2], pioche: [1, 2], pelle: [1, 2], escalier: [0, 1], halte: [0, 1] }
    },
    'sens-b': {
        slot: 4,
        name: 'Le mur à flèches',
        w: 352,
        h: 160,
        shapes: [
            ['rect', 'rock', 0, 0, 352, 10],
            ['rect', 'rock', 0, 112, 352, 48],
            ['rect', 'rock', 0, 10, 40, 102],
            ['rect', 'rock', 40, 90, 12, 5],
            ['rect', 'oneL', 160, 70, 30, 42],
            ['rect', 'snow', 190, 112, 110, 26],
            ['rect', 'air', 190, 138, 140, 12],
            ['rect', 'rock', 300, 10, 52, 102],
            ['rect', 'rock', 288, 90, 12, 5]
        ],
        spawn: [96, 70],
        dir: 1,
        exit: [312, 149],
        n: 10,
        ns: [10, 12],
        need: 0.8,
        rate: 24,
        limit: 170,
        roles: { crampons: [1, 2], pioche: [1, 2], toboggan: [1, 2], escalier: [0, 1], halte: [0, 1] }
    },
    // -------------------------------------------------------------- 6. Le cœur de la grotte : les tapis roulants, et tout le reste
    'coeur-a': {
        slot: 5,
        name: 'Le cœur de la grotte',
        w: 448,
        h: 160,
        shapes: [
            ['rect', 'rock', 0, 0, 448, 10],
            ['rect', 'rock', 0, 60, 260, 100],
            ['belt', 'L', 98, 60, 21, 8],
            ['rect', 'snow', 180, 20, 24, 40],
            ['rect', 'rock', 180, 10, 24, 10],
            ['rect', 'snow', 260, 60, 60, 70],
            ['rect', 'rock', 260, 130, 188, 30],
            ['rect', 'rock', 436, 30, 12, 100]
        ],
        spawn: [44, 24],
        dir: 1,
        exit: [412, 129],
        n: 12,
        ns: [12, 14],
        need: 0.8,
        rate: 22,
        limit: 200,
        roles: { halte: [1, 2], escalier: [1, 2], pioche: [1, 2], toboggan: [1, 2], pelle: [0, 1], crampons: [0, 1], planeur: [0, 1] }
    },
    'coeur-b': {
        slot: 5,
        name: 'Le tapis du fond',
        w: 448,
        h: 160,
        shapes: [
            ['rect', 'rock', 0, 0, 448, 10],
            ['rect', 'rock', 0, 50, 160, 110],
            ['belt', 'R', 80, 50, 80, 8],
            ['rect', 'snow', 160, 50, 60, 80],
            ['rect', 'rock', 160, 130, 288, 30],
            ['rect', 'water', 270, 138, 22, 22],
            ['rect', 'air', 270, 130, 22, 8],
            ['rect', 'rock', 0, 10, 12, 40],
            ['rect', 'rock', 436, 60, 12, 70]
        ],
        spawn: [44, 16],
        dir: 1,
        exit: [404, 129],
        n: 12,
        ns: [12, 14],
        need: 0.8,
        rate: 22,
        limit: 200,
        roles: { toboggan: [1, 2], escalier: [1, 2], halte: [1, 2], pioche: [0, 1], pelle: [0, 1], crampons: [0, 1], planeur: [0, 1] }
    }
};

// Les six étapes : ce que chacune apprend (carte avant le niveau)
export const SLOTS = [
    { designs: ['pas-a', 'pas-b'], roles: ['pelle'] },
    { designs: ['chenal-a', 'chenal-b'], roles: ['escalier', 'halte'] },
    { designs: ['roche-a', 'roche-b'], roles: ['pioche', 'toboggan'] },
    { designs: ['fine-a', 'fine-b'], roles: ['planeur'] },
    { designs: ['sens-a', 'sens-b'], roles: ['crampons'] },
    { designs: ['coeur-a', 'coeur-b'], roles: [] }
];

// La partie du jour
export function makePlan(now = new Date()) {
    const { day, rng } = dailyRng('mings', now, SEED_VERSION);
    const levels = SLOTS.map((slot, k) => {
        const id = rng.pick(slot.designs);
        const def = DESIGNS[id];
        const mirror = rng.chance(0.5);
        const n = rng.pick(def.ns || [def.n]);
        const roles = {};
        ROLES.forEach((r) => {
            const [a, b] = def.roles[r] || [0, 0];
            roles[r] = rng.int(a, b);
        });
        return { slot: k, id, mirror, n, roles, need: Math.ceil(n * def.need - 1e-9) };
    });
    return { day, levels };
}


