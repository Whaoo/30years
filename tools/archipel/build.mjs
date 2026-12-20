// Assemble l'archipel en une seule page pour le site : public/jeux/archipel.html
// (node tools/archipel/build.mjs). Les sources sont dans tools/archipel/src : page.html (styles et interface)
// puis les scripts 1 à 6 (2b-faune.js : les habitants), réunis dans une seule fonction. three.js est celui du site (public/jeux/lib/three.min.js).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = (f) => readFileSync(join(here, 'src', f), 'utf8');
// FINALE=1 FINALE_OUT=<fichier> : ajoute le film final du 25 (5b-finale.js, rendu hors ligne) et écrit ailleurs que dans le site
const finale = process.env.FINALE === '1';
const scripts = ['1-core.js', '2-kits.js', '2b-faune.js', '3-islands.js', '4-game.js', '5-films.js', ...(finale ? ['5b-finale.js'] : []), '6-episodes.js'].map(src).join('\n');
const page = src('page.html');
const html = '<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
    + '<style>body{margin:0;font:14px system-ui}img{max-width:100%}[hidden]{display:none!important}</style>\n</head>\n<body>\n'
    + page + '\n<script>(() => {\n' + scripts + '\n})();</script>\n</body>\n</html>\n';
const out = finale ? process.env.FINALE_OUT : join(here, '..', '..', 'public', 'jeux', 'archipel.html');
if (!out) throw new Error('FINALE_OUT : où écrire la page du film final ?');
writeFileSync(out, html);
console.log(`${out} : ${(html.length / 1024).toFixed(0)} Ko`);
