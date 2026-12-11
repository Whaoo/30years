# Épisode 11 · musique : fa majeur, l'agitation du relais colis. La Trieuse qui s'emballe (ostinato), les colis qui tombent
# et s'empilent (une note de plus à chaque colis), le titre, le thème en galop léger pour les règles, Mamie et la fusion
# (arpège de glockenspiel), le jeu et « À toi de jouer ».
import sys; sys.path.insert(0, '/home/claude/films')
from score import *
DUR = 46.5; init(DUR)

# 0 → 6,5 : la Trieuse s'emballe (ostinato de pizz qui accélère, les colis qui sifflent)
B1 = 0.3
for k in range(21):
    play('celpizz', ['F3', 'C4', 'A3', 'C4'][k % 4], 0.2 + k * B1 * (1 - 0.006 * k), 0.25, vel=0.3)
    if k % 2 == 0: play('cbpizz', 'F2', 0.2 + k * B1 * (1 - 0.006 * k), 0.25, vel=0.3)
strings(['F3', 'C4', 'A4'], 0.1, 6.4, vel=0.1, att=1.5, rel=0.6)
for t0 in np.linspace(0.4, 5.8, 14): noise(t0, 0.6, 0.02, 800, 5000, rng.uniform(-0.7, 0.7), lambda u: np.sin(np.pi * u) ** 2)
for k in range(8): snare(1.0 + k * 0.6, 0, 0.08)
play('horn', 'C4', 3.0, 1.2, vel=0.22, att=0.1, rel=0.3); play('horn', 'F4', 4.2, 1.6, vel=0.26, att=0.1, rel=0.4)

# 6,5 → 13 : les paquets s'empilent (chaque chute, une note qui monte)
S2 = 6.5
SCALE = [midi('F3') + o for o in (0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 24)]
for k, t0 in enumerate(np.linspace(0.65, 6.0, 22)):
    play('celpizz' if k % 2 else 'piano', SCALE[min(k // 2, len(SCALE) - 1)], S2 + t0, 0.3, vel=0.22 + 0.006 * k)
    bdrum(S2 + t0, 0, 0.08 + 0.004 * k)
strings(['F2', 'C3', 'A3'], S2, 6.3, vel=0.1, att=1.0, rel=0.4, trem=True)
for k in range(10): snare(S2 + 5.5 + k * 0.09, min(4, 1 + k // 3), 0.1 + 0.01 * k)

# 13 → 18 : le titre
title_hit(13.35, 'F4', 'maj')

# 18 → 28 : les règles, galop léger sur le thème
S4 = 18.0; B = 0.4
pizz_bass(S4 + 0.2, 24, B, ['F2', 'F2', 'Bb2', 'C2', 'F2', 'Bb2', 'C2', 'F2'], vel=0.38)
piano_comp(S4 + 0.2 + 4 * B, 5, B, [triad('F3', inv=1), triad('Bb3', inv=1), triad('C4'), triad('F3', inv=1)], vel=0.15)
theme('violin', S4 + 0.2 + 4 * B, B, 'F4', 'maj', vel=0.2, n=12)
theme('horn', S4 + 0.2 + 4 * B, B, 'F3', 'maj', vel=0.2, n=12)
snare_pattern(S4 + 0.2, 6, B, v=0, g=0.1, pattern='brush')
for k, t0 in enumerate([0.6, 2.9, 5.2, 7.4]): play('glock', ['F6', 'A6', 'C7', 'F7'][k], S4 + t0, 1.2, vel=0.1)

# 28 → 36 : Mamie ; deux colis bleus qui glissent, la fusion à 3,6 s
S5 = 28.0; B5 = 0.45
piano_comp(S5 + 0.3, 4, B5, [triad('F3', inv=1), triad('D3', 'min', inv=1), triad('Bb3'), triad('C4')], vel=0.13, pattern='arp')
pizz_bass(S5 + 0.3, 16, B5, ['F2', 'D2', 'Bb1', 'C2'], vel=0.3, pattern=(0, 7, 12, 7))
for k in range(5): play('celpizz', midi('C4') + k, S5 + 1.6 + k * 0.4, 0.3, vel=0.18 + 0.03 * k)      # les colis qui glissent
sparkle(S5 + 3.6, 'F4', n=7, gap=0.09, vel=0.11, octave=1)
play('flute', 'A5', S5 + 3.6, 1.0, vel=0.22, att=0.05, rel=0.4)
theme('flute', S5 + 4.6, B5 * 0.9, 'F5', 'maj', vel=0.22, n=8, legato=0.8)
strings(['F3', 'C4', 'A4'], S5 + 0.2, 7.6, vel=0.08, att=1.2, rel=0.6)

# 36 → 46,5 : le jeu, puis « À toi de jouer » (fa majeur)
S6 = 36.0; H6 = S6 + 5.2; B6 = 0.38
pizz_bass(S6, 13, B6, ['F2', 'C2', 'F2', 'Bb2'], vel=0.42)
theme('horn', S6 + 0.2, B6, 'F3', 'maj', vel=0.32, n=12)
theme('violin', S6 + 0.2, B6, 'F4', 'maj', vel=0.16, n=12)
snare_pattern(S6, 3, B6, v=1, g=0.12, pattern='polka')
for k in range(8): snare(H6 - 0.45 + k * 0.055, 3, 0.1)
finale(H6, 'F4')

finish('/home/claude/films/ep11/music.wav')
