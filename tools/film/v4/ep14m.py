# Épisode 14 · musique : ut majeur, la dernière grande tournée. Les lignes qui s'allument (arpèges), les départs
# (le bateau, l'avion), le titre, un ostinato de machine qui tourne pour les règles, Mamie au ponton, le jeu et « À toi de jouer ».
import sys; sys.path.insert(0, '/home/claude/films')
from score import *
DUR = 46.5; init(DUR)

# 0 → 6,5 : l'heure bleue, les lignes s'allument (1,0 / 1,6 / 2,2 / 2,8)
strings(['C3', 'G3', 'E4'], 0.1, 6.4, vel=0.1, att=1.6, rel=0.6)
play('bass', 'C2', 0.2, 6.2, vel=0.15, att=1.2, rel=0.6)
for k, t0 in enumerate([1.0, 1.6, 2.2, 2.8]):
    for j in range(4): play('glock', midi('C6') + [0, 4, 7, 12][j] + 2 * k, t0 + j * 0.11, 1.0, vel=0.07)
    play('celpizz', ['C4', 'E4', 'G4', 'C5'][k], t0, 0.4, vel=0.26)
for k in range(10): play('cbpizz', ['C2', 'G2'][k % 2], 3.4 + k * 0.3, 0.25, vel=0.26)
play('horn', 'G3', 4.0, 2.2, vel=0.22, att=0.3, rel=0.5); play('horn', 'C4', 4.0, 2.2, vel=0.18, att=0.3, rel=0.5)

# 6,5 → 13 : les départs : un ostinato de machine, le bateau, l'avion
S2 = 6.5; B = 0.3
for k in range(20): play('celpizz', ['C3', 'G3', 'E3', 'G3'][k % 4], S2 + k * B, 0.22, vel=0.26)
for k in range(10): play('cbpizz', 'C2' if k % 2 == 0 else 'G1', S2 + k * 2 * B, 0.25, vel=0.32)
theme('violin', S2 + 0.6, 2 * B, 'C5', 'maj', vel=0.16, n=8, legato=0.85)
noise(S2 + 0.5, 6.0, 0.012, 150, 900, 0.3, lambda u: np.sin(np.pi * u))          # le moteur du bateau, très loin
noise(S2 + 1.0, 4.5, 0.016, 400, 3000, -0.4, lambda u: np.sin(np.pi * u) ** 2)   # l'avion qui passe
for k in range(10): snare(S2 + 5.5 + k * 0.09, min(4, 1 + k // 3), 0.1 + 0.01 * k)

# 13 → 18 : le titre
title_hit(13.35, 'C4', 'maj')

# 18 → 28 : les règles : la machine du centre de tri tourne
S4 = 18.0; B4 = 0.42
for k in range(48): play('celpizz', ['C3', 'E3', 'G3', 'E3', 'A2', 'C3', 'E3', 'C3', 'F2', 'A2', 'C3', 'A2', 'G2', 'B2', 'D3', 'B2'][k % 16], S4 + 0.2 + k * B4 / 2, 0.18, vel=0.22)
pizz_bass(S4 + 0.2, 22, B4, ['C2', 'A1', 'F1', 'G1'], vel=0.36, pattern=(0, 7, 0, 7))
theme('horn', S4 + 0.2 + 4 * B4, B4, 'C4', 'maj', vel=0.28, n=12)
snare_pattern(S4 + 0.2, 5, B4, v=0, g=0.1, pattern='brush')
for k, t0 in enumerate([0.6, 2.9, 5.2]): play('glock', ['C7', 'E7', 'G7'][k], S4 + t0, 1.2, vel=0.1)

# 28 → 36 : Mamie au ponton (piano, cors doux)
S5 = 28.0; B5 = 0.5
piano_comp(S5 + 0.3, 4, B5, [triad('C4'), triad('A3', 'min'), triad('F3', inv=1), triad('G3', inv=1)], vel=0.13, pattern='arp')
theme('flute', S5 + 1.0, B5, 'C5', 'maj', vel=0.2, n=12, legato=0.85)
strings(['C3', 'G3', 'E4'], S5 + 0.2, 7.6, vel=0.08, att=1.2, rel=0.6)

# 36 → 46,5 : le jeu, puis « À toi de jouer » (ut majeur)
S6 = 36.0; H6 = S6 + 5.2; B6 = 0.38
pizz_bass(S6, 13, B6, ['C2', 'G1', 'C2', 'F1'], vel=0.42)
for k in range(26): play('celpizz', ['C3', 'G3', 'E3', 'G3'][k % 4], S6 + k * B6 / 2, 0.18, vel=0.2)
theme('horn', S6 + 0.2, B6, 'C4', 'maj', vel=0.32, n=12)
snare_pattern(S6, 3, B6, v=1, g=0.12, pattern='march')
for k in range(8): snare(H6 - 0.45 + k * 0.055, 3, 0.1)
finale(H6, 'C4')

finish('/home/claude/films/ep14/music.wav')
