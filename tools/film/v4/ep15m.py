# Épisode 15 · musique : mi mineur, la plus longue nuit. Trémolos et glockenspiel pour les trois éclats lointains, une gamme
# qui file avec Flocon sur la glace jusqu'à la congère, le titre, un andante pour les règles (un tintement par monde),
# Mamie, le jeu, puis « À toi de jouer » en mi majeur.
import sys; sys.path.insert(0, '/home/claude/films')
from score import *
DUR = 46.5; init(DUR)

strings(['E2', 'B2', 'G3'], 0.1, 6.4, vel=0.1, att=2.0, rel=0.8, trem=True)
play('vlntrem', 'E5', 1.2, 5.0, vel=0.05, att=2.0, rel=0.8); play('vlntrem', 'B5', 2.2, 4.0, vel=0.04, att=1.5, rel=0.8)
for k, (t0, n_) in enumerate([(2.0, 'B6'), (2.6, 'E7'), (3.2, 'G7')]): play('glock', n_, t0, 2.0, vel=0.1); play('glock', midi(n_) + 12 if k < 2 else 'B7', t0 + 0.12, 1.4, vel=0.05)
play('flute', 'E5', 3.8, 1.4, vel=0.15, att=0.3, rel=0.5); play('flute', 'D5', 5.0, 1.2, vel=0.13, att=0.2, rel=0.5)

S2 = 6.5
strings(['E2', 'B2'], S2, 6.3, vel=0.08, att=0.6, rel=0.4, trem=True)
run = [midi('E3') + o for o in (0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19, 20, 22, 24, 26, 27, 29, 31)]
for k, n_ in enumerate(run): play('piano', n_, S2 + 0.8 + k * 0.115, 0.3, vel=0.16 + 0.006 * k)        # la glissade
noise(S2 + 0.8, 2.2, 0.03, 2000, 9000, -0.2, lambda u: np.sin(np.pi * u * 0.5) ** 2)
timp(S2 + 3.0, 3, 0.26, drum=2); bdrum(S2 + 3.0, 1, 0.2); cymbal(S2 + 3.02, 0.09, 0.3, 'crash_p')                # la congère
for k in range(8): play('celpizz', ['E3', 'G3', 'B3', 'E4', 'D4', 'B3', 'G3', 'A3'][k], S2 + 3.6 + k * 0.32, 0.25, vel=0.24)
for k in range(10): snare(S2 + 5.6 + k * 0.09, min(4, 1 + k // 3), 0.09 + 0.008 * k)

title_hit(13.35, 'E4', 'min')

S4 = 18.0; B = 0.46
piano_comp(S4 + 0.2, 5, B, [triad('E3', 'min'), triad('C3', inv=1), triad('A3', 'min'), triad('B3')], vel=0.12, pattern='arp')
pizz_bass(S4 + 0.2, 20, B, ['E2', 'C2', 'A1', 'B1'], vel=0.34)
theme('flute', S4 + 0.2 + 4 * B, B, 'E5', 'min', vel=0.2, n=12)
for k, t0 in enumerate([0.6, 2.4, 4.2, 6.0, 7.8]): play('glock', ['E6', 'G6', 'B6', 'E7', 'G7'][k], S4 + t0, 1.2, vel=0.1)

S5 = 28.0; B5 = 0.5
for k, (ns, b) in enumerate([(['C3', 'G3', 'C4', 'E4'], 'C2'), (['G2', 'D3', 'G3', 'B3'], 'G1'), (['A2', 'E3', 'A3', 'C4'], 'A1'), (['B2', 'F#3', 'B3', 'D#4'], 'B1')]):
    t0 = S5 + 0.2 + k * 1.9
    for j, n_ in enumerate(ns): play('piano', n_, t0 + j * 0.14, 1.8, vel=0.2, rel=0.8)
    play('bass', b, t0, 1.85, vel=0.16, att=0.4, rel=0.5); strings([ns[0], ns[2]], t0, 1.85, vel=0.08, att=0.5, rel=0.4)
theme('flute', S5 + 1.0, B5, 'E5', 'min', vel=0.18, n=10, legato=0.85)

S6 = 36.0; H6 = S6 + 5.2; B6 = 0.4
pizz_bass(S6, 13, B6, ['E2', 'B1', 'E2', 'C2'], vel=0.4)
for k in range(26): play('celpizz', ['E3', 'B3', 'G3', 'B3'][k % 4], S6 + k * B6 / 2, 0.18, vel=0.2)
theme('horn', S6 + 0.2, B6, 'E3', 'min', vel=0.3, n=12)
snare_pattern(S6, 3, B6, v=1, g=0.11, pattern='polka')
for k in range(8): snare(H6 - 0.45 + k * 0.055, 3, 0.1)
finale(H6, 'E4')

finish('/home/claude/films/ep15/music.wav')
