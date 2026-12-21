// Les cartons de fin du film du 25 : c1-v1 (nuit 3D), c1-v2 (livre), c2 (titre), c3 (crédits), rendus image par image sur la carte graphique.
//   node cartons.cjs images <carton> <t1,t2,…> <préfixe>     node cartons.cjs film <carton> <de> <à> <dossier>
// env : TXT (autre texte pour c3), W H (1920 1080), N (vues par image, 16), Q (qualité JPEG)
const { chromium } = require(process.env.PW || 'C:/Users/louis/tools/pw/node_modules/playwright'), fs = require('fs'), path = require('path');
const W = +(process.env.W || 1920), H = +(process.env.H || 1080), N = +(process.env.N || 16), Q = +(process.env.Q || 95), FPS = 24, FIN = path.join(__dirname, '..'), PUB = path.join(__dirname, '../../../../public'), POL = path.join(__dirname, '../../v3/fonts'), [mode, id, ...rest] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ channel: 'chromium', args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H } }), errs = [];
  p.on('pageerror', (e) => errs.push(String(e.stack || e).slice(0, 600))); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 400)); });
  await p.route('**/*', (r) => { const u = decodeURIComponent(new URL(r.request().url()).pathname), f = u.startsWith('/jeux/') ? path.join(PUB, u) : u.startsWith('/fonts/') ? path.join(POL, u.slice(7)) : path.join(FIN, u); return fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: '' }); });
  const t0 = Date.now(); await p.goto('http://carton.localhost/cartons/' + (id === 'c1-v2' ? 'livre.html' : 'carton.html?c=' + id + (process.env.TXT ? '&txt=' + encodeURIComponent(process.env.TXT) : ''))); await p.waitForFunction(() => window.rendre && window.povReady, null, { timeout: 60000 }).catch(() => { throw new Error('la page ne se charge pas : ' + errs.join(' | ')); }); const cv = await p.$('canvas');
  const image = async (t, f) => { await p.evaluate(([t, n]) => { window.rendre(t, n); }, [t, N]); await cv.screenshot({ path: f, type: 'jpeg', quality: Q }); };
  if (mode === 'images') for (const t of rest[0].split(',')) await image(+t, `${rest[1]}-${(+t).toFixed(2)}.jpg`);
  if (mode === 'film') { fs.mkdirSync(rest[2], { recursive: true }); for (let i = +rest[0]; i < +rest[1]; i++) await image(i / FPS, `${rest[2]}/f${String(i).padStart(5, '0')}.jpg`); }
  console.log(mode, id, rest.slice(0, 2).join(' '), `total ${((Date.now() - t0) / 1000).toFixed(1)} s`, [...new Set(errs)].slice(0, 4).join(' | ')); await b.close();
})().catch((e) => { console.error('ERREUR', String(e.stack || e).slice(0, 1500)); process.exit(1); });
