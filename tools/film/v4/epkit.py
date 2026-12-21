# Les plans communs des épisodes (720p, 24 i/s) : plan sur une image de l'archipel, titre, règles du jeu, dialogue, jeu.
# Chaque épisode (epNN.py) décrit ses plans avec ces fonctions, plus ses effets à lui.
import sys, os, math, subprocess
import numpy as np, cv2
sys.path.insert(0, '/home/claude/films')
from kit import *

FILMS = '/home/claude/films/'; PLATES = FILMS + 'plates/'
GOLD = (255, 210, 120)
LUTS = {
    'jour': grade_lut(expo=0.98, gamma=1.02, contrast=1.04, lift=(0.0, 0.004, 0.012), gain=(1.0, 1.0, 1.02)),
    'soir': grade_lut(expo=0.95, gamma=1.04, contrast=1.06, lift=(0.012, 0.004, 0.02), gain=(1.02, 0.98, 1.0)),
    'nuit': grade_lut(expo=0.92, gamma=1.08, contrast=1.06, lift=(0.0, 0.006, 0.02), gain=(0.95, 0.98, 1.04)),
}

def plate(name, look='jour', thr=200, k=0.4):
    return bloom(grade(load_rgb(PLATES + name + '.png'), LUTS[look]), thr, k)

def glow_pts(pts, w=W, h=CH, sigma=10, k=1.0):
    """halo : (x, y, rayon, couleur, intensité) dessinés au quart puis floutés"""
    q = 4; lay = np.zeros((h // q, w // q, 3), np.float32)
    for x, y, r, c, a in pts: cv2.circle(lay, (int(x / q * 16), int(y / q * 16)), max(1, int(r / q * 16)), tuple(float(v) * a for v in c), -1, cv2.LINE_AA, 4)
    lay = cv2.GaussianBlur(lay, (0, 0), max(0.6, sigma / q))
    return np.clip(cv2.resize(lay, (w, h), interpolation=cv2.INTER_LINEAR) * k, 0, 255).astype(np.uint8)

def eclat(dst, x, y, t, k=1.0, size=1.0, col=GOLD):
    """un éclat de l'Étoile : cœur blanc, quatre rayons, halo"""
    tw = 0.82 + 0.18 * math.sin(t * 6.1) * math.sin(t * 2.3 + 1)
    add(dst, glow_pts([(x, y, 26 * size, col, 0.55 * k * tw), (x, y, 9 * size, (255, 245, 220), 0.9 * k)], dst.shape[1], dst.shape[0], sigma=14))
    lay = np.zeros((120, 120, 3), np.uint8); c = 60
    for ang, L in ((0, 46), (math.pi / 2, 46), (math.pi / 4, 20), (-math.pi / 4, 20)):
        dx, dy = math.cos(ang) * L * size * tw, math.sin(ang) * L * size * tw
        cv2.line(lay, (int((c - dx) * 16), int((c - dy) * 16)), (int((c + dx) * 16), int((c + dy) * 16)), (255, 236, 190), 1, cv2.LINE_AA, 4)
    lay = cv2.GaussianBlur(lay, (0, 0), 1.1); add(dst, lay, 1.6 * k, x - c, y - c)
    cv2.circle(dst, (int(x * 16), int(y * 16)), max(1, int(3.2 * size * 16)), (255, 250, 235), -1, cv2.LINE_AA, 4)

VIG = vignette(W, CH, 0.42)

# ================================================================ plan sur une image de l'archipel (1920 × 804), lente avancée
def plate_shot(img, caption=None, z=(1.0, 1.08), center=None, fx=None, italic=True, cap=(1.2, 0.5), fade_in=0.0, fade_out=0.0, snow=None, vig=True):
    sh, sw = img.shape[:2]; cx, cy = center or (sw / 2, sh / 2)
    def f(t, D, i):
        zz = z[0] + (z[1] - z[0]) * ease(t / D)
        M = push_matrix(sw, sh, W, CH, zz, cx, cy, ox=cx * W / sw, oy=cy * CH / sh)
        x = warp(img, M)
        if fx: fx(x, M, t, zz * W / sw)
        if vig: x = (x * VIG).astype(np.uint8)
        if snow: x = add(x, snow_layer(snow[0], snow[1], t), snow[2])
        bl = max(1 - ease(t / fade_in) if fade_in else 0, ease((t - (D - fade_out)) / fade_out) if fade_out else 0)
        return frame_out(x, caption, capa=fade(t, cap[0], D - cap[1]) if caption else 0, italic=italic, black=bl, i=i)
    return f

# ================================================================ titre : ciel étoilé, arc de lumière à l'horizon
def title_base(arc_col):
    r = np.random.default_rng(3); f = np.zeros((H, W, 3), np.float32) + np.float32([5, 6, 12])
    n = 1400; xs = r.uniform(0, W, n); ys = r.uniform(0, H, n); br = r.uniform(0.15, 1, n) ** 2.2 * 200
    for x_, y_, b_ in zip(xs, ys, br): cv2.circle(f, (int(x_ * 4), int(y_ * 4)), 2 if b_ > 120 else 1, (b_, b_, b_ * 1.05), -1, cv2.LINE_AA, 2)
    R = 3282.0; cy = 517 + R
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); d = np.sqrt((xx - 640) ** 2 + (yy - cy) ** 2) - R
    inside = d > 0; f[inside] = np.float32([9, 9, 14]); col = np.float32(arc_col)
    f += (np.exp(-np.abs(d) / 1.6))[..., None] * col
    f += (np.exp(-np.clip(-d, 0, None) / 26) * (d < 0) * 0.32)[..., None] * col
    f += (np.exp(-np.clip(d, 0, None) / 60) * inside * 0.10)[..., None] * col
    return np.clip(f, 0, 255).astype(np.uint8)

def title_shot(title, sub, arc_col):
    base = title_base(arc_col); T = Txt(title, F('r', 64), (240, 236, 226)); S = Txt(sub, F('r', 15), (170, 168, 176), track=0.32)
    Fl = Txt('Flocon', F('r', 21), (190, 192, 200)); s, c = surface(30, 30); snowflake(c, 15, 15, 9, (190, 192, 200), 1.0, 1.3); flake = from_cairo(s)
    def f(t, D, i):
        x = base.copy(); a = ease((t - 0.35) / 0.9) * (1 - ease((t - (D - 0.6)) / 0.55))
        T.put(x, W / 2, 307, 'm', a); S.put(x, W / 2, 352, 'm', a * ease((t - 0.8) / 0.8)); Fl.put(x, W / 2 + 12, 642, 'm', a * 0.9); over(x, flake, W / 2 - 60, 620, a * 0.9)
        return full_out(x, black=1 - ease(t / 0.35) if t < 0.35 else 0, i=i)
    return f

# ================================================================ règles : texte à gauche, images du jeu à droite (carte)
CX0, CY0, CW, CHh = 650, 92, 590, 332
def rounded(w, h, r):
    s, c = surface(w, h); c.new_sub_path(); c.arc(w - r, r, r, -math.pi / 2, 0); c.arc(w - r, h - r, r, 0, math.pi / 2); c.arc(r, h - r, r, math.pi / 2, math.pi); c.arc(r, r, r, math.pi, 1.5 * math.pi); c.close_path()
    c.set_source_rgb(1, 1, 1); c.fill(); return from_cairo(s)[..., 3:4].astype(np.float32) / 255
CARD_M = rounded(CW, CHh, 16)
S4_BG = (np.zeros((CH, W, 3), np.uint8) + np.uint8([12, 14, 22]))
S4_BG = (S4_BG * vignette(W, CH, 0.5)).astype(np.uint8)

def rules_shot(eyebrow, heading, lines, legend, footer, cards, eye_col=(190, 150, 120), card_fx=None, legend_y=292, foot_t=7.6):
    """lines : [(texte, t0, couleur ou None)] ; legend : [(texte, t0, couleur du point)] ; cards : [(image RGB, t0, légende)]"""
    E = Txt(eyebrow, F('r', 13), eye_col, track=0.32); Hd = Txt(heading, F('r', 31), (244, 240, 232))
    L = [(Txt(s, F('i', 20), c or (205, 212, 222)), t0) for s, t0, c in lines]
    G = [(Txt(s, F('r', 18), (205, 210, 220)), t0, c) for s, t0, c in legend]
    Ft = Txt(footer, F('r', 12), (150, 160, 176), track=0.2) if footer else None
    for tx in [Hd] + [a for a, _ in L] + [a for a, _, _ in G]:
        if 64 + tx.w > CX0 - 14: print('TROP LONG', tx.w, file=sys.stderr)
    imgs = [(cv2.resize(im, (int(CW * 1.08), int(CHh * 1.08)), interpolation=cv2.INTER_AREA), t0, Txt(lab, F('i', 17), (176, 184, 198)) if lab else None) for im, t0, lab in cards]
    def f(t, D, i):
        x = S4_BG.copy(); A = lambda a, d=0.6: ease((t - a) / d)
        E.put(x, 64, 80, a=A(0.2)); Hd.put(x, 64, 122, a=A(0.5))
        for k, (tx, t0) in enumerate(L): tx.put(x, 64, 160 + 28 * k, a=A(t0))
        for k, (tx, t0, c) in enumerate(G):
            y = legend_y + 31 * k; a = A(t0, 0.4)
            if a > 0.05:
                lay = np.zeros((14, 14, 3), np.uint8); cv2.circle(lay, (7 * 16, 7 * 16), 6 * 16, c, -1, cv2.LINE_AA, 4); add(x, lay, a, 65, y - 13)
            tx.put(x, 88, y, a=a)
        if Ft: Ft.put(x, 64, 500, a=A(foot_t))
        # la carte : images du jeu en fondu, lente avancée
        ca = A(0.3, 0.7)
        if ca > 0.02 and imgs:
            cur = [k for k, (_, t0, _) in enumerate(imgs) if t >= t0] or [0]; k = cur[-1]
            def frame_of(k):
                im, t0, _ = imgs[k]; u = clamp((t - t0) / 4.5); ox = int((im.shape[1] - CW) * (0.5 + 0.5 * (u - 0.5))); oy = int((im.shape[0] - CHh) * 0.5)
                return im[oy:oy + CHh, ox:ox + CW]
            g = frame_of(k).astype(np.float32)
            if k > 0:
                u = ease((t - imgs[k][1]) / 0.6)
                if u < 1: g = frame_of(k - 1).astype(np.float32) * (1 - u) + g * u
            if card_fx: g = card_fx(g, t)
            roi = x[CY0:CY0 + CHh, CX0:CX0 + CW]; m = CARD_M * ca
            roi[:] = np.clip(g * m + roi * (1 - m), 0, 255).astype(np.uint8)
            lab = imgs[k][2]
            if lab: lab.put(x, CX0 + CW / 2, CY0 + CHh + 30, 'm', ca * min(A(imgs[k][1] + 0.2, 0.5), 1))
        return frame_out(x, black=ease((t - (D - 0.3)) / 0.3) * 0.7, i=i)
    return f

# ================================================================ dialogue : Mamie et Flocon sur un fond de l'archipel flouté
def dialog_shot(bg, caption, chars, center=None, z=(1.0, 1.05), blur=1.6, dim=0.8, props=None, warm=None, snow=(80, 55, 0.45)):
    """chars : dicts {sprite, h, x, feet, flip, amb, rim, side, talk}"""
    sh, sw = bg.shape[:2]
    base = cv2.convertScaleAbs(cv2.GaussianBlur(cv2.resize(bg, (W, CH), interpolation=cv2.INTER_AREA), (0, 0), blur), alpha=dim)
    if warm is not None: base = add(base, warm, 1.0)
    base = (base * VIG).astype(np.uint8)
    L = []
    for c in chars:
        b_, r_ = char_layer(c['sprite'], c['h'], amb=c.get('amb', (0.7, 0.7, 0.76)), rim=c.get('rim', (255, 220, 180)), side=c.get('side', 1), rimw=5, rimk=c.get('rimk', 0.8), flip=c.get('flip', False))
        L.append((b_, r_, c))
    cx, cy = center or (W / 2, CH / 2)
    def f(t, D, i):
        zz = z[0] + (z[1] - z[0]) * ease(t / D); M = push_matrix(W, CH, W, CH, zz, cx, cy, ox=cx, oy=cy)
        x = warp(base, M)
        if props: props(x, M, t, zz, 'arriere')
        for b_, r_, c in L:
            bob = (2.5 * abs(math.sin(t * 7.5)) if c.get('talk') and 1.2 < t < D - 1.2 else 0) + 1.2 * math.sin(t * 1.3 + c['x'])
            X, Y = tf(M, c['x'] - b_.shape[1] / 2, c['feet'] - b_.shape[0] - bob)
            bz = cv2.resize(b_, None, fx=zz, fy=zz, interpolation=cv2.INTER_LINEAR) if abs(zz - 1) > 0.004 else b_
            over(x, bz, X, Y)
            rz = cv2.resize(r_[..., :3], (bz.shape[1], bz.shape[0]), interpolation=cv2.INTER_LINEAR); add(x, rz, 1.0, X, Y)
        if props: props(x, M, t, zz, 'avant')
        if snow: x = add(x, snow_layer(snow[0], snow[1], t), snow[2])
        return frame_out(x, caption, capa=fade(t, 1.0, D - 0.5), italic=False, i=i)
    return f

# ================================================================ le jeu, puis « À toi de jouer »
def game_shot(clip_dir, line, hand=5.2, fps=30, nmax=None):
    E = Txt('LE JEU DU JOUR', F('r', 11), (150, 150, 156), track=0.4); Hh = Txt('À TOI DE JOUER', F('r', 15), (226, 222, 212), track=0.42)
    Ln = Txt(line, F('r', 20), (200, 200, 206)); n = nmax or len([f for f in os.listdir(clip_dir) if f.endswith('.jpg')])
    masks = {}
    def f(t, D, i):
        k = min(n - 1, int(t * fps)); im = load_rgb(f'{clip_dir}/f{k:04d}.jpg')
        u = ease((t - hand) / 1.0)
        cw = int(round(W + (1024 - W) * u)); chh = int(round(cw * 9 / 16)); cx = (W - cw) // 2; cy = int(round(32 * u))
        x = np.zeros((H, W, 3), np.uint8); g = cv2.resize(im, (cw, chh), interpolation=cv2.INTER_AREA)
        if u > 0:
            key = (cw, chh, max(2, int(24 * u)))
            if key not in masks: masks[key] = rounded(cw, chh, key[2])
            m = masks[key]; roi = x[cy:cy + chh, cx:cx + cw]; roi[:] = (g * m + roi * (1 - m)).astype(np.uint8)
        else: x[cy:cy + chh, cx:cx + cw] = g[:H - cy]
        E.put(x, W / 2, 16, 'm', u); Hh.put(x, W / 2, 648, 'm', ease((t - hand - 0.5) / 0.6)); Ln.put(x, W / 2, 678, 'm', ease((t - hand - 0.8) / 0.6))
        return full_out(x, black=ease((t - (D - 1.2)) / 1.2), i=i)
    return f

# ================================================================ montage
def frame_at(cuts, T, i=0):
    for fn, a, b in cuts:
        if a <= T < b: return fn(T - a, b - a, i)
    fn, a, b = cuts[-1]; return fn(min(T - a, b - a - 1e-3), b - a, i)

def main(cuts, dur, here, name, poster=None):
    cmd = sys.argv[1]
    if cmd == 'stills':
        for T in [float(v) for v in sys.argv[2:]]: cv2.imwrite(here + f'still_{T:05.2f}.png', cv2.cvtColor(frame_at(cuts, T), cv2.COLOR_RGB2BGR))
    elif cmd == 'affiche':
        cv2.imwrite(here + name + '.jpg', cv2.cvtColor(poster(), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 88])
    elif cmd == 'render':
        out = here + 'master.mkv'; n = int(round(dur * FPS))
        p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                              '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
        for i in range(n): p.stdin.write(frame_at(cuts, i / FPS, i).tobytes())
        p.stdin.close(); p.wait()
        wav = here + 'music.wav'; mp4 = here + name + '.mp4'; log = here + 'p2'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', out, '-c:v', 'libx264', '-preset', 'slow', '-b:v', os.environ.get('DEBIT', '1650k'), '-pass', '1', '-passlogfile', log, '-an', '-f', 'mp4', '/dev/null'], check=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', out, '-i', wav, '-c:v', 'libx264', '-preset', 'slow', '-b:v', os.environ.get('DEBIT', '1650k'), '-pass', '2', '-passlogfile', log, '-pix_fmt', 'yuv420p',
                        '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-movflags', '+faststart', '-shortest', mp4], check=True)
        print('ok', mp4, os.path.getsize(mp4))
