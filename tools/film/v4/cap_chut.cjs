// Filme « Chut, le Golem dort » (page autonome en hauteur) image par image : le robot joue, 4 pas de 1/120 s par image (30 i/s).
// node cap_chut.cjs <dossier> <images max> [jour]   (public/ servi sur le port 8951)
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const fs = require('fs');
const [OUT, N_, DAY = '2026-12-22'] = process.argv.slice(2); const N = +N_; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2 });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  await p.goto('http://localhost:8951/jeux/chut.html?id=chut&date=' + DAY + 'T10:00'); await p.waitForTimeout(600);
  await p.evaluate((d) => { window.chut.freeze(true); window.chut.bot({ seed: d, live: true }); }, DAY);
  const log = []; let i = 0, fin = 0;
  for (; i < N; i++) {
    const r = await p.evaluate(() => { window.chut.step(4); const s = window.chut.state(); return [document.querySelector('canvas').toDataURL('image/jpeg', 0.9).split(',')[1], s.ecran, s.salle, s.golem, s.coeurs, s.x, s.y]; });
    fs.writeFileSync(`${OUT}/f${String(i).padStart(4, '0')}.jpg`, Buffer.from(r[0], 'base64')); log.push(r.slice(1).join(','));
    if (i % 150 === 0) console.log('image', i, '/', N, r.slice(1).join(','));
    if (r[1] === 'fin' && ++fin > 120) break;
  }
  fs.writeFileSync(OUT + '/etat.txt', log.join('\n')); console.log('fini', i, 'erreurs', JSON.stringify(errs)); await b.close();
})();
