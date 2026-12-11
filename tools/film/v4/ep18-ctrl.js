(() => { const F = window.flocon, s = F.s; const cv = document.querySelector('.game-modal canvas') || document.querySelector('canvas');
  const at = (x, y) => { const r = cv.getBoundingClientRect(); return { clientX: r.left + x * r.width / 960, clientY: r.top + y * r.height / 540, pointerId: 1, bubbles: true, isPrimary: true, button: 0 }; };
  const click = (x, y) => { cv.dispatchEvent(new PointerEvent('pointerdown', at(x, y))); cv.dispatchEvent(new PointerEvent('pointerup', at(x, y))); };
  let k = 0;
  setInterval(() => {
    k++;
    if (s.phase === 'ready') { click(480, 270); return; }
    if (s.phase !== 'play' && s.phase !== 'clear') return;
    const p = s.player; const alive = s.monsters.filter((m) => !m.dead);
    const minis = alive.filter((m) => m !== s.boss); const b = s.boss && !s.boss.dead ? s.boss : alive[0];
    s.keys.clear(); if (!b) return;
    const near = minis.find((m) => Math.hypot(m.x - p.x, m.y - p.y) < 90);
    if (near && p.caneCd <= 0) { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ', bubbles: true })); }
    const ang = Math.atan2(p.y - b.y, p.x - b.x) + 0.5, R = 250;
    const tx = b.x + Math.cos(ang) * R, ty = b.y + Math.sin(ang) * R * 0.75;
    if (tx > p.x + 12) s.keys.add('ArrowRight'); if (tx < p.x - 12) s.keys.add('ArrowLeft');
    if (ty > p.y + 12) s.keys.add('ArrowDown'); if (ty < p.y - 12) s.keys.add('ArrowUp');
    const tgt = (k % 3 === 0 && minis.length) ? minis[0] : b;
    if (p.fireCd <= 0) click(tgt.x - s.cam.x, tgt.y - s.cam.y - 10);
  }, 120);
})();
