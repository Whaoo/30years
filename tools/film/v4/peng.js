  const PG = (() => { const P = (d) => new Path2D(d); return { flipL: P('M20 52C8 60 8 78 17 86C23 80 25 66 25 55Z'), flipR: P('M80 52C92 60 92 78 83 86C77 80 75 66 75 55Z'), body: P('M50 8C28 8 18 28 18 54C18 82 28 100 50 100C72 100 82 82 82 54C82 28 72 8 50 8Z'),
    beak: P('M42 36Q50 31 58 36Q56 46 50 47Q44 46 42 36Z'), scarf: P('M26 50Q50 62 74 50L75 59Q50 71 25 59Z'), tail: P('M61 60L70 58L73 78L63 76Z'), beanie: P('M29 18C29 -2 71 -2 71 18Z') }; })();
  // o : { x, y (pieds), s (taille), scarf, hat, eyes ('open'|'happy'|'wide'|'closed'), look (-1..1), wave (0..1), flip, shawl, glasses, bun, blink }
  function drawPenguin(c, o) {
    const s = o.s / 124; c.save(); c.translate(o.x, o.y); c.scale(o.flip ? -s : s, s); c.translate(-50, -104);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(50, 104, 30, 4.5, 0, 0, 6.283); c.fill();
    c.fillStyle = '#161c36'; c.fill(PG.flipL); c.save(); c.translate(78, 56); c.rotate(-(o.wave || 0) * 1.1); c.translate(-78, -56); c.fill(PG.flipR); c.restore();
    c.fillStyle = '#1d2542'; c.fill(PG.body); c.fillStyle = '#f4f7fb'; c.beginPath(); c.ellipse(50, 72, 23, 27, 0, 0, 6.283); c.fill();
    c.fillStyle = 'rgba(255,143,168,.55)'; for (const x of [28, 72]) { c.beginPath(); c.arc(x, 38, 4.5, 0, 6.283); c.fill(); }
    c.fillStyle = '#ff9f43'; for (const x of [37, 63]) { c.beginPath(); c.ellipse(x, 101, 10, 4.5, 0, 0, 6.283); c.fill(); }
    if (o.shawl) { c.fillStyle = o.shawl; c.beginPath(); c.moveTo(18, 50); c.quadraticCurveTo(50, 76, 82, 50); c.lineTo(86, 70); c.quadraticCurveTo(50, 98, 14, 70); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1.2; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(22 + k * 14, 60 + Math.abs(k - 2) * -3); c.lineTo(24 + k * 14, 82 - Math.abs(k - 2) * 4); c.stroke(); } }
    const lx = (o.look || 0) * 2.2, e = o.eyes || 'open';
    if (e === 'happy' || e === 'closed') { c.strokeStyle = '#111'; c.lineWidth = 2.6; c.lineCap = 'round'; for (const x of [40, 60]) { c.beginPath(); if (e === 'happy') { c.moveTo(x - 6, 30); c.quadraticCurveTo(x, 22, x + 6, 30); } else { c.moveTo(x - 6, 28); c.quadraticCurveTo(x, 32, x + 6, 28); } c.stroke(); } }
    else { const r = e === 'wide' ? 7.6 : 6.5, pr = e === 'wide' ? 2.4 : 3, b = o.blink ? 0.12 : 1; for (const x of [40, 60]) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, 28, r, r * b, 0, 0, 6.283); c.fill(); if (b > 0.5) { c.fillStyle = '#111'; c.beginPath(); c.arc(x + lx + (x === 40 ? 1.5 : -1.5) * (e === 'wide' ? 0 : 1), 29, pr, 0, 6.283); c.fill(); } } }
    if (o.glasses) { c.strokeStyle = '#d8b04a'; c.lineWidth = 1.8; for (const x of [40, 60]) { c.beginPath(); c.arc(x, 28, 8.5, 0, 6.283); c.stroke(); } c.beginPath(); c.moveTo(48.5, 28); c.lineTo(51.5, 28); c.stroke(); }
    c.fillStyle = '#ff9f43'; c.fill(PG.beak);
    if (o.scarf) { c.fillStyle = o.scarf; c.fill(PG.scarf); c.fill(PG.tail); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(26, 54); c.quadraticCurveTo(50, 66, 74, 54); c.stroke(); c.fillStyle = 'rgba(109,47,168,.85)'; c.fillRect(62.5, 64, 9, 3); c.fillRect(63.2, 71, 9, 3); }
    if (o.hat) { c.fillStyle = o.hat; c.fill(PG.beanie); c.fillStyle = 'rgba(243,239,230,.95)'; c.beginPath(); c.roundRect(27, 15, 46, 8, 4); c.fill(); c.beginPath(); c.arc(50, -1, 5.5, 0, 6.283); c.fill(); }
    if (o.bun) { c.fillStyle = '#e9e6ee'; c.beginPath(); c.arc(50, 9, 9, 0, 6.283); c.fill(); }
    c.restore();
  }
  const FLOCON = { scarf: '#f2c230', hat: '#2f7f86' }, MAMIE = { shawl: '#2aa39b', glasses: true, bun: true };
