# Épisode 18 · musique : ut mineur, la nuit de Noël. Le fort sous l'aurore (trémolos, cloches lointaines au glockenspiel),
# le Golem (pas lourds, cuivres graves, le cœur qui bat), le titre, les règles, Mamie au feu de la veillée (tendre),
# le combat, puis « À toi de jouer » en ut majeur.
import sys; sys.path.insert(0, '/home/claude/films')
from score import *
DUR = 46.5; init(DUR)

strings(['C2', 'G2', 'Eb3'], 0.1, 6.4, vel=0.12, att=2.0, rel=0.8, trem=True)
play('bass', 'C2', 0.2, 6.2, vel=0.16, att=1.5, rel=0.8)
for k in range(8): play('glock', ['G6', 'C7', 'Eb7', 'G6', 'C7', 'D7', 'Eb7', 'C7'][k], 1.2 + k * 0.6, 1.2, vel=0.06)   # des cloches au loin
play('horn', 'C3', 3.2, 2.8, vel=0.2, att=0.6, rel=0.6); play('horn', 'G3', 3.2, 2.8, vel=0.17, att=0.6, rel=0.6)

S2 = 6.5
for t0 in (0.9, 3.4): bdrum(S2 + t0, 3, 0.36); timp(S2 + t0, 4, 0.3, drum=1); noise(S2 + t0, 0.4, 0.05, 60, 500, 0.0, lambda u: np.exp(-u * 9))
for k in range(13): timp(S2 + 0.3 + k * 0.48, 2, 0.08 + 0.01 * (k % 2 == 0), drum=3)                                      # le cœur qui bat
play('tuba', 'C2', S2 + 0.9, 2.4, vel=0.32, att=0.1, rel=0.4); play('tuba', 'Ab1' if midi('Ab1') >= 34 else 'Ab2', S2 + 3.4, 2.4, vel=0.32, att=0.1, rel=0.4)
for k, (a, b_) in enumerate([('C3', 'G3'), ('Ab2', 'Eb3'), ('G2', 'D3')]): play('horn', a, S2 + 0.9 + k * 1.7, 1.5, vel=0.3 + 0.05 * k, att=0.1, rel=0.3); play('horn', b_, S2 + 0.9 + k * 1.7, 1.5, vel=0.26 + 0.05 * k, att=0.1, rel=0.3)
strings(['C2', 'G2', 'Eb3', 'C4'], S2, 3.2, vel=0.2, att=0.3, rel=0.3, trem=True); strings(['Ab1', 'Eb2', 'C3', 'Ab3'], S2 + 3.2, 3.1, vel=0.22, att=0.2, rel=0.3, trem=True)
for k in range(10): snare(S2 + 5.5 + k * 0.09, min(4, 1 + k // 3), 0.1 + 0.01 * k)

title_hit(13.35, 'C4', 'min')

S4 = 18.0; B4 = 0.42
pizz_bass(S4 + 0.2, 22, B4, ['C2', 'Ab1', 'F1', 'G1'], vel=0.36, pattern=(0, 0, 7, 0))
theme('horn', S4 + 0.2 + 4 * B4, B4, 'C4', 'min', vel=0.28, n=12)
strings(['C3', 'Eb3', 'G3'], S4 + 0.2, 4.6, vel=0.08, att=0.5, rel=0.3, trem=True); strings(['Ab2', 'C3', 'F3'], S4 + 4.8, 2.4, vel=0.08, att=0.3, rel=0.3, trem=True); strings(['G2', 'B2', 'D3'], S4 + 7.2, 2.6, vel=0.09, att=0.3, rel=0.4, trem=True)
snare_pattern(S4 + 0.2, 5, B4, v=0, g=0.1, pattern='march')
for k, t0 in enumerate([0.6, 2.9, 5.2, 7.0]): play('glock', ['C7', 'Eb7', 'G7', 'C7'][k], S4 + t0, 1.0, vel=0.09)

S5 = 28.0; B5 = 0.56                                                    # au feu de la veillée, tendre
for k, (ns, b) in enumerate([(['Ab2', 'Eb3', 'Ab3', 'C4'], 'Ab1'), (['Eb3', 'Bb3', 'Eb4', 'G4'], 'Eb2'), (['F3', 'C4', 'F4', 'Ab4'], 'F2'), (['G3', 'D4', 'G4', 'B4'], 'G2')]):
    t0 = S5 + 0.2 + k * 1.9
    for j, n_ in enumerate(ns): play('piano', n_, t0 + j * 0.14, 1.8, vel=0.2, rel=0.8)
    play('bass', b if midi(b) >= 28 else midi(b) + 12, t0, 1.85, vel=0.14, att=0.4, rel=0.5); strings([ns[0], ns[2]], t0, 1.85, vel=0.07, att=0.5, rel=0.4)
theme('flute', S5 + 1.0, B5, 'C5', 'min', vel=0.18, n=10, legato=0.85)
for k in range(30): noise(S5 + rng.uniform(0, 7.6), 0.03, 0.03 * rng.uniform(0.3, 1), 1500, 7000, rng.uniform(-0.6, 0.6), lambda u: np.exp(-u * 12))

S6 = 36.0; H6 = S6 + 5.2; B6 = 0.36
for k in range(28): play('celpizz', ['C3', 'C3', 'Eb3', 'G3'][k % 4], S6 + k * B6 / 2, 0.14, vel=0.22)
pizz_bass(S6, 14, B6, ['C2', 'G1', 'C2', 'Ab1'], vel=0.42)
theme('horn', S6 + 0.2, B6, 'C4', 'min', vel=0.32, n=12)
snare_pattern(S6, 3, B6, v=1, g=0.12, pattern='march')
for k in range(8): snare(H6 - 0.45 + k * 0.055, 3, 0.1)
finale(H6, 'C4')

finish('/home/claude/films/ep18/music.wav')
