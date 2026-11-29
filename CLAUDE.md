# 30years : le site des anniversaires de l'équipe

Ce fichier donne le contexte du projet à Claude Code. Le reste de la doc est dans le code (commentaires en français).

## L'essentiel

- C'est **d'abord un site d'anniversaires** pour les collègues : prochain anniversaire, compte à rebours, liste des suivants. Les jeux sont un bonus, jamais au premier plan.
- Une seule page plein écran, **jamais de scroll** (la molette sert uniquement aux gags des pingouins).
- Textes de l'interface en **français**, ton doux et complice, jamais robotique.
- Les pingouins sont des **personnages originaux** du projet. Ne pas dessiner ni imiter de personnages connus (Pingu, etc.).

## Stack et commandes

- Vite 5 + React 18 + Tailwind 3 (gardé pour le reset) ; le style est dans `src/styles/app.css` (variables CSS du thème).
- `npm run dev` : serveur local (http://localhost:5173). `npm run build` : version de production dans `dist/`.
- **Mode test** (`__TEST_MODE__`, défini dans `vite.config.js`) : actif avec `npm run dev` et sur les préversions Cloudflare
  (toute branche sauf `main`, détectée par `CF_PAGES_BRANCH`). Il ajoute un bouton « Test » en bas à gauche
  (`src/components/TestPanel.jsx` : tous les jeux sans attendre leur porte, dates prêtes, effacer les records),
  `?date=2026-12-10T15:00` pour simuler une date et `?jeu=<id>` qui ouvre n'importe quel jeu.
  Sur `main`, rien de tout ça n'est compilé : la production reste verrouillée.

## Branches et mise en ligne (Cloudflare Pages, offre gratuite, site statique)

- `main` = production, publiée sur https://30years.pages.dev
- `dev` = travail en cours, publiée en prévisualisation sur https://dev.30years.pages.dev
- Travailler sur `dev`. Pour publier : `git checkout main && git merge dev && git push && git checkout dev`.
- Presque aucun serveur : tout tourne dans le navigateur, records personnels dans le `localStorage` (`30years:best:<id>`).
  Seule exception : les classements en ligne (voir « Classements en ligne » plus bas), servis sous `/api/` par Pages Functions + D1, offre gratuite.

## Organisation du code

- `src/utils/birthdayLogic.js` : la liste des anniversaires (`{ name, date: 'JJ-MM' }`, pas d'année, pas d'âge affiché).
- `src/utils/advent.js` : les 25 portes du calendrier de l'Avent (affiché par défaut en décembre, verrouillé sinon).
  Vue Avent allégée : à droite, seulement la tuile des mini-jeux (et un rappel cliquable le jour d'un anniversaire) ;
  la liste des prochains anniversaires reste dans l'onglet « Anniversaires ».
- `src/utils/theme.js` : saisons × moment de la journée × météo (Open-Meteo).
- `src/december/` : décembre 2026, la source de vérité du calendrier et de la grande quête.
  - `calendar.js` : un mini-jeu par jour ouvré (jamais le week-end), les 4 épisodes de la quête (`QUEST` : 1er, 4, 9 et 15 décembre),
    les films (`FILMS`) et `NOEL_DAY` (18/12) : vidéo « Joyeux Noël en avance » à la place d'un jeu le 24.
  - `seed.js` : « scénario du jour » : graine = date de Paris + identifiant du jeu (même partie pour tout le monde le même jour).
    Tout l'aléatoire qui change une partie passe par `dailyRng` ; `Math.random` est réservé au cosmétique.
  - `quest.js` : progression (`30years:quest`), épisode ouvert à sa date ET après le précédent, ou de toute façon à J+2 ;
    final jamais verrouillé ; « Passer » après 3 échecs ; code de passage de 4 lettres pour un autre navigateur ; score officiel = premier essai du jour.
  - `results.js` : écran de fin commun (détail du score, mention S/A/B/C, record, code de vérification).
- `src/components/QuestModal.jsx` : la carte de la quête (bouton « La quête » de l'en-tête en décembre), le film, les éclats de givre.
- `public/film/` : les films de la quête (liste et dates : `FILMS` dans `calendar.js`). Le prologue (v3 « conte », 2 min 20, le 1er décembre)
  puis une cinématique d'environ 1 min avant chaque épisode (`chapitre2` le 4, `chapitre3` le 9, `chapitre4` le 15) : le méchant précédent vaincu,
  le dérèglement causé par le suivant, Flocon qui part l'affronter ; enfin `noel` le 18 (épilogue « Joyeux Noël » et générique avec les prénoms de l'équipe :
  à mettre à jour dans `TEAM` de `tools/film/v3/film_noel.js` si l'équipe change). Sources (dessinées en code) dans `tools/film/` (v3 et épisodes dans `tools/film/v3/`).
  Un film ne s'ouvre qu'à sa date ET une fois le palier d'avant réussi ou passé (`after`, `filmState` dans `quest.js`, sans ouverture à J+2).
  `FilmPromo.jsx` annonce le film débloqué le plus récent tant qu'il n'est pas vu ; `FilmPlayer.jsx` le joue en pleine page dans la fenêtre
  (pas de plein écran), vidéo aux bords arrondis ; la carte de la quête les liste tous.
- `src/games/index.js` : le registre des jeux.
  - `GAMES` : les mini-jeux de l'Avent, débloqués porte par porte en décembre (jours ouvrés : 1-4, 7-11, 14-18, 21, 22).
    Dont `guirlande` (porte 10, `GarlandGame.jsx` : relier les ampoules, grilles du jour) et `relais` (porte 16, `RelayGame.jsx` : jeu de fusion au relais colis, 3 min).
  - `MONTS` (« Les Monts Givrés », `src/games/monts/`) : épisode 1 de la quête, le 1er décembre. Plateforme en 3 niveaux + yéti (~4 min),
    tronçons de niveaux tirés par la graine du jour, mode tranquille, contrôles tactiles. `/monts` l'ouvre pour tester ; console : `window.monts`.
  - `REVEILLON` (« Opération Réveillon », `src/games/reveillon/`) : épisode 2, le 4 décembre. Défense du sapin (~4 min) : une carte par jour (graine),
    8 vagues (nuit : mimiques révélées par le phare, blizzard, monstres pressés), boss qui se coupe en trois, 10 cadeaux, 4 tours × 3 niveaux,
    9 emplacements dont 2 près du sapin ; les chauves-souris volent en ligne droite vers le sapin, les biscuits sprintent quand on les touche.
    Score = 500/cadeau + monstres + 20/s d'avance (« Vague suivante ») + poissons restants. Réglage global : `HP_SCALE`. `/reveillon` ; console : `window.reveillon`.
  - `CHRONO` (« Chronoflocon », `src/games/chrono/`) : épisode 3, le 9 décembre. Gestion du centre de tri (~4 min) : glisser d'une île à l'autre
    (ou deux clics) ouvre une liaison (train sur les ponts de banquise dessinés entre les îles, bateau sur les chenaux, avion entre les pistes : `LINKS`) ;
    cliquer Trains/Bateaux/Avions dans le dépôt (touches 1-3) choisit le véhicule et allume ses trajets possibles ; cliquer une liaison
    en retire un véhicule (jusqu'à 3 par liaison) ; les colis suivent le plus court chemin tout seuls. Tutoriel guidé en 4 étapes au premier Matin,
    îles « À relier » signalées en rouge. Événements qui demandent d'agir : panne (cliquer le véhicule), iceberg (3 clics), pont fendu (ses trains
    reviennent au dépôt, 18 s sans pont), plus brouillard, tempête, rush de 10 colis et aurore.
    3 tournées (50/70/80 s, réseau conservé, un renfort à choisir entre deux). Le Soir est surchargé : heure de pointe (`peak` dans `ROUNDS`,
    bande rouge sur la frise) où les colis arrivent presque trois fois plus vite ; il donne un bateau et un avion pour relier Aurore.
    Humeur : baisse pour chaque colis qui attend plus de 11 s (plus encore après 22 s) et dès que plus de 8 colis attendent, au plus 3,5 points/s ;
    un colis livré en retard la remonte peu. À zéro : Mamie envoie un traîneau une fois, puis sursis de 8 s, puis on rejoue la tournée ;
    le Matin ne se perd pas. Express dorés, Radio Banquise (événements annoncés 8 s avant), traîneau joker. Mentions : S 8500, A 6500, B 4500.
    Score = (colis × 15 + rapidité + express × 50) × (1 + 0,4 × humeur) + 150 si le joker est gardé. `/chrono` ; console : `window.chrono`.
  - `ADVENTURE` (« L'aventure de Flocon », `src/games/adventure/`) : le grand final, épisode 4 de la quête (15 décembre). 6 vagues au nombre de monstres fini,
    puis le Golem (au plus 12 mini-golems), graine du jour, bonus de temps, écran de fin commun, « Reprendre la vague » après un K.O.
  - `QUIZ` (« Qui fête quand ? », `always`) : ouvert toute l'année depuis la liste des anniversaires.
  - `CANDLES` (« Souffle les bougies », `birthdayOnly`) : bouton du compte à rebours, uniquement le jour J.
  - `FREE_GAMES` : jeux libres sans lien avec les pingouins ni le calendrier : `CULTURE` (« Le Grand Quiz », 9 thèmes + « Le Juste Titre »),
    `GEO` (« Où est-ce ? », placer villes et villages sur la carte de France) et les jeux du jour (`DAILY_GAMES`).
    Ce sont des pages autonomes dans `public/jeux/` affichées dans un cadre (`FrameGame.jsx`, plein écran autorisé) ;
    elles renvoient leur score par `postMessage` (`{ type: '30years:score', game, score }`). Le record du site ne compte que les parties
    solo de 10 questions de culture G / de 10 lieux. Contours de la carte : IGN Admin Express via france-geojson (Licence ouverte).
  - Jeux du jour (`DAILY_GAMES`, un par jour ouvré du 20 au 30/11/2026, deux le 20 : `VOL` et `LANTERNES`) : chacun a une date `from`
    (9 h, heure du navigateur) et s'ouvre seul, sans mise en ligne ce jour-là (`isUnlocked`) ; `dailyGames(now)` = ceux sortis en dernier. Ajouter un jeu : sa page dans `public/jeux/`,
    son entrée dans `src/games/index.js` (avec `from`) et son score maximal dans `JEUX` (`classement/api.js`).
    `VOL` (« Vol du soir », 20/11) : `public/jeux/vol-du-soir.html`, jet de Noël en 3D pixel (three.js r149 servi par le site :
    `public/jeux/lib/three.min.js`), mission de 3 min, console `window.vol` (`startMission()`, `bot(n)`, `endMission()`).
    `FUJI` (« Col du Fuji », 23/11) : `public/jeux/col-du-fuji.html`, contre-la-montre de 3 tours (trois couleurs, mêmes performances),
    fantôme du meilleur chrono (`col-du-fuji:fantome:1`) ou « fantôme du col » simulé au chargement ; score = temps en centièmes
    (`lowerIsBetter`, `format`, `CHRONOS.fuji`) ; console `window.fuji` (`setup('race')`, `bot(n, { k, turbo, drift })`, `state()`).
    Les jeux suivants partagent `public/jeux/lib/pixel.js` (rendu basse résolution + palette, ATH, messages, pas fixe, son, styles communs,
    `Pixel.report(jeu, score)`). `GOLF` (« Golf au couchant », 24/11) : `public/jeux/golf-au-couchant.html`, 6 trous de mini-golf
    (`HOLES` : couloir, pentes, rochers, sable, eau), physique sans hasard ; points par trou (trou en un 500, birdie 400, par 300…) ;
    console `window.golf` (`simulate(x, z, angle, puissance)`, `play(angle, puissance)`).
    `BALLON` (« La Montgolfière », 25/11) : `public/jeux/montgolfiere.html`, logique au tour par tour sur un plateau 9×9 :
    monter, descendre ou attendre, chaque étage (1 à 4) a son vent (parfois différent à l'ouest et à l'est). 5 ciels générés
    chaque jour (`Pixel.daySeed`), le plus court trajet calculé par parcours en largeur (`solve`) sert d'objectif ;
    400 par ciel à l'objectif, −40 par tour en plus, + 1 point par seconde sous 10 min. Console `window.ballon` (`autoplay()`).
    `REGATE` (« Régate du lac », 26/11) : `public/jeux/regate.html`, dériveur autour de 3 bouées : vitesse selon l'angle au vent
    (zone interdite sous 40°), risées et vent qui oscille tirés de la date ; temps en centièmes (`CHRONOS.regate`), fantôme du jour.
    Console `window.regate` (`setup('race')`, `bot(n)`).
    `TOKYO` (« Livraisons de nuit à Tokyo », 27/11) : `public/jeux/tokyo.html`, scooter dans un quartier 7×7 (sens uniques,
    rues en travaux, voitures qui roulent à gauche) ; 18 commandes du jour à récupérer puis livrer en 3 min (2 au plus à la fois),
    100 + 3 points par seconde d'avance, 50 en retard, −10 / s à contresens. Console `window.tokyo` (`start()`, `bot(n)`).
    `TRAIN` (« Le Train de Noël », 30/11) : `public/jeux/train-de-noel.html`, un tunnel, 5 aiguillages, 6 gares de couleur ;
    40 trains du jour (`SEQ`, la même suite pour tout le monde) de plus en plus rapprochés ; 100 par bonne gare + 10 par train
    de série (jusqu'à +100). Console `window.train` (`autoplay(n)` : aiguilleur parfait).
  - `LANTERNES` (« Les Lanternes », 20/11) : `public/jeux/lanternes.html`, logique façon « lumières » : toucher une lanterne inverse
    elle et ses voisines en croix ; 5 jardins du jour (3×3 à 5×5), objectif = solution la plus courte (algèbre dans le corps à deux éléments).
  - Où on les trouve : deux tuiles sous la liste « Ensuite » (`GameTiles.jsx` : les jeux du jour ; s'il n'y en a qu'un, « Historique »),
    bouton « Historique » de l'en-tête (`GamesList.jsx` : tous les jeux de novembre, jouables après leur jour),
    menu « Jeux » de l'en-tête sur téléphone (la colonne de droite y est masquée), tuile des mini-jeux en décembre ;
    bandeau du 18/11 à 9 h au 30/11 (`GamesNews.jsx` + `src/utils/gamesNews.js`, qui remplace le bandeau de la cave) : Le Grand Quiz et Où est-ce ?,
    puis le jeu du jour ; fermé ou joué, il ne revient qu'avec le jeu suivant (`30years:jeux-news` = `vu:<id>`).
  - Les adresses `/aventure`, `/monts`, `/reveillon`, `/chrono`, `/quiz` et `/bougies` ouvrent ces jeux à tout moment pour tester ;
    `/culture` et `/ou-est-ce` ouvrent les jeux libres (adresses à partager).
- Missions de décembre (`MISSION_GAMES` dans `src/games/index.js`, histoire « Le Réveillon de Mamie », en cours) : le gros jeu du jour,
  à côté du mini-jeu de la porte. Pas encore placées dans le calendrier : `?jeu=boule`, `?jeu=stand`, `?jeu=choeur`, `?jeu=papi` en mode test.
  Elles sont dessinées au crayon comme les films : `src/games/crayon/kit.js` est GÉNÉRÉ depuis `tools/film/crayon/engine.js` et `cast.js`
  (`node tools/film/crayon/build-game-kit.mjs`) ; `src/games/crayon/sprites.js` peint les sprites une fois, hors écran (jamais dans la boucle).
  - `BOULE` (« La grande boule », 1er déc., `src/games/boule/`) : vue de dessus, pousser une boule de neige jusqu'à la place ; elle grossit sur la neige
    fraîche, emporte les objets assez petits, perd de la neige contre les murs. Village du jour (graine). Score = diamètre × 10 (× 0,5 sans arrivée)
    + objets + 10/s d'avance. Console : `window.boule` (`bot()`, `game` pour avancer la partie à la main).
  - `STAND` (« Le stand du marché », 2 déc., `src/games/stand/`) : pelote + modèle, tricot en rythme (zone verte), servir le bon client ; caisse :
    commander de la laine ou défaire un tricot. 3 heures de marché, clients du jour. Score = sous × 5 + ravis × 15 + série × 20. Console : `window.stand`.
  - `CHOEUR` / `PAPI` (« Le chœur du réveillon », 3 déc., et « L'air de Papi », 23 déc., `src/games/choeur/`) : jeu de rythme à 3 voix, son synthétisé
    en direct (Web Audio, horloge du son = horloge de la partie), chants originaux ; l'air de Papi reprend le thème des films. Deux classements séparés.
    Console : `window.choeur` (`autoplay(0.9)`, `noAudio = true` pour les tests sans son).
- `src/games/GameCanvas.jsx` : moteur commun des jeux canvas (boucle, mise à l'échelle, clavier, souris, tactile).
  `fixedStep` : mise à jour à pas fixe de 1/120 s (obligatoire pour les jeux de décembre, sinon la partie dépend de la fréquence de l'écran).
  Les gestionnaires `pointer*` reçoivent l'identifiant du doigt (multi-touch).
- Vue Speed Dial de Vivaldi : `?dial`, `/dial`, ou fenêtre de 480 px de côté ou moins (`src/components/Dial.jsx`).
- `src/envers/` : « L'Envers », la cave sous la page (du 12 au 30/11/2026 inclus, tous les jours).
  - Passage : trois coups de molette vers le bas (ou trois glissés vers le haut sur téléphone) en moins de 4 s, géré dans `App.jsx`.
  - Annonce du 12 au 18/11 à 9 h : bandeau `NewsBanner.jsx` et pastille « Nouveau ! » dans la vue Vivaldi (`config.js`).
  - `engine.js` : chute d'introduction, exploration à la lampe en vue de dessus (4 salles : crypte et potions côté Halloween, atelier et sapin côté Noël ;
    déplacement libre aux flèches ou au doigt, lumière arrêtée par les murs, carte en brouillard, objectif 85 % éclairé + 11 lettres), fin (message, citrouille qui gèle, micro doré et « IT’S… TIIIIIMEEEE ! », remontée).
  - Mécaniques (partie de moins de 5 min) : portes de glace (il faut la bougie de l'atelier) et toiles (les ciseaux du sapin),
    4 lettres cachées dans des objets (Espace ou bouton « Fouiller » près d'un ✦), pile de lampe qui s'use (piles à ramasser),
    3 fantômes-citrouilles qui volent la dernière lettre dans le noir et la recachent ailleurs (la lampe les fait fuir).
  - `Puzzle.jsx` : remettre TRICK OR TREE dans l'ordre. Progression gardée dans `localStorage` (`30years:envers`), record de temps `30years:best:envers`.
  - `art/` : décors SVG générés depuis les maquettes du canevas de design (Page 2) ; `level-top.json` = salles, couloirs, obstacles, lumières, lettres.
  - En mode test : `/envers` ouvre la cave, le panneau « Test » a un bouton dédié, la console expose `window.envers` (`revealAll()`, `grabAll()`, `openDoors()`, `setBattery(n)`).

## Classements en ligne (Cloudflare Pages Functions + D1, gratuits)

- `functions/api/[[route]].js` : toutes les adresses `/api/…` ; le code est dans `classement/api.js` (testable hors Cloudflare).
  Seules ces adresses font tourner du code (Cloudflare génère `_routes.json`) ; le reste du site reste statique et gratuit.
- `classement/schema.sql` : tables `joueurs` (pseudo + empreinte du code de récupération), `cles` (une clé par navigateur, en empreinte),
  `scores` (chaque partie, date de Paris) et `records` (meilleur score par joueur et par jeu). Ni e-mail ni adresse IP.
- Côté site : `src/utils/leaderboard.js` (client, pseudo + clé dans `30years:joueur`) et `src/components/Leaderboard.jsx`
  (panneau « Classement » de la fenêtre de jeu). En fin de partie (score > 0), le panneau s'ouvre : sans pseudo, il le demande une fois
  en montrant la place qu'aurait ce score ; ensuite chaque score part tout seul. Onglets « Toujours » et « Aujourd'hui »
  (jeux de la quête : premier essai du jour, comme le score officiel). Si l'API ne répond pas (`npm run dev`, base absente), rien ne s'affiche.
  Avant chaque jeu (`GameModal.jsx`) : sans pseudo, `PseudoGate.jsx` le demande d'abord (« Jouer sans pseudo » : plus demandé jusqu'au
  prochain chargement). Avant certains jeux, une question à quelqu'un (`src/utils/avis.js` + `AvisPopup.jsx`, ex. « Laura, tu as pensé quoi
  de Hunger Games du coup ? » avant les jeux du 20/11) : 5 étoiles + commentaire, `POST /api/avis`, table `avis` créée par l'API à la
  première réponse ; lecture : `SELECT * FROM avis ORDER BY id DESC;` dans la console D1, ou `POST /api/admin { "action": "avis" }`.
  Podium (les 3 premiers en marches) puis la suite de la liste ; classement en direct : rechargé toutes les 20 s tant que le panneau est ouvert
  et l'onglet visible, lignes qui changent en surbrillance, arrêt après 5 min sans changement (repart au retour sur l'onglet).
- La cave a son classement (`ENVERS_BOARD` dans `src/envers/config.js`, le meilleur temps gagne, `CHRONOS` dans `classement/api.js`) :
  fenêtre `BoardModal.jsx` ouverte à la remontée.
- Bouton « Classements » de l'en-tête (ordinateur ; menu « Jeux » sur téléphone ; bouton du bandeau des jeux tant qu'il est affiché, car il le recouvre) :
  `BoardModal.jsx` avec une pastille par jeu (`boardGames` dans `App.jsx` : la cave, le jeu du jour (ouvert par défaut), les autres jeux libres sortis, le quiz, les bougies,
  puis les jeux de décembre déjà ouverts). Sans pseudo, un record déjà fait dans ce navigateur est montré en « Toi ? » avec sa place,
  et choisir un pseudo l'envoie (import).
- Anciens records : `importerRecords()` envoie les `30years:best:<jeu>` du navigateur (`POST /api/import`, classement « Toujours » seulement,
  le meilleur est gardé) juste après le premier pseudo, ou au chargement du site pour ceux qui en avaient déjà un (une fois par pseudo, `30years:import:2` : le « :2 » a relancé l'import pour tous après la baisse du temps minimal de la cave à 10 s).
- Garde-fous : score maximal par jeu (`JEUX` dans `classement/api.js`, à compléter pour un nouveau jeu), 20 parties par joueur et par 10 min,
  mots interdits dans les pseudos, captcha Turnstile à la création d'un pseudo si `TURNSTILE_SITEKEY` + `TURNSTILE_SECRET` sont définis.
- Réglages Cloudflare (une fois) : deux bases D1 (`30years-scores` pour la production, `30years-scores-dev` pour les préversions),
  `classement/schema.sql` collé dans leur console ; projet Pages > Settings > Bindings : D1 sous le nom `DB` ;
  variables `TURNSTILE_SITEKEY`, `TURNSTILE_SECRET` (chiffrée) et `ADMIN_KEY` (chiffrée).
- Administration : `POST /api/admin` avec l'en-tête `X-Admin-Key`, `{ "action": "effacer-pseudo", "pseudo": "…" }`
  ou `{ "action": "effacer-scores", "pseudo": "…", "jeu": "…" }`.
- Tester sans Cloudflare : `node tools/classement/test.mjs` (API sur une base en mémoire) ;
  `npm run build && node tools/classement/serveur.mjs` sert `dist/` + l'API sur http://localhost:8788 (Node 22 ou plus).

## Règles à respecter

- Performance : pas de `backdrop-filter`, animations en `transform`/`opacity`, décor masqué pendant un jeu (`.app.is-gaming`),
  sprites des jeux dessinés une fois dans un canvas hors écran. Viser 60 images/s.
  Dans les boucles de jeu : pas de `shadowBlur`, pas de dégradé recréé à chaque image (décors préparés hors écran), halos en image.
- Jeux de décembre : une partie dure 2 à 6 minutes maximum, et chaque jeu affiche un score détaillé pour se comparer entre collègues.
- Git depuis le PC du commanditaire (Windows, fins de ligne CRLF) : committer avec `git -c core.autocrlf=true`.
- Le bouton « Souhaiter un joyeux anniversaire » n'est actif que le jour J.
- Tester les jeux : en mode test, la console expose `window.flocon` (aventure, ex. `flocon.startWave(10)` pour le boss),
  `window.fort`, `window.traineau`, `window.foule`, `window.chorale`, `window.bougies`, `window.guirlande` (`solve()`) et `window.relais`.
- Calendrier : les portes sans jeu ont un texte vide (`null` dans `src/utils/advent.js`) en attendant les vrais textes.
- Ne pas committer `preview-local/` ni `design demos/`.
