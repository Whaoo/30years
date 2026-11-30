// Les Monts Givrés : niveaux construits à partir de « tronçons » dessinés à la main.
// Le scénario du jour (graine = date de Paris) choisit les tronçons du milieu dans trois paliers
// de difficulté (facile, moyen, dur : toujours dans cet ordre, la difficulté monte au fil du niveau),
// la cachette du cadeau secret, celle du poisson doré et celles des flocons de givre : tout le monde a
// le même parcours le même jour, et il change le lendemain. Le début des niveaux 1 et 3 (tutoriel) reste fixe.
//
// Repère : sol à y = 390, écran de 800 × 450. Chaque tronçon commence et finit sur du sol.
// Flocon saute à 132 px (238 avec le double saut, 287 sur un ressort) et franchit environ 180 px d'un saut
// simple, 290 px avec le double saut ; l'écharpe (niveau 3) plane bien plus loin.
// Éléments (coordonnées relatives au tronçon) :
//   g  sol            { x, w }                       (un trou = absence de sol)
//   p  plateforme     { x, y, w, k: 'ice' | 'crack' | 'snow' }   (crack : s'effondre peu après qu'on s'y pose)
//   m  plateforme mobile { x, y, w, ax, ay, per, ph } (aller-retour de ±ax / ±ay en per secondes, déphasage ph en fraction)
//   b  bloc de neige  { x, y, w }                    (du haut y jusqu'au sol)
//   c  plafond        { x, w, y }                    (du haut de l'écran jusqu'à y)
//   s  pics           { x, w, y? }
//   sp ressort        { x, y? }
//   drip glaçon qui tombe en rythme { x, per, ph }   (grotte : il repousse et retombe toutes les per secondes)
//   f  poissons       { x, y, n, dx, arc? }
//   e  monstre        { k: 'snowman' | 'roller' | 'bat' | 'gull' | 'stal', x, y?, r? }  (stal : stalactite, pas un monstre)
//   pw flocon de givre (toujours là) ; pws : cachette possible d'un flocon de givre
//   sign panneau      { x, text, key? }
//   secret / gold     cachettes possibles du cadeau secret / du poisson doré { x, y }

export const GROUND = 390;

const G = (x, w) => ({ t: 'g', x, w });
const P = (x, y, w, k = 'ice') => ({ t: 'p', x, y, w, k });
const M = (x, y, w, ax, ay, per, ph = 0) => ({ t: 'm', x, y, w, ax, ay, per, ph });
const B = (x, y, w) => ({ t: 'b', x, y, w });
const C = (x, w, y) => ({ t: 'c', x, w, y });
const S = (x, w, y = GROUND) => ({ t: 's', x, w, y });
const SP = (x, y = GROUND) => ({ t: 'sp', x, y });
const DRIP = (x, per, ph = 0) => ({ t: 'drip', x, per, ph });
const F = (x, y, n, dx = 30, arc = 0) => ({ t: 'f', x, y, n, dx, arc });
const E = (k, x, y = GROUND, r = 0) => ({ t: 'e', k, x, y, r });
const PW = (x, y) => ({ t: 'pw', x, y });
const PWS = (x, y) => ({ t: 'pws', x, y });
const SIGN = (x, text, key = '') => ({ t: 'sign', x, text, key });
const SECRET = (x, y) => ({ t: 'secret', x, y });
const GOLD = (x, y) => ({ t: 'gold', x, y });

// ---------------------------------------------------------------- tutoriel (niveau 1, fixe)
const TUTO = [
    { w: 620, items: [G(0, 620), SIGN(110, 'avancer', '← →'), F(260, 360, 6, 34)] },
    { w: 560, items: [G(0, 560), SIGN(60, 'sauter', 'Espace'), B(230, 345, 60), F(200, 300, 4, 40, 40), B(420, 330, 60)] },
    { w: 620, items: [G(0, 620), SIGN(70, 'en l’air : double saut', '2× Espace'), B(300, 225, 70), F(300, 180, 3, 30), F(450, 360, 4)] },
    { w: 620, items: [G(0, 620), SIGN(60, 'glisser sous la glace', '↓ / Maj'), C(270, 120, 352), F(270, 372, 4, 32), GOLD(560, 300)] },
    { w: 700, items: [G(0, 700), SIGN(40, 'saute sur les monstres'), E('snowman', 440, GROUND, 80), F(330, 300, 3, 34)] },
    { w: 760, items: [G(0, 760), PW(150, 350), SIGN(200, 'boules de glace', 'X'), E('roller', 500, GROUND, 50), E('snowman', 660, GROUND, 40), F(460, 320, 3, 30)] }
];

// ---------------------------------------------------------------- vallée (niveau 1)
const VALLEY = [
    [ // facile
        { w: 560, items: [G(0, 200), G(330, 230), F(190, 300, 5, 30, 50)] },
        { w: 600, items: [G(0, 600), E('snowman', 300, GROUND, 120), F(160, 360, 3), F(420, 360, 3)] },
        { w: 640, items: [G(0, 640), S(250, 80), P(230, 300, 120), F(240, 260, 4), SECRET(290, 150)] },
        { w: 620, items: [G(0, 620), SP(200), P(330, 170, 180, 'snow'), F(350, 130, 5), SECRET(470, 120), E('snowman', 480, GROUND, 80)] },
        { w: 600, items: [G(0, 600), B(180, 320, 80), B(340, 260, 80), F(190, 280, 2, 40), F(350, 220, 2, 40), SECRET(380, 120)] }
    ],
    [ // moyen
        { w: 640, items: [G(0, 170), P(230, 340, 80), P(380, 300, 80), G(500, 140), F(240, 300, 2), F(390, 260, 2), GOLD(420, 200)] },
        { w: 600, items: [G(0, 600), C(220, 160, 352), F(220, 372, 5, 32), E('snowman', 470, GROUND, 60)] },
        { w: 680, items: [G(0, 680), E('roller', 280, GROUND, 90), E('roller', 500, GROUND, 80), F(200, 320, 3, 34), F(430, 300, 3, 34, 20), PWS(620, 340)] },
        { w: 700, items: [G(0, 170), M(240, 320, 100, 80, 0, 3.2), G(560, 140), F(220, 270, 5, 34, 20), GOLD(600, 300)] },
        { w: 660, items: [G(0, 150), P(200, 340, 70, 'crack'), P(320, 310, 70, 'crack'), P(440, 340, 70, 'crack'), G(570, 90), F(210, 300, 2), F(330, 270, 2), F(450, 300, 2)] },
        { w: 720, items: [G(0, 180), G(340, 380), E('snowman', 480, GROUND, 60), S(600, 56), F(230, 290, 4, 30, 40), PWS(420, 300)] }
    ],
    [ // dur
        { w: 680, items: [G(0, 680), M(160, 300, 80, 0, 70, 3.0), B(320, 150, 110), F(340, 110, 3, 34), E('snowman', 570, GROUND, 50), SECRET(375, 60)] },
        { w: 780, items: [G(0, 150), M(190, 330, 80, 70, 0, 2.8, 0), M(430, 290, 80, 70, 0, 2.8, 0.5), G(660, 120), F(200, 290, 3, 30), F(440, 250, 3, 30), GOLD(470, 190)] },
        { w: 740, items: [G(0, 740), S(170, 56), E('snowman', 300, GROUND, 50), S(400, 56), E('roller', 540, GROUND, 60), S(650, 42), F(180, 320, 2, 28), F(410, 320, 2, 28), PWS(300, 260)] },
        { w: 720, items: [G(0, 140), P(180, 330, 70, 'crack'), P(290, 270, 70, 'crack'), P(400, 210, 70, 'crack'), P(520, 270, 70, 'crack'), G(630, 90), F(190, 290, 2), F(300, 230, 2), F(410, 170, 2), SECRET(435, 110)] },
        { w: 700, items: [G(0, 700), SP(150), S(190, 270), P(330, 250, 90, 'snow'), F(200, 240, 8, 34, 60), E('roller', 610, GROUND, 40)] },
        { w: 760, items: [G(0, 170), G(330, 200), E('snowman', 430, GROUND, 50), G(690, 70), F(220, 300, 3, 30, 30), F(580, 300, 3, 30, 30), PWS(430, 250)] }
    ]
];

// ---------------------------------------------------------------- grotte de glace (niveau 2, sombre)
const CAVE = [
    [
        { w: 620, items: [G(0, 620), E('stal', 200, 40), E('stal', 330, 40), E('stal', 460, 40), F(180, 360, 9, 34)] },
        { w: 600, items: [G(0, 600), E('bat', 300, 190), F(220, 330, 5, 34, 30), GOLD(320, 120)] },
        { w: 640, items: [G(0, 640), C(170, 260, 352), F(180, 372, 7, 34), E('stal', 520, 40)] },
        { w: 600, items: [G(0, 600), E('snowman', 280, GROUND, 120), S(470, 60), F(200, 300, 4, 34, 40)] },
        { w: 620, items: [G(0, 620), B(200, 300, 90), E('stal', 330, 40), B(400, 250, 90), F(210, 260, 3), F(410, 210, 3), GOLD(445, 150)] }
    ],
    [
        { w: 620, items: [G(0, 140), P(190, 360, 70, 'crack'), P(320, 330, 70, 'crack'), P(450, 350, 70, 'crack'), G(560, 60), F(200, 320, 2), F(330, 290, 2), F(460, 310, 2)] },
        { w: 600, items: [G(0, 180), S(180, 240, 420), P(250, 320, 90), G(420, 180), F(260, 280, 3), SECRET(295, 170)] },
        { w: 640, items: [G(0, 140), P(170, 330, 70), P(300, 270, 70), P(430, 330, 70, 'crack'), G(540, 100), F(180, 290, 2), F(310, 230, 2), SECRET(330, 140)] },
        { w: 620, items: [G(0, 620), E('bat', 220, 170), E('bat', 450, 210), F(150, 360, 4), F(400, 360, 4), PWS(330, 330)] },
        { w: 680, items: [G(0, 680), DRIP(220, 2.4, 0), DRIP(340, 2.4, 0.25), DRIP(460, 2.4, 0.5), F(190, 360, 10, 32)] },
        { w: 700, items: [G(0, 160), M(230, 330, 100, 90, 0, 3.2), G(560, 140), E('stal', 610, 40), F(240, 290, 4, 30), PWS(640, 330)] }
    ],
    [
        { w: 720, items: [G(0, 720), C(150, 300, 352), DRIP(540, 2.0, 0), DRIP(620, 2.0, 0.5), F(160, 372, 8, 34), GOLD(660, 300)] },
        { w: 760, items: [G(0, 130), S(130, 520, 420), P(170, 330, 70, 'crack'), P(290, 300, 70, 'crack'), P(410, 330, 70, 'crack'), P(530, 300, 70, 'crack'), G(650, 110), E('bat', 350, 190), F(180, 290, 2), F(300, 260, 2), F(420, 290, 2), F(540, 260, 2)] },
        { w: 760, items: [G(0, 150), M(190, 320, 80, 0, 50, 2.6, 0), M(350, 270, 80, 0, 50, 2.6, 0.5), M(510, 320, 80, 0, 50, 2.6, 0), G(650, 110), F(200, 280, 2, 30), F(360, 230, 2, 30), F(520, 280, 2, 30), GOLD(390, 160)] },
        { w: 720, items: [G(0, 160), M(230, 330, 90, 90, 0, 3.4), G(580, 140), E('bat', 400, 200), F(240, 290, 4, 30), PWS(640, 330)] },
        { w: 720, items: [G(0, 720), E('stal', 200, 40), E('snowman', 330, GROUND, 70), E('stal', 430, 40), E('stal', 530, 40), E('roller', 630, GROUND, 50), F(170, 360, 4, 34), PWS(470, 300)] },
        { w: 700, items: [G(0, 700), B(160, 300, 80), DRIP(300, 2.2, 0), B(370, 260, 80), DRIP(510, 2.2, 0.5), B(580, 300, 70), F(170, 260, 2, 40), F(380, 220, 2, 40), SECRET(410, 150)] }
    ]
];

// ---------------------------------------------------------------- blizzard (niveau 3, vent et planeur)
const BLIZZ_TUTO = [
    { w: 640, items: [G(0, 640), SIGN(80, 'maintenir en l’air : l’écharpe plane', 'Espace'), F(250, 330, 6, 34, 30)] },
    { w: 640, items: [G(0, 220), G(540, 100), F(240, 280, 8, 36, 20), GOLD(380, 220)] }
];
const BLIZZ = [
    [
        { w: 680, items: [G(0, 180), P(330, 330, 60), G(560, 120), F(200, 290, 4, 34), F(420, 290, 4, 34), SECRET(360, 210)] },
        { w: 620, items: [G(0, 620), E('gull', 600, 250), S(300, 70), F(250, 300, 4, 34, 40)] },
        { w: 680, items: [G(0, 680), SP(160), P(260, 160, 160, 'snow'), F(280, 120, 5), SECRET(420, 100), E('snowman', 540, GROUND, 80)] },
        { w: 640, items: [G(0, 640), E('gull', 640, 230), E('gull', 900, 300), F(150, 360, 6, 34)] },
        { w: 620, items: [G(0, 620), C(240, 150, 352), F(240, 372, 5, 32), E('gull', 620, 260)] }
    ],
    [
        { w: 700, items: [G(0, 160), P(320, 300, 70, 'crack'), G(600, 100), F(200, 270, 4, 36), F(420, 270, 5, 36), GOLD(360, 230)] },
        { w: 660, items: [G(0, 200), S(200, 260, 430), P(300, 280, 80), G(460, 200), F(220, 260, 6, 34), SECRET(330, 160)] },
        { w: 660, items: [G(0, 660), B(170, 300, 90), B(330, 220, 90), F(180, 260, 2, 40), F(340, 180, 2, 40), E('snowman', 520, GROUND, 70)] },
        { w: 720, items: [G(0, 720), E('roller', 260, GROUND, 90), E('roller', 500, GROUND, 90), E('gull', 760, 240), F(200, 320, 4, 34), PWS(130, 330)] },
        { w: 920, items: [G(0, 160), M(420, 300, 90, 130, 0, 3.6), G(780, 140), F(220, 260, 10, 44, 30), PWS(830, 330)] },
        { w: 780, items: [G(0, 140), P(190, 320, 70, 'crack'), P(320, 260, 70, 'crack'), P(450, 200, 70, 'crack'), P(580, 280, 70, 'crack'), G(690, 90), F(200, 280, 2), F(330, 220, 2), F(460, 160, 2), SECRET(475, 110)] }
    ],
    [
        { w: 920, items: [G(0, 920), S(200, 440), E('gull', 900, 250), F(260, 250, 8, 44, 20), GOLD(420, 170)] },
        { w: 900, items: [G(0, 150), M(200, 320, 80, 60, 0, 2.4, 0), M(420, 280, 80, 0, 70, 2.4, 0.25), M(600, 320, 80, 60, 0, 2.4, 0.5), G(800, 100), F(210, 280, 2, 30), F(430, 200, 2, 30), F(610, 280, 2, 30), PWS(450, 150)] },
        { w: 760, items: [G(0, 760), SP(200), B(330, 150, 120), E('gull', 820, 230), E('snowman', 610, GROUND, 60), F(350, 110, 3, 34), PWS(260, 200)] },
        { w: 780, items: [G(0, 780), S(160, 56), E('roller', 300, GROUND, 60), S(420, 56), E('snowman', 570, GROUND, 50), S(690, 42), E('gull', 900, 260), F(170, 320, 2, 28), F(430, 320, 2, 28)] },
        { w: 860, items: [G(0, 150), P(260, 300, 60, 'crack'), P(470, 260, 60, 'crack'), G(700, 160), F(220, 260, 4, 40), F(480, 220, 3, 30), SECRET(500, 150)] },
        { w: 800, items: [G(0, 200), M(260, 300, 80, 90, 0, 3.0), E('gull', 700, 240), G(600, 200), E('roller', 700, GROUND, 50), F(240, 260, 4, 34)] }
    ]
];

// Arène du boss : un seul écran, deux corniches de neige pour souffler (hors de portée de la charge)
export const ARENA = { w: 800, items: [G(0, 800), P(20, 222, 80, 'snow'), P(700, 222, 80, 'snow'), PW(60, 196)] };
export const ARENA_POWER = [{ x: 60, y: 196 }, { x: 740, y: 196 }]; // où réapparaît le flocon de givre après un coup

export const LEVELS = [
    { id: 1, name: 'La vallée', theme: 'valley', fixed: TUTO, tiers: VALLEY, picks: [3, 4, 4], powers: 1, wind: false },
    { id: 2, name: 'La grotte de glace', theme: 'cave', fixed: [], tiers: CAVE, picks: [3, 4, 4], powers: 2, wind: false, dark: true },
    { id: 3, name: 'Le blizzard', theme: 'blizzard', fixed: BLIZZ_TUTO, tiers: BLIZZ, picks: [3, 4, 4], powers: 2, wind: true, glide: true }
];

export const START = { w: 260, items: [G(0, 260)] };
export const END = { w: 420, items: [G(0, 420), { t: 'flag', x: 260 }] };

// Assemble une liste de tronçons : liste plate d'éléments en coordonnées absolues + drapeaux de contrôle
export function assemble(chunks, rng, powers = 0) {
    const items = [];
    const checkpoints = [];
    const secrets = [];
    const golds = [];
    const slots = [];
    let x = 0;
    chunks.forEach((ch, i) => {
        if (i > 0 && i < chunks.length - 1 && i % 3 === 0) checkpoints.push(x + 40);
        ch.items.forEach((it) => {
            const a = { ...it, x: it.x + x };
            if (it.t === 'secret') secrets.push(a);
            else if (it.t === 'gold') golds.push(a);
            else if (it.t === 'pws') slots.push(a);
            else items.push(a);
        });
        x += ch.w;
    });
    // Une seule cachette retenue pour le cadeau secret et une pour le poisson doré ; quelques flocons de givre
    if (secrets.length) items.push({ ...rng.pick(secrets), t: 'gift' });
    if (golds.length) items.push({ ...rng.pick(golds), t: 'goldfish' });
    rng.shuffle(slots).slice(0, powers).forEach((sl) => items.push({ ...sl, t: 'pw' }));
    return { width: x, items, checkpoints };
}

export function buildLevel(level, rng) {
    const middle = level.tiers.flatMap((pool, i) => rng.shuffle(pool).slice(0, level.picks[i]));
    return assemble([START, ...level.fixed, ...middle, END], rng, level.powers);
}

// Pour les tests (window.monts) : un tronçon seul, entre le départ et l'arrivée
export function chunkLevel(levelIdx, tier, idx) {
    const pick = () => 0;
    const rng = { pick: (a) => a[pick()], shuffle: (a) => a.slice() };
    const ch = tier < 0 ? LEVELS[levelIdx].fixed[idx] : LEVELS[levelIdx].tiers[tier][idx];
    return assemble([START, ch, END], rng, 9);
}
