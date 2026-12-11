# Épisode 16 · La descente du fort (porte du mardi 22 décembre, la piste du Golem, circuit n° 4) — 46,5 s
# Le fort du Golem sous l'aurore et la route de glace qui dévale la montagne ; la pente, le vent ; le titre ;
# les règles (les vraies images de la piste) ; Mamie et Flocon au départ ; la course.
import sys; sys.path.insert(0, '/home/claude/films')
from epkit import *

HERE = FILMS + 'ep16/'; DUR = 46.5
ROSE = (255, 150, 170)

# ---------------------------------------------------------------- S1 · la route de glace qui dévale depuis le fort
A = plate('s7', 'nuit', 200, 0.45)
ROAD = np.array([(960, 250), (1120, 330), (880, 410), (1130, 500), (900, 590), (1080, 680), (980, 760)], np.float32)
def road_pts(n=200):
    seg = np.hypot(*np.diff(ROAD, axis=0).T); L = np.concatenate([[0], np.cumsum(seg)]); d = np.linspace(0, L[-1], n)
    return np.stack([np.interp(d, L, ROAD[:, 0]), np.interp(d, L, ROAD[:, 1])], 1)
RP = road_pts()
def road(x, M, t, s):
    u = clamp((t - 1.0) / 2.6); n = max(2, int(len(RP) * u)); Q = np.array([tf(M, *p) for p in RP[:n]], np.float32)
    lay = np.zeros_like(x)
    for k in range(0, n - 1, 2): cv2.line(lay, tuple((Q[k] * 16).astype(int)), tuple((Q[k + 1] * 16).astype(int)), (190, 230, 255), 2, cv2.LINE_AA, 4)
    add(x, cv2.GaussianBlur(lay, (0, 0), 3), 1.1); add(x, lay, 0.9)
    X, Y = tf(M, 960, 230); add(x, glow_pts([(X, Y, 26, (140, 200, 255), 0.5 + 0.15 * math.sin(t * 3))], x.shape[1], x.shape[0], sigma=12), 1.0)   # le fort, lueur froide
    if t > 3.4:                                                       # un feu rouge qui dévale : la voiture de Flocon
        v = ((t - 3.4) / 2.4) % 1; P = Q[min(len(Q) - 1, int(v * (len(Q) - 1)))]
        add(x, glow_pts([(P[0], P[1], 8, (255, 70, 60), 1.0), (P[0], P[1], 3, (255, 220, 200), 1.0)], x.shape[1], x.shape[0], sigma=4), 1.4)
S1 = plate_shot(A, 'La route du fort du Golem n’est qu’une longue descente de glace.', z=(1.0, 1.12), center=(980, 420), fx=road, fade_in=1.0, cap=(1.2, 0.5), snow=(60, 91, 0.3))

# ---------------------------------------------------------------- S2 · la pente et le vent (rafales de neige)
B3 = plate('s3', 'nuit', 200, 0.45)
def wind(x, M, t, s):
    lay = np.zeros_like(x); r = np.random.default_rng(3)
    for k in range(70):
        x0, y0, v, ln = r.uniform(-300, 1500), r.uniform(-50, 600), r.uniform(500, 900), r.uniform(20, 60)
        px = (x0 + v * t) % 1600 - 200; py = y0 + 0.35 * ((x0 + v * t) % 1600 - 200) * 0.25
        c = int(r.uniform(120, 230)); cv2.line(lay, (int(px * 16), int(py * 16)), (int((px - ln) * 16), int((py - ln * 0.09) * 16)), (c, c, c), 1, cv2.LINE_AA, 4)
    add(x, cv2.GaussianBlur(lay, (0, 0), 0.8), 0.9)
    u = ((t - 0.8) / 3.2)                                              # la voiture passe en contrebas, phares et feu rouge
    if 0 < u < 1:
        X, Y = tf(M, 200 + 1500 * u, 640 + 60 * math.sin(u * 3)); add(x, glow_pts([(X, Y, 30, (255, 240, 210), 0.7), (X - 30, Y + 4, 8, (255, 60, 50), 0.9)], sigma=8), 1.2)
S2 = plate_shot(B3, 'Du vent, de la pente, et des pics de glace au bord de la route.', z=(1.0, 1.05), center=(960, 420), fx=wind)

# ---------------------------------------------------------------- S3 · titre
S3 = title_shot('La descente du fort', 'ÉPISODE 16   ·   MARDI 22 DÉCEMBRE', ROSE)

# ---------------------------------------------------------------- S4 · les règles, sur les vraies images de la piste
TL = HERE + 'tl/'
cards = [(load_rgb(TL + 'f0000.jpg'), 0.3, 'La route de glace, au pied du fort'), (load_rgb(TL + 'f0003.jpg'), 2.6, 'La porte de pointage'),
         (load_rgb(TL + 'f0005.jpg'), 4.9, 'Une épingle : on dérape'), (load_rgb(TL + 'f0008.jpg'), 7.2, 'La descente, à toute allure')]
S4 = rules_shot('LA PISTE DU GOLEM   ·   CIRCUIT N° 4', 'Trois tours : le meilleur temps gagne.',
                [('La route grimpe jusqu’au fort, puis redescend à toute allure.', 1.0, None),
                 ('Sur la neige et la glace, la voiture glisse davantage.', 2.4, None),
                 ('Gare aux pics de glace au bord de la route.', 3.8, (232, 170, 140)),
                 ('Seuls tes quatre premiers essais comptent pour le classement.', 5.4, (250, 214, 120))],
                [('Flèches gauche et droite · diriger', 0.6, (205, 210, 220)), ('Espace · déraper, et remplir le turbo', 2.9, (150, 200, 250)),
                 ('Maj ou F · turbo, plus 24 % pendant 1,8 s', 5.2, (255, 150, 90)), ('Flèche du bas · freiner', 7.0, (214, 78, 64))],
                'SCORE :  TON TEMPS SUR LES TROIS TOURS, AU CENTIÈME  ·  LE PLUS COURT GAGNE', cards, eye_col=(255, 160, 180), legend_y=312)

# ---------------------------------------------------------------- S5 · Mamie et Flocon au départ
B6 = plate('s6', 'nuit', 200, 0.45)
def flag(k=2):
    s, c = surface(70 * k, 90 * k); c.scale(k, k)
    c.rectangle(6, 4, 3.5, 84); rgb(c, (90, 70, 50)); c.fill()
    for i in range(4):
        for j in range(3): c.rectangle(10 + i * 13, 6 + j * 11, 13, 11); rgb(c, (20, 20, 24) if (i + j) % 2 else (245, 245, 245)); c.fill()
    return cv2.resize(from_cairo(s), (70, 90), interpolation=cv2.INTER_AREA)
FLAG = flag(); MX, FX, FEET = 520, 770, 490
def props(x, M, t, z, layer):
    if layer != 'avant': return
    X, Y = tf(M, FX + 50, FEET - 150); fz = cv2.resize(FLAG, None, fx=z * 1.2, fy=z * 1.2)
    rot = cv2.getRotationMatrix2D((6, fz.shape[0] - 4), 8 * math.sin(t * 2.4), 1.0); fz = cv2.warpAffine(fz, rot, (fz.shape[1], fz.shape[0]))
    over(x, fz, X - 6, Y)
S5 = dialog_shot(B6, '— Doucement dans les virages, mon grand.',
                 [dict(sprite='mamie', h=270, x=MX, feet=FEET, amb=(0.68, 0.74, 0.95), rim=(170, 255, 210), side=1, talk=True, rimk=0.6),
                  dict(sprite='flocon', h=196, x=FX, feet=FEET + 6, amb=(0.68, 0.74, 0.95), rim=(170, 255, 210), side=-1, rimk=0.5)],
                 center=(640, 320), blur=1.6, dim=0.85, props=props, snow=(70, 92, 0.4))

# ---------------------------------------------------------------- S6 · la course
S6 = game_shot(HERE + 'clip', 'La piste du Golem  ·  circuit n° 4  ·  4 essais officiels')

CUTS = [(S1, 0.0, 6.5), (S2, 6.5, 13.0), (S3, 13.0, 18.0), (S4, 18.0, 28.0), (S5, 28.0, 36.0), (S6, 36.0, DUR)]

def poster():
    big = cv2.resize(A, (int(1920 * 720 / 804), 720), interpolation=cv2.INTER_AREA)
    ox = 220; x = big[:, ox:ox + W].copy(); s = 720 / 804
    M = np.float32([[s, 0, -ox], [0, s, 0]]); road(x, M, 4.6, s)
    x = (x * vignette(W, H, 0.35)).astype(np.uint8); return grain(x, 3)

if __name__ == '__main__': main(CUTS, DUR, HERE, 'ep16', poster)
