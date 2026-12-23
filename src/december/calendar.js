// Décembre 2026 : la source de vérité du calendrier de l'Avent « Les éclats de l'Étoile ».
// Une porte par jour ouvré, du 1er au 24 (18 portes, rien le week-end), puis le film final le 25.
// Chaque porte ouvre à 9 h (heure de Paris) : un épisode de l'histoire (joué en direct dans l'archipel 3D,
// public/jeux/archipel.html) et UN jeu. Finir une partie rend les éclats de la porte : 24 éclats en tout
// (un par jour de l'Avent : la porte du lundi rapporte aussi les deux éclats tombés pendant le week-end).
// Essais officiels : 2 pour les grands jeux et les missions (3 à 6 min), 4 pour les autres. Le score officiel
// est le meilleur de ces premiers essais, même joués en rattrapage ; ensuite on rejoue à volonté pour les records.
// Tout reste jouable jusqu'au 8 janvier inclus. Les jeux de novembre vivent à part (Historique), hors classement de la quête.
export const YEAR = 2026;

// 9 h, heure de Paris (décembre : UTC+1)
const p2 = (n) => String(n).padStart(2, '0');
export const day = (d, h = 9, m = 0) => new Date(`${YEAR}-12-${p2(d)}T${p2(h)}:${p2(m)}:00+01:00`);

// island : l'île de l'archipel où tombent les éclats de la porte (scène de l'épisode et repère sur la carte)
// game : identifiant du jeu (src/games/index.js) ; tries : essais officiels ; shards : éclats rendus
// Le jeu de la porte 22 : 'chute' (La chute de l'Étoile) ou 'chut' (Chut, le Golem dort). Une seule ligne à changer pour revenir en arrière.
const PORTE_22 = 'chute';
// Le résultat du vote « bigpapa » (22/12) : null tant qu'il est ouvert, puis 23 ou 24, le jour du grand final. Une seule ligne à changer,
// avec les films ep17 et ep18 qui vont avec (tools/film/v4/ : FINAL=23). 23 : le Golem passe le 23 avec les deux derniers éclats,
// et Mings devient le jeu bonus du 24 (aucun éclat, hors classement général). 24 : rien ne bouge.
export const VOTE = 24;
export const GRAND_FINAL = VOTE === 23 ? 23 : 24;
export const DOORS = [
    { d: 1, title: 'La nuit où l’Étoile s’est brisée', game: 'course', tries: 4, shards: 1, island: 'igloo', kind: 'Course 3D',
        pitch: 'L’Étoile de Noël vole en éclats au-dessus de l’archipel, et une lettre arrive chez Mamie.' },
    { d: 2, title: 'L’éclat du lac gelé', game: 'circuit-lac', tries: 4, shards: 1, island: 'sapins', kind: 'Circuit n° 1',
        pitch: 'Un éclat a glissé au bout du lac : Mamie ressort son vieux bobsleigh.' },
    { d: 3, title: 'L’écharpe de Mamie', game: 'stand', tries: 2, shards: 1, island: 'etoile', kind: 'Mission',
        pitch: 'Pour partir, Flocon a besoin d’une écharpe ; Mamie vend ses tricots au marché pour acheter la laine.' },
    { d: 4, title: 'Les Monts Givrés', game: 'monts', tries: 2, shards: 1, island: 'mont', kind: 'Grand jeu',
        pitch: 'Le Yéti a un éclat planté dans le crâne, et il n’est pas de bonne humeur.' },
    { d: 7, title: 'Le village grognon', game: 'livraisons', tries: 4, shards: 3, island: 'etoile', kind: 'Pilotage',
        pitch: 'Trois éclats sont tombés sur le village pendant le week-end : les bonshommes bloquent les rues.' },
    { d: 8, title: 'La Tour des bonshommes', game: 'tower', tries: 2, shards: 1, island: 'etoile', kind: 'Grand jeu',
        pitch: 'Un éclat s’est accroché sous l’aurore, bien au-dessus du clocher : le village empile ses bonshommes de neige pour aller le chercher.' },
    { d: 9, title: 'La chorale sans voix', game: 'blindtest', tries: 4, shards: 1, island: 'etoile', kind: 'Blind test',
        pitch: 'La chorale a perdu la voix et ne se souvient plus de ses chants.' },
    { d: 10, title: 'La grande boule', game: 'boule', tries: 2, shards: 1, island: 'etoile', kind: 'Mission',
        pitch: 'Un éclat est pris dans la neige de la place : il faut la plus grosse boule de l’hiver.' },
    { d: 11, title: 'Le siège du sapin', game: 'reveillon', tries: 2, shards: 1, island: 'etoile', kind: 'Grand jeu',
        pitch: 'Les bonshommes grognons encerclent le grand sapin, et l’éclat brille à sa cime.' },
    { d: 14, title: 'Les grincheux du port', game: 'petards', tries: 4, shards: 3, island: 'port', kind: 'Labyrinthe',
        pitch: 'Trois éclats sont tombés sur l’Archipel du Tri, et les grincheux ont envahi les jardins et les quais : un pétard de neige, et au dodo !' },
    { d: 15, title: 'Le relais du port', game: 'relais', tries: 2, shards: 1, island: 'port', kind: 'Grand jeu',
        pitch: 'Depuis que la Grande Trieuse s’est emballée, le relais colis du port croule sous les paquets : servir tout le monde avant la fermeture rapporte l’éclat du jour.' },
    { d: 16, title: 'Le village en devinettes', game: 'enigmes', tries: 2, shards: 1, island: 'port', kind: 'Énigmes',
        pitch: 'La Grande Trieuse a emballé un éclat dans un colis, et au village du port on ne répond plus que par devinettes : Mamie mène l’enquête.' },
    { d: 17, title: 'La farandole des quais', game: 'farandole', tries: 4, bonus: { n: 2, depuis: '2026-12-17T10:45:00Z' }, shards: 1, island: 'port', kind: 'Adresse',
        pitch: 'Pour fêter le port remis d’aplomb, Flocon mène la farandole sur la banquise ; l’éclat attend sous l’arche de glace.' },
    { d: 18, title: 'La grande tournée', game: 'chrono', tries: 2, shards: 1, island: 'port', kind: 'Grand jeu',
        pitch: 'Avant Noël, tout le réseau de l’archipel doit tourner : à toi de remettre la tournée en marche.' },
    { d: 21, title: 'La Grande Glissade', game: 'slide', tries: 1, shards: 3, island: 'sapins', kind: 'Grand jeu',
        pitch: 'La plus longue nuit de l’année : trois éclats brillent au nord, de l’autre côté de la banquise. Il faut y glisser, plaque après plaque.' },
    // (le 20/12, la piste du Golem, une deuxième course après le lac, a laissé sa place à un jeu d'infiltration : demande du commanditaire)
    // (le 21/12, le jeu d'infiltration a laissé sa place à la chute en 3D ; pour y revenir : PORTE_22 = 'chut', plus haut)
    PORTE_22 === 'chut'
        ? { d: 22, title: 'Chut, le Golem dort', game: 'chut', tries: 1, shards: 1, island: 'sapins', kind: 'Infiltration',
            pitch: 'Un éclat brille au creux de la main du Golem. Il dort. Pour l’instant.' }
        : { d: 22, title: 'La chute de l’Étoile', game: 'chute', tries: 2, shards: 1, island: 'sapins', kind: 'Grand jeu',
            pitch: 'Le vingt-deuxième éclat n’est jamais retombé : il file encore dans le ciel du pôle. Flocon saute dessus et le ramène au grand sapin.' },
    ...(GRAND_FINAL === 23 ? [
        { d: 23, title: 'La nuit du Golem', game: 'golem', tries: 1, shards: 2, island: 'sapins', kind: 'Final',
            pitch: 'Les deux derniers éclats sont dans son cœur, glacés : on ne va pas le battre, on va le réchauffer.' },
        { d: 24, title: 'À la queue leu leu', game: 'mings', tries: 1, shards: 0, island: 'sapins', kind: 'Jeu bonus',
            pitch: 'Un tout petit éclat, trop petit pour l’Étoile, est resté au fond des grottes de glace. Les petits de l’école veulent le voir : guide-les à la queue leu leu, sans en perdre un.' }
    ] : [
        { d: 23, title: 'À la queue leu leu', game: 'mings', tries: 1, shards: 1, island: 'sapins', kind: 'Grand jeu',
            pitch: 'Sous le fort du Golem, un éclat brille au fond des grottes de glace : les petits de l’école y vont à la queue leu leu, guide-les sans en perdre un.' },
        { d: 24, title: 'La nuit de Noël', game: 'golem', tries: 1, shards: 1, island: 'sapins', kind: 'Final',
            pitch: 'Le dernier éclat est dans son cœur, glacé : on ne va pas le battre, on va le réchauffer.' }
    ])
];
export const SHARDS_TOTAL = DOORS.reduce((n, p) => n + p.shards, 0); // 24

// Essais bonus (demande du commanditaire, 17/12, porte 17 : « 2 de plus pour tout le monde, même ceux qui en ont joué 50 ») :
// en plus de ses N premières parties, chacun a B parties officielles de plus : les B premières commencées après `depuis`,
// au-delà des N (avant = ses parties commencées avant `depuis`). Le serveur des classements applique la même règle (sqlEssais).
export const bonusActif = (p, now = Date.now()) => !!(p && p.bonus && +now >= Date.parse(p.bonus.depuis));
// les places officielles d'un joueur : les N premières, puis B à partir de S = max(N, avant)
export function places(p, avant) {
    const N = p ? p.tries : 1;
    if (!p || !p.bonus || avant == null) return { N, B: 0, S: N };
    return { N, B: p.bonus.n, S: Math.max(N, avant) };
}
// rang officiel (1 à N + B) de la partie d'indice i (0 = la première), ou null si elle ne compte pas
export const rangOfficiel = (pl, i) => (i < pl.N ? i + 1 : i >= pl.S && i < pl.S + pl.B ? pl.N + i - pl.S + 1 : null);
// « essai bonus k sur B » : seulement pour qui avait dépassé ses N essais (sinon ce sont simplement ses essais N + 1, N + 2…)
export const rangBonus = (pl, i) => (pl.S > pl.N && i >= pl.S && i < pl.S + pl.B ? i - pl.S + 1 : null);
// portes 21, 23 et 24 (demandes du commanditaire, 20/12 et 23/12) : une seule partie officielle, qu'on joue jusqu'au bout
export const essaisTexte = (p) => (p.tries === 1 ? 'une seule partie officielle' : `${p.tries} essais officiels${p.bonus ? ` + ${p.bonus.n} bonus` : ''}`);
// l'heure de départ des bonus, pour les textes (« après 11 h 45 »)
export const bonusHeure = (p) => (p && p.bonus ? new Date(p.bonus.depuis).toLocaleTimeString('fr-FR', { hour: 'numeric', minute: '2-digit', timeZone: 'Europe/Paris' }).replace(':', ' h ') : '');

// Le 25 : le film final (l'Étoile reconstituée sur le grand sapin) et l'archipel en visite libre, sans score
export const FINAL_DAY = day(25);
export const QUEST_UNTIL = new Date(`${YEAR + 1}-01-09T00:00:00+01:00`);
// Le malus des rattrapages au classement général (demande du commanditaire, 22/12) : une partie officielle jouée à partir du 26
// (heure de Paris) rapporte 80 % des points de sa place ; ceux gagnés jusqu'au 25 sont acquis. Les éclats et les records ne changent pas.
// Une seule date pour toutes les portes, jamais le jour de la porte. Le calcul est dans classement/api.js (quete) ;
// changer `depuis` ou `part` suffit (textes compris) ; `part` = 1 annule le malus.
export const MALUS = { depuis: `${YEAR}-12-26`, part: 0.8 };
// Parties rendues (demande du commanditaire, 23/12) : une partie coupée par un plantage ne compte plus comme un essai.
// depart = son id dans la table `departs` de la production (le serveur l'ignore) ; le navigateur du joueur retire la partie
// abandonnée de ses essais, une seule fois (rendreParties dans quest.js).
export const RENDUES = [{ pseudo: 'Persil', jeu: 'slide', depart: 513 }]; // La Grande Glissade, 23/12 à 14 h 19
export const MALUS_TXT = MALUS.part < 1 ? `${Math.round(MALUS.part * 100)}\u00a0%` : null;
export const MALUS_JOUR = Number(MALUS.depuis.slice(8)); // « à partir du 26 »
export const malusActif = (now) => MALUS.part < 1 && now >= new Date(`${MALUS.depuis}T00:00:00+01:00`);

// la porte du grand final : sa victoire débloque le film et Sous la banquise
export const FINAL_DOOR = DOORS.find((p) => p.game === 'golem');
export const doorByDay = (d) => DOORS.find((p) => p.d === d) || null;
export const doorByGame = (id) => DOORS.find((p) => p.game === id) || null;
export const doorOpen = (p, now) => !!p && now >= day(p.d) && now < QUEST_UNTIL;
export const openDoors = (now) => DOORS.filter((p) => doorOpen(p, now));
// la porte du jour (ou la dernière ouverte)
export function currentDoor(now) {
    const o = openDoors(now);
    return o.length ? o[o.length - 1] : null;
}
export function isQuestSeason(now) {
    return now >= day(1) && now < QUEST_UNTIL;
}
export function isWeekend(date) {
    const g = date.getDay();
    return g === 0 || g === 6;
}
// numéro d'épisode d'une porte (1 à 18), 19 pour le film final
export const episodeNumber = (p) => (p ? DOORS.indexOf(p) + 1 : DOORS.length + 1);
// Où tombent les éclats sur la carte : index du premier éclat de chaque porte (0 à 23)
export function shardIndex(p) {
    let n = 0;
    for (const q of DOORS) {
        if (q === p) return n;
        n += q.shards;
    }
    return n;
}
