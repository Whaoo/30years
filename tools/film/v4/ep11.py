# Épisode 11 · Le relais du port (porte du mardi 15 décembre, Relais Express) — 46,5 s
# La Grande Trieuse s'emballe et crache des colis sur l'île ; les paquets s'entassent devant les maisons ; le titre ; les règles
# (les vrais services du jour) ; Mamie et la fusion de deux colis ; le jeu.
import sys; sys.path.insert(0, '/home/claude/films')
from epkit import *

HERE = FILMS + 'ep11/'; DUR = 46.5
AMBER = (255, 176, 70)
PAPER = [((196, 150, 100), (200, 50, 50)), ((214, 70, 64), (250, 220, 120)), ((86, 128, 214), (250, 250, 250)), ((110, 170, 110), (214, 70, 64)),
         ((234, 186, 64), (200, 50, 50)), ((170, 110, 190), (250, 220, 120)), ((196, 150, 100), (86, 128, 214)), ((240, 240, 236), (214, 70, 64))]

def parcel(w, h, col, rib, k=2):
    """un colis vu de trois quarts : face, dessus, ruban et nœud"""
    d = int(h * 0.32); W_, H_ = w + d + 8, h + d + 16
    s, c = surface(W_ * k, H_ * k); c.scale(k, k); c.translate(3, 12 + d)
    dk = tuple(int(v * 0.78) for v in col); lt = tuple(min(255, int(v * 1.12)) for v in col)
    c.move_to(0, 0); c.line_to(d, -d); c.line_to(w + d, -d); c.line_to(w, 0); c.close_path(); rgb(c, lt); c.fill()          # dessus
    c.move_to(w, 0); c.line_to(w + d, -d); c.line_to(w + d, h - d); c.line_to(w, h); c.close_path(); rgb(c, dk); c.fill()     # côté
    c.rectangle(0, 0, w, h); rgb(c, col); c.fill()                                                                           # face
    rgb(c, rib); c.rectangle(w / 2 - 3, 0, 6, h); c.fill(); c.move_to(w / 2 - 3, 0); c.line_to(w / 2 - 3 + d, -d); c.line_to(w / 2 + 3 + d, -d); c.line_to(w / 2 + 3, 0); c.fill()
    c.move_to(d / 2, -d / 2 - 3); c.line_to(w + d / 2, -d / 2 - 3); c.line_to(w + d / 2, -d / 2 + 3); c.line_to(d / 2, -d / 2 + 3); c.fill()
    bx, by = w / 2 + d / 2, -d / 2
    for sgn in (-1, 1): c.save(); c.translate(bx + sgn * 7, by - 5); c.rotate(sgn * 0.5); c.scale(1.4, 0.8); c.arc(0, 0, 5, 0, 6.3); c.restore(); c.fill()
    rgb(c, (40, 30, 30), 0.25); c.set_line_width(1); c.rectangle(0, 0, w, h); c.stroke()
    return cv2.resize(from_cairo(s), (W_, H_), interpolation=cv2.INTER_AREA)
R = np.random.default_rng(15)
PARCELS = [parcel(int(R.uniform(26, 44)), int(R.uniform(20, 34)), *PAPER[k % len(PAPER)]) for k in range(16)]

# ---------------------------------------------------------------- S1 · la Grande Trieuse crache des colis sur l'île
A = plate('w95', 'jour', 210, 0.35)
FLY = [(R.uniform(0.2, 5.6), R.uniform(-200, 300), R.uniform(-120, -40), 825 + R.uniform(-90, 90), 435 + R.uniform(-30, 30), int(R.integers(16)), R.uniform(-3, 3)) for _ in range(52)]
def fly(x, M, t, s):
    for t0, sx, sy, tx, ty, k, spin in FLY:
        u = (t - t0) / 1.4
        if not 0 <= u <= 1: continue
        px = sx + (tx - sx) * u; py = sy + (ty - sy) * u - 260 * math.sin(math.pi * u)
        im = PARCELS[k]; z = s * 1.15 * (1.25 - 0.55 * u)
        im = cv2.resize(im, None, fx=z, fy=z, interpolation=cv2.INTER_AREA)
        rot = cv2.getRotationMatrix2D((im.shape[1] / 2, im.shape[0] / 2), spin * 60 * (t - t0), 1.0); im = cv2.warpAffine(im, rot, (im.shape[1], im.shape[0]))
        X, Y = tf(M, px, py); over(x, im, X - im.shape[1] / 2, Y - im.shape[0] / 2, min(1, (1 - u) * 6))
S1 = plate_shot(A, 'Depuis que la Grande Trieuse s’est emballée…', z=(1.0, 1.12), center=(825, 450), fx=fly, fade_in=1.0)

# ---------------------------------------------------------------- S2 · les paquets s'entassent devant les maisons
C = plate('e11c', 'jour', 210, 0.35)
def piles():
    out = []; R2 = np.random.default_rng(7)
    for (bx, by, ncol, rows, t0, sc) in [(560, 500, 4, 3, 0.2, 1.0), (1120, 495, 3, 3, 1.0, 1.0), (520, 760, 5, 3, 2.0, 1.45), (1330, 700, 3, 2, 3.0, 1.3)]:
        for r in range(rows):
            for cidx in range(ncol - r):
                k = int(R2.integers(16)); im = PARCELS[k]; w = im.shape[1] * sc * 1.5
                x0 = bx + (cidx - (ncol - r - 1) / 2) * w * 0.82 + R2.uniform(-6, 6); y0 = by - r * im.shape[0] * sc * 1.5 * 0.62
                out.append((t0 + (r * 4 + cidx) * 0.28 + R2.uniform(0, 0.15), x0, y0, k, sc))
    return sorted(out, key=lambda p: (p[2] < 700, -p[2]))
PILE = piles()
def drop(x, M, t, s):
    for t0, x0, y0, k, sc in sorted(PILE, key=lambda p: p[2]):
        if t < t0: continue
        u = clamp((t - t0) / 0.45); py = y0 - (1 - u * u) * 700; sq = 1.0
        if u >= 1: sq = 1 - 0.12 * math.exp(-(t - t0 - 0.45) * 12) * math.cos((t - t0 - 0.45) * 30)
        z = s * 1.5 * sc; im = cv2.resize(PARCELS[k], None, fx=z, fy=z * sq, interpolation=cv2.INTER_AREA)
        X, Y = tf(M, x0, py); over(x, im, X - im.shape[1] / 2, Y - im.shape[0])
S2 = plate_shot(C, '… le relais colis du port croule sous les paquets.', z=(1.0, 1.05), center=(960, 520), fx=drop)

# ---------------------------------------------------------------- S3 · titre
S3 = title_shot('Le relais du port', 'ÉPISODE 11   ·   MARDI 15 DÉCEMBRE', AMBER)

# ---------------------------------------------------------------- S4 · les règles, sur les vrais services du jour
TL = HERE + 'tl/'
CARDS = [int(v) for v in os.environ.get('CARDS', '18,66,120,172').split(',')]
cards = [(load_rgb(TL + f'f{CARDS[0]:04d}.jpg'), 0.3, '9 h · l’ouverture'), (load_rgb(TL + f'f{CARDS[1]:04d}.jpg'), 2.6, '12 h · le courrier de midi'),
         (load_rgb(TL + f'f{CARDS[2]:04d}.jpg'), 4.9, '15 h · la tempête'), (load_rgb(TL + f'f{CARDS[3]:04d}.jpg'), 7.2, '18 h · le rush')]
S4 = rules_shot('RELAIS EXPRESS   ·   GRAND JEU', 'Fusionne, sers, et garde le sourire des clients.',
                [('Deux objets pareils en donnent un plus beau : 4 familles, 5 niveaux.', 1.0, None),
                 ('Le sac postal donne un objet pour un peu d’énergie, qui revient toute seule.', 2.4, None),
                 ('Glisse l’objet demandé sur le client avant qu’il s’impatiente.', 3.8, None),
                 ('Un client fâché coûte une étoile à l’avis.', 5.4, (232, 170, 140))],
                [('9 h · l’ouverture, avec le tutoriel', 0.6, (250, 220, 140)), ('12 h · colis de deux objets, clients pressés', 2.9, (240, 190, 110)),
                 ('15 h · la tempête, et Monsieur le Maire', 5.2, (214, 120, 80)), ('18 h · le rush avant la dernière levée', 7.4, (214, 70, 64))],
                'SCORE :  COMMANDES  ·  POURBOIRES  ·  SÉRIES  ·  LISTE DE MAMIE  ·  × L’AVIS DES CLIENTS', cards, eye_col=(240, 190, 110), legend_y=312)

# ---------------------------------------------------------------- S5 · Mamie : deux pareils en font un plus beau
Bm = plate('e11b', 'jour', 210, 0.35)
MX, FX, FEET = 470, 800, 470
SMALL = parcel(34, 26, (86, 128, 214), (250, 250, 250)); BIG = parcel(54, 40, (234, 186, 64), (200, 50, 50))
def props(x, M, t, z, layer):
    if layer != 'avant': return
    cx, cy = 640, FEET - 4; tm = 3.6
    if t < tm:                                                        # les deux colis bleus glissent l'un vers l'autre
        u = ease((t - 1.6) / (tm - 1.6))
        for sgn in (-1, 1):
            X, Y = tf(M, cx + sgn * (70 - 40 * u), cy); im = cv2.resize(SMALL, None, fx=z * 1.4, fy=z * 1.4); over(x, im, X - im.shape[1] / 2, Y - im.shape[0])
    else:
        u = clamp((t - tm) / 0.35); sc = 0.6 + 0.4 * ease(u) + 0.08 * math.sin(clamp((t - tm) / 0.6) * math.pi)
        X, Y = tf(M, cx, cy); im = cv2.resize(BIG, None, fx=z * 1.4 * sc, fy=z * 1.4 * sc); over(x, im, X - im.shape[1] / 2, Y - im.shape[0])
        fl = math.exp(-(t - tm) * 4)
        add(x, glow_pts([(X, Y - 30 * z, 70 * z * (0.5 + fl), (255, 225, 150), 0.7 * fl + 0.08)], sigma=10), 1.0)
        for k in range(8):
            a = k * math.pi / 4 + (t - tm); rr = 30 + 70 * clamp((t - tm) / 0.8)
            if t - tm < 0.9: add(x, glow_pts([(X + rr * math.cos(a), Y - 30 * z + rr * math.sin(a) * 0.6, 3, (255, 240, 200), 1 - (t - tm) / 0.9)], sigma=2), 1.4)
S5 = dialog_shot(Bm, '— Deux pareils en font un plus beau. Et on sert tout le monde avant la fermeture !',
                 [dict(sprite='mamie_bras', h=270, x=MX, feet=FEET, amb=(0.9, 0.9, 0.95), rim=(255, 245, 225), side=1, talk=True, rimk=0.4),
                  dict(sprite='flocon', h=196, x=FX, feet=FEET + 6, amb=(0.9, 0.9, 0.95), rim=(255, 245, 225), side=-1, rimk=0.4)],
                 center=(640, 300), blur=1.4, dim=0.92, props=props, snow=None)

# ---------------------------------------------------------------- S6 · le jeu
S6 = game_shot(HERE + 'clip', 'Relais Express  ·  grand jeu  ·  2 essais officiels')

CUTS = [(S1, 0.0, 6.5), (S2, 6.5, 13.0), (S3, 13.0, 18.0), (S4, 18.0, 28.0), (S5, 28.0, 36.0), (S6, 36.0, DUR)]

def poster():
    big = cv2.resize(C, (int(1920 * 720 / 804), 720), interpolation=cv2.INTER_AREA)
    ox = (big.shape[1] - W) // 2; x = big[:, ox:ox + W].copy(); s = 720 / 804
    M = np.float32([[s, 0, -ox], [0, s, 0]]); drop(x, M, 9.0, s)
    x = (x * vignette(W, H, 0.35)).astype(np.uint8); return grain(x, 3)

if __name__ == '__main__': main(CUTS, DUR, HERE, 'ep11', poster)
