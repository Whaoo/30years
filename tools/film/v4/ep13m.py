# Épisode 13 · musique : sol majeur, la fête sur la banquise. Une farandole en 6/8 (pizz, piano, tambourin de caisse claire),
# le thème des films en danse pour la file qui serpente, le titre, les règles en rondeau, Flocon qui entraîne tout le monde,
# le jeu et « À toi de jouer ».
import sys; sys.path.insert(0, '/home/claude/films')
from score import *
DUR = 46.5; init(DUR)
B = 0.27   # croche ; une mesure de 6/8 = 6 croches

def jig(t0, bars, roots, vel=0.3, sn=0.08):
    """accompagnement de farandole : basse sur 1 et 4, accords sur 3 et 6, petits coups de caisse claire"""
    for b in range(bars):
        tb = t0 + b * 6 * B; r = midi(roots[b % len(roots)])
        play('cbpizz', r - 12 if r - 12 >= 28 else r, tb, 2 * B, vel=vel * 1.3); play('cbpizz', r - 5 if r - 5 >= 28 else r + 7, tb + 3 * B, 2 * B, vel=vel * 1.1)
        for k in (2, 5):
            for n_ in triad(r + 12 if r < 55 else r): play('piano', n_, tb + k * B, B * 0.8, vel=vel * 0.55)
        for k in (0, 3): snare(tb + k * B, 0, sn)
        snare(tb + 5 * B, 0, sn * 0.6)

# 0 → 6,5 : le port en fête, de loin
strings(['G3', 'D4', 'B4'], 0.1, 6.4, vel=0.1, att=1.5, rel=0.6)
jig(0.8, 3, ['G2', 'C3', 'D3'], vel=0.22, sn=0.05)
theme('flute', 0.8 + 6 * B, 2 * B, 'G5', 'maj', vel=0.2, n=6, rhythm=[1, 0.5, 0.5, 1, 0.5, 0.5], legato=0.85)
for k in range(6): play('glock', ['D7', 'G7', 'B6', 'D7', 'G6', 'B6'][k], 0.5 + k * 0.9, 1.0, vel=0.06)

# 6,5 → 13 : la farandole serpente jusqu'à l'arche
S2 = 6.5
jig(S2, 4, ['G2', 'G2', 'C3', 'D3'], vel=0.3, sn=0.07)
theme('violin', S2 + 0.0, 2 * B, 'G4', 'maj', vel=0.22, n=12, rhythm=[1, 0.5, 0.5, 1, 0.5, 0.5], legato=0.8)
theme('flute', S2 + 0.0, 2 * B, 'G5', 'maj', vel=0.14, n=12, rhythm=[1, 0.5, 0.5, 1, 0.5, 0.5], legato=0.8)
sparkle(S2 + 5.0, 'G4', n=6, gap=0.1, vel=0.1, octave=1)
for k in range(10): snare(S2 + 5.6 + k * 0.08, min(4, 1 + k // 3), 0.1 + 0.01 * k)

# 13 → 18 : le titre
title_hit(13.35, 'G3', 'maj')

# 18 → 28 : les règles, en rondeau
S4 = 18.0
jig(S4 + 0.2, 6, ['G2', 'D3', 'C3', 'G2', 'E2', 'D3'], vel=0.24, sn=0.05)
theme('horn', S4 + 0.2 + 6 * B, 2 * B, 'G3', 'maj', vel=0.26, n=12, rhythm=[1, 0.5, 0.5, 1, 0.5, 0.5])
for k, t0 in enumerate([0.6, 2.9, 5.2, 7.4]): play('glock', ['G6', 'B6', 'D7', 'G7'][k], S4 + t0, 1.2, vel=0.1)

# 28 → 36 : Flocon entraîne tout le monde
S5 = 28.0
jig(S5 + 0.2, 5, ['G2', 'C3', 'D3', 'G2', 'D3'], vel=0.28, sn=0.07)
theme('flute', S5 + 0.2 + 3 * B, 2 * B, 'G5', 'maj', vel=0.24, n=12, rhythm=[1, 0.5, 0.5, 1, 0.5, 0.5], legato=0.8)
theme('violin', S5 + 0.2 + 3 * B + 18 * B, 2 * B, 'G4', 'maj', vel=0.16, n=6, rhythm=[1, 0.5, 0.5, 1, 0.5, 0.5], legato=0.8)

# 36 → 46,5 : le jeu, puis « À toi de jouer »
S6 = 36.0; H6 = S6 + 5.2
jig(S6, 3, ['G2', 'C3', 'D3'], vel=0.32, sn=0.08)
theme('horn', S6, 2 * B, 'G3', 'maj', vel=0.3, n=12, rhythm=[1, 0.5, 0.5, 1, 0.5, 0.5])
for k in range(8): snare(H6 - 0.45 + k * 0.055, 3, 0.1)
finale(H6, 'G3')

finish('/home/claude/films/ep13/music.wav')
