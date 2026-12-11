# Épisode 16 · musique : ré mineur, la course. Le fort sous l'aurore (trémolos, cors en quintes), la route qui s'allume
# (descente de glockenspiel), le vent et la pente (ostinato rapide), le titre, une marche pressée pour les règles,
# Mamie qui dit « doucement » (piano, flûte), la course, puis « À toi de jouer » en ré majeur.
import sys; sys.path.insert(0, '/home/claude/films')
from score import *
DUR = 46.5; init(DUR)

strings(['D2', 'A2', 'F3'], 0.1, 6.4, vel=0.12, att=1.6, rel=0.8, trem=True)
play('bass', 'D1' if midi('D1') >= 28 else 'D2', 0.2, 6.2, vel=0.16, att=1.2, rel=0.8)
play('horn', 'D3', 0.8, 2.4, vel=0.2, att=0.5, rel=0.5); play('horn', 'A3', 0.8, 2.4, vel=0.18, att=0.5, rel=0.5)
for k in range(12): play('glock', midi('A7') - [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19][k], 1.0 + k * 0.21, 0.9, vel=0.06)   # la route s'allume en descendant
for k in range(12): snare(3.4 + k * 0.25, min(3, k // 3), 0.08 + 0.006 * k)
play('horn', 'F3', 3.8, 2.0, vel=0.24, att=0.2, rel=0.4); play('horn', 'C4', 3.8, 2.0, vel=0.2, att=0.2, rel=0.4)

S2 = 6.5; B = 0.2
for k in range(31): play('celpizz', ['D3', 'D3', 'F3', 'A3', 'D4', 'A3', 'F3', 'E3'][k % 8], S2 + k * B, 0.15, vel=0.22 + 0.04 * (k % 4 == 0))
for k in range(8): play('cbpizz', 'D2' if k % 2 == 0 else 'A1', S2 + k * 4 * B, 0.3, vel=0.36)
for t0 in (0.3, 2.0, 3.6): noise(S2 + t0, 1.6, 0.03, 300, 4000, rng.uniform(-0.6, 0.6), lambda u: np.sin(np.pi * u) ** 2)
for k, t0 in enumerate((1.0, 2.6, 4.2)): timp(S2 + t0, 3, 0.2, drum=2); play('horn', ['D3', 'F3', 'A3'][k], S2 + t0, 1.2, vel=0.24, att=0.05, rel=0.3)
for k in range(10): snare(S2 + 5.5 + k * 0.09, min(4, 1 + k // 3), 0.1 + 0.01 * k)

title_hit(13.35, 'D4', 'min')

S4 = 18.0; B4 = 0.36
pizz_bass(S4 + 0.2, 26, B4, ['D2', 'Bb1', 'G1', 'A1'], vel=0.36, pattern=(0, 0, 7, 0))
for k in range(52): play('celpizz', ['D3', 'F3', 'A3', 'F3'][k % 4], S4 + 0.2 + k * B4 / 2, 0.14, vel=0.18)
theme('horn', S4 + 0.2 + 4 * B4, B4 * 1.25, 'D4', 'min', vel=0.28, n=12)
snare_pattern(S4 + 0.2, 6, B4, v=0, g=0.1, pattern='march')
for k, t0 in enumerate([0.6, 2.9, 5.2, 7.0]): play('glock', ['D7', 'F7', 'A7', 'D7'][k], S4 + t0, 1.0, vel=0.09)

S5 = 28.0; B5 = 0.55
piano_comp(S5 + 0.3, 4, B5, [triad('D3', 'min'), triad('Bb2'), triad('G3', 'min'), triad('A3')], vel=0.12, pattern='arp')
theme('flute', S5 + 1.2, B5, 'D5', 'min', vel=0.18, n=8, legato=0.9)
play('bass', 'D2', S5 + 0.3, 7.4, vel=0.12, att=1.0, rel=0.6)

S6 = 36.0; H6 = S6 + 5.2; B6 = 0.2
for k in range(26): play('celpizz', ['D3', 'D3', 'F3', 'A3'][k % 4], S6 + k * B6, 0.14, vel=0.22)
pizz_bass(S6, 13, 0.4, ['D2', 'A1', 'D2', 'Bb1'], vel=0.42)
theme('horn', S6 + 0.2, 0.4, 'D4', 'min', vel=0.32, n=12)
snare_pattern(S6, 3, 0.4, v=1, g=0.12, pattern='march')
for k in range(8): snare(H6 - 0.45 + k * 0.055, 3, 0.1)
finale(H6, 'D4')

finish('/home/claude/films/ep16/music.wav')
