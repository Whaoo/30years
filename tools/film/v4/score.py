# Briques musicales des épisodes (VSCO 2 CE, domaine public ; jamais de harpe) : le thème des films dans n'importe quel ton,
# accords tenus, frappe du titre, cadence finale « À toi de jouer », scintillements, ostinatos.
import sys, math, subprocess, re
sys.path.insert(0, '/home/claude/films')
from orch import *

# le thème des films (sol majeur : sol si ré sol ré si la si sol mi sol la), en demi-tons depuis la tonique
THEME_MAJ = [0, 4, 7, 12, 7, 4, 2, 4, 0, -3, 0, 2]
THEME_MIN = [0, 3, 7, 12, 7, 3, 2, 3, 0, -4, 0, 2]
def theme_notes(tonic, mode='maj'): return [midi(tonic) + o for o in (THEME_MAJ if mode == 'maj' else THEME_MIN)]

def theme(inst, t0, beat, tonic, mode='maj', vel=0.32, n=12, legato=0.9, rhythm=None, att=0.04, rel=0.25, start=0, transpose=0):
    """joue le thème ; rhythm : durées en temps (sinon une note par temps)"""
    notes = theme_notes(tonic, mode)[start:start + n]; t = t0
    for k, m in enumerate(notes):
        d = (rhythm[k % len(rhythm)] if rhythm else 1) * beat
        play(inst, m + transpose, t, d * legato, vel=vel * (1.12 if k % 4 == 0 else 1), att=att, rel=rel); t += d
    return t

def triad(root, q='maj', inv=0):
    r = midi(root); iv = {'maj': [0, 4, 7], 'min': [0, 3, 7], 'sus': [0, 5, 7], 'add9': [0, 4, 7, 14], 'm7': [0, 3, 7, 10], '7': [0, 4, 7, 10]}[q]
    ns = [r + i for i in iv]
    for _ in range(inv): ns = ns[1:] + [ns[0] + 12]
    return ns

def pad(insts, notes, t, dur, vel=0.12, att=0.5, rel=0.6):
    for k, n_ in enumerate(notes): play(insts[k % len(insts)], n_, t, dur, vel=vel, att=att, rel=rel)

def strings(notes, t, dur, vel=0.14, att=0.6, rel=0.6, trem=False):
    """notes graves → aiguës réparties : contrebasse, violoncelles, altos, violons"""
    ns = sorted(midi(n_) for n_ in notes)
    for n_ in ns:
        inst = 'bass' if n_ < 40 else ('celtrem' if trem else 'cello') if n_ < 55 else ('vlatrem' if trem else 'viola') if n_ < 64 else ('vlntrem' if trem else 'violin')
        play(inst, n_, t, dur, vel=vel * (1.25 if inst == 'bass' else 1), att=att, rel=rel)

def sparkle(t, tonic, n=5, gap=0.22, vel=0.08, up=True, octave=2):
    base = midi(tonic) + 12 * octave; steps = [0, 4, 7, 12, 16, 19, 24]
    seq = steps[:n] if up else steps[:n][::-1]
    for k, s in enumerate(seq): play('glock', base + s, t + k * gap, 1.4, vel=vel * (0.8 + 0.2 * math.sin(k)))

def title_hit(t, tonic, mode='maj', vel=1.0, motif=True):
    """la frappe du titre : timbales, grosse caisse, cymbale, accord grave, et le cor qui descend 5-3-2-1"""
    r = midi(tonic)
    timp(t, 4, 0.42 * vel, drum=2); bdrum(t, 3, 0.3 * vel); cymbal(t, 0.2 * vel, -0.3, 'crash')
    play('bass', r - 24 if r - 24 >= 28 else r - 12, t, 4.0, vel=0.34 * vel, att=0.05, rel=1.0)
    strings([r - 12, r - 5, r + (4 if mode == 'maj' else 3), r + 7], t, 4.0, vel=0.2 * vel, att=0.1, rel=1.0, trem=True)
    if motif:
        third = 4 if mode == 'maj' else 3
        for k, (o, d_) in enumerate([(7, 0.8), (third, 0.4), (2, 0.4), (0, 1.8)]):
            t0 = t + 0.6 + sum([0.8, 0.4, 0.4, 1.8][:k]); m = r - 12 + o
            play('horn', m, t0, d_ * 0.92, vel=0.4 * vel, att=0.05, rel=0.4); play('horn', m - (5 if k in (0, 3) else 3), t0, d_ * 0.92, vel=0.28 * vel, att=0.05, rel=0.4)
    play('glock', r + 24, t + 0.15, 2.0, vel=0.1); play('glock', r + 31, t + 1.2, 2.0, vel=0.08)

def finale(t, tonic, vel=1.0):
    """« À toi de jouer » : accord majeur plein, cors 5-1-2-3 qui montent, glockenspiel"""
    r = midi(tonic)
    timp(t, 4, 0.42 * vel, drum=2); bdrum(t, 3, 0.32 * vel); cymbal(t, 0.18 * vel, 0.2, 'crash')
    play('bass', r - 24 if r - 24 >= 28 else r - 12, t, 4.6, vel=0.36, att=0.05, rel=1.0)
    for n_, inst in ((r - 12, 'cello'), (r - 5, 'cello'), (r + 4, 'viola'), (r + 12, 'violin'), (r + 16, 'violin')): play(inst, n_, t, 4.4, vel=0.28 * vel, att=0.15, rel=1.0)
    for n_ in (r - 12, r - 5, r + 4, r + 14): play('piano', n_, t, 4.0, vel=0.38 * vel, rel=1.2)
    for k, (o, d_) in enumerate([(-5, 0.5), (0, 0.5), (2, 0.5), (4, 1.8)]):
        t0 = t + 0.35 + sum([0.5, 0.5, 0.5, 1.8][:k]); m = r + o
        play('horn', m, t0, d_ * 0.9, vel=0.4 * vel, att=0.04, rel=0.4); play('horn', m - 5 if k < 3 else r - 5, t0, d_ * 0.9, vel=0.27 * vel, att=0.04, rel=0.4)
    play('glock', r + 24, t + 0.2, 1.8, vel=0.12); play('glock', r + 31, t + 1.3, 2.0, vel=0.1); play('glock', r + 28, t + 2.6, 2.0, vel=0.08)

def pizz_bass(t0, beats, beat, roots, vel=0.4, pattern=(0, 7)):
    """basse en pizzicato : fondamentale puis quinte, un accord par mesure de len(pattern) temps"""
    for k in range(beats):
        r = midi(roots[(k // len(pattern)) % len(roots)]); play('cbpizz', r + pattern[k % len(pattern)], t0 + k * beat, beat * 0.8, vel=vel * (1.1 if k % len(pattern) == 0 else 0.85))

def piano_comp(t0, bars, beat, chords, vel=0.22, pattern='oom'):
    """accompagnement de piano : 'oom' (basse, accord, accord) ou 'arp' (arpège)"""
    for b in range(bars):
        ns = chords[b % len(chords)]; tb = t0 + b * beat * (3 if pattern == 'waltz' else 4)
        if pattern == 'arp':
            for k in range(8): play('piano', ns[k % len(ns)] + (12 if k >= len(ns) else 0), tb + k * beat / 2, beat * 0.9, vel=vel * (1.1 if k == 0 else 0.85))
        elif pattern == 'waltz':
            play('piano', ns[0] - 12, tb, beat * 0.95, vel=vel * 1.2)
            for k in (1, 2):
                for n_ in ns[1:]: play('piano', n_, tb + k * beat, beat * 0.6, vel=vel * 0.75)
        else:
            play('piano', ns[0] - 12, tb, beat * 0.95, vel=vel * 1.2)
            for k in (1, 2, 3):
                for n_ in ns[1:]: play('piano', n_, tb + k * beat, beat * 0.5, vel=vel * (0.8 if k != 2 else 0.7))

def snare_pattern(t0, bars, beat, v=1, g=0.16, pattern='march'):
    for b in range(bars):
        tb = t0 + b * 4 * beat
        if pattern == 'march':
            for k in range(8): snare(tb + k * beat / 2, min(5, v + (2 if k in (0, 4) else 0)), g * (1.0 if k in (0, 4) else 0.65))
        elif pattern == 'brush':
            for k in range(4): snare(tb + k * beat + beat / 2, max(0, v - 1), g * 0.6)
        elif pattern == 'polka':
            for k in range(4): snare(tb + k * beat + beat / 2, v, g * 0.8)

def loudness(path):
    out = subprocess.run(['ffmpeg', '-v', 'info', '-i', path, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', out); return float(m[-1]) if m else None

def finish(path, fade_out=1.4, target=-16.7):
    """mixage final, puis réglé à -16,7 LUFS comme les épisodes précédents"""
    y = master(path, fade_out=fade_out); L = loudness(path)
    g = 10 ** ((target - L) / 20); y = np.tanh(y * g * 1.05) / 1.05; sf.write(path, y, SR, subtype='PCM_16')
    print('musique', round(len(y) / SR, 2), 's ;', L, '→', loudness(path), 'LUFS')
