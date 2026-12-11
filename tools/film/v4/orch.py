# Petit échantillonneur pour les musiques des épisodes : VSCO 2 CE (domaine public), sans harpe.
# play(inst, note, t, dur, vel, att, rel, pan) ; chord ; timp ; bdrum ; snare ; hit ; master.
import os, re, math, glob
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve, butter, sosfilt

SR = 44100
ROOT = '/home/claude/vsco/repo/'
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
rng = np.random.default_rng(9)

def midi(n):
    if isinstance(n, (int, float)): return n
    m = re.match(r'([A-G])([#b]?)(-?\d)', n)
    return 12 * (int(m.group(3)) + 1) + NOTE[m.group(1)] + (1 if m.group(2) == '#' else -1 if m.group(2) == 'b' else 0)

def f0_of(x):
    """fondamentale par autocorrélation sur 0,25 s pris après l'attaque"""
    a = int(0.15 * SR); seg = x[a:a + int(0.25 * SR)]
    if len(seg) < 2048: seg = x[:int(0.25 * SR)]
    seg = seg - seg.mean(); seg = seg * np.hanning(len(seg))
    n = 1 << (len(seg) * 2 - 1).bit_length(); F = np.fft.rfft(seg, n); ac = np.fft.irfft(np.abs(F) ** 2)[:len(seg)]
    lo, hi = int(SR / 2000), int(SR / 25)
    k = lo + int(np.argmax(ac[lo:hi])); return SR / k

def load(path):
    x, sr = sf.read(path, dtype='float32', always_2d=True); x = x.mean(axis=1)
    if sr != SR: x = np.interp(np.arange(0, len(x), sr / SR), np.arange(len(x)), x).astype(np.float32)
    p = np.abs(x).max(); return x / p if p > 0 else x

# instruments : dossier, motif de nom (note), couches de nuance
INST = {
    'horn': ('Brass/F Horn/sus', r'_sus_([A-G]#?-?\d)_v(\d)'),
    'tuba': ('Brass/Tuba/sus', r'_sus_([A-G]#?-?\d)_v(\d)'),
    'celtrem': ('Strings/Cello Section/trem', r'trem_([A-G]#?\d)_v(\d)'),
    'vlntrem': ('Strings/Violin Section/Trem', r'Trem_([A-G]#?\d)_v(\d)'),
    'vlatrem': ('Strings/Viola Section/trem', r'trem_([A-G]#?\d)_v(\d)'),
    'cello': ('Strings/Cello Section/susvib', r'susvib_([A-G]#?\d)_v(\d)'),
    'violin': ('Strings/Violin Section/susVib', r'susVib_([A-G]#?\d)_v(\d)'),
    'viola': ('Strings/Viola Section/susvib', r'susvib_([A-G]#?\d)_v(\d)'),
    'bass': ('Strings/Solo Contrabass/SusVib', r'SusVib_([A-G]#?\d)_v(\d)'),
    'cbpizz': ('Strings/Solo Contrabass/Pizz', r'Pizz_([A-G]#?\d)_v(\d)'),
    'celpizz': ('Strings/Cello Section/pizzT', r'pizzT_([A-G]#?\d)_v(\d)'),
    'flute': ('Woodwinds/Flute/susvib', r'susvib_([A-G]#?\d)_v(\d)'),
    'glock': ('Percussion/Glock', r'medium_([A-G]#?\d)()'),
    'piano': ('Keys/Upright Piano', None),
}
_cache = {}

FIXED = {'glock': 12}                                                     # glockenspiel : sonne une octave au-dessus du nom
def bank(name):
    if name in _cache: return _cache[name]
    d, pat = INST[name]; out = []; ocs = []
    for f in sorted(glob.glob(ROOT + d + '/*.wav')):
        x = load(f); b_ = os.path.basename(f)
        if pat:
            m = re.search(pat, b_)
            if not m: continue
            m0 = midi(m.group(1)); v = int(m.group(2) or 1)
            if name not in FIXED:
                det = 69 + 12 * math.log2(f0_of(x) / 440); oc = round((det - m0) / 12)
                if abs(det - (m0 + 12 * oc)) < 0.8: ocs.append(oc)
            out.append([m0, v, x])
        else:                                                               # piano : fichier n° k = touche 21 + 2k
            k = int(re.search(r'_(\d{3})\.wav', b_).group(1)); out.append([21 + 2 * k, 1, x])
    off = FIXED.get(name, 12 * max(set(ocs), key=ocs.count) if ocs else 0) if pat else 0
    out = [(r + off, v, x) for r, v, x in out]
    _cache[name] = out; return out

def pick(name, m, vel):
    b = bank(name); best = min(abs(r - m) for r, _, _ in b)
    cand = [e for e in b if abs(e[0] - m) == best]
    vs = sorted(set(e[1] for e in cand)); want = vs[min(len(vs) - 1, int(vel * 2.2 * len(vs)))] if len(vs) > 1 else vs[0]
    cand = [e for e in cand if e[1] == want]
    return cand[int(rng.integers(len(cand)))]

BUF = None; DUR = 0.0
def init(dur):
    global BUF, DUR; DUR = dur; BUF = np.zeros((int((dur + 4) * SR), 2), np.float32)

def mono(t, y, g=1.0, pan=0.0):
    i = int(t * SR); y = y[:max(0, len(BUF) - i)]
    if i < 0 or not len(y): return
    a = (pan + 1) * math.pi / 4
    BUF[i:i + len(y), 0] += y * g * math.cos(a); BUF[i:i + len(y), 1] += y * g * math.sin(a)

def play(name, note, t, dur, vel=0.3, att=0.01, rel=0.3, pan=None):
    m = midi(note); root, _, x = pick(name, m, vel)
    ratio = 2 ** ((m - root) / 12); n = int((dur + rel) * SR)
    idx = np.arange(n) * ratio; idx = idx[idx < len(x) - 1]
    if not len(idx): return
    y = np.interp(idx, np.arange(len(x)), x).astype(np.float32)
    env = np.ones(len(y), np.float32); na = max(1, int(att * SR)); env[:na] = np.linspace(0, 1, na) if att > 0.012 else 1
    s = int(dur * SR)
    if s < len(y): env[s:] *= np.cos(np.linspace(0, math.pi / 2, len(y) - s)) ** 2
    if pan is None: pan = {'horn': -0.25, 'tuba': 0.1, 'celtrem': 0.35, 'cello': 0.35, 'vlntrem': -0.4, 'violin': -0.4, 'viola': 0.15, 'vlatrem': 0.15, 'bass': 0.25, 'cbpizz': 0.25, 'celpizz': 0.35, 'flute': -0.15, 'glock': 0.2, 'piano': 0.0}.get(name, 0.0)
    mono(t, y * env, vel, pan)

def chord(names, notes, t, dur, vel=0.3, **kw):
    vels = vel if isinstance(vel, tuple) else (vel,) * len(notes)
    for k, (n_, nt) in enumerate(zip(names, notes)): play(n_, nt, t, dur, vel=vels[min(k, len(vels) - 1)] if len(vels) != len(notes) else vels[k], **kw)

def sample(rel):
    key = 'f:' + rel
    if key not in _cache: _cache[key] = load(ROOT + rel)
    return _cache[key]

def hit(rel, t, g=0.3, pan=0.0, semis=0.0):
    x = sample(rel)
    if semis: x = np.interp(np.arange(0, len(x) - 1, 2 ** (semis / 12)), np.arange(len(x)), x).astype(np.float32)
    mono(t, x, g, pan)

SN = 'VSCO 1 Percussion/drums/snare/drum3_marching/'
SNARE = {0: ['snare3_ppp_1', 'snare3_ppp_2', 'snare3_ppp_3'], 1: ['snare3_pp_1', 'snare3_pp_2'], 2: ['snare3_p_1', 'snare3_p_2', 'snare3_p_3', 'snare3_p_4'],
         3: ['snare3_mp_1'], 4: ['snare3_f_1', 'snare3_f_2'], 5: ['snare3_fff_1']}
def snare(t, v=2, g=0.25, pan=0.12):
    hit(SN + SNARE[v][int(rng.integers(len(SNARE[v])))] + '.wav', t + rng.uniform(-0.004, 0.004), g * rng.uniform(0.9, 1.05), pan)
def rim(t, g=0.2, pan=0.1): hit(SN + 'snare3_rimshot_f_1.wav', t, g, pan)
BD = 'VSCO 1 Percussion/drums/bass/'
def bdrum(t, v=2, g=0.3): hit(BD + ['bdrum_p_1', 'bdrum_mp_1', 'bdrum_f_1', 'bdrum_ff_1'][min(3, v)] + '.wav', t, g, -0.05)
TP = 'Percussion/Timpani/'
def timp(t, v=3, g=0.35, drum=2, semis=0.0):
    f = TP + f'Timpani{drum}_Hit_v{3 if v < 4 else 4}_rr1_Sum.wav'
    if not os.path.exists(ROOT + f): f = TP + f'Timpani{drum}_Hit_v3_rr1_Sum.wav'
    hit(f, t, g, 0.05, semis)
def timproll(t, dur, g=0.25, drum=2, semis=0.0):
    x = sample(TP + f'Rolls/Timpani{drum}_Roll_v3_rr1_Sum.wav')
    if semis: x = np.interp(np.arange(0, len(x) - 1, 2 ** (semis / 12)), np.arange(len(x)), x).astype(np.float32)
    n = min(len(x), int(dur * SR)); y = x[:n] * np.linspace(0.3, 1, n) ** 1.5; y[-int(0.08 * SR):] *= np.linspace(1, 0, int(0.08 * SR)); mono(t, y, g, 0.05)
CY = 'VSCO 1 Percussion/varMetal/Cymbals/'
def cymbal(t, g=0.2, pan=-0.3, kind='susp'): hit(CY + ('susp/susp_hit_softmall_ff.wav' if kind == 'susp' else 'clash/crash_hit_mp_loose.wav' if kind == 'crash_p' else 'clash/crash_hit_ff_loose.wav'), t, g, pan)
def swell(t, g=0.2, pan=-0.3): hit(CY + 'susp/susp_hit_softmall_roll2_cresc.wav', t, g, pan)

def filt(x, f, kind='low'):
    return sosfilt(butter(2, f, kind, fs=SR, output='sos'), x).astype(np.float32)

def noise(t, dur, g=0.05, lo=200, hi=4000, pan=0.0, shape=None):
    n = int(dur * SR); y = filt(filt(rng.standard_normal(n).astype(np.float32), hi), lo, 'high')
    e = shape(np.linspace(0, 1, n)) if shape else np.ones(n); mono(t, y * e.astype(np.float32), g, pan)

def reverb(x, secs=2.4, wet=0.24):
    n = int(secs * SR); tt = np.arange(n) / SR; out = np.zeros_like(x)
    for c in range(2):
        ir = rng.standard_normal(n).astype(np.float32) * np.exp(-tt * 6.9 / secs).astype(np.float32)
        ir = filt(ir, 5500); ir[:int(0.012 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum())
        out[:, c] = fftconvolve(x[:, c], ir)[:len(x)]
    return x * (1 - wet * 0.5) + out * wet * 1.6

def master(path, fade_out=1.2):
    y = reverb(BUF); n = int(DUR * SR); y = y[:n]
    k = int(fade_out * SR); y[-k:] *= np.linspace(1, 0, k)[:, None] ** 1.5
    y = np.tanh(y * 1.1) ; y = y / (np.abs(y).max() + 1e-9) * 0.89
    sf.write(path, y, SR, subtype='PCM_16'); return y
