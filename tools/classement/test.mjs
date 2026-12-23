// Tests de l'API des classements avec une base en mémoire : node tools/classement/test.mjs
import assert from 'node:assert/strict';
import { d1Local } from './d1-local.mjs';
import { onRequest, pseudoValide, cleDuPseudo, circuitOuvert, ouvertureCircuit, quete } from '../../classement/api.js';

// MAINTENANT : une date où tous les circuits du Col du Fuji sont ouverts (leur calendrier est testé plus bas)
const env = { DB: d1Local(), MAINTENANT: '2026-12-10T12:00:00Z' };
const appel = async (methode, chemin, corps, jeton, extra = {}, hote = 'https://30years.pages.dev') => {
    const headers = { 'Content-Type': 'application/json', ...extra };
    if (jeton) headers.Authorization = 'Bearer ' + jeton;
    const r = await onRequest({ request: new Request(hote + '/api/' + chemin, { method: methode, headers, body: corps ? JSON.stringify(corps) : undefined }), env });
    return { status: r.status, data: await r.json() };
};

// pseudos
assert.equal(cleDuPseudo('Zoé  B.'), 'zoeb');
assert.ok(pseudoValide('a').erreur);
assert.ok(pseudoValide('<script>').erreur);
assert.ok(pseudoValide('connard42').erreur);
assert.equal(pseudoValide('  Zoé   la Reine ').pseudo, 'Zoé la Reine');

const zoe = await appel('POST', 'pseudo', { pseudo: 'Zoé' });
assert.equal(zoe.status, 200); assert.match(zoe.data.code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
assert.equal((await appel('POST', 'pseudo', { pseudo: 'zoe' })).status, 409, 'pseudo déjà pris, accents et majuscules compris');
const max = (await appel('POST', 'pseudo', { pseudo: 'Max' })).data;
const lou = (await appel('POST', 'pseudo', { pseudo: 'Lou' })).data;

// scores
assert.equal((await appel('POST', 'score', { jeu: 'culture', score: 900 })).status, 401, 'sans pseudo');
assert.equal((await appel('POST', 'score', { jeu: 'inconnu', score: 9 }, zoe.data.jeton)).status, 400);
assert.equal((await appel('POST', 'score', { jeu: 'culture', score: 999999 }, zoe.data.jeton)).status, 400, 'score impossible');
let r = await appel('POST', 'score', { jeu: 'culture', score: 900 }, zoe.data.jeton);
assert.equal(r.status, 200); assert.equal(r.data.rang, 1); assert.equal(r.data.record, true);
r = await appel('POST', 'score', { jeu: 'culture', score: 1100 }, max.jeton);
assert.equal(r.data.rang, 1); assert.equal(r.data.total, 2);
r = await appel('POST', 'score', { jeu: 'culture', score: 700 }, zoe.data.jeton);
assert.equal(r.data.record, false); assert.equal(r.data.meilleur, 900); assert.equal(r.data.rang, 2);
await appel('POST', 'score', { jeu: 'culture', score: 1000 }, lou.jeton);

r = await appel('GET', 'classement?jeu=culture&score=1050', null, zoe.data.jeton);
assert.deepEqual(r.data.top.map((t) => [t.pseudo, t.score, t.moi]), [['Max', 1100, false], ['Lou', 1000, false], ['Zoé', 900, true]]);
assert.equal(r.data.moi.rang, 3); assert.equal(r.data.potentiel, 2);

// La Farandole de Flocon (jour à choisir) : un score plausible passe, un score impossible est refusé
assert.equal((await appel('POST', 'score', { jeu: 'farandole', score: 3500 }, lou.jeton)).status, 200);
assert.equal((await appel('POST', 'score', { jeu: 'farandole', score: 9000 }, lou.jeton)).status, 400, 'farandole : score impossible');

// jeux de la quête : le classement du jour retient le premier essai
await appel('POST', 'score', { jeu: 'chrono', score: 3000 }, zoe.data.jeton);
await appel('POST', 'score', { jeu: 'chrono', score: 9000 }, zoe.data.jeton);
await appel('POST', 'score', { jeu: 'chrono', score: 5000 }, max.jeton);
r = await appel('GET', 'classement?jeu=chrono&portee=jour', null, zoe.data.jeton);
assert.deepEqual(r.data.top.map((t) => [t.pseudo, t.score]), [['Zoé', 9000], ['Max', 5000]], 'décembre : le classement du jour garde le meilleur');

// décembre : classement « officiel » d'une porte = meilleur des N premiers essais depuis l'ouverture (stand : porte 3, 2 essais)
const idDe = async (pseudo) => (await env.DB.prepare('SELECT id FROM joueurs WHERE pseudo = ?').bind(pseudo).first()).id;
const essai = (pseudo, jeu, score, jour) => idDe(pseudo).then((id) => env.DB.prepare('INSERT INTO scores (joueur, jeu, score, jour) VALUES (?, ?, ?, ?)').bind(id, jeu, score, jour).run());
await essai('Zoé', 'stand', 900, '2026-12-02'); // avant l'ouverture de la porte : ne compte pas
await essai('Zoé', 'stand', 100, '2026-12-03'); await essai('Zoé', 'stand', 500, '2026-12-03'); await essai('Zoé', 'stand', 990, '2026-12-04'); // 3e essai : hors officiel
await essai('Max', 'stand', 700, '2026-12-05');
await essai('Lou', 'circuit-lac', 9000, '2026-12-02'); await essai('Max', 'circuit-lac', 8000, '2026-12-02'); // chronos : le plus petit gagne
r = await appel('GET', 'classement?jeu=stand&portee=officiel', null, zoe.data.jeton);
assert.equal(r.data.portee, 'officiel');
assert.deepEqual(r.data.top.map((t) => [t.pseudo, t.score]), [['Max', 700], ['Zoé', 500]]);
assert.equal((await appel('GET', 'classement?jeu=culture&portee=officiel')).data.portee, 'tout', 'pas de classement officiel hors portes de décembre');
const q = await (await quete(env, new Date('2026-12-05T10:00:00+01:00'))).json();
const pts = Object.fromEntries(q.joueurs.map((j) => [j.pseudo, [j.points, j.eclats]]));
assert.deepEqual(pts, { Max: [200, 2], Zoé: [50, 1], Lou: [50, 1] });
assert.deepEqual((await (await quete(env, new Date('2026-11-30T10:00:00+01:00'))).json()).joueurs, []);
r = await appel('GET', 'classement?jeu=chrono', null, zoe.data.jeton);
assert.deepEqual(r.data.top.map((t) => [t.pseudo, t.score]), [['Zoé', 9000], ['Max', 5000]]);

// même pseudo sur un autre appareil
assert.equal((await appel('POST', 'retrouver', { pseudo: 'ZOE', code: 'AAAA-AAAA' })).status, 403);
const autre = await appel('POST', 'retrouver', { pseudo: 'ZOE', code: zoe.data.code.toLowerCase() });
assert.equal(autre.status, 200); assert.equal(autre.data.pseudo, 'Zoé');
assert.equal((await appel('POST', 'score', { jeu: 'geo', score: 5000 }, autre.data.jeton)).status, 200);
assert.equal((await appel('POST', 'score', { jeu: 'geo', score: 4000 }, zoe.data.jeton)).status, 200, 'le premier appareil garde son pseudo');

// rythme d'envoi
for (let i = 0; i < 20; i++) await appel('POST', 'score', { jeu: 'memory', score: 100 + i }, lou.jeton);
assert.equal((await appel('POST', 'score', { jeu: 'memory', score: 500 }, lou.jeton)).status, 429);

// la cave : le meilleur temps gagne
assert.equal((await appel('POST', 'score', { jeu: 'envers', score: 5 }, zoe.data.jeton)).status, 400, 'temps impossible');
r = await appel('POST', 'score', { jeu: 'envers', score: 300 }, zoe.data.jeton);
assert.equal(r.data.rang, 1); assert.equal(r.data.record, true);
r = await appel('POST', 'score', { jeu: 'envers', score: 420 }, zoe.data.jeton);
assert.equal(r.data.record, false); assert.equal(r.data.meilleur, 300);
await appel('POST', 'score', { jeu: 'envers', score: 250 }, max.jeton);
r = await appel('GET', 'classement?jeu=envers&score=280', null, zoe.data.jeton);
assert.deepEqual(r.data.top.map((t) => [t.pseudo, t.score]), [['Max', 250], ['Zoé', 300]]);
assert.equal(r.data.moi.rang, 2); assert.equal(r.data.potentiel, 2);
r = await appel('GET', 'classement?jeu=envers&portee=jour', null);
assert.deepEqual(r.data.top.map((t) => [t.pseudo, t.score]), [['Max', 250], ['Zoé', 300]]);

// records d'avant le classement, gardés dans le navigateur
const ana = (await appel('POST', 'pseudo', { pseudo: 'Ana' })).data;
r = await appel('POST', 'import', { records: { envers: 200, culture: 1300, memory: 999999, inconnu: 5, quiz: 'x' } }, ana.jeton);
assert.deepEqual(r.data.importes.sort(), ['culture', 'envers']);
r = await appel('GET', 'classement?jeu=envers');
assert.deepEqual(r.data.top.map((t) => t.pseudo), ['Ana', 'Max', 'Zoé']);
await appel('POST', 'import', { records: { envers: 260 } }, ana.jeton);
assert.equal((await appel('GET', 'classement?jeu=envers')).data.top[0].score, 200, 'un import moins bon ne remplace pas le record');
assert.equal((await appel('GET', 'classement?jeu=envers&portee=jour')).data.top.length, 2, 'les imports ne vont pas dans le classement du jour');
assert.equal((await appel('POST', 'import', { records: { envers: 200 } })).status, 401);

// fantômes du Col du Fuji : un par record, servi pour le meilleur record qui en a un
const kai = (await appel('POST', 'pseudo', { pseudo: 'Kai' })).data;
const noa = (await appel('POST', 'pseudo', { pseudo: 'Noa' })).data;
const trace = (cs) => { const n = Math.floor(cs / 10) + 1; return { car: 'hugo', pr: Array.from({ length: n }, (_, i) => i * 4.2), d: Array(n).fill(0.5), psi: Array(n).fill(0.01) }; };
assert.equal((await appel('GET', 'fantome?jeu=fuji-3')).data.data, null, 'pas encore de fantôme');
assert.equal((await appel('GET', 'fantome?jeu=golf')).status, 400, 'seulement le Col du Fuji');
assert.equal((await appel('GET', 'fantome?jeu=fuji-12')).status, 400, 'circuit inconnu');
assert.equal((await appel('POST', 'score', { jeu: 'fuji-3', score: 18000 }, kai.jeton)).data.record, true, 'un circuit = un classement');
assert.equal((await appel('POST', 'score', { jeu: 'fuji-3', score: 9000 }, kai.jeton)).status, 400, 'en dessous du temps minimal du circuit');
assert.equal((await appel('POST', 'fantome', { jeu: 'fuji-3', score: 18000, data: trace(18000) })).status, 401);
assert.equal((await appel('POST', 'fantome', { jeu: 'fuji-3', score: 18000, data: trace(15000) }, kai.jeton)).status, 400, 'la durée doit coller au chrono');
assert.equal((await appel('POST', 'fantome', { jeu: 'fuji-3', score: 18500, data: trace(18500) }, kai.jeton)).status, 409, 'pas son record');
assert.equal((await appel('POST', 'fantome', { jeu: 'fuji-3', score: 18000, data: { ...trace(18000), d: [1, 2] } }, kai.jeton)).status, 400);
assert.equal((await appel('POST', 'fantome', { jeu: 'fuji-3', score: 18000, data: trace(18000) }, kai.jeton)).status, 200);
r = await appel('GET', 'fantome?jeu=fuji-3');
assert.equal(r.data.pseudo, 'Kai'); assert.equal(r.data.temps, 18000); assert.equal(r.data.premier, true); assert.equal(r.data.data.pr.length, 1801);
assert.equal((await appel('GET', 'fantome?jeu=fuji')).data.data, null, 'chaque circuit a les siens');
await appel('POST', 'score', { jeu: 'fuji-3', score: 19000 }, noa.jeton);
await appel('POST', 'fantome', { jeu: 'fuji-3', score: 19000, data: trace(19000) }, noa.jeton);
assert.equal((await appel('GET', 'fantome?jeu=fuji-3')).data.pseudo, 'Kai', 'le meilleur gagne');
await appel('POST', 'score', { jeu: 'fuji-3', score: 17500 }, noa.jeton); // n° 1, mais sans fantôme envoyé
r = await appel('GET', 'fantome?jeu=fuji-3');
assert.equal(r.data.pseudo, 'Kai'); assert.equal(r.data.premier, false, 'Kai n\'est plus n° 1 : on le dit');
await appel('POST', 'score', { jeu: 'fuji-3', score: 17000 }, kai.jeton); // nouveau record sans fantôme : l'ancien n'est plus servi
assert.equal((await appel('GET', 'fantome?jeu=fuji-3')).data.data, null, 'un fantôme ne sert que tant que son record tient');
assert.equal((await appel('POST', 'fantome', { jeu: 'fuji-3', score: 17000, data: trace(17000) }, kai.jeton)).status, 200);
r = await appel('GET', 'fantome?jeu=fuji-3');
assert.equal(r.data.pseudo, 'Kai'); assert.equal(r.data.temps, 17000); assert.equal(r.data.premier, true);
assert.equal((await onRequest({ request: new Request('https://30years.pages.dev/api/fantome', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + kai.jeton }, body: 'x'.repeat(160000) }), env })).status, 413);
r = await appel('GET', 'classement?jeu=fuji-3');
assert.deepEqual(r.data.top.map((t) => [t.pseudo, t.score]), [['Kai', 17000], ['Noa', 17500]]);

// Col du Fuji : un circuit de plus chaque jour à 9 h, heure de Paris (le 2 le 25 novembre, le 11 le 4 décembre)
assert.equal(ouvertureCircuit('fuji'), null); assert.equal(ouvertureCircuit('fuji-2'), '2026-11-25');
assert.equal(ouvertureCircuit('fuji-7'), '2026-11-30'); assert.equal(ouvertureCircuit('fuji-11'), '2026-12-04'); assert.equal(ouvertureCircuit('fuji-12'), null);
assert.equal(circuitOuvert('fuji-2', new Date('2026-11-25T07:59:00Z')), false, '8 h 59 à Paris');
assert.equal(circuitOuvert('fuji-2', new Date('2026-11-25T08:00:00Z')), true, '9 h à Paris');
assert.equal(circuitOuvert('fuji-3', new Date('2026-11-25T20:00:00Z')), false);
assert.equal(circuitOuvert('fuji-3', new Date('2026-11-26T23:30:00Z')), true, 'le lendemain, après minuit à Paris');
assert.equal(circuitOuvert('fuji', new Date('2026-11-01T00:00:00Z')), true, 'le n° 1 et les autres jeux ne sont pas concernés');
assert.equal(circuitOuvert('golf', new Date('2026-11-01T00:00:00Z')), true);
env.MAINTENANT = '2026-11-25T10:00:00Z'; // mercredi 25, 11 h à Paris : circuits 1 et 2 ouverts
const ivy = (await appel('POST', 'pseudo', { pseudo: 'Ivy' })).data;
assert.equal((await appel('POST', 'score', { jeu: 'fuji-2', score: 18000 }, ivy.jeton)).status, 200);
r = await appel('POST', 'score', { jeu: 'fuji-3', score: 18000 }, ivy.jeton);
assert.equal(r.status, 403); assert.match(r.data.erreur, /jeudi 26 novembre à 9 h/);
assert.equal((await appel('POST', 'fantome', { jeu: 'fuji-4', score: 18000, data: trace(18000) }, ivy.jeton)).status, 403);
r = await appel('POST', 'import', { records: { 'fuji-2': 17000, 'fuji-5': 17000, golf: 900 } }, ivy.jeton);
assert.deepEqual(r.data.importes, ['fuji-2', 'golf'], 'un record importé n\'entre pas sur un circuit pas encore ouvert');
assert.equal((await appel('POST', 'score', { jeu: 'fuji-3', score: 18000 }, ivy.jeton, {}, 'https://dev.30years.pages.dev')).status, 200, 'préversion : tout est ouvert');
env.CIRCUITS_OUVERTS = '0';
assert.equal((await appel('POST', 'score', { jeu: 'fuji-6', score: 18000 }, ivy.jeton, {}, 'https://dev.30years.pages.dev')).status, 403, 'sauf si on le demande');
env.CIRCUITS_OUVERTS = '1';
assert.equal((await appel('POST', 'score', { jeu: 'fuji-6', score: 18000 }, ivy.jeton)).status, 200, 'ou tout ouvert');
delete env.CIRCUITS_OUVERTS; env.MAINTENANT = '2026-12-10T12:00:00Z';

// administration
assert.equal((await appel('POST', 'admin', { action: 'effacer-pseudo', pseudo: 'Max' })).status, 403);
env.ADMIN_KEY = 'secret';
assert.equal((await appel('POST', 'admin', { action: 'effacer-pseudo', pseudo: 'max' }, null, { 'X-Admin-Key': 'secret' })).status, 200);
r = await appel('GET', 'classement?jeu=culture');
assert.deepEqual(r.data.top.map((t) => t.pseudo), ['Ana', 'Lou', 'Zoé']);

// le tour du lac en bob (porte 2) : seul un chrono sous 10 s est refusé
const bob = (await appel('POST', 'pseudo', { pseudo: 'Bob' })).data;
assert.equal((await appel('POST', 'score', { jeu: 'circuit-lac', score: 999 }, bob.jeton)).status, 400, 'moins de 10 s');
assert.equal((await appel('POST', 'score', { jeu: 'circuit-lac', score: 1000 }, bob.jeton)).status, 200, '10 s pile');

// toute partie commencée compte (POST /api/depart, 3/12) : une partie fermée avant la fin prend une place parmi les N essais
assert.equal((await appel('POST', 'depart', { jeu: 'course' })).status, 401, 'départ sans pseudo');
assert.equal((await appel('POST', 'depart', { jeu: 'culture' }, zoe.data.jeton)).status, 400, 'pas une porte de décembre');
assert.deepEqual((await appel('POST', 'depart', { jeu: 'mings' }, zoe.data.jeton)).data, { compte: false }, 'porte 23 pas encore ouverte le 10/12 : entraînement');
const abi = (await appel('POST', 'pseudo', { pseudo: 'Abi' })).data;
const cid = (await appel('POST', 'pseudo', { pseudo: 'Cid' })).data;
const partie = async (j, score) => {
    assert.deepEqual((await appel('POST', 'depart', { jeu: 'course' }, j.jeton)).data, { compte: true });
    if (score != null) assert.equal((await appel('POST', 'score', { jeu: 'course', score }, j.jeton)).status, 200);
};
await partie(abi, 100); await partie(abi, null); await partie(abi, 300); await partie(abi, 50); await partie(abi, 900); // la 2e abandonnée, la 5e hors officiel
assert.equal((await appel('POST', 'score', { jeu: 'course', score: 200 }, cid.jeton)).status, 200); // sans départ (site d'avant) : essais 1 et 2
assert.equal((await appel('POST', 'score', { jeu: 'course', score: 250 }, cid.jeton)).status, 200);
await partie(cid, 400); await partie(cid, 1000); await partie(cid, 5000); // essais 3 et 4 ; le 5e hors officiel
r = await appel('GET', 'classement?jeu=course&portee=officiel', null, abi.jeton);
assert.deepEqual(r.data.top.map((t) => [t.pseudo, t.score]), [['Cid', 1000], ['Abi', 300]], 'meilleur des 4 premiers essais commencés');
assert.equal(r.data.moi.score, 300);
r = await appel('GET', 'classement?jeu=course&portee=tout', null, abi.jeton);
assert.deepEqual(r.data.top.slice(0, 2).map((t) => [t.pseudo, t.score]), [['Cid', 5000], ['Abi', 900]], '« Toujours » garde toutes les parties');
const q2 = Object.fromEntries((await (await quete(env, new Date('2026-12-05T10:00:00+01:00'))).json()).joueurs.map((j) => [j.pseudo, j.points]));
assert.equal(q2.Cid, 100); assert.equal(q2.Abi, 50);

// essais bonus (porte 17, 17/12) : 4 essais, puis 2 de plus pour tout le monde, les 2 premières parties commencées après
// 11 h 45 (10:45 UTC) au-delà des 4, même pour qui en avait déjà joué 50 ; ce qui a été joué avant reste comme avant
env.MAINTENANT = '2026-12-17T12:00:00Z';
const heure = async (joueur, cree) => { // date les parties d'un joueur pas encore datées (le serveur met l'heure réelle)
    await env.DB.prepare('UPDATE departs SET cree = ?1 WHERE joueur = ?2 AND jeu = ?3 AND cree NOT LIKE ?4').bind(cree, joueur, 'farandole', '2026-12-17 0%').run();
    await env.DB.prepare('UPDATE scores SET cree = ?1 WHERE joueur = ?2 AND jeu = ?3 AND cree NOT LIKE ?4').bind(cree, joueur, 'farandole', '2026-12-17 0%').run();
};
const idJ = async (pseudo) => (await env.DB.prepare('SELECT id FROM joueurs WHERE pseudo = ?').bind(pseudo).first()).id;
const fara = async (j, score) => {
    assert.deepEqual((await appel('POST', 'depart', { jeu: 'farandole' }, j.jeton)).data, { compte: true });
    if (score != null) assert.equal((await appel('POST', 'score', { jeu: 'farandole', score }, j.jeton)).status, 200);
};
const lea = (await appel('POST', 'pseudo', { pseudo: 'Léa' })).data;   // 50 parties avant 11 h 45
const tom = (await appel('POST', 'pseudo', { pseudo: 'Tom' })).data;   // 2 parties avant
const noe = (await appel('POST', 'pseudo', { pseudo: 'Noé' })).data;   // 5 parties avant, la 5e hors classement
// les parties d'avant 11 h 45, écrites directement (au-delà de 20 parties en 10 min, le serveur refuserait : garde-fou)
const avant1145 = async (pseudo, scores) => {
    const id = await idJ(pseudo);
    for (const sc of scores) {
        await env.DB.prepare("INSERT INTO departs (joueur, jeu, jour, apres, cree) VALUES (?1, 'farandole', '2026-12-17', (SELECT COALESCE(MAX(id), 0) FROM scores), '2026-12-17 09:30:00')").bind(id).run();
        await env.DB.prepare("INSERT INTO scores (joueur, jeu, score, jour, cree) VALUES (?1, 'farandole', ?2, '2026-12-17', '2026-12-17 09:30:00')").bind(id, sc).run();
    }
};
await avant1145('Léa', Array.from({ length: 50 }, (_, i) => 100 + i));
await avant1145('Tom', [100, 200]);
await avant1145('Noé', [300, 310, 320, 330, 7900]);
assert.deepEqual((await appel('GET', 'essais?jeu=farandole', null, lea.jeton)).data, { avant: 50, depuis: '2026-12-17 10:45:00' });
assert.equal((await appel('GET', 'essais?jeu=farandole', null, tom.jeton)).data.avant, 2);
assert.equal((await appel('GET', 'essais?jeu=farandole', null, noe.jeton)).data.avant, 5);
assert.deepEqual((await appel('GET', 'essais?jeu=course', null, lea.jeton)).data, { avant: null }, 'pas de bonus sur les autres portes');
assert.equal((await appel('GET', 'essais?jeu=farandole')).status, 401);
await fara(lea, 900); await fara(lea, null); await fara(lea, 5000);          // 51e : bonus 1 ; 52e abandonnée : bonus 2 ; 53e : hors classement
for (const s of [300, 400, 1500, 2500, 7000]) await fara(tom, s);             // 3e, 4e, puis 5e et 6e (ses 2 bonus) ; 7e : hors classement
await fara(noe, 600); await fara(noe, 700); await fara(noe, 7500);            // 6e et 7e : ses 2 bonus ; 8e : hors classement
for (const p of ['Léa', 'Tom', 'Noé']) await heure(await idJ(p), '2026-12-17 11:00:00');
r = await appel('GET', 'classement?jeu=farandole&portee=officiel', null, lea.jeton);
assert.deepEqual(r.data.top.filter((t) => ['Léa', 'Tom', 'Noé'].includes(t.pseudo)).map((t) => [t.pseudo, t.score]), [['Tom', 2500], ['Léa', 900], ['Noé', 700]], 'essais bonus : 4 + 2 pour chacun');
const q3 = Object.fromEntries((await (await quete(env, new Date('2026-12-17T12:00:00+01:00'))).json()).joueurs.map((j) => [j.pseudo, j.points]));
assert.ok(q3.Tom > q3['Léa'] && q3['Léa'] > q3['Noé'], 'le classement général suit les mêmes essais');

// le vote « bigpapa » : une voix par navigateur, puis par pseudo ; revoter remplace ; fermé le 23 à 9 h, ou dès que VOTE est réglé (calendar.js)
const { VOTE } = await import('../../src/december/calendar.js');
if (VOTE) assert.equal((await appel('POST', 'vote', { sondage: 'bigpapa', choix: '23', votant: 'a'.repeat(24) })).status, 403);
else {
    const avant = env.MAINTENANT; env.MAINTENANT = '2026-12-22T13:00:00+01:00';
    const v = (choix, n, jeton) => appel('POST', 'vote', { sondage: 'bigpapa', choix, votant: String(n).repeat(24) }, jeton);
    const lire = async () => (await appel('GET', 'vote?sondage=bigpapa')).data;
    assert.equal((await lire()).total, 0);
    assert.equal((await v('23', 1)).status, 200); assert.equal((await v('24', 1)).status, 200); assert.equal((await v('23', 2)).status, 200);
    assert.deepEqual(await lire(), { sondage: 'bigpapa', total: 2, avecPseudo: 0, choix: { 23: 1, 24: 1 } });
    assert.equal((await v('23', 1, lea.jeton)).status, 200); assert.equal((await v('23', 3, lea.jeton)).status, 200);
    assert.deepEqual(await lire(), { sondage: 'bigpapa', total: 2, avecPseudo: 1, choix: { 23: 2, 24: 0 } });
    assert.equal((await v('25', 4)).status, 400); assert.equal((await appel('POST', 'vote', { sondage: 'bigpapa', choix: '23', votant: 'x' })).status, 400);
    env.MAINTENANT = '2026-12-23T09:00:00+01:00'; assert.equal((await v('23', 5)).status, 403);
    if (avant === undefined) delete env.MAINTENANT; else env.MAINTENANT = avant;
}

// malus des rattrapages au classement général (22/12) : une partie officielle jouée à partir du 26 rapporte 80 % des points de
// sa place, quelle que soit la porte ; les points gagnés jusqu'au 25 sont acquis (base neuve : seuls ces joueurs comptent)
{
    const { MALUS, MALUS_TXT } = await import('../../src/december/calendar.js');
    assert.deepEqual([MALUS.depuis, MALUS.part, MALUS_TXT], ['2026-12-26', 0.8, '80\u00a0%']);
    const e2 = { DB: d1Local(), CACHE_MS: '0' };
    await onRequest({ request: new Request('https://30years.pages.dev/api/quete'), env: e2 }); // crée la table des départs
    let num = 0; const ids = {};
    const jouer = async (pseudo, jeu, score, jour, parti = jour) => { // parti : jour du départ (null : aucun départ reçu)
        if (!ids[pseudo]) { ids[pseudo] = ++num; await e2.DB.prepare('INSERT INTO joueurs (id, pseudo, pseudo_cle, code) VALUES (?, ?, ?, ?)').bind(num, pseudo, pseudo.toLowerCase(), 'x').run(); }
        if (parti) await e2.DB.prepare('INSERT INTO departs (joueur, jeu, jour, apres) VALUES (?1, ?2, ?3, (SELECT COALESCE(MAX(id), 0) FROM scores))').bind(ids[pseudo], jeu, parti).run();
        if (score != null) await e2.DB.prepare('INSERT INTO scores (joueur, jeu, score, jour) VALUES (?, ?, ?, ?)').bind(ids[pseudo], jeu, score, jour).run();
    };
    const general = async (quand = '2027-01-03T12:00:00+01:00') => Object.fromEntries((await (await quete(e2, new Date(quand))).json()).joueurs.map((j) => [j.pseudo, [j.points, j.tard]]));
    // porte 3 (stand, 2 essais) jouée le 3, le 20 et le 25 au soir : aucun malus, le jour de la porte ne compte pas
    await jouer('A', 'stand', 900, '2026-12-03'); await jouer('B', 'stand', 600, '2026-12-20'); await jouer('C', 'stand', 300, '2026-12-25');
    assert.deepEqual(await general(), { A: [100, 0], B: [67, 0], C: [33, 0] }, 'jusqu’au 25 compris : 100 % des points');
    // D rattrape le 26 et bat tout le monde : 80 ; les autres gardent leurs points
    await jouer('D', 'stand', 1000, '2026-12-26');
    assert.deepEqual(await general(), { A: [100, 0], B: [67, 0], C: [33, 0], D: [80, 1] }, 'rattrapage gagnant : 80 points, rien de perdu pour les autres');
    // E rattrape le 7 janvier, 4e sur 5 : round(0,8 × 40) = 32
    await jouer('E', 'stand', 500, '2027-01-07');
    assert.deepEqual((await general()).E, [32, 1]);
    // un 2e essai officiel après le 25 : jamais moins qu'avant, et 80 % de la nouvelle place si c'est mieux
    await jouer('C', 'stand', 200, '2026-12-28'); assert.deepEqual((await general()).C, [33, 0], 'moins bon : points gardés');
    await jouer('B', 'stand', 1100, '2026-12-28'); assert.deepEqual((await general()).B, [80, 1], 'B passe 1er : 80 au lieu de 67');
    await jouer('A', 'stand', 1200, '2026-12-28'); assert.deepEqual((await general()).A, [100, 0], 'A garde ses 100');
    await jouer('B', 'stand', 5000, '2026-12-29'); assert.deepEqual((await general()).B, [67, 0], '3e essai hors officiel ; 2e sur 5 vaudrait 64 : B garde ses 67 du 20');
    // partie commencée le 25 et finie après minuit : à temps ; sans départ, ou départ plus ancien : en retard
    await jouer('F', 'monts', 500, '2026-12-26', '2026-12-25'); assert.deepEqual((await general()).F, [100, 0]);
    await jouer('G', 'boule', 500, '2026-12-26', null); assert.deepEqual((await general()).G, [80, 1]);
    await jouer('H', 'tower', null, null, '2026-12-08'); await jouer('H', 'tower', 500, '2026-12-26', null); assert.deepEqual((await general()).H, [80, 1]);
    // chronos (le plus petit gagne) et ex aequo
    await jouer('I', 'circuit-lac', 9000, '2026-12-02'); await jouer('J', 'circuit-lac', 8000, '2026-12-27'); await jouer('K', 'circuit-lac', 8000, '2026-12-27');
    const g = await general(); assert.deepEqual([g.I, g.J, g.K], [[100, 0], [80, 1], [80, 1]]);
    // les éclats ne changent pas
    assert.equal((await (await quete(e2, new Date('2027-01-03T12:00:00+01:00'))).json()).joueurs.find((j) => j.pseudo === 'D').eclats, 1);
}

// partie rendue après un plantage (RENDUES, 23/12) : le départ 513 de La Grande Glissade ne prend plus la place officielle
{
    const paul = (await appel('POST', 'pseudo', { pseudo: 'Paul R' })).data, rose = (await appel('POST', 'pseudo', { pseudo: 'Rose R' })).data;
    const apres = (await env.DB.prepare('SELECT MAX(id) AS m FROM scores').first()).m;
    const dep = (id, pseudo) => idDe(pseudo).then((j) => env.DB.prepare("INSERT INTO departs (id, joueur, jeu, jour, apres) VALUES (?, ?, 'slide', '2026-12-23', ?)").bind(id, j, apres).run());
    await dep(513, 'Paul R'); await dep(514, 'Rose R'); // deux parties abandonnées, une seule est rendue
    env.MAINTENANT = '2026-12-23T15:00:00Z';
    for (const j of [paul, rose]) for (const score of [3000, 3900]) { await appel('POST', 'depart', { jeu: 'slide' }, j.jeton); assert.equal((await appel('POST', 'score', { jeu: 'slide', score }, j.jeton)).status, 200); }
    const top = (await appel('GET', 'classement?jeu=slide&portee=officiel')).data.top.filter((t) => / R$/.test(t.pseudo));
    assert.deepEqual(top.map((t) => [t.pseudo, t.score]), [['Paul R', 3000]], 'partie rendue : la suivante est officielle, et elle seule');
}

// sans base : message clair
const sansBase = await onRequest({ request: new Request('https://x/api/config'), env: {} });
assert.equal(sansBase.status, 503);
console.log('API des classements : tous les tests passent.');
