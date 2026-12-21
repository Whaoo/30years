# Épisode 16 (21/12 au soir) · musique de « La chute de l'Étoile » : sol majeur, le vol. Le village sous l'aurore (cordes tenues, glockenspiel),
# l'éclat qui file (glissando de glockenspiel qui descend), Flocon sur l'éclat (ostinato rapide, cors), le titre, une marche entraînante pour les règles,
# Mamie (piano, flûte), la partie, puis « À toi de jouer ».
import sys; sys.path.insert(0, '/home/claude/films')
from score import *
DUR = 46.5; init(DUR)

strings(['G2', 'D3', 'B3'], 0.1, 6.4, vel=0.1, att=1.8, rel=0.8)
play('bass', 'G1' if midi('G1') >= 28 else 'G2', 0.2, 6.2, vel=0.13, att=1.2, rel=0.8)
for k, n in enumerate(['D6', 'B5', 'G5', 'D6']): play('glock', n, 0.6 + k * 0.9, 1.2, vel=0.05)
for k in range(12): play('glock', midi('G7') - [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19][k], 1.4 + k * 0.08, 0.6, vel=0.06 - 0.003 * k)   # l'éclat file
cymbal(1.3, 0.06, 0.2, 'susp')

S2 = 6.5; B = 0.3                                                     # sur l'éclat : ostinato rapide, cors qui montent
for k in range(21): play('celpizz', ['G3', 'B3', 'D4', 'B3'][k % 4], S2 + 0.2 + k * B, 0.14, vel=0.2)
pizz_bass(S2 + 0.2, 5, 4 * B, ['G2', 'E2', 'C2', 'D2'], vel=0.3)
play('horn', 'D3', S2 + 0.4, 2.6, vel=0.18, att=0.6, rel=0.6); play('horn', 'G3', S2 + 3.2, 3.0, vel=0.2, att=0.5, rel=0.7)
swell(S2 + 1.8, 0.07); strings(['G3', 'D4', 'G4'], S2 + 3.2, 3.2, vel=0.1, att=0.8, rel=0.6)

title_hit(13.35, 'G4', 'maj')

S4 = 18.0; B4 = 0.34
pizz_bass(S4 + 0.2, 28, B4, ['G1', 'E2', 'C2', 'D2'], vel=0.34, pattern=(0, 0, 7, 0))
for k in range(56): play('celpizz', ['G3', 'B3', 'D4', 'B3'][k % 4], S4 + 0.2 + k * B4 / 2, 0.14, vel=0.17)
theme('horn', S4 + 0.2 + 4 * B4, B4 * 1.25, 'G3', 'maj', vel=0.26, n=12)
for k, t0 in enumerate([0.6, 2.9, 5.2, 7.0]): play('glock', ['G6', 'B6', 'D7', 'G7'][k], S4 + t0, 1.0, vel=0.08)

S5 = 28.0; B5 = 0.55
piano_comp(S5 + 0.3, 4, B5, [triad('G3'), triad('E3', 'min'), triad('C4', inv=1), triad('D4', inv=1)], vel=0.12, pattern='arp')
theme('flute', S5 + 1.2, B5, 'G5', 'maj', vel=0.17, n=8, legato=0.9)
play('bass', 'G2', S5 + 0.3, 7.4, vel=0.12, att=1.0, rel=0.6)

S6 = 36.0; H6 = S6 + 5.2; B6 = 0.28
for k in range(18): play('celpizz', ['G3', 'B3', 'D4', 'B3'][k % 4], S6 + k * B6, 0.14, vel=0.2)
pizz_bass(S6, 9, 0.56, ['G2', 'E2', 'C2', 'D2'], vel=0.34)
theme('flute', S6 + 0.3, 0.42, 'G5', 'maj', vel=0.16, n=10)
for k in range(8): snare(H6 - 0.45 + k * 0.055, 3, 0.1)
finale(H6, 'G4')

finish('/home/claude/films/ep16c/music.wav')
