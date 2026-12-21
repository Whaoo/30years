# Épisode 18 · La nuit de Noël (porte du jeudi 24 décembre, le Golem de givre, le final) — 46,5 s
# Le soir de Noël, le fort du Golem sous l'aurore ; le Golem, l'éclat rose dans le cœur ; le titre ; les règles
# (le vrai combat) ; Mamie et Flocon au feu de la veillée ; le combat.
import sys; sys.path.insert(0, '/home/claude/films')
from epkit import *

HERE = FILMS + 'ep18/'; DUR = 46.5
NOEL = (255, 120, 170)
PINK = (255, 95, 162)

# ---------------------------------------------------------------- S1 · le soir de Noël, le fort sous l'aurore
A = plate('s7x', 'nuit', 200, 0.45)
def fort(x, M, t, s):
    X, Y = tf(M, 960, 235); p = 0.55 + 0.2 * math.sin(t * 1.7)
    add(x, glow_pts([(X, Y, 60, (120, 190, 255), 0.45 * p), (X, Y, 18, (200, 230, 255), 0.6 * p)], x.shape[1], x.shape[0], sigma=18), 1.0)
S1 = plate_shot(A, 'Le soir de Noël, tout l’archipel regarde vers le fort du Golem.', z=(1.0, 1.14), center=(960, 300), fx=fort, fade_in=1.2, cap=(1.4, 0.5), snow=(80, 111, 0.4))

# ---------------------------------------------------------------- S2 · le Golem, et l'éclat dans son cœur
B3 = plate('s3x', 'nuit', 200, 0.45)
B3s = cv2.resize(B3, (W, CH), interpolation=cv2.INTER_AREA)
def golem_layer(k=2, w=W, h=CH, sx=1.0, ox=0.0, oy=0.0):
    s, c = surface(w * k, h * k); c.scale(k, k); c.translate(ox, oy); c.scale(sx, sx)
    r = np.random.default_rng(24)
    def block(pts, base=(112, 150, 198)):
        c.move_to(*pts[0])
        for p in pts[1:]: c.line_to(*p)
        c.close_path(); rgb(c, base); c.fill_preserve(); rgb(c, (34, 50, 82)); c.set_line_width(2.6); c.stroke()
        cx = sum(p[0] for p in pts) / len(pts); cy = sum(p[1] for p in pts) / len(pts)
        c.save(); c.move_to(*pts[0])
        for p in pts[1:]: c.line_to(*p)
        c.close_path(); c.clip()
        for _ in range(12):                                           # facettes
            a = r.uniform(0, 6.3); L = r.uniform(30, 90)
            c.move_to(cx + r.uniform(-40, 40), cy + r.uniform(-40, 40)); c.line_to(cx + math.cos(a) * L, cy + math.sin(a) * L)
            c.line_to(cx + math.cos(a + 0.7) * L * 0.8, cy + math.sin(a + 0.7) * L * 0.8); c.close_path()
            rgb(c, (190, 220, 245) if r.random() < 0.45 else (60, 90, 140), 0.4); c.fill()
        g = cairo.LinearGradient(0, cy - 90, 0, cy + 90); g.add_color_stop_rgba(0, 0.6, 1.0, 0.85, 0.28); g.add_color_stop_rgba(0.4, 0.6, 1.0, 0.85, 0.0); c.set_source(g); c.paint()   # l'aurore sur le haut
        g = cairo.LinearGradient(0, cy - 40, 0, cy + 120); g.add_color_stop_rgba(0, 0.05, 0.08, 0.2, 0.0); g.add_color_stop_rgba(1, 0.05, 0.08, 0.2, 0.55); c.set_source(g); c.paint()
        c.restore()
    block([(330, 540), (345, 430), (432, 420), (444, 540)]); block([(500, 540), (510, 420), (592, 430), (612, 540)])                     # jambes
    block([(150, 430), (128, 362), (182, 330), (232, 352), (226, 430)]); block([(196, 340), (216, 256), (282, 236), (312, 300), (262, 350)])  # bras gauche
    block([(302, 236), (272, 156), (342, 128), (372, 196)])
    block([(612, 200), (690, 150), (712, 200), (650, 246)]); block([(690, 152), (742, 70), (806, 88), (770, 168), (712, 196)])           # bras droit, levé
    block([(742, 74), (760, 20), (826, 18), (850, 66), (806, 92)])
    block([(300, 432), (282, 272), (344, 168), (602, 160), (664, 262), (642, 432)])                                                    # le torse
    block([(410, 168), (400, 102), (440, 70), (512, 70), (548, 102), (538, 168)])                                                       # la tête
    c.move_to(412, 112); c.line_to(470, 128); c.line_to(532, 110); c.line_to(530, 98); c.line_to(470, 112); c.line_to(414, 98); c.close_path()
    rgb(c, (40, 60, 100)); c.fill()                                                                                                     # le front, froncé
    c.move_to(470, 252); c.curve_to(430, 220, 404, 262, 434, 296); c.line_to(470, 334); c.line_to(506, 296); c.curve_to(536, 262, 510, 220, 470, 252); c.close_path()
    rgb(c, (60, 20, 50)); c.fill()                                                                                                      # la cavité du cœur
    return cv2.resize(from_cairo(s), (w, h), interpolation=cv2.INTER_AREA)
GOL = golem_layer()
FLO_B, FLO_R = char_layer('flocon_haut', 112, amb=(0.55, 0.62, 0.85), rim=(255, 150, 200), side=-1, rimw=4, rimk=1.0)
def golem_fx(x, M, t, z, glint=True):
    beat = (math.sin(t * 3.2) + 1) / 2
    hx, hy = tf(M, 470, 286); add(x, glow_pts([(hx, hy, 70 * z, PINK, 0.35 + 0.35 * beat), (hx, hy, 26 * z, (255, 190, 220), 0.7)], x.shape[1], x.shape[0], sigma=16), 1.0)
    eclat(x, hx, hy, t, 0.9, 0.7 * z, col=(255, 170, 210))
    a = ease((t - 0.4) / 0.6)
    if a > 0:
        pts = []
        for ex in (450, 494):
            X, Y = tf(M, ex, 118); pts.append((X, Y, 14 * z, (120, 200, 255), 0.9 * a))
            cv2.ellipse(x, (int(X * 16), int(Y * 16)), (int(9 * z * 16), int(4.5 * z * 16)), 0, 0, 360, (220, 245, 255), -1, cv2.LINE_AA, 4)
        add(x, glow_pts(pts, x.shape[1], x.shape[0], sigma=10), 1.0)
S2_BASE = over(B3s.copy(), GOL)
S2_BASE = over(S2_BASE, FLO_B, 960, CH - 16 - FLO_B.shape[0]); S2_BASE = add(S2_BASE, FLO_R[..., :3], 0.9, 960, CH - 16 - FLO_B.shape[0])
S2_BASE = (S2_BASE * vignette(W, CH, 0.5)).astype(np.uint8)
STOMP = [0.9, 3.4]
def S2(t, D, i):
    shake = sum(6 * math.exp(-(t - s_) * 8) * math.cos((t - s_) * 55) for s_ in STOMP if t >= s_)
    z = 1.0 + 0.07 * ease(t / D); M = push_matrix(W, CH, W, CH, z, 470, 250, ox=470, oy=250, dy=shake)
    x = warp(S2_BASE, M); golem_fx(x, M, t, z)
    x = add(x, snow_layer(110, 112, t + 7), 0.55)
    return frame_out(x, 'Le dernier éclat est dans le cœur du Golem. Ce soir, c’est lui ou rien.', capa=fade(t, 1.2, D - 0.4), i=i)

# ---------------------------------------------------------------- S3 · titre
S3 = title_shot('La nuit de Noël', 'ÉPISODE 18   ·   JEUDI 24 DÉCEMBRE', NOEL)

# ---------------------------------------------------------------- S4 · les règles, sur le vrai combat
TL = HERE + 'tl/'
CARDS = [int(v) for v in os.environ.get('CARDS', '0,6,10,14').split(',')]
LAB = os.environ.get('LABS', 'Vague finale : le Golem de givre arrive|Sors du cercle avant qu’il frappe|Les mini-golems foncent sur toi|Le Golem est vaincu : Noël est sauvé').split('|')
cards = [(load_rgb(TL + f'f{CARDS[k]:04d}.jpg'), 0.3 + 2.3 * k, LAB[k]) for k in range(4)]
S4 = rules_shot('LA NUIT DU GOLEM   ·   LE FINAL', 'Le dernier éclat est dans son cœur.',
                [('Après chaque frappe, son cœur rose brille : vise-le.', 1.0, (255, 160, 200)),
                 ('Ses mini-golems foncent sur toi : la canne à sucre les repousse.', 2.4, None),
                 ('Un chocolat chaud t’attend quelque part sur la carte.', 3.8, None),
                 ('Seuls tes quatre premiers essais comptent pour le classement.', 5.4, (250, 214, 120))],
                [('Flèches ou ZQSD · bouger', 0.6, (205, 210, 220)), ('Clic · boule de neige', 2.9, (230, 240, 255)),
                 ('Clic maintenu une seconde · boule glacée', 5.2, (150, 200, 250)), ('Espace · canne à sucre', 7.0, PINK)],
                'SCORE :  MONSTRES REPOUSSÉS  ·  LE GOLEM  ·  BONUS DE TEMPS', cards, eye_col=(255, 150, 190), legend_y=312)

# ---------------------------------------------------------------- S5 · Mamie et Flocon au feu de la veillée
BF = plate(os.environ.get('BG5', 'fire4n'), 'nuit', 200, 0.45)
WARM = np.zeros((CH, W, 3), np.float32); yy, xx = np.mgrid[0:CH, 0:W].astype(np.float32)
WARM += np.exp(-(((xx - 640) / 330) ** 2 + ((yy - 470) / 200) ** 2))[..., None] * np.float32([255, 140, 60]); WARM = np.clip(WARM * 0.45, 0, 255).astype(np.uint8)
def fire(x, M, t, z, layer):
    if layer != 'avant': return
    X, Y = tf(M, 640, 500); lay = np.zeros((170, 150, 3), np.uint8); r = np.random.default_rng(9)
    for k in range(8):
        ph = r.uniform(0, 6.3); h = 60 + 30 * math.sin(t * (6 + k) + ph) * 0.5 + r.uniform(0, 30); w_ = 16 + r.uniform(0, 12); ox = r.uniform(-30, 30) + 5 * math.sin(t * 5 + ph)
        col = [(255, 90, 30), (255, 150, 50), (255, 210, 120)][k % 3]
        pts = np.array([(75 + ox - w_, 160), (75 + ox - w_ * 0.4, 160 - h * 0.6), (75 + ox + 3 * math.sin(t * 9 + ph), 160 - h), (75 + ox + w_ * 0.45, 160 - h * 0.55), (75 + ox + w_, 160)], np.float32)
        cv2.fillPoly(lay, [(pts * 16).astype(np.int32)], col, cv2.LINE_AA, 4)
    for k in range(5): cv2.line(lay, ((30 + k * 22) * 16, 166 * 16), ((60 + k * 12) * 16, 150 * 16), (70, 45, 30), 5, cv2.LINE_AA, 4)
    add(x, cv2.GaussianBlur(lay, (0, 0), 2.6), 1.0, X - 75, Y - 166)
    fl = 0.8 + 0.2 * math.sin(t * 13) * math.sin(t * 7)
    add(x, glow_pts([(X, Y - 60, 90, (255, 130, 50), 0.4 * fl)], x.shape[1], x.shape[0], sigma=30), 1.0)
S5 = dialog_shot(BF, '— Vise son cœur quand il brille. Et reviens-nous vite.',
                 [dict(sprite='mamie', h=270, x=430, feet=480, amb=(0.62, 0.62, 0.8), rim=(255, 160, 90), side=1, talk=True, rimk=1.1),
                  dict(sprite='flocon', h=196, x=860, feet=486, amb=(0.62, 0.62, 0.8), rim=(255, 160, 90), side=-1, rimk=1.1)],
                 center=(640, 320), blur=1.6, dim=0.8, props=fire, warm=WARM, snow=(60, 113, 0.35))

# ---------------------------------------------------------------- S6 · le combat
S6 = game_shot(HERE + 'clip', 'La nuit du Golem  ·  le final  ·  4 essais officiels')

CUTS = [(S1, 0.0, 6.5), (S2, 6.5, 13.0), (S3, 13.0, 18.0), (S4, 18.0, 28.0), (S5, 28.0, 36.0), (S6, 36.0, DUR)]

def poster():
    bg = cv2.resize(B3, (int(1920 * 720 / 804), 720), interpolation=cv2.INTER_AREA); ox0 = (bg.shape[1] - W) // 2; x = bg[:, ox0:ox0 + W].copy()
    sx, ox, oy = 1.3, -60.0, 30.0; M = np.float32([[sx, 0, ox], [0, sx, oy]])
    x = over(x, golem_layer(2, W, H, sx, ox, oy))
    fb, fr = char_layer('flocon_haut', 150, amb=(0.55, 0.62, 0.85), rim=(255, 150, 200), side=-1, rimw=5, rimk=1.0)
    over(x, fb, 1000, H - 24 - fb.shape[0]); add(x, fr[..., :3], 0.9, 1000, H - 24 - fb.shape[0])
    x = (x * vignette(W, H, 0.4)).astype(np.uint8); golem_fx(x, M, 3.0, sx)
    return grain(x, 3)

if __name__ == '__main__': main(CUTS, DUR, HERE, 'ep18', poster)
