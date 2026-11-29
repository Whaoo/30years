/* intro.js — Film d'ouverture (1er décembre) : « La nuit où l'Étoile tomba » — v0 (1 min 30).
   Remplace le découpage de scenes.js quand film.html est ouvert avec ?film=intro.
   Le découpage suit la grille de la bande-son (music.js) : mêmes temps forts aux mêmes secondes.
   Les décors sont peints une fois (calques en cache) ; personnages, lumière, souffle, éclats et neige
   sont animés à chaque image. */
'use strict';
(() => {
  const OLD = Object.fromEntries(SHOTS.map(s => [s.id, s]));
  SHOTS.length = 0; CAPS.length = 0; PARTS.length = 0;
  DUR = 90;
  PARTS.push({ id: 'intro', from: 0, to: 90, title: 'Film d’ouverture · La nuit où l’Étoile tomba (v0)' });

  /* ---------- 1. titre et carte (repris) ---------- */
  shot('titre', 0, 8, OLD.titre.draw);
  cap(8.6, 13.8, 'Chaque année, le 30 novembre au soir, tout le Royaume du Pôle se retrouvait au village…');
  cap(14.1, 19.6, '…pour hisser la Grande Étoile tout en haut du grand sapin.');
  shot('carte', 8, 20, OLD.carte.draw, 'paper', 1.2);

  /* ---------- 2. on hisse l'Étoile ---------- */
  cap(20.6, 26.2, 'Chaque jour de décembre, l’Étoile se remplirait de lueurs…');
  cap(26.6, 32.4, '…et le soir du 24, elle illuminerait Noël.');
  const TREE = { x: 640, y: 590, h: 400 }, TOP = treeGeom(TREE.x, TREE.y, TREE.h).star;
  function bigStar(k, x, y, r, glow, t, cracked) {
    if (glow > 0) { addLight(k.ctx, x, y, r * 7, '#ffe8a0', 0.45 * glow); addLight(k.ctx, x, y, r * 2.2, '#fff6d0', 0.6 * glow); }
    k.boil('etoile', t, 6); k.star(x, y, r, '#ffd75e', { tex: 0.6 });
    if (cracked) [[[-6, -r * 0.9], [3, -r * 0.2], [-3, r * 0.25], [8, r * 0.7]], [[-r * 0.7, 6], [-5, 3], [6, -4], [r * 0.75, -8]]]
      .forEach(c => k.line(c.map(([a, b]) => [x + a, y + b]), '#7a4a10', 2.2, { smooth: false, dash: false }));
  }
  shot('hisser', 20, 33, (ctx, k, lt, u, t) => {
    camera(ctx, 640, lerp(400, 345, EASE.io(seg01(lt, 0, 7))), lerp(1.0, 1.08, EASE.io(seg01(lt, 0, 7))));
    put(ctx, bgVillage(false, true));
    const up = EASE.io(seg01(lt, 0.6, 5.0)), sy = lerp(560, TOP[1], up), sx = TOP[0] + Math.sin(lt * 3) * 6 * (1 - up);
    // la corde : de la poulie au sommet jusqu'aux pingouins qui tirent
    const pull = up * 46;
    k.seed('corde'); k.line([[TOP[0] + 4, TOP[1] - 26], [sx, sy - 28]], '#8a6a4a', 2, { passes: 1, dash: false });
    k.line([[TOP[0] + 6, TOP[1] - 26], [760, 380], [900 + pull, 600]], '#8a6a4a', 2.4, { passes: 1, dash: false });
    k.dot(TOP[0] + 4, TOP[1] - 28, 6, '#6b4b2a', { tex: 0 });
    bigStar(k, sx, sy, 34, 0.5 + 0.5 * up, t, false);
    if (lt > 5 && lt < 6.4) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, d = (lt - 5) * 70; k.sparkle(TOP[0] + Math.cos(a) * d, TOP[1] + Math.sin(a) * d, 6, '#fff6c8', 1 - (lt - 5) / 1.4); }
    [[880, 650, 0.62, '#2c3358', PAL.red], [940, 660, 0.66, '#3b3f6e', PAL.teal], [1000, 656, 0.6, '#2c3358', PAL.purple]].forEach(([x, y, s, b, sc], i) =>
      penguin(k, x + pull * (1 - i * 0.2), y, s, { t, id: 'tir' + i, body: b, scarf: 1, scarfCol: sc, stripeCol: '#ffffff', face: -1, tilt: 0.18, flapL: 0.9, flapR: 1.1, look: [-0.5, -1], phase: i }));
    // Mamie et Flocon, puis l'heure d'aller au lit
    const home = EASE.io(seg01(lt, 8.6, 12.8));
    mamie(k, lerp(400, 140, home), 662, 0.8, { t, face: home > 0 ? -1 : 1, knit: lt < 8 ? 1 : null, walking: home > 0 && home < 1, walk: t * 8, armR: lt > 7.2 && lt < 8.6 ? 1.2 : 0 });
    flocon(k, lerp(300 + (lt < 5.6 ? 0 : 20), 60, home), 672, 0.72, { t, face: home > 0 ? -1 : 1, jump: lt > 5 && lt < 7.5 ? Math.abs(Math.sin((lt - 5) * 9)) * 18 : 0, flapL: lt > 5 && lt < 7.5 ? 1.3 : 0.1, flapR: lt > 5 && lt < 7.5 ? 1.3 : 0.1, look: lt < 5.4 ? [1, -1.2] : [-0.6, -0.8], walking: home > 0 && home < 1, walk: t * 10, lid: lt > 9 ? 0.45 : 0 });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    snowfall(ctx, t, 50, 24, 31, 10, 2.2, 0.7);
  }, 'paper', 1.2);

  /* ---------- 3. la fenêtre, le Golem, l'Étoile qui se brise (plan continu de 20 s) ---------- */
  cap(33.6, 38.6, 'Cette nuit-là, Flocon aurait dû dormir…');
  cap(39.0, 44.6, 'Mais quelqu’un d’autre regardait l’Étoile. Quelqu’un de très grand.');
  cap(45.6, 52.6, 'Un souffle de givre… et l’Étoile se brisa en trois éclats.');
  const STAR = [585, 147], WINC = [200, 560];
  const WIN = Kit(null || document.createElement('canvas').getContext('2d'), hashStr('fenetre')).ellipse(WINC[0], WINC[1], 120, 120, 40, 0.01);
  const nightStyle = () => Object.assign(STYLE, { light: -Math.PI / 2 - 0.1, rim: '#ffe6a8', rimAmt: 0.55, shadow: '#10153f', shadowAmt: 0.5 });
  const L0 = () => cached('nuit-ciel', W, H, (k) => { nightStyle(); const sky = k.vg(0, 560, ['#05091f', '#0f1650', '#262c78', '#3a3484']); k.box(-20, -20, W + 40, 600, sky.col, { fill: sky.fill, angle: 0.05, len: 30, edge: false, wob: 0 }); stars(k, 260, W, H, 420, 41); });
  const L1 = () => cached('nuit-loin', W, H, (k, x) => {
    nightStyle(); k.ridge(500, 120, 0.004, '#1c2266', 3, {}); haze(x, '#2a2f7a', 0.25, 300, 560, 0.1);
    for (let i = 0; i < 9; i++) { const hx = 380 + i * 95 + (i > 2 ? 260 : 0), hy = 470 + (i % 3) * 6; if (hx > 1240) break; house(k, hx, hy, 34, 26, '#3a3d78', i % 2 ? '#4a2f6a' : '#2f4a7a', 0.8); }
  });
  const L2 = () => cached('nuit-village', W, H, (k) => {
    nightStyle();
    const hill = [[720, 760], [790, 600], [900, 580], [1010, 590], [1150, 578], [1300, 600], [1320, 760]];
    k.shape(hill, '#1a1f5c', { angle: -1.1 });
    k.shape([[790, 602], [900, 582], [1010, 592], [1150, 580], [1300, 602], [1300, 622], [1150, 600], [1010, 612], [900, 602], [800, 622]], '#c9d3f0', { fill: '#dfe6f8', tex: 0.6 });
    [[40, 610, 130, 110, '#3c3f7e', '#7a2f4a'], [180, 596, 110, 96, '#40457f', '#2f4f8a'], [840, 612, 120, 100, '#463f7a', '#6a2f6a'], [960, 600, 110, 90, '#3c4380', '#2f6a6a']]
      .forEach(([hx, hy, w, h, wc, rc]) => house(k, hx, hy, w, h, wc, rc, 1));
    tree(k, 585, 640, 470, { lit: 0, noStar: true });
  }, 1.4);
  const L3 = () => cached('nuit-mur', W, H, (k) => {
    nightStyle();
    const wall = [[-40, 380], [150, 350], [380, 390], [430, 760], [-40, 760]];
    k.shape(wall, '#3a2d5c', { angle: -1.3, shadeAmt: 0.6 });
    k.clip(wall, false, () => { for (let i = 0; i < 9; i++) k.line(k.seg(-40, 400 + i * 42, 440, 410 + i * 42, 6), '#241c42', 2.2, { alpha: 0.6 }); });
    k.shape([[-40, 382], [150, 344], [384, 388], [392, 410], [150, 372], [-40, 404]], '#cfd8f2', { fill: '#e6ecfa', tex: 0.6 });
    for (let i = 0; i < 9; i++) { const ix = 10 + i * 42 + k.R(-6, 6), l = k.R(18, 46); k.shape([[ix - 6, 384], [ix + 6, 384], [ix, 384 + l]], '#cfeaf8', { fill: '#e8f6ff', smooth: false, tex: 0.4 }); }
    k.ctx.save(); k.trace(WIN, true); k.ctx.globalCompositeOperation = 'destination-out'; k.ctx.fill(); k.ctx.restore();   // le trou de la fenêtre
  }, 2);
  const L4 = () => cached('nuit-cadre', W, H, (k) => {
    k.line(WIN, '#6b3f22', 12, { close: true, dash: false, passes: 2 });
    k.line([[80, 560], [320, 560]], '#6b3f22', 7, { dash: false }); k.line([[200, 440], [200, 680]], '#6b3f22', 7, { dash: false });
  }, 2);

  shot('fenetre', 33, 53, (ctx, k, lt, u, t) => {
    nightStyle();
    // caméra : de la fenêtre au plan large, vers le Golem, vers l'Étoile, puis tremblement
    const keys = [[0, 413, 488, 1.55], [3.8, 640, 360, 1.0], [6, 640, 360, 1.0], [10.5, 800, 420, 1.12], [12, 760, 360, 1.05], [14.2, 620, 300, 1.08], [16.5, 640, 360, 1.0], [20, 640, 360, 1.0]];
    let i = 0; while (i < keys.length - 2 && lt > keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1], e = EASE.io(seg01(lt, a[0], b[0]));
    const sh = lt > 14.5 && lt < 16 ? (noise1(t * 40) - 0.5) * 14 * (1 - seg01(lt, 14.5, 16)) : 0;
    // la caméra reste dans le décor peint (1280×720)
    const z = lerp(a[3], b[3], e), hx = W / 2 / z, hy = H / 2 / z;
    camera(ctx, clamp(lerp(a[1], b[1], e) + sh, hx, W - hx), clamp(lerp(a[2], b[2], e) + sh * 0.6, hy, H - hy), z);
    put(ctx, L0()); aurora(ctx, t, -40, W + 40, 150, 0.9); put(ctx, L1());
    // le Golem se lève derrière la colline, puis replonge après l'accident
    const rise = EASE.out(seg01(lt, 5.0, 8.5)) - EASE.in(seg01(lt, 16.8, 19.5));
    const gy = lerp(960, 790, rise), shocked = lt > 14.6;
    if (rise > 0.02) golem(k, 1060, gy, 0.82, { t, mood: shocked ? 'sad' : 'soft', face: -1, crown: 3, crownGlow: 0.9, armL: 0.2, armR: 0.2, closed: lt > 9.4 && lt < 9.6 });
    put(ctx, L2());
    if (rise > 0.6) for (const [hx, hy] of [[975, 586], [1150, 578]]) { k.seed('main' + hx); k.shape(k.ellipse(hx, hy + (1 - rise) * 60, 34, 24, 16, 0.12), '#a9c0ec', { angle: -0.5 }); }
    // guirlandes : allumées doucement, puis qui baissent après le choc
    treeLights(k, 585, 640, 470, lt < 14.6 ? 0.55 : 0.55 - 0.35 * seg01(lt, 14.6, 17), t);
    // l'Étoile
    if (lt < 14.6) bigStar(k, STAR[0], STAR[1], 40, 0.8 + 0.2 * Math.sin(t * 2), t, lt > 14.1);
    else {
      const fl = 1 - seg01(lt, 14.6, 16.5);
      if (fl > 0) { addLight(ctx, STAR[0], STAR[1], 520 * (0.5 + fl), '#ffe8a0', 0.55 * fl); rays(ctx, STAR[0], STAR[1], 18, 520, '#fff1c2', 0.35 * fl, 7); }
      k.seed('socle'); k.dot(STAR[0], STAR[1] + 24, 7, '#7a6a4a', { tex: 0 });
    }
    // le souffle : un ruban glacé qui file vers l'Étoile
    const grow = seg01(lt, 12.2, 14.4), fade = 1 - seg01(lt, 15, 17);
    if (grow > 0 && fade > 0) {
      const pts = [], n = Math.max(2, Math.round(24 * grow));
      for (let j = 0; j <= n; j++) { const uu = j / 24; pts.push([lerp(1010, STAR[0] + 30, uu) + Math.sin(uu * 6 + t) * 26, lerp(500, STAR[1] + 16, uu) - Math.sin(uu * Math.PI) * 150]); }
      k.boil('souffle', t, 8); ctx.save(); ctx.globalAlpha = fade;
      k.line(pts, '#bfeefc', 34, { alpha: 0.12, passes: 2, dash: false }); k.line(pts, '#dff7ff', 14, { alpha: 0.22, passes: 2 }); k.line(pts, '#ffffff', 4, { alpha: 0.4, passes: 1 });
      ctx.restore();
    }
    // les trois éclats s'envolent
    [[14.6, -2.3, 520], [15.1, -1.45, 560], [15.6, -0.5, 640]].forEach(([t0, ang, d], j) => {
      const uu = seg01(lt, t0, t0 + 2.6); if (uu <= 0 || uu >= 1) return;
      const e2 = EASE.out(uu), p = [STAR[0] + Math.cos(ang) * d * e2, STAR[1] + Math.sin(ang) * d * e2 * 0.6 + uu * uu * 80];
      for (let q = 1; q <= 8; q++) { const e3 = EASE.out(Math.max(0, uu - q * 0.03)); addLight(ctx, STAR[0] + Math.cos(ang) * d * e3, STAR[1] + Math.sin(ang) * d * e3 * 0.6, 20 - q * 2, '#bff4ff', 0.3); }
      k.boil('ec' + j, t, 10); shard(k, p[0], p[1], 1.5, 1.3, t * 5 + j);
    });
    // premier plan : le mur, la fenêtre chaude et Flocon
    addLight(ctx, WINC[0], WINC[1], 240, '#ffb054', 0.45);
    ctx.save(); k.trace(WIN, true); ctx.clip();
    ctx.fillStyle = '#ffcf7a'; ctx.fillRect(60, 420, 300, 300);
    const surprised = lt > 14.5 && lt < 17.5;
    flocon(k, 205, 720 - (surprised ? Math.abs(Math.sin((lt - 14.5) * 7)) * 14 : 0), 1.25, {
      t, hat: nightcap, blush: 0.7,
      look: lt < 5 ? [-0.3, 0.4] : lt < 12 ? [1, -0.4] : lt < 15 ? [0.6, -1.2] : [-0.2, -1.3],
      lid: lt < 4.2 ? 0.55 : 0, open: surprised ? 7 : lt > 5.5 && lt < 9 ? 3 : 0, flapR: surprised ? 1.6 : lt > 6 ? 0.9 : 0.2
    });
    ctx.restore();
    put(ctx, L3()); put(ctx, L4());
    addLight(ctx, WINC[0], WINC[1], 210, '#ffb054', 0.22);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    snowfall(ctx, t, 110, 30, 3, 10, 2.4, 0.8);
  }, 'paper', 1.0);

  /* ---------- 4. où sont tombés les éclats (repris) ---------- */
  cap(53.8, 58.6, 'Le vent les emporta : vers les Monts, aux portes du village, jusqu’à l’Archipel.');
  cap(58.9, 63.6, 'Et là où ils tombèrent, tout se détraqua.');
  shot('triptyque', 53, 64, OLD.triptyque.draw, 'paper', 1.0);

  /* ---------- 5. au matin : la lettre du Maire ---------- */
  cap(64.6, 68.4, 'Au matin, l’Étoile était éteinte. Et une lettre du Maire arriva.');
  shot('lettre', 64, 72, (ctx, k, lt, u, t) => {
    camera(ctx, 700, 380, 1);
    put(ctx, bgIgloo(true));
    const fall = seg01(lt, 0.2, 3.4);
    mamie(k, 560, 586, 1.0, { t, face: 1, knit: null });
    flocon(k, 690, 640, 0.95, { t, face: -1, look: lt < 3.4 ? [0.6, -1] : [1, 0.6] });
    k.boil('env', t);
    if (fall < 1) envelope(k, lerp(1000, 760, fall) + Math.sin(fall * 9) * 60, lerp(-60, 610, EASE.out(fall)), 0.6, Math.sin(fall * 8) * 0.5);
    else envelope(k, 760, 610, 0.6, 0.1);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const la = clamp(seg01(lt, 3.8, 4.4));
    if (la > 0) {
      ctx.globalAlpha = la * 0.45; ctx.fillStyle = '#2a1d10'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = la;
      const img = cached('lettre2', 700, 560, (kk, x) => {
        kk.shape(kk.rect(30, 30, 640, 500, 6), '#efe0bd', { fill: '#f8efd8', smooth: false, angle: 0.2, len: 24 });
        for (let i = 0; i < 9; i++) kk.line(kk.seg(80, 160 + i * 38, 620, 160 + i * 38, 6), '#c9b48a', 1, { passes: 1, alpha: 0.4 });
        x.fillStyle = '#3a2a4a'; x.textAlign = 'center';
        x.font = `400 40px ${FONT.title}`; x.fillText('Avis à tout le royaume !', 350, 120);
        x.font = `italic 400 31px ${FONT.book}`;
        ['La Grande Étoile s’est brisée en trois éclats.', 'Sans eux, elle ne brillera pas le 24.', 'On cherche quelqu’un de courageux.'].forEach((l, i) => x.fillText(l, 350, 206 + i * 46));
        x.textAlign = 'right'; x.font = `italic 600 34px ${FONT.book}`; x.fillText('— Le Maire', 600, 400);
        kk.dot(560, 466, 30, PAL.red); kk.star(560, 466, 16, '#f9c4b8', { tex: 0, edge: false });
      });
      ctx.translate(W / 2, H / 2 + (1 - la) * 40); ctx.rotate(-0.03); ctx.drawImage(img, -350, -290, 700, 560); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
    }
  }, 'paper', 1.0);

  /* ---------- 6. l'écharpe (gros plan) ---------- */
  cap(72.8, 76.8, 'Prends cette écharpe. Pingouin qui glisse n’amasse pas de bleus !', 'Mamie Banquise');
  const warmStyle = () => Object.assign(STYLE, { light: Math.PI + 0.25, rim: '#ffb86a', rimAmt: 0.7, shadow: '#3a2a5a', shadowAmt: 0.5 });
  const ECH = () => cached('echarpe-fond', W, H, (k, ctx) => {
    warmStyle();
    const m = MOCKS.find(x => x.id === 'echarpe');
    // on peint la planche sans les personnages (ils sont animés à part)
    HIDE_CAST = true; try { m.draw(ctx, k); } finally { HIDE_CAST = false; }
  });
  shot('echarpe', 72, 77, (ctx, k, lt, u, t) => {
    warmStyle();
    camera(ctx, lerp(640, 660, u), lerp(360, 350, u), lerp(1.0, 1.05, u));
    put(ctx, ECH());
    const wrap = EASE.io(seg01(lt, 0.2, 2.4));
    mamie(k, 830, 860, 3.5, { t, face: -1, happy: true, armR: 0.6 + 0.6 * Math.sin(wrap * Math.PI) });
    flocon(k, 520, 845, 3.15, { t, face: 1, scarf: wrap, wind: 0.12, look: lt < 2.6 ? [1, -1.1] : [0.6, -0.6], open: lt > 2.6 ? 5 : 2, blush: 0.6 + 0.3 * wrap, flapL: lt > 2.8 ? 1.0 : 0.5, flapR: 0.2 });
    addLight(ctx, 88, 520, 640, '#ff9a40', 0.18 + 0.05 * Math.sin(t * 9) * Math.sin(t * 3.3));
  }, 'fade', 0.5);

  /* ---------- 7. le départ, à l'aube ---------- */
  cap(77.2, 79.8, 'Et Flocon partit, l’écharpe au vent.');
  const dawnStyle = () => Object.assign(STYLE, { light: -0.28, rim: '#ffd9a8', rimAmt: 0.6, shadow: '#3b2f6e', shadowAmt: 0.45 });
  const MONTS = () => cached('monts-fond', W, H, (k, ctx) => {
    dawnStyle();
    const m = MOCKS.find(x => x.id === 'monts');
    HIDE_CAST = true; try { m.draw(ctx, k); } finally { HIDE_CAST = false; }
  });
  shot('depart', 77, 80, (ctx, k, lt, u, t) => {
    dawnStyle();
    camera(ctx, lerp(620, 660, u), 360, 1.02);
    put(ctx, MONTS());
    const fx = lerp(600, 720, u);
    flocon(k, fx, 590 - (fx - 660) * 0.02, 0.62, { t, scarf: 1, wind: 0.75, walking: true, walk: t * 9, look: [1, -0.3], shadow: false });
  }, 'fade', 0.6);

  /* ---------- 8. le chemin des 24 jours ---------- */
  cap(80.4, 85.6, 'Vingt-quatre jours. Trois éclats. Une Étoile à rallumer.');
  shot('chemin', 80, 90, (ctx, k, lt, u, t) => {
    camera(ctx, 640, 360, 1);
    put(ctx, bgMap());
    ['igloo', 'monts', 'village', 'archipel', 'fort'].forEach(n => drawIcon(ctx, n, P[n], 0.82));
    const path = mapPath(), pr = EASE.io(seg01(lt, 0.3, 5.8)), n = Math.floor(pr * (path.length - 1));
    if (n > 1) { ctx.save(); ctx.setLineDash([3, 11]); ctx.lineCap = 'round'; ctx.strokeStyle = PAL.red; ctx.lineWidth = 5; ctx.beginPath(); path.slice(0, n + 1).forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); ctx.restore(); }
    [['monts', '4 déc.', 2.0], ['village', '9 déc.', 3.3], ['archipel', '16 déc.', 4.6], ['fort', '22 déc.', 5.9]].forEach(([pl, txt, d], i) => {
      const a = EASE.pop(seg01(lt, d, d + 0.6)); if (a <= 0) return;
      const img = cached('tampon2-' + i, 150, 80, (kk, x) => { kk.shape(kk.ellipse(75, 40, 62, 28, 26, 0.04), PAL.red, { fill: '#f7e4dc', tex: 0.5 }); kk.line(kk.ellipse(75, 40, 56, 23, 26, 0.03), PAL.red, 2, { close: true, passes: 1 }); x.font = `700 22px ${FONT.sans}`; x.fillStyle = PAL.red; x.textAlign = 'center'; x.fillText(txt, 75, 48); });
      ctx.save(); ctx.translate(P[pl][0] + 70, P[pl][1] - 70); ctx.rotate(-0.15); ctx.scale(a, a); ctx.drawImage(img, -75, -40, 150, 80); ctx.restore();
    });
    const fu = EASE.io(seg01(lt, 0.3, 2.0)), fp = path[Math.min(path.length - 1, Math.floor(fu * 24))];
    flocon(k, fp[0], fp[1] + 14, 0.34, { t, scarf: 1, walking: fu < 1, walk: t * 12, face: 1, shadow: false });
    // l'Étoile éteinte au-dessus du village, qui attend ses lueurs
    addLight(ctx, P.village[0], P.village[1] - 150, 60, '#ffe8a0', 0.25 + 0.1 * Math.sin(t * 2));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    titleCard(ctx, 'Aujourd’hui · 1er décembre', 'L’entraînement de Mamie', 'Bataille de boules de neige · à toi de jouer !', cardAlpha(lt, 6.2, 10.2));
  }, 'paper', 1.0);

  window.renderAt = renderAt; window.DUR = DUR;
})();
