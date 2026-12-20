# Le film final du 25 décembre · Joyeux Noël (épisode 19) — 78 s
# Les vingt-quatre éclats volent vers le village ; l'Étoile se reconstitue au sommet du grand sapin ; le titre ;
# Mamie et Flocon se souhaitent un joyeux Noël ; les dix-huit portes ; merci à toute l'équipe (sans prénoms, un smiley, rendez-vous en 2027) ;
# le village, l'Étoile allumée, et la plongée sous la banquise annoncée.
import sys, re; sys.path.insert(0, '/home/claude/films')
from epkit import *

HERE = FILMS + 'ep19/'; os.makedirs(HERE, exist_ok=True); DUR = 78.0
OR = (255, 205, 110)
EPI = '/home/claude/30years/public/film/episodes/'

def caps_at(t, caps):
    """plusieurs légendes dans un plan : (texte, début, fin)"""
    for txt, a, b in caps:
        if a - 0.5 <= t <= b + 0.5: return txt, fade(t, a, b)
    return None, 0

def star_layer(R=60, k=2):
    """l'Étoile : cinq branches dorées"""
    size = int(R * 2.4); s, c = surface(size * k, size * k); c.scale(k, k); c.translate(size / 2, size / 2)
    pts = [(R * (1 if i % 2 == 0 else 0.42) * math.sin(i * math.pi / 5), -R * (1 if i % 2 == 0 else 0.42) * math.cos(i * math.pi / 5)) for i in range(10)]
    c.move_to(*pts[0])
    for p in pts[1:]: c.line_to(*p)
    c.close_path()
    g = cairo.RadialGradient(0, -R * 0.2, 2, 0, 0, R); g.add_color_stop_rgba(0, 1, 0.98, 0.85, 1); g.add_color_stop_rgba(0.5, 1, 0.84, 0.4, 1); g.add_color_stop_rgba(1, 0.95, 0.62, 0.18, 1)
    c.set_source(g); c.fill_preserve(); rgb(c, (255, 246, 210)); c.set_line_width(2); c.stroke()
    for i in range(0, 10, 2): c.move_to(0, 0); c.line_to(*pts[i]); rgb(c, (255, 255, 240), 0.5); c.set_line_width(1.2); c.stroke()
    return cv2.resize(from_cairo(s), (size, size), interpolation=cv2.INTER_AREA)
STAR = star_layer()

def star_on(x, X, Y, size, t, k=1.0):
    """l'Étoile allumée, avec son halo et ses rayons"""
    if k <= 0: return
    add(x, glow_pts([(X, Y, 90 * size, OR, 0.55 * k), (X, Y, 34 * size, (255, 245, 210), 0.8 * k)], x.shape[1], x.shape[0], sigma=26), 1.0)
    lay = np.zeros((400, 400, 3), np.uint8); c = 200; tw = 0.85 + 0.15 * math.sin(t * 3)
    for j in range(12):
        a = j * math.pi / 6 + t * 0.15; L = (160 if j % 2 == 0 else 90) * size * tw
        cv2.line(lay, (c * 16, c * 16), (int((c + math.cos(a) * L) * 16), int((c + math.sin(a) * L) * 16)), (255, 225, 160), 1, cv2.LINE_AA, 4)
    add(x, cv2.GaussianBlur(lay, (0, 0), 1.6), 1.2 * k, X - c, Y - c)
    sz = cv2.resize(STAR, None, fx=size * 0.55, fy=size * 0.55, interpolation=cv2.INTER_AREA); over(x, sz, X - sz.shape[1] / 2, Y - sz.shape[0] / 2, k)

# ---------------------------------------------------------------- F1 · les vingt-quatre éclats volent vers le village (0 → 9)
F8 = plate('f8', 'nuit', 200, 0.45); TOP8 = (957, 232)
R_ = np.random.default_rng(25)
COMETS = []
for i in range(24):
    a = i / 24 * 2 * math.pi + R_.uniform(-0.1, 0.1); rr = R_.uniform(900, 1250)
    sx, sy = TOP8[0] + math.cos(a) * rr, TOP8[1] + math.sin(a) * rr * 0.55 + 120
    COMETS.append((sx, sy, 1.4 + (i % 12) * 0.38 + R_.uniform(0, 0.25), R_.uniform(1.6, 2.3), R_.uniform(-0.4, 0.4)))
def comets(x, M, t, s, top, cl=COMETS, size=1.0):
    pts = []; arrived = 0
    for sx, sy, t0, dur, bend in cl:
        u = (t - t0) / dur
        if u >= 1: arrived += 1; continue
        if u < 0: continue
        e = ease(u); mx, my = (sx + top[0]) / 2 + bend * 300, (sy + top[1]) / 2 - 260
        def bz(v): return ((1 - v) ** 2 * sx + 2 * (1 - v) * v * mx + v * v * top[0], (1 - v) ** 2 * sy + 2 * (1 - v) * v * my + v * v * top[1])
        for k in range(12):
            v = max(0.0, e - k * 0.025); X, Y = tf(M, *bz(v)); pts.append((X, Y, (6 - k * 0.4) * size, OR, 0.9 * (1 - k / 12)))
        X, Y = tf(M, *bz(e)); pts.append((X, Y, 9 * size, (255, 245, 220), 1.0))
    if pts: add(x, glow_pts(pts, x.shape[1], x.shape[0], sigma=5), 1.3)
    return arrived
def f1(t, D, i):
    zz = 1.0 + 0.12 * ease(t / D); M = push_matrix(1920, 804, W, CH, zz, TOP8[0], 380, ox=TOP8[0] * W / 1920, oy=380 * CH / 804)
    x = warp(F8, M); n = comets(x, M, t, zz * W / 1920, TOP8, size=1.0)
    X, Y = tf(M, *TOP8); add(x, glow_pts([(X, Y, 12 + 1.1 * n, OR, 0.18 + 0.018 * n)], sigma=8), 1.0)
    x = (x * VIG).astype(np.uint8); x = add(x, snow_layer(60, 191, t), 0.35)
    cap, a = caps_at(t, [('Les vingt-quatre éclats sont rapportés.', 1.0, 4.6), ('Un à un, ils s’envolent vers le village…', 5.2, 8.5)])
    return frame_out(x, cap, a, black=1 - ease(t / 1.5), i=i)

# ---------------------------------------------------------------- F2 · l'Étoile se reconstitue au sommet du grand sapin (9 → 18)
F2 = plate('f2', 'nuit', 200, 0.45); TOP2 = (945, 112)
LAST = [(TOP2[0] + math.cos(a) * 1100, TOP2[1] + math.sin(a) * 600 + 200, 0.1 + j * 0.45, 1.4, 0.2 * (-1) ** j) for j, a in enumerate([3.4, 5.9, 2.6, 0.3, 4.4])]
TFORM, TFLASH = 3.4, 4.5
def f2(t, D, i):
    zz = 1.0 + 0.08 * ease(t / D); M = push_matrix(1920, 804, W, CH, zz, TOP2[0], 300, ox=TOP2[0] * W / 1920, oy=300 * CH / 804)
    x = warp(F2, M); s = zz * W / 1920
    comets(x, M, t, s, TOP2, cl=LAST, size=1.2)
    X, Y = tf(M, *TOP2)
    if TFORM <= t < TFLASH:                                           # les cinq branches arrivent de cinq côtés
        u = ease((t - TFORM) / (TFLASH - TFORM)); sz = cv2.resize(STAR, None, fx=0.55 * zz, fy=0.55 * zz)
        h_, w_ = sz.shape[:2]
        for j in range(5):
            a = -math.pi / 2 + j * 2 * math.pi / 5; d = (1 - u) * 260
            mask = np.zeros((h_, w_), np.float32); cxs, cys = w_ / 2, h_ / 2
            poly = np.array([(cxs, cys), (cxs + math.cos(a - 0.63) * w_, cys + math.sin(a - 0.63) * h_), (cxs + math.cos(a + 0.63) * w_, cys + math.sin(a + 0.63) * h_)], np.float32)
            cv2.fillPoly(mask, [poly.astype(np.int32)], 1.0); piece = (sz.astype(np.float32) * mask[..., None]).astype(np.uint8)
            over(x, piece, X - w_ / 2 + math.cos(a) * d, Y - h_ / 2 + math.sin(a) * d, 0.4 + 0.6 * u)
        add(x, glow_pts([(X, Y, 50 * u, OR, 0.5 * u)], sigma=14), 1.0)
    if t >= TFLASH:
        k = ease((t - TFLASH) / 0.4); star_on(x, X, Y, 1.0 * zz, t, k)
        w = t - TFLASH                                                # l'onde de lumière, puis les guirlandes plus vives
        if w < 2.2:
            ring = np.zeros_like(x); cv2.circle(ring, (int(X * 16), int(Y * 16)), int(w * 700 * 16), (255, 220, 150), 18, cv2.LINE_AA, 4)
            add(x, cv2.GaussianBlur(ring, (0, 0), 12), 0.9 * (1 - w / 2.2))
        fl = math.exp(-w * 3.0); x = cv2.addWeighted(x, 1.0, np.full_like(x, 255), 0.75 * fl, 0)
        x = cv2.addWeighted(x, 1.0 + 0.12 * k, x, 0, 0)
    x = (x * VIG).astype(np.uint8); x = add(x, snow_layer(70, 192, t), 0.35)
    cap, a = caps_at(t, [('L’Étoile brille de nouveau.', 5.2, 8.5)])
    return frame_out(x, cap, a, i=i)

# ---------------------------------------------------------------- F3 · titre (18 → 24)
F3 = title_shot('Joyeux Noël', 'LE FILM FINAL   ·   VENDREDI 25 DÉCEMBRE', OR)

# ---------------------------------------------------------------- F4, F5 · Mamie et Flocon au pied du sapin (24 → 37)
F4 = plate('f4', 'nuit', 200, 0.45)
WARM = np.zeros((CH, W, 3), np.float32); yy, xx = np.mgrid[0:CH, 0:W].astype(np.float32)
WARM += np.exp(-(((xx - 640) / 420) ** 2 + ((yy + 40) / 240) ** 2))[..., None] * np.float32([255, 200, 110]); WARM = np.clip(WARM * 0.5, 0, 255).astype(np.uint8)
def gifts_layer(k=2):
    s, c = surface(420 * k, 90 * k); c.scale(k, k)
    for j, (gx, gw, gh, col, rib) in enumerate([(10, 52, 40, (214, 70, 64), (250, 220, 120)), (70, 40, 54, (86, 128, 214), (250, 250, 250)), (118, 60, 36, (234, 186, 64), (200, 50, 50)),
                                               (250, 46, 46, (110, 170, 110), (214, 70, 64)), (304, 56, 34, (170, 110, 190), (250, 220, 120)), (366, 44, 50, (214, 70, 64), (250, 250, 250))]):
        y0 = 88 - gh; c.rectangle(gx, y0, gw, gh); rgb(c, col); c.fill(); rgb(c, rib); c.rectangle(gx + gw / 2 - 3, y0, 6, gh); c.fill(); c.rectangle(gx, y0 + gh / 2 - 3, gw, 6); c.fill()
        for sgn in (-1, 1): c.save(); c.translate(gx + gw / 2 + sgn * 6, y0 - 3); c.rotate(sgn * 0.5); c.scale(1.4, 0.8); c.arc(0, 0, 5, 0, 6.3); c.restore(); c.fill()
    return cv2.resize(from_cairo(s), (420, 90), interpolation=cv2.INTER_AREA)
GIFTS = gifts_layer()
def gifts(x, M, t, z, layer):
    if layer != 'arriere': return
    X, Y = tf(M, 640, 470); gz = cv2.resize(GIFTS, None, fx=z * 1.2, fy=z * 1.2); over(x, gz, X - gz.shape[1] / 2, Y - gz.shape[0])
    add(x, glow_pts([(640, 0, 160, OR, 0.35 + 0.05 * math.sin(t * 2))], sigma=40), 1.0)          # la lumière de l'Étoile, d'en haut
CH4 = [dict(sprite='mamie_joie', h=270, x=420, feet=488, amb=(0.84, 0.8, 0.86), rim=(255, 210, 140), side=1, rimk=0.8, flip=True),
       dict(sprite='flocon_lead', h=200, x=870, feet=494, amb=(0.84, 0.8, 0.86), rim=(255, 210, 140), side=-1, rimk=0.8, flip=True)]
F4a = dialog_shot(F4, '— Joyeux Noël, mon grand.', [dict(CH4[0], talk=True), CH4[1]], center=(640, 300), z=(1.0, 1.03), blur=1.6, dim=0.82, props=gifts, warm=WARM, snow=(80, 193, 0.4))
F4b = dialog_shot(F4, '— Joyeux Noël, Mamie !', [CH4[0], dict(CH4[1], talk=True)], center=(640, 300), z=(1.03, 1.06), blur=1.6, dim=0.82, props=gifts, warm=WARM, snow=(80, 193, 0.4))

# ---------------------------------------------------------------- F6 · les dix-huit portes (37 → 53)
TITLES = ['La nuit où l’Étoile s’est brisée', 'L’éclat du lac gelé', 'L’écharpe de Mamie', 'Les Monts Givrés', 'Le village grognon', 'La Tour des bonshommes', 'La chorale sans voix', 'La grande boule', 'Le siège du sapin',
          'Les grincheux du port', 'Le relais du port', 'Le village en devinettes', 'La farandole des quais', 'La grande tournée', 'La Grande Glissade', 'La descente du fort', 'À la queue leu leu', 'La nuit de Noël']
TW, TH, GX, GY0 = 172, 97, 24, 150
TILES = []
for n in range(1, 19):
    p = EPI + f'ep{n:02d}.jpg' if n < 15 else FILMS + f'ep{n}/ep{n}.jpg'
    im = cv2.resize(load_rgb(p), (TW, TH), interpolation=cv2.INTER_AREA)
    TILES.append((im, Txt(TITLES[n - 1], F('i', 12), (200, 200, 210)), Txt(str(n), F('b', 18), OR)))
TM = rounded(TW, TH, 8)
BG6 = (np.zeros((H, W, 3), np.float32) + np.float32([8, 10, 20]))
BG6 = (BG6 * vignette(W, H, 0.5)).astype(np.uint8)
L6a = Txt('Dix-huit portes, vingt-quatre éclats.', F('r', 34), (244, 238, 226))
E6 = Txt('DU 1er AU 24 DÉCEMBRE', F('r', 12), (190, 170, 130), track=0.36)
def f6(t, D, i):
    x = BG6.copy(); z = 1.0 + 0.03 * ease(t / D)
    E6.put(x, W / 2, 66, 'm', ease((t - 0.2) / 0.6))
    for k, (im, tt, nn) in enumerate(TILES):
        t0 = 0.5 + k * 0.42; a = ease((t - t0) / 0.5)
        if a <= 0: continue
        r, c = divmod(k, 6); X = 640 - (6 * TW + 5 * GX) / 2 + c * (TW + GX); Y = GY0 + r * (TH + 46)
        dy = (1 - a) * 18; roi = x[int(Y + dy):int(Y + dy) + TH, int(X):int(X) + TW]
        roi[:] = (im * TM * a + roi * (1 - TM * a)).astype(np.uint8)
        nn.put(x, X + 6, Y + dy + 22, 'l', a); tt.put(x, X + TW / 2, Y + dy + TH + 18, 'm', a * 0.95)
        if t - t0 < 0.8: add(x, glow_pts([(X + TW / 2, Y + TH / 2, 60, OR, 0.6 * (1 - (t - t0) / 0.8))], W, H, sigma=20), 1.0)
    L6a.put(x, W / 2, 640, 'm', ease((t - 8.8) / 0.8))
    return full_out(x, black=max(1 - ease(t / 0.4), ease((t - (D - 0.6)) / 0.6)), i=i)

# ---------------------------------------------------------------- F7 · merci à toute l'équipe, sans prénoms, et un petit smiley (53 → 68)
# demande du commanditaire (20/12) : pas de prénoms ; merci d'avoir joué, joyeuses fêtes, on se voit en 2027, un petit smiley
def smiley_layer(wink=False, R=54, k=2):
    """un smiley doré en bonnet de Noël, peint une fois (clin d'œil : wink)"""
    size = int(R * 3.0); s, c = surface(size * k, size * k); c.scale(k, k); cx, cy = size / 2, size / 2 + R * 0.28
    g = cairo.RadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R)
    g.add_color_stop_rgba(0, 1, 0.93, 0.62, 1); g.add_color_stop_rgba(0.7, 1, 0.8, 0.36, 1); g.add_color_stop_rgba(1, 0.93, 0.62, 0.2, 1)
    c.arc(cx, cy, R, 0, 2 * math.pi); c.set_source(g); c.fill_preserve(); rgb(c, (176, 110, 40)); c.set_line_width(2.2); c.stroke()
    for sx in (-1, 1):                                                # joues roses
        c.save(); c.translate(cx + sx * R * 0.55, cy + R * 0.22); c.scale(1.3, 0.8); c.arc(0, 0, R * 0.14, 0, 2 * math.pi); c.restore(); rgb(c, (236, 120, 100), 0.45); c.fill()
    ink = (70, 42, 26)
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    if wink:                                                          # œil gauche fermé
        c.arc(cx - R * 0.34, cy - R * 0.12, R * 0.13, math.pi * 1.1, math.pi * 1.9); rgb(c, ink); c.set_line_width(R * 0.075); c.stroke()
    else:
        c.save(); c.translate(cx - R * 0.34, cy - R * 0.14); c.scale(0.8, 1.15); c.arc(0, 0, R * 0.1, 0, 2 * math.pi); c.restore(); rgb(c, ink); c.fill()
    c.save(); c.translate(cx + R * 0.34, cy - R * 0.14); c.scale(0.8, 1.15); c.arc(0, 0, R * 0.1, 0, 2 * math.pi); c.restore(); rgb(c, ink); c.fill()
    for ex in (-0.31, 0.37): c.arc(cx + R * ex, cy - R * 0.2, R * 0.03, 0, 2 * math.pi); rgb(c, (255, 250, 235)); c.fill()   # reflets
    c.arc(cx, cy + R * 0.02, R * 0.52, math.pi * 0.18, math.pi * 0.82); rgb(c, ink); c.set_line_width(R * 0.085); c.stroke()  # sourire
    # le bonnet : une pointe qui retombe sur le côté, le revers blanc, le pompon
    by = cy - R * 0.62
    c.move_to(cx - R * 0.92, by); c.curve_to(cx - R * 0.7, by - R * 1.05, cx + R * 0.35, by - R * 1.25, cx + R * 1.05, by - R * 0.55)
    c.curve_to(cx + R * 0.75, by - R * 0.6, cx + R * 0.55, by - R * 0.4, cx + R * 0.86, by); c.close_path()
    gh = cairo.LinearGradient(cx - R, by - R, cx + R, by); gh.add_color_stop_rgba(0, 0.86, 0.2, 0.2, 1); gh.add_color_stop_rgba(1, 0.62, 0.1, 0.12, 1)
    c.set_source(gh); c.fill()
    c.save(); c.translate(cx - R * 0.03, by + R * 0.02); c.scale(1.0, 0.24); c.arc(0, 0, R * 0.96, 0, 2 * math.pi); c.restore(); rgb(c, (248, 246, 240)); c.fill()
    c.arc(cx + R * 1.07, by - R * 0.5, R * 0.2, 0, 2 * math.pi); rgb(c, (250, 249, 244)); c.fill()
    return cv2.resize(from_cairo(s), (size, size), interpolation=cv2.INTER_AREA)
SMILE, SMILE_W = smiley_layer(), smiley_layer(True)
def back(u):                                                          # arrivée avec un petit rebond
    u = clamp(u); return 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2

BASE7 = title_base(OR)
E7 = Txt('LES ÉCLATS DE L’ÉTOILE   ·   DÉCEMBRE 2026', F('r', 12), (190, 170, 130), track=0.36)
T7 = Txt('Merci à toute l’équipe !', F('r', 46), (244, 238, 226))
L7a = Txt('Merci d’avoir joué !', F('i', 30), (232, 214, 170))
L7b = Txt('Joyeuses fêtes à tous.', F('i', 30), (232, 214, 170))
L7c = Txt('On se voit en 2027 !', F('r', 38), OR)
SM_Y = 300
def f7(t, D, i):
    x = BASE7.copy(); E7.put(x, W / 2, 96, 'm', ease((t - 0.3) / 0.6)); T7.put(x, W / 2, 162, 'm', ease((t - 0.6) / 0.8))
    u = (t - 1.8) / 0.7                                               # le smiley arrive, se balance, et fait un clin d'œil
    if u > 0:
        a = ease(u * 1.6); z = 0.55 + 0.45 * back(u); bob = math.sin((t - 1.8) * 2.2) * 4 * ease(u)
        add(x, glow_pts([(W / 2, SM_Y, 70 * z, OR, 0.32 * a)], W, H, sigma=26), 1.0)
        img = SMILE_W if 10.4 <= t < 10.85 else SMILE
        sz = cv2.resize(img, None, fx=z, fy=z, interpolation=cv2.INTER_AREA)
        rot = cv2.getRotationMatrix2D((sz.shape[1] / 2, sz.shape[0] / 2), math.sin((t - 1.8) * 1.4) * 4, 1.0)
        sz = cv2.warpAffine(sz, rot, (sz.shape[1], sz.shape[0]), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
        over(x, sz, W / 2 - sz.shape[1] / 2, SM_Y - sz.shape[0] / 2 + bob - 14 * z, a)
    L7a.put(x, W / 2, 436, 'm', ease((t - 3.4) / 0.8)); L7b.put(x, W / 2, 482, 'm', ease((t - 5.8) / 0.8))
    L7c.put(x, W / 2, 612, 'm', ease((t - 8.6) / 0.9))
    return full_out(x, black=max(1 - ease(t / 0.5), ease((t - (D - 0.6)) / 0.6)), i=i)

# ---------------------------------------------------------------- F8 · le village, l'Étoile allumée (68 → 78)
F7p = plate('f7', 'nuit', 200, 0.45); TOP7 = (945, 132)
def f8(t, D, i):
    zz = 1.18 - 0.18 * ease(t / D); M = push_matrix(1920, 804, W, CH, zz, TOP7[0], 330, ox=TOP7[0] * W / 1920, oy=330 * CH / 804)
    x = warp(F7p, M); x = cv2.addWeighted(x, 1.08, x, 0, 0); X, Y = tf(M, *TOP7); star_on(x, X, Y, 0.55 * zz, t, 1.0)
    x = (x * VIG).astype(np.uint8); x = add(x, snow_layer(110, 194, t), 0.5)
    cap, a = caps_at(t, [('Avec les vingt-quatre éclats, une dernière plongée t’attend sous la banquise…', 1.2, 7.4)])
    return frame_out(x, cap, a, black=ease((t - (D - 2.2)) / 2.2), i=i)

CUTS = [(f1, 0.0, 9.0), (f2, 9.0, 18.0), (F3, 18.0, 24.0), (F4a, 24.0, 30.5), (F4b, 30.5, 37.0), (f6, 37.0, 53.0), (f7, 53.0, 68.0), (f8, 68.0, DUR)]

def poster():
    """l'affiche : le grand sapin, l'Étoile allumée"""
    sc = 720 / 804; big = cv2.resize(F2, (int(1920 * sc), 720), interpolation=cv2.INTER_AREA); ox = int(TOP2[0] * sc - W / 2); x = big[:, ox:ox + W].copy()
    x = cv2.addWeighted(x, 1.06, x, 0, 0); star_on(x, TOP2[0] * sc - ox, TOP2[1] * sc, 1.15, 2.0, 1.0)
    x = (x * vignette(W, H, 0.35)).astype(np.uint8); return grain(x, 3)

if __name__ == '__main__': main(CUTS, DUR, HERE, 'ep19', poster)
