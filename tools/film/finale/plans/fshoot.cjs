// node fshoot.cjs <plan> <t1,t2,…> [sortie]  : images fixes de contrôle (N sous-images de flou)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const [plan, ts, out = 'ctl'] = process.argv.slice(2), N = +(process.env.N || 4);
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) } }); p.on('pageerror', (e) => console.error('ERR', String(e).slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error' || /pret/.test(m.text())) console.error(m.type(), m.text().slice(0, 300)); });
  await p.goto('http://localhost:8934/film.html?plan=' + plan); await p.waitForFunction(() => window.povReady, null, { timeout: 300000 });
  const cv = await p.$('canvas'), t0 = Date.now(); for (const t of ts.split(',').map(Number)) { await p.evaluate(([t, N]) => window.film.frame(t, N), [t, N]); await cv.screenshot({ path: `${out}/${plan}-${t.toFixed(1)}.jpg`, type: 'jpeg', quality: 90 }); }
  console.error('fini', ((Date.now() - t0) / 1000).toFixed(0), 's'); await b.close(); })();
