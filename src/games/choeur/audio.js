// Le chœur du réveillon : le son, synthétisé en direct (Web Audio), rien d'enregistré.
// Voix : deux dents de scie légèrement désaccordées passées dans deux filtres de « voyelle » (formants),
// avec un vibrato qui arrive après l'attaque. Accompagnement : boîte à musique et basse pincée.
// L'horloge de la partie est celle du son (ctx.currentTime) : notes affichées et son restent synchrones.

const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);
// formants des voyelles (Hz) : sopranos « a », altos « o », basses « ou »
const VOWELS = [[800, 1150], [500, 850], [380, 760]];

export function createAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    let ctx;
    try {
        ctx = new AC();
    } catch {
        return null;
    }
    const master = ctx.createGain();
    master.gain.value = 0.7;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    // une petite réverbération (impulsion générée)
    const verb = ctx.createConvolver();
    {
        const len = Math.floor(ctx.sampleRate * 1.6);
        const buf = ctx.createBuffer(2, len, ctx.sampleRate);
        for (let c = 0; c < 2; c++) {
            const d = buf.getChannelData(c);
            for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
        }
        verb.buffer = buf;
    }
    const wet = ctx.createGain();
    wet.gain.value = 0.25;
    verb.connect(wet).connect(master);
    const send = (node) => {
        node.connect(master);
        node.connect(verb);
    };

    function voice(midi, when, dur, lane, vel = 1) {
        const t = Math.max(ctx.currentTime, when);
        const g = ctx.createGain();
        const out = ctx.createGain();
        out.gain.value = 0;
        const [f1, f2] = VOWELS[lane] || VOWELS[0];
        const b1 = ctx.createBiquadFilter();
        b1.type = 'bandpass';
        b1.frequency.value = f1;
        b1.Q.value = 6;
        const b2 = ctx.createBiquadFilter();
        b2.type = 'bandpass';
        b2.frequency.value = f2;
        b2.Q.value = 8;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 3200;
        g.connect(b1);
        g.connect(b2);
        g.connect(lp);
        const mix = ctx.createGain();
        b1.connect(mix);
        b2.connect(mix);
        const lpg = ctx.createGain();
        lpg.gain.value = 0.18;
        lp.connect(lpg).connect(mix);
        mix.connect(out);
        send(out);
        const oscs = [-7, 7].map((cents) => {
            const o = ctx.createOscillator();
            o.type = 'sawtooth';
            o.frequency.value = freq(midi);
            o.detune.value = cents;
            o.connect(g);
            return o;
        });
        const vib = ctx.createOscillator();
        vib.frequency.value = 5.4;
        const vibG = ctx.createGain();
        vibG.gain.setValueAtTime(0, t);
        vibG.gain.linearRampToValueAtTime(9, t + 0.25);
        vib.connect(vibG);
        oscs.forEach((o) => vibG.connect(o.detune));
        g.gain.value = 0.22;
        const peak = 0.55 * vel * (lane === 2 ? 1.25 : 1);
        const end = t + Math.max(0.18, dur);
        out.gain.setValueAtTime(0, t);
        out.gain.linearRampToValueAtTime(peak, t + 0.05);
        out.gain.setValueAtTime(peak, end);
        out.gain.exponentialRampToValueAtTime(0.0008, end + 0.3);
        [...oscs, vib].forEach((o) => {
            o.start(t);
            o.stop(end + 0.35);
        });
    }

    function pluck(midi, when, vol = 0.25, decay = 0.9) {
        const t = Math.max(ctx.currentTime, when);
        const g = ctx.createGain();
        send(g);
        [1, 2.01, 3.98].forEach((h, i) => {
            const o = ctx.createOscillator();
            o.type = 'sine';
            o.frequency.value = freq(midi) * h;
            const og = ctx.createGain();
            og.gain.setValueAtTime(vol / (1 + i * 2.5), t);
            og.gain.exponentialRampToValueAtTime(0.0005, t + decay / (1 + i));
            o.connect(og).connect(g);
            o.start(t);
            o.stop(t + decay + 0.05);
        });
    }
    function bass(midi, when) {
        const t = Math.max(ctx.currentTime, when);
        const o = ctx.createOscillator();
        o.type = 'triangle';
        o.frequency.value = freq(midi);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.32, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
        o.connect(g);
        send(g);
        o.start(t);
        o.stop(t + 0.75);
    }

    return {
        ctx,
        now: () => ctx.currentTime,
        resume: () => (ctx.state === 'suspended' ? ctx.resume() : Promise.resolve()),
        suspend: () => (ctx.state === 'running' ? ctx.suspend() : Promise.resolve()),
        setMuted: (m) => {
            master.gain.value = m ? 0 : 0.7;
        },
        voice,
        acc(ev) {
            if (ev.kind === 'bass') bass(ev.midi, ev.t);
            else ev.midis.forEach((m, i) => pluck(m, ev.t + i * 0.012, 0.11));
        },
        chime: (when) => [84, 88, 91].forEach((m, i) => pluck(m, when + i * 0.07, 0.12, 1.2)),
        close: () => {
            try {
                ctx.close();
            } catch {
                /* déjà fermé */
            }
        }
    };
}
