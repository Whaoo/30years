// Cale la v2 sur les vraies voix : mesure les fichiers son, retrouve où commence chaque temps, propose (ou écrit) les durées de temps.js.
//   node voix.cjs <dossier|fichiers…> [--ecrire[=autre-temps.js]] [--avant=1.2] [--apres=1.6] [--seuil=-38] [--debuts=0,5.26,…]
// Deux cas, reconnus tout seuls : un fichier par temps (01…20 dans le nom, dans l'ordre), ou un ou plusieurs longs fichiers mis bout à bout :
// les silences sont alors répartis entre les temps d'après la longueur des textes (approximatif : tableau à relire), sauf si --debuts donne le début exact de chaque phrase.
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const FF = process.env.FF || 'C:/Users/louis/tools/ffmpeg-9.1-essentials_build/bin/ffmpeg.exe', src = path.join(__dirname, 'temps.js'), code = fs.readFileSync(src, 'utf8'), { TEMPS } = new Function(code + '; return { TEMPS };')();
const opt = (n, d) => { const a = process.argv.find((x) => x.startsWith(`--${n}=`)); return a ? +a.split('=')[1] : d; }, AVANT = opt('avant', 1.2), APRES = opt('apres', 1.6), SEUIL = opt('seuil', -38);
let F = process.argv.slice(2).filter((x) => !x.startsWith('--')); if (F.length === 1 && fs.statSync(F[0]).isDirectory()) { const d = F[0]; F = fs.readdirSync(d).filter((f) => /\.(mp3|wav|m4a|ogg)$/i.test(f)).sort((a, b) => a.localeCompare(b, 'fr', { numeric: true })).map((f) => path.join(d, f)); }
if (!F.length) { console.error('aucun fichier son'); process.exit(1); }
// les passages parlés d'un fichier, en secondes
function parle(f) { const r = spawnSync(FF, ['-hide_banner', '-i', f, '-af', `silencedetect=n=${SEUIL}dB:d=0.16`, '-f', 'null', '-'], { encoding: 'utf8' }).stderr, h = [...r.matchAll(/time=(\d+):(\d+):([\d.]+)/g)].pop(); if (!h) throw new Error(f + ' illisible'); const dur = +h[1] * 3600 + +h[2] * 60 + +h[3], S = []; let t = 0;
  for (const m of r.matchAll(/silence_(start|end): (-?[\d.]+)/g)) { if (m[1] === 'start') { if (+m[2] - t > 0.05) S.push([t, +m[2]]); t = dur; } else t = +m[2]; } if (dur - t > 0.05) S.push([t, dur]); return { dur, S }; }
const n = TEMPS.length, V = F.map((f) => ({ f, ...parle(f) })), DEB = (process.argv.find((x) => x.startsWith('--debuts=')) || '').split('=')[1]; let deb, fin, mode;
if (DEB) { mode = 'débuts donnés'; const S = []; let t = 0; for (const v of V) { v.S.forEach((s) => S.push([t + s[0], t + s[1]])); t += v.dur; } deb = DEB.split(',').map(Number); if (deb.length !== n) { console.error(`${deb.length} débuts pour ${n} temps`); process.exit(1); }
  // la page bouge un souffle avant la phrase (0,2 s au plus, pris sur le silence qui précède) ; la voix d'un temps finit au dernier passage parlé avant le suivant
  fin = deb.map((d, k) => k < n - 1 ? Math.min(deb[k + 1], Math.max(...S.filter((s) => s[0] < deb[k + 1] - 0.05).map((s) => s[1]))) : S[S.length - 1][1]); deb = deb.map((d, k) => k ? d - Math.min(0.2, (d - fin[k - 1]) / 2) : d); }
else if (V.length === n) { mode = 'un fichier par temps'; let t = 0; deb = []; fin = []; for (const v of V) { deb.push(t + v.S[0][0]); fin.push(t + v.S[v.S.length - 1][1]); t += v.dur; } }
else { mode = `${V.length} fichier(s) découpé(s) aux silences`; const S = []; let t = 0; for (const v of V) { v.S.forEach((s) => S.push([t + s[0], t + s[1]])); t += v.dur; } const m = S.length; if (m < n) { console.error(`${m} passages parlés pour ${n} temps : baisser le seuil (--seuil=-45)`); process.exit(1); }
  const poids = TEMPS.map((b) => b.texte.replace(/[^\p{L}\p{N}]/gu, '').length + 3 * (b.texte.match(/[,;:]/g) || []).length + 6 * (b.texte.match(/[.!?…]/g) || []).length), tot = poids.reduce((a, b) => a + b), tv = S[m - 1][1] - S[0][0];
  // coût d'attribuer les passages i..j-1 au temps k : écart à la durée attendue, moins le silence qui suit
  const C = (k, i, j) => { const d = S[j - 1][1] - S[i][0], a = poids[k] / tot * tv, sil = j < m ? S[j][0] - S[j - 1][1] : 1; return ((d - a) / (0.35 * a + 0.4)) ** 2 - 2.2 * Math.min(1, sil / 0.8); }, D = Array.from({ length: n + 1 }, () => Array(m + 1).fill(1e9)), P = D.map((r) => r.slice()); D[0][0] = 0;
  for (let k = 0; k < n; k++) for (let i = k; i < m; i++) if (D[k][i] < 1e9) for (let j = i + 1; j <= m - (n - k - 1); j++) { const c = D[k][i] + C(k, i, j); if (c < D[k + 1][j]) { D[k + 1][j] = c; P[k + 1][j] = i; } }
  deb = []; fin = []; let j = m; for (let k = n; k > 0; k--) { const i = P[k][j]; deb[k - 1] = S[i][0]; fin[k - 1] = S[j - 1][1]; j = i; } }
// un temps commence avec sa phrase ; le premier garde une respiration avant la voix, le dernier après ; tout tombe sur une image entière
const im = (x) => Math.round(x * 24) / 24, D2 = TEMPS.map((b, k) => im((k < n - 1 ? deb[k + 1] : fin[k] + APRES) - (k ? deb[k] : deb[0] - AVANT))), total = D2.reduce((a, b) => a + b); let t = 0;
console.log(`${mode} · la piste voix commence à ${(AVANT - deb[0]).toFixed(2)} s du film\n\n| temps | début | durée | avant | voix | texte |\n|---:|---:|---:|---:|---:|---|`);
TEMPS.forEach((b, k) => { console.log(`| ${k + 1} | ${t.toFixed(2)} | ${D2[k].toFixed(2)} | ${b.duree} | ${(fin[k] - deb[k]).toFixed(2)} | ${b.texte.slice(0, 60)}${D2[k] < 0.7 * b.duree ? ' **(court : à revoir)**' : ''} |`); t += D2[k]; }); console.log(`\ntotal ${total.toFixed(2)} s, ${Math.round(total * 24)} images`);
const ec = process.argv.find((x) => x.startsWith('--ecrire')); if (ec) { let k = 0; const ou = ec.split('=')[1] || src; fs.writeFileSync(ou, code.replace(/duree: [\d.]+/g, () => `duree: ${+D2[k++].toFixed(4)}`)); console.log(`${ou} écrit (${k} durées)`); }
