# Épisode 10 · musique : ré majeur, espiègle. Trois éclats qui tintent en tombant, les grincheux en pizzicato
# qui rôdent, le titre, une polka légère sur le thème des films pour les règles, la flûte de Flocon, le jeu et « À toi de jouer ».
import sys; sys.path.insert(0, '/home/claude/films')
from score import *
DUR = 46.5; init(DUR)

# 0 → 6,5 : le crépuscule, trois éclats tombent (chutes à 1,0 / 1,9 / 2,8 s, arrivées 0,8 s plus tard)
strings(['D3', 'A3', 'F#4', 'A4'], 0.1, 6.4, vel=0.1, att=2.0, rel=0.8)
play('bass', 'D2', 0.2, 6.2, vel=0.16, att=1.5, rel=0.8)
for k, t0 in enumerate([1.0, 1.9, 2.8]):
    for j in range(5): play('glock', midi('A6') + [0, 2, 4, 7, 9][j] - 2 * k + 7 - j * 2, t0 + j * 0.13, 0.9, vel=0.05 + 0.012 * j)   # la chute qui descend
    t1 = t0 + 0.8; play('glock', ['D7', 'F#7', 'A7'][k], t1, 2.2, vel=0.13); play('piano', ['D5', 'F#5', 'A5'][k], t1, 1.6, vel=0.2)
    timp(t1, 3, 0.12, drum=3); noise(t1, 0.5, 0.025, 2000, 9000, 0.2, lambda u: np.exp(-u * 8))
play('flute', 'A5', 4.4, 1.6, vel=0.16, att=0.3, rel=0.5); play('flute', 'F#5', 5.2, 1.2, vel=0.14, att=0.2, rel=0.5)

# 6,5 → 13 : les grincheux rôdent (pizz qui se faufile, petits pas de caisse claire)
S2 = 6.5; B2 = 0.36
CREEP = ['D3', 'E3', 'F3', 'F#3', 'G3', 'G#3', 'A3', 'Bb3', 'A3', 'F3', 'D3', 'C#3']
for k in range(18):
    play('celpizz', CREEP[k % 12], S2 + 0.2 + k * B2, 0.3, vel=0.36 if k % 2 == 0 else 0.26)
    if k % 2 == 1: play('cbpizz', 'D2' if k % 4 == 1 else 'A1', S2 + 0.2 + k * B2, 0.3, vel=0.34)
for k in range(9): snare(S2 + 0.2 + k * 2 * B2 + B2, 0, 0.1)
for t0, n_ in ((S2 + 1.1, 'Bb4'), (S2 + 2.9, 'B4'), (S2 + 4.7, 'C5')):       # chaque grincheux qui surgit
    play('violin', n_, t0, 0.18, vel=0.2, att=0.01, rel=0.1); play('violin', midi(n_) + 6, t0 + 0.05, 0.16, vel=0.16, att=0.01, rel=0.1)
strings(['D2', 'A2'], S2, 6.3, vel=0.12, att=1.0, rel=0.5, trem=True)
for k in range(5): play('glock', 'G#6' if k % 2 else 'A6', S2 + 0.9 + k * 1.2, 0.5, vel=0.05)
for k in range(10): snare(S2 + 5.4 + k * 0.09, min(4, 1 + k // 3), 0.1 + 0.01 * k)     # le roulement vers le titre

# 13 → 18 : le titre
title_hit(13.35, 'D4', 'maj')

# 18 → 28 : les règles : polka légère sur le thème (ré majeur)
S4 = 18.0; B = 0.42
pizz_bass(S4 + 0.2, 22, B, ['D2', 'D2', 'G2', 'A2', 'D2', 'G2', 'A2', 'D2'], vel=0.4, pattern=(0, 7))
piano_comp(S4 + 0.2 + 4 * B, 4, B, [triad('D4'), triad('G3', inv=1), triad('A3', inv=1), triad('D4')], vel=0.16)
theme('horn', S4 + 0.2 + 4 * B, B, 'D4', 'maj', vel=0.3, n=12)
theme('violin', S4 + 0.2 + 4 * B + 12 * B, B / 2, 'D5', 'maj', vel=0.16, n=8, legato=0.6)
snare_pattern(S4 + 0.2, 5, B, v=0, g=0.12, pattern='polka')
for k, t0 in enumerate([2.0, 2.8, 4.6, 7.0]): play('glock', ['D7', 'E7', 'F#7', 'A7'][k], S4 + t0, 1.2, vel=0.1)      # chaque grincheux de la légende
for k, t0 in enumerate([0.3, 2.8, 5.2, 7.4]): noise(S4 + t0, 0.4, 0.02, 1500, 8000, 0.0, lambda u: np.exp(-u * 10))     # les jardins qui défilent

# 28 → 36 : Flocon et son pétard (flûte, pizz, et la mèche qui crépite)
S5 = 28.0; B5 = 0.44
pizz_bass(S5 + 0.3, 16, B5, ['D2', 'B1', 'G1', 'A1'], vel=0.32, pattern=(0, 7, 12, 7))
piano_comp(S5 + 0.3, 4, B5, [triad('D4'), triad('B3', 'min'), triad('G3', inv=1), triad('A3', inv=1)], vel=0.13, pattern='arp')
theme('flute', S5 + 0.9, B5, 'D5', 'maj', vel=0.26, n=12, legato=0.8)
for k in range(30): noise(S5 + 1.0 + rng.uniform(0, 6.5), 0.02, 0.025 * rng.uniform(0.3, 1), 3000, 9000, 0.3, lambda u: np.exp(-u * 14))
strings(['D3', 'A3', 'F#4'], S5 + 0.2, 7.6, vel=0.08, att=1.2, rel=0.6)

# 36 → 46,5 : le jeu, puis « À toi de jouer » (ré majeur)
S6 = 36.0; H6 = S6 + 5.2; B6 = 0.4
pizz_bass(S6, 12, B6, ['D2', 'A1', 'D2', 'G2'], vel=0.44, pattern=(0, 7))
theme('horn', S6 + 0.2, B6, 'D4', 'maj', vel=0.34, n=11)
snare_pattern(S6, 3, B6, v=1, g=0.13, pattern='polka')
strings(['D3', 'A3', 'F#4'], S6, 5.0, vel=0.1, att=0.4, rel=0.3)
for k in range(8): snare(H6 - 0.45 + k * 0.055, 3, 0.1)
finale(H6, 'D4')

finish(FILMS_MUSIC := '/home/claude/films/ep10/music.wav')
