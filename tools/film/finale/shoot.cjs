// Le film final du 25 : images de l'archipel assemblé avec FINALE=1 (tools/archipel/build.mjs), servi en local (PORT, 8933 par défaut).
// Images d'un film de l'archipel : node shoot.cjs <film> <sortie> <t1,t2,…> [largeur hauteur]
// FPS=24 DEBUT=a FIN=b : toutes les images de a à b (JPEG) ; sinon les instants donnés (PNG)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const [film, out, ts, W = 1280, Hh = 720] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +W, height: +Hh } }); const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await p.goto('http://localhost:' + (process.env.PORT || 8933) + '/jeux/archipel.html#archipel');
  await p.waitForFunction(() => window.archipel && window.archipel.I, null, { timeout: 240000 });
  await p.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important; } canvas { visibility: visible !important; }' });
  await p.evaluate(() => window.archipel.quality(process.env.Q || 'high', 2)).catch(() => p.evaluate(() => window.archipel.quality('high', 2)));
  const len = await p.evaluate((f) => window.archipel.film(f), film); console.error('durée', len);
  const list = process.env.DEBUT ? (() => { const a = +process.env.DEBUT, z = +process.env.FIN, f = +(process.env.FPS || 24), r = []; for (let i = Math.round(a * f); i < Math.round(z * f); i++) r.push(i / f); return r; })() : ts.split(',').map(Number);
  const cv = await p.$('canvas'); let n = 0; const t0 = Date.now();
  for (const t of list) {
    await p.evaluate((t) => window.archipel.shot(t), t);
    const name = process.env.DEBUT ? `${out}/f${String(n).padStart(5, '0')}.jpg` : `${out}/t${t.toFixed(2)}.png`;
    await cv.screenshot({ path: name, ...(process.env.DEBUT ? { type: 'jpeg', quality: 92 } : {}) }); n++;
    if (n % 24 === 0) console.error(n, 'images', ((Date.now() - t0) / n / 1000).toFixed(2), 's/image');
  }
  console.error('fini', n, 'images en', ((Date.now() - t0) / 1000).toFixed(0), 's', JSON.stringify(errs).slice(0, 300));
  await b.close();
})();
