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
    { d: 8, title: 'La course du Maire', game: 'circuit-village', tries: 4, shards: 1, island: 'etoile', kind: 'Circuit n° 2',
        pitch: 'Le Maire relance la course du village pour redonner le moral ; le trophée est un éclat.' },
    { d: 9, title: 'La chorale sans voix', game: 'blindtest', tries: 4, shards: 1, island: 'etoile', kind: 'Blind test',
        pitch: 'La chorale a perdu la voix et ne se souvient plus de ses chants.' },
    { d: 10, title: 'La grande boule', game: 'boule', tries: 2, shards: 1, island: 'etoile', kind: 'Mission',
        pitch: 'Un éclat est pris dans la neige de la place : il faut la plus grosse boule de l’hiver.' },
    { d: 11, title: 'Le siège du sapin', game: 'reveillon', tries: 2, shards: 1, island: 'etoile', kind: 'Grand jeu',
        pitch: 'Les bonshommes grognons encerclent le grand sapin, et l’éclat brille à sa cime.' },
    { d: 14, title: 'La Trieuse s’emballe', game: 'train-tri', tries: 4, shards: 3, island: 'port', kind: 'Aiguillages',
        pitch: 'Trois éclats sont tombés sur l’Archipel du Tri : la Grande Trieuse envoie les wagons n’importe où.' },
    { d: 15, title: 'La régate des colis', game: 'regate-colis', tries: 4, shards: 1, island: 'port', kind: 'Voile',
        pitch: 'Des colis tombés à l’eau dérivent entre les îles ; l’un d’eux renferme un éclat.' },
    { d: 16, title: 'Le village en devinettes', game: 'enigmes', tries: 2, shards: 1, island: 'port', kind: 'Énigmes',
        pitch: 'La Grande Trieuse a emballé un éclat dans un colis, et au village du port on ne répond plus que par devinettes : Mamie mène l’enquête.' },
    { d: 17, title: 'La poursuite des quais', game: 'circuit-quais', tries: 4, shards: 1, island: 'port', kind: 'Circuit n° 3',
        pitch: 'Un chariot de tri devenu fou file le long des quais avec un éclat dans sa benne.' },
    { d: 18, title: 'La grande tournée', game: 'chrono', tries: 2, shards: 1, island: 'port', kind: 'Grand jeu',
        pitch: 'Avant Noël, tout le réseau de l’archipel doit tourner : à toi de remettre la tournée en marche.' },
    { d: 21, title: 'Vol de nuit vers le nord', game: 'vol-nord', tries: 4, shards: 3, island: 'sapins', kind: 'Avion',
        pitch: 'La plus longue nuit de l’année : trois éclats brillent au nord, Flocon part en avion.' },
    { d: 22, title: 'La descente du fort', game: 'circuit-golem', tries: 4, shards: 1, island: 'sapins', kind: 'Circuit n° 4',
        pitch: 'La route du fort du Golem est une longue descente de glace.' },
    { d: 23, title: 'Les lanternes du fort', game: 'lanternes-fort', tries: 4, shards: 1, island: 'sapins', kind: 'Casse-tête',
        pitch: 'Le fort est plongé dans le noir : il faut rallumer ses lanternes pour que le Golem sorte.' },
    { d: 24, title: 'La nuit de Noël', game: 'golem', tries: 4, shards: 1, island: 'sapins', kind: 'Final',
        pitch: 'Face au Golem : le dernier éclat est dans son cœur.' }
];
export const SHARDS_TOTAL = DOORS.reduce((n, p) => n + p.shards, 0); // 24

// Le 25 : le film final (l'Étoile reconstituée sur le grand sapin) et l'archipel en visite libre, sans score
export const FINAL_DAY = day(25);
export const QUEST_UNTIL = new Date(`${YEAR + 1}-01-09T00:00:00+01:00`);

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
