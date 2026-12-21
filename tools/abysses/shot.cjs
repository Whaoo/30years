// capture d'une page du jeu : node shot.cjs <requête> <fichier.jpg> [largeur] [hauteur] [script à évaluer]
const { chromium } = require('playwright');
(async () => {
  const [q, out, w, h, js] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +(w || 1280), height: +(h || 720) } }); const errs = [];
  p.on('pageerror', (e) => errs.push('ERR ' + String(e).slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 300)); });
  const t0 = Date.now();
  await p.goto('http://localhost:8941/jeux/abysses.html?' + q);
  await p.waitForFunction(() => window.__ready, null, { timeout: 240000 }).catch((e) => errs.push('pas prêt'));
  if (js) { const r = await p.evaluate(js).catch((e) => 'EVAL ' + String(e).slice(0, 300)); if (r !== undefined) console.log(typeof r === 'string' ? r : JSON.stringify(r)); }
  await p.waitForTimeout(300);
  if (process.env.FULL) await p.screenshot({ path: out, type: 'jpeg', quality: 88 }); else { const cv = await p.$('canvas#c'); await cv.screenshot({ path: out, type: 'jpeg', quality: 90 }); }
  console.log(out, ((Date.now() - t0) / 1000).toFixed(1) + ' s', errs.slice(0, 6).join(' | '));
  await b.close();
})();
