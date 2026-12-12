// commandes : coulée (X), remontée (V), phares (L), turbo ; captures de l'accueil, de la coulée et de la remontée
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } }); const errs = [];
  p.on('pageerror', (e) => errs.push('ERR ' + String(e).slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  await p.goto('http://localhost:8941/jeux/abysses.html?q=haut'); await p.waitForFunction(() => window.__ready, null, { timeout: 240000 });
  await p.evaluate(() => { const a = window.abysses; a.freeze(true); a.step(3, 1 / 20); document.querySelectorAll('.ecran').forEach((e) => (e.style.opacity = 0)); a.step(1, 1 / 20); });
  await p.screenshot({ path: 'out/c-titre.jpg', type: 'jpeg', quality: 88 });
  const key = (c) => p.evaluate((c) => window.dispatchEvent(new KeyboardEvent('keydown', { code: c })), c);
  const r = {};
  await p.evaluate(() => { document.querySelectorAll('.ecran').forEach((e) => (e.style.opacity = '')); const a = window.abysses; a.start(false); a.goto(-40, -12, 150, 0.3); a.step(10, 1 / 20); });
  await key('KeyX'); r.coule = await p.evaluate(() => { const a = window.abysses; a.key('av', true); a.key('t', true); a.step(70, 1 / 20); return { ball: a.P.ball, y: +a.P.pos.y.toFixed(1), vy: +a.P.vel.y.toFixed(1), v: +a.P.vel.length().toFixed(1), txt: document.getElementById('ball').textContent, lamp: a.P.lamp }; });
  await p.screenshot({ path: 'out/c-coule.jpg', type: 'jpeg', quality: 88 });
  await key('KeyL'); r.lampOff = await p.evaluate(() => { const a = window.abysses; a.step(2, 1 / 20); return a.P.lamp; });
  r.fond = await p.evaluate(() => { const a = window.abysses; a.key('av', false); a.key('t', false); a.step(500, 1 / 20); return { ball: a.P.ball, y: +a.P.pos.y.toFixed(1), sol: +AB.groundY(a.P.pos.x, a.P.pos.z).toFixed(1) }; });
  await key('KeyL'); await key('KeyV'); r.monte = await p.evaluate(() => { const a = window.abysses; a.step(60, 1 / 20); return { ball: a.P.ball, y: +a.P.pos.y.toFixed(1), vy: +a.P.vel.y.toFixed(1), lamp: a.P.lamp }; });
  await p.screenshot({ path: 'out/c-monte.jpg', type: 'jpeg', quality: 88 });
  r.surface = await p.evaluate(() => { const a = window.abysses; a.goto(0, -30, 0, 3.14); document.getElementById('bMonte').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); a.step(260, 1 / 20); return { ball: a.P.ball, y: +a.P.pos.y.toFixed(2), surf: a.P.surf }; });
  await p.screenshot({ path: 'out/c-surf.jpg', type: 'jpeg', quality: 88 });
  console.log(JSON.stringify(r)); console.log(errs.slice(0, 5).join(' | ').slice(0, 600)); await b.close();
})();
