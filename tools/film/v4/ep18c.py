# Épisode 18 (refait le 21/12 au soir) · La nuit de Noël (porte du jeudi 24 décembre : « La nuit du Golem », le nouveau jeu en 3D) — 46,5 s
# Le fort sous l'aurore ; le Golem bleu clair dans sa cour (les vraies images du jeu) ; le titre ; les règles ; Mamie et Flocon au feu de la veillée ;
# la partie (l'acte 3, le cœur). Images : rendu/livraison/golem-bleu-essai-sans-interface.mp4 de l'agent, extraites dans ep18c/jeu/ (f0000.jpg…).
# L'ancien film (le combat de l'aventure de Flocon) reste dans ep18.py.
import sys; sys.path.insert(0, '/home/claude/films')
from epkit import *

HERE = FILMS + 'ep18c/'; DUR = 46.5; SRC = HERE + 'jeu/'
AMBRE = (255, 184, 110)
# FINAL=23 : le grand final passe le 23, ce film devient l'épisode 17 du mercredi 23 (les deux derniers éclats)
V23 = os.environ.get('FINAL') == '23'; SORTIE = FILMS + 'ep18c-23/' if V23 else HERE
# repères dans la vidéo du jeu (images à 30 i/s)
J = dict(golem=int(os.environ.get('J_GOLEM', 1585)),            # le Golem dans la cour, les braseros (S2, ralenti à 24 i/s)
         cartes=[int(v) for v in os.environ.get('J_CARTES', '450,1440,1980,2520').split(',')],
         partie=int(os.environ.get('J_PARTIE', 1845)))           # l'acte 3 (S6)
NJ = len([f for f in os.listdir(SRC) if f.endswith('.jpg')]) if os.path.isdir(SRC) else 0
def gv(i):
    im = load_rgb(SRC + f'f{min(NJ - 1, max(0, i)):04d}.jpg')
    return im if im.shape[1] == 1280 else cv2.resize(im, (1280, 720), interpolation=cv2.INTER_AREA)

# ---------------------------------------------------------------- S1 · le soir de Noël, le fort sous l'aurore
A = plate('s7x', 'nuit', 200, 0.45)
def fort(x, M, t, s):
    X, Y = tf(M, 960, 235); p = 0.55 + 0.2 * math.sin(t * 1.7)
    add(x, glow_pts([(X, Y, 60, (120, 190, 255), 0.45 * p), (X, Y, 18, (200, 230, 255), 0.6 * p)], x.shape[1], x.shape[0], sigma=18), 1.0)
S1 = plate_shot(A, 'Deux jours avant Noël, tout l’archipel regarde vers le fort du Golem.' if V23 else 'Le soir de Noël, tout l’archipel regarde vers le fort du Golem.', z=(1.0, 1.14), center=(960, 300), fx=fort, fade_in=1.2, cap=(1.4, 0.5), snow=(80, 111, 0.4))

# ---------------------------------------------------------------- S2 · le Golem dans sa cour (images du jeu)
def s2(t, D, i):
    x = cv2.resize(gv(J['golem'] + int(t * 24)), (W, CH), interpolation=cv2.INTER_AREA)
    x = (x * VIG).astype(np.uint8)
    cap = ('Les deux derniers éclats sont dans son cœur, glacés.' if V23 else 'Le dernier éclat est dans son cœur, glacé.') if t < 3.2 else 'On ne va pas le battre : on va le réchauffer.'
    a = fade(t, 0.5, 2.9, 0.3) if t < 3.2 else fade(t - 3.2, 0.3, D - 3.2 - 0.3, 0.3)
    return frame_out(x, cap, capa=a, italic=True, i=i)

# ---------------------------------------------------------------- S3 · titre
S3 = title_shot('La nuit du Golem', 'ÉPISODE 17   ·   MERCREDI 23 DÉCEMBRE', AMBRE) if V23 else title_shot('La nuit de Noël', 'ÉPISODE 18   ·   JEUDI 24 DÉCEMBRE', AMBRE)

# ---------------------------------------------------------------- S4 · les règles, sur les vraies images du jeu
def carte(k): return gv(k)[40:680, 140:1140]
cards = [(carte(J['cartes'][0]), 0.3, 'Le réveil : les braseros'), (carte(J['cartes'][1]), 2.6, 'La tempête : les lanternes'),
         (carte(J['cartes'][2]), 5.0, 'Le cœur : la flamme'), (carte(J['cartes'][3]), 7.2, 'Une place à la tablée')]
S4 = rules_shot('LA NUIT DU GOLEM   ·   LE FINAL', 'Rallumer le cœur du Golem.',
                [('Trouve les fagots sous la neige et rallume les quatre braseros.', 1.0, None),
                 ('La tempête disperse les lanternes : rapporte-les à la tablée.', 2.4, None),
                 ('Quand sa poitrine s’illumine, lance la flamme dans la fêlure.', 3.8, AMBRE),
                 ('Deux essais officiels : le meilleur compte.', 5.4, (250, 214, 120))],
                [('Flèches ou ZQSD · bouger', 0.6, (205, 210, 220)), ('Espace · sauter les ondes', 2.9, (150, 200, 250)),
                 ('Clic · lancer', 5.2, (230, 240, 255)), ('Paillettes et gravures · à chercher', 7.0, (255, 214, 120))],
                'SCORE :  BRASEROS  ·  LANTERNES  ·  FISSURES  ·  TROUVAILLES  ·  SANS COUP DE FROID', cards, eye_col=AMBRE, legend_y=312)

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
S5 = dialog_shot(BF, '— Il n’est pas méchant, mon grand : il a froid. Rallume son cœur.',
                 [dict(sprite='mamie', h=270, x=430, feet=480, amb=(0.62, 0.62, 0.8), rim=(255, 160, 90), side=1, talk=True, rimk=1.1),
                  dict(sprite='flocon', h=196, x=860, feet=486, amb=(0.62, 0.62, 0.8), rim=(255, 160, 90), side=-1, rimk=1.1)],
                 center=(640, 320), blur=1.6, dim=0.8, props=fire, warm=WARM, snow=(60, 113, 0.35))

# ---------------------------------------------------------------- S6 · la partie : le cœur
S6 = game_shot(HERE + 'clip', nmax=330, line='La nuit du Golem  ·  trois actes  ·  deux essais officiels')

CUTS = [(S1, 0.0, 6.5), (s2, 6.5, 13.0), (S3, 13.0, 18.0), (S4, 18.0, 28.0), (S5, 28.0, 36.0), (S6, 36.0, DUR)]

def clip():
    os.makedirs(HERE + 'clip', exist_ok=True)
    for k in range(330): cv2.imwrite(HERE + f'clip/f{k:04d}.jpg', cv2.cvtColor(gv(J['partie'] + k), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 93])

def poster():
    x = cv2.resize(gv(int(os.environ.get('J_AFFICHE', 2190))), (W, H), interpolation=cv2.INTER_CUBIC)
    x = (x * vignette(W, H, 0.35)).astype(np.uint8); return grain(x, 3)

if __name__ == '__main__':
    if sys.argv[1] == 'clip': clip()
    else: main(CUTS, DUR, SORTIE, 'ep17' if V23 else 'ep18', poster)
