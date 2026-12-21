# Épisode 16 (refait le 21/12 au soir) · La chute de l'Étoile (porte du mardi 22 décembre, le nouveau jeu fait par l'agent du PC) — 46,5 s
# Le village sous l'aurore, le grand sapin qui attend son étoile, et là-haut un éclat qui file encore ; Flocon sur l'éclat (les vraies images du jeu) ;
# le titre ; les règles ; Mamie et Flocon ; la partie.
# Les images du jeu : rendu/livraison/chute-essai-sans-interface.mp4 de l'agent, extraites par « python3 ep16c.py jeu <vidéo> » dans ep16c/jeu/.
import sys; sys.path.insert(0, '/home/claude/films')
from epkit import *

HERE = FILMS + 'ep16c/'; DUR = 46.5; SRC = HERE + 'jeu/'
os.makedirs(HERE, exist_ok=True)
# repères dans la vidéo du jeu (en images, 30 i/s), à régler en regardant la planche : python3 ep16c.py planche
J = dict(chute=int(os.environ.get('J_CHUTE', 60)),           # Flocon sur l'éclat, dans l'aurore (S2)
         cartes=[int(v) for v in os.environ.get('J_CARTES', '300,900,1500,2400').split(',')],   # les quatre cartes des règles
         partie=int(os.environ.get('J_PARTIE', 450)))         # début du plan de jeu (S6)
NJ = len([f for f in os.listdir(SRC) if f.endswith('.jpg')]) if os.path.isdir(SRC) else 0
NOIR = np.zeros((720, 1280, 3), np.uint8)
def gv(i):
    """une image du jeu, 1280 × 720 (noire tant que la vidéo n'est pas là)"""
    if not NJ: return NOIR.copy()
    im = load_rgb(SRC + f'f{min(NJ - 1, max(0, i)):04d}.jpg')
    return im if im.shape[1] == 1280 else cv2.resize(im, (1280, 720), interpolation=cv2.INTER_AREA)

# ---------------------------------------------------------------- S1 · le village sous l'aurore ; un éclat file encore dans le ciel
A = plate('f2', 'nuit', 200, 0.45)
def filante(x, M, t, s):
    u = clamp((t - 1.2) / 4.6)                                       # l'éclat traverse le ciel de droite à gauche, en descendant
    pts = []
    for j in range(26):
        v = max(0.0, u - j * 0.012); X, Y = tf(M, 1500 - 900 * v, 70 + 170 * v + 40 * v * v)
        pts.append((X, Y, 9 - j * 0.3, (255, 214, 140), (1 - j / 26) ** 1.6 * 0.55 * (u > 0)))
    add(x, glow_pts(pts, x.shape[1], x.shape[0], sigma=8), 1.0)
    if u > 0: X, Y = tf(M, 1500 - 900 * u, 70 + 170 * u + 40 * u * u); eclat(x, X, Y, t, k=0.95, size=0.9)
S1 = plate_shot(A, 'Au village, le grand sapin attend toujours son étoile… et là-haut, un éclat file encore.', z=(1.0, 1.1), center=(960, 380),
                fx=filante, fade_in=1.0, cap=(1.4, 0.5), snow=(50, 91, 0.25))

# ---------------------------------------------------------------- S2 · Flocon sur l'éclat, dans l'aurore (images du jeu)
def s2(t, D, i):
    x = cv2.resize(gv(J['chute'] + int(t * 30)), (W, CH), interpolation=cv2.INTER_AREA)
    x = (x * VIG).astype(np.uint8)
    cap = 'Le vingt-deuxième éclat n’est jamais retombé.' if t < 3.2 else 'Alors Flocon a sauté dessus.'
    a = fade(t, 0.5, 2.9, 0.3) if t < 3.2 else fade(t - 3.2, 0.3, D - 3.2 - 0.3, 0.3)
    return frame_out(x, cap, capa=a, italic=True, i=i)

# ---------------------------------------------------------------- S3 · titre
S3 = title_shot('La chute de l’Étoile', 'ÉPISODE 16   ·   MARDI 22 DÉCEMBRE', GOLD)

# ---------------------------------------------------------------- S4 · les règles, sur les vraies images du jeu
def carte(k): return gv(k)[40:680, 140:1140]                      # un cadrage au milieu de l'image
cards = [(carte(J['cartes'][0]), 0.3, 'Les voiles de l’aurore : le combo'), (carte(J['cartes'][1]), 2.6, 'Les nuages de neige : gare aux cristaux'),
         (carte(J['cartes'][2]), 5.0, 'Au-dessus de l’archipel'), (carte(J['cartes'][3]), 7.2, 'La cime du sapin : viser juste')]
S4 = rules_shot('LA CHUTE DE L’ÉTOILE   ·   GRAND JEU', 'Guider l’éclat jusqu’à la cime du grand sapin.',
                [('On dirige la chute : traverse les voiles d’aurore pour le combo.', 1.0, None),
                 ('Freiner : Flocon ouvre son écharpe. Piquer : plus vite, plus de points.', 2.4, None),
                 ('Les cristaux de glace ternissent l’éclat : évite-les.', 3.8, (150, 200, 250)),
                 ('Deux essais officiels : le meilleur compte.', 5.4, (250, 214, 120))],
                [('Flèches ou ZQSD · diriger', 0.6, (205, 210, 220)), ('Sur téléphone · glisser le doigt', 2.9, (150, 200, 250)),
                 ('Paillettes et voiles · les points', 5.2, (120, 220, 235)), ('Puis la cime · atterrir au centre', 7.0, (255, 214, 120))],
                'SCORE :  PAILLETTES  ·  VOILES  ·  COMBO  ·  LUMIÈRE GARDÉE  ·  ATTERRISSAGE', cards, eye_col=(255, 214, 140), legend_y=312)

# ---------------------------------------------------------------- S5 · Mamie et Flocon au pied du grand sapin
B5 = plate('f1', 'nuit', 200, 0.45)
MX, FX, FEET = 520, 770, 490
S5 = dialog_shot(B5, '— Tiens-toi bien, mon grand… et vise la cime du sapin !',
                 [dict(sprite='mamie', h=270, x=MX, feet=FEET, amb=(0.7, 0.74, 0.92), rim=(255, 220, 160), side=1, talk=True, rimk=0.6),
                  dict(sprite='flocon', h=196, x=FX, feet=FEET + 6, amb=(0.7, 0.74, 0.92), rim=(255, 220, 160), side=-1, rimk=0.5)],
                 center=(640, 320), blur=1.6, dim=0.85, snow=(70, 92, 0.4))

# ---------------------------------------------------------------- S6 · la partie, puis « À toi de jouer »
S6 = game_shot(HERE + 'clip', nmax=330, line='La chute de l’Étoile  ·  trois ciels  ·  deux essais officiels')

CUTS = [(S1, 0.0, 6.5), (s2, 6.5, 13.0), (S3, 13.0, 18.0), (S4, 18.0, 28.0), (S5, 28.0, 36.0), (S6, 36.0, DUR)]

def jeu(video):
    os.makedirs(SRC, exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', video, '-vf', 'fps=30,scale=1280:720', '-q:v', '3', '-start_number', '0', SRC + 'f%04d.jpg'], check=True)
    print(len(os.listdir(SRC)), 'images')

def planche():
    """une image toutes les 3 s, numérotée, pour choisir les repères"""
    ks = list(range(0, NJ, 90)); cols = 6; w, h = 320, 180
    S = np.zeros(((h + 18) * ((len(ks) + cols - 1) // cols), w * cols, 3), np.uint8)
    for n, k in enumerate(ks):
        y, x0 = (n // cols) * (h + 18), (n % cols) * w; S[y:y + h, x0:x0 + w] = cv2.resize(gv(k), (w, h), interpolation=cv2.INTER_AREA)
        cv2.putText(S, str(k), (x0 + 4, y + h + 14), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 220, 120), 1, cv2.LINE_AA)
    cv2.imwrite(HERE + 'planche.jpg', cv2.cvtColor(S, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 85])

def clip():
    os.makedirs(HERE + 'clip', exist_ok=True)
    for k in range(330): cv2.imwrite(HERE + f'clip/f{k:04d}.jpg', cv2.cvtColor(gv(J['partie'] + k), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 93])

def poster():
    x = cv2.resize(gv(int(os.environ.get('J_AFFICHE', J['chute'] + 60))), (W, H), interpolation=cv2.INTER_CUBIC)
    x = (x * vignette(W, H, 0.35)).astype(np.uint8); return grain(x, 3)

if __name__ == '__main__':
    if sys.argv[1] == 'jeu': jeu(sys.argv[2])
    elif sys.argv[1] == 'planche': planche()
    elif sys.argv[1] == 'clip': clip()
    else: main(CUTS, DUR, HERE, 'ep16', poster)
