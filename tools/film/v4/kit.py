# Outils de montage des épisodes (720p, 24 i/s) : images uint8 RGB, OpenCV pour composer, cairo pour les formes, PIL pour le texte.
import math, os
import numpy as np, cv2, cairocffi as cairo
from PIL import Image, ImageDraw, ImageFont

W, H, TOP, CH, FPS = 1280, 720, 92, 536, 24
FONTS = '/home/claude/30years/tools/film/v3/fonts/'
_F = {}
def F(kind, size):
    k = (kind, size)
    if k not in _F: _F[k] = ImageFont.truetype(FONTS + {'r': 'CrimsonPro-Regular.ttf', 'i': 'CrimsonPro-Italic.ttf', 'b': 'CrimsonPro-Bold.ttf'}[kind], size)
    return _F[k]

clamp = lambda v, a=0.0, b=1.0: a if v < a else b if v > b else v
def ease(u): u = clamp(u); return u * u * (3 - 2 * u)
def fade(t, a, b, d=0.5): return ease((t - a) / d) * (1 - ease((t - b) / d))

# ---------------------------------------------------------------- calques (RGBA prémultiplié, uint8)
def pm(rgba):
    a = rgba[..., 3:4].astype(np.uint16); out = rgba.copy(); out[..., :3] = (rgba[..., :3].astype(np.uint16) * a // 255).astype(np.uint8); return out

def over(dst, lay, x=0, y=0, a=1.0):
    """pose un calque prémultiplié sur dst (RGB uint8) en (x, y), opacité a"""
    if a <= 0.002: return dst
    h, w = lay.shape[:2]; x, y = int(round(x)), int(round(y))
    x0, y0, x1, y1 = max(0, x), max(0, y), min(dst.shape[1], x + w), min(dst.shape[0], y + h)
    if x1 <= x0 or y1 <= y0: return dst
    s = lay[y0 - y:y1 - y, x0 - x:x1 - x].astype(np.float32); roi = dst[y0:y1, x0:x1]
    al = s[..., 3:4] * (a / 255.0)
    roi[:] = np.clip(roi * (1 - al) + s[..., :3] * a + 0.5, 0, 255).astype(np.uint8)
    return dst

def add(dst, lay_rgb, k=1.0, x=0, y=0):
    """lumière ajoutée (écran) : lay_rgb uint8, multiplié par k"""
    h, w = lay_rgb.shape[:2]; x, y = int(round(x)), int(round(y))
    x0, y0, x1, y1 = max(0, x), max(0, y), min(dst.shape[1], x + w), min(dst.shape[0], y + h)
    if x1 <= x0 or y1 <= y0 or k <= 0: return dst
    roi = dst[y0:y1, x0:x1]; roi[:] = cv2.addWeighted(roi, 1.0, lay_rgb[y0 - y:y1 - y, x0 - x:x1 - x], k, 0)
    return dst

# ---------------------------------------------------------------- cairo
def surface(w, h): s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h); return s, cairo.Context(s)
def from_cairo(s):
    a = np.ndarray((s.get_height(), s.get_stride() // 4, 4), np.uint8, s.get_data())[:, :s.get_width()]
    return a[..., [2, 1, 0, 3]].copy()                               # BGRA prémultiplié → RGBA prémultiplié
def rgb(ctx, c, a=1.0): ctx.set_source_rgba(c[0] / 255, c[1] / 255, c[2] / 255, a)

# ---------------------------------------------------------------- texte
def text_layer(txt, font, col, track=0.0, pad=4):
    """une ligne de texte (RGBA prémultiplié) ; track : espacement en fraction de la taille"""
    size = font.size; asc, desc = font.getmetrics()
    widths = [font.getlength(ch) for ch in txt]; extra = track * size
    tw = int(sum(widths) + extra * max(0, len(txt) - 1)) + 2 * pad; th = asc + desc + 2 * pad
    im = Image.new('RGBA', (tw, th), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if track == 0: d.text((pad, pad), txt, font=font, fill=tuple(col) + (255,))
    else:
        x = pad
        for ch, w_ in zip(txt, widths): d.text((x, pad), ch, font=font, fill=tuple(col) + (255,)); x += w_ + extra
    return pm(np.asarray(im)), asc + pad                              # calque, ligne de base (en px depuis le haut)

def put_text(dst, txt, font, col, x, y, anchor='l', a=1.0, track=0.0):
    """y = ligne de base ; anchor l / m / r"""
    lay, base = text_layer(txt, font, col, track)
    w = lay.shape[1]; ox = x - 4 if anchor == 'l' else x - w / 2 if anchor == 'm' else x - w + 4
    return over(dst, lay, ox, y - base, a)

class Txt:
    """texte rendu une fois, posé à chaque image"""
    def __init__(self, txt, font, col, track=0.0): self.lay, self.base = text_layer(txt, font, col, track); self.w = self.lay.shape[1]
    def put(self, dst, x, y, anchor='l', a=1.0):
        ox = x - 4 if anchor == 'l' else x - self.w / 2 if anchor == 'm' else x - self.w + 4
        return over(dst, self.lay, ox, y - self.base, a)

# ---------------------------------------------------------------- image : cadrage, étalonnage, grain
def load_rgb(path): return cv2.cvtColor(cv2.imread(path, cv2.IMREAD_COLOR), cv2.COLOR_BGR2RGB)

def push_matrix(src_w, src_h, out_w, out_h, zoom, cx, cy, ox=None, oy=None, dx=0.0, dy=0.0):
    """matrice qui met le point (cx, cy) de la source en (ox, oy) de la sortie, à l'échelle (out_w/src_w)·zoom"""
    s = out_w / src_w * zoom; ox = out_w / 2 if ox is None else ox; oy = out_h / 2 if oy is None else oy
    return np.float32([[s, 0, ox - s * cx + dx], [0, s, oy - s * cy + dy]])

def warp(img, M, w=W, h=CH): return cv2.warpAffine(img, M, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
def tf(M, x, y): return (M[0, 0] * x + M[0, 2], M[1, 1] * y + M[1, 2])

def grade_lut(expo=1.0, gamma=1.0, contrast=1.0, lift=(0, 0, 0), gain=(1, 1, 1)):
    x = np.arange(256, dtype=np.float32) / 255
    luts = []
    for c in range(3):
        y = np.clip(x * expo, 0, 1) ** gamma
        y = np.clip((y - 0.5) * contrast + 0.5, 0, 1)
        y = np.clip(y * gain[c] + lift[c] * (1 - y), 0, 1)
        luts.append((y * 255 + 0.5).astype(np.uint8))
    return np.stack(luts, 1)[None]                                    # (1, 256, 3) pour cv2.LUT

def grade(img, lut): return cv2.LUT(img, lut)

def bloom(img, thr=200, k=0.45, sigma=18):
    """halo des lumières (calculé au quart de la taille)"""
    small = cv2.resize(img, (img.shape[1] // 4, img.shape[0] // 4), interpolation=cv2.INTER_AREA)
    b = cv2.subtract(small, (thr, thr, thr, 0)); b = cv2.GaussianBlur(b, (0, 0), sigma / 4)
    b = cv2.resize(b, (img.shape[1], img.shape[0]), interpolation=cv2.INTER_LINEAR)
    return cv2.addWeighted(img, 1.0, b, k * 255 / (255 - thr), 0)

def vignette(w, h, k=0.35):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); d = ((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2
    v = 1 - k * np.clip(d - 0.25, 0, None) / 1.75; return np.repeat(np.clip(v, 0, 1)[..., None], 3, 2)

_rng = np.random.default_rng(4)
GRAIN = [np.clip(_rng.normal(0, 4.2, (H, W)), -14, 14).astype(np.int16)[..., None] for _ in range(6)]
def grain(frame, i):
    g = GRAIN[i % 6]; return np.clip(frame.astype(np.int16) + g, 0, 255).astype(np.uint8)

# ---------------------------------------------------------------- neige
def snow_layer(n, seed, t, w=W, h=CH, vy=(14, 30), size=(1.0, 2.2), wind=6.0, k=200):
    r = np.random.default_rng(seed); x0 = r.uniform(0, w, n); y0 = r.uniform(-20, h + 20, n); v = r.uniform(*vy, n); s = r.uniform(*size, n); ph = r.uniform(0, 6.28, n)
    y = (y0 + v * t) % (h + 40) - 20; x = (x0 + wind * t + 10 * np.sin(t * 0.7 + ph)) % w
    lay = np.zeros((h, w, 3), np.uint8)
    for xi, yi, si, vi in zip(x, y, s, v):
        c = int(k * (0.5 + 0.5 * (vi - vy[0]) / (vy[1] - vy[0])))
        cv2.circle(lay, (int(xi * 4), int(yi * 4)), int(si * 4), (c, c, c), -1, cv2.LINE_AA, 2)
    return lay

# ---------------------------------------------------------------- personnages (sprites de drawPenguin)
SPR = '/home/claude/ep9/sprites/'
def char_layer(name, h, amb=(0.6, 0.62, 0.72), rim=(255, 200, 140), side=1, rimw=5, rimk=0.9, flip=False):
    """sprite à la hauteur h, éclairé par l'ambiance amb, liseré de lumière côté side (+1 droite, -1 gauche) ; renvoie (base, liseré) prémultipliés"""
    im = np.asarray(Image.open(SPR + name + '.png').convert('RGBA'))
    ys, xs = np.where(im[..., 3] > 8); im = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    w = int(round(im.shape[1] * h / im.shape[0])); im = cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA)
    if flip: im = im[:, ::-1].copy()
    a = im[..., 3].astype(np.float32) / 255
    base = im.copy(); base[..., :3] = np.clip(im[..., :3] * np.float32(amb), 0, 255).astype(np.uint8)
    sh = np.roll(a, -side * rimw, axis=1)
    if side > 0: sh[:, -rimw:] = 0
    else: sh[:, :rimw] = 0
    rm = cv2.GaussianBlur(np.clip(a - sh, 0, 1) * a, (0, 0), 1.2)
    rl = np.zeros_like(im); rl[..., :3] = np.clip(rm[..., None] * np.float32(rim) * rimk, 0, 255).astype(np.uint8); rl[..., 3] = (rm * 255).astype(np.uint8)
    return pm(base), rl                                               # rl : lumière à ajouter (RGB) ; rl[..., 3] inutilisé

# ---------------------------------------------------------------- sortie d'image : bandes noires + légende
_CAP = {}
def frame_out(content, caption=None, capa=0.0, italic=True, black=0.0, i=0):
    f = np.zeros((H, W, 3), np.uint8); f[TOP:TOP + CH] = content
    if caption and capa > 0:
        if caption not in _CAP: _CAP[caption] = Txt(caption, F('i' if italic else 'r', 23), (226, 226, 232))
        _CAP[caption].put(f, W / 2, 682, 'm', capa)
    if black > 0: f = cv2.convertScaleAbs(f, alpha=1 - clamp(black))
    return grain(f, i)

def full_out(f, black=0.0, i=0):
    if black > 0: f = cv2.convertScaleAbs(f, alpha=1 - clamp(black))
    return grain(f, i)

def snowflake(ctx, x, y, r, col, a=1.0, lw=1.4):
    rgb(ctx, col, a); ctx.set_line_width(lw); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    for k in range(6):
        an = k * math.pi / 3; cx, cy = math.cos(an), math.sin(an)
        ctx.move_to(x, y); ctx.line_to(x + r * cx, y + r * cy)
        for f_ in (0.55,):
            bx, by = x + r * f_ * cx, y + r * f_ * cy
            for sgn in (-1, 1):
                an2 = an + sgn * 0.75; ctx.move_to(bx, by); ctx.line_to(bx + 0.35 * r * math.cos(an2), by + 0.35 * r * math.sin(an2))
    ctx.stroke()
