# Les films de la quête

## Les cinématiques d'épisode (chapitres 2, 3 et 4, environ 1 min chacune)

Avant chaque épisode : le méchant précédent vaincu (l'éclat rejoint l'écharpe de Flocon), le chemin sur la carte,
le dérèglement causé par le méchant suivant, puis Flocon qui arrive pour l'affronter et le titre de l'épisode.
- `v3/film_eps.js` : les plans (`FILM2`, `FILM3`, `FILM4`, `renderEp`). Ils réutilisent le prologue (`film_v3.js`, `mock.js`, la v2)
  et les maquettes de Chronoflocon (`v3/chrono_mock.js`, pour l'archipel et le bateau).
- `v3/eps.html?ep=2` expose `renderAt(t)` et `DUR` ; capture : `node capture_eps.js 0 3720 ../frames_ep2 2` (3 840 images pour le chapitre 4).
- `v3/soundtrack_eps.py 2 ep2.wav` : bande-son (mêmes instruments que le prologue, niveau aligné sur `soundtrack2.wav`).
- Épilogue « Joyeux Noël » (18 déc., 1 min 38) : `v3/film_noel.js` (`FILM5`, `eps.html?ep=5`, 5 880 images, `soundtrack_eps.py 5`) ;
  le générique reprend les prénoms de l'équipe (`TEAM`).
- Encodage comme le prologue ; vidéos et affiches : `public/film/chapitre2.mp4` / `.jpg`, etc. Liste et dates : `FILMS` dans `src/december/calendar.js`.

# Le prologue de la quête (film du 1er décembre)

Version en ligne : la v3 « conte » (2 min 20), dans `v3/` : livre à la bougie, carte du Royaume du Pôle avec zooms,
puis le montage v2 (fichiers ci-dessous) décalé de 23 s et restylé (narration Crimson Pro, titre Gloock, montagnes peintes, grain).
`v3/v3.html` expose `renderAt(t)` ; `v3/capture3.js` capture les 7 860 images ; `v3/soundtrack3.py` compose l'intro et raccorde la bande v2
(il lit `soundtrack2.wav`, produit par `soundtrack2.py`). Polices : `v3/fonts/` (licence OFL).

Court métrage v2 de 1 min 48 dessiné en code : chaque image ne dépend que du temps `t`.
Le site ne joue pas ce code : il lit la vidéo `public/film/prologue.mp4` (lecture au clic, son autorisé).

- `film_lib.js` : outils de dessin (pingouin, mouette, neige, aurores, montagnes, sous-titres, légendes).
- `film_v2_helpers.js`, `film_v2_scenes.js` : les plans et `renderFilm(ctx, t, buf)`.
- `render2.html` : page de rendu (`window.renderAt(t)`), pratique pour vérifier une image.
- `capture2.js` : capture des images (Playwright), ex. `node capture2.js 0 6480 frames2` (60 images/s).
- `soundtrack2.py` : bande-son originale synthétisée (numpy + scipy), `python3 soundtrack2.py soundtrack2.wav`.

Encodage : `ffmpeg -framerate 60 -i frames2/f%05d.jpg -i soundtrack2.wav -c:v libx264 -preset slow -crf 25 -profile:v high -level 4.0 -pix_fmt yuv420p -tune animation -c:a aac -b:a 128k -movflags +faststart -shortest prologue.mp4`

# Version « crayon » (refonte de l'histoire, novembre 2026)

Une nouvelle version de toute la quête, dans un style dessin aux crayons de couleur (traits hachurés, grain de papier,
contours tremblés à 6 images/s). L'histoire est réécrite : les trois éclats sont les morceaux d'une lettre du Golem,
qui se lisent bout à bout « Je voudrais fêter Noël avec vous. » Un seul film de 4 min 05 découpé en 5 parties
qui suivent les dates du site (`PARTS` dans `crayon/scenes.js`) : prologue 0-90 s, chapitre 2 90-114 s,
chapitre 3 114-138 s, chapitre 4 138-170 s, épilogue + générique 170-245 s.

- `crayon/engine.js` : la trousse de dessin (formes au crayon, hasard déterministe, caches des décors, sous-titres).
- `crayon/cast.js` : Flocon, Mamie Banquise, le Golem, le Yéti, les bonshommes, la Grande Trieuse, décors réutilisables.
- `crayon/scenes.js` : les plans, la narration (`CAPS`) et `renderAt(t)` ; le générique reprend `TEAM`.
- `crayon/music.js` : la bande-son, synthétisée dans le navigateur (Web Audio, `OfflineAudioContext`), musique originale.
- `crayon/film.html` : lecteur (lecture, curseur, choix de la partie) et export MP4 dans le navigateur
  (WebCodecs H.264 1280×720 à 60 i/s + AAC 128 kb/s, multiplexé avec mp4-muxer) : rien à installer, ni ffmpeg ni Playwright.
- `crayon/serve.py` : `python tools/film/crayon/serve.py 8792` puis http://127.0.0.1:8792/crayon/film.html ;
  « Exporter en MP4 » écrit la vidéo (et son affiche JPG) dans `Claude outputs/film-crayon/` (jamais commité).
  Garder l'onglet visible pendant l'export ; compter environ 35 ms par image (≈ 9 min pour le film complet).
- Les parties exportées séparément restent sous la limite de 25 Mio de Cloudflare Pages (1,6 Mb/s en vidéo).
- Les jeux de décembre réutilisent ces outils de dessin : `node tools/film/crayon/build-game-kit.mjs` régénère `src/games/crayon/kit.js`
  (à relancer après toute modification de `engine.js` ou `cast.js`).
