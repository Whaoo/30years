// Le circuit du Golem filmé image par image : le pilote d'essai avance de 1/30 s (4 pas), puis la page dessine et on la photographie.
// node cap_fuji.cjs <dossier> <images> <avance_en_pas> [timelapse_pas]
const { chromium } = require('playwright'); const fs = require('fs');
const [OUT, N_, PRE_, TL_] = process.argv.slice(2); const N = +N_, PRE = +PRE_, TL = +(TL_ || 0);
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  await p.goto('http://localhost:8932/jeux/col-du-fuji.html?circuit=golem&id=circuit-golem&date=2026-12-22T10:00');
  await p.waitForFunction(() => window.fuji, null, { timeout: 120000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => window.fuji.setup('race'));
  await p.evaluate((n) => { for (let i = 0; i < n; i += 120) window.fuji.bot(Math.min(120, n - i), { k: 1.05, drift: true, turbo: true }); }, PRE);
  for (let i = 0; i < N; i++) {
    await p.evaluate((k) => { window.fuji.bot(k, { k: 1.05, drift: true, turbo: true }); window.fuji.step(0); }, TL || 4);
    fs.writeFileSync(`${OUT}/f${String(i).padStart(4, '0')}.jpg`, await p.screenshot({ type: 'jpeg', quality: 92 }));
  }
  console.log('fuji', JSON.stringify(await p.evaluate(() => { const s = window.fuji.state(); return { mode: s.mode, lap: s.lap, laps: s.laps, t: s.raceT }; })), 'erreurs', JSON.stringify(errs));
  await b.close();
})();
