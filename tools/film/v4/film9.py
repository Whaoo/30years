# Épisode 9 · Le siège du sapin (47,5 s, 720p, 24 i/s) : la nuit, des yeux rouges tout autour du grand sapin ; le Gros Bonhomme ;
# le titre ; le plan de bataille (les vraies règles d'Opération Réveillon) ; Mamie et Flocon près des braseros ; le jeu.
import sys, os, math, json, subprocess
import numpy as np, cv2
sys.path.insert(0, '/home/claude/ep9')
from kit import *

HERE = '/home/claude/ep9/'; PL = HERE + 'plates/'
DUR = 47.5
CUTS = [('S1', 0.0, 7.0), ('S2', 7.0, 14.0), ('S3', 14.0, 19.0), ('S4', 19.0, 29.0), ('S5', 29.0, 37.0), ('S6', 37.0, DUR)]
GOLD = (255, 210, 120); EMBER = (255, 112, 58)
NUIT = grade_lut(expo=0.92, gamma=1.08, contrast=1.06, lift=(0.0, 0.006, 0.02), gain=(0.95, 0.98, 1.04))

def glow_pts(pts, w=W, h=CH, sigma=10, k=1.0):
    """halo : liste de (x, y, rayon, couleur, intensité) dessinés au quart puis floutés"""
    q = 4; lay = np.zeros((h // q, w // q, 3), np.float32)
    for x, y, r, c, a in pts: cv2.circle(lay, (int(x / q * 16), int(y / q * 16)), max(1, int(r / q * 16)), tuple(float(v) * a for v in c), -1, cv2.LINE_AA, 4)
    lay = cv2.GaussianBlur(lay, (0, 0), sigma / q)
    return np.clip(cv2.resize(lay, (w, h), interpolation=cv2.INTER_LINEAR) * k, 0, 255).astype(np.uint8)

def eclat_glint(dst, x, y, t, k=1.0, size=1.0):
    """l'éclat en haut du sapin : cœur blanc doré, quatre rayons, halo"""
    tw = 0.82 + 0.18 * math.sin(t * 6.1) * math.sin(t * 2.3 + 1)
    add(dst, glow_pts([(x, y, 26 * size, GOLD, 0.55 * k * tw), (x, y, 9 * size, (255, 245, 220), 0.9 * k)], sigma=14))
    lay = np.zeros((120, 120, 3), np.uint8); c = 60
    for ang, L in ((0, 46), (math.pi / 2, 46), (math.pi / 4, 20), (-math.pi / 4, 20)):
        dx, dy = math.cos(ang) * L * size * tw, math.sin(ang) * L * size * tw
        cv2.line(lay, (int((c - dx) * 16), int((c - dy) * 16)), (int((c + dx) * 16), int((c + dy) * 16)), (255, 236, 190), 1, cv2.LINE_AA, 4)
    lay = cv2.GaussianBlur(lay, (0, 0), 1.1); add(dst, lay, 1.6 * k, x - c, y - c)
    cv2.circle(dst, (int(x * 16), int(y * 16)), int(3.2 * size * 16), (255, 250, 235), -1, cv2.LINE_AA, 4)

# ================================================================ S1 · la nuit ; des yeux rouges tout autour du sapin
P7 = grade(load_rgb(PL + 'P7.png'), NUIT); P7 = bloom(P7, 190, 0.5)
VIG = vignette(W, CH, 0.45)
_r = np.random.default_rng(11)
EYES = []                                                            # (x, y) dans P7 en 1920 × 804, taille, instant d'apparition
for (x, y, s) in [(120, 690, 1.6), (260, 610, 1.4), (390, 720, 1.7), (520, 650, 1.4), (300, 470, 1.1), (180, 520, 1.2), (470, 520, 1.1), (610, 590, 1.2),
                  (1330, 600, 1.3), (1480, 680, 1.6), (1650, 600, 1.4), (1790, 700, 1.7), (1260, 500, 1.1), (1560, 470, 1.0), (1740, 450, 1.1), (1400, 410, 0.9),
                  (690, 340, 0.8), (1210, 330, 0.8), (560, 300, 0.75), (1340, 290, 0.75), (820, 700, 1.5), (1080, 740, 1.6), (960, 560, 1.2), (1120, 600, 1.3)]:
    EYES.append((x + _r.uniform(-15, 15), y + _r.uniform(-10, 10), s, 1.6 + _r.uniform(0, 3.6), _r.uniform(0, 6)))

def eyes_draw(dst, M, t, eyes, z=1.0, k=1.0):
    pts = []
    for (x, y, s, t0, ph) in eyes:
        a = ease((t - t0) / 0.35) * k
        if a <= 0: continue
        bl = 1.0 if (t * 0.7 + ph) % 3.2 > 0.14 else 0.15              # un clignement de temps en temps
        X, Y = tf(M, x, y); sz = s * z * 1.6
        for sgn in (-1, 1):
            ex = X + sgn * 3.6 * sz; pts.append((ex, Y, 6.5 * sz, (255, 40, 20), 1.1 * a * bl))
            cv2.ellipse(dst, (int(ex * 16), int(Y * 16)), (int(2.0 * sz * 16), max(1, int(1.0 * sz * bl * 16))), sgn * -18, 0, 360, (255, int(90 + 60 * a), 60), -1, cv2.LINE_AA, 4)
    if pts: add(dst, glow_pts(pts, sigma=8), 1.0)

def S1(t, D, i):
    z = 1.0 + 0.1 * ease(t / D)
    M = push_matrix(1920, 804, W, CH, z, 960, 420, oy=CH * 0.52)
    x = warp(P7, M)
    eyes_draw(x, M, t, EYES, z * 1920 / 1280 * 0.5)
    eclat_glint(x, *tf(M, 960, 8), t, k=0.7, size=0.8)
    x = (x * VIG).astype(np.uint8)
    x = add(x, snow_layer(110, 51, t), 0.55)
    return frame_out(x, 'Les bonshommes grognons encerclent le grand sapin.', capa=fade(t, 1.4, D - 0.5), black=1 - ease(t / 1.2), i=i)

# ================================================================ S2 · le Gros Bonhomme, en contre-plongée ; Flocon, tout petit
P2 = grade(load_rgb(PL + 'P2.png'), NUIT); P2 = bloom(P2, 190, 0.55)
P2s = cv2.resize(P2, (W, CH), interpolation=cv2.INTER_AREA)
BODY = [((300, 640), 235), ((312, 345), 148), ((326, 170), 96)]       # boules : bas (coupée par le cadre), milieu, tête
def bonhomme_layer(k=2, w=W, h=CH, sx=1.0, ox=0.0, oy=0.0):
    s, c = surface(w * k, h * k); c.scale(k, k); c.translate(ox, oy); c.scale(sx, sx)
    body = (16, 20, 34)
    # les bras : des branches, l'une tendue vers le sapin
    c.set_line_cap(1); c.set_line_join(1)
    for pts, lw in (([(430, 300), (520, 240), (585, 205)], 9), ([(520, 240), (548, 196)], 5), ([(585, 205), (612, 200)], 4), ([(585, 205), (606, 184)], 4),
                    ([(196, 330), (120, 392), (70, 460)], 9), ([(120, 392), (88, 380)], 5), ([(70, 460), (52, 452)], 4), ([(70, 460), (62, 484)], 4)):
        rgb(c, (22, 18, 20)); c.set_line_width(lw); c.move_to(*pts[0])
        for p in pts[1:]: c.line_to(*p)
        c.stroke()
    for (cx, cy), r in BODY:
        c.save(); c.arc(cx, cy, r, 0, 2 * math.pi); c.clip()
        g = cairo.LinearGradient(cx + r, cy, cx + r - 22, cy); g.add_color_stop_rgba(0, 1.0, 0.72, 0.42, 1); g.add_color_stop_rgba(1, 0.75, 0.3, 0.2, 1)
        c.set_source(g); c.paint()                                     # le liseré des guirlandes, côté sapin
        c.arc(cx - 9, cy + 4, r, 0, 2 * math.pi); rgb(c, body); c.fill()
        g = cairo.RadialGradient(cx - r * 0.3, cy - r * 0.5, 0, cx - r * 0.3, cy - r * 0.5, r * 1.3); g.add_color_stop_rgba(0, 0.14, 0.17, 0.27, 1); g.add_color_stop_rgba(1, 0.06, 0.07, 0.12, 0)
        c.arc(cx - 9, cy + 4, r, 0, 2 * math.pi); c.set_source(g); c.fill()
        c.restore()
    hx, hy = BODY[2][0]
    c.move_to(hx + 52, hy + 8); c.line_to(hx + 112, hy + 20); c.line_to(hx + 50, hy + 30); c.close_path()   # le nez, une carotte de travers
    g = cairo.LinearGradient(hx + 50, hy, hx + 112, hy); g.add_color_stop_rgba(0, 0.55, 0.22, 0.07, 1); g.add_color_stop_rgba(1, 0.95, 0.5, 0.18, 1); c.set_source(g); c.fill()
    for k_ in range(6):                                                # la bouche : des cailloux en grimace
        a = math.pi * (0.25 + 0.5 * k_ / 5); px, py = hx + 8 + 46 * math.cos(a) * 1.05, hy + 88 - 40 * math.sin(a) * 0.55 - 14
        c.arc(px, py, 4.6, 0, 2 * math.pi); rgb(c, (8, 8, 12)); c.fill(); c.arc(px + 1.4, py - 1.2, 1.6, 0, 2 * math.pi); rgb(c, (120, 60, 40), 0.7); c.fill()
    for sgn in (-1, 1):                                                # les sourcils, froncés
        ex = hx + 4 + sgn * 30; c.move_to(ex - 20, hy - 34 - (8 if sgn > 0 else -8) * -1); c.line_to(ex + 20, hy - 34 + (8 if sgn > 0 else -8) * -1)
        rgb(c, (6, 6, 10)); c.set_line_width(9); c.stroke()
    # un vieux seau cabossé, de travers
    c.save(); c.translate(hx + 6, hy - 88); c.rotate(-0.22)
    c.move_to(-58, 12); c.line_to(-44, -62); c.line_to(44, -66); c.line_to(60, 10); c.close_path(); rgb(c, (24, 26, 36)); c.fill()
    c.move_to(46, -64); c.line_to(60, 10); rgb(c, (220, 150, 90), 0.55); c.set_line_width(3); c.stroke()
    c.move_to(-64, 12); c.line_to(66, 10); rgb(c, (30, 32, 44)); c.set_line_width(8); c.stroke()
    c.restore()
    return cv2.resize(from_cairo(s), (w, h), interpolation=cv2.INTER_AREA)
BON = bonhomme_layer()
RIM = BON[..., :3].copy()                                              # la lumière du liseré, pour la faire respirer avec les guirlandes
FLO_B, FLO_R = char_layer('flocon_haut', 112, amb=(0.42, 0.46, 0.6), rim=(255, 190, 130), side=-1, rimw=4, rimk=1.0)
S2_BASE = over(P2s.copy(), BON)
S2_BASE = over(S2_BASE, FLO_B, 905, CH - 18 - FLO_B.shape[0]); S2_BASE = add(S2_BASE, FLO_R[..., :3], 0.9, 905, CH - 18 - FLO_B.shape[0])
S2_BASE = (S2_BASE * vignette(W, CH, 0.5)).astype(np.uint8)
HEAD = BODY[2][0]
CRACKS = [[(250, 262), (282, 300), (270, 332), (306, 368), (296, 402), (330, 440), (318, 478)],     # le milieu
          [(372, 470), (352, 520), (386, 556), (360, 600), (392, 640)],                         # le bas
          [(212, 380), (246, 392), (236, 420)], [(282, 300), (318, 292), (338, 314)]]
STEPS = [0.5, 1.9, 3.3, 4.7]; CRACK_T = [1.2, 3.95]

def s2_fx(x, M, t, z):
    """fissures et yeux du Gros Bonhomme (M : du dessin au cadre)"""
    # les fissures, qui s'ouvrent aux deux craquements (lumière froide)
    lay = np.zeros_like(x); lit = []; hh, ww = x.shape[:2]
    for k, (cr, t0) in enumerate(zip(CRACKS, [CRACK_T[0], CRACK_T[1], CRACK_T[1] + 0.1, CRACK_T[0] + 0.12])):
        u = clamp((t - t0) / 0.18)
        if u <= 0: continue
        n = 1 + int(u * (len(cr) - 1)); pts = np.array([tf(M, *p) for p in cr[:n + 1]], np.float32)
        cv2.polylines(lay, [(pts * 16).astype(np.int32)], False, (190, 225, 255), 2, cv2.LINE_AA, 4)
        fl = math.exp(-(t - t0) * 3) * 0.8 + 0.35
        lit += [(px, py, 7, (120, 180, 255), fl) for px, py in pts]
    if lit: add(x, glow_pts(lit, ww, hh, sigma=10), 1.0); add(x, lay, 0.9)
    # les yeux : deux braises qui s'allument
    a = ease((t - 0.25) / 0.5)
    if a > 0:
        pts = []
        for sgn in (-1, 1):
            ex, ey = tf(M, HEAD[0] + 4 + sgn * 30, HEAD[1] - 12)
            pts.append((ex, ey, 16 * z, (255, 50, 20), 0.85 * a))
            cv2.ellipse(x, (int(ex * 16), int(ey * 16)), (int(11 * z * 16), int(5.5 * z * 16)), sgn * 16, 0, 360, (255, int(110 * a + 40), 70), -1, cv2.LINE_AA, 4)
        add(x, glow_pts(pts, ww, hh, sigma=14), 1.0)

def S2(t, D, i):
    shake = sum(7 * math.exp(-(t - s) * 9) * math.cos((t - s) * 60) for s in STEPS if t >= s)
    z = 1.0 + 0.07 * ease(t / D)
    M = push_matrix(W, CH, W, CH, z, 380, 230, ox=380, oy=230, dy=shake)
    x = warp(S2_BASE, M)
    eclat_glint(x, *tf(M, 640, 78), t + 7, k=1.0, size=1.0)           # l'éclat, à la cime
    s2_fx(x, M, t, z)
    # les guirlandes du sapin font respirer le liseré
    br = 0.18 * (0.5 + 0.5 * math.sin(t * 2.3)) * (1 - 0.6 * math.sin(t * 5.1) ** 2)
    add(x, warp(RIM, M), br)
    x = add(x, snow_layer(120, 52, t + 7), 0.6)
    return frame_out(x, 'À sa cime brille un éclat. Et le Gros Bonhomme le veut.', capa=fade(t, 1.3, D - 0.4), i=i)

# ================================================================ S3 · titre
def title_base(arc_col):
    r = np.random.default_rng(3); f = np.zeros((H, W, 3), np.float32) + np.float32([5, 6, 12])
    n = 1400; xs = r.uniform(0, W, n); ys = r.uniform(0, H, n); br = r.uniform(0.15, 1, n) ** 2.2 * 200
    for x_, y_, b_ in zip(xs, ys, br): cv2.circle(f, (int(x_ * 4), int(y_ * 4)), 2 if b_ > 120 else 1, (b_, b_, b_ * 1.05), -1, cv2.LINE_AA, 2)
    R = 3282.0; cy = 517 + R
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); d = np.sqrt((xx - 640) ** 2 + (yy - cy) ** 2) - R
    inside = d > 0
    f[inside] = f[inside] * 0.0 + np.float32([9, 9, 14])
    col = np.float32(arc_col)
    f += (np.exp(-np.abs(d) / 1.6) * 1.0)[..., None] * col              # le fil lumineux
    f += (np.exp(-np.clip(-d, 0, None) / 26) * (d < 0) * 0.32)[..., None] * col   # l'atmosphère au-dessus
    f += (np.exp(-np.clip(d, 0, None) / 60) * inside * 0.10)[..., None] * col
    return np.clip(f, 0, 255).astype(np.uint8)
T_BASE = title_base(EMBER)
T_TITLE = Txt('Le siège du sapin', F('r', 64), (240, 236, 226))
T_SUB = Txt('ÉPISODE 9   ·   VENDREDI 11 DÉCEMBRE', F('r', 15), (170, 168, 176), track=0.32)
T_FLO = Txt('Flocon', F('r', 21), (190, 192, 200))
def S3(t, D, i):
    f = T_BASE.copy()
    a = ease((t - 0.35) / 0.9) * (1 - ease((t - (D - 0.6)) / 0.55))
    T_TITLE.put(f, W / 2, 307, 'm', a); T_SUB.put(f, W / 2, 352, 'm', a * ease((t - 0.8) / 0.8))
    T_FLO.put(f, W / 2 + 12, 642, 'm', a * 0.9)
    s, c = surface(30, 30); snowflake(c, 15, 15, 9, (190, 192, 200), 1.0, 1.3); over(f, from_cairo(s), W / 2 - 60, 620, a * 0.9)
    return full_out(f, black=1 - ease(t / 0.35) if t < 0.35 else 0, i=i)

# ================================================================ S4 · le plan de bataille (les vraies règles)
MAP = json.load(open(HERE + 'map.json')); PATH = MAP['map']['path']; SLOTS = MAP['slots']
CX0, CY0, CW, CHh = 650, 96, 590, 332; SC = CW / 800
mp = lambda x, y: (CX0 + x * SC, CY0 + y * SC)
SEG = [math.dist(PATH[k], PATH[k + 1]) for k in range(len(PATH) - 1)]; PLEN = sum(SEG)
def path_at(u):
    L = PLEN * clamp(u)
    for k, s_ in enumerate(SEG):
        if L <= s_: f_ = L / s_; return (PATH[k][0] + (PATH[k + 1][0] - PATH[k][0]) * f_, PATH[k][1] + (PATH[k + 1][1] - PATH[k][1]) * f_)
        L -= s_
    return tuple(PATH[-1])
TCOL = {'lanceur': (86, 128, 214), 'canon': (110, 196, 228), 'phare': (214, 78, 64), 'guirlande': (234, 186, 64)}
TOWERS = [(1, 'lanceur', 1.6), (4, 'canon', 2.4), (0, 'phare', 3.2), (7, 'guirlande', 4.0)]
MOBS = [(2.4, 520, 0.42), (2.8, 520, 0.55), (3.2, 500, None), (3.6, 520, 0.7), (4.1, 540, 0.62), (4.6, 520, 0.8)]   # départ, vitesse, où il s'endort (None : il passe)
BOSS = (5.2, 655)
STEAL = [(3.2 + PLEN / 500, 1), (BOSS[0] + PLEN / BOSS[1], 3)]

def card_base():
    k = 2; s, c = surface(CW * k, CHh * k); c.scale(k * SC, k * SC)
    def rr(x, y, w, h, r):
        c.new_sub_path(); c.arc(x + w - r, y + r, r, -math.pi / 2, 0); c.arc(x + w - r, y + h - r, r, 0, math.pi / 2); c.arc(x + r, y + h - r, r, math.pi / 2, math.pi); c.arc(x + r, y + r, r, math.pi, 1.5 * math.pi); c.close_path()
    rr(0, 0, 800, 450, 18); c.clip()
    rgb(c, (204, 214, 230)); c.paint()
    lx, ly, lw, lh = MAP['map']['lake']; c.save(); c.translate(lx, ly); c.scale(lw, lh); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore(); rgb(c, (172, 204, 230)); c.fill()
    c.set_line_join(1); c.set_line_cap(1); c.move_to(*PATH[0])
    for p in PATH[1:]: c.line_to(*p)
    rgb(c, (176, 188, 210)); c.set_line_width(40); c.stroke_preserve(); rgb(c, (226, 232, 242)); c.set_line_width(30); c.stroke()
    for (px, py, r) in MAP['map']['pines']:
        c.move_to(px, py - r * 0.9); c.line_to(px + r * 0.55, py + r * 0.45); c.line_to(px - r * 0.55, py + r * 0.45); c.close_path(); rgb(c, (60, 110, 96)); c.fill()
    for sl in SLOTS:
        c.arc(sl['x'], sl['y'], 17, 0, 2 * math.pi); rgb(c, (120, 134, 160), 0.9); c.set_line_width(2.2); c.set_dash([5, 4]); c.stroke(); c.set_dash([])
    tx, ty = MAP['map']['tree']
    for k_ in range(3):
        w_ = 46 - 12 * k_; c.move_to(tx, ty - 70 - 0 * k_ + 22 * k_ - 22 * 2); c.move_to(tx, ty - 92 + 26 * k_); c.line_to(tx + w_, ty - 30 + 20 * k_); c.line_to(tx - w_, ty - 30 + 20 * k_); c.close_path()
        rgb(c, (40, 112, 78)); c.fill()
    c.rectangle(tx - 6, ty + 10, 12, 12); rgb(c, (110, 76, 50)); c.fill()
    return from_cairo(s)
CARD = cv2.resize(card_base(), (CW, CHh), interpolation=cv2.INTER_AREA)
GIFT_COLS = [(214, 70, 64), (86, 128, 214), (234, 186, 64), (110, 170, 110), (170, 100, 190)]
def gift_pos(k):
    tx, ty = MAP['map']['tree']; return mp(tx - 54 + (k % 5) * 27, ty + 34 + (k // 5) * 22)

def draw_tower(c, x, y, kind, s=1.0, a=1.0):
    r = 12 * s; c.arc(x, y, r, 0, 2 * math.pi); rgb(c, TCOL[kind], a); c.fill_preserve(); rgb(c, (255, 255, 255), 0.9 * a); c.set_line_width(1.6); c.stroke()
    rgb(c, (255, 255, 255), a); c.set_line_width(1.6)
    if kind == 'lanceur': c.arc(x, y + 1.5 * s, 4.2 * s, 0, 2 * math.pi); c.fill(); c.arc(x, y - 5 * s, 2.6 * s, 0, 2 * math.pi); c.fill()
    elif kind == 'canon': snowflake(c, x, y, 7 * s, (255, 255, 255), a, 1.4)
    elif kind == 'phare': c.rectangle(x - 2.2 * s, y - 6 * s, 4.4 * s, 12 * s); c.fill(); c.move_to(x - 9 * s, y - 7 * s); c.line_to(x + 9 * s, y - 3 * s); c.stroke()
    else:
        c.move_to(x - 8 * s, y - 2 * s)
        for k in range(4): c.line_to(x - 4 * s + 4 * k * s, y + (3 if k % 2 == 0 else -3) * s)
        c.stroke()

T4 = dict(
    eye=Txt('OPÉRATION RÉVEILLON   ·   GRAND JEU', F('r', 13), (190, 150, 120), track=0.32),
    h=Txt('Tiens le sapin jusqu’au bout de la nuit.', F('r', 31), (244, 240, 232)),
    l1=Txt('8 vagues, 10 cadeaux sous le sapin.', F('i', 21), (205, 212, 222)),
    l2=Txt('Chaque monstre qui atteint le sapin vole un cadeau.', F('i', 21), (205, 212, 222)),
    l3=Txt('Le Gros Bonhomme arrive en dernier : il en vole trois.', F('i', 21), (232, 170, 140)),
    tw=[Txt(n, F('r', 19), (205, 210, 220)) for n in ('Pingouin lanceur · 50 poissons', 'Canon à neige · 80 poissons', 'Phare de Noël · 100 poissons', 'Guirlande électrique · 130 poissons')],
    t2=Txt('4 tours, 3 niveaux chacune, 9 emplacements.', F('i', 19), (170, 180, 194)),
    sc=Txt('SCORE :  500 PAR CADEAU SAUVÉ  ·  MONSTRES  ·  20 PAR SECONDE D’AVANCE  ·  POISSONS RESTANTS', F('r', 12), (150, 160, 176), track=0.22),
    gl=Txt('Cadeaux', F('r', 17), (60, 66, 80)),
    m1=Txt('−1', F('i', 24), (214, 78, 64)), m3=Txt('−3', F('i', 28), (214, 78, 64)),
)
S4_BG = np.zeros((CH, W, 3), np.uint8) + np.uint8([12, 14, 22]); S4_BG = (S4_BG * vignette(W, CH, 0.5)).astype(np.uint8)

def S4(t, D, i):
    x = S4_BG.copy(); A = lambda a, d=0.6: ease((t - a) / d)
    T4['eye'].put(x, 64, 84, a=A(0.2)); T4['h'].put(x, 64, 124, a=A(0.5))
    T4['l1'].put(x, 64, 160, a=A(1.0)); T4['l2'].put(x, 64, 188, a=A(4.6)); T4['l3'].put(x, 64, 216, a=A(6.6))
    for k, (sl, kind, t0) in enumerate(TOWERS):
        y = 300 + k * 32; a = A(t0, 0.4)
        cv2.circle(x, (72 * 16, (y - 6) * 16), 6 * 16, TCOL[kind], -1, cv2.LINE_AA, 4) if a > 0.5 else None
        T4['tw'][k].put(x, 90, y, a=a)
    T4['t2'].put(x, 64, 446, a=A(4.6)); T4['sc'].put(x, 64, 500, a=A(8.0))
    # la carte du jour
    ca = A(0.3, 0.7); over(x, CARD, CX0, CY0, ca)
    if ca > 0.05:
        k = 2; s, c = surface(CW * k, CHh * k); c.scale(k, k); c.translate(-CX0, -CY0)
        stolen = sum(n for (ts, n) in STEAL if t >= ts)
        for g in range(10):                                            # les cadeaux sous le sapin
            gx, gy = gift_pos(g); lost = g >= 10 - stolen
            if lost:
                ts = STEAL[0][0] if g == 9 else STEAL[1][0]
                u = clamp((t - ts) / 0.8); gx += 40 * u; gy -= 60 * u
                if u >= 1: continue
                ga = (1 - u) * ca
            else: ga = ca
            c.rectangle(gx - 7, gy - 7, 14, 14); rgb(c, GIFT_COLS[g % 5], ga); c.fill(); c.rectangle(gx - 1.5, gy - 7, 3, 14); rgb(c, (255, 255, 255), 0.8 * ga); c.fill()
        tx, ty = mp(*MAP['map']['tree']); c.arc(tx, ty - 95 * SC + 2, 4.5, 0, 2 * math.pi); rgb(c, GOLD, ca); c.fill()
        for (sl, kind, t0) in TOWERS:                                  # les tours posées, avec leur portée
            if t < t0: continue
            u = clamp((t - t0) / 0.35); X, Y = mp(SLOTS[sl]['x'], SLOTS[sl]['y'])
            pr = clamp((t - t0) / 0.9)
            if pr < 1: c.arc(X, Y, 14 + 70 * pr, 0, 2 * math.pi); rgb(c, TCOL[kind], 0.5 * (1 - pr)); c.set_line_width(2.5); c.stroke()
            draw_tower(c, X, Y, kind, 0.6 + 0.4 * ease(u) + 0.15 * math.sin(clamp(u) * math.pi), ca)
        for (t0, v, die) in MOBS:                                      # les monstres : la plupart s'endorment devant les tours
            if t < t0: continue
            u = (t - t0) * v / PLEN
            if die is not None and u >= die:
                w_ = clamp((u - die) * PLEN / v / 0.5)
                if w_ < 1: X, Y = mp(*path_at(die)); c.arc(X, Y, 6 + 14 * w_, 0, 2 * math.pi); rgb(c, (255, 255, 255), 0.8 * (1 - w_)); c.fill()
                continue
            if u >= 1: continue
            X, Y = mp(*path_at(u)); c.arc(X, Y, 6.5, 0, 2 * math.pi); rgb(c, (250, 252, 255), ca); c.fill_preserve(); rgb(c, (90, 96, 120), ca); c.set_line_width(1.4); c.stroke()
            c.arc(X - 2, Y - 1, 1.3, 0, 6.3); c.arc(X + 2, Y - 1, 1.3, 0, 6.3); rgb(c, (200, 40, 30), ca); c.fill()
        t0, v = BOSS                                                   # le Gros Bonhomme
        if t >= t0:
            u = (t - t0) * v / PLEN
            if u < 1:
                X, Y = mp(*path_at(u)); c.arc(X, Y, 13, 0, 2 * math.pi); rgb(c, (238, 242, 250), ca); c.fill_preserve(); rgb(c, (40, 44, 64), ca); c.set_line_width(2.4); c.stroke()
                c.arc(X - 4, Y - 3, 2.2, 0, 6.3); c.arc(X + 4, Y - 3, 2.2, 0, 6.3); rgb(c, (220, 30, 20), ca); c.fill()
        img = cv2.resize(from_cairo(s), (CW, CHh), interpolation=cv2.INTER_AREA); over(x, img, CX0, CY0)
        put_x, put_y = CX0 + 18, CY0 + 30
        T4['gl'].put(x, put_x, put_y, a=ca); put_text(x, str(10 - stolen), F('r', 22), (40, 46, 60), put_x + T4['gl'].w + 2, put_y + 1, a=ca)
        for (ts, n) in STEAL:
            if ts <= t < ts + 1.4: tx, ty = mp(*MAP['map']['tree']); (T4['m1'] if n == 1 else T4['m3']).put(x, tx + 34, ty - 40 - 20 * (t - ts), a=1 - clamp((t - ts - 0.9) / 0.5))
    return frame_out(x, black=ease((t - (D - 0.3)) / 0.3) * 0.7, i=i)

# ================================================================ S5 · Mamie et Flocon près des braseros
P6 = grade(load_rgb(PL + 'P6.png'), NUIT); P6 = bloom(P6, 190, 0.5)
P6c = cv2.GaussianBlur(cv2.resize(P6, (W, CH), interpolation=cv2.INTER_AREA), (0, 0), 1.6)
P6c = cv2.convertScaleAbs(P6c, alpha=0.78)
MAM_B, MAM_R = char_layer('mamie', 300, amb=(0.56, 0.54, 0.62), rim=(255, 170, 100), side=-1, rimw=6, rimk=1.1)
FLC_B, FLC_R = char_layer('flocon', 214, amb=(0.54, 0.52, 0.6), rim=(255, 170, 100), side=1, rimw=5, rimk=1.1, flip=True)
MX, FX = 250, 470; FEET = CH - 30
BRAZ = [(105, FEET - 4), (690, FEET - 30)]
def brazier_layer():
    k = 2; s, c = surface(W * k, CH * k); c.scale(k, k)
    for (bx, by) in BRAZ:
        c.set_line_width(5); rgb(c, (24, 20, 22)); c.set_line_cap(1)
        for dx in (-34, 0, 34): c.move_to(bx + dx * 0.5, by - 92); c.line_to(bx + dx, by); c.stroke()
        c.move_to(bx - 48, by - 118); c.line_to(bx + 48, by - 118); c.line_to(bx + 34, by - 88); c.line_to(bx - 34, by - 88); c.close_path(); rgb(c, (34, 28, 30)); c.fill()
        c.move_to(bx - 48, by - 118); c.line_to(bx + 48, by - 118); rgb(c, (255, 150, 80), 0.8); c.set_line_width(2.5); c.stroke()
    return cv2.resize(from_cairo(s), (W, CH), interpolation=cv2.INTER_AREA)
S5_BASE = P6c.copy()
yy, xx = np.mgrid[0:CH, 0:W].astype(np.float32)
WARM = np.zeros((CH, W, 3), np.float32)
for (bx, by) in BRAZ: WARM += np.exp(-(((xx - bx) / 260) ** 2 + ((yy - by + 120) / 200) ** 2))[..., None] * np.float32([255, 130, 60])
WARM = np.clip(WARM * 0.55, 0, 255).astype(np.uint8)
S5_BASE = add(S5_BASE, WARM, 0.55)
over(S5_BASE, MAM_B, MX - MAM_B.shape[1] // 2, FEET - MAM_B.shape[0]); over(S5_BASE, FLC_B, FX - FLC_B.shape[1] // 2, FEET - FLC_B.shape[0] + 4)
over(S5_BASE, brazier_layer())
S5_BASE = (S5_BASE * vignette(W, CH, 0.5)).astype(np.uint8)
def flames(dst, bx, by, t, seed):
    r = np.random.default_rng(seed); lay = np.zeros((170, 140, 3), np.uint8); cx = 70
    for k in range(7):
        ph = r.uniform(0, 6.3); h = 46 + 26 * math.sin(t * (7 + k) + ph) * 0.5 + r.uniform(0, 26); w_ = 15 + r.uniform(0, 10); ox = r.uniform(-28, 28) + 5 * math.sin(t * 5 + ph)
        col = [(255, 90, 30), (255, 150, 50), (255, 210, 120)][k % 3]
        pts = np.array([(cx + ox - w_, 150), (cx + ox - w_ * 0.4, 150 - h * 0.6), (cx + ox + 3 * math.sin(t * 9 + ph), 150 - h), (cx + ox + w_ * 0.45, 150 - h * 0.55), (cx + ox + w_, 150)], np.float32)
        cv2.fillPoly(lay, [(pts * 16).astype(np.int32)], col, cv2.LINE_AA, 4)
    lay = cv2.GaussianBlur(lay, (0, 0), 2.8)
    add(dst, lay, 1.0, bx - cx, by - 118 - 148)

def S5(t, D, i):
    z = 1.0 + 0.06 * ease(t / D)
    M = push_matrix(W, CH, W, CH, z, 420, 300, ox=420, oy=300)
    x = warp(S5_BASE, M)
    fl = 0.75 + 0.25 * math.sin(t * 13.0) * math.sin(t * 7.3 + 1) + 0.1 * math.sin(t * 23)
    mx, my = tf(M, MX - MAM_B.shape[1] // 2, FEET - MAM_B.shape[0]); fx, fy = tf(M, FX - FLC_B.shape[1] // 2, FEET - FLC_B.shape[0] + 4)
    add(x, cv2.resize(MAM_R[..., :3], None, fx=z, fy=z), 0.8 * fl, mx, my); add(x, cv2.resize(FLC_R[..., :3], None, fx=z, fy=z), 0.8 * fl, fx, fy)
    for k, (bx, by) in enumerate(BRAZ):
        X, Y = tf(M, bx, by); flames(x, X, Y, t, 30 + k)
        add(x, glow_pts([(X, Y - 150, 60, (255, 120, 50), 0.45 * fl)], sigma=30), 1.0)
    sp = []                                                            # les escarbilles
    r = np.random.default_rng(77)
    for k in range(26):
        b = BRAZ[k % 2]; ph = r.uniform(0, 3); u = ((t + ph) / 2.6) % 1; X, Y = tf(M, b[0] + r.uniform(-30, 30) + 20 * math.sin(u * 6 + ph), b[1] - 150 - u * 180)
        sp.append((X, Y, 2.2, (255, 170, 80), (1 - u) * 0.9))
    add(x, glow_pts(sp, sigma=3), 1.3)
    x = add(x, snow_layer(90, 55, t), 0.5)
    return frame_out(x, '— Dix cadeaux sous le sapin. On n’en lâche pas un.', capa=fade(t, 1.0, D - 0.5), italic=False, i=i)

# ================================================================ S6 · le jeu, puis « À toi de jouer »
CLIP = HERE + 'clip/'
G_EYE = Txt('LE JEU DU JOUR', F('r', 11), (150, 150, 156), track=0.4)
G_HAND = Txt('À TOI DE JOUER', F('r', 15), (226, 222, 212), track=0.42)
G_LINE = Txt('Opération Réveillon  ·  grand jeu  ·  2 essais officiels', F('r', 20), (200, 200, 206))
def rounded_mask(w, h, r):
    s, c = surface(w, h); c.new_sub_path(); c.arc(w - r, r, r, -math.pi / 2, 0); c.arc(w - r, h - r, r, 0, math.pi / 2); c.arc(r, h - r, r, math.pi / 2, math.pi); c.arc(r, r, r, math.pi, 1.5 * math.pi); c.close_path()
    c.set_source_rgb(1, 1, 1); c.fill(); return from_cairo(s)[..., 3:4].astype(np.float32) / 255
HAND = 5.2
def S6(t, D, i):
    k = min(329, int(t * 30)); im = load_rgb(CLIP + f'f{k:04d}.jpg')
    u = ease((t - HAND) / 1.0)
    cw = int(round(W + (1024 - W) * u)); chh = int(round(cw * 9 / 16)); cx = (W - cw) // 2; cy = int(round(0 + (32 - 0) * u))
    f = np.zeros((H, W, 3), np.uint8)
    g = cv2.resize(im, (cw, chh), interpolation=cv2.INTER_AREA)
    if u > 0:
        m = rounded_mask(cw, chh, max(2, int(24 * u))); roi = f[cy:cy + chh, cx:cx + cw]; roi[:] = (g * m + roi * (1 - m)).astype(np.uint8)
    else: f[cy:cy + chh, cx:cx + cw] = g[:H - cy]
    G_EYE.put(f, W / 2, 16, 'm', u); G_HAND.put(f, W / 2, 648, 'm', ease((t - HAND - 0.5) / 0.6)); G_LINE.put(f, W / 2, 678, 'm', ease((t - HAND - 0.8) / 0.6))
    return full_out(f, black=ease((t - (D - 1.2)) / 1.2), i=i)

def poster():
    """l'affiche (1280 × 720) : le Gros Bonhomme devant le sapin, Flocon tout petit"""
    bg = cv2.resize(bloom(grade(load_rgb(PL + 'P2h.png'), NUIT), 190, 0.55), (W, H), interpolation=cv2.INTER_AREA)
    sx, ox, oy = 1.343, -138.0, 18.5; M = np.float32([[sx, 0, ox], [0, sx, oy]])
    x = over(bg, bonhomme_layer(2, W, H, sx, ox, oy))
    fb, fr = char_layer('flocon_haut', 150, amb=(0.42, 0.46, 0.6), rim=(255, 190, 130), side=-1, rimw=5, rimk=1.0)
    over(x, fb, 996, H - 24 - fb.shape[0]); add(x, fr[..., :3], 0.9, 996, H - 24 - fb.shape[0])
    x = (x * vignette(W, H, 0.45)).astype(np.uint8)
    eclat_glint(x, 640, 110, 5.0, k=1.1, size=1.3)
    s2_fx(x, M, 5.5, sx)
    return grain(x, 2)

SHOTS = dict(S1=S1, S2=S2, S3=S3, S4=S4, S5=S5, S6=S6)
def frame_at(T, i=0):
    for name, a, b in CUTS:
        if a <= T < b: return SHOTS[name](T - a, b - a, i)
    name, a, b = CUTS[-1]; return SHOTS[name](min(T - a, b - a - 1e-3), b - a, i)

if __name__ == '__main__':
    if sys.argv[1] == 'affiche': cv2.imwrite(HERE + 'ep09.jpg', cv2.cvtColor(poster(), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 88])
    elif sys.argv[1] == 'stills':
        for T in [float(v) for v in sys.argv[2:]]: cv2.imwrite(HERE + f'still_{T:05.2f}.png', cv2.cvtColor(frame_at(T), cv2.COLOR_RGB2BGR))
    else:
        out = sys.argv[2]; n = int(round(DUR * FPS))
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                              '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
        for i in range(n):
            p.stdin.write(frame_at(i / FPS, i).tobytes())
            if i % 120 == 0: print(i, '/', n, flush=True)
        p.stdin.close(); p.wait(); print('ok')
