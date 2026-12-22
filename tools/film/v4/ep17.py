# Épisode 17 · À la queue leu leu (porte du mercredi 23 décembre, guider la file des petits) — 46,5 s
# Une lueur bleue sous le fort du Golem ; les petits de l'école entrent à la file dans la grotte de glace ; le titre ;
# les règles (les vraies grottes du jour) ; Mamie ; le jeu.
import sys; sys.path.insert(0, '/home/claude/films')
from epkit import *

HERE = FILMS + 'ep17/'; DUR = 46.5
GLACE = (150, 170, 255)
# FINAL=23 : le grand final passe le 23, ce film devient l'épisode 18 du jeudi 24 (jeu bonus, sans éclat)
V23 = os.environ.get('FINAL') == '23'; SORTIE = FILMS + 'ep17-23/' if V23 else HERE
KINDS = ['p1', 'p2', 'p3', 'p4', 'p5']
_cache = {}
def peng(name, h, amb):
    key = (name, h)
    if key not in _cache: _cache[key] = char_layer(name, h, amb=amb, rim=(170, 210, 255), side=1, rimw=3, rimk=0.5)[0]
    return _cache[key]

# ---------------------------------------------------------------- S1 · une lueur bleue sous le fort
A = plate('s7n', 'nuit', 200, 0.45)
def under(x, M, t, s):
    X, Y = tf(M, 960, 430); p = 0.6 + 0.25 * math.sin(t * 2.2)
    add(x, glow_pts([(X, Y, 120, (90, 150, 255), 0.35 * p * ease(t / 1.5)), (X, Y, 40, (160, 210, 255), 0.5 * p * ease(t / 1.5))], x.shape[1], x.shape[0], sigma=30), 1.0)
    if t > 2.0: eclat(x, X, Y, t, 0.7 * ease((t - 2.0) / 0.8), 0.5, col=(170, 210, 255))
S1 = plate_shot(A, 'Un tout petit éclat, trop petit pour l’Étoile, est resté sous le fort.' if V23 else 'Sous le fort du Golem, un éclat brille au fond des grottes de glace.', z=(1.0, 1.12), center=(960, 420), fx=under, fade_in=1.0, cap=(1.2, 0.5), snow=(50, 101, 0.3))

# ---------------------------------------------------------------- S2 · les petits entrent à la file dans la grotte
B6 = plate('s6', 'nuit', 200, 0.45)
def cave_layer(k=2):
    w, h = 320, 230; s, c = surface(w * k, h * k); c.scale(k, k)
    c.move_to(10, 225); c.curve_to(10, 90, 70, 18, 160, 14); c.curve_to(250, 18, 312, 90, 312, 225); c.close_path()
    rgb(c, (70, 82, 110)); c.fill()                                                        # la roche
    c.move_to(52, 225); c.curve_to(56, 112, 100, 58, 160, 56); c.curve_to(222, 58, 268, 112, 270, 225); c.close_path()
    g = cairo.RadialGradient(160, 200, 10, 160, 170, 170); g.add_color_stop_rgba(0, 0.55, 0.8, 1.0, 1); g.add_color_stop_rgba(0.45, 0.18, 0.32, 0.6, 1); g.add_color_stop_rgba(1, 0.04, 0.06, 0.14, 1)
    c.set_source(g); c.fill()                                                              # l'intérieur, bleu de glace
    for i in range(9):                                                                     # les stalactites
        x0 = 66 + i * 24 + (5 if i % 2 else 0); L = 18 + (i * 7) % 22
        y0 = 225 - math.sqrt(max(0, 1 - ((x0 - 160) / 110) ** 2)) * 165
        c.move_to(x0 - 6, y0); c.line_to(x0 + 6, y0); c.line_to(x0, y0 + L); c.close_path(); rgb(c, (200, 230, 250), 0.9); c.fill()
    c.move_to(10, 225); c.curve_to(10, 90, 70, 18, 160, 14); c.curve_to(250, 18, 312, 90, 312, 225)
    rgb(c, (230, 240, 255), 0.85); c.set_line_width(5); c.stroke()                         # la neige sur la roche
    return cv2.resize(from_cairo(s), (w, h), interpolation=cv2.INTER_AREA)
CAVE = cave_layer()
CX, CY = 960, 600
PATH2 = [(-100, 690), (200, 680), (450, 650), (700, 625), (860, 610), (CX, CY - 10)]
def walk(x, M, t, z, path, n, speed, gap, h, s0, amb):
    P = np.array(path, np.float32); seg = np.hypot(*np.diff(P, axis=0).T); L = np.concatenate([[0], np.cumsum(seg)])
    def at(d):
        d = clamp(d, 0, L[-1]); i = min(len(seg) - 1, int(np.searchsorted(L, d, side='right') - 1)); f = (d - L[i]) / max(seg[i], 1e-6)
        return P[i] + (P[i + 1] - P[i]) * f
    head = s0 + speed * t
    for k in reversed(range(n)):
        d = head - k * gap
        if d < 0: continue
        fade = 1 - clamp((d - (L[-1] - 120)) / 120)                   # ils disparaissent dans la grotte
        if fade <= 0: continue
        X, Y = tf(M, *at(d)); step = (d / gap * 2 + k) % 2
        im = peng(KINDS[k % 5] + ('b' if step < 1 else ''), int(round(h * z * (0.85 + 0.15 * fade))), amb)
        over(x, im, X - im.shape[1] / 2, Y - im.shape[0] - abs(math.sin(d / gap * math.pi)) * 3 * z, fade)
def kids(x, M, t, s):
    X, Y = tf(M, CX, CY + 20); cz = cv2.resize(CAVE, None, fx=s * 1.5 * 1.3, fy=s * 1.5 * 1.3, interpolation=cv2.INTER_AREA)
    over(x, cz, X - cz.shape[1] / 2, Y - cz.shape[0])
    add(x, glow_pts([(X, Y - 80 * s * 1.5, 90 * s * 1.5, (120, 180, 255), 0.35 + 0.08 * math.sin(t * 2))], x.shape[1], x.shape[0], sigma=26), 1.0)
    eclat(x, X, Y - 70 * s * 1.5, t, 0.6, 0.5, col=(170, 210, 255))
    walk(x, M, t, s * 1.5, PATH2, 10, 150, 80, 80, 330, (0.75, 0.8, 0.98))
S2 = plate_shot(B6, 'Les petits de l’école veulent tous le voir.', z=(1.0, 1.05), center=(900, 520), fx=kids)

# ---------------------------------------------------------------- S3 · titre
S3 = title_shot('À la queue leu leu', 'ÉPISODE 18   ·   JEUDI 24 DÉCEMBRE' if V23 else 'ÉPISODE 17   ·   MERCREDI 23 DÉCEMBRE', GLACE)

# ---------------------------------------------------------------- S4 · les règles, sur les vraies grottes du jour
TL = HERE + 'tl/'
CARDS = [int(v) for v in os.environ.get('CARDS', '9,24,66,117').split(',')]
LAB = os.environ.get('LABS', 'Grotte 1 · les deux planchers|Grotte 2 · le grand chenal|Grotte 4 · la crevasse|Grotte 6 · le cœur de la grotte').split('|')
cards = [(load_rgb(TL + f'f{CARDS[k]:04d}.jpg'), 0.3 + 2.3 * k, LAB[k]) for k in range(4)]
S4 = rules_shot('À LA QUEUE LEU LEU   ·   ' + ('JEU BONUS' if V23 else 'GRAND JEU'), 'Guide les petits jusqu’à l’arche de l’éclat.',
                [('Ils marchent tout droit, et font demi-tour contre un mur.', 1.0, None),
                 ('Une chute trop haute ou l’eau glacée : ils rentrent au chaud.', 2.4, (232, 170, 140)),
                 ('Donne des rôles, en nombre limité : 75 à 80 % doivent arriver.', 3.8, None),
                 ('Six grottes, une mécanique de plus à chacune.', 5.4, None)],
                [('Halte ! · les autres font demi-tour', 0.6, (214, 78, 64)), ('Escalier · douze marches de glace', 2.9, (170, 215, 245)),
                 ('Pelle, Pioche, Toboggan · creuser', 5.2, (196, 150, 100)), ('Crampons, Planeur · grimper, planer', 7.4, (250, 214, 120))],
                'SCORE :  40 PAR PETIT ARRIVÉ  ·  OBJECTIFS  ·  RÔLES ÉCONOMISÉS  ·  GROTTES DU PREMIER COUP  ·  TEMPS', cards, eye_col=(160, 180, 255), legend_y=312)

# ---------------------------------------------------------------- S5 · Mamie et les petits
BF = plate(os.environ.get('BG5', 'fire2n'), 'nuit', 200, 0.45)
def props(x, M, t, z, layer):
    if layer != 'avant': return
    for k in range(4):                                                # trois petits derrière Flocon, à la file
        X, Y = tf(M, 860 + k * 70, 488); im = peng(KINDS[k] + ('b' if int(t * 3 + k) % 2 else ''), int(110 * z), (0.75, 0.75, 0.9))
        over(x, im, X - im.shape[1] / 2, Y - im.shape[0] - 2 * abs(math.sin(t * 5 + k)))
S5 = dialog_shot(BF, '— Ils marchent tout droit, à la queue leu leu… Donne un rôle à chacun, et n’en perds pas un !',
                 [dict(sprite='mamie_bras', h=270, x=470, feet=480, amb=(0.75, 0.74, 0.88), rim=(255, 190, 120), side=1, talk=True, rimk=0.8),
                  dict(sprite='flocon', h=180, x=720, feet=486, amb=(0.75, 0.74, 0.88), rim=(255, 190, 120), side=-1, rimk=0.6)],
                 center=(640, 320), blur=1.6, dim=0.85, props=props, snow=(70, 102, 0.4))

# ---------------------------------------------------------------- S6 · le jeu
S6 = game_shot(HERE + 'clip', 'À la queue leu leu  ·  jeu bonus' if V23 else 'À la queue leu leu  ·  grand jeu  ·  une seule partie compte')

CUTS = [(S1, 0.0, 6.5), (S2, 6.5, 13.0), (S3, 13.0, 18.0), (S4, 18.0, 28.0), (S5, 28.0, 36.0), (S6, 36.0, DUR)]

def poster():
    big = cv2.resize(B6, (int(1920 * 720 / 804), 720), interpolation=cv2.INTER_AREA)
    ox = 200; x = big[:, ox:ox + W].copy(); s = 720 / 804
    M = np.float32([[s, 0, -ox], [0, s, 0]]); kids(x, M, 3.0, s)
    x = (x * vignette(W, H, 0.35)).astype(np.uint8); return grain(x, 3)

if __name__ == '__main__': main(CUTS, DUR, SORTIE, 'ep18' if V23 else 'ep17', poster)
