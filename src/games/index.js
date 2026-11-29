import { lazy } from 'react';
import { QUEST, questEpisode } from '../december/calendar';
import { episodeState } from '../december/quest';

// Les mini-jeux du calendrier de l'Avent : un par jour ouvré, jamais le week-end
// (le calendrier complet est dans src/december/calendar.js).
// door : jour de décembre où le jeu se débloque (il reste jouable ensuite).
// Chaque jeu est chargé à la demande pour garder la page d'accueil légère.
export const GAMES = [
    {
        id: 'snowball',
        title: 'Bataille de boules de neige',
        short: 'Boules',
        door: 1,
        icon: 'snowball',
        unit: 'pts',
        help: 'Vise avec la souris, clique pour lancer. Les cadeaux rapportent gros, et trois touches d’affilée font monter le combo. 45 secondes. P pour la pause.',
        component: lazy(() => import('./SnowballGame'))
    },
    {
        id: 'chorale',
        title: 'La chorale des pingouins',
        short: 'Chorale',
        door: 2,
        icon: 'music',
        unit: 'notes',
        help: 'Écoute la mélodie, puis répète-la dans l’ordre : clic sur les pingouins ou touches 1 à 4. Une note de plus à chaque tour, 2 fausses notes permises. S pour le son.',
        component: lazy(() => import('./ChoirGame'))
    },
    {
        id: 'fishing',
        title: 'Pêche sur la banquise',
        short: 'Pêche',
        door: 3,
        icon: 'fish',
        unit: 'pts',
        help: 'Déplace le pingouin à la souris ou avec ← →, clique ou Espace pour lancer la ligne (et la remonter). Évite les méduses ! 60 secondes. P pour la pause.',
        component: lazy(() => import('./FishingGame'))
    },
    {
        id: 'fort',
        title: 'Fort de neige',
        short: 'Fort',
        door: 4,
        icon: 'castle',
        unit: 'pts',
        help: 'Clique, tire vers l’arrière et relâche pour lancer (ou ← → pour viser, ↑ ↓ pour la force, Espace pour tirer). Fais tomber les bonshommes : 5 forts, les boules restantes rapportent un bonus. P pour la pause.',
        component: lazy(() => import('./FortGame'))
    },
    {
        id: 'flappy',
        title: 'Pingouin volant',
        short: 'Volant',
        door: 7,
        icon: 'umbrella',
        unit: 'pts',
        help: 'Espace, ↑ ou clic : un coup de parapluie vers le haut. Passe entre les stalactites sans les toucher (les premières sont plus espacées). P pour la pause.',
        component: lazy(() => import('./FlappyGame'))
    },
    {
        id: 'traineau',
        title: 'Livraison en traîneau',
        short: 'Traîneau',
        door: 8,
        icon: 'house',
        unit: 'pts',
        help: 'La souris (ou ↑ ↓) règle l’altitude, clic ou Espace pour lâcher un cadeau dans la cheminée. Le vent change à chaque maison. P pour la pause.',
        component: lazy(() => import('./SleighGame'))
    },
    {
        id: 'curling',
        title: 'Curling des pingouins',
        short: 'Curling',
        door: 9,
        icon: 'curling',
        unit: 'pts',
        help: 'Vise à la souris (ou ↑ ↓), maintiens le clic ou Espace pour doser la force, relâche pour lancer. Maintiens à nouveau pendant la glisse pour balayer. Une pierre d’essai guidée, puis 5 pierres. P pour la pause.',
        component: lazy(() => import('./CurlingGame'))
    },
    {
        id: 'guirlande',
        title: 'Guirlande express',
        short: 'Guirlande',
        door: 10,
        icon: 'bulb',
        unit: 'pts',
        help: 'Glisse depuis une ampoule pour tirer le fil jusqu’à l’ampoule de la même couleur. Les fils ne se croisent pas (passer sur un fil le coupe). Chaque guirlande rallume le sapin ; grille pleine = bonus. P pour la pause.',
        component: lazy(() => import('./GarlandGame'))
    },
    {
        id: 'runner',
        title: 'Saut sur la banquise',
        short: 'Saut',
        door: 11,
        icon: 'jump',
        unit: 'pts',
        help: 'Espace, ↑ ou clic pour sauter (maintenir pour sauter plus haut), ↓ pour glisser sous les mouettes. P pour la pause.',
        component: lazy(() => import('./RunnerGame'))
    },
    {
        id: 'collegue',
        title: 'Où est mon collègue ?',
        short: 'Foule',
        door: 14,
        icon: 'search',
        unit: 'pts',
        help: 'Retrouve le pingouin habillé comme la personne demandée avant la fin du chrono. Mauvais pingouin : 2 secondes de pénalité. 5 manches. P pour la pause.',
        component: lazy(() => import('./CrowdGame'))
    },
    {
        id: 'memory',
        title: 'Memory des pingouins',
        short: 'Memory',
        door: 15,
        icon: 'cards',
        unit: 'pts',
        help: 'Retourne les cartes et retrouve les paires de pingouins de l’équipe. Moins de coups et plus vite = plus de points, et deux paires d’affilée rapportent un bonus de série.',
        component: lazy(() => import('./MemoryGame'))
    },
    {
        id: 'relais',
        title: 'Relais Express',
        short: 'Relais',
        door: 16,
        icon: 'parcel',
        unit: 'pièces',
        help: 'Touche le sac postal pour sortir un objet (1 ⚡). Glisse deux objets identiques l’un sur l’autre pour obtenir le niveau suivant, puis glisse l’objet demandé sur le client. Poubelle pour libérer une case. 3 clients partis = journée ratée. P pour la pause.',
        component: lazy(() => import('./RelayGame'))
    },
    {
        id: 'slide',
        title: 'Banquise glissante',
        short: 'Glisse',
        door: 17,
        icon: 'slide',
        unit: 'pts',
        help: 'Flèches ou clic : le pingouin glisse jusqu’au prochain obstacle. La neige l’arrête, l’eau le renvoie au départ. 8 niveaux retournés au hasard à chaque partie : moins de coups et plus vite = plus de points. R pour recommencer un niveau.',
        component: lazy(() => import('./SlidePuzzleGame'))
    },
    {
        id: 'tower',
        title: 'Tour de bonhommes de neige',
        short: 'Tour',
        door: 18,
        icon: 'tower',
        unit: 'pts',
        help: 'Clic ou Espace pour lâcher la boule pile au-dessus de la tour. Un « parfait » rapporte un bonus. 3 essais. P pour la pause.',
        component: lazy(() => import('./TowerGame'))
    },
    {
        id: 'sled',
        title: 'Descente en luge',
        short: 'Luge',
        door: 21,
        icon: 'sled',
        unit: 'pts',
        help: 'Guide la luge à la souris ou avec ← →. Poissons +10, portes +5, et attention aux sapins et aux rochers : 3 vies. P pour la pause.',
        component: lazy(() => import('./SledGame'))
    },
    {
        id: 'ice',
        title: 'Empilage de glaçons',
        short: 'Glaçons',
        door: 22,
        icon: 'cube',
        unit: 'pts',
        help: '← → pour déplacer, ↑ pour tourner, ↓ pour accélérer, Espace pour lâcher, P pour la pause. Complète des lignes avant que ça déborde !',
        component: lazy(() => import('./IceStackGame'))
    }
];

// La grande quête de décembre (src/december/) : 4 épisodes débloqués par date ET par réussite du précédent.
// quest : identifiant de l'épisode (voir QUEST dans calendar.js). Les jeux reçoivent { now, onExit }.
export const MONTS = {
    id: 'monts',
    quest: 'monts',
    title: 'Les Monts Givrés',
    short: 'Monts',
    eyebrow: 'La quête · épisode 1',
    door: 1,
    icon: 'mountain',
    unit: 'pts',
    help: '← → pour courir, Espace pour sauter (deux fois : double saut ; maintenir : saut plus haut), ↓ ou Maj pour glisser. Au niveau 3, maintiens Espace en l’air pour planer. Saute sur la tête du yéti quand il reprend son souffle. P pour la pause.',
    component: lazy(() => import('./monts/MontsGame'))
};

const REV = questEpisode('reveillon');
export const REVEILLON = {
    id: 'reveillon',
    quest: 'reveillon',
    title: 'Opération Réveillon',
    short: 'Réveillon',
    eyebrow: 'La quête · épisode 2',
    door: REV.from.getDate(),
    from: REV.from,
    icon: 'gift',
    unit: 'pts',
    help: 'Clique sur un emplacement (+) pour construire une tour (touches 1 à 4), clique sur une tour pour l’améliorer (U) ou la vendre. Espace : vague suivante tout de suite (bonus), F : vitesse ×2, P : pause. Protège les 10 cadeaux du sapin.',
    component: lazy(() => import('./reveillon/ReveillonGame'))
};

const CHR = questEpisode('chrono');
export const CHRONO = {
    id: 'chrono',
    quest: 'chrono',
    title: 'Chronoflocon',
    short: 'Chrono',
    eyebrow: 'La quête · épisode 3',
    door: CHR.from.getDate(),
    from: CHR.from,
    icon: 'sled',
    unit: 'pts',
    help: 'Glisse d’une île à l’autre (ou clique deux îles) pour ouvrir une liaison : train sur les ponts de banquise, bateau sur les chenaux, avion entre les pistes. Clique Trains, Bateaux ou Avions en bas (touches 1, 2, 3) pour choisir le véhicule et voir où il peut aller ; recommence sur la même liaison pour y ajouter un véhicule (3 au plus), clique sur une liaison pour en retirer un. Clique sur un véhicule en panne pour le réparer, trois fois sur un iceberg pour le briser. T : traîneau joker, P : pause.',
    component: lazy(() => import('./chrono/ChronoGame'))
};

// Le grand final : le jeu d'aventure, épisode 4 de la quête (bouton de l'en-tête une fois ouvert).
// L'adresse /aventure l'ouvre à tout moment, pour tester.
const FINAL = questEpisode('aventure');
export const ADVENTURE = {
    id: 'aventure',
    quest: 'aventure',
    title: 'L’aventure de Flocon',
    short: 'Aventure',
    eyebrow: 'La quête · grand final',
    door: FINAL.from.getDate(),
    from: FINAL.from,
    icon: 'gift',
    unit: 'pts',
    help: 'ZQSD ou flèches pour bouger, clic pour lancer une boule de neige (maintenir 1 s : boule glacée), Espace pour la canne à sucre, P pour la pause. Le feu de camp soigne. 6 vagues, puis le Golem de givre : vise son cœur rose quand il brille.',
    component: lazy(() => import('./adventure/AdventureGame'))
};

export const QUEST_GAMES = [MONTS, REVEILLON, CHRONO, ADVENTURE];

// Les missions de décembre (histoire « Le Réveillon de Mamie ») : le gros jeu du jour, à côté du mini-jeu de la porte.
// Pas encore placées dans le calendrier : pour les essayer, ?jeu=boule, ?jeu=stand ou ?jeu=choeur en mode test
// (et ?jeu=papi pour la mission du 23, « L'air de Papi »).
export const BOULE = {
    id: 'boule',
    title: 'La grande boule',
    short: 'Grande boule',
    eyebrow: 'Mission · mar. 1er déc.',
    from: new Date(2026, 11, 1, 9, 0),
    mission: true,
    icon: 'snowball',
    unit: 'pts',
    help: 'Flèches ou ZQSD (ou maintiens le doigt / la souris) pour pousser la boule. Elle grossit sur la neige fraîche, emporte les objets assez petits pour elle et perd de la neige contre les murs. Amène-la sur la place avant la fin des 3 minutes. P pour la pause.',
    component: lazy(() => import('./boule/BouleGame'))
};
export const STAND = {
    id: 'stand',
    title: 'Le stand du marché',
    short: 'Stand',
    eyebrow: 'Mission · mer. 2 déc.',
    from: new Date(2026, 11, 2, 9, 0),
    mission: true,
    icon: 'gift',
    unit: 'pts',
    help: 'Choisis une pelote (1 à 5) puis un modèle (6 bonnet, 7 écharpe, 8 moufles) : Mamie tricote. Tape (clic ou Espace) quand l’aiguille passe dans le vert. Donne le tricot fini au bon client (clic sur le tricot puis sur le client, ou glisser). Caisse en bas à gauche : commander de la laine, ou y glisser un tricot pour le défaire. P pour la pause.',
    component: lazy(() => import('./stand/StandGame'))
};
export const CHOEUR = {
    id: 'choeur',
    title: 'Le chœur du réveillon',
    short: 'Chœur',
    eyebrow: 'Mission · jeu. 3 déc.',
    from: new Date(2026, 11, 3, 9, 0),
    mission: true,
    icon: 'music',
    unit: 'pts',
    help: 'Tape quand la note arrive dans le cercle : sopranos ↑ (ou J, 1), altos → (K, 2), basses ↓ (L, 3), ou touche le couloir. Une note réussie fait chanter la voix. M pour couper le son, P pour la pause.',
    component: lazy(() => import('./choeur/ChoeurGame'))
};
export const PAPI = {
    id: 'papi',
    title: 'L’air de Papi',
    short: 'Air de Papi',
    eyebrow: 'Mission · mer. 23 déc.',
    from: new Date(2026, 11, 23, 9, 0),
    mission: true,
    icon: 'music',
    unit: 'pts',
    help: 'Devant la caverne du Yéti, toute la chorale chante l’air de Papi. Tape quand la note arrive dans le cercle : sopranos ↑ (ou J, 1), altos → (K, 2), basses ↓ (L, 3), ou touche le couloir. M pour couper le son, P pour la pause.',
    component: lazy(() => import('./choeur/PapiGame'))
};
export const MISSION_GAMES = [BOULE, STAND, CHOEUR, PAPI];

// Quiz sur les anniversaires : disponible toute l'année (liste « Ensuite » et tuile des mini-jeux)
export const QUIZ = {
    id: 'quiz',
    title: 'Qui fête quand ?',
    short: 'Quiz',
    eyebrow: 'Quiz · toute l’année',
    always: true,
    icon: 'question',
    unit: 'pts',
    help: '10 questions sur les anniversaires de l’équipe. Clic ou touches 1 à 4. Plus tu réponds vite, plus tu marques, et une erreur ne coûte rien.',
    component: lazy(() => import('./QuizGame'))
};

// Le jeu du jour J : il n'apparaît que le jour d'un anniversaire, au nom de la personne fêtée
// (l'adresse /bougies l'ouvre à tout moment pour tester, avec le prochain anniversaire)
export const CANDLES = {
    id: 'bougies',
    title: 'Souffle les bougies',
    short: 'Bougies',
    eyebrow: 'Le jour J',
    birthdayOnly: true,
    icon: 'cake',
    unit: 'pts',
    help: 'Clique sur les flammes avant que la cire coule. Maintiens le clic puis relâche pour un grand souffle sur toute une zone (ou Espace). 30 secondes. P pour la pause.',
    component: lazy(() => import('./CandlesGame'))
};

// Jeux libres, sans lien avec les pingouins ni le calendrier : ouverts toute l'année.
// Ce sont des pages autonomes de public/jeux/, affichées dans un cadre (FrameGame) ; `frame` donne leur adresse.
export const CULTURE = {
    id: 'culture',
    title: 'Le Grand Quiz',
    short: 'Culture G',
    eyebrow: 'Culture générale · toute l’année',
    always: true,
    icon: 'question',
    unit: 'pts',
    frame: '/jeux/grand-quiz.html',
    pitch: 'Culture générale, 9 thèmes',
    help: '9 thèmes au choix, ou « Le Juste Titre » pour compléter des titres de chansons. 20 secondes par question, clic ou touches A à D. Le record compte les parties solo de 10 questions de culture G.',
    component: lazy(() => import('./FrameGame'))
};

export const GEO = {
    id: 'geo',
    title: 'Où est-ce ?',
    short: 'Où est-ce',
    eyebrow: 'Géographie · toute l’année',
    always: true,
    icon: 'map',
    unit: 'pts',
    frame: '/jeux/ou-est-ce.html',
    pitch: 'Villes et villages de France',
    help: 'Place la ville ou le village sur la carte : jusqu’à 1 000 points par lieu selon la distance. Molette ou pincement pour zoomer. Le record compte les parties solo de 10 lieux.',
    component: lazy(() => import('./FrameGame'))
};

// Les jeux du jour de fin novembre : un par jour ouvré, chacun s'ouvre à 9 h le jour dit (`from`).
// Pages autonomes de public/jeux/ (rendu « pixel » en 3D, three.js dans public/jeux/lib/), score renvoyé par postMessage.
export const VOL = {
    id: 'vol',
    title: 'Vol du soir',
    short: 'Vol du soir',
    eyebrow: 'Jeu du jour · ven. 20 nov.',
    from: new Date(2026, 10, 20, 9, 0),
    icon: 'plane',
    unit: 'pts',
    frame: '/jeux/vol-du-soir.html',
    pitch: 'Jet de Noël : couronnes et cadeaux',
    help: 'Clic maintenu ou Maj : turbo. F ou clic droit : larguer un cadeau. 3 minutes : enchaîne les couronnes, ne livre que les chalets dorés sur ta route.',
    component: lazy(() => import('./FrameGame'))
};
// chrono en centièmes de seconde (le classement ne garde que des entiers) → « 3:12,45 »
const chrono = (cs) => {
    const t = Math.round(cs);
    return `${Math.floor(t / 6000)}:${String(Math.floor(t / 100) % 60).padStart(2, '0')},${String(t % 100).padStart(2, '0')}`;
};
export const FUJI = {
    id: 'fuji', title: 'Col du Fuji', short: 'Col du Fuji',
    eyebrow: 'Jeu du jour · lun. 23 nov.',
    from: new Date(2026, 10, 23, 9, 0),
    icon: 'car', unit: '', lowerIsBetter: true, format: chrono, frame: '/jeux/col-du-fuji.html',
    pitch: 'Contre-la-montre au pied du Fuji',
    help: 'Flèches ou souris pour diriger (l’accélérateur est automatique), Espace pour déraper, Maj ou F pour le turbo, ↓ pour freiner. 3 tours : le meilleur temps gagne.',
    component: lazy(() => import('./FrameGame'))
};
export const GOLF = {
    id: 'golf', title: 'Golf au couchant', short: 'Golf',
    eyebrow: 'Jeu du jour · mar. 24 nov.',
    from: new Date(2026, 10, 24, 9, 0),
    icon: 'flag', unit: 'pts', frame: '/jeux/golf-au-couchant.html',
    pitch: 'Mini-golf de 6 trous face à la mer',
    help: 'Tire la balle vers toi comme une fronde (ou ← → pour viser, ↑ ↓ pour doser, Espace pour jouer). C : vue du dessus pour lire les pentes.',
    component: lazy(() => import('./FrameGame'))
};
export const BALLON = {
    id: 'montgolfiere', title: 'La Montgolfière', short: 'Montgolfière',
    eyebrow: 'Jeu du jour · mer. 25 nov.',
    from: new Date(2026, 10, 25, 9, 0),
    icon: 'balloon', unit: 'pts', frame: '/jeux/montgolfiere.html',
    pitch: 'Logique : jouer avec les vents pour livrer le courrier',
    help: '↑ monter, ↓ descendre, Espace attendre : chaque étage a son vent (échelle à droite). Se poser sur les villages dorés pour livrer. R pour refaire un ciel.',
    component: lazy(() => import('./FrameGame'))
};
export const REGATE = {
    id: 'regate', title: 'Régate du lac', short: 'Régate',
    eyebrow: 'Jeu du jour · jeu. 26 nov.',
    from: new Date(2026, 10, 26, 9, 0),
    icon: 'sail', unit: '', lowerIsBetter: true, format: chrono, frame: '/jeux/regate.html',
    pitch: 'Tirer des bords autour de trois bouées',
    help: '← → pour barrer (ou maintenir le clic à gauche, à droite). Face au vent, le bateau s’arrête : tire des bords à 45°. C : vue du dessus.',
    component: lazy(() => import('./FrameGame'))
};
export const TOKYO = {
    id: 'tokyo', title: 'Livraisons de nuit à Tokyo', short: 'Tokyo',
    eyebrow: 'Jeu du jour · ven. 27 nov.',
    from: new Date(2026, 10, 27, 9, 0),
    icon: 'scooter', unit: 'pts', frame: '/jeux/tokyo.html',
    pitch: 'Rapidité et itinéraire en scooter, de nuit',
    help: '↑ gaz, ↓ frein, ← → pour tourner. Anneaux jaunes : récupérer ; bleus : livrer. Les sens uniques sont sur la carte en haut à droite. C : vue du dessus.',
    component: lazy(() => import('./FrameGame'))
};
export const TRAIN = {
    id: 'train', title: 'Le Train de Noël', short: 'Train de Noël',
    eyebrow: 'Jeu du jour · lun. 30 nov.',
    from: new Date(2026, 10, 30, 9, 0),
    icon: 'train', unit: 'pts', frame: '/jeux/train-de-noel.html',
    pitch: 'Aiguillages : chaque train à la gare de sa couleur',
    help: 'Clique (ou touche) une pastille dorée pour basculer l’aiguillage ; 1 à 5 au clavier. La flèche montre la sortie que prendra le prochain train.',
    component: lazy(() => import('./FrameGame'))
};
// deuxième jeu du vendredi 20 : logique, en même temps que « Vol du soir »
export const LANTERNES = {
    id: 'lanternes', title: 'Les Lanternes', short: 'Lanternes',
    eyebrow: 'Jeu du jour · ven. 20 nov.',
    from: new Date(2026, 10, 20, 9, 0),
    icon: 'lantern', unit: 'pts', frame: '/jeux/lanternes.html',
    pitch: 'Logique : allumer toutes les lanternes du jardin',
    help: 'Clique (ou touche) une lanterne : elle change d’état, et ses voisines aussi (haut, bas, gauche, droite). Allume tout le jardin avec le moins de gestes possible. R pour recommencer.',
    component: lazy(() => import('./FrameGame'))
};
export const DAILY_GAMES = [VOL, LANTERNES, FUJI, GOLF, BALLON, REGATE, TOKYO, TRAIN];
// le dernier jeu du jour sorti (null avant le premier)
// Les jeux du jour : ceux sortis le plus récemment (deux le vendredi 20), dans l'ordre du registre
export function dailyGames(now = new Date()) {
    const out = DAILY_GAMES.filter((g) => now >= g.from);
    if (!out.length) return [];
    const last = Math.max(...out.map((g) => +g.from));
    return out.filter((g) => +g.from === last);
}
export function dailyGame(now = new Date()) {
    return dailyGames(now)[0] || null;
}
// « ven. 20 nov. » pour un jeu du jour, « depuis le 18 nov. » pour Le Grand Quiz et Où est-ce ?
export function dayLabel(g) {
    if (g.from) return g.from.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
    return 'depuis le 18 nov.';
}

export const FREE_GAMES = [CULTURE, GEO, ...DAILY_GAMES];

export const ALL_GAMES = [...GAMES, QUIZ, ...FREE_GAMES, CANDLES, ...QUEST_GAMES, ...MISSION_GAMES];

export function getGame(id) {
    return ALL_GAMES.find((g) => g.id === id) || null;
}

export { QUEST };

export function isUnlocked(game, advent, now = new Date(), ctx = {}) {
    if (!game) return false;
    if (game.always) return true;
    if (game.birthdayOnly) return !!ctx.isBirthday;
    if (game.quest) return ['open', 'done'].includes(episodeState(game.quest, now));
    if (game.from) return now >= game.from;
    return advent.isDecember && advent.openCount >= game.door;
}

export function formatScore(game, score) {
    if (score == null) return '—';
    if (game.format) return game.format(score);
    return `${score} ${game.unit}`;
}
