// Filme un jeu de porte image par image (horloge de Playwright), ou en tire des images fixes.
// node capture.cjs <jeu> <dossier> <images> <avance_ms> <date ISO> [clip|stills]
// Version de test servie sur le port 8922 ; joueur enregistré dans /home/claude/v11/j_8922.json.
const { chromium } = require('playwright'); const fs = require('fs');
const [game, OUT, N_, PRE_, DATE, MODE = 'clip'] = process.argv.slice(2); const N = +N_, PRE = +PRE_;
const PORT = 8932; const j = require("/home/claude/v11/j_8932.json");
fs.mkdirSync(OUT, { recursive: true });

const SETUP = {   // ce qu'on fait avant de filmer (dans la page)
  petards: () => window.petards.bot({ profile: 'expert', live: true }),
  relais: () => window.relais.bot('expert', 1),
  farandole: () => window.farandole.bot({ live: true, manche: 0, speed: 1, profile: 'expert' }),
  chrono: () => window.chrono.start(),
  banquise: () => window.banquise.bot({ profile: 'expert', live: true }),
  mings: () => window.mings.bot({ profile: 'expert', live: true }),
};
const route = { petards: '/petards', relais: '/relais', farandole: '/farandole', chrono: '/chrono', banquise: '/banquise', mings: '/mings', golem: '/?jeu=golem' };

(async () => {
  const b = await chromium.launch();
  const enig = game === 'enigmes';
  const ctx = await b.newContext({ viewport: enig ? { width: 1280, height: 720 } : { width: 1500, height: 940 }, deviceScaleFactor: enig ? 1 : 1.5 });
  await ctx.addInitScript((j) => { localStorage.setItem('30years:joueur', JSON.stringify({ pseudo: j.pseudo, jeton: j.jeton })); localStorage.setItem('30years:recap', '2099-01-01'); }, j);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  await p.clock.install({ time: new Date(DATE) });
  await p.goto(`http://localhost:${PORT}` + (enig ? '/jeux/enigmes.html?id=enigmes&essai=1' : route[game]));
  const key = enig ? 'enigmes' : game === 'golem' ? 'flocon' : game;
  for (let k = 0; k < 60 && !(await p.evaluate((k) => !!window[k], key)); k++) await p.clock.runFor(250);
  await p.clock.runFor(800);
  const grab = async (i) => {
    let d;
    if (enig) d = (await p.screenshot({ type: 'jpeg', quality: 92 })).toString('base64');
    else d = (await p.evaluate(() => document.querySelector('.game-modal canvas, canvas').toDataURL('image/jpeg', 0.92))).split(',')[1];
    fs.writeFileSync(`${OUT}/f${String(i).padStart(4, '0')}.jpg`, Buffer.from(d, 'base64'));
  };
  if (MODE === 'stills') {   // images fixes : la liste d'étapes vient de STILLS (dans la page), une image après chacune
    const steps = JSON.parse(process.env.STILLS || '[]'); let i = 0;
    for (const [code, wait] of steps) { await p.evaluate(code); await p.clock.runFor(wait); await grab(i++); }
  } else {
    if (process.env.PRESETUP) await p.evaluate(process.env.PRESETUP);
    if (SETUP[game]) await p.evaluate(SETUP[game]);
    if (process.env.SETUP2) await p.evaluate(process.env.SETUP2);
    await p.clock.runFor(PRE);
    const step = +(process.env.STEP || 1000 / 30);   // timelapse : STEP=1000 → une image par seconde de jeu
    const script = JSON.parse(process.env.SCRIPT || '[]');   // [[image, code], ...] : un geste à une image donnée
    for (let i = 0; i < N; i++) {
      for (const [at, code] of script) if (at === i) await p.evaluate(code);
      await p.clock.runFor(step); await grab(i);
    }
  }
  console.log(game, MODE, 'erreurs', JSON.stringify(errs));
  await b.close();
})();
