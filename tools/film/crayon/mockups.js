/* mockups.js — planches d'intention (images fixes) pour la nouvelle histoire de décembre.
   Chaque planche = une composition, une lumière et une palette d'acte. */
'use strict';

function finishFrame(ctx) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(paperTone(), 0, 0); ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(paperGrain(), 0, 0);
}
/* perspective atmosphérique : tout ce qui est déjà peint se rapproche de la couleur de l'air */
function haze(ctx, col, a, y0 = 0, y1 = H, a1) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, a1 ?? a * 0.4));
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}
function addLight(ctx, x, y, r, col, a) {      // lumière ajoutée (mode « screen »)
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore();
}
function rays(ctx, x, y, n, len, col, a, seed = 1) {
  const r = mulberry(seed);
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) {
    const ang = i / n * TAU + r() * 0.3, w = 0.03 + r() * 0.05, l = len * (0.5 + r() * 0.6);
    const g = ctx.createLinearGradient(x, y, x + Math.cos(ang) * l, y + Math.sin(ang) * l);
    g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang - w) * l, y + Math.sin(ang - w) * l); ctx.lineTo(x + Math.cos(ang + w) * l, y + Math.sin(ang + w) * l); ctx.fill();
  }
  ctx.restore();
}
function ground(k, y0, amp, off, col, fill, bottom = H + 60, o = {}) {
  const pts = [[-40, bottom]];
  for (let x = -40; x <= W + 40; x += 18) pts.push([x, y0 + amp * (noise1(x * (o.sc ?? 0.008) + off) - 0.5) + (o.tilt ? (x - W / 2) * o.tilt : 0)]);
  pts.push([W + 40, bottom]);
  k.shape(pts, col, { fill, angle: o.angle ?? 0.08, len: 24, edgeShade: -0.15, ...o });
  return pts;
}
const nightcap = (k, hy) => {   // bonnet de nuit de Flocon
  k.shape([[-30, hy - 22], [-14, hy - 46], [20, hy - 58], [48, hy - 40], [40, hy - 30], [36, hy - 18]], '#4f7fd6', { angle: 0.4 });
  k.dot(52, hy - 34, 8, '#fbf8f1');
  for (let i = 0; i < 3; i++) k.line([[-22 + i * 18, hy - 30 - i * 8], [-10 + i * 18, hy - 36 - i * 8]], '#fbf8f1', 3, { passes: 1, dash: false });
};

/* montagne alpine : arête déchiquetée, versant à l'ombre, neige en couloirs */
function alpPeak(k, cx, base, top, hw, o = {}) {
  const seed = o.seed ?? cx * 0.013, n = 44, ridge = [], pk = o.peak ?? 0.5;
  for (let i = 0; i <= n; i++) {
    const u = i / n, d = Math.abs(u - pk) / (u < pk ? pk : 1 - pk);
    let y = base - (base - top) * Math.pow(Math.max(0, 1 - d), 1.15);
    y += (noise1(seed + u * 7) - 0.5) * (base - top) * 0.3 * (1 - d * 0.4) + (i % 2 ? -1 : 1) * k.R(1, 6) * (1 - d);
    ridge.push([cx - hw + 2 * hw * u, Math.min(base, y)]);
  }
  const body = [[cx - hw, base + 60], ...ridge, [cx + hw, base + 60]];
  const g = k.vg(top, base, [o.c1 || '#4c5fc0', o.c2 || '#6650b2']);
  k.shape(body, g.col, { fill: g.fill, angle: -1.15, smooth: false, wob: 0.6 });
  const sum = ridge.reduce((a, b) => (b[1] < a[1] ? b : a));
  k.clip(body, false, () => {
    const sh = [[sum[0], sum[1] - 4]];
    for (let j = 1; j <= 10; j++) sh.push([sum[0] + j * hw * 0.03 + (noise1(seed + j) - 0.5) * 30, sum[1] + j * (base - sum[1]) / 10]);
    sh.push([cx + hw + 40, base + 60], [cx + hw + 40, top - 40]);
    k.shape(sh, o.shade || '#1a2370', { opacity: o.shadeA ?? 0.38, edge: false, smooth: false, wob: 0, light: false });
    const sy = lerp(top, base, o.snow ?? 0.45), snow = [];
    ridge.forEach(([x, y]) => snow.push([x, y - 3]));
    for (let i = n; i >= 0; i--) {
      const x = ridge[i][0], fing = Math.max(0, Math.sin(i * 1.7 + seed)) * (base - top) * 0.22;
      snow.push([x, Math.max(ridge[i][1] + 6, sy + (noise1(seed * 3 + i * 0.4) - 0.5) * 40 + fing)]);
    }
    k.shape(snow, '#dfe6f6', { fill: '#fbfbfe', angle: -1.2, smooth: false, wob: 0.8, tex: 0.8 });
    k.shape(sh, '#8f9bd8', { opacity: 0.32, edge: false, smooth: false, wob: 0, light: false });
    for (let j = 0; j < 7; j++) {
      const x = cx + k.R(-hw * 0.7, hw * 0.7), y = lerp(sy, base, k.R(0.15, 0.8));
      k.line([[x, y], [x + k.R(-14, 14), y + k.R(20, 50)]], shade(o.c2 || '#6650b2', -0.3), 1.6, { alpha: 0.5, passes: 1 });
    }
  });
  return body;
}

const MOCKS = [];
const mock = (id, title, draw) => MOCKS.push({ id, title, draw });

/* ---------------------------------------------------------------- 1. La nuit où l'Étoile tomba */
mock('etoile', 'Ouverture · La nuit où l’Étoile tomba', (ctx, k) => {
  Object.assign(STYLE, { light: -Math.PI / 2 - 0.1, rim: '#ffe6a8', rimAmt: 0.55, shadow: '#10153f', shadowAmt: 0.5 });
  const sky = k.vg(0, 560, ['#05091f', '#0f1650', '#262c78', '#3a3484']);
  k.box(-20, -20, W + 40, 600, sky.col, { fill: sky.fill, angle: 0.05, len: 30, edge: false, wob: 0 });
  stars(k, 260, W, H, 420, 41);
  aurora(ctx, 3.2, -40, W + 40, 150, 0.9);
  k.ridge(500, 120, 0.004, '#1c2266', 3, {});
  haze(ctx, '#2a2f7a', 0.25, 300, 560, 0.1);
  // la colline et le Golem caché derrière
  // maisons lointaines du village sur la crête
  for (let i = 0; i < 9; i++) { const x = 380 + i * 95 + (i > 2 ? 260 : 0), y = 470 + (i % 3) * 6; if (x > 1240) break; house(k, x, y, 34, 26, '#3a3d78', i % 2 ? '#4a2f6a' : '#2f4a7a', 0.8); }
  haze(ctx, '#2a2f7a', 0.22, 380, 520, 0.05);
  golem(k, 1060, 790, 0.82, { t: 2, mood: 'sad', face: -1, crown: 3, crownGlow: 0.9, armL: 0.2, armR: 0.2 });
  const hill = [[720, 760], [790, 600], [900, 580], [1010, 590], [1150, 578], [1300, 600], [1320, 760]];
  k.shape(hill, '#1a1f5c', { angle: -1.1 });
  k.shape([[790, 602], [900, 582], [1010, 592], [1150, 580], [1300, 602], [1300, 622], [1150, 600], [1010, 612], [900, 602], [800, 622]], '#c9d3f0', { fill: '#dfe6f8', tex: 0.6 });
  for (const [hx, hy] of [[975, 586], [1150, 578]]) { k.seed('main' + hx); k.shape(k.ellipse(hx, hy, 34, 24, 16, 0.12), '#a9c0ec', { angle: -0.5 }); for (let f = 0; f < 3; f++) k.line([[hx - 16 + f * 14, hy - 6], [hx - 14 + f * 14, hy + 16]], '#7f98cf', 2, { passes: 1, dash: false }); }
  // le souffle du Golem : un ruban glacé qui file vers l'Étoile
  const star = [585, 150], breath = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24; breath.push([lerp(1010, star[0] + 30, u) + Math.sin(u * 6) * 26, lerp(500, star[1] + 16, u) - Math.sin(u * Math.PI) * 150]); }
  k.seed('souffle');
  k.line(breath, '#bfeefc', 34, { alpha: 0.12, passes: 2, dash: false });
  k.line(breath, '#dff7ff', 14, { alpha: 0.22, passes: 2 });
  k.line(breath, '#ffffff', 4, { alpha: 0.4, passes: 1 });
  breath.forEach((q, i) => { if (i % 3 === 0) k.sparkle(q[0] + k.R(-14, 14), q[1] + k.R(-14, 14), 4, '#e8fbff', 0.8); });
  // le village
  [[40, 610, 130, 110, '#3c3f7e', '#7a2f4a'], [180, 596, 110, 96, '#40457f', '#2f4f8a'], [840, 612, 120, 100, '#463f7a', '#6a2f6a'], [960, 600, 110, 90, '#3c4380', '#2f6a6a']]
    .forEach(([x, y, w, h, wc, rc]) => house(k, x, y, w, h, wc, rc, 1));
  tree(k, 585, 640, 470, { lit: 0 });
  treeLights(k, 585, 640, 470, 0.55, 1.7);
  // l'Étoile qui se brise
  addLight(ctx, star[0], star[1], 420, '#ffe8a0', 0.55);
  rays(ctx, star[0], star[1], 18, 420, '#fff1c2', 0.35, 7);
  k.seed('etoile'); k.star(star[0], star[1], 46, '#ffd75e', { tex: 0.6 });
  [[[-6, -40], [4, -8], [-4, 10], [10, 30]], [[-30, 8], [-6, 4], [8, -6], [34, -10]]].forEach(c => k.line(c.map(([a, b]) => [star[0] + a, star[1] + b]), '#7a4a10', 2.2, { smooth: false, dash: false }));
  [[-1.0, 190, 0], [0.15, 230, 1], [2.3, 170, 2]].forEach(([ang, d, i]) => {
    const p = [star[0] + Math.cos(ang - 1.2) * d, star[1] + Math.sin(ang - 1.2) * d + 60];
    for (let j = 1; j <= 10; j++) addLight(ctx, lerp(p[0], star[0], j / 12), lerp(p[1], star[1], j / 12), 22 - j, '#bff4ff', 0.35);
    k.seed('sh' + i); shard(k, p[0], p[1], 1.5, 1.3, ang);
  });
  // premier plan : la fenêtre ronde de Flocon
  const wall = [[-40, 380], [150, 350], [380, 390], [430, 760], [-40, 760]];
  k.shape(wall, '#3a2d5c', { angle: -1.3, shadeAmt: 0.6 });
  k.clip(wall, false, () => { for (let i = 0; i < 9; i++) k.line(k.seg(-40, 400 + i * 42, 440, 410 + i * 42, 6), '#241c42', 2.2, { alpha: 0.6 }); });
  for (let i = 0; i < 9; i++) { const x = 10 + i * 42 + k.R(-6, 6), l = k.R(18, 46); k.shape([[x - 6, 384 - i * 0.5], [x + 6, 384 - i * 0.5], [x, 384 + l]], '#cfeaf8', { fill: '#e8f6ff', smooth: false, tex: 0.4 }); }
  k.shape([[-40, 382], [150, 344], [384, 388], [392, 410], [150, 372], [-40, 404]], '#cfd8f2', { fill: '#e6ecfa', tex: 0.6 });
  const win = k.ellipse(200, 560, 120, 120, 40, 0.01);
  k.shape(win, '#ffb85a', { fill: '#ffcf7a', tex: 0.5, light: false });
  addLight(ctx, 200, 560, 240, '#ffb054', 0.45);
  k.clip(win, true, () => {
    k.box(40, 420, 320, 300, '#ffd58a', { edge: false, light: false, tex: 0.4 });
    flocon(k, 205, 720, 1.25, { t: 2, look: [1, -1], open: 6, hat: nightcap, flapR: 1.5, blush: 0.7 });
  });
  k.line(win, '#6b3f22', 12, { close: true, dash: false, passes: 2 });
  k.line([[80, 560], [320, 560]], '#6b3f22', 7, { dash: false }); k.line([[200, 440], [200, 680]], '#6b3f22', 7, { dash: false });
  snowfall(ctx, 2, 110, 30, 3, 10, 2.4, 0.8);
});

/* ---------------------------------------------------------------- 2. Les Monts Givrés à l'aube */
mock('monts', 'Acte I · Les Monts Givrés à l’aube', (ctx, k) => {
  Object.assign(STYLE, { light: -0.28, rim: '#ffd9a8', rimAmt: 0.6, shadow: '#3b2f6e', shadowAmt: 0.45 });
  const sky = k.vg(0, 470, ['#5d7fcf', '#a9a4d8', '#f2b9b4', '#ffe0b4']);
  k.box(-20, -20, W + 40, 500, sky.col, { fill: sky.fill, angle: 0.03, len: 34, edge: false, wob: 0 });
  addLight(ctx, 965, 330, 560, '#fff0c0', 0.8);
  rays(ctx, 965, 330, 16, 520, '#fff4d0', 0.16, 3);
  k.seed('sun'); k.shape(k.ellipse(965, 330, 44, 44, 30, 0.01), '#fff2c8', { fill: '#fff8e0', tex: 0.3, light: false, edge: false });
  k.cloud(260, 130, 180, { n: 6, fill: '#f6dce4', col: '#e6c2d2' }); k.cloud(700, 70, 150, { fill: '#f3e4ea', col: '#e0c8d6' });
  const range = (mir) => {
    k.seed('chaine');
    alpPeak(k, 160, 480, 260, 230, { c1: '#aaa6dc', c2: '#c3b2e0', snow: 0.35, seed: 2, shadeA: 0.2 });
    alpPeak(k, 560, 480, 230, 210, { c1: '#a4a0da', c2: '#bfaedf', snow: 0.38, seed: 5, peak: 0.4, shadeA: 0.2 });
    alpPeak(k, 1220, 480, 250, 200, { c1: '#b0a8dc', c2: '#c9b6e0', snow: 0.35, seed: 9, shadeA: 0.2 });
    haze(ctx, '#f2c6c0', mir ? 0.2 : 0.4, 200, 490, 0.2);
    alpPeak(k, 330, 500, 120, 330, { c1: '#4c5fc0', c2: '#6650b2', snow: 0.5, seed: 13, peak: 0.55 });
    alpPeak(k, 760, 500, 190, 200, { c1: '#5466c4', c2: '#6b55b6', snow: 0.48, seed: 17, peak: 0.35 });
    alpPeak(k, 1120, 500, 160, 260, { c1: '#4a5cbc', c2: '#634fae', snow: 0.5, seed: 21, peak: 0.6 });
    haze(ctx, '#f6cfc4', 0.1, 150, 500, 0.03);
    k.ridge(512, 50, 0.007, '#57509f', 12, {});
  };
  range(false);
  // la banquise et ses fissures turquoise
  const ice = k.vg(500, H, ['#e9eefc', '#c9d6f2']);
  k.box(-20, 505, W + 40, 260, ice.col, { fill: ice.fill, angle: 0.02, len: 40, edge: false, wob: 0 });
  // reflet de la chaîne dans la glace polie
  ctx.save(); ctx.beginPath(); ctx.rect(0, 506, W, 150); ctx.clip(); ctx.globalAlpha = 0.25;
  ctx.translate(0, 1012); ctx.scale(1, -1); range(true); ctx.restore();
  const r = mulberry(5);
  for (let i = 0; i < 9; i++) {
    let x = r() * W, y = 520 + r() * 190; const pts = [[x, y]];
    for (let j = 0; j < 6; j++) { x += 30 + r() * 50; y += (r() - 0.5) * 24; pts.push([x, y]); }
    k.line(pts, '#5fc6d8', 1.8 + r() * 1.5, { smooth: false, alpha: 0.7 });
  }
  for (let i = 0; i < 40; i++) { const x = 820 + r() * 420, y = 520 + r() * 180; k.line([[x, y], [x + 10 + r() * 40, y]], '#ffe7b0', 2, { passes: 1, dash: false, alpha: 0.7 }); }
  // traces de pas puis Flocon et sa longue ombre
  for (let i = 0; i < 14; i++) { const u = i / 14, x = lerp(120, 650, u), y = lerp(700, 585, u) + (i % 2 ? 6 : -6); ctx.fillStyle = 'rgba(120,130,190,0.35)'; ctx.beginPath(); ctx.ellipse(x, y, 7 * (1 - u * 0.5), 3, -0.2, 0, TAU); ctx.fill(); }
  k.seed('ombre'); k.shape([[620, 588], [480, 600], [470, 606], [625, 596]], '#6a6fb0', { opacity: 0.4, edge: false, tex: 0.2, light: false });
  flocon(k, 660, 590, 0.62, { t: 1.3, scarf: 1, wind: 0.75, walking: true, walk: 1.1, look: [1, -0.3], shadow: false });
  // cadre de premier plan : rochers enneigés et sapins sombres
  k.shape([[-40, 760], [-40, 590], [40, 560], [120, 575], [200, 640], [260, 760]], '#3d3a7a', { angle: -1.2, smooth: false });
  k.shape([[-40, 592], [40, 558], [120, 573], [200, 638], [180, 648], [110, 600], [40, 590], [-40, 620]], '#dfe6f8', { fill: '#f4f7fd', tex: 0.6 });
  pine(k, 40, 600, 170, '#1f5f5a'); pine(k, 110, 620, 120, '#246a62');
  pine(k, 1150, 790, 360, '#1f5f5a'); pine(k, 1250, 800, 300, '#18504c'); pine(k, 1060, 800, 220, '#246a62');
  k.bird(560, 160, 9); k.bird(600, 140, 7); k.bird(640, 170, 8);
});

/* ---------------------------------------------------------------- 3. L'écharpe (intérieur de l'igloo) */
mock('echarpe', 'Acte I · L’écharpe de Mamie (gros plan)', (ctx, k) => {
  Object.assign(STYLE, { light: Math.PI + 0.25, rim: '#ffb86a', rimAmt: 0.7, shadow: '#3a2a5a', shadowAmt: 0.5 });
  // murs de glace de l'igloo, réchauffés par le poêle
  const wallG = k.vg(0, H, ['#e9c9b4', '#d8b8b4', '#b9a6c4']);
  k.box(-20, -20, W + 40, H + 40, wallG.col, { fill: wallG.fill, angle: 0.4, len: 30, edge: false, wob: 0 });
  // rangées de blocs en arc : on est sous un dôme
  const rowY = (r, x) => 20 + r * 100 - (1 - Math.pow((x - 640) / 900, 2)) * (130 - r * 14);
  for (let r = 0; r < 8; r++) {
    const pts = []; for (let x = -40; x <= W + 40; x += 40) pts.push([x, rowY(r, x)]);
    k.line(pts, '#a88ea0', 2.4, { alpha: 0.6 });
    for (let j = 0; j < 9; j++) { const x = -60 + j * 170 + (r % 2) * 85, x2 = x + (x - 640) * 0.06; k.line([[x, rowY(r, x)], [x2, rowY(r + 1, x2)]], '#a88ea0', 2, { alpha: 0.45, passes: 1 }); }
  }
  // fenêtre ronde : la nuit bleue dehors
  const win = k.ellipse(1040, 170, 110, 104, 36, 0.01);
  k.shape(win, '#23307a', { fill: '#1d2a6e', tex: 0.6, light: false });
  k.clip(win, true, () => { stars(k, 30, 1280, 300, 300, 9); snowfall(ctx, 4, 40, 20, 8, 6, 2.2, 0.9); pine(k, 1000, 290, 120, '#1a3a50'); });
  k.line(win, '#7a5a8a', 14, { close: true, dash: false, passes: 2 });
  // étagère : bol, cadre dessiné
  k.box(640, 250, 260, 14, '#8a5a3a', { seg: 4 });
  k.shape([[670, 250], [672, 214], [712, 214], [714, 250]], '#e86a4a', {});
  k.box(760, 176, 64, 74, '#f3e6c8', { seg: 2 }); k.line(k.rect(766, 182, 52, 62, 2), '#8a5a3a', 3, { close: true, smooth: false, dash: false });
  flocon(k, 784, 236, 0.22, { t: 0, scarf: 1, shadow: false }); mamie(k, 802, 238, 0.2, { t: 0, happy: true });
  // poêle et feu à gauche
  // poêle en fonte, porte rougeoyante, bouilloire qui fume
  k.box(70, -20, 34, 400, '#3a3340', { seg: 4 });
  k.box(0, 600, 14, 60, '#2f2a36', { seg: 1 }); k.box(160, 600, 14, 60, '#2f2a36', { seg: 1 });
  k.shape(k.ellipse(88, 500, 96, 120, 30, 0.02), '#3a3340', { angle: -1.2 });
  k.shape(k.ellipse(88, 520, 52, 46, 24, 0.02), '#ff9a3a', { fill: '#ffb44a', light: false, tex: 0.6 });
  for (let i = 0; i < 4; i++) k.line([[60 + i * 18, 548], [56 + i * 18, 500 + (i % 2) * 10]], '#ffe08a', 4, { alpha: 0.8, passes: 1 });
  k.box(20, 370, 136, 16, '#2f2a36', { seg: 3 });
  k.shape([[40, 370], [44, 318], [130, 318], [136, 370]], PAL.teal, {}); k.line([[136, 340], [170, 322]], PAL.teal, 7, { dash: false });
  for (let i = 0; i < 3; i++) k.line([[170 + i * 6, 310], [184 + i * 10, 280], [176 + i * 8, 250], [190 + i * 10, 220]], '#ffffff', 3, { alpha: 0.35, passes: 1 });
  addLight(ctx, 88, 520, 640, '#ff9a40', 0.55);
  addLight(ctx, 88, 520, 180, '#ffd27a', 0.65);
  // tapis
  k.shape(k.ellipse(560, 700, 520, 90, 40, 0.02), '#9a3a5a', { angle: 0.05 });
  k.clip(k.ellipse(560, 700, 520, 90, 40, 0.02), true, () => { for (let i = 0; i < 5; i++) k.line(k.ellipse(560, 700, 480 - i * 70, 80 - i * 13, 40, 0), i % 2 ? PAL.yellow : '#f3c3a0', 5, { close: true, alpha: 0.7 }); });
  // panier de laine
  k.shape([[60, 650], [250, 650], [230, 740], [80, 740]], '#a8673a', { smooth: false });
  k.dot(110, 640, 34, PAL.purple); k.dot(180, 630, 38, PAL.teal); k.dot(230, 650, 28, PAL.yellow);
  k.line([[150, 610], [200, 560], [260, 590]], '#9c6b3e', 4, { dash: false }); k.line([[160, 620], [230, 570]], '#9c6b3e', 4, { dash: false });
  // les personnages, en grand
  mamie(k, 830, 860, 3.5, { t: 3, face: -1, happy: true, armR: 1.1 });
  flocon(k, 520, 845, 3.15, { t: 3, face: 1, scarf: 1, wind: 0.12, look: [1, -1.1], open: 4, blush: 0.85, flapL: 0.5, flapR: 0.2 });
  addLight(ctx, 70, 485, 700, '#ff8a3a', 0.12);
});

/* ---------------------------------------------------------------- 4. L'Archipel du Tri, en plein jour */
mock('archipel', 'Acte III · L’Archipel du Tri', (ctx, k) => {
  Object.assign(STYLE, { light: -0.9, rim: '#fff6d0', rimAmt: 0.55, shadow: '#1d4a6a', shadowAmt: 0.38 });
  const sky = k.vg(0, 240, ['#7cc4e8', '#cfeaf2', '#f8efd8']);
  k.box(-20, -20, W + 40, 270, sky.col, { fill: sky.fill, angle: 0.03, len: 34, edge: false, wob: 0 });
  k.cloud(220, 90, 190, { n: 6 }); k.cloud(900, 60, 150); k.cloud(1180, 140, 110, { n: 4 });
  k.shape([[700, 242], [790, 200], [880, 210], [960, 242]], '#8fb6c8', { angle: -1 }); k.shape([[40, 242], [140, 214], [260, 220], [330, 242]], '#9fc2cf', { angle: -1 });
  const sea = k.vg(238, H, ['#5fd0c4', '#22a3a0', '#14708a']);
  k.box(-20, 238, W + 40, H, sea.col, { fill: sea.fill, angle: 0.02, len: 40, edge: false, wob: 0 });
  const r = mulberry(9);
  for (let i = 0; i < 160; i++) { const y = 250 + Math.pow(r(), 1.4) * 470, x = r() * W, s = 0.4 + (y - 240) / 480; k.line([[x, y], [x + 10 * s, y - 4 * s], [x + 20 * s, y]], '#e6fbf6', 1.4 + s, { passes: 1, dash: false, alpha: 0.55 }); }
  for (let i = 0; i < 30; i++) addLight(ctx, 900 + r() * 360, 260 + r() * 200, 10, '#ffffff', 0.6);
  const isle = (cx, cy, rx, ry) => { k.shape(k.ellipse(cx, cy + ry * 0.25, rx * 1.12, ry * 1.2, 30, 0.08), '#8fe0d4', { opacity: 0.6, edge: false, tex: 0.3, light: false }); k.shape(k.ellipse(cx, cy, rx, ry, 30, 0.06), '#dfe7f5', { fill: '#fbfaf6', angle: 0.1 }); };
  isle(250, 330, 140, 28); isle(1080, 350, 170, 34); isle(720, 470, 330, 70);
  // câbles de colis entre les îles
  const cable = (a, b, n) => { const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u) + Math.sin(u * Math.PI) * 40]); } k.line(pts, '#5a4a3a', 2, { passes: 1, dash: false }); for (let j = 1; j <= n; j++) { const p = pts[Math.round(j / (n + 1) * 12)]; k.line([[p[0], p[1]], [p[0], p[1] + 14]], '#5a4a3a', 1.2, { passes: 1, dash: false }); parcel(k, p[0], p[1] + 24, 0.55, PARCEL_COLS[(j + n) % 6]); } };
  k.box(290, 240, 8, 90, '#7a5a3a', { seg: 2 }); k.box(990, 250, 8, 100, '#7a5a3a', { seg: 2 });
  cable([294, 244], [590, 330], 3); cable([994, 254], [860, 340], 2);
  house(k, 200, 330, 60, 44, '#f6dea0', PAL.red); house(k, 1040, 352, 70, 50, '#bfe0d8', PAL.blue); pine(k, 1150, 350, 90, '#1f7a64');
  // la Grande Trieuse, repensée : cuivre et violet, des cadrans pour yeux, de la vapeur en cœur
  trieuse(k, 720, 500, 0.95, { t: 2.2, haywire: 0, calm: true, heart: true });
  // bateaux et sillages
  for (const [bx, by, s, c] of [[420, 560, 0.7, PAL.blue], [1060, 450, 0.5, PAL.orange], [1180, 600, 0.8, PAL.red]]) {
    k.line([[bx - 40 * s, by + 8 * s], [bx - 140 * s, by + 30 * s]], '#ffffff', 3 * s, { passes: 1, alpha: 0.7 }); k.line([[bx - 40 * s, by + 8 * s], [bx - 150 * s, by - 6 * s]], '#ffffff', 3 * s, { passes: 1, alpha: 0.7 });
    const c2 = ctx; c2.save(); c2.translate(bx, by); c2.scale(s, s); k.seed('b' + bx);
    k.shape([[-50, -8], [50, -8], [36, 14], [-36, 14]], c, { smooth: false }); k.box(-3, -70, 5, 62, '#6d4530', { seg: 1 }); k.shape([[2, -68], [2, -12], [40, -14]], '#f6f1e7', { smooth: false });
    parcel(k, -22, -20, 0.7, PARCEL_COLS[Math.round(bx) % 6]); c2.restore();
  }
  // mouettes
  for (const [gx, gy, gs] of [[520, 120, 1], [600, 90, 0.8], [960, 170, 0.9]]) { k.line([[gx - 18 * gs, gy - 6 * gs], [gx - 6 * gs, gy - 10 * gs], [gx, gy], [gx + 6 * gs, gy - 10 * gs], [gx + 18 * gs, gy - 6 * gs]], '#ffffff', 4 * gs, { dash: false }); }
  // premier plan : le bateau de pêche de Flocon
  ctx.save(); ctx.translate(250, 680); k.seed('peche');
  k.shape([[-260, -40], [260, -50], [200, 70], [-220, 70]], '#c84a3a', { smooth: false, angle: -0.2 });
  k.box(-250, -48, 500, 16, '#f6f1e7', { seg: 4 });
  k.box(150, -170, 12, 130, '#6d4530', { seg: 2 }); k.dot(156, -176, 12, '#ffd75e'); addLight(ctx, 156, -176, 60, '#ffd75e', 0.4);
  flocon(k, -40, -40, 1.35, { t: 2, scarf: 1, shards: 2, wind: 0.8, look: [1, -0.6], flapR: 1.7, open: 4, face: 1 });
  ctx.restore();
});

/* ---------------------------------------------------------------- 5. Le grand gel */
mock('gel', 'Acte IV · Le grand gel', (ctx, k) => {
  Object.assign(STYLE, { light: -1.0, rim: '#e8f6ff', rimAmt: 0.7, shadow: '#2a3a7a', shadowAmt: 0.45 });
  const sky = k.vg(0, H, ['#8fa6d4', '#c7d4ee', '#eef2fa']);
  k.box(-20, -20, W + 40, H + 40, sky.col, { fill: sky.fill, angle: 0.4, len: 40, edge: false, wob: 0 });
  // le fort et le Golem dans la tempête
  k.shape([[700, 600], [820, 330], [940, 300], [1060, 330], [1200, 260], [1320, 340], [1320, 600]], '#5a6aa8', { angle: -1.1 });
  k.box(860, 190, 260, 150, '#8094cc', { seg: 4 }); for (let i = 0; i < 7; i++) k.box(860 + i * 38, 172, 22, 22, '#8094cc', { seg: 1 });
  k.box(830, 120, 60, 220, '#7186c2', { seg: 3 }); k.box(1090, 100, 64, 240, '#7186c2', { seg: 3 });
  k.shape([[824, 122], [860, 40], [896, 122]], '#e2f0ff', { smooth: false }); k.shape([[1086, 102], [1122, 10], [1158, 102]], '#e2f0ff', { smooth: false });
  haze(ctx, '#e6eefa', 0.22, 0, 620, 0.1);
  golem(k, 990, 360, 0.7, { t: 1, mood: 'sad', face: -1, crown: 0, crownGlow: 0, tear: 0.5, armL: 1.2, armR: 1.4, col: '#7f97d4', eyeCol: '#9ffcff' });
  addLight(ctx, 990 - 19, 360 - 264, 120, '#7ff7ff', 0.5);
  for (let i = 0; i < 7; i++) k.line([[950, 100], [860 - i * 30, 70 + i * 6], [700 - i * 60, 50 + i * 22], [480 - i * 70, 70 + i * 40]], '#ffffff', 6 - i * 0.5, { alpha: 0.45 });
  haze(ctx, '#e6eefa', 0.18, 0, 620, 0.1);
  // pins pliés par le vent
  for (const [px, h] of [[120, 260], [260, 200], [560, 240], [660, 180]]) { ctx.save(); ctx.translate(px, 640); ctx.transform(1, 0, -0.18, 1, 0, 0); pine(k, 0, 0, h, '#4f7f8a'); ctx.restore(); }
  haze(ctx, '#eef3fc', 0.18, 0, H, 0.05);
  ground(k, 600, 40, 30, '#b9c6e6', '#e6ecf8', H + 60, { angle: 0.05 });
  ground(k, 680, 30, 70, '#a9b8e0', '#d6dff2', H + 60, { angle: 0.05 });
  // Flocon qui file sur le ventre
  for (let i = 0; i < 40; i++) { const u = i / 40, x = 300 - u * 300, y = 640 - Math.sin(u * Math.PI) * 50 * (1 - u) - u * 20; ctx.fillStyle = `rgba(255,255,255,${0.9 - u * 0.8})`; ctx.beginPath(); ctx.arc(x + Math.sin(i * 3) * 10, y + Math.cos(i * 5) * 8, 7 - u * 5, 0, TAU); ctx.fill(); }
  flocon(k, 380, 668, 1.6, { t: 2, lie: 1, scarf: 1, shards: 3, shardGlow: 1.3, wind: 0, brows: -0.8, look: [1, 0], face: 1, flapL: -0.5, flapR: -0.7 });
  for (let i = 0; i < 6; i++) k.line([[200 - i * 30, 600 + i * 12], [60 - i * 40, 604 + i * 12]], '#ffffff', 3, { alpha: 0.7, passes: 1, dash: false });
  // neige à l'horizontale et givre sur les bords
  ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round'; const r = mulberry(3);
  for (let i = 0; i < 260; i++) { const x = r() * W, y = r() * H, l = 30 + r() * 70; ctx.globalAlpha = 0.25 + r() * 0.55; ctx.lineWidth = 1 + r() * 2.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - l, y - l * 0.18); ctx.stroke(); }
  ctx.restore();
  frostOverlay(ctx, 0.28, 0);
});

/* ---------------------------------------------------------------- 6. La nuit de l'Étoile */
mock('noel', 'Clôture · La nuit de l’Étoile', (ctx, k) => {
  Object.assign(STYLE, { light: -Math.PI / 2 + 0.2, rim: '#ffe08a', rimAmt: 0.75, shadow: '#141844', shadowAmt: 0.5 });
  const sky = k.vg(0, 600, ['#070b2a', '#151d5c', '#2c2a74']);
  k.box(-20, -20, W + 40, 640, sky.col, { fill: sky.fill, angle: 0.05, len: 30, edge: false, wob: 0 });
  stars(k, 220, W, H, 460, 77);
  aurora(ctx, 5.5, -40, W + 40, 120, 0.7);
  const star = [650, 346];
  addLight(ctx, star[0], star[1], 720, '#ffd27a', 0.5);
  rays(ctx, star[0], star[1], 22, 700, '#ffe9b0', 0.28, 11);
  [[60, 640, 120, 100, '#6a4a6a', '#a8323a'], [200, 626, 100, 86, '#5a4a7a', '#2f5f9a'], [960, 640, 110, 96, '#5f4a74', '#7a2f6a'], [1100, 626, 120, 100, '#5a5080', '#2f7a6a']]
    .forEach(([x, y, w, h, wc, rc]) => house(k, x, y, w, h, wc, rc, 1));
  ground(k, 650, 20, 5, '#c9cde8', '#e8ebf8', H + 60);
  tree(k, 640, 735, 366, { lit: 1, t: 2 }); treeLights(k, 640, 735, 366, 1, 2);
  golem(k, 1000, 985, 1.7, { t: 2, mood: 'happy', face: -1, crown: 0, crownGlow: 0, scarf: 1, armR: 2.52, armL: 0.25 });
  addLight(ctx, star[0], star[1], 160, '#fff6d0', 0.9);
  k.seed('grande'); k.star(star[0], star[1] + 4, 42, '#ffd75e', { tex: 0.5 });
  for (let i = 0; i < 3; i++) shard(k, star[0] - 24 + i * 24, star[1] + 6 - (i === 1 ? 10 : 0), 0.8, 1.2, -0.3 + i * 0.3);
  // la foule de dos, éclairée par l'Étoile
  yeti(k, 150, 760, 0.8, { t: 2, mood: 'calm', raise: 0.7 });
  snowman(k, 290, 740, 0.62, { t: 2, id: 'gb', hat: true, mood: 'happy', wave: true });
  mamie(k, 400, 752, 0.95, { t: 2, face: 1, happy: true, wave: true });
  penguin(k, 860, 748, 0.8, { t: 2, id: 'p1', body: '#3b3f6e', scarf: 1, scarfCol: PAL.teal, stripeCol: '#ffffff', face: -1, look: [-0.6, -1], phase: 1 });
  flocon(k, 520, 762, 1.05, { t: 2, scarf: 1, shards: 0, face: 1, look: [0.6, -1.2], open: 5, flapL: 1.4, flapR: 1.6, blush: 0.8 });
  snowfall(ctx, 3, 90, 20, 21, 8, 2.4, 0.8);
});
