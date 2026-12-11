# Épisode 10 · Les grincheux du port (porte du lundi 14 décembre, Pétards de neige) — 46,5 s
# Trois éclats tombent sur l'Archipel du Tri au crépuscule ; les grincheux envahissent les quais ; le titre ; les règles
# (les vrais jardins du jour) ; Flocon et son pétard de neige ; le jeu.
import sys; sys.path.insert(0, '/home/claude/films')
from epkit import *

HERE = FILMS + 'ep10/'; DUR = 46.5
ICE = (150, 215, 255)

# ---------------------------------------------------------------- S1 · trois éclats tombent sur l'île
A = plate('e10a', 'soir', 205, 0.4)
FALLS = [((450, 225), 1.0, (380, -60)), ((960, 465), 1.9, (1150, -60)), ((1080, 540), 2.8, (1500, -60))]   # point d'arrivée (1920 × 804), instant, départ
def falls(x, M, t, s):
    pts = []
    for (tx, ty), t0, (sx, sy) in FALLS:
        u = (t - t0) / 0.8
        if u < 0: continue
        if u < 1:
            e = u * u; px, py = sx + (tx - sx) * e, sy + (ty - sy) * e
            for k in range(14):                                         # la traînée
                v = max(0.0, e - k * 0.035); qx, qy = sx + (tx - sx) * v, sy + (ty - sy) * v; X, Y = tf(M, qx, qy)
                pts.append((X, Y, (7 - k * 0.4) * s * 1.5, GOLD, 0.9 * (1 - k / 14)))
            X, Y = tf(M, px, py); eclat(x, X, Y, t, 0.9, 0.55 * s * 1.5)
        else:
            X, Y = tf(M, tx, ty); fl = math.exp(-(t - t0 - 0.8) * 3.5)
            pts.append((X, Y, 34 * s * 1.5 * (0.5 + fl), (255, 225, 160), 0.55 * fl + 0.1))
            eclat(x, X, Y, t + t0, 0.55 + 0.6 * fl, 0.42 * s * 1.5)
    if pts: add(x, glow_pts(pts, x.shape[1], x.shape[0], sigma=8), 1.0)
S1 = plate_shot(A, 'Trois éclats sont tombés sur l’Archipel du Tri.', z=(1.0, 1.1), center=(960, 400), fx=falls, fade_in=1.0, snow=(60, 61, 0.35))

# ---------------------------------------------------------------- S2 · les grincheux sur les quais
Dq = plate('e10d', 'soir', 205, 0.4)
def sprite_frames(draw, w, h, n, k=2):
    out = []
    for f in range(n):
        s, c = surface(w * k, h * k); c.scale(k, k); draw(c, f); out.append(cv2.resize(from_cairo(s), (w, h), interpolation=cv2.INTER_AREA))
    return out
def crab(c, f):                                                    # crabe des glaces : carapace bleu glace, pinces levées
    c.translate(40, 34); rgb(c, (70, 110, 150)); c.set_line_width(2.6); c.set_line_cap(1)
    for sgn in (-1, 1):
        for k in range(3):
            a = 0.35 + k * 0.3 + (0.12 if (f + k) % 2 else -0.12); c.move_to(sgn * 12, 4); c.line_to(sgn * (24 + 4 * k), 4 + 10 * math.sin(a) + 6); c.stroke()
        c.move_to(sgn * 14, -4); c.line_to(sgn * 24, -18 - (3 if f % 2 else 0)); c.stroke()
        c.save(); c.translate(sgn * 26, -22 - (3 if f % 2 else 0)); c.scale(1, 0.75); c.arc(0, 0, 8, 0, 6.3); c.restore(); rgb(c, (150, 200, 235)); c.fill_preserve(); rgb(c, (60, 100, 140)); c.set_line_width(1.4); c.stroke()
    c.save(); c.scale(1, 0.62); c.arc(0, 0, 18, 0, 6.3); c.restore(); rgb(c, (160, 210, 240)); c.fill_preserve(); rgb(c, (60, 100, 140)); c.set_line_width(1.6); c.stroke()
    for sgn in (-1, 1):
        c.move_to(sgn * 6, -9); c.line_to(sgn * 7, -17); rgb(c, (60, 100, 140)); c.set_line_width(1.6); c.stroke()
        c.arc(sgn * 7, -19, 3.4, 0, 6.3); rgb(c, (255, 255, 255)); c.fill(); c.arc(sgn * 7 - sgn * 0.6, -18.4, 1.6, 0, 6.3); rgb(c, (20, 20, 30)); c.fill()
        c.move_to(sgn * 3, -23); c.line_to(sgn * 11, -21); c.set_line_width(1.6); rgb(c, (40, 60, 90)); c.stroke()
def grognon(c, f):                                                 # bonhomme grognon : deux boules, sourcils froncés, bras de bois
    c.translate(30, 70); bob = 2 if f % 2 else 0
    c.arc(0, -18, 18, 0, 6.3); rgb(c, (238, 242, 250)); c.fill_preserve(); rgb(c, (150, 160, 185)); c.set_line_width(1.4); c.stroke()
    c.arc(0, -44 - bob, 13, 0, 6.3); rgb(c, (244, 246, 252)); c.fill_preserve(); rgb(c, (150, 160, 185)); c.stroke()
    for sgn in (-1, 1):
        c.arc(sgn * 5, -46 - bob, 1.8, 0, 6.3); rgb(c, (25, 25, 30)); c.fill()
        c.move_to(sgn * 9, -53 - bob); c.line_to(sgn * 2, -50 - bob); c.set_line_width(2); c.stroke()
        c.move_to(sgn * 16, -26); c.line_to(sgn * 28, -34 + (4 if (f + (sgn > 0)) % 2 else 0)); rgb(c, (90, 60, 40)); c.set_line_width(2.2); c.stroke()
    c.move_to(-4, -38 - bob); c.curve_to(-2, -40 - bob, 2, -40 - bob, 4, -38 - bob); rgb(c, (25, 25, 30)); c.set_line_width(1.6); c.stroke()
    c.move_to(1, -44 - bob); c.line_to(9, -42 - bob); c.line_to(1, -41 - bob); c.close_path(); rgb(c, (240, 130, 50)); c.fill()
def bat(c, f):                                                     # chauve-souris de givre
    c.translate(40, 24); up = [-14, -4, 8, -4][f % 4]
    for sgn in (-1, 1):
        c.move_to(sgn * 6, 0); c.curve_to(sgn * 18, up - 6, sgn * 30, up - 2, sgn * 36, up + 2); c.line_to(sgn * 28, up + 6); c.line_to(sgn * 22, up + 3); c.line_to(sgn * 15, 6); c.close_path()
        rgb(c, (175, 215, 245)); c.fill_preserve(); rgb(c, (80, 120, 160)); c.set_line_width(1.2); c.stroke()
    c.arc(0, 0, 8, 0, 6.3); rgb(c, (195, 225, 250)); c.fill_preserve(); rgb(c, (80, 120, 160)); c.stroke()
    for sgn in (-1, 1): c.arc(sgn * 3, -1, 1.5, 0, 6.3); rgb(c, (30, 30, 40)); c.fill()
CRAB = sprite_frames(crab, 80, 56, 2); GROG = sprite_frames(grognon, 60, 76, 2); BAT = sprite_frames(bat, 80, 48, 4)
MOBS = [  # (frames, x0, y0, vx, vy, cadence, apparition, échelle) en coordonnées 1920 × 804
    (CRAB, 120, 580, 70, 0, 8, 0.3, 1.0), (CRAB, 1500, 590, -60, 0, 8, 1.1, 1.1), (GROG, 830, 470, 18, 0, 3, 0.6, 0.9), (GROG, 1300, 440, -14, 0, 3, 1.6, 0.8),
    (GROG, 1700, 520, -22, 0, 3, 2.4, 1.1), (BAT, 1950, 150, -150, 8, 10, 0.8, 1.0), (BAT, -100, 250, 130, -6, 10, 2.6, 0.9), (CRAB, 900, 640, 45, 0, 8, 3.0, 0.95)]
def mobs(x, M, t, s):
    eyes = []
    for fr, x0, y0, vx, vy, cad, t0, sc in MOBS:
        if t < t0: continue
        a = ease((t - t0) / 0.4); px, py = x0 + vx * (t - t0), y0 + vy * (t - t0) + (3 * math.sin(t * 9 + x0) if fr is BAT else 0)
        im = fr[int(t * cad) % len(fr)]; z = s * 1.5 * sc
        im = cv2.resize(im, None, fx=z, fy=z, interpolation=cv2.INTER_AREA); X, Y = tf(M, px, py)
        over(x, im, X - im.shape[1] / 2, Y - im.shape[0], a)
        if fr is GROG: eyes += [(X + k * 5 * z, Y - 46 * z, 5 * z, (255, 60, 30), 0.6 * a) for k in (-1, 1)]
    if eyes: add(x, glow_pts(eyes, x.shape[1], x.shape[0], sigma=4), 1.0)
S2 = plate_shot(Dq, 'Depuis, les grincheux ont envahi les jardins et les quais.', z=(1.0, 1.06), center=(960, 470), fx=mobs, snow=(70, 62, 0.35))

# ---------------------------------------------------------------- S3 · titre
S3 = title_shot('Les grincheux du port', 'ÉPISODE 10   ·   LUNDI 14 DÉCEMBRE', ICE)

# ---------------------------------------------------------------- S4 · les règles, sur les vrais jardins du jour
TL = HERE + 'tl/'
cards = [(load_rgb(TL + 'f0016.jpg'), 0.3, 'Jardin 1 · Le jardin de Mamie'), (load_rgb(TL + 'f0072.jpg'), 2.8, 'Jardin 2 · Le port gelé'),
         (load_rgb(TL + 'f0128.jpg'), 5.2, 'Jardin 3 · La grotte bleue'), (load_rgb(TL + 'f0176.jpg'), 7.4, 'Jardin 4 · Sous l’aurore')]
S4 = rules_shot('PÉTARDS DE NEIGE   ·   LABYRINTHE', 'Endors tous les grincheux, puis file à l’arche.',
                [('Le pétard éclate en croix au bout de 1,8 seconde :', 1.0, None), ('sa gerbe casse les congères et endort les grincheux.', 1.0, None),
                 ('Ta propre gerbe te givre : une vie de moins.', 3.2, (232, 170, 140)), ('4 jardins, 4 minutes, 3 vies. Au bout, l’éclat de l’Étoile.', 5.0, None)],
                [('Bonhomme grognon · vient renifler tes pétards', 2.0, (236, 240, 248)), ('Crabe des glaces · fonce s’il te voit', 2.8, (150, 205, 238)),
                 ('Chauve-souris de givre · vole par-dessus tout', 4.6, (190, 225, 250)), ('Le Bougon · deux gerbes pour l’endormir', 7.0, (214, 90, 70))],
                'SCORE :  GRINCHEUX ENDORMIS  ·  RÉACTIONS EN CHAÎNE  ·  CONGÈRES  ·  BONUS  ·  JARDINS  ·  L’ÉCLAT  ·  TEMPS ET VIES GARDÉS', cards, eye_col=(150, 200, 235), legend_y=312)

# ---------------------------------------------------------------- S5 · Flocon et son pétard de neige
B = plate('e10b', 'soir', 205, 0.4)
def petard_layer(k=2):
    s, c = surface(60 * k, 60 * k); c.scale(k, k); c.translate(30, 34)
    c.arc(0, 0, 15, 0, 6.3); rgb(c, (244, 247, 252)); c.fill_preserve(); rgb(c, (150, 165, 190)); c.set_line_width(1.4); c.stroke()
    c.rectangle(-15, -3, 30, 6); rgb(c, (205, 45, 45)); c.fill(); c.rectangle(-3, -15, 6, 30); c.fill()
    c.move_to(0, -15); c.curve_to(4, -22, -3, -24, 2, -29); rgb(c, (170, 215, 245)); c.set_line_width(2); c.stroke()
    return cv2.resize(from_cairo(s), (60, 60), interpolation=cv2.INTER_AREA)
PET = petard_layer()
MX, FX, FEET = 520, 730, 470
def props(x, M, t, z, layer):
    if layer != 'avant': return
    X, Y = tf(M, FX + 52, FEET - 110); pz = cv2.resize(PET, None, fx=z * 1.1, fy=z * 1.1); over(x, pz, X - pz.shape[1] / 2, Y - pz.shape[0] / 2 + 2 * math.sin(t * 3))
    sp = [(X + 2 + 5 * math.sin(t * 17 + k), Y - 30 * z - k * 3, 2.6 - k * 0.5, (200, 235, 255), 0.9 - k * 0.2) for k in range(4)]   # la mèche de givre qui crépite
    add(x, glow_pts(sp, sigma=2), 1.4)
WARM = np.zeros((CH, W, 3), np.uint8)
S5 = dialog_shot(B, '— Un pétard de neige, et au dodo ! Mais moi, je ne reste pas dans la gerbe.',
                 [dict(sprite='mamie', h=270, x=MX, feet=FEET, amb=(0.82, 0.76, 0.8), rim=(255, 200, 170), side=1),
                  dict(sprite='flocon', h=196, x=FX, feet=FEET + 6, amb=(0.84, 0.78, 0.82), rim=(255, 200, 170), side=-1, talk=True)],
                 center=(630, 300), blur=1.4, dim=0.86, props=props)

# ---------------------------------------------------------------- S6 · le jeu
S6 = game_shot(HERE + 'clip', 'Pétards de neige  ·  labyrinthe  ·  4 essais officiels')

CUTS = [(S1, 0.0, 6.5), (S2, 6.5, 13.0), (S3, 13.0, 18.0), (S4, 18.0, 28.0), (S5, 28.0, 36.0), (S6, 36.0, DUR)]

def poster():
    """l'affiche : le port au crépuscule, les grincheux sur les quais, un éclat qui tombe"""
    big = cv2.resize(Dq, (int(1920 * 720 / 804), 720), interpolation=cv2.INTER_AREA)
    ox = (big.shape[1] - W) // 2; x = big[:, ox:ox + W].copy(); s = 720 / 804
    M = np.float32([[s, 0, -ox], [0, s, 0]])
    mobs(x, M, 4.2, s * 1.15)
    eclat(x, 860, 120, 2.0, 1.1, 1.0)
    x = (x * vignette(W, H, 0.4)).astype(np.uint8)
    return grain(x, 3)

if __name__ == '__main__': main(CUTS, DUR, HERE, 'ep10', poster)
