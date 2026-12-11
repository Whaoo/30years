# Épisode 14 · La grande tournée (porte du vendredi 18 décembre, Chronoflocon) — 46,5 s
# L'heure bleue sur le port ; les lignes du réseau s'allument vers les autres îles ; un bateau quitte le ponton, un avion passe ;
# le titre ; les règles (les vraies tournées du jour) ; Mamie sur le ponton ; le jeu.
import sys; sys.path.insert(0, '/home/claude/films')
from epkit import *

HERE = FILMS + 'ep14/'; DUR = 46.5
GOLDARC = (255, 196, 90)

def bezier(p0, p1, p2, n=60):
    u = np.linspace(0, 1, n)[:, None]; return (1 - u) ** 2 * np.float32(p0) + 2 * (1 - u) * u * np.float32(p1) + u ** 2 * np.float32(p2)

# ---------------------------------------------------------------- S1 · les lignes du réseau s'allument
A = plate('e14a', 'soir', 205, 0.45)
ROUTES = [  # (courbe en 1920 × 804, couleur, départ, sorte)
    (bezier((930, 560), (1400, 700), (1935, 560)), (130, 200, 255), 1.0, 'bateau'),
    (bezier((1390, 250), (1650, 110), (1935, 140)), (255, 150, 200), 1.6, 'avion'),
    (bezier((900, 575), (1000, 760), (1300, 820)), (130, 200, 255), 2.2, 'bateau'),
    (bezier((1450, 360), (1700, 430), (1935, 400)), (255, 220, 140), 2.8, 'train')]
def network(x, M, t, s):
    lay = np.zeros_like(x); pts = []
    for P, col, t0, kind in ROUTES:
        u = clamp((t - t0) / 1.4)
        if u <= 0: continue
        n = max(2, int(len(P) * u)); Q = np.array([tf(M, *p) for p in P[:n]], np.float32)
        if kind == 'avion':
            for k in range(0, n - 1, 3): cv2.line(lay, tuple((Q[k] * 16).astype(int)), tuple((Q[min(k + 1, n - 1)] * 16).astype(int)), col, 2, cv2.LINE_AA, 4)
        elif kind == 'train':
            cv2.polylines(lay, [(Q * 16).astype(np.int32)], False, col, 3, cv2.LINE_AA, 4)
        else:
            for k in range(0, n - 1, 2): cv2.line(lay, tuple((Q[k] * 16).astype(int)), tuple((Q[min(k + 1, n - 1)] * 16).astype(int)), col, 2, cv2.LINE_AA, 4)
        if u >= 1:                                                    # un véhicule (un point de lumière) qui parcourt la ligne
            for j in range(2):
                v = ((t - t0 - 1.4) * 0.18 + j * 0.5) % 1; X, Y = Q[int(v * (len(Q) - 1))]; pts.append((X, Y, 6, col, 0.9))
    add(x, cv2.GaussianBlur(lay, (0, 0), 3), 1.2); add(x, lay, 1.0)
    if pts: add(x, glow_pts(pts, sigma=5), 1.3)
S1 = plate_shot(A, 'Avant Noël, tout le réseau de l’archipel doit tourner.', z=(1.0, 1.08), center=(1150, 430), fx=network, fade_in=1.0, snow=(50, 71, 0.3))

# ---------------------------------------------------------------- S2 · un bateau quitte le ponton, un avion passe
Bq = plate('e14b', 'soir', 205, 0.45)
def boat_layer(k=2):
    s, c = surface(120 * k, 80 * k); c.scale(k, k); c.translate(60, 56)
    c.move_to(-46, -10); c.line_to(46, -10); c.line_to(34, 10); c.line_to(-38, 10); c.close_path(); rgb(c, (200, 50, 50)); c.fill()
    c.rectangle(-46, -14, 92, 5); rgb(c, (240, 240, 240)); c.fill()
    c.rectangle(-20, -34, 34, 20); rgb(c, (236, 232, 224)); c.fill(); c.rectangle(-14, -30, 8, 7); c.rectangle(0, -30, 8, 7); rgb(c, (255, 214, 120)); c.fill()
    c.rectangle(14, -44, 6, 12); rgb(c, (60, 60, 70)); c.fill()
    for j in range(3): c.rectangle(-40 + j * 12, -24, 10, 9); rgb(c, [(196, 150, 100), (86, 128, 214), (234, 186, 64)][j]); c.fill()
    return cv2.resize(from_cairo(s), (120, 80), interpolation=cv2.INTER_AREA)
def plane_layer(k=2):
    s, c = surface(150 * k, 60 * k); c.scale(k, k); c.translate(75, 30)
    c.move_to(-60, 0); c.curve_to(-50, -9, 40, -9, 58, -2); c.line_to(60, 3); c.curve_to(40, 8, -50, 8, -60, 0); rgb(c, (238, 240, 246)); c.fill()
    c.move_to(-48, -2); c.line_to(-62, -22); c.line_to(-52, -22); c.line_to(-36, -3); c.fill()
    c.move_to(-6, 0); c.line_to(-26, 22); c.line_to(-14, 22); c.line_to(14, 2); rgb(c, (220, 224, 234)); c.fill()
    c.rectangle(-50, -1, 104, 3); rgb(c, (200, 50, 50)); c.fill()
    for j in range(6): c.arc(-30 + j * 12, -3, 1.8, 0, 6.3); rgb(c, (255, 220, 140)); c.fill()
    return cv2.resize(from_cairo(s), (150, 60), interpolation=cv2.INTER_AREA)
BOAT, PLANE = boat_layer(), plane_layer()
def traffic(x, M, t, s):
    u = clamp(t / 6.5); bx, by = 1530 + 330 * ease(u), 380 + 50 * u
    X, Y = tf(M, bx, by); im = cv2.resize(BOAT, None, fx=s * 1.5 * 1.25, fy=s * 1.5 * 1.25); over(x, im, X - im.shape[1] / 2, Y - im.shape[0])
    add(x, glow_pts([(X - 4, Y - 26 * s * 1.5, 10, (255, 200, 120), 0.6)], sigma=6), 1.0)
    wk = [(X - 60 * s * 1.5 - k * 14, Y - 2 + 2 * math.sin(k + t * 3), 4, (220, 230, 255), 0.35 * (1 - k / 8)) for k in range(8)]; add(x, glow_pts(wk, sigma=3), 1.0)
    px, py = -200 + 380 * t, 120 - 14 * t; X, Y = tf(M, px, py); im = cv2.resize(PLANE, None, fx=s * 1.5 * 0.7, fy=s * 1.5 * 0.7); over(x, im, X - im.shape[1] / 2, Y - im.shape[0] / 2)
    if int(t * 2.5) % 2 == 0: add(x, glow_pts([(X + 40 * s, Y + 2, 6, (255, 70, 60), 1.0)], sigma=3), 1.4)
S2 = plate_shot(Bq, 'Trains, bateaux, avions : tout doit partir à l’heure.', z=(1.0, 1.05), center=(1300, 360), fx=traffic)

# ---------------------------------------------------------------- S3 · titre
S3 = title_shot('La grande tournée', 'ÉPISODE 14   ·   VENDREDI 18 DÉCEMBRE', GOLDARC)

# ---------------------------------------------------------------- S4 · les règles, sur les vraies tournées du jour
TL = HERE + 'tl/'
cards = [(load_rgb(TL + 'f0024.jpg'), 0.3, 'Matin · relier les cinq îles'), (load_rgb(TL + 'f0048.jpg'), 2.6, 'Entre deux tournées · un renfort à choisir'),
         (load_rgb(TL + 'f0072.jpg'), 4.9, 'Midi · une panne : clique dessus'), (load_rgb(TL + 'f0088.jpg'), 7.2, 'Midi · un iceberg bloque le chenal')]
S4 = rules_shot('CHRONOFLOCON   ·   GRAND JEU', 'Relie les îles : les colis font le reste.',
                [('Glisse d’une île à l’autre pour ouvrir une liaison.', 1.0, None),
                 ('Train sur la banquise, bateau sur les chenaux, avion entre les pistes.', 2.2, None),
                 ('Pannes, icebergs, ponts fendus : il faut agir vite.', 4.2, (232, 170, 140)),
                 ('Si l’humeur tombe à zéro, la tournée déraille.', 5.6, (232, 170, 140))],
                [('Matin · 50 s, cinq îles et un tutoriel', 0.6, (250, 214, 120)), ('Midi · 70 s, les îles Étoile et Cadeau', 2.9, (255, 210, 63)),
                 ('Soir · 80 s, l’heure de pointe et l’île Aurore', 5.2, (123, 224, 163))],
                'SCORE :  (COLIS × 15 + RAPIDITÉ + EXPRESS × 50) × L’HUMEUR  ·  + 150 SI LE TRAÎNEAU JOKER EST GARDÉ', cards, eye_col=(250, 200, 110), legend_y=312)

# ---------------------------------------------------------------- S5 · Mamie sur le ponton
Cd = plate('e14c', 'soir', 205, 0.45)
MX, FX, FEET = 560, 790, 500
def parcel(w, h, col, rib, k=2):
    d = int(h * 0.32); W_, H_ = w + d + 8, h + d + 16
    s, c = surface(W_ * k, H_ * k); c.scale(k, k); c.translate(3, 12 + d)
    dk = tuple(int(v * 0.78) for v in col); lt = tuple(min(255, int(v * 1.12)) for v in col)
    c.move_to(0, 0); c.line_to(d, -d); c.line_to(w + d, -d); c.line_to(w, 0); c.close_path(); rgb(c, lt); c.fill()
    c.move_to(w, 0); c.line_to(w + d, -d); c.line_to(w + d, h - d); c.line_to(w, h); c.close_path(); rgb(c, dk); c.fill()
    c.rectangle(0, 0, w, h); rgb(c, col); c.fill(); rgb(c, rib); c.rectangle(w / 2 - 3, 0, 6, h); c.fill()
    return cv2.resize(from_cairo(s), (W_, H_), interpolation=cv2.INTER_AREA)
STACK = [(parcel(52, 40, (196, 150, 100), (200, 50, 50)), 340, FEET), (parcel(46, 34, (86, 128, 214), (250, 250, 250)), 350, FEET - 40), (parcel(40, 30, (234, 186, 64), (200, 50, 50)), 344, FEET - 74),
         (parcel(48, 36, (110, 170, 110), (214, 70, 64)), 290, FEET)]
WARM = np.zeros((CH, W, 3), np.float32); yy, xx = np.mgrid[0:CH, 0:W].astype(np.float32)
WARM += np.exp(-(((xx - 960) / 260) ** 2 + ((yy - 330) / 200) ** 2))[..., None] * np.float32([255, 170, 90]); WARM = np.clip(WARM * 0.35, 0, 255).astype(np.uint8)
def props(x, M, t, z, layer):
    if layer == 'arriere':
        add(x, warp(WARM, M), 0.9); return
    for im, px, py in STACK:
        X, Y = tf(M, px, py); iz = cv2.resize(im, None, fx=z * 1.3, fy=z * 1.3); over(x, iz, X - iz.shape[1] / 2, Y - iz.shape[0])
S5 = dialog_shot(Cd, '— Dernière grande tournée avant les vacances. On compte sur toi.',
                 [dict(sprite='mamie', h=270, x=MX, feet=FEET, amb=(0.78, 0.72, 0.88), rim=(255, 190, 120), side=1, talk=True, rimk=0.9),
                  dict(sprite='flocon', h=196, x=FX, feet=FEET + 6, amb=(0.78, 0.72, 0.88), rim=(255, 190, 120), side=1, rimk=0.8)],
                 center=(640, 320), blur=1.4, dim=0.9, props=props, snow=(60, 64, 0.35))

# ---------------------------------------------------------------- S6 · le jeu
S6 = game_shot(HERE + 'clip', 'Chronoflocon  ·  grand jeu  ·  2 essais officiels')

CUTS = [(S1, 0.0, 6.5), (S2, 6.5, 13.0), (S3, 13.0, 18.0), (S4, 18.0, 28.0), (S5, 28.0, 36.0), (S6, 36.0, DUR)]

def poster():
    big = cv2.resize(A, (int(1920 * 720 / 804), 720), interpolation=cv2.INTER_AREA)
    ox = 300; x = big[:, ox:ox + W].copy(); s = 720 / 804
    M = np.float32([[s, 0, -ox], [0, s, 0]]); network(x, M, 6.0, s)
    x = (x * vignette(W, H, 0.35)).astype(np.uint8); return grain(x, 3)

if __name__ == '__main__': main(CUTS, DUR, HERE, 'ep14', poster)
