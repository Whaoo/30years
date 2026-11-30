// Génère src/games/crayon/kit.js à partir des outils de dessin des films (engine.js + cast.js).
// Les jeux de décembre peignent ainsi leurs sprites avec exactement le même crayon que les films.
// À relancer après toute modification de engine.js ou cast.js : node tools/film/crayon/build-game-kit.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = path.dirname(fileURLToPath(import.meta.url));
const depot = path.resolve(ici, '../../..');
const lire = (f) => fs.readFileSync(path.join(ici, f), 'utf8').replace(/^'use strict';\s*$/m, '');

const exportes = [
  'Kit', 'PAL', 'STYLE', 'STYLE_DEFAULT', 'TAU', 'clamp', 'lerp', 'EASE', 'mulberry', 'hashStr', 'h2', 'noise1', 'noise2',
  'rgba', 'shade', 'mixHex', 'shadesOf', 'paperLabel',
  'penguin', 'flocon', 'mamie', 'golem', 'yeti', 'snowman', 'trieuse', 'parcel', 'gear', 'heart', 'igloo', 'tree', 'pine',
  'house', 'envelope', 'shard', 'scarfTail', 'scarfBand', 'blush'
];

const sortie = `/* eslint-disable */
// FICHIER GÉNÉRÉ par tools/film/crayon/build-game-kit.mjs à partir de engine.js et cast.js : ne pas modifier à la main.
// Outils de dessin « crayon sur papier » partagés entre les films et les jeux de décembre.
// Dans les jeux, on ne s'en sert que pour peindre des sprites une fois (hors écran), jamais dans la boucle de jeu.
${lire('engine.js')}
${lire('cast.js')}
export { ${exportes.join(', ')} };
`;
const dest = path.join(depot, 'src', 'games', 'crayon', 'kit.js');
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, sortie);
console.log(`écrit : ${path.relative(depot, dest)} (${Math.round(sortie.length / 1024)} Ko)`);
