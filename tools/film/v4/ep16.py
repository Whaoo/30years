# Épisode 16 · Chut, le Golem dort (porte du mardi 22 décembre, infiltration dans le fort) — 46,5 s
# Le fort du Golem sous l'aurore ; le Golem qui dort, l'éclat au creux de sa main, puis l'œil qui s'ouvre (les vraies images du jeu) ;
# le titre ; les règles ; Mamie et Flocon au pied du fort ; la partie. Le jeu est en hauteur : posé sur son propre reflet flouté.
import sys; sys.path.insert(0, '/home/claude/films')
from epkit import *

HERE = FILMS + 'ep16/'; DUR = 46.5; SRC = HERE + 'chut/'
BLEU = (150, 200, 255)
def gf(i): return load_rgb(SRC + f'f{i:04d}.jpg')                     # une image du jeu, 864 × 1536

def wide(im):
    """l'image en hauteur dans un cadre 16:9 : elle-même agrandie et floutée derrière, une ombre, l'image nette au milieu"""
    q = cv2.resize(im, (320, 568), interpolation=cv2.INTER_AREA)[194:374]            # bande 320 × 180 du milieu, au quart
    bg = cv2.resize(cv2.GaussianBlur(q, (0, 0), 7), (W, H), interpolation=cv2.INTER_LINEAR)
    bg = cv2.convertScaleAbs(bg, alpha=0.5); g = cv2.resize(im, (405, 720), interpolation=cv2.INTER_AREA); x0 = (W - 405) // 2
    bg[:, x0 - 14:x0] = (bg[:, x0 - 14:x0] * np.linspace(1, 0.35, 14)[None, :, None]).astype(np.uint8)
    bg[:, x0 + 405:x0 + 419] = (bg[:, x0 + 405:x0 + 419] * np.linspace(0.35, 1, 14)[None, :, None]).astype(np.uint8)
    bg[:, x0:x0 + 405] = g; return bg

XY = [l.split(',')[4:6] for l in open(SRC + 'etat_xy.txt').read().split('\n')]          # où est Flocon à chaque image (cases)
ZM = rounded(540, 540, 18)
def duo(k, cam):
    """le plan de jeu : à gauche toute la salle, à droite un gros plan qui suit Flocon (repéré par un cadre sur la salle)"""
    im = gf(k); q = cv2.resize(im, (320, 568), interpolation=cv2.INTER_AREA)[194:374]
    bg = cv2.convertScaleAbs(cv2.resize(cv2.GaussianBlur(q, (0, 0), 7), (W, H), interpolation=cv2.INTER_LINEAR), alpha=0.42)
    fx, fy = (9 + float(XY[k][0]) * 46) * 2, (152 + float(XY[k][1]) * 46) * 2
    cam[0] += (fx - cam[0]) * 0.07; cam[1] += (fy - 30 - cam[1]) * 0.07
    cx = int(min(max(cam[0], 240), 864 - 240)); cy = int(min(max(cam[1], 240 + 84), 1536 - 240))
    x0 = 132; g = cv2.resize(im, (405, 720), interpolation=cv2.INTER_AREA)
    s = 405 / 864; cv2.rectangle(g, (int((cx - 240) * s), int((cy - 240) * s)), (int((cx + 240) * s), int((cy + 240) * s)), (255, 226, 150), 1, cv2.LINE_AA)
    bg[:, x0 - 14:x0] = (bg[:, x0 - 14:x0] * np.linspace(1, 0.35, 14)[None, :, None]).astype(np.uint8)
    bg[:, x0 + 405:x0 + 419] = (bg[:, x0 + 405:x0 + 419] * np.linspace(0.35, 1, 14)[None, :, None]).astype(np.uint8)
    bg[:, x0:x0 + 405] = g
    z = cv2.resize(im[cy - 240:cy + 240, cx - 240:cx + 240], (540, 540), interpolation=cv2.INTER_CUBIC).astype(np.float32)
    X, Y = 607, 90; roi = bg[Y:Y + 540, X:X + 540]; roi[:] = (z * ZM + roi * (1 - ZM)).astype(np.uint8)
    return bg

# ---------------------------------------------------------------- S1 · le fort, tout en haut de l'île : une lueur qui respire
A = plate('s7', 'nuit', 200, 0.45)
def breath(x, M, t, s):
    X, Y = tf(M, 960, 232); k = 0.5 + 0.5 * math.sin(t * 1.5 - 1.2)                   # un souffle lent : il dort
    add(x, glow_pts([(X, Y, 30 + 10 * k, (140, 200, 255), 0.35 + 0.3 * k), (X, Y, 7, (230, 245, 255), 0.5 + 0.3 * k)], x.shape[1], x.shape[0], sigma=14), 1.0)
S1 = plate_shot(A, 'Tout en haut de l’île, dans son fort de glace, le Golem s’est endormi.', z=(1.0, 1.14), center=(960, 300), fx=breath, fade_in=1.0, cap=(1.2, 0.5), snow=(60, 91, 0.3))

# ---------------------------------------------------------------- S2 · il dort, l'éclat dans sa main… puis un œil s'ouvre (images du jeu)
def gol(i): return cv2.resize(gf(i)[76:438], (1920, 804), interpolation=cv2.INTER_CUBIC)
def s2(t, D, i):
    k = int(120 + t * 11) if t < 3.3 else int(min(214, 156 + (t - 3.3) * 20))        # il ronfle, puis remue et ouvre un œil
    img = gol(k); zz = 1.0 + 0.1 * ease(t / D); M = push_matrix(1920, 804, W, CH, zz, 960, 380, ox=640, oy=CH * 380 / 804)
    x = warp(img, M); X, Y = tf(M, 956, 609); eclat(x, X, Y, t, k=0.9 * (1 - 0.5 * clamp((t - 4.4) / 0.8)), size=1.1, col=BLEU)
    x = (x * VIG).astype(np.uint8)
    cap = 'Au creux de sa main brille un éclat de l’Étoile. Il dort.' if t < 4.3 else 'Pour l’instant.'
    a = fade(t, 0.5, 3.9, 0.4) if t < 4.3 else fade(t - 4.3, 0.25, D - 4.3 - 0.3, 0.3)
    return frame_out(x, cap, capa=a, italic=True, i=i)

# ---------------------------------------------------------------- S3 · titre
S3 = title_shot('Chut, le Golem dort', 'ÉPISODE 16   ·   MARDI 22 DÉCEMBRE', BLEU)

# ---------------------------------------------------------------- S4 · les règles, sur les vraies images du jeu
cards = [(gf(240)[70:556], 0.3, 'Il ronfle : on avance'), (wide(gf(510)), 2.6, 'Il ouvre un œil : à l’abri derrière un bloc'),
         (gf(125)[1010:1496], 5.0, 'Les dalles de givre, à allumer'), (gf(480)[620:1106], 7.2, 'Les veilleurs voient même les immobiles')]
S4 = rules_shot('CHUT, LE GOLEM DORT   ·   INFILTRATION', 'Traverser le fort sans le réveiller.',
                [('Tant qu’il ronfle, on avance sur la pointe des pattes.', 1.0, None),
                 ('Il ouvre un œil ? On se fige, ou on reste à l’ombre d’un bloc.', 2.4, None),
                 ('Les petits veilleurs, eux, voient même les immobiles.', 3.8, (232, 190, 140)),
                 ('Une seule partie officielle : va jusqu’au bout.', 5.4, (250, 214, 120))],
                [('Flèches ou ZQSD · se déplacer', 0.6, (205, 210, 220)), ('Sur téléphone · glisser le doigt', 2.9, (150, 200, 250)),
                 ('Dalles de givre · les allumer toutes', 5.2, (120, 220, 235)), ('Puis l’éclat · au pied du Golem', 7.0, (255, 214, 120))],
                'SCORE :  SALLES TRAVERSÉES  ·  DISCRÉTION  ·  PAILLETTES  ·  RAPIDITÉ', cards, eye_col=(160, 200, 255), legend_y=312)

# ---------------------------------------------------------------- S5 · Mamie et Flocon au pied du fort
B6 = plate('s6', 'nuit', 200, 0.45)
MX, FX, FEET = 520, 770, 490
S5 = dialog_shot(B6, '— Sur la pointe des pattes, mon grand. Et pas un bruit.',
                 [dict(sprite='mamie', h=270, x=MX, feet=FEET, amb=(0.68, 0.74, 0.95), rim=(170, 255, 210), side=1, talk=True, rimk=0.6),
                  dict(sprite='flocon', h=196, x=FX, feet=FEET + 6, amb=(0.68, 0.74, 0.95), rim=(170, 255, 210), side=-1, rimk=0.5)],
                 center=(640, 320), blur=1.6, dim=0.85, snow=(70, 92, 0.4))

# ---------------------------------------------------------------- S6 · la partie (la salle des veilleurs), puis « À toi de jouer »
os.makedirs(HERE + 'clip', exist_ok=True)
S6 = game_shot(HERE + 'clip', nmax=330, line='Chut, le Golem dort  ·  infiltration  ·  une seule partie officielle')

CUTS = [(S1, 0.0, 6.5), (s2, 6.5, 13.0), (S3, 13.0, 18.0), (S4, 18.0, 28.0), (S5, 28.0, 36.0), (S6, 36.0, DUR)]

def clip():
    os.makedirs(HERE + 'clip', exist_ok=True); cam = [(9 + float(XY[398][0]) * 46) * 2, (152 + float(XY[398][1]) * 46) * 2 - 30]
    for k in range(330): cv2.imwrite(HERE + f'clip/f{k:04d}.jpg', cv2.cvtColor(duo(398 + k, cam), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 93])

def poster():
    x = cv2.resize(gf(240)[96:582], (W, H), interpolation=cv2.INTER_CUBIC)
    eclat(x, 430 * W / 864, (350 - 96) * H / 486, 0.6, k=1.0, size=1.5, col=BLEU)
    x = (x * vignette(W, H, 0.35)).astype(np.uint8); return grain(x, 3)

if __name__ == '__main__':
    if sys.argv[1] == 'clip': clip()
    else: main(CUTS, DUR, HERE, 'ep16', poster)
