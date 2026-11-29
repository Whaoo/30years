/* ============================================================================
   music.js — Bande originale de « La Grande Quête de Flocon » (245 s)
   ----------------------------------------------------------------------------
   Musique et bruitages synthétisés entièrement dans le navigateur avec la Web
   Audio API (OfflineAudioContext), sans fichier ni bibliothèque externe.
   Tout est original : le thème principal (valse à 3/4 en ré majeur) a été
   composé pour le film, puis décliné en variations (tendre, espiègle, solitaire,
   marche, festive). Aucune citation de chant de Noël ni de musique existante.

   Utilisation :
     FilmMusic.render().then(buffer => …)   // AudioBuffer stéréo 48 kHz, 245 s pile
   Le rendu est déterministe, au bit près : tout l'aléa vient de générateurs à graine fixe, et le mixage
   passe par des arbres où aucun nœud n'additionne plus de deux sources (voir voiceTree), car Chromium
   additionne les entrées d'un nœud dans un ordre non garanti.
   Niveau final : RMS ≈ −17 dBFS sur toute la pièce, crête ≤ −1 dBFS (FilmMusic.lastInfo après un rendu).
   Rendu : une vingtaine de secondes dans Chromium (les nœuds sont créés au fil du rendu).

   Découpage en cinq vidéos : [0,90] [90,114] [114,138] [138,170] [170,245].
   Chaque coupure tombe sur une cadence éteinte ~0,3 s avant la frontière, et
   chaque partie commence par sa propre petite introduction.

   Organisation du fichier :
     1. outils (aléa, hauteurs, accords, horloges)
     2. synthèse des échantillons (boîte à musique, célesta, pizz, cloches…)
     3. instruments joués en direct (nappe, flûte) et placement des notes
     4. la partition, section par section
     5. les bruitages
     6. chaîne de sortie, rendu, niveau final
   ========================================================================== */
(function () {
  'use strict';

  const DUR = 245;
  const SR = 48000;
  const PARTS = [90, 114, 138, 170];      // coupures entre les vidéos
  const MASTER = 0.8;                     // gain avant compresseur (le niveau final est recalé après le rendu)
  const TARGET_RMS_DB = -17;              // niveau moyen visé sur toute la pièce
  const CEIL_DB = -1.1;                   // plafond de crête (un peu sous −1 dBFS par sécurité)

  // état du rendu en cours (réinitialisé à chaque appel de render)
  let ctx = null, rnd = null, BUS = null, CACHE = null, NOISE = null, FLUTE_WAVE = null;
  let DRY = null, REV = null, OPTS = {};

  /* =========================================================================
     1. OUTILS
     ========================================================================= */

  // générateur pseudo-aléatoire à graine (mulberry32)
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // graine dérivée d'une chaîne : chaque échantillon a son propre aléa, indépendant de l'ordre de création
  function rngFor(key) {
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
    return mulberry32(h >>> 0);
  }

  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  // accords : « D », « Bm », « Em7 », « D/F# », « Em7b5 », « Asus4 »…
  const PCN = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const QUAL = {
    '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11],
    dim: [0, 3, 6], dim7: [0, 3, 6, 9], m7b5: [0, 3, 6, 10], sus4: [0, 5, 7], sus2: [0, 2, 7],
    add9: [0, 4, 7, 2], madd9: [0, 3, 7, 2], aug: [0, 4, 8], '6': [0, 4, 7, 9], m6: [0, 3, 7, 9],
    maj9: [0, 4, 7, 11, 2]
  };
  function pcOf(s) { return (PCN[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0) + 12) % 12; }
  function parseChord(name) {
    const m = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(name);
    if (!m || !QUAL.hasOwnProperty(m[2])) throw new Error('Accord inconnu : ' + name);
    const root = pcOf(m[1]);
    return { pcs: QUAL[m[2]].map(i => (root + i) % 12), bass: m[3] ? pcOf(m[3]) : root };
  }
  const within = (pc, lo) => lo + ((((pc - lo) % 12) + 12) % 12);
  // notes de l'accord en position serrée dans l'octave [lo, lo+12)
  function voice(name, lo) { return parseChord(name).pcs.map(pc => within(pc, lo)).sort((a, b) => a - b); }
  // basse de l'accord dans l'octave [lo, lo+12)
  function bassOf(name, lo) { return within(parseChord(name).bass, lo); }
  function pcsOf(name) { return parseChord(name).pcs; }
  // une mesure = un accord, ou une liste [[temps, accord], …] quand l'accord change dans la mesure
  const partsOf = c => (Array.isArray(c) ? c : [[0, c]]);
  function chordAt(c, beat) {
    let n = partsOf(c)[0][1];
    for (const [b, nm] of partsOf(c)) if (beat >= b - 1e-6) n = nm;
    return n;
  }

  // horloges : temps musical → secondes
  function clock(t0, bpm) { const spb = 60 / bpm; return b => t0 + b * spb; }
  // mesures de durées variables (pour le ritardando final)
  function barClock(t0, bpb, bars) {
    const starts = [t0];
    for (const d of bars) starts.push(starts[starts.length - 1] + d);
    return b => {
      const k = Math.min(bars.length - 1, Math.max(0, Math.floor(b / bpb)));
      return starts[k] + (b - k * bpb) / bpb * bars[k];
    };
  }
  const ABS = s => s;   // horloge identité : la liste est déjà en secondes

  // le thème en ré mineur (fa# → fa, si → si♭ ; le do# reste sensible)
  function minorD(list) {
    return list.map(e => { const pc = e[1] % 12; return [e[0], (pc === 6 || pc === 11) ? e[1] - 1 : e[1], e[2], e[3]]; });
  }
  // interpolation linéaire par segments [[t, v], …]
  function pw(pts, t) {
    if (t <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      if (t <= pts[i][0]) { const [t0, v0] = pts[i - 1], [t1, v1] = pts[i]; return v0 + (v1 - v0) * (t - t0) / (t1 - t0); }
    }
    return pts[pts.length - 1][1];
  }

  /* =========================================================================
     2. SYNTHÈSE DES ÉCHANTILLONS (calculés une fois par hauteur, puis rejoués)
     ========================================================================= */

  function newArr(sec) { return new Float32Array(Math.max(1, Math.round(sec * SR))); }
  function toBuffer(L, R) {
    const b = ctx.createBuffer(R ? 2 : 1, L.length, SR);
    b.copyToChannel(L, 0);
    if (R) b.copyToChannel(R, 1);
    return b;
  }
  function cached(key, gen) { let b = CACHE.get(key); if (!b) { b = gen(); CACHE.set(key, b); } return b; }
  // atténue les partiels très aigus (douceur)
  const soft = f => Math.min(1, 5000 / f);

  // ajoute un partiel sinusoïdal à décroissance exponentielle (rotation de phaseur, rapide)
  function addPartial(d, f, amp, tau, ph, i0) {
    if (!(f > 0) || f > SR * 0.45 || !amp) return;
    const w = 2 * Math.PI * f / SR, cw = Math.cos(w), sw = Math.sin(w), k = Math.exp(-1 / (tau * SR));
    let x = Math.cos(ph || 0), y = Math.sin(ph || 0), a = amp;
    for (let i = i0 || 0; i < d.length && a > 1e-6; i++) {
      d[i] += a * y;
      const nx = x * cw - y * sw; y = x * sw + y * cw; x = nx;
      a *= k;
    }
  }
  // sinus dont la fréquence varie dans le temps (timbales, bulles, coups sourds)
  function addGlide(d, fFn, amp, tau, i0) {
    let ph = 0, a = amp;
    const k = Math.exp(-1 / (tau * SR));
    for (let i = i0 || 0; i < d.length && a > 1e-6; i++) {
      ph += 2 * Math.PI * fFn((i - (i0 || 0)) / SR) / SR;
      d[i] += a * Math.sin(ph);
      a *= k;
    }
  }
  function fadeEdges(d, att, rel) {
    const na = Math.round(att * SR), nr = Math.round(rel * SR), n = d.length;
    for (let i = 0; i < na && i < n; i++) d[i] *= i / na;
    for (let i = 0; i < nr && i < n; i++) d[n - 1 - i] *= i / nr;
  }
  function normalize(d, peak, d2) {
    let m = 0;
    for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
    if (d2) for (let i = 0; i < d2.length; i++) m = Math.max(m, Math.abs(d2[i]));
    if (m > 0) {
      const s = (peak || 1) / m;
      for (let i = 0; i < d.length; i++) d[i] *= s;
      if (d2) for (let i = 0; i < d2.length; i++) d2[i] *= s;
    }
    return d;
  }
  function noiseArr(sec, r) { const d = newArr(sec); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; return d; }
  // passe-bas / passe-haut du premier ordre
  function lp1(d, fc) { const a = 1 - Math.exp(-2 * Math.PI * fc / SR); let y = 0; for (let i = 0; i < d.length; i++) { y += a * (d[i] - y); d[i] = y; } return d; }
  function hp1(d, fc) { const a = 1 - Math.exp(-2 * Math.PI * fc / SR); let y = 0; for (let i = 0; i < d.length; i++) { y += a * (d[i] - y); d[i] -= y; } return d; }
  // filtre à variable d'état (TPT), fréquence modulable : fcFn(indice d'échantillon)
  function svf(d, fcFn, q, mode) {
    let ic1 = 0, ic2 = 0, a1 = 0, a2 = 0, a3 = 0;
    const k = 1 / q;
    for (let i = 0; i < d.length; i++) {
      if ((i & 31) === 0) {
        const fc = Math.max(20, Math.min(fcFn(i), SR * 0.45));
        const g = Math.tan(Math.PI * fc / SR);
        a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2;
      }
      const v0 = d[i], v3 = v0 - ic2, v1 = a1 * ic1 + a2 * v3, v2 = ic2 + a2 * ic1 + a3 * v3;
      ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2;
      d[i] = mode === 'lp' ? v2 : mode === 'hp' ? v0 - k * v1 - v2 : k * v1;
    }
    return d;
  }

  // --- boîte à musique : lame pincée, partiel aigu bref (« tink »), léger battement
  function sMbox(m) {
    return cached('mbox' + m, () => {
      const f = mtof(m), r = rngFor('mbox' + m), d = newArr(3.2);
      addPartial(d, f, 1.0, 0.62, 0);
      addPartial(d, f * 1.0026, 0.16, 0.5, r() * 6.28);
      addPartial(d, f * 2, 0.08, 0.32, r() * 6.28);
      addPartial(d, f * 6.267, 0.20 * soft(f * 6.267), 0.045, r() * 6.28);
      addPartial(d, f * 17.55, 0.06 * soft(f * 17.55), 0.012, r() * 6.28);
      fadeEdges(d, 0.0012, 0.05);
      return toBuffer(normalize(d));
    });
  }
  // --- célesta : plus rond, plus long
  function sCel(m) {
    return cached('cel' + m, () => {
      const f = mtof(m), r = rngFor('cel' + m), d = newArr(3.6);
      addPartial(d, f, 1.0, 0.85, 0);
      addPartial(d, f * 2.0, 0.20, 0.38, r() * 6.28);
      addPartial(d, f * 3.0, 0.05, 0.22, r() * 6.28);
      addPartial(d, f * 4.16, 0.05 * soft(f * 4.16), 0.09, r() * 6.28);
      addPartial(d, f * 7.3, 0.025 * soft(f * 7.3), 0.025, r() * 6.28);
      fadeEdges(d, 0.0025, 0.06);
      return toBuffer(normalize(d));
    });
  }
  // --- glockenspiel : lame libre (partiels 1 ; 2,756 ; 5,404 ; 8,933) + clic du maillet
  function sGlock(m) {
    return cached('glk' + m, () => {
      const f = mtof(m), r = rngFor('glk' + m), d = newArr(3.4);
      addPartial(d, f, 1.0, 1.1, 0);
      addPartial(d, f * 2.756, 0.30 * soft(f * 2.756), 0.30, r() * 6.28);
      addPartial(d, f * 5.404, 0.10 * soft(f * 5.404), 0.11, r() * 6.28);
      addPartial(d, f * 8.933, 0.04 * soft(f * 8.933), 0.05, r() * 6.28);
      const n = Math.round(0.002 * SR);
      for (let i = 0; i < n; i++) d[i] += (r() * 2 - 1) * 0.12 * (1 - i / n);
      fadeEdges(d, 0.0008, 0.06);
      return toBuffer(normalize(d));
    });
  }
  // --- cordes en pizzicato : harmoniques à décroissance graduée (les aigus s'éteignent d'abord)
  function sPizz(m) {
    return cached('pz' + m, () => {
      const f = mtof(m), r = rngFor('pz' + m), d = newArr(1.8);
      const t0 = Math.min(1.1, Math.max(0.25, 0.7 * Math.sqrt(196 / f)));
      const p = 0.17;   // point de pincement sur la corde
      for (let k = 1; k <= 30 && f * k < 9500; k++) {
        const amp = Math.abs(Math.sin(Math.PI * k * p)) / Math.pow(k, 1.1);
        addPartial(d, f * k * (1 + 0.00003 * k * k), amp, t0 / (1 + 0.5 * (k - 1)), r() * 6.28);
      }
      const n = Math.round(0.005 * SR);
      for (let i = 0; i < n; i++) d[i] += (r() * 2 - 1) * 0.12 * (1 - i / n);
      fadeEdges(d, 0.001, 0.08);
      return toBuffer(normalize(d));
    });
  }
  // --- basse douce (sinus + quelques harmoniques)
  function sBass(m) {
    return cached('bs' + m, () => {
      const f = mtof(m), r = rngFor('bs' + m), d = newArr(3.0);
      addPartial(d, f, 1.0, 1.3, 0);
      addPartial(d, f * 2, 0.32, 0.55, r() * 6.28);
      addPartial(d, f * 3, 0.12, 0.3, r() * 6.28);
      addPartial(d, f * 4, 0.05, 0.18, r() * 6.28);
      fadeEdges(d, 0.006, 0.08);
      return toBuffer(normalize(d));
    });
  }
  // --- timbale (et grosse frappe dramatique) : chute de hauteur + modes de membrane + bruit de frappe
  function sTimp(m, big) {
    return cached('tp' + m + (big ? 'b' : ''), () => {
      const f = mtof(m), r = rngFor('tp' + m + (big ? 'b' : '')), d = newArr(big ? 5 : 3.5);
      const tl = big ? 1.7 : 0.9, sc = big ? 1.4 : 1;
      addGlide(d, t => f * (1 + (big ? 0.12 : 0.06) * Math.exp(-t / 0.05)), 1.0, tl);
      if (big) addGlide(d, t => f * 1.012 * (1 + 0.12 * Math.exp(-t / 0.05)), 0.6, tl * 0.8);
      [[1.504, 0.45, 0.55], [1.742, 0.25, 0.4], [2.0, 0.22, 0.45], [2.245, 0.10, 0.3], [2.494, 0.08, 0.25]]
        .forEach(([k, a, tau]) => addPartial(d, f * k, a, tau * sc, r() * 6.28));
      addPartial(d, f * 0.62, 0.45, 0.07, 0);
      const nz = newArr(0.1);
      for (let i = 0; i < nz.length; i++) nz[i] = (r() * 2 - 1) * Math.exp(-i / ((big ? 0.02 : 0.012) * SR));
      lp1(nz, big ? 700 : 1500);
      for (let i = 0; i < nz.length; i++) d[i] += nz[i] * (big ? 2.2 : 1.4);
      fadeEdges(d, 0.0015, 0.1);
      return toBuffer(normalize(d));
    });
  }
  // --- battement de cœur : petit tambour grave et feutré
  function sHeart() {
    return cached('heart', () => {
      const d = newArr(0.5);
      addGlide(d, t => 62 + 40 * Math.exp(-t / 0.025), 1.0, 0.11);
      addGlide(d, t => 2 * (62 + 40 * Math.exp(-t / 0.025)), 0.35, 0.06);
      fadeEdges(d, 0.003, 0.05);
      return toBuffer(normalize(d));
    });
  }
  // --- bloc de bois (tic / tac)
  function sWood(hi) {
    return cached('wb' + hi, () => {
      const f = hi ? 1250 : 870, r = rngFor('wb' + hi), d = newArr(0.25);
      addPartial(d, f, 1.0, 0.032, 0);
      addPartial(d, f * 2.31, 0.35, 0.014, r() * 6.28);
      addPartial(d, f * 3.92, 0.12, 0.008, r() * 6.28);
      const n = Math.round(0.0015 * SR);
      for (let i = 0; i < n; i++) d[i] += (r() * 2 - 1) * 0.3 * (1 - i / n);
      fadeEdges(d, 0.0005, 0.02);
      return toBuffer(normalize(d));
    });
  }
  // --- caisse claire au balai, très feutrée (pour la marche)
  function sBrush(v) {
    return cached('br' + v, () => {
      const r = rngFor('br' + v), d = noiseArr(0.25, r);
      svf(d, () => 4200, 0.8, 'bp');
      for (let i = 0; i < d.length; i++) d[i] *= Math.exp(-i / (0.045 * SR));
      addPartial(d, 190, 0.25, 0.03, 0);
      fadeEdges(d, 0.002, 0.03);
      return toBuffer(normalize(d));
    });
  }
  // --- grelots de traîneau : une secousse = une grappe de petits tintements aigus
  function sBells(v) {
    return cached('sb' + v, () => {
      const r = rngFor('sb' + v), d = newArr(0.45);
      const nJ = 12 + Math.floor(r() * 6);
      for (let j = 0; j < nJ; j++) {
        const tj = j === 0 ? 0 : Math.pow(r(), 1.6) * 0.16;
        const env = j === 0 ? 1 : 0.35 + 0.5 * (1 - tj / 0.16) * r();
        const i0 = Math.round(tj * SR);
        for (let p = 0; p < 3; p++) addPartial(d, 3800 + r() * 5600, env * (0.4 + 0.6 * r()), 0.02 + r() * 0.05, r() * 6.28, i0);
      }
      const nz = newArr(0.2);
      for (let i = 0; i < nz.length; i++) nz[i] = (r() * 2 - 1) * Math.exp(-i / (0.04 * SR));
      hp1(nz, 5000);
      for (let i = 0; i < nz.length; i++) d[i] += nz[i] * 0.5;
      fadeEdges(d, 0.0005, 0.05);
      return toBuffer(normalize(d));
    });
  }
  // --- cloche douce (partiels de cloche : bourdon, fondamentale, tierce mineure, quinte, nominale…)
  function sBell(m) {
    return cached('bell' + m, () => {
      const f = mtof(m), r = rngFor('bell' + m), d = newArr(5.0);
      [[0.25, 0.30, 3.5], [0.5, 0.45, 2.4], [0.6, 0.28, 1.6], [0.75, 0.14, 1.2], [1.0, 0.55, 1.5],
       [1.5, 0.18, 0.7], [2.0, 0.12, 0.45], [2.61, 0.05, 0.25]]
        .forEach(([k, a, tau]) => addPartial(d, f * k, a * soft(f * k), tau, r() * 6.28));
      const n = Math.round(0.004 * SR);
      for (let i = 0; i < n; i++) d[i] += (r() * 2 - 1) * 0.2 * (1 - i / n);
      fadeEdges(d, 0.001, 0.2);
      return toBuffer(normalize(d));
    });
  }
  // --- carillon cristallin (éclats de givre)
  function sChime(m) {
    return cached('ch' + m, () => {
      const f = mtof(m), r = rngFor('ch' + m), d = newArr(4.0);
      addPartial(d, f, 1.0, 1.5, 0);
      addPartial(d, f * 1.0042, 0.5, 1.3, r() * 6.28);
      addPartial(d, f * 2.0, 0.15, 0.6, r() * 6.28);
      addPartial(d, f * 2.756, 0.22 * soft(f * 2.756), 0.4, r() * 6.28);
      addPartial(d, f * 5.404, 0.08 * soft(f * 5.404), 0.15, r() * 6.28);
      fadeEdges(d, 0.001, 0.15);
      return toBuffer(normalize(d));
    });
  }
  // --- bulle (pop doux, hauteur qui monte comme une goutte)
  function sPop(m) {
    return cached('pop' + m, () => {
      const f = mtof(m), d = newArr(0.35);
      const fr = t => f * (0.55 + 0.55 * (1 - Math.exp(-t / 0.018)));
      addGlide(d, fr, 1.0, 0.06);
      addGlide(d, t => 2 * fr(t), 0.15, 0.03);
      fadeEdges(d, 0.002, 0.03);
      return toBuffer(normalize(d));
    });
  }
  // --- coup de tampon (sourd, avec un peu de papier)
  function sThud(v) {
    return cached('thud' + v, () => {
      const r = rngFor('thud' + v), d = newArr(0.6);
      const fr = t => 70 + 70 * Math.exp(-t / 0.03);
      addGlide(d, fr, 1.0, 0.09);
      addGlide(d, t => 2 * fr(t), 0.3, 0.05);
      const nz = newArr(0.12);
      for (let i = 0; i < nz.length; i++) nz[i] = (r() * 2 - 1) * Math.exp(-i / (0.02 * SR));
      lp1(nz, 1800);
      for (let i = 0; i < nz.length; i++) d[i] += nz[i] * 1.5;
      fadeEdges(d, 0.001, 0.05);
      return toBuffer(normalize(d));
    });
  }
  // --- claque de papier (plus de souffle que le tampon)
  function sSlap(v) {
    return cached('slap' + v, () => {
      const r = rngFor('slap' + v), d = newArr(0.5);
      const nz = newArr(0.2);
      for (let i = 0; i < nz.length; i++) nz[i] = (r() * 2 - 1) * Math.exp(-i / (0.035 * SR));
      svf(nz, () => 2600 + v * 300, 0.7, 'lp');
      for (let i = 0; i < nz.length; i++) d[i] += nz[i] * 1.6;
      addGlide(d, t => 60 + 60 * Math.exp(-t / 0.03), 0.7, 0.08);
      fadeEdges(d, 0.001, 0.05);
      return toBuffer(normalize(d));
    });
  }
  // --- cliquetis métallique (machine)
  function sClank(v) {
    return cached('clk' + v, () => {
      const r = rngFor('clk' + v), d = newArr(0.7), f = 380 + r() * 300;
      [1, 1.47, 2.09, 2.56, 3.39, 4.17].forEach((k, i) =>
        addPartial(d, f * k * (0.98 + r() * 0.04), 0.9 - i * 0.12, 0.05 + r() * 0.15, r() * 6.28));
      const nz = newArr(0.05);
      for (let i = 0; i < nz.length; i++) nz[i] = (r() * 2 - 1) * Math.exp(-i / (0.006 * SR));
      lp1(nz, 2500);
      for (let i = 0; i < nz.length; i++) d[i] += nz[i] * 1.2;
      fadeEdges(d, 0.0008, 0.05);
      return toBuffer(normalize(d));
    });
  }
  // --- petit bip d'alarme, rond (pas strident)
  function sBeep(m) {
    return cached('bp' + m, () => {
      const f = mtof(m), d = newArr(0.16);
      for (let i = 0; i < d.length; i++) { const t = i / SR; d[i] = Math.sin(2 * Math.PI * f * t) + 0.12 * Math.sin(6 * Math.PI * f * t); }
      fadeEdges(d, 0.012, 0.05);
      return toBuffer(normalize(d));
    });
  }
  // --- feu d'artifice doux : pop sourd puis crépitement épars (stéréo)
  function sFirework(v) {
    return cached('fw' + v, () => {
      const r = rngFor('fw' + v), L = newArr(2.4), R = newArr(2.4);
      const pop = newArr(0.5);
      addGlide(pop, t => 60 + 110 * Math.exp(-t / 0.04), 0.9, 0.12);
      const nz = newArr(0.25);
      for (let i = 0; i < nz.length; i++) nz[i] = (r() * 2 - 1) * Math.exp(-i / (0.05 * SR));
      lp1(nz, 1600);
      for (let i = 0; i < nz.length; i++) pop[i] += nz[i] * 1.6;
      for (let i = 0; i < pop.length; i++) { L[i] += pop[i] * 0.8; R[i] += pop[i] * 0.8; }
      const nC = 70 + Math.floor(r() * 40);
      for (let c = 0; c < nC; c++) {
        const tc = 0.18 + Math.pow(r(), 1.5) * 1.9;
        const a = (0.25 + 0.75 * r()) * Math.pow(Math.max(0, 1 - (tc - 0.18) / 2.1), 1.5) * 0.5;
        const f = 2500 + r() * 4500, pan = r(), ph = r() * 6.28, i0 = Math.round(tc * SR);
        addPartial(L, f, a * (1 - pan), 0.0015, ph, i0);
        addPartial(R, f, a * pan, 0.0015, ph, i0);
      }
      fadeEdges(L, 0.001, 0.1); fadeEdges(R, 0.001, 0.1);
      normalize(L, 1, R);
      return toBuffer(L, R);
    });
  }
  // --- souffle magique : bruit filtré dont la fréquence monte
  function sWhoosh(v) {
    return cached('wh' + v, () => {
      const r = rngFor('wh' + v), sec = 0.6, d = noiseArr(sec, r), n = d.length;
      svf(d, i => 500 * Math.pow(12, i / n), 1.4, 'bp');
      for (let i = 0; i < n; i++) { const x = i / n; d[i] *= Math.pow(Math.sin(Math.PI * Math.pow(x, 0.7)), 2); }
      fadeEdges(d, 0.005, 0.02);
      return toBuffer(normalize(d));
    });
  }
  // --- crayon sur papier : traits irréguliers, grain rugueux
  function sScribble(seed, sec) {
    return cached('scr' + seed, () => {
      const r = rngFor('scr' + seed), n = Math.round(sec * SR), d = new Float32Array(n);
      for (let i = 0; i < n; i++) d[i] = (r() * 2 - 1) * (r() < 0.25 ? 1.6 : 0.5);   // grain du papier
      const env = new Float32Array(n), fcAt = new Float32Array(n).fill(2500);
      let t = 0.02;
      while (t < sec - 0.1) {
        const len = 0.06 + r() * 0.17, f = 1800 + r() * 2600, a = 0.5 + 0.5 * r(), wig = 18 + r() * 20;
        const i0 = Math.round(t * SR), i1 = Math.min(n, Math.round((t + len) * SR));
        for (let i = i0; i < i1; i++) {
          const x = (i - i0) / (i1 - i0);
          env[i] = a * Math.pow(Math.sin(Math.PI * x), 0.6) * (0.75 + 0.25 * Math.sin(2 * Math.PI * x * len * wig));
          fcAt[i] = f * (0.85 + 0.3 * x);
        }
        t += len + 0.015 + r() * 0.1;
      }
      svf(d, i => fcAt[i], 1.8, 'bp');
      for (let i = 0; i < n; i++) d[i] *= env[i];
      fadeEdges(d, 0.01, 0.05);
      return toBuffer(normalize(d));
    });
  }
  // --- glissade sur la glace : bruit filtré qui balaie l'aigu
  function sSwish(seed, sec) {
    return cached('sw' + seed, () => {
      const r = rngFor('sw' + seed), d = noiseArr(sec, r), n = d.length;
      svf(d, i => { const x = i / n; return 1400 + 2600 * Math.pow(Math.sin(Math.PI * Math.min(1, x * 1.3)), 1.5) + 300 * Math.sin(i / SR * 2 * Math.PI * 3.1); }, 2.2, 'bp');
      for (let i = 0; i < n; i++) {
        const x = i / n;
        d[i] *= Math.min(1, x / 0.12) * Math.pow(1 - x, 1.2) * (0.85 + 0.15 * Math.sin(i / SR * 2 * Math.PI * 7));
      }
      fadeEdges(d, 0.005, 0.05);
      return toBuffer(normalize(d));
    });
  }
  // --- papier qui volette : petits battements de plus en plus lents
  function sFlutter(seed, sec) {
    return cached('fl' + seed, () => {
      const r = rngFor('fl' + seed), d = noiseArr(sec, r), n = d.length, env = new Float32Array(n);
      let t = 0;
      while (t < sec) {
        const rate = 16 - 8 * (t / sec), len = 0.025 + r() * 0.02;
        const a = (0.4 + 0.6 * r()) * (1 - 0.5 * t / sec);
        const i0 = Math.round(t * SR), i1 = Math.min(n, Math.round((t + len) * SR));
        for (let i = i0; i < i1; i++) env[i] = Math.max(env[i], a * Math.pow(Math.sin(Math.PI * (i - i0) / (i1 - i0)), 2));
        t += (1 / rate) * (0.7 + 0.6 * r());
      }
      svf(d, i => 2200 + 1200 * Math.sin(i / SR * 9), 1.2, 'bp');
      for (let i = 0; i < n; i++) d[i] *= env[i];
      fadeEdges(d, 0.005, 0.05);
      return toBuffer(normalize(d));
    });
  }
  // --- froissement de l'enveloppe qu'on ouvre
  function sRustle(seed) {
    return cached('ru' + seed, () => {
      const r = rngFor('ru' + seed), sec = 0.9, n = Math.round(sec * SR), d = new Float32Array(n);
      for (let b = 0; b < 55; b++) {
        const tb = Math.pow(r(), 0.8) * 0.8, len = 0.003 + r() * 0.011, a = (0.3 + 0.7 * r()) * (1 - tb);
        const i0 = Math.round(tb * SR), i1 = Math.min(n, i0 + Math.round(len * SR));
        for (let i = i0; i < i1; i++) d[i] += (r() * 2 - 1) * a * Math.sin(Math.PI * (i - i0) / (i1 - i0));
      }
      // la déchirure : un court souffle rugueux
      const i0 = Math.round(0.25 * SR), i1 = Math.round(0.55 * SR);
      for (let i = i0; i < i1; i++) d[i] += (r() * 2 - 1) * 0.35 * Math.sin(Math.PI * (i - i0) / (i1 - i0)) * (r() < 0.3 ? 1.5 : 0.6);
      svf(d, () => 3600, 0.9, 'bp');
      fadeEdges(d, 0.002, 0.05);
      return toBuffer(normalize(d));
    });
  }
  // --- grondement sourd (le Golem)
  function sRumble() {
    return cached('rumble', () => {
      const r = rngFor('rumble'), sec = 3.2, d = noiseArr(sec, r), n = d.length;
      svf(d, () => 110, 0.8, 'lp');
      normalize(d);
      for (let i = 0; i < n; i++) { const t = i / SR; d[i] *= Math.min(1, t / 0.25) * Math.exp(-Math.max(0, t - 0.25) / 0.9); }
      addPartial(d, 58, 0.5, 0.8, 0);
      fadeEdges(d, 0.02, 0.2);
      return toBuffer(normalize(d));
    });
  }
  // --- vent de la tempête (150 → 166,5 s), stéréo, avec son enveloppe de houle
  function sWind() {
    return cached('wind', () => {
      const r = rngFor('wind'), sec = 16.5;
      const ENV = [[0, 0], [1.2, 0.6], [3, 1.0], [5.5, 0.85], [6.5, 0.4], [10.5, 0.45], [11.8, 1.0], [12.5, 0.8], [14.5, 0.3], [16.5, 0]];
      const chans = [0, 1].map(c => {
        const ph = c ? 1.7 : 0;
        const body = noiseArr(sec, r), whistle = noiseArr(sec, r);
        svf(body, i => { const t = i / SR; return 480 + 300 * Math.sin(2 * Math.PI * 0.11 * t + ph) + 160 * Math.sin(2 * Math.PI * 0.37 * t + 2 * ph) + 250 * pw(ENV, t); }, 1.3, 'bp');
        svf(whistle, i => { const t = i / SR; return 1100 + 400 * Math.sin(2 * Math.PI * 0.07 * t + ph) + 300 * pw(ENV, t); }, 10, 'bp');
        for (let i = 0; i < body.length; i++) { const t = i / SR; body[i] = (body[i] + whistle[i] * 0.9) * pw(ENV, t); }
        return body;
      });
      fadeEdges(chans[0], 0.05, 0.3); fadeEdges(chans[1], 0.05, 0.3);
      normalize(chans[0], 1, chans[1]);
      return toBuffer(chans[0], chans[1]);
    });
  }

  /* =========================================================================
     3. INSTRUMENTS EN DIRECT ET PLACEMENT DES NOTES
     ========================================================================= */

  const SAMPLERS = {
    mbox: sMbox, cel: sCel, glock: sGlock, pizz: sPizz, bass: sBass,
    timp: m => sTimp(m, false), bigdrum: m => sTimp(m, true), heart: () => sHeart(),
    bells: v => sBells(v % 6), wood: hi => sWood(hi ? 1 : 0), brush: v => sBrush(v % 4)
  };
  const BUS_OF = { mbox: 'mbox', cel: 'cel', glock: 'glock', pizz: 'pizz', bass: 'bass', timp: 'timp', bigdrum: 'timp', heart: 'timp', bells: 'bells', wood: 'perc', brush: 'perc' };
  const REL = { pizz: 0.08, bass: 0.15, mbox: 0.2, cel: 0.25, glock: 0.25 };
  const RING = { mbox: true, cel: true, glock: true };   // ces instruments sonnent librement

  // Création différée des nœuds : Chromium traite à chaque bloc tous les nœuds programmés, même pas encore
  // démarrés. On range donc chaque événement dans une file et on ne crée ses nœuds que peu avant qu'il sonne
  // (le rendu est suspendu toutes les 2 s pour cela) : le rendu devient plusieurs fois plus rapide.
  // Chaque événement reçoit aussi une « voie » de son bus (voir voiceTree) : une seule source par voie à la fois.
  let QUEUE = null, LEAVES = null;
  function later(t, t1, bus, fn) { QUEUE.push({ t, t1, bus, fn, slot: -1 }); }
  const leafOf = rec => LEAVES[rec.bus][rec.slot];
  // débranche une chaîne de nœuds quand sa source s'est tue (elle ne produit alors plus que des zéros)
  function unplugOnEnd(src, nodes) { src.onended = () => nodes.forEach(n => n.disconnect()); }

  // Arbre de mixage binaire : n feuilles, et aucun nœud ne reçoit plus de deux entrées. Chromium additionne
  // les entrées d'un nœud dans un ordre non garanti ; avec deux termes l'addition flottante est commutative,
  // donc le résultat est identique au bit près d'un rendu à l'autre.
  function voiceTree(dest, n) {
    if (n <= 2) {
      const leaves = [];
      for (let i = 0; i < n; i++) { const g = ctx.createGain(); g.connect(dest); leaves.push(g); }
      return leaves;
    }
    const a = ctx.createGain(), b = ctx.createGain(), h = Math.ceil(n / 2);
    a.connect(dest); b.connect(dest);
    return voiceTree(a, h).concat(voiceTree(b, n - h));
  }

  // joue une note d'instrument à échantillon ; dur = durée avant étouffement (null : laisser sonner)
  function note(inst, t, m, dur, vel, opt) {
    opt = opt || {};
    if (t >= DUR - 0.05 || !(vel > 0)) return;
    const buf = SAMPLERS[inst](m);
    const h = opt.exact ? 0 : 1;
    const tt = Math.max(0, t + h * (rnd() - 0.5) * 0.008);           // humanisation légère
    const v = vel * (1 + h * (rnd() - 0.5) * 0.12);
    const pan = opt.pan, rel = opt.rel || REL[inst] || 0.15;
    const cut = dur != null && dur < buf.duration - 0.05;
    const te = cut ? tt + Math.max(0.01, dur) : 0;
    const tStop = cut ? te + rel * 2.5 : tt + buf.duration;
    later(tt, tStop, BUS_OF[inst], rec => {
      const src = ctx.createBufferSource(); src.buffer = buf;
      const g = ctx.createGain(); g.gain.setValueAtTime(v, 0);
      src.connect(g);
      const chain = [g];
      if (pan) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); chain.push(p); }
      chain[chain.length - 1].connect(leafOf(rec));
      src.start(tt);
      if (cut) {
        g.gain.setValueAtTime(v, te);
        g.gain.setTargetAtTime(0, te, rel / 3);
        src.stop(tStop);
      }
      unplugOnEnd(src, chain);
    });
  }
  const drum = (kind, t, m, vel) => note(kind, t, m, null, vel);
  const heart = (t, vel) => note('heart', t, 0, null, vel);
  // roulement de timbale en crescendo (m2 : seconde timbale en alternance)
  function roll(t0, t1, m, v0, v1, step, m2) {
    let i = 0;
    for (let t = t0; t < t1; t += step, i++) {
      const x = (t - t0) / Math.max(0.001, t1 - t0);
      note('timp', t, (m2 && i % 2) ? m2 : m, Math.max(0.35, step * 6), v0 + (v1 - v0) * x * x, { rel: 0.3 });
    }
  }

  // place un échantillon de bruitage (opt.pan → opt.pan2 : panoramique qui glisse)
  function place(buf, t, gain, opt) {
    opt = opt || {};
    if (t >= DUR) return;
    later(Math.max(0, t), t + buf.duration, opt.bus || 'sfx', rec => {
      const src = ctx.createBufferSource(); src.buffer = buf;
      const g = ctx.createGain(); g.gain.value = gain;
      src.connect(g);
      const chain = [g];
      if (opt.pan != null || opt.pan2 != null) {
        const p = ctx.createStereoPanner(), p0 = opt.pan || 0;
        p.pan.setValueAtTime(p0, Math.max(0, t));
        if (opt.pan2 != null) p.pan.linearRampToValueAtTime(opt.pan2, t + buf.duration);
        g.connect(p); chain.push(p);
      }
      chain[chain.length - 1].connect(leafOf(rec));
      src.start(Math.max(0, t));
      unplugOnEnd(src, chain);
    });
  }

  // --- nappe chaude : deux scies désaccordées par note (une à gauche, une à droite) dans un passe-bas
  function pad(t, notes, dur, vel, opt) {
    if (t >= DUR || dur <= 0) return;
    opt = opt || {};
    const rel = opt.rel != null ? opt.rel : 1.2;
    const stopAt = t + dur + rel * 1.8;
    later(t, stopAt, 'pad', rec => padNow(rec, t, notes, dur, vel, rel, stopAt, opt));
  }
  function padNow(rec, t, notes, dur, vel, rel, stopAt, opt) {
    const att = Math.min(opt.att != null ? opt.att : 0.8, dur * 0.7);
    const end = t + dur, norm = 1 / Math.sqrt(notes.length);
    const c0 = opt.cut || 1200, c1 = opt.cut2 || c0;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel * norm, t + att);
    if (opt.vel2 != null) g.gain.linearRampToValueAtTime(opt.vel2 * norm, end);
    else g.gain.setValueAtTime(vel * norm, end);
    g.gain.setTargetAtTime(0, end, rel / 4);
    g.gain.setValueAtTime(0, stopAt - 0.005);          // zéro exact avant l'arrêt (la traîne du filtre est muette)
    g.connect(leafOf(rec));
    const chain = [g];
    let first = null;
    [-1, 1].forEach(side => {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5;
      lp.frequency.setValueAtTime(c0, t);
      if (c1 !== c0) lp.frequency.linearRampToValueAtTime(c1, end);
      const pn = ctx.createStereoPanner(); pn.pan.value = side * 0.55;
      lp.connect(pn); pn.connect(g);
      chain.push(lp, pn);
      // les scies s'additionnent deux par deux (jamais plus de deux entrées par nœud)
      let acc = null;
      notes.forEach((m, i) => {
        const o = ctx.createOscillator(); o.type = 'sawtooth';
        o.frequency.value = mtof(m); o.detune.value = side * (5 + (i % 3) * 2);
        o.start(t); o.stop(stopAt);
        if (!first) first = o;
        if (!acc) acc = o;
        else { const s = ctx.createGain(); acc.connect(s); o.connect(s); acc = s; chain.push(s); }
      });
      acc.connect(lp);
    });
    unplugOnEnd(first, chain);
  }

  // --- flûte soufflée : un oscillateur par phrase (vrai legato), vibrato qui s'installe, souffle filtré
  function flute(T, list, vel, o) {
    o = o || {};
    const ns = list.map(e => ({ t0: T(e[0] + (o.shift || 0)), t1: T(e[0] + e[2] + (o.shift || 0)), m: e[1] + (o.tr || 0), v: (e[3] || 1) * vel }));
    let ph = [];
    for (const n of ns) {
      if (ph.length && n.t0 - ph[ph.length - 1].t1 > 0.06) { flutePhrase(ph); ph = []; }
      ph.push(n);
    }
    if (ph.length) flutePhrase(ph);
  }
  function flutePhrase(ns) {
    if (ns[0].t0 >= DUR) return;
    const tEnd = ns[ns.length - 1].t1 - 0.03, stopAt = tEnd + 0.6;
    later(ns[0].t0, stopAt, 'flute', rec => flutePhraseNow(rec, ns, tEnd, stopAt));
  }
  function flutePhraseNow(rec, ns, tEnd, stopAt) {
    const t0 = ns[0].t0;
    const osc = ctx.createOscillator(); osc.setPeriodicWave(FLUTE_WAVE);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 5.1;
    const lg = ctx.createGain(); lg.gain.setValueAtTime(0, t0);
    lfo.connect(lg); lg.connect(osc.detune);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t0);
    const nz = ctx.createBufferSource(); nz.buffer = NOISE; nz.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.8;
    const ng = ctx.createGain(); ng.gain.setValueAtTime(0.1, t0);
    nz.connect(bp); bp.connect(ng); ng.connect(g);
    osc.connect(g); g.connect(leafOf(rec));
    ns.forEach((n, i) => {
      const f = mtof(n.m), a = n.v, len = n.t1 - n.t0;
      bp.frequency.setValueAtTime(Math.min(6000, f * 2.2), n.t0);
      if (i === 0) {
        osc.frequency.setValueAtTime(f, n.t0);
        g.gain.linearRampToValueAtTime(a, n.t0 + 0.07);
        ng.gain.linearRampToValueAtTime(0.32, n.t0 + 0.02);    // petit « chiff » d'attaque
        ng.gain.linearRampToValueAtTime(0.1, n.t0 + 0.12);
      } else {
        osc.frequency.setTargetAtTime(f, n.t0 - 0.012, 0.012);
        g.gain.linearRampToValueAtTime(a * 0.78, n.t0 + 0.005);
        g.gain.linearRampToValueAtTime(a, n.t0 + 0.06);
      }
      g.gain.linearRampToValueAtTime(a * 0.88, Math.max(n.t0 + 0.08, n.t1 - 0.05));
      lg.gain.linearRampToValueAtTime(2, n.t0 + 0.04);
      lg.gain.linearRampToValueAtTime(len > 0.5 ? 14 : 6, n.t0 + Math.min(0.45, len * 0.75));
    });
    g.gain.setTargetAtTime(0, tEnd, 0.07);
    g.gain.setValueAtTime(0, stopAt - 0.005);          // zéro exact avant l'arrêt
    osc.start(t0); osc.stop(stopAt); lfo.start(t0); lfo.stop(stopAt); nz.start(t0); nz.stop(stopAt);
    unplugOnEnd(osc, [g, lg, bp, ng]);
  }

  // --- séquence : liste de [temps, midi, durée (temps), vélocité facultative]
  // o.tr : transposition, o.shift : décalage en temps, o.stacc : durée max (s), o.bpb : accent du 1er temps
  function seq(inst, T, list, vel, o) {
    o = o || {};
    for (const e of list) {
      const b = e[0] + (o.shift || 0), m = e[1] + (o.tr || 0), v = e[3] || 1;
      const t = T(b);
      let dur = T(b + e[2]) - t;
      if (o.stacc) dur = Math.min(dur, o.stacc);
      else if (RING[inst]) dur = null;
      if (o.until != null) dur = Math.min(dur == null ? 99 : dur, o.until - t);
      let acc = 1;
      if (o.bpb) acc = Math.abs(e[0] % o.bpb) < 1e-6 ? 1 : 0.86;
      note(inst, t, m, dur, vel * v * acc, { pan: o.pan });
    }
  }

  // --- accompagnement de valse : basse au 1er temps, accord pincé aux 2e et 3e temps
  function waltz(T, chords, o) {
    o = o || {};
    chords.forEach((c, bar) => {
      if (c == null) return;
      const b0 = ((o.bar0 || 0) + bar) * 3;
      for (let k = 0; k < 3; k++) {
        const name = chordAt(c, k), t = T(b0 + k);
        if (k === 0) {
          const bn = bassOf(name, o.bassLo || 38);
          note('pizz', t, bn, o.bassDur || 0.35, o.bassVel || 0.55);
          if (o.bass) note('bass', t, bn, (T(b0 + 3) - t) * 0.9, o.bass);
        } else {
          voice(name, o.chLo || 57).forEach(m => note('pizz', t, m, o.chDur || 0.2, o.chVel || 0.3));
        }
      }
    });
  }

  // --- nappe qui suit une grille d'accords (une entrée par mesure)
  function padBars(T, bpb, chords, vel, o) {
    o = o || {};
    chords.forEach((c, bar) => {
      if (c == null) return;
      const p = partsOf(c), B = (o.bar0 || 0) + bar;
      p.forEach(([off, name], i) => {
        const b0 = B * bpb + off, b1 = i + 1 < p.length ? B * bpb + p[i + 1][0] : (B + 1) * bpb;
        const ns = voice(name, o.lo || 54);
        if (o.root !== false) ns.unshift(bassOf(name, o.rootLo || 38));
        const t0 = T(b0), t1 = T(b1);
        const v = Array.isArray(vel) ? vel[bar] : vel;
        const cut = Array.isArray(o.cut) ? o.cut[bar] : (o.cut || 1200);
        pad(t0, ns, t1 - t0 + (o.overlap != null ? o.overlap : 0.15), v, { att: o.att || 0.5, rel: o.rel || 0.9, cut });
      });
    });
  }

  /* =========================================================================
     4. LA PARTITION
     ========================================================================= */

  // Thème principal — valse à 3/4 en ré majeur, composé pour le film. [temps, midi, durée en temps]
  const THEME_A = [
    [0, 78, 1.5], [1.5, 79, 0.5], [2, 81, 1],       // fa#.  sol  la
    [3, 74, 2], [5, 78, 1],                          // ré —  fa#
    [6, 76, 1], [7, 74, 1], [8, 71, 1],              // mi  ré  si
    [9, 69, 3],                                      // la ———
    [12, 71, 1.5], [13.5, 73, 0.5], [14, 74, 1],     // si.  do#  ré
    [15, 79, 2], [17, 78, 1],                        // sol —  fa#
    [18, 76, 1], [19, 69, 1], [20, 73, 1],           // mi  la  do#
    [21, 74, 3]                                      // ré ———
  ];
  const HARM_A = ['D', 'Bm', 'Em7', 'A', 'G', 'D/F#', [[0, 'Em7'], [1, 'A7']], 'D'];
  // Phrase B (contraste), même cellule rythmique pointée, finit sur la dominante
  const THEME_B = [
    [0, 83, 1.5], [1.5, 81, 0.5], [2, 79, 1],
    [3, 78, 2], [5, 74, 1],
    [6, 76, 1.5], [7.5, 78, 0.5], [8, 79, 1],
    [9, 81, 3],
    [12, 83, 1], [13, 81, 1], [14, 79, 1],
    [15, 78, 1], [16, 76, 1], [17, 74, 1],
    [18, 79, 1], [19, 76, 1], [20, 73, 1],
    [21, 76, 3]
  ];
  const HARM_B = ['G', 'D', 'Em', 'A', 'Em', 'Bm', 'A7', 'A'];
  // Le thème en marche (4/4) : chaque mesure de valse devient une demi-mesure au rythme pointé
  const THEME_MARCH = [
    [0, 78, 0.75], [0.75, 79, 0.25], [1, 81, 1], [2, 74, 1.5], [3.5, 78, 0.5],
    [4, 76, 0.5], [4.5, 74, 0.5], [5, 71, 1], [6, 69, 2],
    [8, 71, 0.75], [8.75, 73, 0.25], [9, 74, 1], [10, 79, 1.5], [11.5, 78, 0.5],
    [12, 76, 0.5], [12.5, 69, 0.5], [13, 73, 1], [14, 74, 2]
  ];
  const HARM_MARCH = [[[0, 'D'], [2, 'Bm']], [[0, 'Em7'], [2, 'A']], [[0, 'G'], [2, 'D/F#']], [[0, 'Em7'], [1, 'A7'], [2, 'D']]];
  // Motif espiègle (la mineur, staccato) dérivé de la tête du thème
  const MISCHIEF = [
    [0.5, 72, .25], [1, 74, .25], [1.5, 76, .25], [2, 69, .25], [3, 68, .25], [3.5, 69, .25],
    [4.5, 72, .25], [5, 71, .25], [5.5, 70, .25], [6, 69, .25], [7, 64, .5],
    [8.5, 77, .25], [9, 79, .25], [9.5, 81, .25], [10, 74, .25], [11, 73, .25], [11.5, 74, .25],
    [12, 76, .25], [12.5, 77, .25], [13, 76, .25], [13.5, 75, .25], [14, 76, .25], [14.5, 80, .25], [15, 83, .25], [15.5, 86, .25],
    [16, 81, .25], [16.25, 80, .25], [16.5, 79, .25], [16.75, 78, .25], [17, 77, .25], [17.25, 76, .25], [17.5, 75, .25], [17.75, 74, .25],
    [18, 72, .25], [18.5, 69, .25], [19, 64, .5],
    [20, 64, .25], [20.5, 68, .25], [21, 71, .25]
  ];

  // ======================= PARTIE 1 (0 – 90 s) =======================

  // 0–20 s : on ouvre le livre — la boîte à musique seule énonce le thème ; nappe très douce vers 8 s
  function partIntro() {
    const T = clock(0.25, 82);                       // 9 mesures de 2,195 s → 20,0 s
    seq('mbox', T, THEME_A, 0.62, { bpb: 3 });
    // main gauche de boîte à musique : basse, puis deux notes de l'accord
    HARM_A.forEach((c, bar) => {
      for (let k = 0; k < 3; k++) {
        const name = chordAt(c, k), tones = voice(name, 54);
        const m = k === 0 ? bassOf(name, 45) : (tones[k] != null ? tones[k] : tones[0] + 12);
        note('mbox', T(bar * 3 + k), m, null, k === 0 ? 0.34 : 0.25);
      }
    });
    // la nappe entre sur la pointe des pieds
    pad(8.0, [57, 61, 64], T(12) - 8.0 + 0.2, 0.2, { att: 2.2, rel: 1.0, cut: 900 });
    padBars(T, 3, HARM_A.slice(4, 7), 0.22, { bar0: 4, lo: 54, root: false, att: 0.7, rel: 1.0, cut: 1000, overlap: 0.25 });
    pad(T(21), [54, 57, 62], 19.75 - T(21), 0.22, { att: 0.5, rel: 0.6, cut: 1000 });
    // 9e mesure : arpège montant qui ouvre sur la glissade
    seq('mbox', T, [[24, 62, .5], [24.5, 66, .5], [25, 69, .5], [25.5, 74, .5], [26, 78, .5], [26.5, 81, .5]], 0.42);
    note('glock', T(26.5) + 0.12, 93, null, 0.16);
  }

  // 20–33 s : Flocon glisse sur le ventre — pizzicati et glockenspiel, rebondissant
  function partSlide() {
    const T = clock(20.0, 126);                      // 9 mesures de 1,43 s
    waltz(T, HARM_A, { bassLo: 38, bassVel: 0.5, chLo: 57, chVel: 0.2, bass: 0.28 });
    seq('pizz', T, THEME_A, 0.62, { stacc: 0.3, bpb: 3 });
    seq('glock', T, THEME_A, 0.22, { tr: 12, bpb: 3 });
    // petites réponses du glockenspiel dans les notes longues
    seq('glock', T, [[4, 93, .5], [4.5, 90, .5], [10, 88, .5], [10.5, 90, .5], [11, 91, .5], [11.5, 93, .5],
                     [16, 95, .5], [16.5, 93, .5], [22, 86, .5], [22.5, 90, .5], [23, 93, .5], [23.5, 98, .5]], 0.22, { pan: 0.3 });
    // dernière mesure : arpège qui dégringole, puis une note grave (la glissade s'arrête)
    seq('pizz', T, [[24, 74, .5], [24.5, 69, .5], [25, 66, .5], [25.5, 62, .5], [26, 50, 1], [26, 38, 1]], 0.5);
    note('bass', T(26), 38, 1.0, 0.3);
  }

  // 33–53 s : le Golem de givre, seul dans le Grand Nord sous l'aurore — ré mineur, lent, épars
  function partGolem() {
    const T = clock(33.0, 60);                       // 4 mesures de 3 s
    pad(33.0, [38, 45], 12.4, 0.32, { att: 3.0, rel: 1.0, cut: 420 });       // bourdon de quinte à vide
    padBars(T, 3, ['Dm', 'Bb', 'Em7b5', 'A7'], 0.13, { lo: 53, root: false, att: 1.5, rel: 1.4, cut: 750, overlap: 0.4 });
    const mel = minorD(THEME_A.slice(0, 9));         // fa . sol la | ré — fa | mi ré si♭ | la
    seq('cel', T, mel, 0.5, { pan: -0.15, bpb: 3 });
    // écho lointain des notes longues
    seq('cel', b => T(b) + 0.75, mel.filter(e => e[2] >= 1), 0.16, { pan: 0.45 });
    // quelques étoiles sous l'aurore
    note('glock', 37.6, 93, null, 0.09, { pan: 0.5 });
    note('glock', 40.4, 98, null, 0.07, { pan: -0.4 });
    note('glock', 43.2, 100, null, 0.07, { pan: 0.3 });

    // 45–53 s : la tension monte, il souffle trois éclats de givre dans le ciel
    pad(45.0, [38, 50, 53, 57, 62], 2.25, 0.30, { att: 0.9, rel: 0.5, cut: 650 });            // ré m
    pad(47.0, [38, 50, 53, 58, 62], 2.25, 0.36, { att: 0.5, rel: 0.5, cut: 850 });            // si♭ / ré
    pad(49.0, [38, 50, 53, 59, 62], 2.25, 0.42, { att: 0.5, rel: 0.5, cut: 1050 });           // si dim / ré
    pad(51.0, [40, 52, 56, 59, 62, 64], 1.85, 0.46, { att: 0.4, vel2: 0.66, rel: 0.22, cut: 1200, cut2: 2600 }); // mi7
    drum('bigdrum', 45.3, 38, 0.42);
    roll(46.0, 47.3, 38, 0.04, 0.22, 0.1);
    roll(49.3, 52.85, 38, 0.04, 0.5, 0.085, 45);
    seq('cel', ABS, [[49.0, 74, 1], [50.0, 77, 1], [51.0, 80, 1], [52.0, 83, 1]], 0.24);   // montée diminuée
  }

  // 53–64 s : grabuge espiègle (le Yéti grogne, les bonshommes boudent, une machine s'affole) — la mineur
  function partMischief() {
    const T = clock(53.0, 24 * 60 / 11);             // 6 mesures de 4 temps en 11 s
    ['Am', 'Am', 'Dm', 'E7', 'Am'].forEach((name, bar) => {
      const r = bassOf(name, 36);
      for (let k = 0; k < 4; k++) note('pizz', T(bar * 4 + k), k % 2 ? r - 5 : r, 0.16, k % 2 ? 0.45 : 0.6);
      note('bass', T(bar * 4), r, 0.3, 0.3);
      note('bass', T(bar * 4 + 2), r, 0.3, 0.25);
    });
    note('pizz', T(20), 40, 0.16, 0.6); note('pizz', T(21), 35, 0.16, 0.45);
    // tic-tac
    for (let b = 0; b < 21; b++) note('wood', T(b), b % 2 ? 0 : 1, null, b % 2 ? 0.3 : 0.36);
    for (let b = 12.5; b < 20; b += 1) note('wood', T(b), 1, null, 0.2);      // la machine s'emballe
    // mélodie espiègle, staccato
    seq('pizz', T, MISCHIEF, 0.55, { stacc: 0.14 });
    seq('cel', T, MISCHIEF.filter(e => e[0] >= 8 && e[0] < 16), 0.16, { tr: 12 });
    // glockenspiel détraqué
    const r = rngFor('haywire');
    for (let i = 0; i < 8; i++) note('glock', T(16 + i * 0.5), [81, 84, 88, 91, 93, 96][Math.floor(r() * 6)], null, 0.13, { pan: r() - 0.5 });
    // fin : accord sec de la mineur
    [33, 45, 57, 64, 69].forEach(m => note('pizz', T(22), m, 0.5, 0.5));
    note('bass', T(22), 33, 0.5, 0.35);
    drum('timp', T(22), 45, 0.25);
  }

  // 64–74 s : la lettre arrive, Mamie Banquise noue l'écharpe — flûte et nappe, sol majeur, chaud
  function partLetter() {
    const T = clock(64.0, 72);                       // 4 mesures de 2,5 s
    const H = ['G', 'Em', [[0, 'Am7'], [1, 'D7']], 'G'];
    padBars(T, 3, H, 0.26, { lo: 55, att: 0.9, rel: 1.2, cut: 1100, overlap: 0.3 });
    flute(T, [[0, 71, 1.5], [1.5, 72, .5], [2, 74, 1], [3, 67, 2], [5, 71, 1], [6, 69, 1], [7, 62, 1], [8, 66, 1], [9, 67, 2.6]], 0.5);
    [[0, 43], [3, 40], [6, 45], [7, 38], [9, 43]].forEach(([b, m]) => note('bass', T(b), m, 2.2, 0.32));
    // célesta : petites mailles d'accompagnement, comme un tricot
    seq('cel', T, [[1, 62, 1], [2, 67, 1], [4, 64, 1], [5, 67, 1], [7.5, 66, .5], [8, 69, .5], [8.5, 72, .5], [10, 79, 1], [11, 83, 1]], 0.18);
  }

  // 74–90 s : l'espoir, puis le départ à l'aventure — le thème en marche ; accord final 88,2 s, éteint avant 89,7 s
  function partDeparture() {
    const T = clock(74.0, 28 * 60 / 14.2);           // 7 mesures de 4 temps (temps = 0,507 s)
    // mesures 0-1 : l'espoir se lève
    pad(74.02, [38, 54, 57, 62, 64], T(4) - 74.0 + 0.2, 0.22, { att: 1.0, rel: 0.6, cut: 1000 });   // ré (add9)
    pad(T(4), [40, 55, 59, 62, 66], T(6) - T(4) + 0.1, 0.26, { att: 0.4, rel: 0.5, cut: 1400 });   // mi m7(9)
    pad(T(6), [45, 55, 57, 61, 64], T(8) - T(6), 0.3, { att: 0.3, rel: 0.4, cut: 1700, vel2: 0.38 }); // la7
    flute(T, [[0, 78, 1.5], [1.5, 79, .5], [2, 81, 2], [4, 74, 1.5], [5.5, 76, .5], [6, 78, 1], [7, 76, .5], [7.5, 73, .5]], 0.45);
    for (let b = 0; b < 8; b++) note('pizz', T(b), b < 4 ? 50 : (b < 6 ? 52 : 45), 0.2, 0.25 + b * 0.04);   // le pouls s'éveille
    seq('cel', T, [[0, 74, .5], [.5, 78, .5], [1, 81, .5], [1.5, 86, .5], [4, 76, .5], [4.5, 79, .5], [5, 83, .5], [5.5, 86, .5]], 0.2);
    roll(T(6.5), T(8) - 0.03, 45, 0.05, 0.3, 0.07);

    // mesures 2-5 : la marche
    const M0 = 8;
    seq('pizz', T, THEME_MARCH, 0.5, { shift: M0, stacc: 0.22 });
    flute(T, THEME_MARCH.map(e => [e[0] + M0, e[1], e[2] * 0.92]), 0.46);
    seq('glock', T, THEME_MARCH, 0.18, { shift: M0, tr: 12 });
    HARM_MARCH.forEach((c, i) => {
      const bar = 2 + i;
      for (let k = 0; k < 4; k++) {
        const b = bar * 4 + k, name = chordAt(c, k);
        if (k % 2 === 0) {
          note('pizz', T(b), bassOf(name, 38), 0.25, 0.6);
          note('bass', T(b), bassOf(name, 38), T(b + 2) - T(b) - 0.05, 0.36);
        } else voice(name, 55).forEach(m => note('pizz', T(b), m, 0.15, 0.28));
      }
      drum('timp', T(bar * 4), pcsOf(chordAt(c, 0)).includes(2) ? 38 : 45, 0.3 + i * 0.04);
      if (i >= 1) for (let k = 0; k < 8; k++) note('brush', T(bar * 4 + k * 0.5), k, null, (k % 2 ? 0.1 : 0.16) + i * 0.02);
    });
    padBars(T, 4, HARM_MARCH, 0.22, { bar0: 2, lo: 54, att: 0.15, rel: 0.4, cut: 1600 });

    // mesure 6 : élan vers la cadence
    const C6 = [[24, 79, .5], [24.5, 81, .5], [25, 83, 1], [26, 81, .5], [26.5, 79, .5], [27, 76, .5], [27.5, 73, .5]];
    seq('pizz', T, C6, 0.55, { stacc: 0.2 });
    flute(T, C6, 0.5);
    seq('glock', T, C6, 0.22, { tr: 12 });
    note('pizz', T(24), 43, 0.25, 0.6); note('bass', T(24), 43, T(26) - T(24), 0.38);
    note('pizz', T(26), 45, 0.25, 0.62); note('bass', T(26), 45, T(28) - T(26) - 0.05, 0.4);
    voice('G', 55).forEach(m => note('pizz', T(25), m, 0.15, 0.3));
    voice('A7', 55).forEach(m => note('pizz', T(27), m, 0.15, 0.32));
    pad(T(24), [43, 55, 59, 62, 67], T(26) - T(24) + 0.1, 0.28, { att: 0.15, rel: 0.3, cut: 1800 });
    pad(T(26), [45, 55, 57, 61, 64, 69], T(28) - T(26), 0.3, { att: 0.15, rel: 0.15, cut: 1900, vel2: 0.42 });
    for (let k = 0; k < 8; k++) note('brush', T(24 + k * 0.5), k + 1, null, 0.14 + k * 0.015);
    roll(T(26), T(28) - 0.03, 45, 0.08, 0.42, 0.06);

    // accord final (88,2 s) : ré majeur, laissé sonner puis étouffé vers 89 s
    const tf = T(28);
    [38, 45, 54, 62, 69, 74].forEach((m, i) => note('pizz', tf + i * 0.008, m, 0.85, 0.55, { exact: true }));
    note('bass', tf, 38, 0.85, 0.45, { exact: true });
    note('timp', tf, 38, 0.85, 0.5, { exact: true, rel: 0.3 });
    [86, 90, 93].forEach(m => note('glock', tf, m, 0.85, 0.2, { exact: true }));
    [74, 78, 81].forEach(m => note('cel', tf, m, 0.85, 0.3, { exact: true }));
    flute(ABS, [[tf, 74, 0.7]], 0.5);
    pad(tf, [38, 54, 57, 62, 66], 0.5, 0.3, { att: 0.03, rel: 0.45, cut: 2000 });
  }

  // ======================= PARTIE 2 (90 – 114 s) =======================

  // 90–104 s : reprise du thème, émerveillement (le Yéti rend calmement un éclat) — fa majeur
  function partYeti() {
    const T = clock(90.1, 78);                       // 6 mesures de 2,308 s
    const H = ['F', 'F', 'Dm', 'Gm7', 'C', 'A7'];
    padBars(T, 3, H, 0.22, { lo: 53, rootLo: 36, att: 0.6, rel: 1.0, cut: 1100, overlap: 0.3 });
    // intro : arpège ascendant du célesta
    seq('cel', T, [[0, 65, .5], [.5, 69, .5], [1, 72, .5], [1.5, 77, .5], [2, 81, .5], [2.5, 84, .5]], 0.3);
    // le thème (4 mesures) en fa majeur au célesta, doublé tout doucement à la flûte une octave plus bas
    const mel = THEME_A.slice(0, 9);
    seq('cel', T, mel, 0.52, { shift: 3, tr: 3, bpb: 3 });
    flute(T, mel, 0.22, { shift: 3, tr: 3 - 12 });
    [[0, 41], [3, 41], [6, 38], [9, 43], [12, 36], [15, 45]].forEach(([b, m]) => note('bass', T(b), m, 2.0, 0.28));
    note('glock', T(4.5), 96, null, 0.1, { pan: 0.4 });
    note('glock', T(10.5), 91, null, 0.1, { pan: -0.3 });
    // dernière mesure : « oh oh… » (la7, vers ré mineur)
    seq('cel', T, [[15, 76, 1], [16, 73, 1], [17, 69, 1]], 0.32);
  }

  // 104–114 s : les bonshommes de neige ronchonnent autour du sapin — basse pincée, ré mineur ; cadence avant 113,5 s
  function partGrumpy() {
    const T = clock(104.0, 96);                      // temps de 0,625 s
    const BASSL = [
      [0, 38, .5], [1, 33, .5], [2, 38, .5], [2.5, 41, .5], [3, 40, .5], [3.5, 39, .5],
      [4, 43, .5], [5, 38, .5], [6, 45, .5], [6.5, 44, .5], [7, 45, .5], [7.5, 49, .5],
      [8, 38, .5], [8.5, 38, .5], [9, 41, .5], [10, 46, .5], [10.5, 45, .5], [11, 44, .5], [11.5, 45, .5]
    ];
    seq('pizz', T, BASSL, 0.62, { stacc: 0.22 });
    seq('bass', T, BASSL, 0.24, { stacc: 0.25 });
    // accords boudeurs à contretemps
    [[1.5, 'Dm'], [3.5, 'Dm'], [5.5, 'Gm'], [7.5, 'A7'], [9.5, 'Dm'], [11.5, 'A7']]
      .forEach(([b, n]) => voice(n, 50).forEach(m => note('pizz', T(b), m, 0.12, 0.28)));
    // petite plainte ronchonne
    seq('pizz', T, [[4.5, 65, .25], [5, 67, .25], [5.5, 69, .5], [6.5, 62, .5], [8.5, 65, .25], [9, 67, .25], [9.5, 69, .5], [10.5, 70, .25], [11, 69, .25], [11.5, 67, .25]], 0.45, { stacc: 0.18 });
    // cadence : la7 → ré mineur, qui sonne puis s'éteint
    const ta = T(12), td = T(13);
    [33, 52, 55, 61].forEach(m => note('pizz', ta, m, 0.3, 0.5));
    note('bass', ta, 33, 0.4, 0.35);
    [38, 50, 53, 57, 62].forEach((m, i) => note('pizz', td + i * 0.01, m, 1.0, 0.55, { exact: true }));
    note('bass', td, 38, 1.0, 0.4, { exact: true });
    note('timp', td, 38, 1.0, 0.32, { exact: true, rel: 0.3 });
    [74, 77, 81].forEach(m => note('cel', td, m, 1.1, 0.26, { exact: true }));
  }

  // ======================= PARTIE 3 (114 – 138 s) =======================

  // 114–126 s : le sapin s'illumine ampoule après ampoule — arpèges de glockenspiel, ré majeur
  function partTree() {
    const T = clock(114.0, 90);                      // 6 mesures de 2 s
    const H = ['D', 'Dmaj7', 'G', 'D', 'Em', 'A'];
    padBars(T, 3, H, [0.18, 0.2, 0.22, 0.22, 0.22, 0.24], { lo: 54, att: 0.7, rel: 0.9, cut: 1200, overlap: 0.25 });
    H.forEach((c, bar) => note('bass', T(bar * 3) + 0.04, bassOf(c, 38), 1.8, 0.28));
    waltz(T, [null, null, 'G', 'D', 'Em', 'A'], { bassVel: 0.45, chLo: 57, chVel: 0.24 });
    // arpèges de glockenspiel en croches, ampoule après ampoule
    const ARP = { D: [74, 78, 81, 86, 81, 78], Dmaj7: [73, 78, 81, 85, 81, 78], G: [74, 79, 83, 86, 83, 79], Em: [76, 79, 83, 88, 83, 79], A: [76, 81, 85, 88, 85, 81] };
    H.forEach((c, bar) => {
      if (bar < 2) return;
      ARP[c].forEach((m, i) => note('glock', T(bar * 3 + i * 0.5), m + 12, null, i === 0 ? 0.28 : 0.2, { pan: 0.4 - 0.15 * i }));
    });
    // mélodie : phrase B du thème au célesta
    seq('cel', T, THEME_B.slice(0, 9), 0.5, { shift: 6, bpb: 3 });
  }

  // 126–138 s : la machine de tri s'emballe — ostinato rapide, clics de bois ; cadence éteinte avant 137,7 s
  function partMachine() {
    const T = clock(126.0, 144);                     // temps de 0,417 s
    const OST = [
      [62, 69, 65, 69, 62, 69, 64, 69],   // ré m
      [62, 69, 65, 69, 62, 69, 64, 69],   // ré m
      [62, 70, 67, 70, 62, 70, 67, 70],   // sol m / ré
      [61, 69, 64, 69, 61, 69, 67, 69]    // la7 / do#
    ];
    OST.forEach((row, bar) => row.forEach((m, i) => note('pizz', T(bar * 4 + i * 0.5), m, 0.12, i % 2 ? 0.28 : 0.38)));
    [38, 38, 38, 33].forEach((m, bar) => {
      for (let k = 0; k < 4; k += 2) note('pizz', T(bar * 4 + k), m, 0.2, 0.55);
      note('bass', T(bar * 4), m, 1.5, 0.35);
    });
    padBars(T, 4, ['Dm', 'Dm', 'Gm/D', 'A7/C#'], 0.12, { lo: 50, rootLo: 36, att: 0.2, rel: 0.4, cut: 900 });
    for (let b = 0; b < 16; b += 0.5) note('wood', T(b), b % 1 ? 1 : 0, null, b % 1 ? 0.2 : 0.26);
    // mélodie mécanique au glockenspiel (tête du thème en mineur)
    seq('glock', T, [[8, 77, .5], [8.5, 79, .5], [9, 81, 1], [10, 74, 1], [11, 77, 1], [12, 76, .5], [12.5, 74, .5], [13, 70, 1], [14, 69, 2]], 0.24);
    // la machine ralentit et se dérègle
    let t = T(16);
    const steps = [0.2, 0.23, 0.27, 0.32, 0.38, 0.45];
    [69, 68, 67, 66, 65, 64].forEach((m, i) => { note('pizz', t, m, 0.15, 0.4 - i * 0.03); note('wood', t, i % 2, null, 0.16); t += steps[i]; });
    note('pizz', T(16), 38, 0.3, 0.5);
    note('bass', T(16), 38, 1.2, 0.3);
    // remise en route : la7 qui remonte, puis ré majeur
    [57, 61, 64, 67].forEach((m, i) => note('pizz', 135.0 + i * 0.2, m, 0.15, 0.36 + i * 0.04));
    note('glock', 135.6, 93, null, 0.14);
    const tf = 136.0;
    [38, 45, 54, 62, 66].forEach((m, i) => note('pizz', tf + i * 0.008, m, 1.0, 0.5, { exact: true }));
    note('bass', tf, 38, 1.0, 0.4, { exact: true });
    note('timp', tf, 38, 1.0, 0.3, { exact: true, rel: 0.3 });
    [74, 78, 81].forEach(m => note('cel', tf, m, 1.2, 0.28, { exact: true }));
    note('glock', tf, 86, 1.2, 0.18, { exact: true });
    pad(tf, [38, 54, 57, 62], 0.9, 0.22, { att: 0.05, rel: 0.5, cut: 1600 });
  }

  // ======================= PARTIE 4 (138 – 170 s) =======================

  // 138–150 s : les trois éclats révèlent un message caché — lent, lumineux (lydien) ; houle chaude à 147 s
  function partMessage() {
    const T = clock(138.1, 60);                      // 4 mesures de 3 s
    pad(138.12, [38, 54, 57, 62, 64], 3.2, 0.2, { att: 1.2, rel: 0.8, cut: 1000 });                 // ré (add9)
    pad(T(3), [38, 56, 59, 64, 66], 3.1, 0.22, { att: 0.8, rel: 0.8, cut: 1200 });                  // mi / ré
    pad(T(6), [35, 54, 57, 62, 66], 3.1, 0.24, { att: 0.8, rel: 0.8, cut: 1300 });                  // si m7
    pad(T(9), [43, 50, 55, 59, 62, 66, 69], 2.7, 0.26, { att: 0.6, vel2: 0.46, rel: 0.5, cut: 1300, cut2: 2800 }); // sol maj9 : la houle
    seq('cel', T, [[0, 74, .5], [.5, 81, .5], [1, 78, .5], [1.5, 81, .5], [2, 88, .5], [2.5, 81, .5]], 0.26);
    // le thème, éclairé d'un sol# (couleur lydienne)
    seq('cel', T, [[3, 78, 1.5], [4.5, 80, .5], [5, 81, 1], [6, 74, 2], [8, 78, 1], [9, 76, 1], [10, 74, 1], [11, 71, 1]], 0.48, { bpb: 3 });
    flute(T, [[9, 83, 1.6], [10.6, 81, 1.2]], 0.42);
    [[0, 38], [3, 38], [6, 35], [9, 43]].forEach(([b, m]) => note('bass', T(b), m, 2.8, 0.26));
    note('glock', T(9) + 0.05, 95, null, 0.12, { pan: 0.35 });
  }

  // 150–162 s : la tempête de neige — ré mineur sombre, vent, coups graves ; 156–161 souvenir du thème à la boîte à musique
  function partStorm() {
    drum('bigdrum', 150.15, 38, 0.6);
    drum('timp', 152.6, 45, 0.42);
    drum('timp', 154.0, 38, 0.4);
    drum('timp', 155.2, 45, 0.36);
    pad(150.1, [38, 45, 50, 53], 2.6, 0.34, { att: 0.15, rel: 0.6, cut: 600 });          // ré m
    pad(152.6, [38, 46, 50, 53], 1.5, 0.32, { att: 0.2, rel: 0.5, cut: 650 });           // si♭ / ré
    pad(154.0, [38, 43, 50, 55, 58], 1.3, 0.32, { att: 0.2, rel: 0.5, cut: 700 });       // sol m / ré
    pad(155.2, [37, 45, 52, 55, 61], 1.2, 0.3, { att: 0.2, rel: 0.9, cut: 700 });        // la7 / do#
    [[150.4, 50], [151.3, 49], [152.1, 48], [152.65, 46], [154.05, 43], [155.25, 45]].forEach(([t, m]) => note('pizz', t, m, 0.4, 0.38));
    // le souvenir fragile du thème, par-dessus le vent
    const T = clock(156.0, 70);
    seq('mbox', T, [[0, 78, 1.5], [1.5, 79, .5], [2, 81, 1], [3, 74, 2], [5, 78, 1]], 0.55, { pan: 0.1 });
    pad(156.1, [57, 62, 66], 5.0, 0.07, { att: 1.5, rel: 1.5, cut: 800 });
  }

  // 162–170 s : carton « Le grand final » — grands coups graves (162,2 et 165 s), accord de suspense tenu, extinction avant 169,7 s
  function partTitle() {
    drum('bigdrum', 162.2, 38, 0.85);
    drum('bigdrum', 165.0, 33, 0.8);
    note('bass', 162.2, 38, 2.5, 0.5);
    note('bass', 165.0, 33, 2.5, 0.45);
    pad(162.2, [38, 45, 50, 53, 56, 64], 1.6, 0.5, { att: 0.04, rel: 1.4, cut: 2200 });                        // attaque marquée
    pad(162.35, [38, 45, 50, 53, 56, 64], 5.2, 0.3, { att: 1.2, vel2: 0.36, rel: 1.6, cut: 900, cut2: 1300 }); // ré m (sol#, mi) tenu
    pad(165.0, [33, 45, 52, 56, 58, 64], 1.4, 0.4, { att: 0.04, rel: 1.2, cut: 2000 });
    [86, 92].forEach(m => note('glock', 162.2, m, 2.5, 0.1));
  }

  // ======================= PARTIE 5 (170 – 245 s) =======================

  // 170–176 s : confrontation tendue et feutrée — nappe grave, battements de cœur
  function partConfront() {
    pad(170.05, [38, 45, 53], 3.2, 0.3, { att: 1.4, rel: 1.0, cut: 480 });
    pad(173.0, [38, 46, 53], 2.1, 0.3, { att: 0.8, rel: 0.8, cut: 520 });
    pad(175.0, [45, 50, 52, 57], 1.1, 0.28, { att: 0.5, rel: 0.6, cut: 600 });          // la sus4
    for (let t = 170.3; t < 175.8; t += 0.857) { heart(t, 0.5); heart(t + 0.25, 0.32); }
    seq('cel', ABS, [[172.6, 77, 1], [173.6, 79, 1], [174.4, 81, 1]], 0.2);              // fa — sol — la, comme une question
  }

  // 176–186 s : le Golem s'excuse (il avait froid et était seul) — la flûte chante le thème lentement, en majeur
  function partApology() {
    const T = clock(176.0, 72);                      // 4 mesures de 2,5 s
    const H = ['D', 'Bm', 'Em7', [[0, 'Asus4'], [1.5, 'A']]];
    padBars(T, 3, H, 0.26, { lo: 54, att: 0.9, rel: 1.0, cut: 1100, overlap: 0.3 });
    flute(T, THEME_A.slice(0, 9), 0.5);
    H.forEach((c, bar) => note('bass', T(bar * 3), bassOf(chordAt(c, 0), 38), 2.3, 0.3));
    // célesta arpégé, comme une harpe
    H.forEach((c, bar) => {
      [0, 1, 2, 1, 2, 1].forEach((k, i) => {
        const tones = voice(chordAt(c, i * 0.5), 57);
        note('cel', T(bar * 3 + i * 0.5), tones[Math.min(k, tones.length - 1)] + (i === 2 ? 12 : 0), null, 0.15);
      });
    });
  }

  // 186–196 s : le dégel (le givre fond, les couleurs reviennent) — montées scintillantes, crescendo
  function partThaw() {
    const T = clock(186.0, 72);                      // 4 mesures de 2,5 s
    const H = ['Bm', 'G', 'Em7', 'A7'];
    padBars(T, 3, H, [0.24, 0.3, 0.36, 0.42], { lo: 54, att: 0.6, rel: 0.6, cut: [1100, 1500, 1900, 2400], overlap: 0.2 });
    H.forEach((c, bar) => note('bass', T(bar * 3), bassOf(c, 35), 2.3, 0.32));
    // montées de plus en plus serrées (2, 3, 4 puis 6 notes par temps), de plus en plus haut
    const dens = [2, 3, 4, 6], top = [86, 91, 95, 100];
    H.forEach((c, bar) => {
      const pcs = pcsOf(c), ladder = [];
      for (let m = 55; m <= 103; m++) if (pcs.includes(m % 12)) ladder.push(m);
      const n = dens[bar] * 3;
      let e = 0; while (e + 1 < ladder.length && ladder[e + 1] <= top[bar]) e++;
      const run = ladder.slice(Math.max(0, e - n + 1), e + 1);
      run.forEach((m, i) => note(i % 2 && bar > 0 ? 'glock' : 'cel', T(bar * 3 + i / dens[bar]), m, null,
        (bar > 0 && i % 2 ? 0.1 : 0.16) + 0.08 * i / run.length + bar * 0.02, { pan: -0.45 + 0.9 * i / run.length }));
    });
    // la flûte gravit la cellule du thème, marche après marche
    flute(T, [[0, 71, 1.5, .8], [1.5, 73, .5, .8], [2, 74, 1, .85], [3, 74, 1.5, .9], [4.5, 76, .5, .9], [5, 78, 1, .95],
              [6, 76, 1.5, 1], [7.5, 78, .5, 1], [8, 79, 1, 1.05], [9, 81, 1.5, 1.1], [10.5, 83, .5, 1.15], [11, 85, 0.9, 1.2]], 0.42);
    // pouls de pizz qui grandit, grelots qui arrivent, roulement vers la fête
    for (let b = 6; b < 12; b++) note('pizz', T(b), bassOf(H[Math.floor(b / 3)], 50), 0.2, 0.25 + (b - 6) * 0.05);
    for (let b = 9; b < 12; b += 0.5) note('bells', T(b), Math.floor(b * 2), null, 0.12 + (b - 9) * 0.08);
    roll(T(10.2), 195.97, 45, 0.06, 0.45, 0.06);
  }

  // 196–212 s : la fête au village — tout l'ensemble, thème en valse triomphante, grelots
  function partFestive() {
    const T = clock(196.0, 90);                      // 8 mesures de 2 s
    flute(T, THEME_A, 0.55);
    seq('glock', T, THEME_A, 0.22, { tr: 12, bpb: 3 });
    seq('cel', T, THEME_A, 0.24, { bpb: 3 });
    seq('pizz', T, THEME_A, 0.28, { stacc: 0.25, bpb: 3 });
    waltz(T, HARM_A, { bassLo: 38, bassVel: 0.6, chLo: 57, chVel: 0.26, bass: 0.42 });
    padBars(T, 3, HARM_A, 0.28, { lo: 54, att: 0.3, rel: 0.6, cut: 1800 });
    for (let b = 0; b < 24; b++) note('bells', T(b), b, null, b % 3 ? 0.2 : 0.36);
    [[0, 38], [6, 40], [12, 43], [18, 40]].forEach(([b, m]) => drum('timp', T(b), m, 0.4));
    seq('glock', T, [[22, 86, .5], [22.5, 90, .5], [23, 93, .5], [23.5, 98, .5]], 0.2, { pan: 0.3 });
  }

  // 212–245 s : générique — valse chaleureuse et complète (phrase B puis A), ritardando, accord final à 242 s
  function partCredits() {
    const D = (30 - 4.55) / 13;                      // durée des mesures avant le ralenti
    const bars = []; for (let i = 0; i < 13; i++) bars.push(D);
    bars.push(2.15, 2.4, 3.0);
    const T = barClock(212.0, 3, bars);              // T(45) = 242,0 s
    // phrase B (mesures 0-7)
    flute(T, THEME_B, 0.46);
    seq('cel', T, THEME_B, 0.2, { bpb: 3 });
    waltz(T, HARM_B, { bassVel: 0.5, chLo: 57, chVel: 0.27, bass: 0.36 });
    padBars(T, 3, HARM_B, 0.24, { lo: 54, att: 0.5, rel: 0.8, cut: 1400 });
    seq('glock', T, [[12, 91, 3], [15, 90, 3], [18, 88, 3], [21, 85, 3]], 0.13, { pan: 0.35 });   // contrechant
    // phrase A (mesures 8-15), plus pleine
    const A = THEME_A.slice(0, -1);
    flute(T, A, 0.52, { shift: 24 });
    seq('glock', T, A, 0.2, { shift: 24, tr: 12, bpb: 3 });
    seq('cel', T, A, 0.22, { shift: 24, bpb: 3 });
    waltz(T, HARM_A.slice(0, 7), { bar0: 8, bassVel: 0.55, chLo: 57, chVel: 0.3, bass: 0.4 });
    padBars(T, 3, HARM_A.slice(0, 7), 0.27, { bar0: 8, lo: 54, att: 0.4, rel: 0.7, cut: 1600 });
    for (let b = 24; b < 45; b += 3) note('bells', T(b), b / 3, null, 0.24);
    // accord final : ré majeur, qui sonne et s'éteint avant 245 s
    const tf = T(45);
    flute(T, [[45, 74, 1.9]], 0.5);
    [38, 45, 50, 54, 57, 62, 66].forEach((m, i) => note('pizz', tf + i * 0.012, m, null, 0.5, { exact: true }));
    note('bass', tf, 38, 2.0, 0.45, { exact: true });
    roll(T(43.6), tf - 0.03, 38, 0.05, 0.32, 0.07);
    note('timp', tf, 38, null, 0.5, { exact: true });
    [86, 90, 93, 98].forEach(m => note('glock', tf, m, null, 0.18, { exact: true }));
    [74, 78, 81].forEach(m => note('cel', tf, m, null, 0.3, { exact: true }));
    note('mbox', tf, 86, null, 0.28, { exact: true });
    note('bells', tf, 3, null, 0.3, { exact: true });
    pad(tf, [38, 50, 54, 57, 62, 66, 69], 1.6, 0.36, { att: 0.08, rel: 1.4, cut: 1800, cut2: 900 });
  }

  /* =========================================================================
     5. BRUITAGES (doux et musicaux, mixés sous la musique)
     ========================================================================= */

  // éclat de givre : souffle magique puis carillon
  function shard(t, m, i) {
    place(sWhoosh(i), t - 0.15, 0.16, { pan: -0.3, pan2: 0.3 });
    place(sChime(m), t + 0.12, 0.26, { pan: 0.15 });
  }
  function bellHit(t, m, g) { place(sBell(m), t, g, { pan: 0.1 }); }

  function sfx() {
    // 0,8–6 s : gribouillage au crayon
    place(sScribble(1, 5.2), 0.8, 0.14, { pan: -0.15 });
    // bulles, accordées sur l'harmonie du moment
    [[10.0, 79], [10.8, 83], [11.6, 81], [12.4, 86], [13.2, 90]].forEach(([t, m], i) => place(sPop(m), t, 0.22, { pan: -0.4 + i * 0.2 }));
    // 20,6–25 s : glissade sur la glace, petit scintillement à 25,2 s
    place(sSwish(2, 4.4), 20.6, 0.16, { pan: -0.5, pan2: 0.5 });
    [93, 97, 100].forEach((m, i) => place(sChime(m), 25.2 + i * 0.07, 0.12, { pan: 0.4 }));
    // 45,3 s : grondement ; 47,5 / 48,1 / 48,7 s : les trois éclats
    place(sRumble(), 45.3, 0.4);
    shard(47.5, 86, 0); shard(48.1, 89, 1); shard(48.7, 94, 2);
    // claques de papier
    [53.5, 56.0, 58.5].forEach((t, i) => place(sSlap(i), t, 0.32, { pan: [-0.3, 0.3, 0][i] }));
    // 64,5–66,5 s : papier qui volette ; 68,4 s : on ouvre la lettre ; 72 s : carillon chaud
    place(sFlutter(3, 2.0), 64.5, 0.15, { pan: 0.4, pan2: -0.2 });
    place(sRustle(4), 68.4, 0.18, { pan: 0.1 });
    bellHit(72.0, 79, 0.2);
    // 80–86 s : gribouillage ; coups de tampon ; cloche douce à 86,2 s
    place(sScribble(5, 6.0), 80.0, 0.12, { pan: 0.2 });
    [82.0, 83.3, 84.6, 85.9].forEach((t, i) => place(sThud(i), t, 0.36, { pan: -0.1 }));
    bellHit(86.2, 86, 0.2);
    // partie 2
    place(sChime(93), 94.5, 0.24, { pan: 0.2 });
    place(sSwish(6, 2.0), 104.5, 0.14, { pan: 0.4, pan2: -0.4 });
    bellHit(110.2, 74, 0.2);
    // partie 3 : le sapin clignote, puis la machine
    [86, 88, 90, 93, 95, 93, 98, 100, 102, 98, 105].forEach((m, i) => place(sChime(m), 114.5 + i * 0.25, 0.1, { pan: -0.6 + i * 0.12 }));
    place(sChime(98), 117.6, 0.22, { pan: 0.1 });
    const Tm = clock(126.0, 144);
    [1.25, 3, 4.5, 6, 7.25, 9, 10.5, 12, 13.5, 15].forEach((b, i) => place(sClank(i % 4), Tm(b), 0.16, { pan: i % 2 ? 0.35 : -0.25 }));
    for (let b = 7; b < 16; b += 0.5) place(sBeep(b % 1 ? (b >= 12 ? 76 : 77) : 81), Tm(b), 0.045, { pan: 0.4 });
    bellHit(133.2, 81, 0.18);
    // partie 4 : éclats, montée de carillons, vent, cloche grave du titre
    place(sChime(93), 139.5, 0.22, { pan: -0.2 });
    [[143.5, 95], [145.0, 98], [146.5, 102]].forEach(([t, m], i) => place(sChime(m), t, 0.2, { pan: -0.3 + i * 0.3 }));
    place(sWind(), 150.0, 0.42);
    bellHit(162.2, 62, 0.34);
    // partie 5 : feux d'artifice de la fête
    [199, 200.5, 202, 204, 206, 208].forEach((t, i) => place(sFirework(i), t, 0.22, { pan: [-0.5, 0.4, -0.2, 0.55, -0.45, 0.25][i] }));
  }

  /* =========================================================================
     6. CHAÎNE DE SORTIE, RENDU ET NIVEAU FINAL
     ========================================================================= */

  // réponse impulsionnelle : bruit qui décroît (~2,2 s), queue qui s'assombrit
  function makeImpulse(sec) {
    const r = rngFor('reverb'), n = Math.round(sec * SR), pre = Math.round(0.012 * SR);
    const chans = [new Float32Array(n), new Float32Array(n)];
    chans.forEach(ch => {
      let y = 0;
      for (let i = pre; i < n; i++) {
        const t = (i - pre) / SR;
        const x = (r() * 2 - 1) * Math.exp(-6.9 * t / (sec - 0.012));
        const a = 0.75 - 0.6 * Math.min(1, t / sec);
        y += a * (x - y);
        ch[i] = y * Math.min(1, t / 0.004);
      }
    });
    return toBuffer(chans[0], chans[1]);
  }

  // bus d'instrument : gain → panoramique → sortie sèche + envoi vers la réverbération
  // (dryLeaf / revLeaf : feuilles des arbres de mixage, une par bus)
  function makeBus(name, gain, pan, rev, dryLeaf, revLeaf) {
    const g = ctx.createGain();
    g.gain.value = (OPTS.only && OPTS.only !== name) ? 0 : gain;
    let out = g;
    if (pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
    out.connect(dryLeaf);
    const s = ctx.createGain(); s.gain.value = rev; out.connect(s); s.connect(revLeaf);
    return g;
  }

  // fondus de sécurité aux coupures : silence de B−0,3 s à B, remontée en 40 ms
  function scheduleFades(p) {
    p.setValueAtTime(1, 0);
    PARTS.forEach(B => {
      p.setValueAtTime(1, B - 1.0);
      p.setTargetAtTime(0, B - 1.0, 0.2);
      p.setValueAtTime(0, B - 0.3);
      p.setValueAtTime(0, B);
      p.linearRampToValueAtTime(1, B + 0.04);
    });
    p.setValueAtTime(1, DUR - 1.4);
    p.setTargetAtTime(0, DUR - 1.4, 0.3);
    p.setValueAtTime(0, DUR - 0.05);
  }

  function rmsOf(L, R) { let s = 0; for (let i = 0; i < L.length; i++) s += L[i] * L[i] + R[i] * R[i]; return Math.sqrt(s / (2 * L.length)); }
  function peakOf(L, R) { let m = 0; for (let i = 0; i < L.length; i++) { const a = Math.abs(L[i]), b = Math.abs(R[i]); if (a > m) m = a; if (b > m) m = b; } return m; }

  // limiteur à anticipation (4 ms) et relâchement exponentiel (120 ms) : aucune crête au-dessus de ceil
  function limit(L, R, ceil) {
    const n = L.length, look = Math.round(0.004 * SR), rel = Math.exp(-1 / (0.12 * SR));
    let env = null, hits = 0;
    for (let i = 0; i < n; i++) {
      const a = Math.max(Math.abs(L[i]), Math.abs(R[i]));
      if (a > ceil) {
        if (!env) env = new Float32Array(n).fill(1);
        hits++;
        const gq = ceil / a;
        for (let j = Math.max(0, i - look); j <= i; j++) {
          const gj = gq + (1 - gq) * (i - j) / look;
          if (gj < env[j]) env[j] = gj;
        }
      }
    }
    if (!env) return { hits: 0, minGain: 1, busy: 0 };
    let g = 1, gmin = 1, busy = 0;
    for (let i = 0; i < n; i++) {
      g = Math.min(env[i], 1 - (1 - g) * rel);
      if (g < gmin) gmin = g;
      if (g < 0.989) busy++;               // plus de 0,1 dB de réduction
      L[i] *= g; R[i] *= g;
    }
    return { hits, minGain: gmin, busy: busy / n };
  }

  // niveau final : recalage du niveau moyen, limiteur, puis garantie de crête ≤ −1 dBFS
  function finish(buf) {
    const L = buf.getChannelData(0), R = buf.getChannelData(1);
    const ceil = Math.pow(10, CEIL_DB / 20), target = Math.pow(10, TARGET_RMS_DB / 20);
    const info = { limitedSamples: 0, maxReductionDb: 0, timeLimited: 0 };
    for (let pass = 0; pass < 2; pass++) {
      const rms = rmsOf(L, R);
      if (!(rms > 0)) break;
      let g = target / rms;
      if (pass > 0) { if (g < Math.pow(10, 0.3 / 20)) break; g = Math.min(g, 1.5); }
      for (let i = 0; i < L.length; i++) { L[i] *= g; R[i] *= g; }
      const l = limit(L, R, ceil);
      info.limitedSamples += l.hits;
      info.maxReductionDb = Math.min(info.maxReductionDb, 20 * Math.log10(l.minGain));
      info.timeLimited = Math.max(info.timeLimited, l.busy);
    }
    const pk = peakOf(L, R);
    if (pk > ceil) { const s = ceil / pk; for (let i = 0; i < L.length; i++) { L[i] *= s; R[i] *= s; } }
    info.peakDb = 20 * Math.log10(peakOf(L, R));
    info.rmsDb = 20 * Math.log10(rmsOf(L, R));
    return info;
  }

  // rendu complet. opts (facultatif, pour le réglage) : { only: 'pad' } ne garde qu'un bus, { raw: true } saute le niveau final
  // Les appels simultanés sont mis en file (l'état du rendu est partagé).
  let chain = Promise.resolve();
  function render(opts) {
    const p = chain.then(() => renderNow(opts));
    chain = p.catch(() => {});
    return p;
  }
  async function renderNow(opts) {
    OPTS = opts || {};
    ctx = new OfflineAudioContext(2, SR * DUR, SR);
    rnd = mulberry32(20261225);
    CACHE = new Map();
    const nr = rngFor('souffle'), nd = new Float32Array(SR * 2);
    for (let i = 0; i < nd.length; i++) nd[i] = nr() * 2 - 1;
    NOISE = toBuffer(nd);
    FLUTE_WAVE = ctx.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0, 0, 0]), new Float32Array([0, 1, 0.22, 0.09, 0.035, 0.012, 0.005]));

    // mix → passe-haut (ménage sous 30 Hz) → compresseur → fondus de coupure → sortie
    DRY = ctx.createGain(); DRY.gain.value = MASTER;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 30; hp.Q.value = 0.7;
    // compresseur réglé en limiteur : n'agit que sur les crêtes des moments forts (genou dur, taux élevé)
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 2; comp.ratio.value = 20; comp.attack.value = 0.002; comp.release.value = 0.12;
    const fade = ctx.createGain();
    DRY.connect(hp); hp.connect(comp); comp.connect(fade); fade.connect(ctx.destination);
    scheduleFades(fade.gain);
    const conv = ctx.createConvolver(); conv.buffer = makeImpulse(2.2);
    REV = ctx.createGain(); REV.gain.value = 0.9;
    REV.connect(conv);

    // bus : [nom, gain, panoramique, envoi réverbération]
    const SPEC = [
      ['mbox', 0.30, 0.10, 0.30], ['cel', 0.28, -0.08, 0.32], ['glock', 0.20, 0.22, 0.30], ['pizz', 0.30, -0.12, 0.18],
      ['bass', 0.28, 0, 0.06], ['pad', 0.16, 0, 0.25], ['flute', 0.26, 0.05, 0.28], ['timp', 0.42, -0.05, 0.22],
      ['bells', 0.5, 0.3, 0.2], ['perc', 0.32, 0.18, 0.1], ['sfx', 0.55, 0, 0.14]
    ];
    const dryLeaves = voiceTree(DRY, SPEC.length + 1), revLeaves = voiceTree(REV, SPEC.length);
    conv.connect(dryLeaves[SPEC.length]);
    BUS = {};
    SPEC.forEach(([name, gain, pan, rev], i) => { BUS[name] = makeBus(name, gain, pan, rev, dryLeaves[i], revLeaves[i]); });

    // la partition, dans l'ordre du film (les notes vont dans la file, rien n'est encore créé)
    QUEUE = [];
    partIntro(); partSlide(); partGolem(); partMischief(); partLetter(); partDeparture();
    partYeti(); partGrumpy();
    partTree(); partMachine();
    partMessage(); partStorm(); partTitle();
    partConfront(); partApology(); partThaw(); partFestive(); partCredits();
    sfx();

    // attribution des voies (tri stable : ordre déterministe) : une voie n'accueille un nouvel événement
    // qu'une fois le précédent complètement arrêté, puis un arbre de mixage par bus
    const Q = QUEUE.sort((a, b) => a.t - b.t), busy = {};
    for (const r of Q) {
      const b = busy[r.bus] || (busy[r.bus] = []);
      let s = b.findIndex(u => u <= r.t - 0.002);
      if (s < 0) { s = b.length; b.push(0); }
      b[s] = r.t1; r.slot = s;
    }
    LEAVES = {};
    for (const name in BUS) LEAVES[name] = voiceTree(BUS[name], Math.max(1, (busy[name] || []).length));
    FilmMusic.voices = Object.fromEntries(Object.entries(busy).map(([k, v]) => [k, v.length]));

    // création des nœuds par fenêtres de 2 s, juste avant qu'ils ne sonnent
    const W = 2, LEAD = 0.25;
    let qi = 0;
    const flush = tEnd => { while (qi < Q.length && Q[qi].t < tEnd) { const r = Q[qi++]; r.fn(r); } };
    flush(W + LEAD);
    for (let ts = W; ts < DUR; ts += W) {
      const at = ts;
      ctx.suspend(at).then(() => { flush(at + W + LEAD); ctx.resume(); });
    }
    const buf = await ctx.startRendering();
    FilmMusic.lastInfo = OPTS.raw ? null : finish(buf);
    ctx = null; BUS = null; CACHE = null; DRY = null; REV = null; QUEUE = null; LEAVES = null;
    return buf;
  }

  window.FilmMusic = { DUR: DUR, render: render, lastInfo: null };
})();
