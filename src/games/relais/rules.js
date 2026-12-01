import { hash32, makeRng } from '../../december/seed.js';

// « Relais Express », grand jeu de décembre : les règles et le scénario du jour (sans dessin, utilisables par Node).
// Le relais colis du port de l'Archipel du Tri, la veille du Réveillon : la Grande Trieuse s'est emballée,
// la Cheffe Mouette confie le comptoir à Flocon. On sort des objets du sac postal (1 ⚡), on fusionne deux objets
// identiques pour obtenir le niveau suivant, on sert l'objet demandé au client.
// Quatre services (9 h, 12 h, 15 h, 18 h) qui ajoutent chacun des mécaniques ; entre deux services, un renfort à choisir.

export const ID = 'relais';
export const SEED_VERSION = 2;

export const COLS = 7;
export const ROWS = 5; // la 5e rangée de l'établi s'ouvre avec le renfort « Rallonge »
export const ROWS_START = 4;
export const MAX_LV = 5;

// Les quatre chaînes d'objets (la 4e, l'électro, arrive au service de midi)
export const FAMS = ['toy', 'sweet', 'deco', 'elec'];
export const FAM_LABEL = { toy: 'Jouets', sweet: 'Douceurs', deco: 'Déco', elec: 'Électro' };
export const NAMES = {
    toy: ['Bille', 'Toupie', 'Ourson', 'Robot', 'Train électrique'],
    sweet: ['Sucre', 'Bonbon', 'Sucre d’orge', 'Chocolats', 'Bûche de Noël'],
    deco: ['Pomme de pin', 'Boule', 'Guirlande', 'Étoile', 'Sapin décoré'],
    elec: ['Pile', 'Radio', 'Minitel', 'Téléphone', 'Smartphone']
};
export const itemName = (fam, lv) => NAMES[fam][lv - 1];

// Valeur d'un objet servi (pièces) et son coût en énergie (objets de niveau 1 à sortir du sac)
export const VALUE = [0, 10, 25, 60, 140, 320];
export const cost = (lv) => 1 << (lv - 1);

// Objets spéciaux (le sac en donne à partir du service de 15 h ; le Maire laisse un ruban)
export const SPECIALS = {
    ruban: { name: 'Ruban doré', help: 'pose-le sur un objet : il monte d’un niveau' },
    ciseaux: { name: 'Ciseaux', help: 'pose-les sur un objet : deux objets du niveau d’en dessous' },
    thermos: { name: 'Thermos', help: 'touche-le : +8 ⚡' },
    sablier: { name: 'Sablier', help: 'touche-le : 10 s sans que les clients s’impatientent' }
};

// Réglages de l'énergie
export const ENERGY = { start: 15, max: 20, every: 2.3, refund: 1, thermos: 8, pause: 6 };

// Les quatre services. dur : durée (s) ; last : la « dernière levée » (fin du dernier service, commandes × 1,5)
export const SERVICES = [
    {
        id: 'ouverture', name: 'L’ouverture', clock: '9 h', dur: 60, patience: 1,
        news: [
            ['bag', 'Touche le sac postal : un objet pour 1 ⚡ (l’énergie revient toute seule).'],
            ['merge', 'Glisse un objet sur son jumeau : ils fusionnent en l’objet suivant.'],
            ['serve', 'Glisse l’objet demandé sur le client. Servi vite : pourboire.']
        ]
    },
    {
        id: 'midi', name: 'Le courrier de midi', clock: '12 h', dur: 70, patience: 0.95,
        news: [
            ['elec', 'Une 4e chaîne arrive : l’électro (pile, radio, minitel…).'],
            ['carton', 'Colis groupés : deux objets par client, payés 25 % de plus.'],
            ['presse', 'Clients pressés (chrono) : moins patients, payent × 1,5.']
        ]
    },
    {
        id: 'tempete', name: 'La tempête', clock: '15 h', dur: 70, patience: 0.9,
        news: [
            ['ice', 'Des cases gèlent : fusionne juste à côté pour casser la glace.'],
            ['vip', 'Monsieur le Maire (VIP) : paye double et laisse un ruban doré.'],
            ['panier', 'La liste de Mamie : de gros objets sans attente, 4 livrés = un panier.']
        ]
    },
    {
        id: 'rush', name: 'Le rush du réveillon', clock: '18 h', dur: 75, patience: 0.85, last: 20,
        news: [
            ['triple', 'Colis de trois objets, et les clients arrivent plus vite.'],
            ['last', 'Dernière levée : les 20 dernières secondes, tout est payé × 1,5.'],
            ['panier', 'La liste de Mamie continue : chaque panier de 4 objets, + 150.']
        ]
    }
];

// Imprévus du jour (un par service à partir de midi), annoncés par la Cheffe Mouette 5 s avant
export const EVENTS = {
    surprise: { name: 'Livraison surprise', line: 'La Trieuse a lâché trois colis égarés sur l’établi : fusionne à côté pour les ouvrir !' },
    chocolat: { name: 'Chocolat chaud', line: 'Mamie passe avec du chocolat chaud : +6 ⚡ et les clients se détendent.' },
    pointe: { name: 'Heure de pointe', line: 'Heure de pointe : trois clients de plus arrivent d’un coup !' },
    inspection: { name: 'Inspection', line: 'La Cheffe Mouette inspecte le comptoir : 20 s où chaque commande vaut × 1,5.' },
    perce: { name: 'Sac percé', line: 'Le sac postal est percé : 15 s où il donne deux objets pour 1 ⚡.' },
    froid: { name: 'Coup de froid', line: 'Coup de froid : trois cases de l’établi gèlent.' }
};
export const EVENT_WARN = 5;

// Renforts proposés entre deux services (deux au choix, tirés du jour)
export const BOOSTS = {
    grandsac: { name: 'Grand sac', l1: 'Énergie max + 10', l2: 'et + 10 ⚡ tout de suite' },
    bouilloire: { name: 'Bouilloire', l1: 'L’énergie revient', l2: '40 % plus vite' },
    consigne: { name: 'Consigne', l1: '3 casiers à côté', l2: 'de l’établi, pour ranger' },
    rallonge: { name: 'Rallonge d’établi', l1: 'Une rangée de plus :', l2: '7 cases en plus' },
    rubans: { name: 'Rubans dorés', l1: 'Deux rubans sur l’établi :', l2: 'un objet monte d’un niveau' },
    sonnette: { name: 'Sonnette', l1: 'Les clients patientent', l2: '20 % plus longtemps' },
    tri: { name: 'Tri sélectif', l1: 'Le sac donne plus souvent', l2: 'ce que les clients veulent' },
    recyclerie: { name: 'Recyclerie', l1: 'La poubelle rend presque', l2: 'toute l’énergie (− 1 ⚡)' }
};

// Paiement d'une commande
export const PAY = {
    presse: 1.5,
    vip: 2,
    carton: 0.25, // par objet en plus dans le colis
    inspection: 1.5,
    last: 1.5,
    tipHigh: 0.3, // servi avec plus de la moitié de sa patience
    tipLow: 0.1, // avec plus du quart
    serie: 4, // par client d'affilée (jusqu'à 10)
    serieMax: 10,
    panierItem: 1.5, // un objet de la liste de Mamie vaut 1,5 × sa valeur
    panierFull: 150, // tous les 4 objets livrés : un panier complet
    avis: 0.06 // multiplicateur final : 1 + 0,06 par étoile d'avis
};

// Patience d'un client (secondes)
export function patienceFor(order, svc, type) {
    let p = 16 + order.reduce((a, o) => a + 4 + 4 * cost(o.lv), 0);
    p *= SERVICES[svc].patience;
    if (type === 'presse') p *= 0.62;
    if (type === 'vip') p *= 0.92;
    return p;
}

// Mentions de l'écran de fin
export const GRADES = { S: 9500, A: 7000, B: 4500 };

// ---------------------------------------------------------------- le scénario du jour
// Même graine pour tout le monde le même jour : les clients (heure d'arrivée, commande, type), les imprévus,
// les renforts proposés, les cases qui gèlent et la liste de Mamie.
export function makePlan(day) {
    const rng = makeRng(hash32(`${day}|${ID}|v${SEED_VERSION}|plan`));
    const lvPick = (table) => {
        const r = rng.next();
        let acc = 0;
        for (const [lv, p] of table) {
            acc += p;
            if (r < acc) return lv;
        }
        return table[table.length - 1][0];
    };
    // imprévus : un par service à partir de midi (le coup de froid seulement à la tempête ou au rush)
    const pool = rng.shuffle(['surprise', 'chocolat', 'pointe', 'inspection', 'perce']);
    const ev2 = pool[0];
    const ev3 = rng.chance(0.45) ? 'froid' : pool[1];
    // le rush est déjà chargé : pas d'heure de pointe en plus
    const rest4 = pool.filter((id) => id !== ev2 && id !== ev3 && id !== 'pointe');
    const ev4 = ev3 !== 'froid' && rng.chance(0.4) ? 'froid' : rest4[0];
    const events = [null, { id: ev2, t: rng.range(26, 36) }, { id: ev3, t: rng.range(24, 36) }, { id: ev4, t: rng.range(20, 34) }];

    const services = SERVICES.map((S, k) => {
        const fams = k === 0 ? rng.shuffle(FAMS.slice(0, 3)) : FAMS;
        const spec = [
            { n: 9, gap: [4.6, 6.4], doubles: 0, triples: 0, presse: 0, vip: 0 },
            { n: 10, gap: [4.8, 6.4], doubles: 4, triples: 0, presse: 3, vip: 0 },
            { n: 10, gap: [4.8, 6.6], doubles: 3, triples: 0, presse: 2, vip: 1 },
            { n: 11, gap: [4.2, 5.6], doubles: 3, triples: 2, presse: 3, vip: 2 }
        ][k];
        // la forme de chaque commande : 1, 2 ou 3 objets ; les types (pressé, VIP) tombent sur des commandes simples ou doubles
        const shapes = rng.shuffle([
            ...Array(spec.doubles).fill(2),
            ...Array(spec.triples).fill(3),
            ...Array(spec.n - spec.doubles - spec.triples).fill(1)
        ]);
        // les deux premiers clients du matin : commandes faciles
        if (k === 0) shapes.splice(0, 2, 1, 1);
        const types = shapes.map(() => 'normal');
        const idx = rng.shuffle(shapes.map((_, i) => i).filter((i) => (k === 0 ? i >= 2 : i >= 1)));
        let vip = spec.vip;
        let presse = spec.presse;
        for (const i of idx) {
            if (vip > 0 && shapes[i] <= 2 && i >= 3) {
                types[i] = 'vip';
                vip -= 1;
            } else if (presse > 0 && shapes[i] === 1) {
                types[i] = 'presse';
                presse -= 1;
            }
        }
        const clients = shapes.map((n, i) => {
            const type = types[i];
            const order = [];
            for (let j = 0; j < n; j++) {
                let lv;
                if (k === 0) lv = i < 2 ? 2 : lvPick([[2, 0.5], [3, 0.5]]);
                else if (type === 'vip') lv = n === 1 ? 4 : k === 3 ? 3 : lvPick([[3, 0.7], [4, 0.3]]);
                else if (n === 3) lv = lvPick([[2, 0.6], [3, 0.4]]);
                else if (n === 2) lv = lvPick([[2, 0.45], [3, 0.55]]);
                else if (type === 'presse') lv = lvPick([[2, 0.5], [3, 0.5]]);
                else lv = lvPick(k === 1 ? [[2, 0.3], [3, 0.5], [4, 0.2]] : k === 2 ? [[2, 0.25], [3, 0.5], [4, 0.25]] : [[2, 0.4], [3, 0.45], [4, 0.15]]);
                let fam = rng.pick(fams);
                // midi : l'électro arrive, on la voit vite
                if (k === 1 && (i === 1 || i === 2) && j === 0) fam = 'elec';
                order.push({ fam, lv });
            }
            order.sort((a, b) => a.lv - b.lv);
            return { order, type, look: rng.int(0, 99) };
        });
        // heures d'arrivée : des écarts tirés, ramenés pour que le dernier arrive au plus tard 12 s avant la fin
        let t = k === 0 ? 1 : 1.5;
        const times = clients.map(() => {
            const at = t;
            t += rng.range(spec.gap[0], spec.gap[1]);
            return at;
        });
        const lastAt = S.dur - 12;
        const span = times[times.length - 1] - times[0];
        const room = lastAt - times[0];
        if (span > room) times.forEach((at, i) => (times[i] = times[0] + ((at - times[0]) * room) / span));
        clients.forEach((c, i) => (c.at = times[i]));
        // heure de pointe : trois clients de plus d'un coup
        const ev = events[k];
        if (ev && ev.id === 'pointe') {
            for (let j = 0; j < 3; j++) {
                clients.push({ order: [{ fam: rng.pick(fams), lv: lvPick([[2, 0.6], [3, 0.4]]) }], type: 'normal', look: rng.int(0, 99), at: ev.t + j * 0.4 });
            }
            clients.sort((a, b) => a.at - b.at);
        }
        clients.forEach((c) => (c.patience = patienceFor(c.order, k, c.type)));
        return { fams, clients };
    });

    // cases qui gèlent à la tempête (rangées 0 à 4) et réserve de cases pour le coup de froid
    const cells = rng.shuffle(Array.from({ length: COLS * ROWS_START }, (_, i) => i));
    const ice = cells.slice(0, 5);
    // renforts : trois paires
    const boosts = rng.shuffle(Object.keys(BOOSTS));
    const offers = [boosts.slice(0, 2), boosts.slice(2, 4), boosts.slice(4, 6)];
    // la liste de Mamie pour le réveillon (à partir de 15 h) : deux objets en vue, le suivant arrive dès qu'on en livre un
    const mamie = [];
    for (let i = 0; i < 48; i++) {
        let o;
        do o = { fam: rng.pick(FAMS), lv: lvPick([[3, 0.5], [4, 0.4], [5, 0.1]]) };
        while (mamie.length && (mamie[mamie.length - 1].fam === o.fam || (o.lv === 5 && mamie[mamie.length - 1].lv === 5)));
        mamie.push(o);
    }
    // départ : deux jouets identiques (pour apprendre à fusionner) et une douceur
    const start = [{ fam: services[0].fams[0], lv: 1 }, { fam: services[0].fams[0], lv: 1 }, { fam: services[0].fams[1], lv: 1 }];
    return { day, services, events, ice, offers, mamie, start };
}
