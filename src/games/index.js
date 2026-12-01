import { lazy } from 'react';
import { DOORS, day, doorByGame } from '../december/calendar';

// Les 13 mini-jeux d'origine des portes (la banquise glissante, la tour de bonhommes et le relais express sont devenus des grands jeux : BANQUISE, TOWER, RELAIS) : depuis le calendrier « Les éclats de l'Étoile », ils vivent dans l'Historique
// (« Novembre et bonus »), ouverts à tout moment, hors classement de la quête.
// Chaque jeu est chargé à la demande pour garder la page d'accueil légère.
export const GAMES = [
    {
        id: 'snowball',
        title: 'Bataille de boules de neige',
        short: 'Boules',
        always: true,
        eyebrow: 'Mini-jeu · hors quête',
        icon: 'snowball',
        unit: 'pts',
        help: 'Vise avec la souris, clique pour lancer. Les cadeaux rapportent gros, et trois touches d’affilée font monter le combo. 45 secondes. P pour la pause.',
        component: lazy(() => import('./SnowballGame'))
    },
    {
        id: 'chorale',
        title: 'La chorale des pingouins',
        short: 'Chorale',
        always: true,
        eyebrow: 'Mini-jeu · hors quête',
        icon: 'music',
        unit: 'notes',
        help: 'Écoute la mélodie, puis répète-la dans l’ordre : clic sur les pingouins ou touches 1 à 4. Une note de plus à chaque tour, 2 fausses notes permises. S pour le son.',
        component: lazy(() => import('./ChoirGame'))
    },
    {
        id: 'fishing',
        title: 'Pêche sur la banquise',
        short: 'Pêche',
        always: true,
        eyebrow: 'Mini-jeu · hors quête',
        icon: 'fish',
        unit: 'pts',
        help: 'Déplace le pingouin à la souris ou avec ← →, clique ou Espace pour lancer la ligne (et la remonter). Évite les méduses ! 60 secondes. P pour la pause.',
        component: lazy(() => import('./FishingGame'))
    },
    {
        id: 'fort',
        title: 'Fort de neige',
        short: 'Fort',
        always: true,
        eyebrow: 'Mini-jeu · hors quête',
        icon: 'castle',
        unit: 'pts',
        help: 'Clique, tire vers l’arrière et relâche pour lancer (ou ← → pour viser, ↑ ↓ pour la force, Espace pour tirer). Fais tomber les bonshommes : 5 forts, les boules restantes rapportent un bonus. P pour la pause.',
        component: lazy(() => import('./FortGame'))
    },
    {
        id: 'flappy',
        title: 'Pingouin volant',
        short: 'Volant',
        always: true,
        eyebrow: 'Mini-jeu · hors quête',
        icon: 'umbrella',
        unit: 'pts',
        help: 'Espace, ↑ ou clic : un coup de parapluie vers le haut. Passe entre les stalactites sans les toucher (les premières sont plus espacées). P pour la pause.',
        component: lazy(() => import('./FlappyGame'))
    },
    {
        id: 'traineau',
        title: 'Livraison en traîneau',
        short: 'Traîneau',
        always: true,
        eyebrow: 'Mini-jeu · hors quête',
        icon: 'house',
        unit: 'pts',
        help: 'La souris (ou ↑ ↓) règle l’altitude, clic ou Espace pour lâcher un cadeau dans la cheminée. Le vent change à chaque maison. P pour la pause.',
        component: lazy(() => import('./SleighGame'))
    },
    {
        id: 'curling',
        title: 'Curling des pingouins',
        short: 'Curling',
        always: true,
        eyebrow: 'Mini-jeu · hors quête',
        icon: 'curling',
        unit: 'pts',
        help: 'Vise à la souris (ou ↑ ↓), maintiens le clic ou Espace pour doser la force, relâche pour lancer. Maintiens à nouveau pendant la glisse pour balayer. Une pierre d’essai guidée, puis 5 pierres. P pour la pause.',
        component: lazy(() => import('./CurlingGame'))
    },
    {
        id: 'guirlande',
        title: 'Guirlande express',
        short: 'Guirlande',
        always: true,
        eyebrow: 'Mini-jeu · hors quête',
        icon: 'bulb',
        unit: 'pts',
        help: 'Glisse depuis une ampoule pour tirer le fil jusqu’à l’ampoule de la même couleur. Les fils ne se croisent pas (passer sur un fil le coupe). Chaque guirlande rallume le sapin ; grille pleine = bonus. P pour la pause.',
        component: lazy(() => import('./GarlandGame'))
    },
    {
        id: 'runner',
        title: 'Saut sur la banquise',
        short: 'Saut',
        always: true,
        eyebrow: 'Mini-jeu · hors quête',
        icon: 'jump',
        unit: 'pts',
        help: 'Espace, ↑ ou clic pour sauter (maintenir pour sauter plus haut), ↓ pour glisser sous les mouettes. P pour la pause.',
        component: lazy(() => import('./RunnerGame'))
    },
    {
        id: 'collegue',
        title: 'Où est mon collègue ?',
        short: 'Foule',
        always: true,
        eyebrow: 'Mini-jeu · hors quête',
        icon: 'search',
        unit: 'pts',
        help: 'Retrouve le pingouin habillé comme la personne demandée avant la fin du chrono. Mauvais pingouin : 2 secondes de pénalité. 5 manches. P pour la pause.',
        component: lazy(() => import('./CrowdGame'))
    },
    {
        id: 'memory',
        title: 'Memory des pingouins',
        short: 'Memory',
        always: true,
        eyebrow: 'Mini-jeu · hors quête',
        icon: 'cards',
        unit: 'pts',
        help: 'Retourne les cartes et retrouve les paires de pingouins de l’équipe. Moins de coups et plus vite = plus de points, et deux paires d’affilée rapportent un bonus de série.',
        component: lazy(() => import('./MemoryGame'))
    },
    {
        id: 'sled',
        title: 'Descente en luge',
        short: 'Luge',
        always: true,
        eyebrow: 'Mini-jeu · hors quête',
        icon: 'sled',
        unit: 'pts',
        help: 'Guide la luge à la souris ou avec ← →. Poissons +10, portes +5, et attention aux sapins et aux rochers : 3 vies. P pour la pause.',
        component: lazy(() => import('./SledGame'))
    },
    {
        id: 'ice',
        title: 'Empilage de glaçons',
        short: 'Glaçons',
        always: true,
        eyebrow: 'Mini-jeu · hors quête',
        icon: 'cube',
        unit: 'pts',
        help: '← → pour déplacer, ↑ pour tourner, ↓ pour accélérer, Espace pour lâcher, P pour la pause. Complète des lignes avant que ça déborde !',
        component: lazy(() => import('./IceStackGame'))
    }
];

// Les jeux des portes de décembre (src/december/calendar.js) : ils s'ouvrent à 9 h le jour de leur porte.
// `porte(id)` ajoute door, from, eyebrow et december. Les grands jeux reçoivent { now, onExit } (onExit : retour à la porte).
const porteLabel = (d) => day(d).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/Paris' });
function porte(game) {
    const p = doorByGame(game.id);
    if (!p) return game;
    return { ...game, door: p.d, from: day(p.d), december: true, tries: p.tries, eyebrow: `Porte ${p.d} · ${porteLabel(p.d)}` };
}
export const MONTS = porte({
    id: 'monts',
    quest: 'monts',
    title: 'Les Monts Givrés',
    short: 'Monts',
    icon: 'mountain',
    unit: 'pts',
    help: '← → courir, Espace sauter (deux fois : double saut), ↓ glisser, X lancer la glace (avec le flocon de givre). Saute sur les monstres, et sur l’éclat du yéti quand il souffle. P : pause.',
    component: lazy(() => import('./monts/MontsGame'))
});

export const REVEILLON = porte({
    id: 'reveillon',
    quest: 'reveillon',
    title: 'Opération Réveillon',
    short: 'Réveillon',
    icon: 'gift',
    unit: 'pts',
    help: 'Clique sur un emplacement (+) pour construire une tour (touches 1 à 4), clique sur une tour pour l’améliorer (U) ou la vendre. Espace : vague suivante tout de suite (bonus), F : vitesse ×2, P : pause. Protège les 10 cadeaux du sapin.',
    component: lazy(() => import('./reveillon/ReveillonGame'))
});

export const CHRONO = porte({
    id: 'chrono',
    quest: 'chrono',
    title: 'Chronoflocon',
    short: 'Chrono',
    icon: 'sled',
    unit: 'pts',
    help: 'Glisse d’une île à l’autre (ou clique deux îles) pour ouvrir une liaison : train sur les ponts de banquise, bateau sur les chenaux, avion entre les pistes. Clique Trains, Bateaux ou Avions en bas (touches 1, 2, 3) pour choisir le véhicule et voir où il peut aller ; recommence sur la même liaison pour y ajouter un véhicule (3 au plus), clique sur une liaison pour en retirer un. Clique sur un véhicule en panne pour le réparer, trois fois sur un iceberg pour le briser. T : traîneau joker, P : pause.',
    component: lazy(() => import('./chrono/ChronoGame'))
});

// La Tour des bonshommes (l'ancien mini-jeu de la tour, devenu un grand jeu) : future porte de décembre, jour à choisir.
// Pas encore dans le calendrier : /tour l'ouvre à tout moment, ?jeu=tower en mode test. Hors bonus et hors classements
// d'ici là (rien ne la liste) ; pour la placer : une porte dans src/december/calendar.js (game: 'tower', tries: 2)
// et TOWER dans DECEMBER_GAMES (porte() lui donnera alors sa date et son sur-titre).
export const TOWER = porte({
    id: 'tower',
    quest: 'tower',
    title: 'La Tour des bonshommes',
    short: 'Tour',
    eyebrow: 'Grand jeu · décembre',
    icon: 'tower',
    unit: 'pts',
    help: 'Clic, Espace ou un doigt : lâcher quand l’objet passe au-dessus de la tour. Maj, ↑ ou la case Réserve : le garder pour plus tard. Gare au niveau à bulle ! P : pause.',
    component: lazy(() => import('./tower/TowerGame'))
});

// L'aventure complète (6 vagues puis le Golem) : hors calendrier, dans l'Historique. Le 24, la porte joue « La nuit du Golem » (GOLEM).
export const ADVENTURE = {
    id: 'aventure',
    quest: 'aventure',
    title: 'L’aventure de Flocon',
    short: 'Aventure',
    eyebrow: 'Grand jeu · hors quête',
    always: true,
    icon: 'gift',
    unit: 'pts',
    help: 'ZQSD ou flèches pour bouger, clic pour lancer une boule de neige (maintenir 1 s : boule glacée), Espace pour la canne à sucre, P pour la pause. Le feu de camp soigne. 6 vagues, puis le Golem de givre : vise son cœur rose quand il brille.',
    component: lazy(() => import('./adventure/AdventureGame'))
};

export const GOLEM = porte({
    id: 'golem',
    quest: 'golem',
    golemOnly: true,
    title: 'La nuit du Golem',
    short: 'Golem',
    icon: 'gift',
    unit: 'pts',
    help: 'ZQSD ou flèches pour bouger, clic pour lancer une boule de neige (maintenir 1 s : boule glacée), Espace pour la canne à sucre, P pour la pause. Esquive ses frappes et vise son cœur rose quand il brille : le dernier éclat est dedans.',
    component: lazy(() => import('./adventure/AdventureGame'))
});

// « La Grande Glissade » (l'ancienne « Banquise glissante » : identifiant `slide` gardé) : grand jeu de décembre,
// pas encore placé dans le calendrier (jour à choisir). /banquise l'ouvre à tout moment pour tester ; hors bonus et hors classements
// en attendant (FUTURS_OFFICIELS dans App.jsx). Le jour venu : sa porte dans src/december/calendar.js et BANQUISE dans DECEMBER_GAMES.
export const BANQUISE = porte({
    id: 'slide',
    quest: 'slide',
    title: 'La Grande Glissade',
    short: 'Glissade',
    eyebrow: 'Grand jeu de décembre',
    icon: 'slide',
    unit: 'pts',
    help: 'Flèches, ZQSD, clic ou doigt glissé : Flocon glisse jusqu’au prochain obstacle. Toutes les paillettes, puis la balise, en un minimum de coups.',
    component: lazy(() => import('./banquise/BanquiseGame'))
});

// « Relais Express » (src/games/relais/) : l'ancien mini-jeu de fusion devenu grand jeu de décembre. Son jour n'est pas
// encore choisi : il n'est ni dans le calendrier ni dans les bonus (FUTURS_OFFICIELS dans App.jsx) ; /relais l'ouvre pour tester.
// Le jour venu, il suffira de l'ajouter à DOORS (calendar.js) et à DECEMBER_GAMES : porte() lui donnera sa porte.
export const RELAIS = porte({
    id: 'relais',
    quest: 'relais',
    title: 'Relais Express',
    short: 'Relais',
    eyebrow: 'Grand jeu · décembre',
    icon: 'parcel',
    unit: 'pts',
    help: 'Sac postal : un objet pour 1 ⚡. Glisse un objet sur son jumeau pour l’objet suivant, puis sur le client qui le demande (ou touche l’objet, puis sa destination). Espace : sac, P : pause.',
    component: lazy(() => import('./relais/RelaisGame'))
});

// « La Farandole de Flocon » (src/games/farandole/) : mini-jeu de décembre façon « Snake », en attente de décision :
// ni dans le calendrier, ni dans les bonus, ni dans les classements (rien ne le liste) ; /farandole l'ouvre pour tester,
// ?jeu=farandole en mode test. Le jour venu : une porte dans src/december/calendar.js (game: 'farandole', tries: 4)
// et FARANDOLE dans DECEMBER_GAMES (porte() lui donnera sa date et son sur-titre).
export const FARANDOLE = porte({
    id: 'farandole',
    quest: 'farandole',
    title: 'La Farandole de Flocon',
    short: 'Farandole',
    eyebrow: 'Mini-jeu · décembre',
    icon: 'fish',
    unit: 'pts',
    help: 'Flèches ou ZQSD (sur téléphone : glisse le doigt ou la croix) : la farandole avance toute seule, tu choisis où elle tourne. Ramasse les poissons, puis entre dans l’arche. Gare aux rochers, à l’eau et à ta propre file ! P : pause.',
    component: lazy(() => import('./farandole/FarandoleGame'))
});

// « Pétards de neige » (src/games/petards/, identifiant `petards`) : mini-jeu de décembre en attente d'un jour.
// Pas dans le calendrier, ni dans les bonus, ni dans les classements (rien ne le liste) tant que le commanditaire
// n'a pas décidé ; /petards l'ouvre à tout moment, ?jeu=petards en mode test. Le jour venu : une porte dans
// src/december/calendar.js (game: 'petards', tries: 2 ou 4) et PETARDS dans DECEMBER_GAMES (porte() fera le reste).
export const PETARDS = porte({
    id: 'petards',
    quest: 'petards',
    title: 'Pétards de neige',
    short: 'Pétards',
    eyebrow: 'Mini-jeu · décembre',
    icon: 'snowball',
    unit: 'pts',
    help: 'Flèches ou ZQSD (la croix sur téléphone) : marcher. Espace (le bouton rouge) : poser un pétard de neige. Il éclate en croix : la gerbe casse les congères et endort les grincheux… et Flocon s’il reste dedans. Tous endormis : l’arche de givre s’ouvre. P : pause.',
    component: lazy(() => import('./petards/PetardsGame'))
});


// « À la queue leu leu » (src/games/mings/, identifiant `mings`) : grand jeu de décembre, jour pas encore choisi :
// ni dans le calendrier, ni dans les bonus, ni dans les classements (FUTURS_OFFICIELS dans App.jsx) ; /mings l'ouvre pour tester.
// Le jour venu : une porte dans src/december/calendar.js (game: 'mings', tries: 2) et MINGS dans DECEMBER_GAMES.
export const MINGS = porte({
    id: 'mings',
    quest: 'mings',
    title: 'À la queue leu leu',
    short: 'Queue leu leu',
    eyebrow: 'Grand jeu · décembre',
    icon: 'mings',
    unit: 'pts',
    help: 'Choisis un rôle en bas (touches 1 à 7), puis clique sur un manchot (le manchot visé est encadré). P ou Espace : pause (on peut donner des rôles en pause), F : accéléré ×2 / ×4, R : recommencer la grotte, C : la cloche du goûter (finir la grotte).',
    component: lazy(() => import('./mings/MingsGame'))
});

export const QUEST_GAMES = [MONTS, REVEILLON, CHRONO, BANQUISE, GOLEM];

// Les missions de décembre (histoire « Le Réveillon de Mamie ») : le gros jeu du jour, à côté du mini-jeu de la porte.
// Pas encore placées dans le calendrier : pour les essayer, ?jeu=boule, ?jeu=stand ou ?jeu=choeur en mode test
// (et ?jeu=papi pour la mission du 23, « L'air de Papi »).
export const BOULE = porte({
    id: 'boule',
    title: 'La grande boule',
    short: 'Grande boule',
    mission: true,
    icon: 'snowball',
    unit: 'pts',
    help: 'Flèches ou ZQSD (ou maintiens le doigt / la souris) pour pousser la boule. Elle grossit sur la neige fraîche, emporte les objets assez petits pour elle et perd de la neige contre les murs. Amène-la sur la place avant la fin des 3 minutes. P pour la pause.',
    component: lazy(() => import('./boule/BouleGame'))
});
export const STAND = porte({
    id: 'stand',
    title: 'Le stand du marché',
    short: 'Stand',
    mission: true,
    icon: 'gift',
    unit: 'pts',
    help: 'Choisis une pelote (1 à 5) puis un modèle (6 bonnet, 7 écharpe, 8 moufles) : Mamie tricote. Tape (clic ou Espace) quand l’aiguille passe dans le vert. Donne le tricot fini au bon client (clic sur le tricot puis sur le client, ou glisser). Caisse en bas à gauche : commander de la laine, ou y glisser un tricot pour le défaire. P pour la pause.',
    component: lazy(() => import('./stand/StandGame'))
});
export const CHOEUR = {
    id: 'choeur',
    title: 'Le chœur du réveillon',
    short: 'Chœur',
    eyebrow: 'Bonus · hors quête',
    always: true,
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
    eyebrow: 'Bonus · hors quête',
    always: true,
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
    pitch: 'Contre-la-montre au pied du Fuji, un circuit de plus chaque jour',
    // un classement par circuit (le jeu les choisit, le panneau Classement les montre) : mêmes noms que CIRCUITS dans la page du jeu.
    // Un circuit de plus chaque jour à 9 h (`from`) : le 2 le mercredi 25 novembre… le 11 le vendredi 4 décembre ; mêmes dates
    // dans la page du jeu et dans classement/api.js (ouvertureCircuit), qui refuse les chronos d'un circuit pas encore ouvert.
    boards: [
        { id: 'fuji', label: "1. Col du Fuji" },
        ...["Le tour du lac", "Les lacets d’Irohazaka", "La route des érables", "Les rizières", "Le col de Hakone",
            "Le serpent de Shirakawa", "L’anneau des lanternes", "La corniche d’Izu", "Le temple de Nikko", "Les mille torii"]
            .map((nom, i) => ({ id: `fuji-${i + 2}`, label: `${i + 2}. ${nom}`, from: new Date(2026, 10, 25 + i, 9, 0) }))
    ],
    // ligne de l'Historique : le circuit sorti aujourd'hui, sinon la date du suivant
    note(now) {
        const nouveau = this.boards.find((b) => b.from && now >= b.from && sameDay(b.from, now));
        if (nouveau) return `Nouveau aujourd’hui : circuit ${nouveau.label}`;
        const suivant = this.boards.find((b) => b.from && now < b.from);
        return suivant ? `Prochain circuit ${dayLabel(suivant)} à 9 h` : null;
    },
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
// Le Train de Noël (prévu le lundi 30) n'est pas sorti en novembre : ce jour-là, seulement le teaser de décembre.
// Sa page (public/jeux/train-de-noel.html) sert à la porte 14, « La Trieuse s’emballe » (TRAIN_TRI).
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
// deuxième jeu du mercredi 25 (enquête, avec la Montgolfière) et du jeudi 26 (adresse, avec la Régate)
export const SAPIN = {
    id: 'sapin', title: 'Le Grand Sapin', short: 'Grand Sapin',
    eyebrow: 'Jeu du jour · jeu. 26 nov.',
    from: new Date(2026, 10, 26, 9, 0),
    icon: 'tree', unit: 'pts', frame: '/jeux/grand-sapin.html',
    pitch: 'De branche en branche jusqu’aux étoiles',
    help: '← → (ou la souris, ou les côtés de l’écran) pour tourner autour du tronc : le lutin rebondit tout seul. Branches mortes, glaçons, ressorts, fusées, et gare aux corbeaux. P pour la pause.',
    component: lazy(() => import('./FrameGame'))
};
export const MOUETTES = {
    id: 'mouettes', title: 'Le théorème des mouettes', short: 'Mouettes',
    eyebrow: 'Jeu du jour · mer. 25 nov.',
    from: new Date(2026, 10, 25, 9, 0),
    icon: 'search', unit: 'pts', frame: '/jeux/mouettes.html',
    pitch: 'Enquête à Brighton, 1891 : qui a volé la démonstration ?',
    help: 'Examine les lieux (loupes), interroge les témoins (bulles), puis « Réfléchir » : chaque déduction juste du premier coup rapporte le plus. Seule ta première enquête compte au classement.',
    component: lazy(() => import('./FrameGame'))
};
export const DAILY_GAMES = [VOL, LANTERNES, FUJI, GOLF, BALLON, MOUETTES, REGATE, SAPIN, TOKYO];
// Fin des jeux du jour : le lundi 30, la place est au teaser (plus de « jeu du jour »)
export const DAILY_UNTIL = new Date(2026, 10, 30);
// le dernier jeu du jour sorti (null avant le premier)
// Les jeux du jour : ceux sortis le plus récemment (deux le vendredi 20), dans l'ordre du registre
export function dailyGames(now = new Date()) {
    if (now >= DAILY_UNTIL) return [];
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
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
// les classements d'un jeu à plusieurs circuits déjà ouverts (tous pour les autres jeux)
export function openBoards(game, now = new Date()) {
    return (game.boards || []).filter((b) => !b.from || now >= b.from);
}


// ================================================================ décembre : les jeux des portes (pages autonomes)
// Chaque variante de décembre réutilise une page de public/jeux/ sous son propre identifiant (?id=…) :
// ses scores et son classement sont séparés de ceux de novembre.
const frame = (game) => porte({ ...game, component: lazy(() => import('./FrameGame')) });
export const COURSE = frame({
    id: 'course', title: 'La course des éclats', short: 'Course', icon: 'sled', unit: 'm',
    frame: '/jeux/course-des-eclats.html?id=course',
    pitch: 'Course sans fin sur la route de glace',
    help: '← → couloir · ↑ sauter · ↓ glisser. Ramasse les éclats, évite le reste.'
});
const circuit = (id, name, slug, title, pitch) => frame({
    id, title, short: name, icon: 'car', unit: '', lowerIsBetter: true, format: chrono,
    frame: `/jeux/col-du-fuji.html?circuit=${slug}&id=${id}`, pitch,
    help: 'Flèches ou souris pour diriger (l’accélérateur est automatique), Espace pour déraper, Maj ou F pour le turbo, ↓ pour freiner. Sur la neige, ça glisse : dérape tôt. Le meilleur temps gagne.'
});
export const CIRCUIT_LAC = circuit('circuit-lac', 'Lac gelé', 'lac', 'Le tour du lac gelé', 'Circuit n° 1 : contre-la-montre sur la glace');
export const CIRCUIT_VILLAGE = circuit('circuit-village', 'Grand Prix', 'village', 'Le Grand Prix du village', 'Circuit n° 2 : entre les chalets, virages serrés');
export const CIRCUIT_QUAIS = circuit('circuit-quais', 'Quais', 'quais', 'Les quais de l’Archipel', 'Circuit n° 3 : ponts, grues et longues lignes droites');
export const CIRCUIT_GOLEM = circuit('circuit-golem', 'Piste du Golem', 'golem', 'La piste du Golem', 'Circuit n° 4 : la descente de glace vers le fort');
export const LIVRAISONS = frame({
    id: 'livraisons', title: 'Livraisons de nuit au village', short: 'Livraisons', icon: 'sled', unit: 'pts',
    frame: '/jeux/tokyo.html?theme=village&id=livraisons', pitch: 'En traîneau à rennes, contre Mamie Banquise',
    help: '↑ gaz, ↓ frein, ← → pour tourner. Anneaux jaunes : récupérer un paquet ; bleus : livrer. Bonshommes grognons et troupeaux de rennes barrent des rues (carte en haut à droite). C : vue haute. Médailles : bronze 400, argent 800, or 1 200.'
});
export const BLINDTEST = frame({
    id: 'blindtest', title: 'Le blind test de la chorale', short: 'Blind test', icon: 'music', unit: 'pts',
    frame: '/jeux/blind-test.html?id=blindtest', pitch: '10 chants de Noël à reconnaître, au plus vite',
    help: 'Écoute l’extrait et choisis le bon titre parmi 4 (clic ou touches 1 à 4). Plus tu réponds vite, plus tu marques ; une série de bonnes réponses donne un bonus. Monte le son !'
});
export const TRAIN_TRI = frame({
    id: 'train-tri', title: 'La Trieuse s’emballe', short: 'Trieuse', icon: 'train', unit: 'pts',
    frame: '/jeux/train-de-noel.html?id=train-tri', pitch: 'Aiguillages : chaque wagon à la gare de sa couleur',
    help: 'Clique (ou touche) une pastille dorée pour basculer l’aiguillage ; 1 à 5 au clavier. La flèche montre la sortie que prendra le prochain train.'
});
export const REGATE_COLIS = frame({
    id: 'regate-colis', title: 'La régate des colis', short: 'Régate', icon: 'sail', unit: '', lowerIsBetter: true, format: chrono,
    frame: '/jeux/regate.html?id=regate-colis', pitch: 'Tirer des bords autour des colis à la dérive',
    help: '← → pour barrer (ou maintenir le clic à gauche, à droite). Face au vent, le bateau s’arrête : tire des bords à 45°. C : vue du dessus.'
});
// Porte 16 : « Le village en devinettes », enquête à énigmes illustrées sur l’Archipel du Tri (page autonome, 2 essais officiels).
// Le site lui donne le numéro d’essai (?essai=N, voir App.jsx) : l’essai 1 et l’essai 2 posent l’autre énigme de chaque habitant.
export const ENIGMES = frame({
    id: 'enigmes', title: 'Le village en devinettes', short: 'Énigmes', icon: 'search', unit: 'pts',
    frame: '/jeux/enigmes.html?id=enigmes', withEssai: true, pitch: 'Enquête : cinq énigmes illustrées, puis le bon colis à ouvrir',
    help: 'Cinq énigmes du port, puis le colis qui cache l’éclat. Chaque erreur baisse la valeur de l’énigme ; les indices coûtent des flocons. Entrée : proposer · H : indice.'
});
export const VOL_NORD = frame({
    id: 'vol-nord', title: 'Vol de nuit vers le nord', short: 'Vol de nuit', icon: 'plane', unit: 'pts',
    frame: '/jeux/vol-du-soir.html?id=vol-nord', pitch: 'Jet de Noël : couronnes d’aurore et refuges dorés',
    help: 'Clic maintenu ou Maj : turbo. F ou clic droit : larguer un cadeau. 3 minutes : enchaîne les couronnes, ne livre que les refuges dorés sur ta route.'
});
export const LANTERNES_FORT = frame({
    id: 'lanternes-fort', title: 'Les lanternes du fort', short: 'Lanternes', icon: 'lantern', unit: 'pts',
    frame: '/jeux/lanternes.html?id=lanternes-fort', pitch: 'Logique : rallumer toutes les lanternes du fort',
    help: 'Clique (ou touche) une lanterne : elle change d’état, et ses voisines aussi (haut, bas, gauche, droite). Allume tout le jardin avec le moins de gestes possible. R pour recommencer.'
});
// Les 18 jeux des portes, dans l'ordre du calendrier
const BY_ID = {};
export function decemberGames() {
    return DOORS.map((p) => BY_ID[p.game]).filter(Boolean);
}

export const FREE_GAMES = [CULTURE, GEO, ...DAILY_GAMES];

export const DECEMBER_GAMES = [COURSE, CIRCUIT_LAC, STAND, MONTS, LIVRAISONS, CIRCUIT_VILLAGE, BLINDTEST, BOULE, REVEILLON,
    TRAIN_TRI, REGATE_COLIS, ENIGMES, CIRCUIT_QUAIS, CHRONO, VOL_NORD, CIRCUIT_GOLEM, LANTERNES_FORT, GOLEM];
DECEMBER_GAMES.forEach((g) => { BY_ID[g.id] = g; });

export const ALL_GAMES = [...GAMES, QUIZ, ...FREE_GAMES, CANDLES, ...DECEMBER_GAMES, BANQUISE, ADVENTURE, TOWER, CHOEUR, PAPI, ...(DECEMBER_GAMES.includes(RELAIS) ? [] : [RELAIS]), ...(DECEMBER_GAMES.includes(FARANDOLE) ? [] : [FARANDOLE]), ...(DECEMBER_GAMES.includes(PETARDS) ? [] : [PETARDS]), ...(DECEMBER_GAMES.includes(MINGS) ? [] : [MINGS])];

export function getGame(id) {
    return ALL_GAMES.find((g) => g.id === id) || null;
}

export function isUnlocked(game, advent, now = new Date(), ctx = {}) {
    if (!game) return false;
    if (game.always) return true;
    if (game.birthdayOnly) return !!ctx.isBirthday;
    if (game.from) return now >= game.from;
    return false;
}

export function formatScore(game, score) {
    if (score == null) return '—';
    if (game.format) return game.format(score);
    return `${score} ${game.unit}`;
}
