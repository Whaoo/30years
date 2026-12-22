// node tools/classement/verrou.mjs : ce que la production cache, et jusqu'à quand
import { verrou } from '../../classement/verrou.js';
import { GRAND_FINAL as G } from '../../src/december/calendar.js';
import { readFileSync } from 'node:fs';
const P = 'https://30years.pages.dev', D = 'https://dev.30years.pages.dev', H = 'https://0a1b2c3d.30years.pages.dev';
const t = (s) => new Date(`2026-12-${s}:00+01:00`);
const cas = [ // adresse, heure, caché ?
    [P + '/jeux/chute.html?id=chute', '22T08:59', 1], [P + '/jeux/chute', '22T08:59', 1], [P + '/jeux/chute?id=chute', '22T09:00', 0], [P + '/jeux/chute-js/c4-jeu.js', '22T08:00', 1], [P + '/jeux/chute-js/c4-jeu.js', '22T09:01', 0],
    [P + '/jeux/chut', '22T10:00', 1], [P + '/jeux/golem', (G - 1) + 'T23:59', 1], [P + '/jeux/golem-js/golem.mp3', (G - 1) + 'T12:00', 1], [P + '/jeux/golem.html', G + 'T09:00', 0], [P + '/jeux/abysses', G + 'T08:59', 1], [P + '/jeux/abysses', G + 'T09:00', 0], [P + '/jeux/%61bysses', '22T10:00', 1],
    [P + '/film/episodes/ep16.mp4', '22T08:59', 1], [P + '/film/episodes/ep16.mp4', '22T09:00', 0], [P + '/film/episodes/ep17.jpg', '22T12:00', 1], [P + '/film/episodes/ep18.mp4', 24 + 'T09:00', 0], [P + '/film/episodes/ep19.jpg', G + 'T08:00', 1], [P + '/film/episodes/ep19.mp4', G + 'T09:00', 0], [P + '/film/episodes/ep01.mp4', '22T00:00', 0],
    [P + '/jeux/archipel?episode=19', '22T10:00', 1], [P + '/jeux/archipel.html?episode=3', '22T10:00', 0], [P + '/jeux/archipel.html?quete=111', '22T00:00', 0],
    [P + '/jeux/train-de-noel.html', '30T10:00', 1], [P + '/jeux/train-de-noel?id=train-tri', '30T10:00', 1], [P + '/jeux/col-du-fuji?circuit=golem&id=circuit-golem', '30T10:00', 1], [P + '/jeux/col-du-fuji.html?circuit=lac&id=circuit-lac', '22T10:00', 0], [P + '/jeux/col-du-fuji?circuit=5', '22T10:00', 0], [P + '/jeux/col-du-fuji', '22T10:00', 0],
    [P + '/jeux/regate?id=regate-colis', '30T10:00', 1], [P + '/jeux/regate', '22T10:00', 0], [P + '/jeux/lanternes?id=lanternes-fort', '30T10:00', 1], [P + '/jeux/lanternes', '22T10:00', 0], [P + '/jeux/montgolfiere?id=ballon-phare', '30T10:00', 1], [P + '/jeux/vol-du-soir?id=vol-nord', '30T10:00', 1], [P + '/jeux/vol-du-soir', '22T10:00', 0],
    [P + '/api/quete', '22T00:00', 0], [P + '/jeux/lib/three.min.js', '22T00:00', 0], [D + '/jeux/golem', '22T00:00', 0], [H + '/jeux/golem', '22T00:00', 1]];
const inc = JSON.parse(readFileSync(new URL('../../public/_routes.json', import.meta.url))).include.map((r) => r.replace('*', ''));
let ko = 0; for (const [u, h, c] of cas) { const url = new URL(u), v = !!verrou(url, t(h)); if (v !== !!c || (c && !/%/.test(u) && !inc.some((r) => url.pathname.startsWith(r)))) { ko++; console.log('RATÉ', h, u, v); } }
console.log(ko ? `${ko} cas ratés` : `Verrou : les ${cas.length} cas passent.`); process.exit(ko ? 1 : 0);
