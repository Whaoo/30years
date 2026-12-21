// Plans de fond de l'épisode 9 : le village de Noël de nuit, rendus par l'archipel 3D (sans interface)
const { chromium } = require('playwright');
const VIEWS = JSON.parse(process.argv[2]);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1920, height: +(process.env.PH || 804) } }); const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  await p.goto('http://localhost:8932/jeux/archipel.html#' + (process.env.ISLE || 'etoile') + '');
  await p.waitForFunction(() => window.archipel && window.archipel.I, null, { timeout: 240000 });
  await p.evaluate((isle) => window.archipel.load(isle), process.env.ISLE || 'etoile'); if (process.env.NOFAUNA) await p.evaluate(() => { window.__noFauna = true; });
  await p.waitForTimeout(1500);
  await p.addStyleTag({ content: 'body > *:not(canvas) { visibility: hidden !important; } canvas { visibility: visible !important; }' });
  await p.evaluate(() => { const A = window.archipel; A.quality('high', 2); });
  for (const [name, v, hour] of VIEWS) {
    await p.evaluate(([v, hour]) => { const A = window.archipel; A.freeze(true); if (window.__noFauna) for (const S of A.LIVE) if (S.fauna) for (const a of S.fauna.list) a.hidden = true; A.G.mode = 'still'; A.jump(0); A.setTime(hour); const { fov, ...c } = v; Object.assign(A.cam, c); if (fov) { A.camera.fov = fov; A.camera.updateProjectionMatrix(); } for (let i = 0; i < 6; i++) { A.step(1 / 30); if (fov && A.camera.fov !== fov) { A.camera.fov = fov; A.camera.updateProjectionMatrix(); } } }, [v, hour]);
    await p.waitForTimeout(400);
    const cv = await p.$('canvas'); await cv.screenshot({ path: `${process.env.OUT || "/home/claude/ep9/plates"}/${name}.png` });
    console.log(name, 'ok');
  }
  console.log(JSON.stringify(errs).slice(0, 400));
  await b.close();
})();
