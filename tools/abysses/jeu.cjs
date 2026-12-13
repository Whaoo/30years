// partie pilotée par script : déplacement, observation, éclat, fin ; puis vue téléphone
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errs = [];
  const open = async (w, h, qs, mobile) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!mobile, isMobile: !!mobile }); const p = await c.newPage(); p.on('pageerror', (e) => errs.push('ERR ' + String(e).slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); }); await p.goto('http://localhost:8941/jeux/abysses.html?' + qs); await p.waitForFunction(() => window.__ready, null, { timeout: 240000 }); return p; };
  let p = await open(1280, 720, 'q=haut');
  const r = await p.evaluate(() => {
    const a = window.abysses, out = {}; a.freeze(true); document.getElementById('bPlonger').click(); out.s0 = a.state().state;
    a.key('av', true); a.step(80, 1 / 20); a.key('av', false); out.avance = a.state().pos;
    a.key('g', true); a.step(20, 1 / 20); a.key('g', false); out.yaw = a.state().yaw;
    a.key('b', true); a.step(200, 1 / 20); a.key('b', false); out.fond = a.state().pos; out.sol = +AB.groundY(a.P.pos.x, a.P.pos.z).toFixed(1);
    a.key('h', true); a.step(400, 1 / 20); a.key('h', false); out.haut = a.state().pos;
    // observer les manchots : se placer à 9 m du premier, face à lui
    const t = { ref: a.P.pos, p: new THREE.Vector3() }; a.FA.targets.find((x) => x.id === 'manchot').get(t);
    for (let i = 0; i < 60 && !a.state().vus.includes('manchot'); i++) { a.FA.targets.find((x) => x.id === 'manchot').get(t); a.goto(t.p.x - 9, t.p.y, t.p.z, Math.PI / 2); a.step(2, 1 / 20); }
    out.vus = a.state().vus;
    const e = a.G.eclats[0]; a.goto(e.x - 6, e.y, e.z, Math.PI / 2); a.key('av', true); a.step(40, 1 / 20); a.key('av', false); out.eclats = a.state().eclats; out.score = a.state().score; out.air = a.state().air;
    a.step(1, 1 / 20);
    return out;
  });
  console.log(JSON.stringify(r));
  await p.screenshot({ path: 'out/j-hud.jpg', type: 'jpeg', quality: 86, timeout: 150000 });       // le rendu logiciel a plusieurs images en file : laisser le temps
  console.log(JSON.stringify(await p.evaluate(() => { const a = window.abysses; a.Sc.air = 0.04; a.step(2, 1 / 20); return { state: a.state().state, fin: document.getElementById('finTable').innerText.replace(/\s+/g, ' ') }; })));
  await p.screenshot({ path: 'out/j-fin.jpg', type: 'jpeg', quality: 86, timeout: 150000 });
  await p.close();
  p = await open(390, 844, '', true);
  console.log('mobile', JSON.stringify(await p.evaluate(() => { const a = window.abysses; a.freeze(true); a.start(false); a.step(30, 1 / 20); return { q: AB.quality, mobile: AB.mobile, s: a.state().state }; })));
  await p.screenshot({ path: 'out/j-mobile.jpg', type: 'jpeg', quality: 86 });
  console.log(errs.slice(0, 6).join(' | ')); await b.close();
})();
