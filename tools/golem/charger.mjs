// Charge les scripts de la page du Golem (public/jeux/golem-js) sous Node : ce sont des scripts classiques, pas des modules.
import fs from 'node:fs';
const DIR = new URL('../../public/jeux/golem-js/', import.meta.url);
export function charger(nom) { const m = { exports: {} }; new Function('module', 'globalThis', fs.readFileSync(new URL(nom, DIR), 'utf8'))(m, globalThis); return m.exports; }
