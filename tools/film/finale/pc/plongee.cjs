// Le « one more thing » : six plans tournés dans Sous la banquise (public/jeux/abysses.html), sur la carte graphique du PC.
// Le jeu n'est pas modifié : plongee.js est injecté dans la page, pose la caméra et avance l'horloge image par image.
//   node plongee.cjs stills <o1:0.5,2,4 o3:1 …> <préfixe>     images fixes de contrôle (<préfixe>-o1-0.50.jpg)
//   node plongee.cjs film <o1,o2,…>                            séquences, MP4 et trois images par plan
//   node plongee.cjs js '<code>'                               évalue du code dans la page (repérages)
// Aucun serveur à lancer. env : W=1920 H=1080 FPS=24 SS=4 (sous-images de flou ; 1 = sans, 12 pour o1 dès que SS > 1) RENDU=dossier de sortie
const { chromium } = require(process.env.PW || 'C:/Users/louis/tools/pw/node_modules/playwright');
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const RENDU = process.env.RENDU || 'C:/Users/louis/Documents/aiprojects/30years/rendu', FFMPEG = process.env.FFMPEG || 'C:/Users/louis/tools/ffmpeg-9.1-essentials_build/bin/ffmpeg.exe';
const W = +(process.env.W || 1920), H = +(process.env.H || 1080), FPS = +(process.env.FPS || 24), SS = +(process.env.SS || 1), SUF = process.env.SUFFIX || '', PLUS = +(process.env.PLUS || 0);   // SUFFIX : autre jeu de fichiers ; PLUS : images de marge à la fin
const PUBLIC = path.join(__dirname, '../../../../public');
const [mode, ...rest] = process.argv.slice(2);
async function ouvre(b) {
  const p = await b.newPage({ viewport: { width: W, height: H } }); p.errs = [];
  p.on('pageerror', (e) => p.errs.push(String(e.stack || e).slice(0, 500))); p.on('console', (m) => { if (m.type() === 'error') p.errs.push(m.text().slice(0, 500)); });
  // un hasard qui se répète : la même séquence donne toujours les mêmes images
  await p.addInitScript(() => { let s = 20261225; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  // pas de serveur : les fichiers de public/ sont lus sur le disque, et rien n'est demandé à l'extérieur (les polices de l'interface, masquée, ne servent pas)
  await p.route('**/*', (r) => { const u = new URL(r.request().url()), f = path.join(PUBLIC, decodeURIComponent(u.pathname)); return u.hostname === 'jeu.localhost' && fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 204, body: '' }); });
  await p.goto('http://jeu.localhost/jeux/abysses.html?q=haut'); await p.waitForFunction(() => window.__ready, null, { timeout: 40000 }).catch(() => { throw new Error('le jeu ne se charge pas : ' + p.errs.join(' | ')); });
  await p.addScriptTag({ path: path.join(__dirname, 'plongee.js') }); await p.evaluate(() => window.plongee.init()); p.cv = await p.$('canvas#c'); return p;
}
const image = async (p, t, file) => { await p.evaluate((t) => window.plongee.image(t), t); await p.cv.screenshot({ path: file, type: 'jpeg', quality: file.endsWith('png') ? undefined : 92 }); };
(async () => {
  const b = await chromium.launch({ channel: 'chromium', args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  if (mode === 'js') { const p = await ouvre(b); console.log(JSON.stringify(await p.evaluate(rest[0]), null, 0)); if (p.errs.length) console.log(p.errs.join(' | ')); }
  if (mode === 'stills') {
    const pre = rest.pop(), t0 = Date.now(), p = await ouvre(b); fs.mkdirSync(path.dirname(pre), { recursive: true });
    for (const q of rest) { const [pl, ts] = q.split(':'); if (process.env.VUE) await p.evaluate((v) => { window.plongee.vue = JSON.parse(v); }, process.env.VUE); await p.evaluate(([pl, f, n]) => window.plongee.plan(pl, f, n), [pl, FPS, SS]); for (const t of ts.split(',').map(Number)) await image(p, t, `${pre}-${pl}-${t.toFixed(2)}.jpg`); }
    console.log(rest.join(' '), ((Date.now() - t0) / 1000).toFixed(1) + ' s', p.errs.slice(0, 3).join(' | '));
  }
  if (mode === 'film') for (const pl of rest[0].split(',')) {
    const p = await ouvre(b), dur = await p.evaluate(([pl, f, n]) => window.plongee.plan(pl, f, n), [pl, FPS, SS]), n = Math.round(dur * FPS) + PLUS, dir = `${RENDU}/images/${pl}${SUF}`, L = `${RENDU}/livraison`, t0 = Date.now(); fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(L, { recursive: true });
    for (let i = 0; i < n; i++) await image(p, i / FPS, `${dir}/f${String(i).padStart(5, '0')}.jpg`);
    const r = spawnSync(FFMPEG, ['-y', '-v', 'error', '-framerate', String(FPS), '-i', `${dir}/f%05d.jpg`, '-frames:v', String(n), '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${L}/${pl}${SUF}.mp4`]);
    const idx = { a: 12, b: Math.floor(n / 2), c: n - (pl === 'o6' ? 34 : 13) }; for (const k in idx) fs.copyFileSync(`${dir}/f${String(idx[k]).padStart(5, '0')}.jpg`, `${L}/${pl}${SUF}-${k}.jpg`);
    console.log(`- ${pl} : ${n} images en ${((Date.now() - t0) / 1000).toFixed(0)} s, ${pl}.mp4 ${r.status ? 'ÉCHEC ' + String(r.stderr).slice(0, 200) : (fs.statSync(`${L}/${pl}${SUF}.mp4`).size / 1e6).toFixed(1) + ' Mo'}${p.errs.length ? ' · erreurs de page : ' + p.errs.slice(0, 2).join(' | ') : ''}`); await p.close();
  }
  await b.close();
})().catch((e) => { console.error('ERREUR', e); process.exit(1); });
