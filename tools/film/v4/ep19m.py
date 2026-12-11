# Le film final · musique : sol majeur, Joyeux Noël (78 s). Les éclats qui volent (cordes, cloches au glockenspiel, une note
# par arrivée), l'Étoile qui se reconstitue (montée, puis tout l'orchestre), le titre, Mamie et Flocon (tendre),
# les dix-huit portes (le thème des films en valse), le générique (piano, cordes), le village et la dernière cadence.
import sys; sys.path.insert(0, '/home/claude/films')
from score import *
DUR = 78.0; init(DUR)
sys.path.insert(0, '/home/claude/films')

# 0 → 9 : les vingt-quatre éclats (arrivées entre 3 et 8 s)
strings(['G2', 'D3', 'B3', 'G4'], 0.2, 8.8, vel=0.1, att=2.5, rel=1.0)
play('bass', 'G1', 0.3, 8.6, vel=0.14, att=2.0, rel=1.0)
r_ = np.random.default_rng(25)
arr = sorted(1.4 + (i % 12) * 0.38 + r_.uniform(0, 0.25) + r_.uniform(1.6, 2.3) for i in range(24))
SC = [midi('G6') + o for o in (0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24)]
for k, t0 in enumerate(arr): play('glock', SC[k % len(SC)] if k < 11 else SC[(k * 7) % len(SC)], t0, 1.2, vel=0.05 + 0.002 * k)
theme('flute', 2.2, 0.6, 'G5', 'maj', vel=0.16, n=8, legato=0.9)
for k in range(6): noise(1.2 + k * 1.1, 1.6, 0.012, 1500, 8000, r_.uniform(-0.7, 0.7), lambda u: np.sin(np.pi * u) ** 2)

# 9 → 18 : l'Étoile se reconstitue (assemblage à 12,4, éclair à 13,5)
S2 = 9.0
strings(['G2', 'D3', 'B3'], S2, 4.4, vel=0.12, att=1.0, rel=0.3, trem=True)
play('vlntrem', 'D5', S2 + 1.5, 3.0, vel=0.06, att=2.0, rel=0.3); play('vlntrem', 'G5', S2 + 2.5, 2.0, vel=0.06, att=1.5, rel=0.3)
timproll(S2 + 2.2, 2.3, 0.2, drum=2); swell(S2 + 3.0, 0.16)
for k in range(14): play('glock', midi('G6') + [0, 2, 4, 7, 9, 12, 14][k % 7] + 12 * (k // 7), S2 + 3.4 + k * 0.075, 0.8, vel=0.07)
finale(S2 + 4.5, 'G4', vel=1.1)
theme('violin', S2 + 6.2, 0.45, 'G5', 'maj', vel=0.16, n=6, legato=0.9)

# 18 → 24 : le titre
title_hit(18.35, 'G3', 'maj')
for k, t0 in enumerate([18.6, 19.4, 20.2, 21.0]): play('glock', ['G6', 'D7', 'B6', 'G7'][k], t0, 1.6, vel=0.08)

# 24 → 37 : Mamie et Flocon (tendre) ; un petit saut de Flocon à 30,5
S4 = 24.0; B4 = 0.55
for k, (ns, b) in enumerate([(['G3', 'D4', 'G4', 'B4'], 'G2'), (['E3', 'B3', 'E4', 'G4'], 'E2'), (['C3', 'G3', 'C4', 'E4'], 'C2'), (['D3', 'A3', 'D4', 'F#4'], 'D2'),
                             (['G3', 'D4', 'G4', 'B4'], 'G2'), (['E3', 'B3', 'E4', 'G4'], 'E2'), (['C3', 'G3', 'C4', 'E4'], 'C2')]):
    t0 = S4 + 0.2 + k * 1.85
    for j, n_ in enumerate(ns): play('piano', n_, t0 + j * 0.13, 1.8, vel=0.2, rel=0.8)
    play('bass', b, t0, 1.8, vel=0.14, att=0.4, rel=0.5); strings([ns[0], ns[2]], t0, 1.8, vel=0.07, att=0.5, rel=0.4)
theme('flute', S4 + 0.9, B4, 'G5', 'maj', vel=0.2, n=12, legato=0.85)
sparkle(S4 + 6.5, 'G4', n=5, gap=0.08, vel=0.08, octave=1)

# 37 → 53 : les dix-huit portes : le thème en valse
S6 = 37.0; Bw = 0.4                                                   # une noire ; mesure à trois temps
piano_comp(S6 + 0.2, 13, Bw, [triad('G3'), triad('G3'), triad('C4', inv=1), triad('D4', inv=1), triad('G3'), triad('E3', 'min'), triad('A3', 'min'), triad('D4', inv=1), triad('G3'), triad('C4', inv=1), triad('D4', inv=1), triad('G3'), triad('G3')], vel=0.16, pattern='waltz')
for b in range(13): play('cbpizz', ['G1', 'G1', 'C2', 'D2', 'G1', 'E2', 'A1', 'D2', 'G1', 'C2', 'D2', 'G1', 'G1'][b], S6 + 0.2 + b * 3 * Bw, 0.5, vel=0.4)
theme('violin', S6 + 0.2 + 3 * Bw, Bw, 'G4', 'maj', vel=0.2, n=12, rhythm=[2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1], legato=0.92)
theme('horn', S6 + 0.2 + 15 * Bw, Bw, 'G3', 'maj', vel=0.22, n=8, rhythm=[2, 1, 2, 1, 2, 1, 3, 3], legato=0.92)
for k in range(18): play('glock', ['G6', 'B6', 'D7'][k % 3], S6 + 0.5 + k * 0.42, 0.9, vel=0.06)
strings(['G3', 'B3', 'D4'], S6 + 8.8, 7.0, vel=0.09, att=1.0, rel=0.8)

# 53 → 68 : merci à toute l'équipe (piano, cordes, cloches)
S7 = 53.0; B7 = 0.62
for k, (ns, b) in enumerate([(['G3', 'B3', 'D4'], 'G2'), (['C4', 'E4', 'G4'], 'C2'), (['D4', 'F#4', 'A4'], 'D2'), (['B3', 'D4', 'G4'], 'G2'),
                             (['E3', 'G3', 'B3'], 'E2'), (['C4', 'E4', 'A4'], 'A1'), (['D4', 'G4', 'A4'], 'D2'), (['D4', 'F#4', 'C5'], 'D2')]):
    t0 = S7 + 0.3 + k * 1.8
    for j, n_ in enumerate(ns): play('piano', n_, t0 + j * 0.18, 1.7, vel=0.18, rel=0.9)
    play('bass', b, t0, 1.75, vel=0.13, att=0.5, rel=0.6); strings([b, ns[0], ns[2]], t0, 1.75, vel=0.08, att=0.6, rel=0.5)
theme('flute', S7 + 1.2, B7, 'G5', 'maj', vel=0.17, n=12, legato=0.9)
for k in range(8): play('glock', ['D7', 'G7', 'B6', 'D7', 'A6', 'G6', 'B6', 'G7'][k], S7 + 0.8 + k * 1.8, 1.6, vel=0.05)

# 68 → 78 : le village, l'Étoile allumée, la dernière cadence
S8 = 68.0
strings(['G2', 'D3', 'B3', 'G4', 'B4'], S8, 9.6, vel=0.16, att=1.2, rel=1.5)
play('bass', 'G1', S8, 9.6, vel=0.2, att=1.0, rel=1.5)
for k, (n_, d_) in enumerate([('D4', 0.8), ('G4', 0.8), ('A4', 0.8), ('B4', 2.4)]):
    t0 = S8 + 1.0 + sum([0.8, 0.8, 0.8, 2.4][:k]); play('horn', n_, t0, d_ * 0.95, vel=0.3, att=0.08, rel=0.6); play('horn', midi(n_) - 5 if k < 3 else 'G3', t0, d_ * 0.95, vel=0.22, att=0.08, rel=0.6)
timp(S8 + 3.4, 3, 0.2, drum=2); cymbal(S8 + 3.4, 0.08, 0.2, 'susp')
for k, t0 in enumerate([4.2, 5.0, 5.8, 6.6, 7.6]): play('glock', ['G6', 'B6', 'D7', 'G7', 'D7'][k], S8 + t0, 2.0, vel=0.07)

finish('/home/claude/films/ep19/music.wav', fade_out=2.4)
