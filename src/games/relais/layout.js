// Deux mises en page de « Relais Express » : paysage (800 × 450, ordinateur et tablette) et portrait (450 × 800, téléphone).
// Tout le dessin et tous les gestes passent par ces repères : rien n'est placé en dur ailleurs.

export const LAND = {
    W: 800,
    H: 450,
    portrait: false,
    hudH: 36,
    zone: { x: 0, y: 36, w: 428, h: 226 },
    counterY: 214,
    counterH: 48,
    spots: [80, 214, 348],
    spotW: 134,
    feetY: 246,
    penH: 112,
    bubbleY: 44,
    bubbleH: 64,
    icon: 36,
    dehors: { x: 8, y: 268, w: 416, h: 28 },
    board: { x: 442, y: 46, cell: 50 },
    bag: { x: 72, y: 368, r: 46 },
    bin: { x: 386, y: 378, r: 34 },
    radio: { x: 136, y: 304, w: 206, h: 138 },
    lockers: { x: 446, y: 344, size: 46, gap: 6 },
    mamie: { x: 602, y: 322, w: 190, h: 96 }
};

export const PORT = {
    W: 450,
    H: 800,
    portrait: true,
    hudH: 50,
    zone: { x: 0, y: 50, w: 450, h: 222 },
    counterY: 226,
    counterH: 46,
    spots: [76, 225, 374],
    spotW: 148,
    feetY: 252,
    penH: 112,
    bubbleY: 58,
    bubbleH: 64,
    icon: 38,
    dehors: { x: 10, y: 276, w: 430, h: 28 },
    board: { x: 15, y: 314, cell: 60 },
    bag: { x: 64, y: 704, r: 50 },
    bin: { x: 388, y: 696, r: 36 },
    banner: { x: 12, y: 274, w: 426, h: 44 },
    lockers: { x: 136, y: 738, size: 46, gap: 8 },
    mamie: { x: 128, y: 632, w: 200, h: 82 }
};

// un téléphone tenu droit (ou une fenêtre bien plus haute que large) joue en portrait
export function wantsPortrait() {
    if (typeof window === 'undefined') return false;
    const w = window.innerWidth || 800;
    const h = window.innerHeight || 450;
    return h > w * 1.15;
}
