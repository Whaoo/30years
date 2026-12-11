# Épisode 9 · Le siège du sapin — musique (VSCO 2 CE, domaine public), en sol mineur, sans harpe.
# La nuit et les yeux rouges (trémolos graves, caisse claire au loin), le Gros Bonhomme (grosse caisse, cors en quintes),
# le titre, le plan de bataille (marche : caisse claire, pizz, le thème des films en mineur au cor), Mamie et Flocon
# près des braseros (flûte, piano), le jeu, puis « À toi de jouer » en sol majeur.
import sys, math, numpy as np
sys.path.insert(0, '/home/claude/ep9')
from orch import *

DUR = 47.5
init(DUR)
THEME = ['G3', 'Bb3', 'D4', 'G4', 'D4', 'Bb3', 'A3', 'Bb3', 'G3', 'Eb3', 'G3', 'A3']      # le thème des films, en mineur
B = 0.5                                                                                   # la marche : 120 à la noire

def march_bar(t0, bars, v=2, g=0.22, bd=True, ruff=True):
    """caisse claire de marche : croches, accents sur 1 et 3, une double avant le 3, un roulement au 4 de la dernière mesure"""
    for b in range(bars):
        tb = t0 + b * 4 * B
        for k in range(8):
            acc = k in (0, 4)
            snare(tb + k * B / 2, min(5, v + (2 if acc else 0)), g * (1.0 if acc else 0.7))
            if ruff and k == 3: snare(tb + k * B / 2 + B / 4, v, g * 0.55)
        if bd: bdrum(tb, 1 if v < 3 else 2, 0.22 + 0.04 * v); bdrum(tb + 2 * B, 1, 0.16 + 0.03 * v)

def footstep(t, g=0.36):
    bdrum(t, 3, g); timp(t, 4, g * 0.7, drum=1); noise(t, 0.35, 0.05, 60, 500, 0.0, lambda u: np.exp(-u * 9))

def crack(t, g=0.18):
    rim(t, g); noise(t, 0.25, 0.08, 2500, 9000, 0.3, lambda u: np.exp(-u * 14))

# ---------------------------------------------------------------- 0 → 7 : la nuit, le sapin illuminé, des yeux rouges dans la neige
play('celtrem', 'G2', 0.2, 6.6, vel=0.16, att=2.2, rel=0.8); play('celtrem', 'D3', 0.2, 6.6, vel=0.13, att=2.2, rel=0.8)
play('vlatrem', 'Bb3', 0.8, 6.0, vel=0.1, att=2.0, rel=0.8)
play('bass', 'G1', 0.2, 6.8, vel=0.2, att=1.6, rel=0.8)
for k, n_ in enumerate(['D7', 'G6', 'Bb6', 'A6', 'D7']): play('glock', n_, 0.9 + k * 0.55, 1.6, vel=0.06 + 0.02 * (k == 0), pan=0.35)
for k in range(6): snare(2.6 + k * B / 2, 0, 0.12)                                          # la marche, au loin
for k in range(8): snare(4.6 + k * B / 2, 0 if k % 4 else 1, 0.14)
play('horn', 'G2', 3.6, 3.2, vel=0.16, att=1.2, rel=0.6); play('horn', 'D3', 3.6, 3.2, vel=0.14, att=1.2, rel=0.6)   # les yeux rouges
timproll(4.0, 2.8, 0.12, drum=2)
play('vlntrem', 'G4', 4.2, 2.6, vel=0.08, att=1.2, rel=0.6)

# ---------------------------------------------------------------- 7 → 14 : le Gros Bonhomme
S2 = 7.0
for k, t0 in enumerate([S2 + 0.5, S2 + 1.9, S2 + 3.3, S2 + 4.7]): footstep(t0, 0.3 + 0.04 * k)
crack(S2 + 1.2, 0.16); crack(S2 + 3.95, 0.2)
play('bass', 'G1', S2, 6.6, vel=0.28, att=0.3, rel=0.6); play('tuba', 'G2', S2 + 0.5, 3.0, vel=0.32, att=0.2, rel=0.5)
chord(['celtrem', 'celtrem', 'vlatrem'], ['G2', 'D3', 'Bb3'], S2, 3.2, vel=0.22, att=0.3, rel=0.4)
chord(['celtrem', 'celtrem', 'vlatrem', 'vlntrem'], ['Eb2', 'Bb2', 'G3', 'Eb4'], S2 + 3.2, 2.2, vel=0.26, att=0.2, rel=0.3)
chord(['celtrem', 'celtrem', 'vlatrem', 'vlntrem'], ['D2', 'A2', 'F#3', 'D4'], S2 + 5.4, 1.8, vel=0.3, att=0.2, rel=0.2)
play('tuba', 'Eb2', S2 + 3.3, 2.0, vel=0.34, att=0.1, rel=0.4); play('tuba', 'D2', S2 + 5.4, 1.6, vel=0.36, att=0.1, rel=0.2)
for k, (a, b_) in enumerate([('C3', 'G3'), ('Eb3', 'Bb3'), ('D3', 'A3')]):                 # les cors en quintes, qui montent
    t0 = S2 + 0.9 + k * 1.9
    play('horn', a, t0, 1.6, vel=0.3 + 0.06 * k, att=0.15, rel=0.3); play('horn', b_, t0, 1.6, vel=0.26 + 0.06 * k, att=0.15, rel=0.3)
for k in range(12): snare(S2 + 5.5 + k * B / 4, min(4, 1 + k // 3), 0.14 + 0.012 * k)           # le roulement qui mène au titre
swell(S2 + 4.6, 0.16)

# ---------------------------------------------------------------- 14 → 19 : le titre
T3 = 14.35
timp(T3, 4, 0.45, drum=2); bdrum(T3, 3, 0.36); cymbal(T3, 0.22, -0.3, 'crash')
play('bass', 'G1', T3, 4.4, vel=0.36, att=0.05, rel=1.0); play('tuba', 'G2', T3, 3.6, vel=0.3, att=0.05, rel=0.8)
chord(['celtrem', 'celtrem', 'vlatrem', 'vlntrem'], ['G2', 'D3', 'Bb3', 'G4'], T3, 4.2, vel=0.26, att=0.1, rel=1.0)
for k, (n_, d_) in enumerate([('D4', 0.8), ('Bb3', 0.4), ('A3', 0.4), ('G3', 1.8)]):
    t0 = T3 + 0.6 + sum([0.8, 0.4, 0.4, 1.8][:k])
    play('horn', n_, t0, d_ * 0.92, vel=0.42, att=0.05, rel=0.4); play('horn', midi(n_) - 7 if k in (0, 3) else midi(n_) - 3, t0, d_ * 0.92, vel=0.3, att=0.05, rel=0.4)
play('glock', 'G6', T3 + 0.15, 2.0, vel=0.1); play('glock', 'D7', T3 + 1.2, 2.0, vel=0.08)
timproll(T3 + 3.4, 1.2, 0.12, drum=2)

# ---------------------------------------------------------------- 19 → 29 : le plan de bataille ; la marche, le thème au cor
S4 = 19.0
march_bar(S4, 5, v=2, g=0.2)
WALK = ['G1', 'D2', 'G1', 'D2', 'Eb2', 'Bb1', 'D2', 'A1']
for k in range(20): play('cbpizz', WALK[(k // 2) % 8] if k % 2 == 0 else WALK[(k // 2) % 8], S4 + k * B, 0.4, vel=0.42 if k % 2 == 0 else 0.3)
for k, n_ in enumerate(THEME): play('horn', n_, S4 + 2.0 + k * B, B * 0.9, vel=0.34 + (0.04 if k % 4 == 0 else 0), att=0.04, rel=0.2)
for k, n_ in enumerate(THEME[:8]): play('cello', midi(n_) - 12, S4 + 2.0 + k * B, B * 0.9, vel=0.18, att=0.05, rel=0.2)
chord(['vlatrem', 'vlntrem'], ['D4', 'G4'], S4 + 1.0, 3.8, vel=0.08, att=0.6, rel=0.4)
chord(['vlatrem', 'vlntrem'], ['Eb4', 'G4'], S4 + 5.0, 1.9, vel=0.09, att=0.3, rel=0.3)
chord(['vlatrem', 'vlntrem'], ['D4', 'F#4'], S4 + 7.0, 2.6, vel=0.1, att=0.3, rel=0.4)
for k, n_ in enumerate(['D6', 'G6', 'Bb6', 'D7']): play('glock', n_, S4 + 1.6 + k * 0.8, 1.2, vel=0.12, pan=0.3)   # les quatre tours
footstep(S4 + 7.6, 0.24); play('tuba', 'G2', S4 + 7.6, 1.6, vel=0.3, att=0.05, rel=0.5)                            # « il en vole trois »
crack(S4 + 8.1, 0.12)

# ---------------------------------------------------------------- 29 → 37 : Mamie et Flocon près des braseros
S5 = 29.0
for k, (t0, notes, b) in enumerate([(S5 + 0.1, ['Eb3', 'Bb3', 'Eb4', 'G4'], 'Eb2'), (S5 + 2.1, ['Bb2', 'F3', 'Bb3', 'D4'], 'Bb1'),
                                    (S5 + 4.1, ['C3', 'G3', 'C4', 'Eb4'], 'C2'), (S5 + 6.0, ['D3', 'A3', 'D4', 'F#4'], 'D2')]):
    for j, n_ in enumerate(notes): play('piano', n_, t0 + j * 0.14, 2.0, vel=0.26, rel=0.8)
    play('bass', b, t0, 1.95, vel=0.2, att=0.4, rel=0.5)
    chord(['cello', 'viola'], [notes[0], notes[2]], t0, 1.95, vel=0.12, att=0.5, rel=0.4)
for k, n_ in enumerate(['G4', 'Bb4', 'D5', 'G5', 'D5', 'Bb4', 'A4', 'Bb4', 'C5', 'A4']):
    play('flute', n_, S5 + 0.8 + k * 0.6, 0.56, vel=0.3, att=0.06, rel=0.3)
for k in range(15): snare(S5 + 0.5 + k * B, 0 if k % 2 else 1, 0.1)                                                # la marche continue, tout bas
for k in range(40): noise(S5 + rng.uniform(0, 7.6), 0.03, 0.04 * rng.uniform(0.3, 1), 1500, 7000, rng.uniform(-0.6, 0.6), lambda u: np.exp(-u * 12))  # les braseros

# ---------------------------------------------------------------- 37 → 47,5 : le jeu, puis « À toi de jouer » (sol majeur)
S6 = 37.0; H6 = S6 + 5.2
march_bar(S6, 3, v=3, g=0.22)
for k in range(10): play('cbpizz', ['G1', 'D2'][k % 2], S6 + k * B, 0.4, vel=0.46)
for k, n_ in enumerate(THEME[:10]): play('horn', n_, S6 + 0.25 + k * B, B * 0.9, vel=0.38, att=0.03, rel=0.15); play('horn', midi(n_) - 5, S6 + 0.25 + k * B, B * 0.9, vel=0.22, att=0.03, rel=0.15)
chord(['celtrem', 'vlatrem', 'vlntrem'], ['G2', 'D4', 'Bb4'], S6, 4.8, vel=0.14, att=0.3, rel=0.3)
for k in range(8): snare(H6 - 0.5 + k * B / 16 * 1.0, 3, 0.12)
timp(H6, 4, 0.45, drum=2); bdrum(H6, 3, 0.36); cymbal(H6, 0.2, 0.2, 'crash')
play('bass', 'G1', H6, 4.6, vel=0.38, att=0.05, rel=1.0); play('tuba', 'G2', H6, 3.6, vel=0.28, att=0.05, rel=1.0)
chord(['cello', 'cello', 'viola', 'violin', 'violin'], ['G2', 'D3', 'B3', 'G4', 'B4'], H6, 4.4, vel=0.3, att=0.15, rel=1.0)
chord(['piano'] * 4, ['G2', 'D3', 'B3', 'A4'], H6, 4.0, vel=0.42, rel=1.2)
for k, (n_, d_) in enumerate([('D4', 0.5), ('G4', 0.5), ('A4', 0.5), ('B4', 1.8)]):
    t0 = H6 + 0.35 + sum([0.5, 0.5, 0.5, 1.8][:k]); play('horn', n_, t0, d_ * 0.9, vel=0.4, att=0.04, rel=0.4); play('horn', midi(n_) - 5 if k < 3 else 'G3', t0, d_ * 0.9, vel=0.28, att=0.04, rel=0.4)
play('glock', 'G6', H6 + 0.2, 1.8, vel=0.12); play('glock', 'D7', H6 + 1.3, 2.0, vel=0.1); play('glock', 'B6', H6 + 2.6, 2.0, vel=0.08)

y = master('/home/claude/ep9/ep9.wav', fade_out=1.4)
print('ok', y.shape[0] / SR)
