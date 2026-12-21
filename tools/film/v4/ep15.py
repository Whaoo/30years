# Épisode 15 · La Grande Glissade (porte du lundi 21 décembre, puzzle de glisse, 3 éclats) — 46,5 s
# La plus longue nuit, sous l'aurore ; trois éclats au loin sur la banquise ; Flocon glisse sur le lac jusqu'à la congère ;
# le titre ; les règles (les vrais mondes du jour) ; Mamie sur la glace ; le jeu.
import sys; sys.path.insert(0, '/home/claude/films')
from epkit import *

HERE = FILMS + 'ep15/'; DUR = 46.5
AURORE = (110, 235, 180)

# ---------------------------------------------------------------- S1 · la plus longue nuit, sous l'aurore
A = plate('s7', 'nuit', 200, 0.45)
FAR = [(180, 548, 2.0), (285, 512, 2.6), (375, 560, 3.2)]
def far(x, M, t, s):
    for px, py, t0 in FAR:
        a = ease((t - t0) / 0.8)
        if a > 0: X, Y = tf(M, px, py); eclat(x, X, Y, t + px, 0.8 * a, 0.42)
S1 = plate_shot(A, 'La plus longue nuit de l’année.', z=(1.0, 1.1), center=(700, 520), fx=far, fade_in=1.2, snow=(50, 81, 0.3))

# ---------------------------------------------------------------- S2 · Flocon glisse sur le lac jusqu'à la congère
B8 = plate('s8', 'nuit', 200, 0.45)
FLO = char_layer('flocon', 120, amb=(0.7, 0.74, 0.9), rim=(255, 220, 160), side=-1, rimk=0.6, flip=True)[0]
def drift_layer(k=2):
    s, c = surface(220 * k, 80 * k); c.scale(k, k)
    c.move_to(0, 78); c.curve_to(30, 20, 90, 6, 130, 18); c.curve_to(170, 28, 200, 50, 218, 78); c.close_path()
    g = cairo.LinearGradient(0, 10, 0, 78); g.add_color_stop_rgba(0, 0.92, 0.95, 1.0, 1); g.add_color_stop_rgba(1, 0.62, 0.7, 0.88, 1); c.set_source(g); c.fill()
    return cv2.resize(from_cairo(s), (220, 80), interpolation=cv2.INTER_AREA)
DRIFT = drift_layer()
X0, X1, YS, TS, TE = 120, 1340, 505, 0.8, 3.0                         # départ, arrivée (devant la congère), ligne, début, arrêt (en 1920 × 804)
def slide(x, M, t, s):
    DX, DY = tf(M, 1420, 528); dz = cv2.resize(DRIFT, None, fx=s * 1.5 * 1.2, fy=s * 1.5 * 1.2); over(x, dz, DX - dz.shape[1] / 2, DY - dz.shape[0])
    u = clamp((t - TS) / (TE - TS)); px = X0 + (X1 - X0) * (1 - (1 - u) ** 1.6)
    fz = cv2.resize(FLO, None, fx=s * 1.5, fy=s * 1.5)
    if TS < t < TE + 0.1:                                             # la traînée et les copies fantômes de la glissade
        for k in range(1, 6):
            qx = px - k * 55 * (1 - u) ** 0.5; X, Y = tf(M, qx, YS); over(x, fz, X - fz.shape[1] / 2, Y - fz.shape[0], 0.16 * (1 - k / 6))
        trail = [(tf(M, qx, YS)[0], tf(M, qx, YS)[1] - 3, 3, (210, 235, 255), 0.5) for qx in np.linspace(X0, px, 40)]
        add(x, glow_pts(trail, sigma=3), 1.0)
    bump = 0.0
    if t > TE: bump = 6 * math.exp(-(t - TE) * 8) * math.sin((t - TE) * 40)
    X, Y = tf(M, px - bump, YS); over(x, fz, X - fz.shape[1] / 2, Y - fz.shape[0])
    if t > TE:                                                        # la neige qui gicle contre la congère
        w = t - TE; pts = []
        r = np.random.default_rng(5)
        for k in range(26):
            a = r.uniform(-2.6, -0.5); v = r.uniform(60, 160); px2 = X1 + 30 + math.cos(a) * v * w; py2 = YS - 40 + math.sin(a) * v * w + 140 * w * w
            if w < 1.2: P = tf(M, px2, py2); pts.append((P[0], P[1], 2.5, (240, 248, 255), 1 - w / 1.2))
        if pts: add(x, glow_pts(pts, sigma=2), 1.3)
S2 = plate_shot(B8[:711, :1700], 'Au nord, trois éclats brillent de l’autre côté de la banquise.', z=(1.0, 1.04), center=(850, 380), fx=slide)

# ---------------------------------------------------------------- S3 · titre
S3 = title_shot('La Grande Glissade', 'ÉPISODE 15   ·   LUNDI 21 DÉCEMBRE', AURORE)

# ---------------------------------------------------------------- S4 · les règles, sur les vrais mondes du jour
TL = HERE + 'tl/'
CARDS = [int(v) for v in os.environ.get('CARDS', '6,21,48,72,90').split(',')]
LAB = ['La baie gelée', 'La glace fine', 'Les trous de pêche et les courants', 'Les glaçons', 'Le cœur de la banquise']
cards = [(load_rgb(TL + f'f{CARDS[k]:04d}.jpg'), 0.3 + 1.85 * k, f'Monde {k + 1} · {LAB[k]}') for k in range(5)]
S4 = rules_shot('LA GRANDE GLISSADE   ·   PUZZLE DE GLISSE', 'Glisse, rafle les paillettes, rejoins la balise.',
                [('Flocon file tout droit et ne s’arrête que contre un obstacle.', 1.0, None),
                 ('Ramasse toutes les paillettes d’étoile, puis la balise s’allume.', 2.4, None),
                 ('L’objectif affiché, c’est le nombre de coups minimal.', 3.8, (250, 214, 120)),
                 ('Annuler, recommencer, et trois indices pour toute la partie.', 5.2, None)],
                [('La baie gelée · rochers, neige, eau libre', 0.6, (170, 200, 230)), ('La glace fine · un seul passage', 2.4, (200, 230, 250)),
                 ('Trous de pêche et courants', 4.2, (90, 150, 220)), ('Les glaçons, qu’on pousse', 6.0, (150, 220, 240)), ('Le cœur de la banquise · et l’éclat', 7.8, (250, 214, 120))],
                'SCORE :  100 PAR PLAQUE  ·  PRÉCISION (100 AU COUP PRÈS)  ·  300 L’ÉCLAT  ·  TEMPS  ·  INDICES GARDÉS', cards, eye_col=(150, 230, 200), legend_y=300, foot_t=8.4)

# ---------------------------------------------------------------- S5 · Mamie sur la glace
WARM = np.zeros((CH, W, 3), np.float32); yy, xx = np.mgrid[0:CH, 0:W].astype(np.float32)
WARM += np.exp(-(((xx - 560) / 300) ** 2 + ((yy - 100) / 160) ** 2))[..., None] * np.float32([255, 200, 120]); WARM = np.clip(WARM * 0.3, 0, 255).astype(np.uint8)
S5 = dialog_shot(B8[:711, :1700], '— Sur la glace, on file jusqu’au bout. Réfléchis avant chaque poussée, mon grand.',
                 [dict(sprite='mamie', h=270, x=520, feet=480, amb=(0.7, 0.74, 0.92), rim=(255, 220, 160), side=1, talk=True, rimk=0.7),
                  dict(sprite='flocon', h=196, x=760, feet=486, amb=(0.7, 0.74, 0.92), rim=(255, 220, 160), side=-1, rimk=0.6)],
                 center=(640, 320), blur=1.6, dim=0.85, warm=WARM, snow=(70, 82, 0.4))

# ---------------------------------------------------------------- S6 · le jeu
S6 = game_shot(HERE + 'clip', 'La Grande Glissade  ·  puzzle de glisse  ·  2 essais officiels')

CUTS = [(S1, 0.0, 6.5), (S2, 6.5, 13.0), (S3, 13.0, 18.0), (S4, 18.0, 28.0), (S5, 28.0, 36.0), (S6, 36.0, DUR)]

def poster():
    """l'affiche : Flocon en pleine glissade sur le lac, sous les lampes"""
    sc = 720 / 804; big = cv2.resize(B8, (int(1920 * sc), 720), interpolation=cv2.INTER_AREA)
    ox = int(220 * sc); x = big[:, ox:ox + W].copy()
    M = np.float32([[sc, 0, -ox], [0, sc, 0]]); slide(x, M, 2.0, 0.8)
    x = (x * vignette(W, H, 0.35)).astype(np.uint8); return grain(x, 3)

if __name__ == '__main__': main(CUTS, DUR, HERE, 'ep15', poster)
