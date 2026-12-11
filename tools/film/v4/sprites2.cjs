// sprites de manchots (drawPenguin des épisodes) : node sprites2.cjs '{"nom": {options}, ...}' dossier
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const spec = JSON.parse(process.argv[2]); const out = process.argv[3] || __dirname;
  const code = fs.readFileSync(__dirname + '/peng.js', 'utf8');
  const b = await chromium.launch(); const p = await b.newPage(); await p.setContent('<canvas id="c"></canvas>');
  const res = await p.evaluate(([code, spec]) => {
    eval(code + '; window.drawPenguin = drawPenguin;'); const r = {};
    for (const [k, o] of Object.entries(spec)) { const c = document.getElementById('c'); c.width = 900; c.height = 1000; const x = c.getContext('2d'); x.clearRect(0, 0, 900, 1000); window.drawPenguin(x, Object.assign({ x: 450, y: 960, s: 820 }, o)); r[k] = c.toDataURL('image/png'); }
    return r;
  }, [code, spec]);
  for (const [k, v] of Object.entries(res)) fs.writeFileSync(`${out}/${k}.png`, Buffer.from(v.split(',')[1], 'base64'));
  console.log(Object.keys(res).join(' ')); await b.close();
})();
