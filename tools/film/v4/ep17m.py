# Épisode 17 · musique : la majeur, la marche des petits. Une lueur bleue sous le fort (trémolos, glockenspiel),
# les petits qui entrent à la file dans la grotte (pizz staccato, flûte, petits pas de caisse claire), le titre,
# les règles, Mamie, le jeu et « À toi de jouer ».
import sys; sys.path.insert(0, '/home/claude/films')
from score import *
DUR = 46.5; init(DUR)

strings(['A2', 'E3', 'C4'], 0.1, 6.4, vel=0.1, att=2.0, rel=0.8, trem=True)
play('bass', 'A1', 0.2, 6.2, vel=0.14, att=1.5, rel=0.8)
for k in range(6): play('glock', ['E7', 'C7', 'A6', 'E7', 'B6', 'A6'][k], 1.4 + k * 0.7, 1.4, vel=0.06 + 0.01 * (k == 3))
play('vlntrem', 'E5', 2.0, 4.4, vel=0.05, att=1.5, rel=0.8)
play('flute', 'A5', 3.6, 1.6, vel=0.14, att=0.4, rel=0.5); play('flute', 'G#5', 5.0, 1.2, vel=0.12, att=0.2, rel=0.5)

S2 = 6.5; B = 0.34                                                    # la marche des petits
for k in range(18):
    play('celpizz', ['A3', 'C#4', 'E4', 'C#4'][k % 4], S2 + k * B, 0.2, vel=0.24)
    if k % 2 == 0: play('cbpizz', 'A1' if k % 4 == 0 else 'E2', S2 + k * B, 0.25, vel=0.32)
    snare(S2 + k * B + B / 2, 0, 0.07)
theme('flute', S2 + 0.68, B, 'A5', 'maj', vel=0.2, n=12, legato=0.55)
for k in range(10): snare(S2 + 5.5 + k * 0.09, min(4, 1 + k // 3), 0.1 + 0.01 * k)

title_hit(13.35, 'A3', 'maj')

S4 = 18.0; B4 = 0.42
pizz_bass(S4 + 0.2, 22, B4, ['A1', 'D2', 'E2', 'A1'], vel=0.36)
piano_comp(S4 + 0.2 + 4 * B4, 4, B4, [triad('A3'), triad('D3', inv=1), triad('E3', inv=1), triad('A3')], vel=0.14)
theme('violin', S4 + 0.2 + 4 * B4, B4, 'A4', 'maj', vel=0.18, n=12)
snare_pattern(S4 + 0.2, 5, B4, v=0, g=0.09, pattern='polka')
for k, t0 in enumerate([0.6, 2.9, 5.2, 7.4]): play('glock', ['A6', 'C#7', 'E7', 'A7'][k], S4 + t0, 1.2, vel=0.1)

S5 = 28.0; B5 = 0.46
piano_comp(S5 + 0.3, 4, B5, [triad('A3'), triad('F#3', 'min'), triad('D3', inv=1), triad('E3', inv=1)], vel=0.13, pattern='arp')
pizz_bass(S5 + 0.3, 16, B5, ['A1', 'F#1', 'D2', 'E2'], vel=0.3, pattern=(0, 7, 12, 7))
theme('flute', S5 + 1.0, B5, 'A5', 'maj', vel=0.2, n=12, legato=0.7)

S6 = 36.0; H6 = S6 + 5.2; B6 = 0.38
pizz_bass(S6, 13, B6, ['A1', 'E2', 'A1', 'D2'], vel=0.42)
theme('horn', S6 + 0.2, B6, 'A3', 'maj', vel=0.3, n=12)
snare_pattern(S6, 3, B6, v=1, g=0.11, pattern='polka')
for k in range(8): snare(H6 - 0.45 + k * 0.055, 3, 0.1)
finale(H6, 'A3')

finish('/home/claude/films/ep17/music.wav')
