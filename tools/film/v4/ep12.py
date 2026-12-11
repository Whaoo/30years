# Épisode 12 · Le village en devinettes (porte du mercredi 16 décembre, énigmes) — 46,5 s
# La nuit sur le port ; un éclat tombe et se retrouve emballé ; des points d'interrogation montent des maisons ; le titre ;
# les règles (les vraies énigmes du jour) ; Mamie sort son carnet ; le jeu.
import sys; sys.path.insert(0, '/home/claude/films')
from epkit import *

HERE = FILMS + 'ep12/'; DUR = 46.5
VIOLET = (176, 128, 255)

def parcel(w, h, col, rib, k=2):
    d = int(h * 0.32); W_, H_ = w + d + 8, h + d + 16
    s, c = surface(W_ * k, H_ * k); c.scale(k, k); c.translate(3, 12 + d)
    dk = tuple(int(v * 0.78) for v in col); lt = tuple(min(255, int(v * 1.12)) for v in col)
    c.move_to(0, 0); c.line_to(d, -d); c.line_to(w + d, -d); c.line_to(w, 0); c.close_path(); rgb(c, lt); c.fill()
    c.move_to(w, 0); c.line_to(w + d, -d); c.line_to(w + d, h - d); c.line_to(w, h); c.close_path(); rgb(c, dk); c.fill()
    c.rectangle(0, 0, w, h); rgb(c, col); c.fill()
    rgb(c, rib); c.rectangle(w / 2 - 3, 0, 6, h); c.fill(); c.move_to(w / 2 - 3, 0); c.line_to(w / 2 - 3 + d, -d); c.line_to(w / 2 + 3 + d, -d); c.line_to(w / 2 + 3, 0); c.fill()
    return cv2.resize(from_cairo(s), (W_, H_), interpolation=cv2.INTER_AREA)
BOX = parcel(46, 34, (196, 150, 100), (240, 200, 90))

def mist(x, t, k=0.22, y0=0.45):
    """nappes de brume qui dérivent (deux couches, au quart de la taille)"""
    h, w = x.shape[:2]; q = 8
    if not hasattr(mist, 'n'):
        r = np.random.default_rng(12); mist.n = [cv2.resize(cv2.GaussianBlur(r.random((h // q, w // q * 2)).astype(np.float32), (0, 0), 6), (w * 2, h)) for _ in range(2)]
    out = np.zeros((h, w), np.float32)
    for j, nz in enumerate(mist.n):
        off = int((t * (14 + 10 * j)) % w); out += nz[:, off:off + w]
    grad = np.clip((np.arange(h, dtype=np.float32) / h - y0) / (1 - y0), 0, 1)[:, None]
    m = np.clip((out - 0.85) * 3.0, 0, 1) * grad * k
    lay = (m[..., None] * np.float32([150, 165, 210])).astype(np.uint8)
    return add(x, lay, 1.0)

# ---------------------------------------------------------------- S1 · un éclat tombe… et se retrouve emballé
A = plate('e12a', 'nuit', 200, 0.45)
LAND = (880, 440); T0 = 1.0
def fall(x, M, t, s):
    u = (t - T0) / 0.9; sx, sy = 1300, -80
    if 0 <= u < 1:
        e = u * u; pts = []
        for k in range(14):
            v = max(0.0, e - k * 0.035); X, Y = tf(M, sx + (LAND[0] - sx) * v, sy + (LAND[1] - sy) * v); pts.append((X, Y, (7 - k * 0.4) * s * 1.5, GOLD, 0.9 * (1 - k / 14)))
        add(x, glow_pts(pts, sigma=8), 1.0); X, Y = tf(M, sx + (LAND[0] - sx) * e, sy + (LAND[1] - sy) * e); eclat(x, X, Y, t, 0.9, 0.6)
    elif u >= 1:
        X, Y = tf(M, *LAND); w_ = clamp((t - T0 - 0.9) / 1.2); fl = math.exp(-(t - T0 - 0.9) * 2.5)
        if w_ < 1: eclat(x, X, Y, t, 0.9 * (1 - w_), 0.6)
        z = s * 1.6 * ease(clamp((t - T0 - 1.6) / 0.5))                 # le colis apparaît autour de la lumière
        if z > 0.02:
            im = cv2.resize(BOX, None, fx=z, fy=z, interpolation=cv2.INTER_AREA); over(x, im, X - im.shape[1] / 2, Y - im.shape[0] + 8 * z)
            add(x, glow_pts([(X, Y - 18 * z, 18 * z, GOLD, 0.35 + 0.15 * math.sin(t * 3))], sigma=6), 1.0)
        add(x, glow_pts([(X, Y, 40 * s * 1.5 * (0.4 + fl), (255, 225, 160), 0.5 * fl)], sigma=10), 1.0)
S1 = plate_shot(A, 'Un éclat est tombé dans la Grande Trieuse, qui l’a emballé dans un colis.', z=(1.0, 1.12), center=(900, 420), fx=lambda x, M, t, s: (fall(x, M, t, s), mist(x, t, 0.18, 0.5)), fade_in=1.0, cap=(1.4, 0.5))

# ---------------------------------------------------------------- S2 · des points d'interrogation montent des maisons
C = plate('e12c', 'nuit', 200, 0.45)
Q = [Txt('?', F('b', sz), (255, 214, 120)) for sz in (34, 44, 56)]
R = np.random.default_rng(16)
QS = [(R.uniform(0, 5.2), R.choice([520, 640, 760, 900, 1030, 1150, 1230, 380]) + R.uniform(-40, 40), R.uniform(560, 640), int(R.integers(3)), R.uniform(-1, 1)) for _ in range(16)]
def questions(x, M, t, s):
    for t0, x0, y0, k, ph in QS:
        u = (t - t0) / 2.6
        if not 0 <= u <= 1: continue
        X, Y = tf(M, x0 + 26 * math.sin(u * 5 + ph), y0 - 330 * u); a = math.sin(math.pi * u) ** 0.7
        Q[k].put(x, X, Y, 'm', a)
        add(x, glow_pts([(X, Y - 14, 16, (255, 200, 110), 0.25 * a)], sigma=8), 1.0)
    mist(x, t + 7, 0.2, 0.55)
S2 = plate_shot(C, 'Depuis, au port, plus personne ne répond sans poser une devinette.', z=(1.0, 1.06), center=(960, 500), fx=questions)

# ---------------------------------------------------------------- S3 · titre
S3 = title_shot('Le village en devinettes', 'ÉPISODE 12   ·   MERCREDI 16 DÉCEMBRE', VIOLET)

# ---------------------------------------------------------------- S4 · les règles, sur les vraies énigmes du jour
ST = HERE + 'st/'
cards = [(load_rgb(ST + 'f0000.jpg'), 0.3, 'Au port, chacun pose sa devinette'), (load_rgb(ST + 'f0001.jpg'), 2.6, 'La Cheffe Mouette · un rébus'),
         (load_rgb(ST + 'f0006.jpg'), 4.9, 'Gaspard · les allumettes'), (load_rgb(ST + 'f0011.jpg'), 7.2, 'Rosalie · la pesée')]
S4 = rules_shot('LE VILLAGE EN DEVINETTES   ·   ÉNIGMES', 'Cinq énigmes, et un colis à retrouver.',
                [('Rébus, allumettes, pesées, traversées, lanternes du quai…', 1.0, None),
                 ('Chaque erreur retire un quart de la valeur de l’énigme.', 2.6, (232, 170, 140)),
                 ('Cinq flocons d’indices pour toute l’enquête : un flocon gardé vaut 25 points.', 4.2, None),
                 ('Ton deuxième essai pose l’autre énigme de chaque habitant.', 5.8, None)],
                [('La Cheffe Mouette · la postière', 0.6, (240, 240, 236)), ('Gaspard · le gardien du phare', 2.9, (214, 78, 64)),
                 ('Rosalie · la poissonnière', 5.2, (150, 190, 230)), ('Odette · la passeuse', 6.2, (110, 170, 110)), ('Lucien · l’allumeur du port', 7.2, (234, 186, 64))],
                'SCORE :  100 À 250 PAR ÉNIGME  ·  25 PAR FLOCON GARDÉ  ·  1 PAR SECONDE SOUS 6 MINUTES', cards, eye_col=(190, 160, 240), legend_y=300, foot_t=8.0)

# ---------------------------------------------------------------- S5 · Mamie sort son carnet
B = plate('e12b', 'nuit', 200, 0.45)
MX, FX, FEET = 520, 760, 470
def notebook(k=2):
    s, c = surface(90 * k, 70 * k); c.scale(k, k); c.translate(45, 38); c.rotate(-0.12)
    for sgn in (-1, 1):
        c.move_to(0, -22); c.curve_to(sgn * 14, -26, sgn * 30, -24, sgn * 38, -22); c.line_to(sgn * 38, 22); c.curve_to(sgn * 30, 20, sgn * 14, 18, 0, 22); c.close_path()
        rgb(c, (246, 240, 222)); c.fill_preserve(); rgb(c, (120, 100, 80)); c.set_line_width(1.2); c.stroke()
        for j in range(4): c.move_to(sgn * 6, -12 + j * 8); c.line_to(sgn * (30 - 4 * (j % 2)), -12 + j * 8); rgb(c, (110, 120, 150), 0.7); c.set_line_width(1); c.stroke()
    rgb(c, (200, 60, 60)); c.arc(20, -2, 6, 0, 6.3); c.set_line_width(1.6); c.stroke()
    return cv2.resize(from_cairo(s), (90, 70), interpolation=cv2.INTER_AREA)
def lantern(k=2):
    s, c = surface(40 * k, 64 * k); c.scale(k, k); c.translate(20, 10)
    rgb(c, (50, 44, 40)); c.set_line_width(2); c.arc(0, -2, 6, math.pi, 0); c.stroke()
    c.rectangle(-10, 4, 20, 4); c.fill(); c.rectangle(-8, 8, 16, 26); rgb(c, (255, 214, 130)); c.fill(); rgb(c, (50, 44, 40)); c.set_line_width(1.6); c.rectangle(-8, 8, 16, 26); c.stroke()
    c.rectangle(-10, 34, 20, 5); c.fill()
    return cv2.resize(from_cairo(s), (40, 64), interpolation=cv2.INTER_AREA)
NB, LT = notebook(), lantern()
WARM = np.zeros((CH, W, 3), np.float32); yy, xx = np.mgrid[0:CH, 0:W].astype(np.float32)
WARM += np.exp(-(((xx - FX - 60) / 230) ** 2 + ((yy - FEET + 120) / 180) ** 2))[..., None] * np.float32([255, 170, 90]); WARM = np.clip(WARM * 0.45, 0, 255).astype(np.uint8)
def props(x, M, t, z, layer):
    if layer == 'arriere':
        add(x, warp(WARM, M), 0.8 + 0.1 * math.sin(t * 9) * math.sin(t * 4))
        return
    X, Y = tf(M, MX + 66, FEET - 120); nb = cv2.resize(NB, None, fx=z, fy=z); over(x, nb, X - nb.shape[1] / 2, Y - nb.shape[0] / 2 + 1.5 * math.sin(t * 2))
    X, Y = tf(M, FX + 62, FEET - 112); lt = cv2.resize(LT, None, fx=z, fy=z); over(x, lt, X - lt.shape[1] / 2, Y - lt.shape[0] / 2)
    add(x, glow_pts([(X, Y + 4, 30, (255, 190, 100), 0.6 + 0.08 * math.sin(t * 11))], sigma=10), 1.0)
    for k in range(3):                                                # trois petits « ? » au-dessus du carnet
        u = ((t * 0.35 + k / 3) % 1); Q[0].put(x, tf(M, MX + 40 + 30 * k, 0)[0], tf(M, 0, FEET - 210 - 90 * u)[1], 'm', math.sin(math.pi * u) * 0.8)
S5 = dialog_shot(B, '— Cinq habitants, cinq devinettes… Je sors mon carnet, Flocon : on va retrouver ce colis.',
                 [dict(sprite='mamie', h=270, x=MX, feet=FEET, amb=(0.62, 0.66, 0.86), rim=(255, 190, 120), side=1, talk=True, rimk=0.7),
                  dict(sprite='flocon', h=196, x=FX, feet=FEET + 6, amb=(0.62, 0.66, 0.86), rim=(255, 190, 120), side=1, rimk=1.0)],
                 center=(640, 300), blur=1.4, dim=0.85, props=props, snow=(70, 58, 0.4))

# ---------------------------------------------------------------- S6 · le jeu
S6 = game_shot(HERE + 'clip', 'Le village en devinettes  ·  énigmes  ·  2 essais officiels')

CUTS = [(S1, 0.0, 6.5), (S2, 6.5, 13.0), (S3, 13.0, 18.0), (S4, 18.0, 28.0), (S5, 28.0, 36.0), (S6, 36.0, DUR)]

if __name__ == '__main__': main(CUTS, DUR, HERE, 'ep12')
