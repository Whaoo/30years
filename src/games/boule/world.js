// La grande boule : le village du jour (tiré de la graine), en coordonnées « monde ».
// Grande rue horizontale, trois rues verticales, la place à l'est (arrivée), le départ à l'ouest.
// Maisons, sapins, plaques de glace et objets sont placés par rejet (jamais sur une rue ni sur la place).

export const WW = 2400;
export const WH = 1500;
export const CELL = 50;
export const GW = WW / CELL;
export const GH = WH / CELL;

// Objets à coller dans la boule : `need` = rayon minimal de la boule pour l'emporter
export const KINDS = {
    bonnet: { size: 16, need: 18, pts: 20, label: 'bonnet' },
    moufle: { size: 14, need: 18, pts: 20, label: 'moufle' },
    poisson: { size: 18, need: 22, pts: 25, label: 'poisson' },
    seau: { size: 24, need: 34, pts: 50, label: 'seau' },
    cadeau: { size: 26, need: 38, pts: 70, label: 'cadeau' },
    luge: { size: 34, need: 50, pts: 100, label: 'luge' },
    bonhomme: { size: 44, need: 66, pts: 160, label: 'bonhomme' },
    banc: { size: 50, need: 78, pts: 200, label: 'banc' },
    sapinou: { size: 58, need: 92, pts: 300, label: 'petit sapin' }
};
const WEIGHTS = [['bonnet', 9], ['moufle', 8], ['poisson', 7], ['seau', 6], ['cadeau', 6], ['luge', 4], ['bonhomme', 3], ['banc', 2], ['sapinou', 2]];

const overlapRect = (a, b, pad = 0) => a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;
const circleRect = (cx, cy, r, b) => {
    const nx = Math.max(b.x, Math.min(cx, b.x + b.w));
    const ny = Math.max(b.y, Math.min(cy, b.y + b.h));
    return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r;
};

export function makeWorld(rng) {
    const mainY = rng.int(640, 860);
    const roads = [{ x: 0, y: mainY - 70, w: WW, h: 140 }];
    const vxs = [rng.int(520, 700), rng.int(1060, 1280), rng.int(1600, 1820)];
    vxs.forEach((x) => roads.push({ x: x - 55, y: 0, w: 110, h: WH }));
    const square = { x: WW - 250, y: mainY, r: 200 };
    const start = { x: 170, y: mainY };
    const clearOf = (cx, cy, r) => Math.hypot(cx - square.x, cy - square.y) > square.r + r + 40 && Math.hypot(cx - start.x, cy - start.y) > 190 + r;

    const houses = [];
    for (let tries = 0; houses.length < 30 && tries < 900; tries++) {
        const w = rng.int(130, 210);
        const h = rng.int(100, 150);
        const b = { x: rng.int(30, WW - w - 30), y: rng.int(30, WH - h - 30), w, h };
        if (roads.some((r) => overlapRect(b, r, 26))) continue;
        if (houses.some((o) => overlapRect(b, o, 70))) continue;
        if (!clearOf(b.x + w / 2, b.y + h / 2, Math.max(w, h) / 2)) continue;
        b.roof = rng.pick(['#c8463a', '#2f55c4', '#7a3fc0', '#1d8f7c', '#d9822b']);
        b.wall = rng.pick(['#f3d9b6', '#e9cfe0', '#d7e6ef', '#f1e3a6']);
        houses.push(b);
    }
    const onRoad = (x, y, r) => roads.some((rd) => circleRect(x, y, r + 8, rd));
    const inHouse = (x, y, r) => houses.some((b) => circleRect(x, y, r + 16, b));

    const trees = [];
    for (let tries = 0; trees.length < 46 && tries < 900; tries++) {
        const r = rng.int(20, 30);
        const x = rng.int(40, WW - 40);
        const y = rng.int(40, WH - 40);
        if (onRoad(x, y, r) || inHouse(x, y, r) || !clearOf(x, y, r)) continue;
        if (trees.some((t) => Math.hypot(t.x - x, t.y - y) < t.r + r + 60)) continue;
        trees.push({ x, y, r });
    }
    const ice = [];
    for (let tries = 0; ice.length < 6 && tries < 400; tries++) {
        const r = rng.int(60, 110);
        const x = rng.int(300, WW - 500);
        const y = rng.int(100, WH - 100);
        if (onRoad(x, y, r * 0.6) || inHouse(x, y, r) || !clearOf(x, y, r)) continue;
        if (trees.some((t) => Math.hypot(t.x - x, t.y - y) < r + t.r)) continue;
        ice.push({ x, y, r });
    }

    // neige par case : 1 dans les jardins, tassée sur les rues et la place, rien sur la glace
    const snow = new Float32Array(GW * GH).fill(1);
    for (let j = 0; j < GH; j++) {
        for (let i = 0; i < GW; i++) {
            const cx = (i + 0.5) * CELL;
            const cy = (j + 0.5) * CELL;
            if (roads.some((rd) => circleRect(cx, cy, 1, rd))) snow[j * GW + i] = 0.3;
            if (Math.hypot(cx - square.x, cy - square.y) < square.r) snow[j * GW + i] = 0.35;
            if (ice.some((p) => Math.hypot(cx - p.x, cy - p.y) < p.r * 0.85)) snow[j * GW + i] = 0;
        }
    }

    const objects = [];
    const total = WEIGHTS.reduce((a, [, w]) => a + w, 0);
    for (let tries = 0; objects.length < 70 && tries < 1500; tries++) {
        let pick = rng.next() * total;
        let kind = 'bonnet';
        for (const [k, w] of WEIGHTS) {
            if ((pick -= w) < 0) {
                kind = k;
                break;
            }
        }
        const K = KINDS[kind];
        const x = rng.int(80, WW - 80);
        // les gros objets plutôt à l'est : il faut avoir grossi pour les atteindre
        const minX = K.need > 60 ? 900 : K.need > 36 ? 450 : 260;
        if (x < minX) continue;
        const y = rng.int(60, WH - 60);
        if (inHouse(x, y, K.size) || !clearOf(x, y, K.size)) continue;
        if (K.size > 30 && onRoad(x, y, K.size * 0.4)) continue;
        if (trees.some((t) => Math.hypot(t.x - x, t.y - y) < t.r + K.size + 20)) continue;
        if (objects.some((o) => Math.hypot(o.x - x, o.y - y) < o.size + K.size + 30)) continue;
        objects.push({ kind, label: K.label, x, y, size: K.size, need: K.need, pts: K.pts, rot: rng.range(-0.4, 0.4), stuck: false });
    }
    return { mainY, roads, vxs, square, start, houses, trees, ice, snow, objects };
}

export function cellAt(x, y) {
    const i = Math.floor(x / CELL);
    const j = Math.floor(y / CELL);
    if (i < 0 || j < 0 || i >= GW || j >= GH) return -1;
    return j * GW + i;
}
