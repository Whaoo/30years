# Épisode 13 · La farandole des quais (porte du jeudi 17 décembre, La Farandole de Flocon) — 46,5 s
# Le port en fête sous le soleil ; une farandole de manchots serpente sur la grève jusqu'à l'arche de glace où brille l'éclat ;
# le titre ; les règles (les quatre vraies manches du jour) ; Flocon mène la file devant Mamie ; le jeu.
import sys; sys.path.insert(0, '/home/claude/films')
from epkit import *

HERE = FILMS + 'ep13/'; DUR = 46.5
ROSE = (255, 140, 190)
KINDS = ['p1', 'p2', 'p3', 'p4', 'p5']
_cache = {}
def peng(name, h):
    key = (name, h)
    if key not in _cache: _cache[key] = char_layer(name, h, amb=(1.0, 1.0, 1.02), rim=(255, 255, 255), side=1, rimw=3, rimk=0.0)[0]
    return _cache[key]

def arch_layer(k=2):
    """l'arche de glace : des blocs translucides"""
    w, h = 150, 140; s, c = surface(w * k, h * k); c.scale(k, k); c.translate(w / 2, h - 6)
    c.new_path(); c.arc(0, 0, 46, math.pi, 2 * math.pi); c.close_path()
    g = cairo.LinearGradient(0, -46, 0, 0); g.add_color_stop_rgba(0, 0.25, 0.45, 0.75, 0.75); g.add_color_stop_rgba(1, 0.45, 0.7, 0.9, 0.5); c.set_source(g); c.fill()
    for j in range(9):
        a0 = math.pi + j * math.pi / 9; a1 = a0 + math.pi / 9 - 0.03
        c.new_path(); c.arc(0, 0, 66, a0, a1); c.arc_negative(0, 0, 44, a1, a0); c.close_path()
        rgb(c, (200, 235, 250), 0.92); c.fill_preserve(); rgb(c, (120, 180, 220)); c.set_line_width(1.6); c.stroke()
    for sgn in (-1, 1):
        c.rectangle(sgn * 55 - 11, -4, 22, 8); rgb(c, (220, 242, 252)); c.fill_preserve(); rgb(c, (120, 180, 220)); c.stroke()
    c.new_path(); c.arc(0, 0, 60, math.pi * 1.15, math.pi * 1.45); rgb(c, (255, 255, 255), 0.8); c.set_line_width(3); c.stroke()
    return cv2.resize(from_cairo(s), (w, h), interpolation=cv2.INTER_AREA)
ARCH = arch_layer()

def farandole(x, M, t, z, path, n, speed, gap, h, t0=0.0, lead='flocon_lead', bob=4.0, fade_in=0.4, s0=0.0):
    """la file : le meneur au bout du chemin parcouru, les autres derrière, à intervalle fixe le long du chemin"""
    P = np.array(path, np.float32); seg = np.hypot(*np.diff(P, axis=0).T); L = np.concatenate([[0], np.cumsum(seg)])
    def at(d):
        d = clamp(d, 0, L[-1]); i = min(len(seg) - 1, int(np.searchsorted(L, d, side='right') - 1)); f = (d - L[i]) / max(seg[i], 1e-6)
        return P[i] + (P[i + 1] - P[i]) * f
    head = s0 + speed * max(0.0, t - t0); a = ease((t - t0) / fade_in) if fade_in else 1
    hh = int(round(h * z))
    for k in reversed(range(n)):
        d = head - k * gap
        if d < 0: continue
        X, Y = tf(M, *at(d)); step = (d / gap * 2 + k) % 2
        name = (lead + ('_b' if step < 1 else '')) if k == 0 else KINDS[k % 5] + ('b' if step < 1 else '')
        im = peng(name, hh); yb = abs(math.sin(d / gap * math.pi)) * bob * z
        over(x, im, X - im.shape[1] / 2, Y - im.shape[0] - yb, a)

# ---------------------------------------------------------------- S1 · le port en fête, vu du large
A = plate('e13a', 'jour', 215, 0.3)
PATH1 = [(600, 530), (700, 520), (790, 545), (880, 520), (960, 540), (1050, 515)]
def fx1(x, M, t, s):
    farandole(x, M, t, s * 1.5, PATH1, 9, 34, 15, 15, bob=1.5, fade_in=0, s0=140)
    sp = []
    r = np.random.default_rng(int(t * 3))
    for _ in range(12):
        px, py = r.uniform(300, 1650), r.uniform(330, 650); X, Y = tf(M, px, py); sp.append((X, Y, 2.2, (255, 255, 255), r.uniform(0.3, 1.0)))
    add(x, glow_pts(sp, sigma=2), 1.2)
S1 = plate_shot(A, 'Le port est remis d’aplomb : on danse sur la banquise !', z=(1.0, 1.12), center=(830, 520), fx=fx1, fade_in=1.0)

# ---------------------------------------------------------------- S2 · la farandole serpente sur la grève jusqu'à l'arche
C = plate('e13c', 'jour', 215, 0.3)
PATH2 = [(150, 420), (300, 480), (450, 390), (600, 480), (750, 385), (900, 475), (1050, 395), (1200, 480), (1350, 400), (1450, 455), (1510, 450)]
AX, AY = 1585, 452
def fx2(x, M, t, s):
    X, Y = tf(M, AX, AY); az = cv2.resize(ARCH, None, fx=s * 2.4, fy=s * 2.4, interpolation=cv2.INTER_AREA)
    over(x, az, X - az.shape[1] / 2, Y - az.shape[0])
    eclat(x, X, Y - 36 * s * 2.4, t, 1.1, 1.0 * s * 1.5)
    farandole(x, M, t, s * 1.5, PATH2, 12, 140, 62, 52, bob=4, fade_in=0, s0=640)
S2 = plate_shot(C, 'L’éclat attend sous l’arche de glace.', z=(1.0, 1.04), center=(960, 440), fx=fx2)

# ---------------------------------------------------------------- S3 · titre
S3 = title_shot('La farandole des quais', 'ÉPISODE 13   ·   JEUDI 17 DÉCEMBRE', ROSE)

# ---------------------------------------------------------------- S4 · les règles, sur les quatre manches du jour
ST = HERE + 'st/'
cards = [(load_rgb(ST + 'f0000.jpg'), 0.3, 'Manche 1 · la baie aux harengs'), (load_rgb(ST + 'f0002.jpg'), 2.6, 'Manche 2 · la glace fine'),
         (load_rgb(ST + 'f0003.jpg'), 4.9, 'Manche 3 · les trous de pêche'), (load_rgb(HERE + 'st4/f0000.jpg'), 7.2, 'Manche 4 · la banquise rétrécit')]
S4 = rules_shot('LA FARANDOLE DE FLOCON   ·   ADRESSE', 'Mène la file jusqu’à l’arche de glace.',
                [('La file avance toute seule : tu choisis où elle tourne.', 1.0, None),
                 ('Chaque poisson ajoute un manchot au bout de la file.', 2.4, None),
                 ('Au moindre choc, rocher, bord, eau ou ta propre file, c’est fini.', 3.8, (232, 170, 140)),
                 ('Longueur atteinte : l’arche s’ouvre, entre dedans !', 5.4, None)],
                [('1 · la baie : les éclats dorés valent 50', 0.6, (250, 214, 120)), ('2 · la glace fine casse derrière la file', 2.9, (170, 215, 245)),
                 ('3 · les trous de pêche, le chocolat chaud', 5.2, (214, 110, 80)), ('4 · la banquise qui rétrécit', 7.4, (90, 140, 200))],
                'SCORE :  POISSONS  ·  ÉCLATS DORÉS  ·  CHOCOLATS  ·  MANCHES RÉUSSIES  ·  AVANCE  ·  LA PLUS LONGUE FARANDOLE', cards, eye_col=(250, 170, 200), legend_y=312)

# ---------------------------------------------------------------- S5 · Flocon mène la file devant Mamie
Bp = plate('e13b', 'jour', 215, 0.3); Bp = cv2.GaussianBlur(Bp, (0, 0), 2.0); Bp = cv2.convertScaleAbs(Bp, alpha=0.93)
PATH5 = [(-150, 700), (200, 730), (520, 690), (840, 735), (1180, 700)]
MAM = char_layer('mamie_joie', 270, amb=(0.95, 0.95, 1.0), rim=(255, 255, 255), side=1, rimk=0.0)[0]
def fx5(x, M, t, s):
    X, Y = tf(M, 1500, 720); mz = cv2.resize(MAM, None, fx=s * 1.5, fy=s * 1.5); bob = 3 * abs(math.sin(t * 3.2))
    over(x, mz, X - mz.shape[1] / 2, Y - mz.shape[0] - bob)
    farandole(x, M, t, s * 1.5, PATH5, 7, 48, 150, 150, bob=7, fade_in=0, s0=150 * 6.2)
S5 = plate_shot(Bp, '— Suivez-moi, tout le monde ! Et on ne se marche pas sur les pieds.', z=(1.0, 1.04), center=(960, 500), fx=fx5, italic=False, cap=(1.0, 0.5))

# ---------------------------------------------------------------- S6 · le jeu
S6 = game_shot(HERE + 'clip', 'La Farandole de Flocon  ·  adresse  ·  4 essais officiels')

CUTS = [(S1, 0.0, 6.5), (S2, 6.5, 13.0), (S3, 13.0, 18.0), (S4, 18.0, 28.0), (S5, 28.0, 36.0), (S6, 36.0, DUR)]

def poster():
    big = cv2.resize(C, (int(1920 * 720 / 804), 720), interpolation=cv2.INTER_AREA)
    ox = (big.shape[1] - W) // 2 + 60; x = big[:, ox:ox + W].copy(); s = 720 / 804
    M = np.float32([[s, 0, -ox], [0, s, 0]]); fx2(x, M, 5.2, s * 1.15)
    x = (x * vignette(W, H, 0.3)).astype(np.uint8); return grain(x, 3)

if __name__ == '__main__': main(CUTS, DUR, HERE, 'ep13', poster)
