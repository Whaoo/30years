// Rendu des plans du film du 25 sur le PC (carte graphique), d'après fshoot.cjs de Pingu.
// Sert : tools/film/finale/plans/ du dossier 30years-film sur http://localhost:8934 (film.html?plan=pNN).
//   node plans-pc.cjs stills <plan> <t1,t2,…> <sortie>      images fixes (JPEG q92), N sous-images (env N, sinon « blur » du plan ou 8)
//   node plans-pc.cjs film <p01,p02,…|tous>                  séquences complètes : images, MP4, trois images, avancement dans journal.md
// env : W=1920 H=1080 FPS=24 N (défaut : « blur » du plan ou 8) GL=gpu|swiftshader PORT=8934
const { chromium } = require('C:/Users/louis/tools/pw/node_modules/playwright');
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const RENDU = 'C:/Users/louis/Documents/aiprojects/30years/rendu', FFMPEG = 'C:/Users/louis/tools/ffmpeg-9.1-essentials_build/bin/ffmpeg.exe';
const W = +(process.env.W || 1920), H = +(process.env.H || 1080), FPS = +(process.env.FPS || 24), N = +(process.env.N || 8);
const GL = process.env.GL || 'gpu', SUF = process.env.SUFFIX || '', NOJ = !!process.env.NOJOURNAL;
const args = GL === 'swiftshader' ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
  : ['--use-gl=angle', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'];
const [mode, a1, a2, a3] = process.argv.slice(2);
const hm = (d) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
async function openPlan(b, plan) {
  const p = await b.newPage({ viewport: { width: W, height: H } }); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  // le petit serveur perd parfois un fichier quand plusieurs pages s'ouvrent ensemble : on recharge
  for (let k = 0; ; k++) { await p.goto('http://localhost:' + (process.env.PORT || 8934) + '/film.html?plan=' + plan); if (await p.waitForFunction(() => window.povReady, null, { timeout: 40000 }).then(() => true, () => false)) break; if (k >= 3) throw new Error(plan + ' ne se charge pas : ' + errs.join(' | ')); errs.length = 0; }
  const dur = await p.evaluate(() => window.film.dur); return { p, errs, dur, cv: await p.$('canvas') };
}
// sous-images de flou : N si donné, sinon le réglage « blur » du plan (16 pour les plans rapides), sinon 8
const nPlan = async (P, pl) => process.env.N ? N : ((await P.p.evaluate((pl) => window.film.plans[pl].blur, pl)) || 8);
async function shot(P, t, n, file) { await P.p.evaluate(([t, n]) => window.film.frame(t, n), [t, n]); await P.cv.screenshot({ path: file, type: 'jpeg', quality: 92 }); }
function avancement(txt) {   // remplace le bloc d'avancement en tête du journal
  if (NOJ) return;
  const f = RENDU + '/journal.md', j = fs.readFileSync(f, 'utf8'), re = /<!-- AVANCEMENT -->[\s\S]*?<!-- \/AVANCEMENT -->\n?/;
  const bloc = '<!-- AVANCEMENT -->\n' + txt + '\n<!-- /AVANCEMENT -->\n';
  fs.writeFileSync(f, re.test(j) ? j.replace(re, bloc) : j.replace(/\n---\n/, '\n---\n\n' + bloc));
}
(async () => {
  const b = await chromium.launch({ channel: 'chromium', args });
  if (mode === 'stills') {
    const P = await openPlan(b, a1); fs.mkdirSync(a3, { recursive: true }); const t0 = Date.now(), ts = a2.split(',').map(Number);
    const NP = await nPlan(P, a1); for (const t of ts) await shot(P, t, NP, `${a3}/${a1}-${t.toFixed(2)}-N${NP}.jpg`);
    console.log(a1, 'N=' + NP, ((Date.now() - t0) / ts.length / 1000).toFixed(3), 's/image', P.errs.join(' | '));
  } else if (mode === 'film') {
    let plans = a1 === 'tous' ? null : a1.split(',');
    if (!plans) { const P = await openPlan(b, 'p01'); plans = await P.p.evaluate(() => Object.keys(window.film.plans).sort()); await P.p.close(); }
    const durs = {}; for (const pl of plans) { const P = await openPlan(b, pl); durs[pl] = P.dur; await P.p.close(); }
    const total = plans.reduce((s, pl) => s + Math.round(durs[pl] * FPS), 0); let fait = 0; const t0 = Date.now(), lignes = [];
    for (const pl of plans) {
      const P = await openPlan(b, pl), n = Math.round(P.dur * FPS), dir = `${RENDU}/images/${pl}${SUF}`; fs.mkdirSync(dir, { recursive: true });
      const tp = Date.now(), NP = await nPlan(P, pl);
      for (let i = 0; i < n; i++) {
        await shot(P, i / FPS, NP, `${dir}/f${String(i).padStart(5, '0')}.jpg`); fait++;
        if (i % 24 === 0 || i === n - 1) {
          const s = (Date.now() - t0) / fait / 1000, fin = new Date(Date.now() + (total - fait) * s * 1000 * 1.08);
          avancement(`**Rendu en cours** · ${pl} (${plans.indexOf(pl) + 1}/${plans.length}) · ${Math.floor(100 * fait / total)} % · ${s.toFixed(2)} s/image · fin estimée vers ${hm(fin)}`
            + (lignes.length ? '\n' + lignes.join('\n') : ''));
        }
      }
      const sPl = ((Date.now() - tp) / n / 1000).toFixed(2); await P.p.close();
      fs.mkdirSync(`${RENDU}/livraison`, { recursive: true });
      const r = spawnSync(FFMPEG, ['-y', '-v', 'error', '-framerate', String(FPS), '-i', `${dir}/f%05d.jpg`, '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${RENDU}/livraison/${pl}${SUF}.mp4`]);
      const idx = { a: Math.min(12, n - 1), b: Math.floor(n / 2), c: Math.max(0, n - 13) };   // 0,5 s après le début et avant la fin (hors des fondus de p01 et p15)
      for (const k in idx) fs.copyFileSync(`${dir}/f${String(idx[k]).padStart(5, '0')}.jpg`, `${RENDU}/livraison/${pl}${SUF}-${k}.jpg`);
      const mo = fs.existsSync(`${RENDU}/livraison/${pl}${SUF}.mp4`) ? (fs.statSync(`${RENDU}/livraison/${pl}${SUF}.mp4`).size / 1e6).toFixed(1) + ' Mo' : 'ÉCHEC ffmpeg ' + String(r.stderr).slice(0, 200);
      lignes.push(`- ${pl}${SUF} : ${n} images à ${NP} sous-images en ${((Date.now() - tp) / 1000).toFixed(0)} s (${sPl} s/image), ${pl}${SUF}.mp4 ${mo}` + (P.errs.length ? ` · erreurs de page : ${P.errs.slice(0, 2).join(' | ')}` : ''));
      console.log(lignes[lignes.length - 1]);
    }
    avancement(`**Rendu terminé** à ${hm(new Date())} · ${plans.length} plans, ${total} images en ${((Date.now() - t0) / 60000).toFixed(1)} min\n` + lignes.join('\n'));
  }
  await b.close();
})().catch((e) => { console.error('ERREUR', e); process.exit(1); });
