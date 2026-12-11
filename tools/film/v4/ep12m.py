# Épisode 12 · musique : la mineur, l'enquête de nuit. Trémolos graves et flûte, l'éclat qui tombe et le colis qui se ferme,
# les points d'interrogation (quartes qui montent au glockenspiel), le titre, une marche de détective en pizzicato pour les règles,
# Mamie et son carnet, le jeu, puis « À toi de jouer » en la majeur.
import sys; sys.path.insert(0, '/home/claude/films')
from score import *
DUR = 46.5; init(DUR)

# 0 → 6,5 : la nuit sur le port ; l'éclat tombe (1,0 → 1,9), le colis se ferme (2,6)
strings(['A2', 'E3', 'C4'], 0.1, 6.4, vel=0.11, att=2.0, rel=0.8, trem=True)
play('bass', 'A1', 0.2, 6.2, vel=0.16, att=1.5, rel=0.8)
for j in range(6): play('glock', midi('E7') - j * 2, 1.0 + j * 0.14, 0.9, vel=0.05 + 0.01 * j)
play('glock', 'A6', 1.9, 2.0, vel=0.12); play('piano', 'A4', 1.9, 1.5, vel=0.2); timp(1.9, 3, 0.1, drum=3)
play('piano', 'E4', 2.6, 0.4, vel=0.22); play('piano', 'C4', 2.75, 0.6, vel=0.2); bdrum(2.6, 0, 0.1)          # le colis se referme
play('flute', 'E5', 3.4, 1.0, vel=0.18, att=0.2, rel=0.4); play('flute', 'D5', 4.3, 0.6, vel=0.16, att=0.1, rel=0.3); play('flute', 'C5', 4.9, 1.4, vel=0.16, att=0.1, rel=0.5)

# 6,5 → 13 : les devinettes montent des maisons
S2 = 6.5
for k, t0 in enumerate(np.linspace(0.3, 5.6, 9)): play('glock', ['E6', 'A6', 'B6', 'E7'][k % 4], S2 + t0, 1.2, vel=0.07); play('glock', ['A6', 'D7', 'E7', 'A7'][k % 4], S2 + t0 + 0.18, 1.0, vel=0.06)
strings(['A2', 'E3', 'C4', 'F4'], S2, 3.2, vel=0.1, att=0.8, rel=0.4, trem=True); strings(['A2', 'E3', 'B3', 'E4'], S2 + 3.2, 3.1, vel=0.11, att=0.3, rel=0.4, trem=True)
for k in range(8): play('celpizz', ['A2', 'C3', 'E3', 'D#3', 'E3', 'C3', 'B2', 'G#2'][k], S2 + 0.3 + k * 0.7, 0.4, vel=0.3)
for k in range(10): snare(S2 + 5.5 + k * 0.09, min(3, 1 + k // 3), 0.09 + 0.008 * k)

# 13 → 18 : le titre (la mineur)
title_hit(13.35, 'A3', 'min')

# 18 → 28 : les règles, marche de détective
S4 = 18.0; B = 0.46
WALK = ['A1', 'C2', 'E2', 'G2', 'F2', 'E2', 'D2', 'B1', 'A1', 'C2', 'E2', 'G#2', 'A2', 'E2', 'C2', 'B1', 'A1', 'E2', 'A1', 'E2']
for k in range(20): play('cbpizz', WALK[k], S4 + 0.2 + k * B, 0.35, vel=0.42 if k % 2 == 0 else 0.32)
theme('flute', S4 + 0.2 + 4 * B, B, 'A4', 'min', vel=0.22, n=12)
for k in range(5): snare(S4 + 0.2 + k * 4 * B + B * 3.5, 0, 0.1)
strings(['A3', 'C4', 'E4'], S4 + 0.2, 4.6, vel=0.07, att=0.6, rel=0.4); strings(['F3', 'A3', 'D4'], S4 + 4.8, 2.4, vel=0.07, att=0.3, rel=0.4); strings(['E3', 'G#3', 'B3'], S4 + 7.2, 2.6, vel=0.08, att=0.3, rel=0.4)
for k, t0 in enumerate([0.3, 2.6, 4.9, 7.2]): play('glock', ['A6', 'C7', 'E7', 'A7'][k], S4 + t0, 1.2, vel=0.08)

# 28 → 36 : Mamie et son carnet (piano, flûte, lanterne)
S5 = 28.0; B5 = 0.5
piano_comp(S5 + 0.3, 4, B5, [triad('A3', 'min'), triad('F3'), triad('D3', 'min', inv=1), triad('E3')], vel=0.12, pattern='arp')
theme('flute', S5 + 1.2, B5 * 1.1, 'A5', 'min', vel=0.2, n=10, legato=0.85)
play('bass', 'A1', S5 + 0.3, 7.5, vel=0.12, att=1.0, rel=0.6)
for k in range(3): play('glock', ['E7', 'A7', 'B7'][k], S5 + 2.0 + k * 1.7, 1.0, vel=0.05)

# 36 → 46,5 : le jeu, puis « À toi de jouer » en la majeur
S6 = 36.0; H6 = S6 + 5.2; B6 = 0.42
for k in range(12): play('cbpizz', ['A1', 'E2'][k % 2], S6 + k * B6, 0.35, vel=0.4)
theme('horn', S6 + 0.2, B6, 'A3', 'min', vel=0.28, n=11)
strings(['A2', 'E3', 'C4'], S6, 5.0, vel=0.1, att=0.4, rel=0.3, trem=True)
for k in range(8): snare(H6 - 0.45 + k * 0.055, 3, 0.1)
finale(H6, 'A3')

finish('/home/claude/films/ep12/music.wav')
