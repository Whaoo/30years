// La v2 du film : « le livre animé ». Rend la page livre.html image par image sur la carte graphique du PC.
//   node v2.cjs images <t1,t2,…> <préfixe>      images fixes (<préfixe>-012.50.jpg) ; b7:0.5 = au milieu du temps 7
//   node v2.cjs film <de> <à> <dossier>          images de..à-1 (24 par seconde) en JPEG, pour rendre en plusieurs morceaux
//   node v2.cjs js '<code>'                       évalue du code dans la page
// env : W H (1920 1080), N (vues accumulées par image, 16), SCENES (scenes.js), TEMPSJS (autres durées, pour essai), Q (qualité JPEG)
const { chromium } = require(process.env.PW || 'C:/Users/louis/tools/pw/node_modules/playwright'), fs = require('fs'), path = require('path');
const { TEMPS } = new Function(fs.readFileSync(process.env.TEMPSJS || path.join(__dirname, 'temps.js'), 'utf8') + '; return { TEMPS };')(), W = +(process.env.W || 1920), H = +(process.env.H || 1080), N = +(process.env.N || 16), Q = +(process.env.Q || 95), FPS = 24;
const FIN = path.join(__dirname, '..'), PUB = path.join(__dirname, '../../../../public'), [mode, ...rest] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ channel: 'chromium', args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H } }), errs = [];
  p.on('pageerror', (e) => errs.push(String(e.stack || e).slice(0, 600))); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 400)); });
  await p.route('**/*', (r) => { const u = decodeURIComponent(new URL(r.request().url()).pathname); let f = u.startsWith('/jeux/') ? path.join(PUB, u) : path.join(FIN, u); if (process.env.SCENES && u.endsWith('/scenes.js')) f = path.join(__dirname, process.env.SCENES); if (process.env.TEMPSJS && u.endsWith('/temps.js')) f = process.env.TEMPSJS; return fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: '' }); });
  const t0 = Date.now(); await p.goto('http://livre.localhost/v2/livre.html'); await p.waitForFunction(() => window.povReady, null, { timeout: 90000 }).catch(() => { throw new Error('la page ne se charge pas : ' + errs.join(' | ')); }); const cv = await p.$('canvas'), prep = Date.now() - t0;
  const image = async (t, f) => { await p.evaluate(([t, n]) => window.v2.image(t, n), [t, N]); await cv.screenshot({ path: f, type: 'jpeg', quality: Q }); };
  if (mode === 'js') console.log(JSON.stringify(await p.evaluate(rest[0])));
  if (mode === 'images') { const ts = rest[0].split(',').map((s) => { const m = /^b(\d+):([\d.]+)$/.exec(s); if (!m) return [+s, s]; const q = TEMPS[m[1] - 1]; return [q.debut + q.duree * m[2], `b${m[1].padStart(2, '0')}-${m[2]}`]; }); for (const [t, n] of ts) await image(t, `${rest[1]}-${n}.jpg`); }
  if (mode === 'film') { fs.mkdirSync(rest[2], { recursive: true }); for (let i = +rest[0]; i < +rest[1]; i++) { await image(i / FPS, `${rest[2]}/f${String(i).padStart(5, '0')}.jpg`); if (i % 100 === 0) console.log(i, ((Date.now() - t0) / 1000).toFixed(0) + ' s'); } }
  console.log(mode, rest.slice(0, 2).join(' '), `prêt en ${(prep / 1000).toFixed(1)} s, total ${((Date.now() - t0) / 1000).toFixed(1)} s`, [...new Set(errs)].slice(0, 4).join(' | ')); await b.close();
})().catch((e) => { console.error('ERREUR', String(e.stack || e).slice(0, 1500)); process.exit(1); });
