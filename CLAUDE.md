# 30years : le site des anniversaires de l'équipe

Ce fichier donne le contexte du projet à Claude Code. Le reste de la doc est dans le code (commentaires en français).

## L'essentiel

- C'est **d'abord un site d'anniversaires** pour les collègues : prochain anniversaire, compte à rebours, liste des suivants. Les jeux sont un bonus, jamais au premier plan.
- Une seule page plein écran, **jamais de scroll** (les gags des pingouins à la molette ont été retirés, demande du commanditaire, 24/12).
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
- `dev` = travail en cours. Pas de mise en ligne automatique de `dev` (dit par le commanditaire, 12/12) : https://dev.30years.pages.dev
  ne suit pas chaque envoi, ce n'est pas une panne. Seul `main` a un contrôle « Cloudflare Pages ».
- Travailler sur `dev`. Pour publier : `git checkout main && git merge dev && git push && git checkout dev`.
- Presque aucun serveur : tout tourne dans le navigateur, records personnels dans le `localStorage` (`30years:best:<id>`).
  Seule exception : les classements en ligne (voir « Classements en ligne » plus bas), servis sous `/api/` par Pages Functions + D1, offre gratuite.

## Organisation du code

- `src/utils/birthdayLogic.js` : la liste des anniversaires (`{ name, date: 'JJ-MM' }`, pas d'année, pas d'âge affiché).
- `src/utils/advent.js` : les 25 portes du calendrier de l'Avent (vue « Avent » par défaut en décembre, verrouillée sinon).
- Accueil de décembre (vue « Avent » ; le 24 et le 25 ne font qu’une case, « 24 & 25 », sur la pellicule) : « La Pellicule, version Noël », `src/components/Pellicule.jsx` + `src/styles/noel.css` (tout sous `.noel`),
  données des 31 jours dans `src/december/pellicule.js` (`decemberDays` : porte, état `ferme` / `jour` / `fait` / `rattraper`, anniversaires).
  En grand l'affiche de l'épisode du jour choisi, son titre, son résumé (italique) ; trois étiquettes : le film (regarder / revoir),
  le jeu (jouer, essais officiels), le classement (podium officiel de la porte et ta place, `src/hooks/usePodium.js` : vraie API, cache 1 min,
  « Le classement ne répond pas » sans API ; le 25, celui de la quête). À droite la carte des anniversaires (celui du jour choisi, sinon le prochain ;
  bouton « Souhaiter » le jour J ; les 4 suivants, « Noël » exclu ; lien vers l'agenda). En bas la pellicule des 31 jours sous une guirlande
  (`NoelDecor.jsx` : neige, guirlande, bougie) : chiffre doré = éclat rapporté, pointillé rouge = à rattraper, petite case = week-end,
  paquet rouge = anniversaire un jour sans porte. Choisir un jour (clic, flèches ← →) le montre ; une porte pas encore ouverte n'a ni titre
  ni résumé (« Prochainement », et « aujourd'hui à 9 h » pour la porte du jour avant 9 h). En haut : la météo de Paris (icône + température, `Meteo`),
  Épisodes, Classements, Novembre (jeux de novembre et bonus), ta place au classement général (« 5e au général », aussi sur téléphone ; avec un pseudo classé),
  jauge d'éclats (la quête) ; sous le jour choisi, une ligne « Classement général : tu es 5e sur 12 (180 pts) » (ou qui mène) ouvre la pastille « Général » ; plus de lien « Anniversaires » (demande du commanditaire). Polices Fraunces, Lora (italique) et Inter (Google Fonts).
  Ordinateur : rien ne défile (sauf la pellicule, de côté) ; téléphone (≤ 900 px) : la page défile, la pellicule reste en haut ; paysage : l'affiche
  passe en fond. `AdventCalendar.jsx` et `GamesTile.jsx` (l'ancien accueil de décembre) ne sont plus utilisés.
- « Beesong du jour » (demande du commanditaire, 23/12) : petite carte verte au-dessus du classement, `src/components/MusiqueDuJour.jsx` + `src/styles/musique.css`.
  Une ligne par jour dans `src/december/musiques.js` (numéros Deezer, Spotify, YouTube) ; pas de ligne, pas de carte. L'extrait officiel de 30 s et la pochette viennent de Deezer par
  `GET /api/musique?id=` (`classement/musique.js`, l'adresse du mp3 expire : ne jamais la figer). « En entier » ouvre les lecteurs intégrés. Jamais de son sans clic ; il s'arrête à l'ouverture d'un jeu ou d'un film.
  Porte 24 : l'épisode et le jeu empilés, le film final en grand au milieu, Beesong puis classement à droite (disposition 1, choisie par le commanditaire). La manette marque la tuile du jeu.
- Téléphone (≤ 640 px, debout) : `src/styles/telephone.css`, après `noel.css` : affiche en plein écran, bouton doré de l'épisode, tuiles vives, podium à trois marches, jours en barre collée en bas (demande du commanditaire, 24/12).
- Ordinateur (≥ 901 px) : les mêmes tuiles vives dans `src/styles/tuiles-pc.css`, après `noel.css` et `telephone.css` (demande du commanditaire, 24/12).
- `src/utils/theme.js` : saisons × moment de la journée × météo (Open-Meteo).
- `src/december/` : décembre 2026, « Les éclats de l'Étoile », la source de vérité du calendrier et de la quête.
  - `calendar.js` : `DOORS`, une porte par jour ouvré du 1er au 24 (18 portes, rien le week-end), chacune avec UN jeu (`game`),
    ses essais officiels (`tries` : 2 pour les grands jeux et missions, 4 sinon), ses éclats (`shards` : 1, ou 3 le lundi pour le week-end,
    24 en tout), son île (`island`) et son épisode (n° = rang de la porte ; 19 = le film final du 25). Ouverture à 9 h, heure de Paris (`day(d)`).
    Tout reste jouable jusqu'au 8 janvier (`QUEST_UNTIL`). L'API des classements importe aussi ce fichier.
  - `quest.js` : progression (`30years:quest`) : `tries[jeu]` (les essais dans l'ordre : score, ou `null` pour une partie en cours ou abandonnée),
    `encours[jeu]` (rang de la partie en cours), `done`, `eps` (épisodes vus).
    **Toute partie commencée compte** (demande du commanditaire, 3/12) : chaque jeu de porte signale le début d'une partie
    (`api.reportStart()` de `GameCanvas` pour les jeux du site, hors mode tranquille ; `Pixel.depart(jeu)` ou
    `postMessage { type: '30years:start', game }` pour les pages en cadre, seulement la course chronométrée du lac, pas les essais libres) ;
    `App.jsx` (`onGameStart`) l'inscrit tout de suite (`startTry` : un essai `null`) et l'envoie au serveur (`envoyerDepart`, `POST /api/depart`) ;
    la fin de la partie y met le score (`recordTry`) ; fermer la fenêtre pendant la partie la laisse vide (`abandonTry`, message « Partie abandonnée :
    elle compte comme l'essai officiel 2/4, sans score ») ; au chargement du site, une partie restée en cours devient un abandon (`abandonAll`).
    Finir une partie d'une porte ouverte rend ses éclats (`recordTry`, appelé par `App.jsx` à chaque score) ; score officiel = meilleur
    des N premiers essais (`officialOf`) ; « Passer » après 3 échecs ; code de passage de 4 lettres pour un autre navigateur (`redeemCode`).
    Bien en vue (demande du commanditaire) : seuls les N premiers essais comptent pour le classement. Bandeau au-dessus du jeu de porte
    (`EssaisBandeau` dans `GameModal.jsx` : pastilles des essais joués, « Seuls tes N premiers essais comptent » en doré, « Hors classement »
    en rouge une fois les N joués, « Entraînement » avant l'ouverture de la porte, par exemple depuis `/tour`), étiquette du talon du jeu
    sur l'accueil (`noel-essais`), et message en fin de partie (`App.jsx` : essai n/N, dernier essai, partie hors classement ;
    `officialOf(...).total` = toutes les parties finies).
  - `seed.js` : « scénario du jour » : graine = date de Paris + identifiant du jeu. `results.js` : écran de fin commun des grands jeux.
- Épisodes : `src/december/episodes.js` (`VIDEOS` : les épisodes filmés et leur durée). Un épisode filmé se joue en vidéo,
  `public/film/episodes/epNN.mp4` (H.264 720p, ~1,5-2 Mb/s, AAC 128 k, faststart, < 12 Mo), dans `FilmPlayer.jsx` (mode cinéma, bouton
  « Plein écran » sur téléphone qui passe en paysage si possible, puis « À toi de jouer ») ; pour une nouvelle vidéo : déposer le fichier et
  ajouter sa durée dans `VIDEOS` (l'épisode 1 recevra une nouvelle musique : remplacer `ep01.mp4`, même nom). Sans vidéo, l'épisode se joue
  en direct dans l'archipel 3D, `public/jeux/archipel.html?episode=N` (`EpisodePlayer.jsx`) ; la page prévient le site par
  `postMessage { type: '30years:episode', ep, state: 'start' | 'end' }`. Affiches : `public/film/episodes/epNN.jpg`.
  Les films des épisodes 9 à 19 sont faits avec `tools/film/v4/` (scripts seulement, chemins de travail en dur) : images de l'archipel
  sans interface (`plates.cjs`, `NOFAUNA=1` cache les bêtes), jeux filmés image par image (`capture.cjs` ; `cap_fuji.cjs` pour la piste du Golem,
  `ep14-ctrl.js` et `ep18-ctrl.js` : joueurs scriptés de Chronoflocon et du Golem), Mamie et Flocon en 2D (`sprites2.cjs` + `peng.js`),
  montage en six plans (`epkit.py` : île, histoire, titre, règles sur les vraies images du jour, dialogue, jeu), musique VSCO 2 CE sans harpe
  (`orch.py`, `score.py`, réglée à -16,7 LUFS), un `epNN.py` + `epNNm.py` par épisode. Le film final du 25 (`ep19.py`, 1 min 18, 1,05 Mb/s pour
  rester sous 12 Mo) : les 24 éclats volent vers le village, l'Étoile se reconstitue sur le grand sapin, Mamie et Flocon, les dix-huit portes,
  « Merci à toute l'équipe ! » sans prénoms (demande du commanditaire, 20/12 ; avant : ceux de `birthdayLogic.js`), un petit smiley doré en bonnet
  qui fait un clin d'œil (`smiley_layer`), « Merci d'avoir joué ! », « Joyeuses fêtes à tous. », « On se voit en 2027 ! », puis le village étoilé
  et la plongée annoncée (« Avec les vingt-quatre éclats, une dernière plongée t'attend sous la banquise… »). Rendu : `DEBIT=1050k python3 ep19.py render`
  (`epkit.py` lit `DEBIT`, 1650k par défaut). Voix du Père Noël prévue sur le plan des remerciements (53 → 68 s) : générée par le commanditaire
  avec ElevenLabs (offre gratuite : usage non commercial, citer ElevenLabs dans le film), à mêler à `music.wav` (flûte du thème baissée dessous).
  **Le film du 25 est « le livre animé »** (décision du commanditaire, 22/12 : une seule version) : `ep19.mp4`, 2 min 37, livre pop-up en cartons découpés,
  calé phrase par phrase sur la narration, Père Noël en papier au début (de dos), au clin d'œil (57 s) et à la fin, puis le « one more thing » filmé dans Sous la banquise.
  Voix ElevenLabs déposées par le commanditaire ; images rendues sur son PC par un agent Claude Code (`tools/film/finale/v2/`, branche `pere-noel-pc` 2353cb2) ;
  musique et mixage ici (`mix.py` : feu présent mais doux). Environ 21 Mo (limite de Cloudflare : 25 Mo par fichier). L'ancienne version en 3D (v1) n'est plus
  sur le site : dernière présence dans le commit de la mise en ligne du 22/12 (`ep19.mp4` de 349f64c).
  **Le film final se débloque dès la victoire de la porte 24** (demande du commanditaire, 21/12) : `finalEarly` dans `episodes.js` (une partie finie
  de « La nuit du Golem » depuis l'ouverture de la porte, `done.golem.at`) ; message « Porte 24 gagnée : le film final est débloqué ! », annonce du film
  au retour sur l'accueil (« débloqué par ta victoire »), case du 25 de la pellicule, liste des épisodes et carte de la quête. Sous la banquise s'ouvre au même moment
  à qui a les 24 éclats (`early: finalEarly` sur `ABYSSES`, vu par `isUnlocked`) : le film dit « Dès aujourd'hui ».
  **Première partie du Golem** (demande du commanditaire, 23/12) : l'écran de fin montre le score sans « Rejouer », son bouton « Ouvrir mon billet étoilé »
  (`?suite=1`, message `30years:suite`, `onSuite` dans `App.jsx`) ferme le jeu, ouvre le billet puis le film. Ensuite on rejoue librement, hors classement.
  **Le film sans avoir joué** (même demande) : dès le 24 à 9 h, étiquette « Le film final · Attention, spoilers ! » parmi les cartes de la porte 24 (`finalSansJouer`) ;
  même billet, avec « Je compte sur toi pour faire le dernier jeu ! », et « Faire le dernier jeu » à la fin du film. Gagner ensuite rouvre le billet de victoire.
  Un épisode n'est visible qu'à partir de son jour (9 h, heure de Paris ; `?date=` pour tester) et se revoit ensuite sans limite :
  depuis sa porte (« Revoir l'épisode »), la carte de la quête, ou la liste « Les épisodes » (`EpisodesList.jsx`, avec le teaser en tête :
  lien « Tous les épisodes » de la porte, menu « Plus » du téléphone).
- Téléphone (≤ 760 px, et paysage ≤ 500 px de haut) : colonne de droite masquée (menu « Plus »), pastilles des classements sur une ligne
  qui défile, lien vers le classement de la quête, en-tête des jeux réduit. En décembre, l'accueil (La Pellicule) défile sur téléphone
  (seule exception à « jamais de scroll »), avec le menu « Plus » à côté de la jauge d'éclats.
  `archipel.html?quete=<24 chiffres>` montre la carte des 24 éclats (0 à venir, 1 à rapporter, 2 rapporté) dans `QuestModal.jsx`.
  Sources : `tools/archipel/src/` (page.html + scripts 1 à 6 ; `6-episodes.js` = épisodes, intérieur de l'igloo peint en 2D, carte de la quête),
  assemblées par `node tools/archipel/build.mjs` (ne jamais modifier `public/jeux/archipel.html` à la main).
  Les habitants des îles (`2b-faune.js`) : manchots en bonnet et écharpe (la majorité), ours blancs, renards polaires, lièvres variables, rennes,
  phoques, harfangs (perchés sur les faîtes ou en vol). Un maillage instancié par espèce et par île ; pattes, nageoires, ailes, tête et queue
  articulées dans le shader (`aRig`, `aPose`) ; trajets à étapes (marche, haltes, demi-tours), patinage en rond sur le lac, files d'attente au marché.
  Tout dépend de l'horloge du moteur (films enregistrables image par image) ; pas d'ombre dans la carte des ombres, une ombre ronde étirée à l'opposé du soleil.
  Dans la vue de l'archipel, une île à plus de 280 unités de la caméra cache ses bêtes (elles n'y feraient qu'un pixel).
  Les films écartent les bêtes d'un plan rapproché avec `clearPeople` (→ `hideFauna`). Mamie, Flocon et le Maire restent dans `5-films.js`.
- `BilletEtoile.jsx` + `src/styles/billet-etoile.css` : l'annonce du film final seulement, « l'Étoile recollée » (choix du commanditaire, 22/12, parmi cinq dessins de Claude Code, branche `designs-pc`) :
  24 éclats de glace volent et se rassemblent en étoile, l'or coule dans les fêlures, le film se voit à travers. « Tu as réchauffé le Golem » après la victoire, « Joyeux Noël » dès le 25.
  Bouton avec haut-parleur et « La vidéo a du son : monte le volume. » Pas de durée affichée.
- `ChuteNeige.jsx` + `src/styles/chute-neige.css` : cinq clics sur un pingouin font tomber des flocons en décembre et janvier (demande du commanditaire, 24/12),
  des confettis le reste de l'année ; les confettis des anniversaires ne changent pas.
- `PixelBande.jsx` + `src/styles/pixel-bande.css` : clin d'œil en pixels (demande du commanditaire, 22/12), un bonhomme de neige et la grenouille « fricthefrog » assis sur la carte
  des anniversaires ; un clic : ils sautent, bulle (« fricthefrog dit coucou ! », « joyeux Noël ! » ; « fait avec Claude Code » retiré à la demande du commanditaire). Dessins originaux, un caractère par pixel ;
  la mascotte de Claude Code n'est pas dessinée.
- Vote « bigpapa » (demande du commanditaire, 22/12) : « Le grand final, on l'ouvre quand ? » 23 ou 24, à l'arrivée sur l'accueil jusqu'au 23/12 à 9 h
  (`src/utils/sondage.js`, `SondagePopup.jsx`, `POST` / `GET /api/vote`, table `votes` créée par l'API). Une voix par pseudo, sinon par navigateur. Résultats en direct : `/bigpapa` (totaux seulement).
  **Une ligne choisit la version : `VOTE` dans `december/calendar.js`** (`null` : vote ouvert ; 23 ou 24 : vote clos, le carton de victoire `VoteGagnant.jsx`, « le panneau de la banquise », choisi parmi deux dessins de Claude Code, s'affiche une fois).
  23 : le Golem ouvre le 23 (épisode 17, 2 éclats : les 24 sont possibles dès ce jour), Mings devient le jeu bonus du 24 (épisode 18, `shards: 0` : ni éclat, ni classement général, jamais « à rattraper »).
  24 : calendrier d'origine. `FINAL_DOOR` = la porte du Golem, où qu'elle soit (film final, Sous la banquise, verrou). Films de la version 23 : `FINAL=23 python3 ep18c.py render` et `FINAL=23 python3 ep17.py render`.
  Branches prêtes : `version-23` et `version-24`.
- `FilmPromo.jsx` annonce l'épisode du jour tant qu'il n'est pas vu (« Plus tard » : jusqu'au lendemain). `TeaserPopup.jsx` + `teaserWindow.js` :
  l'annonce givrée du 30 novembre (13 h 30 → 1er décembre 9 h), vidéo `public/film/teaser.mp4` jouée par `FilmPlayer.jsx`.
- `src/components/QuestModal.jsx` : la quête (jauge d'éclats de l'accueil de décembre, bouton « La quête » de l'en-tête) : carte 3D, les 18 portes, classement de la quête, code de passage.
- `src/games/index.js` : le registre des jeux.
  - `DECEMBER_GAMES` : les 18 jeux des portes, dans l'ordre (`porte()` leur ajoute `door`, `from`, `tries`, `december`).
    Pages autonomes réutilisées sous leur propre identifiant (`?id=…`, classements séparés de novembre) : `course` (porte 1,
    `public/jeux/course-des-eclats.html`, course sans fin en 3D (rendu réaliste : ombres portées, glace brillante qui reflète le ciel, neige mate en relief ; la route se courbe dans le vertex shader (`bend`), donc toute grande surface a des sommets tous les 2 m (`groundGeo`, `ROAD`), sinon la neige repasse sur la glace ; qualité qui baisse toute seule si l'ordinateur peine, `RQ`) : parcours du jour, défis du jour, tenues débloquées par les éclats ramassés (cumul de toutes les courses dans ce navigateur, `course:total`, ajouté en fin de course ; seuils 250, 800, 2 000, 4 000 affichés sur les tenues fermées) ; textes courts ;
    console `window.course` : `bot()`, `sim(s)`), deux circuits d'hiver de `col-du-fuji.html?circuit=lac|golem` (portes 2 et 22 ; `village` et `quais` existent encore dans la page mais ne servent plus) (image HD sans palette ni tramage : `HD` ; le lac (porte 2) se court en bobsleigh (`vehicle: 'bob'`, `buildBob`) sur un tracé serré de 15 virages (épingle, chicanes, rayon mini 21 m) avec des plaques de verglas (`ice: true`, `ICE`, `onIce` : adhérence à 30 %)),
    `tokyo.html?theme=village` (porte 7, livraisons au village : même quartier et mêmes commandes du jour que Tokyo, tout le reste dans
    `village()` en bas de la page ; image HD (ACES, ombres de la lune, lanternes au sodium calculées dans les matériaux : `lampLight`), traîneau de Flocon
    tiré par 4 rennes (instances), paquets portés visibles ; 5 troupeaux de rennes du jour (`HERDS`, graine `livraisons-rennes`) qui suivent les rues,
    broutent, barrent toute la largeur, s'arrêtent face au traîneau puis font demi-tour au bout de 6 s ; caméra basse derrière l'attelage (C : vue haute) ;
    compte à rebours, chrono, série (+25 par livraison à l'heure d'affilée, jusqu'à +100), médailles bronze 400 · argent 800 · or 1 200 (`MEDALS`),
    rivale du jour Mamie Banquise = le livreur d'essai à 12,5 m/s rejoué au chargement (`MAMIE` : traîneau fantôme et score en direct), podium du jour
    (API) sur l'écran de fin ; tout vit dans un « monde » (`newWorld`, `stepWorld`) ; console `window.tokyo` : `start()`, `bot(n)`, `state()`, `world()`,
    `quality('max')`), `blind-test.html` (porte 9 ; 10 airs de Noël du domaine public, boîte à musique synthétisée ; chaque essai tire ses airs, leur ordre et la place
    des titres : graine du jour + numéro d'essai, `?essai=N` donné par le site (`withEssai`), « Rejouer » passe à l'essai suivant ; avant le 9/12 midi,
    tous les essais du jour avaient le même ordre),
    `enigmes.html` (porte 16) ; plus les grands jeux, mini-jeux et missions du site : `STAND` (3), `MONTS` (4), `TOWER` (8), `BOULE` (10),
    `REVEILLON` (11), `PETARDS` (14), `RELAIS` (15), `FARANDOLE` (17), `CHRONO` (18), `BANQUISE` (21), `MINGS` (23), `GOLEM` (24 :
    « La nuit du Golem », page autonome en 3D depuis le 21/12, voir plus bas). Le 1er décembre au soir, les portes 8, 14, 15, 17, 21 et 23 (circuits du village et des
    quais, train de la Trieuse, régate des colis, vol de nuit, lanternes du fort) ont été remplacées par ces six jeux (demande du commanditaire :
    pas trop de jeux de novembre) ; les variantes de `train-de-noel`, `regate`, `lanternes`, `vol-du-soir` et `ballon-phare` restent dans leurs
    pages (`Pixel.porte()`) mais ne servent plus.
  - Les mini-jeux d'avant et l'air de Papi sont « hors quête » (`always`), dans l'Historique « Novembre et bonus » avec les jeux de novembre.
    Jamais dans les bonus (`FUTURS_OFFICIELS` dans `App.jsx`) : les anciens mini-jeux devenus des portes, la tour de bonhommes (`TOWER`, porte 8),
    le relais express (`RELAIS`, porte 15), la banquise glissante (« La Grande Glissade », `BANQUISE`, porte 21), et « À la queue leu leu » (`MINGS`, porte 23).
    L'aventure de Flocon reste hors quête. Leurs anciens scores de mini-jeux (`tower`, `relais`, `slide`, même identifiant) restent dans l'onglet
    « Toujours » ; l'onglet « Officiel » ne compte que les parties jouées depuis l'ouverture de la porte.
    Le chœur du réveillon n'est plus proposé (doublon de l'air de Papi).
  - Aucun « clicker » (cibles qui apparaissent et qu'on clique) dans le calendrier de décembre : demande explicite du commanditaire.
  - `GAMES` : les 13 mini-jeux d'origine de l'Avent (la banquise glissante, la tour et le relais en sont sortis : `BANQUISE`, `TOWER`, `RELAIS`),
    désormais hors quête (Historique, toujours ouverts). Dont `guirlande` (porte 10, `GarlandGame.jsx` : relier les ampoules, grilles du jour).
  - `MONTS` (« Les Monts Givrés », `src/games/monts/`) : grand jeu de la porte 4. Plateforme en 3 niveaux (la vallée ; la grotte de glace, sombre ;
    le blizzard, vent et écharpe-planeur) + le Yéti grognon, 4 à 5 min pour un bon joueur. Niveaux en tronçons (`levels.js`) : départ et tutoriels fixes,
    puis 11 tronçons tirés par la graine du jour dans trois paliers (facile, moyen, dur, toujours dans cet ordre) ; trous, plateformes mobiles (`m`)
    ou qui s'effondrent (`crack`), glaçons qui tombent en rythme (`drip`), stalactites, ressorts, pics, plafonds à glisser.
    Monstres : leur sauter dessus élimine (rebond) ; le bonhomme de neige s'endort d'abord (« z », réveil au bout de 5 s), un second saut l'élimine ;
    les toucher de côté coûte un cœur. Bonus « flocon de givre » (`pw` ; cachettes `pws`, quelques-unes tirées par niveau) : 15 s, ou jusqu'au prochain coup,
    de boules de glace (X, bouton ❄ sur téléphone) qui rebondissent au sol : elles endorment un monstre éveillé, éliminent un endormi, cassent
    les boules de neige du yéti et le givrent (5 boules : gelé 3 s). Le Yéti (`makeYeti`/`drawYeti` dans `art.js` : corps et bras peints une fois hors écran)
    reprend son ombre du film de l'épisode 4 : masse voûtée, tête enfoncée, bras jusqu'au sol, fourrure gris-bleu à liseré clair, éclat bleu au front ;
    arène dans la brume avec deux corniches hors de portée de sa charge. Attaques (ordre du jour) : boules de neige, saut écrasant (ondes au sol),
    charge, grondement (secousse, paquets de neige annoncés par leur ombre) ; il souffle après 1, puis 2, puis 3 attaques d'affilée :
    3 sauts sur l'éclat quand il souffle ou qu'il est gelé. Score = poissons × 10 + doré × 100 + cadeau × 500 + monstre éliminé × 50
    + 10 par seconde sous 8 min − 300 par vie perdue. `/monts` l'ouvre pour tester ; console : `window.monts` (`level(i)`, `chunk(niveau, palier, rang)`,
    `boss(coups)`, `winBoss()`, `power()`, et pour les robots de test `snap()`, `restore(état)`, `step(n)`, `geom()`).
  - `REVEILLON` (« Opération Réveillon », `src/games/reveillon/`) : grand jeu de la porte 11. Défense du sapin (~4 min) : une carte par jour (graine),
    8 vagues (nuit : mimiques révélées par le phare, blizzard, monstres pressés), boss qui se coupe en trois, 10 cadeaux, 4 tours × 3 niveaux,
    9 emplacements dont 2 près du sapin ; les chauves-souris volent en ligne droite vers le sapin, les biscuits sprintent quand on les touche.
    Score = 500/cadeau + monstres + 20/s d'avance (« Vague suivante ») + poissons restants. Réglage global : `HP_SCALE`. `/reveillon` ; console : `window.reveillon`.
  - `ENIGMES` (« Le village en devinettes », porte 16, 2 essais) : `public/jeux/enigmes.html?id=enigmes`, enquête à énigmes illustrées sur l'Archipel
    du Tri : la Grande Trieuse a emballé un éclat dans un colis et, au port, on ne répond plus que par devinettes ; Mamie Banquise mène l'enquête.
    Cinq habitants (`CAST` : la Cheffe Mouette, postière ; Gaspard, ours blanc, gardien du phare ; Rosalie, phoque, poissonnière ; Odette, la passeuse ;
    Lucien, l'allumeur du port), deux énigmes chacun (`pair` : une par essai officiel) : rébus ou suite des initiales, allumettes (calcul faux, carrés),
    pesées (hareng lourd face à une balance qui garde le plus de suspects possible, poids 1-3-9-27), traversées (passerelle et lanterne, bac),
    tournée des lanternes du quai (chemin hamiltonien généré) ou ombres sous la lanterne ; puis le dénouement : six colis, cinq témoignages dont un faux
    (`genColis`). Valeurs 100 à 250 (1 000 au total), −25 % par erreur (plancher 25 %), indices payés en flocons (5 pour la partie : 1, 1, puis 2),
    +25 par flocon gardé, +1 par seconde sous 6 min ; mentions S 1 150, A 950, B 700 ; `JEUX.enigmes` = 1 600. Graine du jour (`daySeedAt`, suit
    `?date=`) ; le site passe `?essai=N` (`withEssai` dans `src/games/index.js`, figé à l'ouverture dans `App.jsx` : parties finies à la porte + 1),
    l'essai 1 et l'essai 2 posent l'autre énigme de chaque habitant, « Rejouer » dans la page passe à l'essai suivant. Souris, doigt (mises en page
    resserrées quand l'illustration est étroite) et clavier (Tab/Entrée sur chaque objet, flèches, chiffres, Entrée = proposer, H = indice, R = recommencer).
    Console `window.enigmes` (`start()`, `state()`, `solve()`, `next()`, `skip()`, `build(essai)`, générateurs). Affiche `public/film/episodes/ep12.jpg`.
  - `CHRONO` (« Chronoflocon », `src/games/chrono/`) : grand jeu de la porte 18. Gestion du centre de tri (~4 min) : glisser d'une île à l'autre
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
  - `BANQUISE` (« La Grande Glissade », `src/games/banquise/` ; identifiant `slide` gardé : c'est l'ancienne « Banquise glissante ») : grand jeu
    de la porte 21 (« La Grande Glissade », 2 essais, 3 éclats). Puzzle de glisse, ~4 min 30 pour un bon joueur : Flocon glisse jusqu'au prochain obstacle,
    ramasse les paillettes d'étoile en passant, puis rejoint la balise (allumée quand toutes sont prises). 13 plaques en 5 mondes, chacun ajoute
    une mécanique, présentée sur une carte avec une démonstration en boucle jouée par le vrai moteur (`DEMOS`) : la baie gelée (rochers,
    neige qui arrête, eau libre = plouf et retour au départ de la plaque) ; la glace fine (casse quand Flocon la quitte : un seul passage) ;
    les trous de pêche (reliés par paires de couleur, la glissade continue en ressortant) et les courants (flèches) ; les glaçons (foncer dedans
    les pousse, ils glissent comme Flocon ; dans l'eau ils coulent et bouchent le trou) ; le cœur de la banquise (tout à la fois, et l'éclat
    à rapporter au traîneau de Mamie, au départ). `engine.js` (logique pure, testable dans Node) : plaques du jour tirées par la graine
    (jour de Paris + rang de la plaque) puis résolues (parcours en largeur de tous les états, distances à rebours jusqu'à la victoire) :
    l'objectif affiché est le nombre de coups minimal ; une plaque n'est gardée que si son minimum est dans la fourchette du monde et si
    elle oblige à se servir de la mécanique du monde (`need`, vérifié en la retirant ; sinon la plus proche après 2 000 essais) ;
    `generator` rend la main après chaque grille : `render` prépare les plaques en tâche de fond (3 à 8 ms par image).
    `art.js` peint une fois hors écran la mer, Flocon (16 poses), les sprites et la plaque (seules les cases qui changent sont repeintes : `patchBoard`).
    Annuler (U), recommencer (R), 3 indices pour la partie (H : le prochain bon coup), impasse détectée et signalée, « Passer » après 60 s
    sur une plaque (elle ne rapporte rien) ; mode tranquille (sans score, indices à volonté). Score = 100 par plaque + précision (100 au coup
    près, −20 par coup en trop) + 300 pour l'éclat + 3 par seconde sous 8 min + 50 par indice gardé ; mentions S 3 800, A 3 250, B 2 500,
    calées avec le robot sur 20 banquises (expert ≈ 4 000 en 2 min 35, bon ≈ 3 400 en 4 min 35, moyen ≈ 2 600 en 7 min 40) ; `JEUX.slide` = 5 000.
    Clavier (flèches, ZQSD), souris (clic vers une case, flèche de survol), doigt (glisser ; toucher une case) ; téléphone en portrait :
    image en hauteur 480×800 (plateau au milieu, boutons en bas). `/banquise` ; console `window.banquise` : `level(i)`, `solve(i)`, `ascii(i)`,
    `path()`, `move('gauche')`, `hint()`, `bot({ profile: 'expert' | 'bon' | 'moyen', seed, live })` (partie entière, renvoie score et durée),
    `newDay('2026-12-07')` (une autre banquise), `gen()`, `engine`.
  - `TOWER` (« La Tour des bonshommes », `src/games/tower/`, identifiant `tower`) : l'ancien mini-jeu de la tour devenu grand jeu de la porte 8
    (« La Tour des bonshommes », 2 essais). `/tour` l'ouvre à tout moment.
    Un éclat s'est accroché sous l'aurore : on empile des bonshommes de neige jusqu'à lui. Un seul geste, lâcher au bon moment (clic, Espace, doigt ;
    pas de « clicker »), plus la réserve (Maj, ↑ ou la case en bas à gauche : garder un objet pour plus tard, une fois par objet).
    5 étapes avec un objectif de hauteur (12 m, puis +14 m × 4) et un palier à la fin de chacune (tout ce qui est dessous devient solide, et il rend
    un essai perdu) ; les mécaniques s'ajoutent : 1. le jardin de Mamie (balancier de la grue, parfait à 7 unités du centre, niveau à bulle) ;
    2. les toits du village (petites, moyennes, grosses boules : largeur, hauteur et poids différents ; réserve) ; 3. le clocher (carotte et écharpe
    sur la tête du bonhomme en cours, le chapeau le termine et le rend solide) ; 4. le vent du large (rafales annoncées : la boule dérive en tombant,
    la tour se balance) ; 5. sous l'aurore (glaçons plats mais qui glissent s'ils ne sont pas parfaits, grue qui se déplace, puis Flocon monte sur
    la dernière boule chercher l'éclat). Imprévus du jour sur les étapes 2 à 4 (`EVENTS` : mouette farceuse qui pousse la boule, neige collante,
    grue capricieuse, premières rafales, grosse livraison). Équilibre : à chaque jointure au-dessus de la partie solide, le centre de gravité
    de ce qui est au-dessus doit rester sur l'appui de la boule du dessous (`balance`), sinon tout le haut s'écroule (un essai). 3 essais ; un raté
    (objet solide qui roule) ou un écroulement en coûte un ; 5 parfaits d'affilée en rendent un. Les accessoires ratés ne coûtent rien.
    Score = 25/m de hauteur + paliers (150, +100 sans faute) + parfaits (10, +5 par parfait de la série, 60 au plus) + bonshommes
    (30 par boule, 5 au plus, ×1,5 carotte, ×1,5 écharpe, +50 tout en parfaits) + éclat (500, 750 en parfait) + 250 par essai restant
    + 2 par seconde sous 6 min (ces deux bonus seulement si l'éclat est attrapé). Mentions S 7 000, A 5 800, B 4 300 ; jeu parfait ~10 300 ;
    `JEUX.tower` = 15 000. Durée : 2:55-3:40 pour le robot (réaction 0,3 s), 4:40-5:20 avec un temps de réaction humain (0,9 s).
    `rules.js` = la simulation déterministe à pas fixe (scénario du jour : `makeScenario`, graine `dailyRng('tower')`), `bot.js` = le robot,
    `art.js` = tous les dessins peints une fois hors écran, `TowerGame.jsx` = la coquille (paysage 800×480 ; portrait 480 × hauteur de l'écran sur
    téléphone tenu droit, interface agrandie 1,25×). Console `window.tower` : `state()`, `bot({ sigma, speed })` (joue à l'écran), `sim()` (partie
    entière sans dessin), `stage(n)`, `drop()`, `swap()`, `finish()`. Calibrage : `node tools/tower/calibrer.mjs`.
  - `RELAIS` (« Relais Express », `src/games/relais/`) : grand jeu de la porte 15 (« Le relais du port », 2 essais ; `quest: 'relais'` lui donne `now` et `onExit`).
    Jeu de fusion au relais colis du port, avant le Réveillon : le sac postal donne un objet de niveau 1 pour 1 ⚡ (1 ⚡ revient toutes les 2,3 s,
    +1 par objet servi, la poubelle rend la moitié), deux objets identiques donnent le niveau suivant (4 chaînes × 5 niveaux, `NAMES`), on glisse l'objet
    demandé sur le client (ou on touche l'objet, puis sa destination). Établi 7 × 4 (+ 1 rangée avec la « Rallonge »). Quatre services (`SERVICES`,
    ~4 min 45 de jeu, ~5 min 15 avec les écrans) : 9 h l'ouverture (3 chaînes, tutoriel fléché) ; 12 h le courrier de midi (électro, colis de 2 objets
    payés + 25 %, clients pressés × 1,5) ; 15 h la tempête (5 cases gelées, cassées par deux fusions voisines ; Monsieur le Maire, VIP × 2, laisse
    un ruban doré ; objets spéciaux dans le sac : ruban (+ 1 niveau), ciseaux (deux objets du niveau d'en dessous), thermos (+ 8 ⚡), sablier
    (10 s sans impatience) ; la liste de Mamie : deux gros objets sans attente, × 1,5, + 150 tous les 4) ; 18 h le rush (colis de 3, arrivées plus
    serrées, dernière levée × 1,5 les 20 dernières secondes). Un imprévu par service dès midi, annoncé 5 s avant par la radio du port (`EVENTS` :
    colis égarés ouverts par une fusion voisine, chocolat chaud, heure de pointe, inspection × 1,5, sac percé, coup de froid) ; un renfort à choisir
    entre deux services (`BOOSTS`, deux au choix parmi huit). Le scénario du jour (`makePlan`, graine `relais`, `SEED_VERSION`) fixe l'heure d'arrivée,
    la commande et la patience de chaque client, les imprévus, les renforts proposés, les cases gelées et la liste de Mamie ; le sac a sa propre graine
    et favorise ce que les clients demandent. Comptoir de 3 places ; les autres attendent dehors (patience deux fois moins vite). Avis sur 5 ★ :
    − 1 par client fâché (− 2 pour le Maire), − ½ par client encore là à la fermeture, + ¼ par client servi. Score = commandes + pourboires (+ 30 %
    servi avant la moitié de sa patience, + 10 % avant le quart) + série (4 × clients d'affilée, jusqu'à 40 par client) + liste de Mamie,
    × (1 + 0,06 × avis). Mentions S 9 500, A 7 000, B 4 500 (`GRADES` ; robots sur 31 jours : expert ~11 000, bon ~7 400, moyen ~4 400,
    débutant ~2 400) ; `JEUX.relais` = 25 000. Deux mises en page (`layout.js`) : paysage 800 × 450, portrait 450 × 800 pour un téléphone tenu droit
    (choisie à l'ouverture). Règles et scénario : `rules.js` ; la partie sans dessin : `sim.js` (mêmes gestes pour la souris, le doigt et le robot) ;
    robot : `bot.js` ; dessins hors écran : `art.js` (décor et cases de l'établi peints à la taille exacte du canvas : une copie d'image par trame).
    `/relais` l'ouvre ; console `window.relais` : `bot('expert'|'bon'|'moyen'|'debutant', vitesse)` (partie entière, résultat et durée dans
    `relais.last`), `simulate(n, niveau)` (parties sans affichage), `jump(k)` (service k), `skip()`, `start()`, `state()`.
    Calibrage hors navigateur : `simulate(createSim, jour, niveau)` de `bot.js` tourne aussi sous Node.
  - `FARANDOLE` (« La Farandole de Flocon », `src/games/farandole/`, identifiant `farandole`) : mini-jeu façon « Snake » de la porte 17
    (« La farandole des quais », 4 essais + 2 essais bonus : voir « Essais bonus » plus bas). `/farandole` l'ouvre à tout moment. Une partie jouée par le robot n'est jamais envoyée (`botPlayed`).
    Flocon mène une farandole de manchots sur une banquise de 15 × 15 cases (la même grille sur ordinateur et téléphone) : la file avance
    toute seule, on choisit où elle tourne (flèches, ZQSD ; téléphone : glisser le doigt, virages enchaînés sans le lever, ou la croix ;
    2 virages en attente au plus). Chaque chose ramassée ajoute un manchot au bout ; au moindre choc (obstacle, bord, eau, sa propre file)
    la partie s'arrête. 4 manches (`MANCHES` dans `engine.js`) de plus en plus serrées : objectif de longueur 15 / 18 / 21 / 24, chrono
    45 / 50 / 55 / 55 s, vitesse 5,5 → 8 cases/s ; longueur atteinte : l'arche de glace s'ouvre, y entrer finit la manche (on peut encore pêcher) ;
    chrono écoulé : manche perdue, on passe à la suivante. 1. la baie (rochers, sapins, congères, igloos, éclats dorés : + 50, s'éteignent
    en 5,5 à 7 s) ; 2. la glace fine (casse quand le dernier manchot la quitte, regèle en 9 s : `REFREEZE`) ; 3. les trous de pêche (paires de
    couleur : on ressort du jumeau dans le même sens) et le chocolat chaud (tout ralentit 6 s, le chrono aussi : `SLOW`) ; 4. la banquise
    rétrécit (bordure de mer, plus d'obstacles). Scénario du jour (graine `farandole`, `SEED_VERSION`) : arènes, poissons (k-ième poisson :
    cases candidates tirées de la graine, la première valable), éclats et chocolats (heures et cases). Arènes vérifiées (`verify`, chaque
    obstacle posé est revérifié) : tout est relié, aucune case libre hors d'un carré 2 × 2 libre (pas de couloir d'une case : demi-tour
    toujours possible), départ dégagé sur 6 cases, devant de l'arche libre ; un objet n'apparaît que sur une case atteignable sans toucher
    la file (`reachMap` : parcours en largeur « dans le temps », une case de la file se libère quand la queue y est passée).
    Score = poissons × 10 + dorés × 50 + chocolats × 20 + 200 par manche réussie + 10 par seconde d'avance (manches réussies)
    + 10 × la plus longue farandole + 300 si les 4 manches sont réussies (`PTS`, `scoreOf`). Mentions S 3 200, A 2 700, B 1 900 (`GRADES`) ;
    robots sur 40 jours (`tools/farandole/calibrer.mjs`) : expert ~3 260 (4 manches 37 fois sur 40), bon ~3 180 (32/40), moyen ~2 300 (16/40) ;
    `JEUX.farandole` = 8 000. Durée de jeu d'une partie entière : expert 1:50 (1:39-2:10), bon 2:10, moyen 2:40 ; avec les écrans (carte de la
    manche, compte à rebours, sortie), ~2 min en direct pour le robot expert, 2 min 30 à 3 min 30 pour un joueur ; au pire (4 chronos écoulés) ~4 min.
    `engine.js` = la logique pure (Node), `bot.js` = le robot (`simulate(jour, { profile })`), `art.js` = tous les dessins peints une fois
    hors écran (ciel, banquise de chaque manche, manchots en 4 vues × 6 couleurs, objets, arche, eau), `FarandoleGame.jsx` = la coquille
    (paysage 800 × 450 avec panneaux à gauche et à droite, bulles d'aide dans le panneau de gauche ; portrait 480 × hauteur de l'écran sur
    téléphone tenu droit : plateau en haut, bulles dessous, grosse croix en bas ; bouton Pause dans le bandeau du haut, `PAUSE`, via `api.pause()` :
    plus de bouton sous le jeu, option `pauseInside` de `GameCanvas`). Console `window.farandole` : `state()`, `ascii()`,
    `manche(n)`, `turn('haut')`, `bot({ profile, seed })` (partie entière d'un coup : score, mention, durée, détail), `bot({ live: true,
    manche, speed })` (le regarder jouer), `stop()`, `newDay('2026-12-09')`, `pad()`. Calibrage : `node tools/farandole/calibrer.mjs`
    (`ARENES=1` : vérifie aussi 200 jours d'arènes).
  - `PETARDS` (« Pétards de neige », `src/games/petards/`, identifiant `petards`) : mini-jeu de la porte 14 (« Les grincheux du port »,
    4 essais, 3 éclats). Reprend seulement le principe du jeu de labyrinthe à bombes (aucun nom, personnage, sprite, niveau ni son repris) :
    vue de dessus, Flocon pose des pétards de neige (boules tassées, ruban rouge, mèche de givre) qui éclatent en croix au bout de 1,8 s en gerbes
    de poudreuse : elles s'arrêtent aux piliers, cassent la première congère de chaque branche, déclenchent les autres pétards (réaction en chaîne)
    et endorment (« givrent ») les grincheux, jamais de violence. Sa propre gerbe givre Flocon : une vie de moins, il se secoue sur place
    (3 s en clignotant, les grincheux s'écartent). 4 jardins de 11 × 9 (`STAGES` : le jardin de Mamie, sapins ; le port gelé, bittes et murets ;
    la grotte bleue, cristaux décalés ; sous l'aurore, colonnes et phare en croix), un chrono de 4 min pour la partie, 3 vies (4 au plus).
    Grincheux inventés (`FOES`) : bonhomme grognon (flâne, vient renifler un pétard qu'il voit et reste planté à côté), crabe des glaces
    (tout droit ; s'il voit Flocon, il lève les pinces 0,5 s puis fonce), chauve-souris de givre (vole au-dessus des congères et des pétards,
    suit Flocon une fois sur deux), le Bougon (dernier jardin, deux gerbes : la première lui fait perdre son chapeau, puis il fonce comme un crabe).
    Un grincheux à pied ne passe jamais un pétard (il revient d'une case et boude 1,2 s). L'arche de givre est sous une congère (elle scintille
    au bout de 10 s) et s'ouvre quand tout le monde dort ; au dernier jardin c'est l'éclat de l'Étoile. Bonus cachés : Pétard + (4 au plus),
    Gerbe + (portée 2 à 6), Patins (plus vite), Chocolat chaud (+1 vie, au jardin 2 ou 3 selon le jour). Jardins du jour (`makeLevels`, graine
    `jour|petards|v1|jardinN`) générés puis vérifiés (`verifyLevel`) : toutes les cases sans pilier se rejoignent (arche, bonus et grincheux
    atteignables), anneau de congères à 3 pas du départ (aucun grincheux à pied dans la poche du départ), grincheux à 7 pas au moins
    (9 en vol), premier pétard toujours possible avec une cachette hors de sa gerbe (`openingMove`). Score = grincheux (100, 150, 200, 400)
    + 100, 200… par grincheux de plus endormi par la même gerbe + 10 par congère + 50 par bonus + 300 par jardin + 500 l'éclat
    + 10 par seconde gardée et 300 par vie gardée (si l'éclat est rapporté). Mentions S 6 800, A 6 000, B 4 200 (`GRADES` dans `rules.js`,
    robot sur 40 jours : 83 à 93 % de parties gagnées, médiane 2:42 à 3:11, score gagnant 5 500 à 7 300) ; `JEUX.petards` = 12 000.
    Clavier (flèches ou ZQSD, Espace/Entrée/X : pétard, P : pause ; Flocon contourne seul les coins de piliers), téléphone : croix et bouton
    dessinés dans le canvas (portrait 480 × hauteur de l'écran, jardin en haut ; paysage tactile : dans le panneau de gauche).
    `rules.js` = la simulation déterministe à pas fixe (génération, vérification, partie, score), `bot.js` = le robot (carte du danger avec les
    réactions en chaîne, cachettes, lignes de vue des crabes ; il ne sait pas ce que cachent les congères), `art.js` = tout peint une fois hors
    écran, `PetardsGame.jsx` = la coquille. `/petards` l'ouvre ; console `window.petards` : `state()`, `ascii(i)`, `verify()`, `start()`,
    `stage(i)`, `bot({ profile: 'expert' | 'bon' | 'moyen', seed, live })` (partie entière, résultat détaillé), `stop()`, `finish()`, `step(n)`,
    `newDay('2026-12-07')`. Calibrage : `node tools/petards/calibrer.mjs` (`DAYS`, `PROFILES`, `DETAIL=1`, `VERIFY=365` : jardins d'une année).
  - `MINGS` (« À la queue leu leu », `src/games/mings/`, identifiant `mings`) : grand jeu de la porte 23 (« À la queue leu leu », 2 essais).
    Le PRINCIPE d'un jeu de file de personnages à guider, rien d'autre
    (demande du commanditaire, droits d'auteur) : ni le nom, ni les créatures, ni les niveaux, sons ou textes d'un jeu existant.
    Les petits de l'école du village sortent de la trappe et marchent tout droit vers le fond des grottes de glace : demi-tour contre un mur,
    chute dans le vide ; plus de 48 px de chute (cinq fois leur taille) ou l'eau glacée : ils « rentrent au chaud » (perdus pour la grotte,
    jamais de mort). On leur donne des rôles en nombre limité pour qu'assez d'entre eux (objectif 75-80 %) atteignent l'arche de l'éclat :
    Halte ! (les autres font demi-tour ; recliquer dessus avec Halte ! le laisse repartir, gratuit ; un autre rôle d'action le remet au travail),
    Escalier (12 marches de glace qui montent), Pelle (vers le bas), Pioche (tunnel droit devant ; cherche jusqu'à 24 px de quoi creuser),
    Toboggan (tunnel en pente à 45°), Crampons (grimpe aux murs, pour toute la grotte ; un plafond le fait retomber), Planeur (l'écharpe
    s'ouvre après 12 px de chute : plus de chute trop haute). Six grottes (`SLOTS` dans `levels.js`), une mécanique de plus chacune :
    1 la Pelle, murs et chutes ; 2 l'eau, Escalier et Halte ! ; 3 la roche (rien ne l'entame), Pioche et Toboggan ; 4 la glace fine (casse
    derrière le premier qui la traverse), Planeur ; 5 la glace striée (ne se creuse que dans le sens des flèches, ni à la Pelle), Crampons ;
    6 les tapis roulants de neige (emportent les marcheurs ; à contresens, sur-place) et tout le reste, l'éclat au-dessus de l'arche.
    Deux niveaux dessinés à la main par grotte (`DESIGNS`, 12 en tout) ; la partie du jour (`makePlan`, graine `mings`, `SEED_VERSION`) tire
    le niveau, le miroir, le nombre de manchots (`ns`) et les rôles dans leur fourchette `[min, max]` (le minimum suffit à la solution).
    `engine.js` = moteur pur au pixel et au tic (20 tics/s, entiers : `step`, `assign`, `check`, `ring`, `play(L, ordres)`), testable sous Node ;
    `solutions.js` = une suite d'ordres datés `[tic, manchot, rôle]` par niveau, valable en miroir et pour tous les nombres de manchots :
    `node tools/mings/verifier.mjs` les rejoue sur toutes les variantes et les parties de 31 jours (`JOURS=60`), sortie non nulle en cas d'échec.
    Contrôles : rôle en bas (touches 1-7), puis clic sur un manchot (le visé est encadré, étiquette du rôle ou de la raison du refus) ;
    P ou Espace pause (rôles donnés en pause), F ×1/×2/×4, R recommencer la grotte et C la cloche du goûter (finir : ceux qui restent rentrent
    au chaud), tous deux à confirmer ; flèches ou glisser pour défiler, + / − pour zoomer. Doigt : poser sur un manchot vise, relâcher donne
    le rôle ; glisser ailleurs défile, pincer zoome, carte en bande (toucher pour s'y rendre). Fin quand il ne reste que des manchots en Halte !
    (ils rentrent au chaud), sinon limite de temps par grotte (`limit`). Après chaque grotte : réessayer, continuer (sans le bonus) ou rejouer.
    Paysage 800 × 480 (tout le niveau tient à l'écran) ; portrait 480 × hauteur de l'écran (720-920) sur un téléphone tenu droit.
    Terrain : un canvas au pixel peint dans une ImageData (`makeTerrain`), seules les zones creusées ou bâties sont repeintes (`patch`) ;
    manchots (5 tenues × 21 poses), trappe, arche, stalactites, icônes peints une fois hors écran (`art.js`).
    Barème (`score.js`) : 40 par manchot arrivé + 150 par objectif atteint (+ 100 à 100 %) + 20 par rôle économisé (grottes réussies)
    + 150 par grotte réussie du premier coup + 4 par seconde de « temps de marche » sous 6 min (temps des manchots, essais ratés compris ;
    pause et accéléré n'y changent rien) ; écran de fin commun (manchots, % par grotte, objectifs, rôles, premier coup, temps).
    Mentions S 5 700, A 5 000, B 4 100, calées par `node tools/mings/calibrer.mjs` (le robot sur 31 ou 60 jours, profils de `PROFILES` :
    expert ≈ 5 800 en 3 min 15, bon ≈ 5 200 en 5 min 20, moyen ≈ 4 650 en 7 min 20, débutant ≈ 3 900) ; `JEUX.mings` = 10 000.
    `/mings` l'ouvre ; console `window.mings` : `bot({ profile: 'expert'|'bon'|'moyen'|'debutant', live })` (partie entière, score, durée,
    détail), `level(n)` (grotte 1 à 6), `solve()` (la solution de la grotte, jouée à l'écran), `state()`, `give(i, rôle)`, `pause()`,
    `speed(k)`, `ring()`, `screenOf(i)`, `newDay('2026-12-07')`, `plan`, `stop()`.
  - `CHUTE` (« La chute de l'Étoile », porte 22, 2 essais ; demande du commanditaire du 21/12 : un jeu « fou » en 3D ; fait par l'agent Claude Code de son PC, branche `chute-pc`) :
    `public/jeux/chute.html?id=chute` + `public/jeux/chute-js/`, page autonome en 3D (three.js, rien à télécharger d'autre). Le 22e éclat file encore dans le ciel : Flocon saute dessus et
    le ramène à la cime du grand sapin. Chute vue de derrière, trois couches : I. l'aurore (21 voiles, une baleine d'aurore passe), II. les nuages de neige (cristaux, rafales annoncées
    1,7 s avant, piquer les perce), III. l'archipel (lanternes, harfangs), puis la cime (cible en anneaux, vent tournant, freiner). Guider : souris, ZQSD / flèches, ou le doigt qui glisse ;
    Maj / clic = piquer, Espace / clic droit = freiner (l'écharpe s'ouvre). Un choc coûte 14 points de lumière (jamais moins de 10 %), la partie va toujours au bout.
    `c2-sim.js` = règles pures à pas fixe (1/120 s, testables sous Node), `c6-robot.js` = joueurs simulés, `c1-kit.js` = le kit du film (ciel, Flocon, sapins ; copie de `golem-js/g1-kit.js`
    sans le Golem), `c3-scene.js` = le décor, `c4-jeu.js` = la page (qualité mesurée sur la carte graphique, caméra, commandes, sons, écrans). Parcours du jour : `jour|chute|v1`.
    Score = voiles 30 (+15 en piqué), meilleure série × 20, paillettes 10, lanternes 25, frôlés 20, lumière × 8, cime 600, douceur 300, temps (270 s − durée) × 5 ; mentions S 6 300,
    A 5 000, B 3 700 ; `JEUX.chute` = 11 000 (maximum théorique ~10 330). Calibrage : `node tools/chute/calibrer.mjs` (30 jours : expert ~7 050 en 2:38, bon ~6 050 en 3:14, moyen ~4 380 en 3:38).
    Console `window.chute` : `state()`, `start()`, `bot({ profile, live })`, `aller(distance)`, `freeze(true)` + `step(n)` ; URL : `?q=haut|moyen|bas`, `?date=`, `?film`, `?nu` (sans interface).
    Son épisode (n° 16, 21/12 au soir) : `tools/film/v4/ep16c.py` + `ep16cm.py`, sur `chute-essai-sans-interface.mp4` de l'agent (repères `J_CHUTE=75`,
    `J_CARTES=360,1080,1530,2070`, `J_PARTIE=2200`, affiche `J_AFFICHE=600` : la baleine d'aurore). Le film de « Chut » est gardé dans `tools/film/v4/ep16.py`.
  - `CHUT` (« Chut, le Golem dort », porte 22 jusqu'au 21/12, gardé en secours : `PORTE_22 = 'chut'` dans `december/calendar.js` le remet ; une seule partie officielle) : `public/jeux/chut.html?id=chut`, page autonome en hauteur (432 × 768). Le 20/12, le commanditaire
    n'a pas voulu d'une deuxième course (la piste du Golem, `circuit-golem`, qui reste dans le code sans porte). Infiltration vue de dessus, jeu original :
    quatre salles du fort (9 × 13 cases, tirées de la date de Paris, chemin vérifié), allumer les dalles de givre (2, 2, 3, 3) puis prendre l'éclat.
    Le Golem dort, remue 0,75 s, puis ouvre un œil : bouger en pleine lumière remplit l'alerte ; immobile, ou dans l'ombre portée d'un bloc (`eclaire`,
    ombres dessinées depuis l'œil), on ne risque rien. Veilleurs dès la salle 2 (aller-retour, cône de lueur arrêté par les blocs : ils voient même les
    immobiles), glace fendue dès la salle 3 (un pas dessus écourte le sommeil de 1,1 s et attire les veilleurs). Pris : retour à l'entrée de la salle, jamais de fin de partie.
    Score = 300 par salle + 150 par salle sans être pris + 50 par paillette (16) + discrétion (600, −150 par fois où on est vu) + 3 par seconde sous 5 min ;
    mentions S 3 500, A 2 900, B 2 000 ; `JEUX.chut` = 5 000. Le robot (`chut.bot({ seed })`) finit en 60 à 90 s sans paillettes (~3 300) : compter 2 à 3 min
    pour un joueur. Console `window.chut` : `state()`, `start()`, `salle(n)`, `newDay(jour)`, `freeze(true)` + `step(n)`, `bot({ seed, live })`.
    Son épisode (n° 16, refait le 20/12) : `tools/film/v4/ep16.py` + `ep16m.py`, partie filmée par `cap_chut.cjs` (le robot, 4 pas par image) ; le jeu étant en hauteur,
    le plan de jeu montre la salle entière à gauche et un gros plan qui suit Flocon à droite (`duo`).
  - `GOLEM` (« La nuit du Golem », porte 24, une seule partie officielle depuis le 23/12 ; refait le 21/12, demande du commanditaire : piste « Rallumer le cœur », « vraie qualité graphique »,
    puis le soir même « plus long, avec des éléments à chercher, une map plus grosse » ; grand fort fait par l'agent Claude Code du PC du commanditaire, branche `golem-pc`) :
    `public/jeux/golem.html?id=golem` + `public/jeux/golem-js/`, page autonome en 3D. On ne bat pas le Golem (le film du 25 dit qu'on lui garde une place à table) :
    on le réchauffe. Le fort entier en cinq lieux reliés (esplanade de la porte, jardin gelé, vieille forge, tablée, grande cour) ; le Golem marche de lieu en lieu
    (traces de pas, image qui tremble), les murs arrêtent ses ondes ; petite carte en haut à droite (où l'on est, où il est, ce qui reste à trouver par lieu).
    1. le réveil : 4 fagots cachés sous 28 tas de neige (foncer dedans), à porter aux 4 braseros de la cour ; poings annoncés par un cercle doré puis petite onde,
    piétinements = onde à sauter ; 2. la tempête : le vent disperse les 8 lanternes de la tablée dans tout le fort, 3 au plus sur la tête ; rafales (abri derrière
    les blocs), glaçons annoncés par leur ombre, cailloux grognons qu'une boule de neige endort ; 3. le cœur : la cour fermée par des herses de glace, le Golem
    à genoux pivote ; flamme prise à un brasero, lancée dans la fêlure qui bat quand sa poitrine s'illumine (6 fissures) ; balayages du bras à sauter.
    Fin : il se tourne vers la caméra, yeux dorés, puis va s'asseoir au bout de la tablée. Bonus : 24 paillettes et 4 gravures (son histoire en 4 dessins).
    Depuis le 21/12 au soir, le Golem du jeu a les couleurs du film « livre animé » (demande du commanditaire : plus visible) : glace bleu clair,
    couronne de 9 pics de glace d'une épaule à l'autre, neige sur les épaules (`golem({ clair: true, pics: true })` dans `g3-scene.js` ; `o.clair` de `iceGolemMat`,
    avec une légère lumière propre pour rester bleu sous les braseros). Le fort garde sa glace sombre. Le film v1 du 25 a le même Golem depuis le 21/12 au soir (rendu par l'agent du PC, `film-pc` 9652d7e,
    avec un réglage propre au film pour qu'il ne paraisse pas laiteux).
    Étincelles qui partent de Flocon vers ce qu'il cherche, de plus en plus loin. Vue qui suit Flocon et se tourne à la souris ou au doigt.
    Jamais de fin brutale : à zéro de chaleur, retour au brasero allumé le plus proche (−150 points). Cachettes du jour tirées de la date ; le fort est le même pour tous.
    Scripts : `g2-sim.js` (la partie, pas fixe 1/120 s, sans dessin, tourne sous Node), `g6-robot.js` (robot : essais, calibrage, film), `g1-kit.js` (le kit 3D du film v1 :
    ciel, neige, glace, sapins, manchot, Golem ; copié de `tools/film/finale/plans/film/`), `g3-scene.js` (le fort, braseros, tablée, annonces au sol, ondes, particules ;
    ce qui cache Flocon s'efface), `g4-jeu.js` (qualité choisie d'après la carte graphique au chargement, `?q=haut|moyen|bas` pour forcer, `30years:golem:q` ;
    résolution réduite si ça rame ; halo + tons ACES du film ; commandes, sons, écrans, console `window.golem` : `state()`, `start()`, `bot({ profile, live })`,
    `acte(n)`, `freeze(true)` + `step(n)`, `settle()`). Le canvas est mis en TÊTE du body (`prepend`) : en fin de body il recouvrait l'écran titre et son bouton.
    Grondement : `golem-js/golem.mp3` (ElevenLabs). Score (`PTS`) = braseros 150 + lanternes 125 + fissures 250 (150 après un raté) + paillettes 25 + gravures 100
    + cailloux 30 (12 au plus) + ondes sautées 15 (30 au plus) + 250 par acte sans un coup + 400 sans coup de froid (−150 par coup de froid) + 4 par seconde sous 8 min.
    Mentions S 5 600, A 4 600, B 3 600 (`GRADES`) ; partie parfaite ~7 000 ; `JEUX.golem` = 9 000. Calibrage : `node tools/golem/calibrer.mjs` (`JOURS`, `PROFILS`, `DETAIL`) :
    partie entière expert ~3 min 40, bon ~4 min 15, moyen ~5 min ; une personne cherche plus : 5 à 6 min (à confirmer). `tools/golem/carte.mjs` : le plan du fort.
    Mesuré sur la Radeon 680M en 1080p : 63 à 80 images/s en `haut`. Son épisode (n° 18, refait le 21/12 au soir) : `tools/film/v4/ep18c.py`, sur `golem-bleu-essai-sans-interface.mp4` de l'agent
    (repères `J_GOLEM=1585` ralenti à 24 i/s, `J_CARTES=450,1440,1980,2520`, `J_PARTIE=1845` : l'acte 3 ; affiche 2190) ; musique de l'ancien film (`ep18m.py`). L'ancien film du combat reste dans `ep18.py`.
  - `ADVENTURE` (« L'aventure de Flocon », `src/games/adventure/`) : l'aventure complète, hors quête (jusqu'au 21/12, la porte 24 en jouait la dernière vague, `golemOnly`). 6 vagues au nombre de monstres fini,
    puis le Golem (au plus 12 mini-golems), graine du jour, bonus de temps, écran de fin commun, « Reprendre la vague » après un K.O.
  - `QUIZ` (« Qui fête quand ? », `always`) : ouvert toute l'année depuis la liste des anniversaires.
  - `CANDLES` (« Souffle les bougies », `birthdayOnly`) : bouton du compte à rebours, uniquement le jour J.
  - `FREE_GAMES` : jeux libres sans lien avec les pingouins ni le calendrier : `CULTURE` (« Le Grand Quiz », 9 thèmes + « Le Juste Titre »),
    `GEO` (« Où est-ce ? », placer villes et villages sur la carte de France) et les jeux du jour (`DAILY_GAMES`).
    Ce sont des pages autonomes dans `public/jeux/` affichées dans un cadre (`FrameGame.jsx`, plein écran autorisé) ;
    elles renvoient leur score par `postMessage` (`{ type: '30years:score', game, score }`). Le record du site ne compte que les parties
    solo de 10 questions de culture G / de 10 lieux. Contours de la carte : IGN Admin Express via france-geojson (Licence ouverte).
  - Jeux du jour (`DAILY_GAMES`, un par jour ouvré du 20 au 27/11/2026, deux le 20 : `VOL` et `LANTERNES`, le 25 : `BALLON` et `MOUETTES`, le 26 : `REGATE` et `SAPIN`) : chacun a une date `from`
    (9 h, heure du navigateur) et s'ouvre seul, sans mise en ligne ce jour-là (`isUnlocked`) ; `dailyGames(now)` = ceux sortis en dernier. Ajouter un jeu : sa page dans `public/jeux/`,
    son entrée dans `src/games/index.js` (avec `from`) et son score maximal dans `JEUX` (`classement/api.js`).
    `VOL` (« Vol du soir », 20/11) : `public/jeux/vol-du-soir.html`, jet de Noël en 3D pixel (three.js r149 servi par le site :
    `public/jeux/lib/three.min.js`), mission de 3 min, console `window.vol` (`startMission()`, `bot(n)`, `endMission()`).
    `FUJI` (« Col du Fuji », 23/11) : `public/jeux/col-du-fuji.html`, contre-la-montre de 3 tours (trois couleurs, mêmes performances),
    11 circuits au choix (`CIRCUITS` dans la page, `?circuit=n`, retenu dans `col-du-fuji:circuit` ; le n° 1 est l'original, les 10 autres
    sont générés et vérifiés par `tools/fuji/`). Un circuit de plus chaque jour à 9 h, du n° 2 le 25/11 au n° 11 le 4/12 : mêmes dates
    dans la page (`opensAt` ; `?date=` simule une date, le site la transmet en mode test), dans `boards[].from` (`openBoards`, ligne
    `note` de l'Historique) et dans `ouvertureCircuit` (`classement/api.js` : chronos, imports et fantômes refusés avant, heure de Paris ;
    préversions et serveur local tout ouverts, variable `CIRCUITS_OUVERTS` = '1' ou '0' pour forcer). Le dernier circuit sorti
    s'ouvre d'office une fois (`col-du-fuji:dernier-sorti`). Un classement par circuit (`fuji`, puis `fuji-2` à `fuji-11` : `boards` dans
    `src/games/index.js`, `MIN_CIRCUITS` dans `classement/api.js`). Adversaire fantôme au choix : le n° 1 du classement du circuit
    (`GET /api/fantome`, table `fantomes` créée par l'API : le parcours d'un record, envoyé par le site après le score s'il est bien
    le record du joueur ; un record plus ancien est proposé une fois à l'ouverture du jeu depuis l'appareil qui le garde,
    `proposerFantome`), ton record (`col-du-fuji:fantome:1`, `…:c<n>`) ou le « fantôme du col » simulé au chargement (mentions des
    circuits 2 à 11 calées sur lui) ; score = temps en centièmes (`lowerIsBetter`, `format`, `CHRONOS`) ;
    console `window.fuji` (`setup('race')`, `bot(n, { k, turbo, drift })`, `state()`, `C`, `champ()`).
    En décembre, `?circuit=lac|village|quais|golem` (avec `&id=circuit-…`) joue l'un des quatre circuits d'hiver des portes
    (`WINTERS` dans la page : neige, sapins, glace, route qui glisse plus ; pas de choix de circuit ni de fantôme du n° 1).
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
    100 + 3 points par seconde d’avance, 50 en retard, −10 / s à contresens. Console `window.tokyo` (`start()`, `bot(n)`).
    Ne pas changer Tokyo en touchant au village (porte 7) : la page sans paramètre doit rester identique.
    Le lundi 30, pas de jeu du jour (`DAILY_UNTIL`) ni de bandeau des jeux : seulement le teaser de décembre (annonce givrée dès 13 h 30,
    `TeaserPopup.jsx` + `teaserWindow.js`, vidéo `public/film/teaser.mp4` dans `FilmPlayer.jsx` ; tuile « Le teaser » dans `GameTiles.jsx`).
    Le Train de Noël prévu ce jour-là (`public/jeux/train-de-noel.html`) reste dans le dépôt (sa variante `?id=train-tri` ne sert plus).
  - `LANTERNES` (« Les Lanternes », 20/11) : `public/jeux/lanternes.html`, logique façon « lumières » : toucher une lanterne inverse
    elle et ses voisines en croix ; 5 jardins du jour (3×3 à 5×5), objectif = solution la plus courte (algèbre dans le corps à deux éléments).
  - `SAPIN` (« Le Grand Sapin », 26/11) : `public/jeux/grand-sapin.html`, saut vertical façon Doodle Jump autour d'un sapin géant
    (le tour du tronc remplace les bords de l'écran ; on ne meurt qu'en tombant sous l'écran, un corbeau ne fait que bousculer).
    Sapin du jour généré en montant (`Pixel.daySeed('grand-sapin')`, `?seed=n` pour tester) : une « chaîne » de branches toujours
    atteignable (arc ≤ ce qu'on parcourt pendant le saut) + branches en plus qui mènent toujours à la suivante (pas de cul-de-sac),
    branches mortes, qui tournent, glaçons, ressorts, fusées, boules, corbeaux ; difficulté jusqu'à 520 m puis plus lente.
    10 pts par mètre + 50 par boule + 100 par corbeau sauté. Console `window.sapin` (`start()`, `bot(n)` : pilote parfait
    qui simule ses sauts, corbeaux compris ; `state()`).
  - `MOUETTES` (« Le théorème des mouettes blanches américaines », 25/11) : `public/jeux/mouettes.html`, enquête à la manière
    des romans de détective (histoire inventée, Brighton 1891) : 5 lieux en 3D au rendu réaliste (`SC` ; three.js en pleine définition,
    ombres des becs de gaz, tons ACES, brouillard, halos, nappes de brume, vie du décor `ANIM` ; sur téléphone moins de pixels et
    une seule lumière à ombres, et `adaptQuality` baisse encore si les images ne suivent pas), repères cliquables (`SPOTS`, indices
    `CLUES`, témoins `PEOPLE` dont les questions s'ouvrent avec les indices), 9 déductions (`QS`, 60 pts du premier coup, divisés
    par deux à chaque erreur) puis l'accusation (`FINAL` : coupable 200, mobile 80, manuscrit 80) + jusqu'à 100 pts de temps.
    Le télégramme, le registre et le journal de la capitainerie se lisent sur le document lui-même (`DOCS`).
    Partie sauvegardée (`mouettes:enquete`) ; seule la première enquête finie dans le site part au classement (`mouettes:premiere`).
    Un repère qui sort de l'image (la porte de la chambre 12 sur tout écran 16:9, Mary, Sir Reginald ou le tableau des clés
    sur téléphone) est ramené au bord avec une petite flèche (`placeSpots`, classes `bord-g` / `bord-d`) : jusqu'au 4/12, la porte
    était invisible, donc la déduction « Par où le voleur est-il entré ? » restait fermée (8/9) et l'accusation aussi.
    Console `window.enquete` (`solve(err)`, `state()`) ; `solve` appelle `examine` directement : il ne vérifie pas qu'un repère est visible.
  - En décembre, la liste « Novembre et bonus » (`GamesList.jsx`, prop `groups`) range les jeux en deux rubriques repliées :
    « Novembre » (jeux du jour de novembre, Le Grand Quiz, Où est-ce ?, la cave) et « Décembre » (mini-jeux d'avant, l'air de Papi) ; un clic déplie.
  - Où on les trouve : deux tuiles sous la liste « Ensuite » (`GameTiles.jsx` : les jeux du jour ; s'il n'y en a qu'un, « Historique »),
    bouton « Historique » de l'en-tête (`GamesList.jsx` : tous les jeux de novembre, jouables après leur jour),
    menu « Plus » de l'en-tête sur téléphone (la colonne de droite y est masquée), lien « Novembre » de l'accueil de décembre ;
    bandeau du 18/11 à 9 h au 29/11 (`GamesNews.jsx` + `src/utils/gamesNews.js`) : Le Grand Quiz et Où est-ce ?,
    puis le jeu du jour ; fermé ou joué, il ne revient qu'avec le jeu suivant (`30years:jeux-news` = `vu:<id>`).
  - Les adresses `/aventure`, `/monts`, `/reveillon`, `/chrono`, `/banquise`, `/tour`, `/relais`, `/farandole`, `/petards`, `/mings`, `/quiz` et `/bougies` ouvrent ces jeux à tout moment pour tester ;
    `/culture` et `/ou-est-ce` ouvrent les jeux libres (adresses à partager).
- Missions de décembre (`MISSION_GAMES` dans `src/games/index.js`, histoire « Le Réveillon de Mamie », en cours) : le gros jeu du jour,
  à côté du mini-jeu de la porte. Pas encore placées dans le calendrier : `?jeu=boule`, `?jeu=stand`, `?jeu=choeur`, `?jeu=papi` en mode test.
  Elles sont dessinées au crayon comme les films : `src/games/crayon/kit.js` est GÉNÉRÉ depuis `tools/film/crayon/engine.js` et `cast.js`
  (`node tools/film/crayon/build-game-kit.mjs`) ; `src/games/crayon/sprites.js` peint les sprites une fois, hors écran (jamais dans la boucle).
  - `BOULE` (« La grande boule », mission de la porte 10, `src/games/boule/`) : vue de dessus, pousser une boule de neige jusqu'à la place ; elle grossit sur la neige
    fraîche, emporte les objets assez petits, perd de la neige contre les murs. Village du jour (graine). Score = diamètre × 10 (× 0,5 sans arrivée)
    + objets + 10/s d'avance. Console : `window.boule` (`bot()`, `game` pour avancer la partie à la main).
  - `STAND` (« Le stand du marché », mission de la porte 3, `src/games/stand/`) : pelote + modèle, tricot en rythme (zone verte), servir le bon client ; caisse :
    commander de la laine ou défaire un tricot. 3 heures de marché, clients du jour. Score = sous × 5 + ravis × 15 + série × 20. Console : `window.stand`.
  - `CHOEUR` / `PAPI` (« Le chœur du réveillon », 3 déc., et « L'air de Papi », 23 déc., `src/games/choeur/`) : jeu de rythme à 3 voix, son synthétisé
    en direct (Web Audio, horloge du son = horloge de la partie), chants originaux ; l'air de Papi reprend le thème des films. Deux classements séparés.
    Console : `window.choeur` (`autoplay(0.9)`, `noAudio = true` pour les tests sans son).
- `src/games/GameCanvas.jsx` : moteur commun des jeux canvas (boucle, mise à l'échelle, clavier, souris, tactile).
  `fixedStep` : mise à jour à pas fixe de 1/120 s (obligatoire pour les jeux de décembre, sinon la partie dépend de la fréquence de l'écran).
  Les gestionnaires `pointer*` reçoivent l'identifiant du doigt (multi-touch).
- Vue compacte (Speed Dial et panneau web de Vivaldi) : `?dial`, `/dial`, fenêtre de 480 px de côté ou moins, et en décembre toute fenêtre
  de 520 px de large ou moins sur un ordinateur (souris : `useDialMode`) ; un téléphone garde la page complète. `src/components/Dial.jsx` ;
  en décembre `DialNoel` : affiche et titre de la porte du jour, épisode (vu / à voir), jeu (essais), anniversaire du jour ou prochain, éclats.
- Agenda des anniversaires (gratuit, sans compte ni serveur) : des fichiers iCalendar à télécharger et ajouter une fois à l'agenda du téléphone.
  `/anniversaires.ics` (tout le monde) et `/anniversaires/<prenom>-<jjmm>.ics` (une personne) sont générés à chaque build depuis
  `birthdayLogic.js` par `src/utils/agenda.js` + le plugin Vite `tools/agenda/vite-plugin.js` (servis à la volée par `npm run dev`) ;
  `public/_headers` leur donne le type `text/calendar`. Un événement d'une journée par collègue, chaque année (`RRULE:FREQ=YEARLY`, sans année
  ni âge, « Noël » exclu), rappel à 9 h le jour J, lien vers le site. Identifiant stable prénom + jour (`agendaPeople`, UID des fichiers et clé
  de `30years:agenda`) : ne pas changer sa forme. **Compléments** : le navigateur retient ce qu'il a déjà ajouté (`src/utils/agendaStore.js`) ;
  quand une personne est ajoutée à la liste, le bouton de la liste devient « 1 nouvel anniversaire » (pastille sur le menu du téléphone)
  et la fenêtre ne propose qu'elle (son fichier, ou un lien direct Google Agenda). Fenêtre « Dans mon agenda » (`AgendaModal.jsx`) :
  bouton de la liste « Ensuite », menu du téléphone, adresse `/agenda` ou `?agenda` (à partager) ; onglets iPhone, Android, Ordinateur
  (QR code vers `/agenda`, fait maison dans `src/utils/qr.js`). Google Agenda n'importe un fichier que depuis un ordinateur.
- Calendrier des anniversaires de l'année (`src/components/AnneeModal.jsx`, demande du commanditaire, 9/12) : les 12 mois en mini-calendriers
  (6 par rangée sur ordinateur, 2 sur téléphone, ouvert sur le mois en cours), jours d'anniversaire marqués (gris s'ils sont passés, le prochain
  en blanc cerclé d'or avec l'étiquette « prochain »), aujourd'hui entouré, les prénoms sous chaque mois ; ‹ › (ou ← →) pour l'année d'avant
  ou d'après, Échap pour fermer ; « Noël » n'y figure pas. Ouvert par « Les anniversaires de toute l'année » (carte des anniversaires de l'accueil
  de décembre, `noel-annee`), la pastille « Toute l'année » de la liste « Ensuite » (`UpcomingList`, `onAnnee`), « Calendrier annuel » dans le menu
  « Plus » du téléphone, ou l'adresse `/annee` (ou `?annee`, à partager).
- « Le point du jour » (`src/components/RecapDecembre.jsx`, demande du commanditaire, 10/12 : motiver les joueurs) : au premier lancement
  d'un jeu de porte de la journée (`openGame` dans `App.jsx`), une animation par-dessus la fenêtre du jeu récapitule décembre : le podium du
  général qui monte (`GET /api/quete`, points qui défilent), ta place et l'écart avec la place du dessus (ou « Tu mènes la danse »), puis le champion
  de chaque porte ouverte (classement « Officiel » de chaque jeu, la porte du jour en tête : « la place est libre » s'il n'y a pas encore de score),
  « tu en tiens N ! » ; « C'est parti ! », Échap (le jeu derrière reste ouvert) ou un clic à côté. Une fois par jour et par navigateur
  (`30years:recap` = jour de Paris, `src/utils/recap.js`) ; rien si l'API ne répond pas en 2,5 s ou si personne n'est classé.
- La cave d'Halloween (« L'Envers », `src/envers/`) : plus de passage par la molette depuis le 30/11, mais elle est revenue le 1/12 dans le menu
  « Plus » du téléphone et dans la liste « Novembre et bonus » (ordinateur et téléphone, `ENVERS_ENTRY` daté du 12/11) (entrée « L’Envers, la cave » : `envers` dans `App.jsx`, `EnversGame` chargé à la demande, styles `.envers` en fin
  d'`app.css`) ; une victoire envoie le temps au classement `envers` (`ENVERS_BOARD`, aussi dans le bouton « Classements » en décembre).
- « Sous la banquise » (`public/jeux/abysses.html` + `public/jeux/abysses-js/` (les scripts ; pas le même nom que la page : Cloudflare sert la page à l'adresse `/jeux/abysses`), demande du commanditaire, 12/12 : un jeu au rendu jamais fait ici ;
  adresse directe `/jeux/abysses.html`, `?q=haut|bas` pour forcer la qualité).
  **Le cadeau du 25 décembre** (demande du commanditaire, 20/12) : ouvert le 25 à 9 h, ou dès la victoire de la porte 24 (demande du commanditaire, 21/12), à qui a rapporté les 24 éclats (`ABYSSES` dans `src/games/index.js`,
  `needShards` vérifié par `isUnlocked` ; avant, `openGame` dit combien il en manque). Où : talon « Le cadeau des 24 éclats » du jour 25 de l'accueil
  (sinon « Il t'en manque N » et la carte de la quête), bouton « Plonger sous la banquise » à la fin du film final (`dive` / `onDive` de `FilmPlayer.jsx`),
  classement dans la rubrique « Décembre » dès le 25, même sans les éclats (`JEUX.abysses` = 8 500). Pas une porte : ni essais officiels ni éclats.
  La « Balade libre » n'envoie pas de score (sans limite d'air, elle finirait au maximum). Verrou côté site seulement : l'adresse directe reste ouverte.
  Exploration sous-marine en 3D réaliste (three.js r149 du site, aucun modèle ni texture importés, rien de repris d'un jeu existant : seulement le principe
  d'une plongée d'exploration). On pilote « L'Orque » (petit sous-marin d'exploration à la livrée d'orque, Flocon aux commandes ; « La Bulle » jaune du début reste en `?sub=0`) de la surface (−0 m) aux abysses (−320 m) :
  photographier 13 choses (voir plus bas), retrouver les 12 éclats (ils viennent au sous-marin à moins de 8 m), descendre le plus bas possible ; 4 min 20 d'air, décompté une fois sous l'eau
  (+8 s par éclat, `AIR_ECLAT`, depuis le 21/12 : chercher, c'est aussi pouvoir descendre plus bas) ; **sonar** (R, bouton « Sonar » du téléphone, `sonar()` / `majSonar()` :
  pendant 6 s un repère qui nomme sans dévoiler (`ECHO` : « grand animal », « des os »…) et sa distance, pour chaque éclat à 160 m et chaque sujet à 220 m, même derrière soi (◀ ▶) ; 12 s de recharge ; on se perdait dans le noir),
  ou « Balade libre ». Ambiance voulue par le commanditaire (12/12) : sombre, et tout ce qui luit ressort (`JOUR` = 0,6 dans `a5-jeu.js` : jour bas de nuit polaire ;
  noir vers 130 m), créatures spectaculaires. Score = photos (100 à 1 000) + éclats (150, 200 sous 150 m) + 2 par mètre de profondeur + 2 par seconde d'air rapportée (seulement si l'on remonte de soi-même ou si tout est trouvé) ; `postMessage` `30years:start` / `30years:score` (`?id=`).
  **Refonte du 21/12 au soir** (demande du commanditaire, « Oui, tout », après le bilan `rendu/abysses/BILAN.md` du PC) :
  - *La photo* (`voit` / `photo` / `cadre` / `prendre` dans `a5-jeu.js`) : il faut vraiment voir le sujet (à l'écran, pas derrière le sous-marin, le relief, un rocher, un pilier ni un iceberg : `libre`),
    1,3 s dans le viseur. Au déclic la caméra le cadre 2 s (`Ph` ; cétacés et squelette de profil, cloche dans son arche, œil du Kraken ; écran debout : sujet dans le haut), le temps et l'air ralentissent, une lampe l'éclaire
    s'il fait noir (`nv` : une lumière de `AB.LUM` que le halo de l'eau ignore, sinon l'image blanchit ; force par sujet : `ECLAIRAGE`). L'image va sur la fiche, dans le carnet (un album : J, P ou Échap, qui met l'air en pause ;
    indices `INDICES` pour le reste) et sur l'écran de fin. Tout reste dans la page : rien n'est envoyé ni enregistré. Le Kraken se photographie à moins de 95 m, œil ouvert.
  - *Le fil* (`a6b-guirlande.js`) : la guirlande tombée du village va du trou de départ à l'antre en passant entre les cloches et devant le squelette ; une ampoule tous les 15 m, une lueur qui court vers le bas, trois vraies lampes au plus.
    La flèche suit `FIL` (carillon, cachalot s'il est par là, squelette, Kraken), puis les éclats, puis le reste ; en remontée ou à moins de 30 s d'air, elle mène au trou le plus proche (`TROUS`, deux ajoutés au-dessus du canyon et de l'antre).
  - *Début et fin* : départ en surface face au village (déplacé dans l'axe du canyon, sapin illuminé), première photo, « X pour plonger ». Alerte à 30 s, bips à 10 s ; revenir en surface après −60 m termine la plongée (4 s pour changer d'avis), tout trouver aussi (`finish(true)`).
    Balade libre : bouton « Terminer ». Une plongée dure 6 min au plus.
  - *Kraken* : ventouses qui s'allument du bout des bras vers la tête (`uOct.w`), œil plus lumineux, battement de cœur sourd (`FA.eveil`).
  - *Coulée* : elle glisse le long des pentes et ne s'arrête que sur du plat. Halo des éclats posé sur l'eau et non additionné (doré, il virait au rose sur le bleu).
  - *Bugs corrigés* : dans `setI` (`a3b-especes.js`), l'échelle écrasait la position : tous les manchots et les poissons étaient au même point, hors de l'eau. `#boutons { display: grid }` l'emportait sur `.tac` : boutons tactiles visibles à la souris. Les rondes des orques et des narvals
    traversaient des icebergs. La caméra essaie une douzaine d'angles et garde le moins gêné (`gene` : sous-marin dans le champ, iceberg, relief, arche) : contrôler un changement sur des albums entiers, pas sur une photo.
  Scripts, dans l'ordre : `a1-moteur.js` (le modèle de l'eau branché dans le « brouillard » de three.js : `fogColor` = (jour, caustiques, libre), `fogDensity` = le temps ;
  absorption rouge → vert → bleu avec la profondeur (`abAbsorb`), couleur de l'eau selon la direction (`abWater`), caustiques sur tout ce que le soleil éclaire (`abSun`),
  image en haute dynamique, halo, tons ACES) ; `a2-eau.js` (surface vue du dessous avec réfraction et réflexion totale, plaques de banquise et icebergs qui laissent
  passer le jour (`aGlow`), rayons de lumière entre les plaques, poussières éclairées par le jour puis par les phares) ; `a3-faune.js` (outils : corps en sections `profile`/`loft`,
  nageoires `fin`, peau peinte point par point `skin`, nage dans le shader `swim` ; la baleine à bosse) ; `a3b-especes.js` (cachalot, orque, narval, manchot, poisson, méduses,
  rorqual bleu de 28 m, méduses géantes, et le Kraken : une pieuvre à l'échelle 3,2 (bras de 110 m animés dans le shader, ventouses qui luisent) dont l'œil de 11 m
  (`F.oeil` : iris doré et pupille en barre calculés dans le shader, paupières) s'ouvre à moins de 200 m, cligne, suit le sous-marin et se rétracte sous les phares ;
  le fond s'aplanit autour de son antre (`calm` dans `AB.depthAt`) pour qu'on le voie de loin ; leurs trajets : `buildFauna`) ; `a4-fonds.js` (relief `AB.depthAt`, rochers, varech, anémones, lampes des abysses,
  cheminées, squelette de baleine, éclats) ; `a6a-carillon.js` (le carillon englouti, voir « Rendu réaliste » plus bas) ; `a6b-guirlande.js` (le fil) ; `a6-merveilles.js` (poussières d'or du carillon, chaînes de salpes
  lumineuses en pleine eau, archipel vu de la surface, balancement et sonnerie des cloches) ; `a7-sousmarins.js` (trois autres sous-marins proposés le 12/12, le commanditaire n'aimant pas « La Bulle » : L'Orque, La Raie, Le Scaphandre ;
  il a choisi L'Orque, modèle par défaut ; `?sub=0|2|3` pour les autres ; phares communs : `AB.subEquip` ; le pilote `pilote()` est Flocon, en vrai manchot depuis le 14/12, voir « Rendu réaliste » : on le voit de face sur l'écran d'accueil) ; `a5-jeu.js` (sous-marin, phares, commandes clavier / souris / tactile, carnet, score, son synthétisé) ; `a9-studio.js`
  (`?studio=baleine|cachalot|orque|narval|manchot|poisson|pieuvre&cam=x,y,z,tx,ty,tz&w=lacet,tangage,roulis` : un animal seul, image fixe).
  On peut faire surface en eau libre (demande du commanditaire, 12/12) : le sous-marin flotte à −0,15 m, la caméra sort de l'eau (`P.surf`), et quand `cameraPosition.y > 0`
  tout passe en « air » (brume légère dans `fog_fragment`, ciel `skyAir` de `a2-eau.js` : braise à l'horizon, étoiles, aurore ; mer qui reflète le ciel ; dessus enneigé des plaques ;
  îles de l'archipel, fenêtres allumées et grand sapin à l'Étoile dans `a6-merveilles.js`) ; 13e observation « L'archipel sous l'aurore », seulement en surface (`cond`).
  Commandes et plongée refaites le 12/12 (demande du commanditaire) : touches repérées par leur place (`e.code`) : Z Q S D ou flèches, E / A (ou Espace / C) pour monter
  et descendre à la main, X : coulée, V : remontée, Maj : turbo, L : phares ; téléphone : manette à gauche, à droite Monter, Couler et Turbo qui restent enclenchés
  (on peut donc couler et accélérer à la fois) et Phares. Ballasts `P.ball` (−1 coulée, 0 stable, +1 remontée, `ballast()`, pastille `#ball`) : ils s'arrêtent seuls
  sur un fond plat, sous la glace ou en surface. Caméra : au-dessus et tournée vers le fond en coulée, dessous et tournée vers la surface en remontée (`P.vs`), champ qui
  s'élargit avec la vitesse, légère inclinaison en virage, secousse et bruit de coque aux chocs (`choc()`). Collisions : fond, glace (plafond dessous, mur en surface :
  `W.floeAt`), icebergs, rochers, cheminées, cloches, grands animaux (trois boules le long du corps), manteau du Kraken. Bulles (`bulles()`) : sillage et purge des ballasts.
  Les données lourdes d'un animal sont dans `objet.ab` (jamais dans `userData`, que `clone()` recopie en JSON). Console `window.abysses` : `state()`, `goto(x, y, z, cap)`,
  `start(libre)`, `finish()`, `lampe(oui)`, `freeze(true)` + `step(n, dt)` (avancer sans la boucle d'affichage), `key('av'|'ar'|'g'|'d'|'h'|'b'|'t', vrai)`.
  Tests en image : `python3 -m http.server 8941` dans `public/`, puis `tools/abysses/shot.cjs` (une vue), `tour.cjs` (plusieurs vues), `jeu.cjs` (partie pilotée + téléphone ; en rendu logiciel les images s'empilent, d'où les longs délais des captures),
  `cam.cjs` (vues libres : sous-marin posé, caméra et cible au choix, sans l'interface ; `HUD=1` la garde, `QS='q=bas'` la qualité basse).
  `python3 tools/abysses/unique.py <sortie.html>` assemble le jeu en un seul fichier (page d'essai hors du site).
  **Rendu réaliste** (choix du commanditaire, 12/12 : « réaliste », après avoir trouvé le premier rendu « très AI slop » ; scène témoin = la vallée du carillon) :
  - Le carillon (`a6a-carillon.js`) : une allée de 11 arches qui descend le canyon (z 244 à 394), de plus en plus hautes jusqu'à la grande arche de 42 m
    plantée au milieu, tournées vers qui arrive d'en haut. Arches en pierre de taille montées bloc par bloc (`block` : boîte aux arêtes adoucies et ébréchées,
    joints sombres et dépôt clair en couleurs de sommets ; piliers en assises, arc brisé de 2 × 8 claveaux, mur éboulé au-dessus, pierres tombées ;
    ~1 400 blocs, un seul maillage). Posée sur le plus haut de ses trois appuis (le pilier d'aval descend plus bas ; un pilier plus haut que
    la naissance de l'arc donnait des blocs à l'envers et un pixel noir). Cloches de bronze au vrai profil (robe épaisse, filets, anses, battant), textures
    calculées (vert-de-gris en coulures, croûte, frise de flocons gravée qui luit), intérieur éclairé par le battant ; deux festons de lampions par arche
    (« les guirlandes ne se sont jamais éteintes »). Collisions : cloches (`MV.bells`) et piliers (`MV.piers`).
  - Les lumières du fond (`AB.LUM` dans `a1-moteur.js`) : jusqu'à 16 sources à la fois (7 en qualité basse), les plus proches de la caméra, envoyées à toutes
    les matières (`abLocal` dans `lights_fragment_begin`, nombre dans `fogColor.z`). `AB.LUM.add({ p, c, r, a + cos | src })` : une cloche éclaire sous son bord
    (abat-jour : axe + cosinus), une guirlande partout (`src` = taille de la source, pas de point brûlant ; jusqu'au 14/12 l'abat-jour s'appliquait aussi à ces sources et n'en éclairait qu'un côté). Lumière chaude éteinte par `abExtL` (elle reste dorée :
    parti pris) ; matières qui luisent chaud : `material.defines = { AB_WARM: 1 }` (pas dans le constructeur, three.js l'ignore).
  - La lumière dans l'eau (`mVol`, demi-définition, tiers en qualité basse) : pour chaque pixel, la lumière renvoyée par l'eau entre la caméra et le premier objet,
    en forme fermée (source en 1/d², partie du rayon dans le cône de la source) : lueur des cloches et des guirlandes, faisceaux des phares (`E.spots`).
    Elle a besoin de la profondeur (`depthTexture` de la cible principale) ; remontée en pleine définition par profondeurs voisines (`volUp`, sinon frange autour
    des silhouettes). Les anciens cônes des phares sont masqués. Ne jamais multiplier une valeur douteuse par 0 pour la « couper » : NaN × 0 = NaN, et le flou l'étale en losange noir.
  - Phares : affaiblis par l'eau (`abExt`) et par le carré de la distance ; ombres portées d'un seul phare (qualité haute, `PCFShadowMap` 1024) sur le terrain,
    la pierre, les cloches et les rochers. Lointain adouci par l'eau (`mSoft`, mélangé selon la distance). Rayons du jour estompés au-delà de 40 m.
  - Le sous-marin (`orque()` dans `a7-sousmarins.js`, refait le 13/12 : « plus réaliste ») : un vrai petit sous-marin d'exploration à la livrée d'orque.
    Coque à sections (`HULL`, `hullGeo` ; `hullX(z, y)` donne sa demi-largeur), peinture calculée une fois (`hullPaint` : dos noir, ventre blanc, tache derrière
    la bulle, joints, rivets, trappes, « L'ORQUE » sur les deux flancs, coulures, rayures ; couleur + relief + brillance), aileron-kiosque, plans avant, empennage
    (`aile` : profil d'aile tendu entre deux points), tuyères profilées à hélice cinq pales, ballasts, patins, mains courantes, rampe de phares, bras, feux de bord.
    Pièces fusionnées par matière (`put`). Bulle : bride boulonnée, un voile teinté et une coque additive qui ne garde que les reflets (`AB_ADD` : l'eau l'éteint
    sans y remettre sa couleur). Reflets d'environnement `AB.env` (petite scène rendue une fois dans `AB.engine`), dosés par la profondeur
    (`S.envMats`, `envMapIntensity` dans `a5-jeu.js`). Peinture peu brillante exprès : sous l'eau, un reflet net du soleil fait une tache blanche avec le halo.
  - Flocon, le pilote (`pilotKit` + `pilote` dans `a7-sousmarins.js`, refait le 14/12 : « réaliste dans ce contexte de jeu sous-marin ») : un vrai manchot
    (corps en sections au plumage peint : dos noir bleuté, ventre blanc, joues blanches, peau sombre autour de l'œil ; tête modelée, yeux bruns, bec sombre à dessous
    orangé, ailerons en lame à face intérieure blanche) qui garde ce qui le fait reconnaître : bonnet rouge tricoté à revers clair et pompon de brins, écharpe.
    Personnage original (ne rien reprendre d'un manchot connu). Autour de lui : siège baquet, harnais, casque radio, deux manettes, pupitre et écrans.
    Textures et maillages faits une fois (`PIL`), partagés par les trois sous-marins. La lampe du poste est une lumière du fond (`AB.cabLum`, suivie par
    `S.cabA` dans `a5-jeu.js`) : une vraie lampe faisait une tache blanche sur la bulle, devant le pilote. Piège rencontré : un maillage tourné à l'envers
    montre son intérieur (le dos noir vu à la place du ventre) ; et `pow` d'un nombre à peine négatif donne un pixel noir (bec).
  - Les rayons du jour (13/12, à la place des bandes plaquées, qui faisaient faux) : calculés dans `mVol`. Le long du regard, dans la tranche 0 à −78 m,
    on additionne la lumière entrée par la surface dans l'axe du soleil : la carte de la glace vue du dessus (`E.ice`, dessinée dans `a2-eau.js`) fait l'ombre
    des plaques, deux bruits en crêtes qui défilent (`ridges`) font les nappes sous les vagues. 16 pas (7 en qualité basse), départ tiré au sort par pixel puis lissé
    par profondeurs voisines (`mVolB`, sinon une trame se voit). Éteints au-delà de 70 à 125 m et caméra hors de l'eau.
  - Coût : ~2,1 M de triangles par image en qualité haute (poissons, lampes des abysses et cloches allégés). Si l'ordinateur peine (`loop` dans `a5-jeu.js`) :
    d'abord `E.leger` (plus d'ombres ni de flou, 8 lumières), ensuite seulement la définition. Les rendus de test forcent `E.scale = 1` (sinon la baisse automatique fausse l'image).

## Classements en ligne (Cloudflare Pages Functions + D1, gratuits)

- `functions/api/[[route]].js` : toutes les adresses `/api/…` ; le code est dans `classement/api.js` (testable hors Cloudflare).
  Seules ces adresses font tourner du code (Cloudflare génère `_routes.json`) ; le reste du site reste statique et gratuit.
- `classement/schema.sql` : tables `joueurs` (pseudo + empreinte du code de récupération), `cles` (une clé par navigateur, en empreinte),
  `scores` (chaque partie, date de Paris) et `records` (meilleur score par joueur et par jeu). Ni e-mail ni adresse IP.
- Côté site : `src/utils/leaderboard.js` (client, pseudo + clé dans `30years:joueur`) et `src/components/Leaderboard.jsx`
  (panneau « Classement » de la fenêtre de jeu). En fin de partie (score > 0), le panneau s'ouvre : sans pseudo, il le demande une fois
  en montrant la place qu'aurait ce score ; ensuite chaque score part tout seul. Onglets « Officiel » (portes de décembre : meilleur des N premiers essais depuis l'ouverture), « Toujours » et « Aujourd'hui »
  Si l'API ne répond pas (`npm run dev`, base absente), rien ne s'affiche.
  Avant chaque jeu (`GameModal.jsx`) : sans pseudo, `PseudoGate.jsx` le demande d'abord (« Jouer sans pseudo » : plus demandé jusqu'au
  prochain chargement). Avant certains jeux, une question à quelqu'un (`src/utils/avis.js` + `AvisPopup.jsx`, ex. « Laura, tu as pensé quoi
  de Hunger Games du coup ? » avant les jeux du 20/11) : 5 étoiles + commentaire, `POST /api/avis`, table `avis` créée par l'API à la
  première réponse ; lecture : `SELECT * FROM avis ORDER BY id DESC;` dans la console D1, ou `POST /api/admin { "action": "avis" }`.
  Podium (les 3 premiers en marches) puis la suite de la liste ; classement en direct : rechargé toutes les 20 s tant que le panneau est ouvert
  et l'onglet visible, lignes qui changent en surbrillance, arrêt après 5 min sans changement (repart au retour sur l'onglet).
- Bouton « Classements » de l'en-tête (ordinateur ; menu « Plus » sur téléphone ; bouton du bandeau des jeux tant qu'il est affiché, car il le recouvre) :
  `BoardModal.jsx`, rangé en rubriques depuis le 9/12 (35 pastilles d'un coup, c'était trop : demande du commanditaire) : en haut « Décembre »
  (le général puis les portes ouvertes, la plus récente en tête, numéro de porte devant le nom), « Novembre » (jeux du jour et jeux libres sortis,
  la cave) et « Bonus » (le quiz, les bougies, en décembre les mini-jeux d'avant), chacune avec son nombre de jeux ; seules les pastilles de la
  rubrique du jeu affiché sont montrées ; changer de rubrique rouvre le dernier jeu vu dedans (`boardGroups` dans `App.jsx`, `lastSeen`).
  À l'ouverture : le jeu de la porte du jour (sinon le jeu du jour). Sans pseudo, un record déjà fait dans ce navigateur est montré en « Toi ? » avec sa place,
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

## Verrou de la production (demande du commanditaire, 22/12)

- `functions/_middleware.js` + `classement/verrou.js` : avant leur heure, les adresses directes des jeux (`/jeux/chute`, `chut`, `golem`, `abysses` et leurs scripts),
  des films et affiches à venir (`ep16` à `ep19b`) et `archipel.html?episode=N` renvoient à l'accueil (pages) ou répondent 404 (fichiers). Heures tirées de `DOORS` ;
  le film du 25 et Sous la banquise s'ouvrent le 24 à 9 h ; « Chut » reste fermé tant qu'il n'a pas de porte. Ouvert sur les préversions de branches et en local.
- `public/_routes.json` limite les adresses qui font tourner du code (offre gratuite : 100 000 par jour) : y ajouter toute nouvelle page à cacher, et garder `/api/*`.
- Dans le site, `/mings` et les autres adresses directes n'ouvrent plus un jeu dont la porte est fermée (sauf mode test). Les titres à venir restent lisibles dans le code du site.
- **Pages retirées** (demande du commanditaire, 22/12 : « bloquer les pages bonus sans date qui ne doivent plus être sur le site ») : `retire: true` dans `src/games/index.js`
  (`/aventure`, le chœur du réveillon : ouverts seulement en mode test), et dans `verrou.js` le Train de Noël et les variantes `circuit=village|quais|golem`, `?id=` de la régate,
  des lanternes, de la montgolfière et du vol du soir. `/bougies` ne s'ouvre que le jour d'un anniversaire. Une adresse directe n'ouvre que ce que `isUnlocked` ouvre.
- Tests : `node tools/classement/verrou.mjs` ; `VERROU=1 MAINTENANT=2026-12-22T08:00:00+01:00 node tools/classement/serveur.mjs` sert `dist/` comme la production.

## Règles à respecter

- Performance : pas de `backdrop-filter`, animations en `transform`/`opacity`, décor masqué pendant un jeu (`.app.is-gaming`),
  sprites des jeux dessinés une fois dans un canvas hors écran. Viser 60 images/s.
  Dans les boucles de jeu : pas de `shadowBlur`, pas de dégradé recréé à chaque image (décors préparés hors écran), halos en image.
- Jeux de décembre : une partie dure 2 à 6 minutes maximum, et chaque jeu affiche un score détaillé pour se comparer entre collègues.
- Git depuis le PC du commanditaire (Windows, fins de ligne CRLF) : committer avec `git -c core.autocrlf=true`.
- Le bouton « Souhaiter un joyeux anniversaire » n'est actif que le jour J.
- Tester les jeux : en mode test, la console expose `window.flocon` (aventure, ex. `flocon.startWave(10)` pour le boss),
  `window.fort`, `window.traineau`, `window.foule`, `window.chorale`, `window.bougies`, `window.guirlande` (`solve()`), `window.relais`,
  `window.banquise` (La Grande Glissade : `bot()`, `solve()`), `window.farandole` (La Farandole de Flocon : `bot()`, `state()`),
  `window.petards` (Pétards de neige : `bot()`, `verify()`) et `window.mings` (À la queue leu leu : `bot()`, `level(n)`, `solve()`).
- Calendrier : les week-ends n'ont pas de porte (texte « Pas de porte aujourd’hui » dans `src/utils/advent.js`), le 25 = film final.
- Ne pas committer `preview-local/`, `design demos/` ni `Claude outputs/`.
- **Essais bonus** (porte 17, demande du commanditaire le 17/12 : « 2 de plus pour tout le monde, même ceux qui en ont joué 50 ») :
  `bonus: { n: 2, depuis }` dans `DOORS` ; les places officielles d'un joueur = ses N premières parties, puis les B premières commencées
  après `depuis` (11 h 45) au-delà des N (`places`, `rangOfficiel`, `rangBonus` dans `calendar.js`). Serveur : colonne `m` de `sqlEssais`
  (parties commencées après l'heure, jusqu'à celle du score) et `sqlCompte` / `compte` ; `GET /api/essais?jeu=` donne au site le nombre
  de parties commencées avant l'heure (`avant`, tous appareils), gardé dans `30years:quest` (`avant`, `setAvant`). Bandeau, messages
  de fin et d'abandon : « essai bonus 1/2 » pour qui avait dépassé ses N essais ; pour les autres, simplement « 6 premiers essais ».
  Le matin même, la porte était passée de 4 à 6 essais (11 h 34) : ça rendait officielles les parties 5 et 6 déjà jouées, d'où les bonus.
  Tests : `node tools/classement/test.mjs` (joueurs à 2, 5 et 50 parties avant l'heure).
- **Une seule partie officielle** (portes 21, 22 et 23, demande du commanditaire le 20/12 : les plaques et les grottes du jour s'apprennent par cœur) :
  `tries: 1` dans `DOORS` ; textes au singulier partout où `off.max === 1` (« Une seule partie compte », `essaisTexte`) ; chaque jeu se joue
  jusqu'au bout (Glissade : « Passer » ; Mings : « Continuer » ; Chut : être vu coûte des points, plus de fin de partie) ; le mode tranquille
  de la Glissade n'est proposé qu'après la partie officielle (`officielJoue`).
- Fenêtre des jeux de porte sur téléphone (≤ 760 px, `game-panel.is-porte`, 17/12 : « le rendu mobile est moche ») : bandeau des essais
  sur une ligne (`game-essais__court`, la règle reste écrite), sans sur-titre ni paragraphe d'aide (chaque jeu montre ses règles).
- **Quota de la base** (17/12 vers 15 h : « D1 row read requests are temporarily blocked », limite gratuite de 5 millions de lignes lues
  par jour, coupure jusqu'à minuit UTC) : le comptage des essais faisait une sous-requête par score (coût en carré du nombre de parties),
  recalculée environ 6 fois par affichage du classement, toutes les 20 s par panneau ouvert. Depuis : `sqlEssais` lit scores et départs une seule fois
  (fonctions de fenêtre, clés 2 × id et 2 × apres + 1) ; la liste d'un onglet (`listePortee`) et le classement général sont calculés
  une fois et partagés 20 s / 30 s dans l'isolat (`memo`, effacé par chaque score : `oublierMemo` ; `CACHE_MS` = 0 pour s'en passer) ;
  index `departs_joueur` pour le rythme des départs. Mesuré sur 1 900 scores et 2 100 départs : officiel de la Farandole ~27 700 → ~800
  lignes lues, général ~52 000 → ~4 000. Le site garde les départs et les scores qui ne passent pas (`30years:attente`, `viderAttente`
  au chargement et toutes les 2 min, dans l'ordre, 4 jours au plus) et le dit au joueur (« ton score est gardé »).
  Passer le compte Cloudflare en Workers Paid (5 $ par mois) lève la limite en quelques minutes : décision du commanditaire.
- **Partie rendue** (demande du commanditaire, 23/12 : la partie de Persil avait planté) : `RENDUES` dans `calendar.js` (`pseudo`, `jeu`, `depart` = id de la table
  `departs` de production) : le serveur ignore ce départ (`sqlRendues`), le navigateur du joueur retire la partie abandonnée au chargement (`rendreParties`).
- `GET /api/quete` : classement de la quête (points de place cumulés sur les portes ouvertes : round(100 × (N − place + 1) / N)).
  **Malus des rattrapages** (demande du commanditaire, 22/12 : « si on joue après le 25 […] 80 % des points ») : `MALUS` dans `calendar.js`
  (`depuis` = 26 décembre, heure de Paris, une seule date pour toutes les portes, jamais le jour de la porte ; `part` = 0,8 ; 1 = pas de malus,
  textes compris). Pour chaque porte : les points gagnés jusqu'au 25 sont acquis (places comptées entre les scores faits à temps, donc un
  rattrapage ne les baisse pas) ; un essai officiel joué ensuite rapporte round(0,8 × points de sa place au classement officiel complet) ;
  on garde le meilleur des deux. Une partie commencée le 25 et finie le 26 est à temps. Éclats, records et classements par jeu : inchangés.
  `tard` dans la réponse = nombre de portes comptées à 80 %. Un score gardé pendant une coupure (`30years:attente`) compte à la date où il arrive.
- `POST /api/depart { jeu }` + jeton : une partie d'une porte ouverte commence (table `departs`, créée par l'API : `apres` = plus grand id
  de `scores` à ce moment). Classement « Officiel » et quête : le rang d'essai d'un score = parties commencées avant lui + scores arrivés
  sans départ (avant le 3/12, ou envoi raté) ; seuls les N premiers comptent, une partie abandonnée prend sa place sans score (`sqlEssais`).
  Affiché dans la fenêtre « Classements » (pastille « Général », la première en décembre : `GENERAL_BOARD` dans `App.jsx`, `GeneralBoard.jsx`,
  rechargé toutes les 30 s, ex aequo = mêmes points et mêmes éclats), dans la quête (`QuestModal.jsx`) et sur l'accueil de décembre (`usePodium('quete')`).
