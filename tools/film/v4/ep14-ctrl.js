(() => { const c = window.chrono, s = c.s;
  const PLAN = [[['tri','poisson','rail'],['tri','sapin','rail'],['phoque','morse','rail'],['sapin','phoque','boat']],
                [['tri','etoile','air'],['etoile','cadeau','rail'],['tri','cadeau','boat'],['poisson','morse','boat']],
                [['tri','aurore','air'],['poisson','aurore','boat'],['tri','cadeau','boat'],['tri','etoile','boat']]];
  let bilanT = 0;
  setInterval(() => {
    if (s.phase === 'play') { for (let r = 0; r <= s.round; r++) for (const [a, b, t] of PLAN[r]) if (s.depot[t] > 0) c.open(a, b, t); bilanT = 0; }
    if (s.phase === 'bilan') { bilanT += 0.3; if (bilanT > 2.0) { bilanT = -99; c.card(1); } }
  }, 300);
})();
