// Le chœur du réveillon : les partitions (toutes originales, composées pour le site).
// Une note de partition = [temps, hauteur MIDI, durée en temps]. Les accords sont donnés mesure par mesure.
// Édition 1 (3 décembre, la répétition) : trois chants courts, dans l'ordre du jour.
// Édition 2 (23 décembre) : « L'air de Papi », le thème des films (valse en ré majeur).

export const CHORDS = {
    C: [48, 52, 55, 60], Dm: [50, 53, 57, 62], Em: [52, 55, 59, 64], F: [41, 45, 48, 53], G: [43, 47, 50, 55], G7: [43, 47, 50, 53],
    Am: [45, 48, 52, 57], D: [50, 54, 57, 62], D7: [50, 54, 57, 60], Bm: [47, 50, 54, 59], A: [45, 49, 52, 57], A7: [45, 49, 52, 55],
    Em7: [52, 55, 59, 62], 'D/F#': [42, 50, 54, 57]
};

const FLOCONS = {
    id: 'flocons', title: 'Les premiers flocons', bpm: 96, bpb: 4,
    melody: [
        [0, 71, 1], [1, 74, 1], [2, 74, 1], [3, 71, 1], [4, 72, 1], [5, 76, 1], [6, 74, 2],
        [8, 71, 1], [9, 69, 1], [10, 67, 1], [11, 69, 1], [12, 71, 3],
        [16, 71, 1], [17, 74, 1], [18, 74, 1], [19, 71, 1], [20, 72, 1], [21, 76, 1], [22, 79, 2],
        [24, 78, 1], [25, 76, 1], [26, 74, 1], [27, 72, 1], [28, 71, 1], [29, 69, 1], [30, 67, 2],
        [32, 76, 1.5], [33.5, 74, 0.5], [34, 72, 1], [35, 71, 1], [36, 72, 1.5], [37.5, 71, 0.5], [38, 69, 2],
        [40, 74, 1.5], [41.5, 72, 0.5], [42, 71, 1], [43, 69, 1], [44, 71, 1], [45, 69, 1], [46, 74, 2],
        [48, 71, 1], [49, 74, 1], [50, 74, 1], [51, 71, 1], [52, 72, 1], [53, 76, 1], [54, 74, 2],
        [56, 71, 1], [57, 69, 1], [58, 67, 1], [59, 69, 1], [60, 67, 4]
    ],
    harm: ['G', 'C', 'G', 'G', 'G', 'C', 'D7', 'G', 'C', 'Am', 'D7', 'G', 'G', 'C', 'D7', 'G']
};

const LANTERNES = {
    id: 'lanternes', title: 'La marche des lanternes', bpm: 112, bpb: 4,
    // appel des altos, réponse des sopranos, puis tout le monde
    melody: [
        [4, 69, 1], [5, 71, 1], [6, 74, 2], [12, 73, 1], [13, 71, 1], [14, 69, 2],
        [20, 76, 1], [21, 74, 1], [22, 73, 1], [23, 71, 1], [28, 66, 1], [29, 69, 1], [30, 74, 2],
        [32, 78, 2], [34, 76, 2], [36, 74, 1], [37, 73, 1], [38, 71, 2], [40, 69, 1], [41, 73, 1], [42, 76, 2], [44, 74, 4]
    ],
    alto: [
        [0, 62, 1], [1, 66, 1], [2, 69, 2], [8, 67, 1], [9, 66, 1], [10, 64, 2],
        [16, 62, 1], [17, 66, 1], [18, 69, 1], [19, 71, 1], [24, 67, 1], [25, 71, 1], [26, 69, 1], [27, 67, 1],
        [32, 74, 2], [34, 73, 2], [38, 67, 2], [42, 73, 2], [44, 66, 4]
    ],
    harm: ['D', 'D', 'Em', 'A', 'D', 'A', 'G', 'D', 'D', 'Bm', 'A', 'D'],
    march: true
};

const TRAINEAU = {
    id: 'traineau', title: 'Le petit traîneau', bpm: 120, bpb: 3,
    melody: [
        [0, 72, 1], [1, 76, 1], [2, 79, 1], [3, 77, 2], [5, 76, 1], [6, 74, 1], [7, 72, 1], [8, 71, 1], [9, 72, 3],
        [12, 74, 1], [13, 77, 1], [14, 81, 1], [15, 79, 2], [17, 77, 1], [18, 76, 1], [19, 74, 1], [20, 72, 1], [21, 74, 3],
        [24, 76, 1], [25, 77, 1], [26, 79, 1], [27, 81, 2], [29, 79, 1], [30, 77, 1], [31, 76, 1], [32, 74, 1], [33, 72, 1], [34, 74, 1], [35, 76, 1],
        [36, 79, 1.5], [37.5, 77, 0.5], [38, 76, 1], [39, 74, 2], [41, 71, 1], [42, 74, 1], [43, 71, 1], [44, 74, 1], [45, 72, 3]
    ],
    harm: ['C', 'F', 'G', 'C', 'Dm', 'G7', 'C', 'G', 'C', 'F', 'Dm', 'C', 'C', 'G', 'G7', 'C'],
    waltz: true
};

// le thème des films (voir tools/film/crayon/music.js) : phrase A puis phrase B, valse à 3/4
const THEME_A = [
    [0, 78, 1.5], [1.5, 79, 0.5], [2, 81, 1], [3, 74, 2], [5, 78, 1], [6, 76, 1], [7, 74, 1], [8, 71, 1], [9, 69, 3],
    [12, 71, 1.5], [13.5, 73, 0.5], [14, 74, 1], [15, 79, 2], [17, 78, 1], [18, 76, 1], [19, 69, 1], [20, 73, 1], [21, 74, 3]
];
const HARM_A = ['D', 'Bm', 'Em7', 'A', 'G', 'D/F#', 'A7', 'D'];
const THEME_B = [
    [0, 83, 1.5], [1.5, 81, 0.5], [2, 79, 1], [3, 78, 2], [5, 74, 1], [6, 76, 1.5], [7.5, 78, 0.5], [8, 79, 1], [9, 81, 3],
    [12, 83, 1], [13, 81, 1], [14, 79, 1], [15, 78, 1], [16, 76, 1], [17, 74, 1], [18, 79, 1], [19, 76, 1], [20, 73, 1], [21, 76, 3]
];
const HARM_B = ['G', 'D', 'Em', 'A', 'Em', 'Bm', 'A7', 'A'];

const shift = (notes, by) => notes.map(([t, m, d]) => [t + by, m, d]);
export const PAPI = {
    id: 'papi', title: 'L’air de Papi', bpm: 84, bpb: 3, intro: 2,
    melody: [...THEME_A, ...shift(THEME_B, 24), ...shift(THEME_A, 48), ...shift(THEME_A, 72)],
    harm: [...HARM_A, ...HARM_B, ...HARM_A, ...HARM_A, 'D', 'D'],
    waltz: true,
    // la dernière reprise : tout le chœur
    full: 72
};

export const EDITION1 = [FLOCONS, LANTERNES, TRAINEAU];

// la tierce (ou la quarte) en dessous, prise dans l'accord : la voix d'alto
function under(midi, chord) {
    const tones = CHORDS[chord] || CHORDS.C;
    for (let d = 3; d <= 6; d++) {
        const m = midi - d;
        if (tones.some((t) => (t - m) % 12 === 0)) return m;
    }
    return midi - 4;
}
const chordAt = (song, beat) => song.harm[Math.min(song.harm.length - 1, Math.floor(beat / song.bpb))];

// Partition jouable : notes à frapper (couloir 0 sopranos, 1 altos, 2 basses) + accompagnement
// level : 1 (répétition) ou 2 (final). rng : variations du jour (qui chante quoi).
export function buildChart(song, rng, level, t0 = 0) {
    const spb = 60 / song.bpm;
    const off = (song.intro || 1) * song.bpb;
    const notes = [];
    const at = (beat) => t0 + (beat + off) * spb;
    song.melody.forEach(([b, m, d]) => notes.push({ t: at(b), lane: 0, midi: m, dur: d * spb }));
    if (song.alto) song.alto.forEach(([b, m, d]) => notes.push({ t: at(b), lane: 1, midi: m, dur: d * spb }));
    // altos en tierce sur les notes longues (plus souvent au final et dans la dernière reprise)
    song.melody.forEach(([b, m, d]) => {
        if (song.alto) return;
        const p = level === 2 ? (song.full != null && b >= song.full ? 0.9 : 0.45) : 0.3;
        if (d >= 1.5 && rng.chance(p)) notes.push({ t: at(b), lane: 1, midi: under(m, chordAt(song, b)), dur: d * spb });
    });
    // basses : la fondamentale au premier temps (une mesure sur deux au début, toutes ensuite)
    const bars = song.harm.length;
    for (let bar = 0; bar < bars; bar++) {
        const b = bar * song.bpb;
        if (b > (song.melody[song.melody.length - 1][0] + 2)) break;
        const every = level === 2 && song.full != null && b >= song.full ? 1 : bar % 2 === 0 || rng.chance(level === 2 ? 0.5 : 0.25) ? 1 : 0;
        if (!every) continue;
        let root = (CHORDS[song.harm[bar]] || CHORDS.C)[0];
        while (root < 40) root += 12;
        while (root > 55) root -= 12;
        notes.push({ t: at(b), lane: 2, midi: root, dur: song.bpb * spb * 0.85 });
        if (song.march && level >= 1 && rng.chance(0.5)) notes.push({ t: at(b + 2), lane: 2, midi: root + 7 > 55 ? root - 5 : root + 7, dur: 1.5 * spb });
    }
    notes.sort((a, b) => a.t - b.t || a.lane - b.lane);
    // jamais deux notes trop serrées dans le même couloir
    const last = [-9, -9, -9];
    const play = notes.filter((n) => {
        if (n.t - last[n.lane] < 0.16) return false;
        last[n.lane] = n.t;
        return true;
    });
    // accompagnement : basse au premier temps, accord égrené sur les autres (valse : poum-tchac-tchac)
    const acc = [];
    const end = (song.harm.length) * song.bpb;
    for (let b = -off; b < end; b++) {
        const bar = Math.floor(b / song.bpb);
        const chord = CHORDS[song.harm[Math.max(0, Math.min(song.harm.length - 1, bar))]] || CHORDS.C;
        const inBar = ((b % song.bpb) + song.bpb) % song.bpb;
        if (inBar === 0) acc.push({ t: at(b), kind: 'bass', midi: chord[0] - 12 < 28 ? chord[0] : chord[0] - 12 });
        else acc.push({ t: at(b), kind: 'chord', midis: chord.slice(1, 4).map((m) => m + 12) });
    }
    const duration = at(end) + 1.2 - t0;
    return { song, notes: play, acc, duration };
}
