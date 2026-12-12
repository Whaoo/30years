// vues libres : node cam.cjs <préfixe> '<json>' [largeur hauteur] ; vue = { name, sub:[x,y,z,cap], cam:[x,y,z], at:[x,y,z], fov, lamp, n, js, post }
const { chromium } = require('playwright');
(async () => {
  const [pre, json, w, h] = process.argv.slice(2), views = JSON.parse(json);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +(w || 960), height: +(h || 540) } }); const errs = [];
  p.on('pageerror', (e) => errs.push('ERR ' + String(e.stack || e).slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 900)); });
  await p.goto('http://localhost:8941/jeux/abysses.html?' + (process.env.QS || 'q=haut'));
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate((hud) => { const a = window.abysses; a.freeze(true); a.start(true); a.E.scale = 1; window.dispatchEvent(new Event('resize')); if (!hud) for (const e of document.querySelectorAll('body > *:not(canvas)')) e.style.display = 'none'; }, !!process.env.HUD);
  for (const v of views) {
    const t0 = Date.now();
    const r = await p.evaluate((v) => { const a = window.abysses, s = v.sub || [0, -9, 0, 0]; a.goto(s[0], s[1], s[2], s[3] || 0); if (v.lamp !== undefined) a.lampe(v.lamp, true); a.look(v.cy || 0, v.cp || 0); if (v.js) eval(v.js); a.step(v.n || 12, 1 / 20);
      if (v.cam) { const c = a.E.camera; c.position.set(v.cam[0], Math.max(v.cam[1], AB.groundY(v.cam[0], v.cam[2]) + 1.6), v.cam[2]); c.up.set(0, 1, 0); c.lookAt(v.at[0], v.at[1], v.at[2]); if (v.fov) { c.fov = v.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(true); if (v.post) eval(v.post); a.E.render(); }
      const i = a.E.R.info; return 'tri ' + i.render.triangles + ' appels ' + i.render.calls + ' lum ' + AB.LUM.n; }, v).catch((e) => 'EVAL ' + String(e).slice(0, 300));
    await p.waitForTimeout(120);
    await (await p.$('canvas#c')).screenshot({ path: `${pre}-${v.name}.jpg`, type: 'jpeg', quality: 90 });
    console.log(v.name, r, (Date.now() - t0) + ' ms');
  }
  console.log(errs.slice(0, 5).join(' | ').slice(0, 1500)); await b.close();
})();
