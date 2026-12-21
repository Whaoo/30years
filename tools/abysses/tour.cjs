// plusieurs vues du jeu en une seule ouverture : node tour.cjs <préfixe> '<json des vues>' [largeur hauteur]
const { chromium } = require('playwright');
(async () => {
  const [pre, json, w, h] = process.argv.slice(2), views = JSON.parse(json);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +(w || 960), height: +(h || 540) } }); const errs = [];
  p.on('pageerror', (e) => errs.push('ERR ' + String(e).slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  await p.goto('http://localhost:8941/jeux/abysses.html?' + (process.env.QS || 'q=haut'));
  await p.waitForFunction(() => window.__ready, null, { timeout: 240000 });
  await p.evaluate(() => { const a = window.abysses; a.freeze(true); a.start(true); });
  for (const v of views) {
    const r = await p.evaluate((v) => { const a = window.abysses; a.goto(v.p[0], v.p[1], v.p[2], v.yaw || 0); if (v.lamp !== undefined) a.lampe(v.lamp, true); a.look(v.cy || 0, v.cp || 0); if (v.js) eval(v.js); a.step(v.n || 20, 1 / 20); if (v.post) { eval(v.post); a.E.render(); } const s = a.state(); return s.depth + ' m ' + s.vus.join(','); }, v).catch((e) => 'EVAL ' + String(e).slice(0, 200));
    await p.waitForTimeout(150);
    if (process.env.FULL) await p.screenshot({ path: `${pre}-${v.name}.jpg`, type: 'jpeg', quality: 88 }); else await (await p.$('canvas#c')).screenshot({ path: `${pre}-${v.name}.jpg`, type: 'jpeg', quality: 88 });
    console.log(v.name, r);
  }
  console.log(errs.slice(0, 5).join(' | ').slice(0, 900)); await b.close();
})();
