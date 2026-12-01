
  // ================================================================ la faune : les habitants des îles
  // Des manchots en bonnet et écharpe (la plupart), des ours blancs, des renards polaires, des lièvres variables, des rennes,
  // des phoques et des harfangs, faits de volumes simples comme le reste. Une espèce = un seul maillage instancié par île :
  // pattes, nageoires, ailes, tête et queue s'articulent dans le shader (aRig : pivot et type d'articulation ; aMeta : côté, teinte),
  // et chaque bête reçoit à chaque image sa matrice et sa pose (aPose : phase et ampleur du pas, tête ; aPose2 : ailes, queue).
  // Tout ne dépend que de l'horloge du moteur : un film enregistré image par image reste juste.
  // Pas d'ombre portée dans la carte des ombres (recalculée seulement quand le soleil bouge : elle resterait en arrière),
  // mais une ombre ronde au sol, instanciée elle aussi. Mamie, Flocon et le Maire restent à part (5-films.js).
  const FDARK = '#14161c', FINK = '#283040', FBELLY = '#f2efe8', FORANGE = '#f0962c';
  function rigGeo(fn) {
    const o = { p: [], n: [], c: [], r: [], m: [] };
    const put = (g, x, y, z, sx, sy, sz, col, q) => {
      q = q || {}; g = g.index ? g.toNonIndexed() : g; g.scale(sx, sy, sz);
      if (q.rx || q.ry || q.rz) g.applyMatrix4(M4().makeRotationFromEuler(new THREE.Euler(q.rx || 0, q.ry || 0, q.rz || 0)));
      g.translate(x, y, z);
      const p = g.attributes.position, n = g.attributes.normal, c = lin(col), v = q.v || [0, 0, 0];
      for (let i = 0; i < p.count; i++) { o.p.push(p.getX(i), p.getY(i), p.getZ(i)); o.n.push(n.getX(i), n.getY(i), n.getZ(i)); o.c.push(c.r, c.g, c.b); o.r.push(v[0], v[1], v[2], q.j || 0); o.m.push(q.s || 1, q.t || 0); }
      g.dispose();
    };
    fn({
      S: (x, y, z, rx, ry, rz, col, q, w, h) => put(new THREE.SphereGeometry(1, w || 8, h || 6), x, y, z, rx, ry, rz, col, q),
      D: (x, y, z, rx, ry, rz, col, q, w) => put(new THREE.SphereGeometry(1, w || 8, 3, 0, Math.PI * 2, 0, Math.PI / 2), x, y, z, rx, ry, rz, col, q),
      C: (x, y, z, rt, rb, h, col, q, sg, open) => put(new THREE.CylinderGeometry(rt, rb, h, sg || 6, 1, !!open), x, y, z, 1, 1, 1, col, q),
      K: (x, y, z, r, h, col, q, sg) => put(new THREE.ConeGeometry(r, h, sg || 6), x, y, z, 1, 1, 1, col, q),
      L: (a, b, r, col, q) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new THREE.CylinderGeometry(r * 0.75, r, d.length(), 4, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); put(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 1, 1, 1, col, q); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3));
    g.setAttribute('aRig', new THREE.Float32BufferAttribute(o.r, 4)); g.setAttribute('aMeta', new THREE.Float32BufferAttribute(o.m, 2)); return g;
  }
  // q : j = articulation (1 patte, 2 aile ou nageoire, 3 tête, 4 queue qui remue, 5 queue qui se lève), v = pivot, s = côté (et ampleur), t = teinte (1 bonnet ou pelage, 2 écharpe)
  const FSP = {
    // le manchot du village : dos ardoise, ventre blanc, bec et pattes orange ; bonnet (teinte 1) à pompon blanc, écharpe (teinte 2)
    penguin: { k: 8.4, v: [0.72, 1.0], pause: [0.6, 4.2], leg: 0.75, blob: [0.46, 0.44], hgt: 1.5, geo: () => rigGeo(({ S, D, C, K }) => {
      const hd = { j: 3, v: [0, 1.1, 0.02] }, hat = { j: 3, v: hd.v, t: 1 };
      S(0, 0.6, 0, 0.42, 0.58, 0.39, FINK); S(0, 0.56, 0.11, 0.35, 0.47, 0.31, FBELLY);
      S(0, 1.33, 0.02, 0.29, 0.27, 0.28, FINK, hd);
      for (const s of [-1, 1]) { S(s * 0.11, 1.38, 0.255, 0.06, 0.06, 0.04, '#ffffff', hd, 5, 4); S(s * 0.115, 1.38, 0.29, 0.03, 0.03, 0.02, FDARK, hd, 4, 3); }
      K(0, 1.29, 0.36, 0.07, 0.2, FORANGE, { j: 3, v: hd.v, rx: Math.PI / 2 }, 6);
      D(0, 1.41, 0.01, 0.305, 0.27, 0.305, '#ffffff', hat); C(0, 1.43, 0.01, 0.315, 0.315, 0.09, '#b8b8b8', hat, 9, true); S(0, 1.7, 0.01, 0.085, 0.085, 0.085, '#f4f4f4', hd, 5, 4);
      C(0, 1.09, 0.02, 0.27, 0.3, 0.13, '#ffffff', { t: 2 }, 9); C(0.13, 0.9, 0.33, 0.055, 0.055, 0.3, '#dcdcdc', { t: 2, rx: -0.3, rz: 0.12 }, 4);
      for (const s of [-1, 1]) { S(s * 0.41, 0.74, -0.01, 0.07, 0.3, 0.16, FINK, { j: 2, v: [s * 0.36, 1.0, 0], s, rz: s * 0.2 }, 5, 4);
        S(s * 0.13, 0.035, 0.13, 0.11, 0.04, 0.16, FORANGE, { j: 1, v: [s * 0.13, 0.15, 0.02], s }, 5, 3); }
    }) },
    // l'ours blanc ; ceux du village portent une écharpe (teinte 1 : couleur de pelage pour les ours sauvages)
    bear: { k: 4.5, v: [0.75, 0.95], pause: [1, 4.5], leg: 0.7, blob: [0.75, 1.45], hgt: 1.3, geo: () => rigGeo(({ S, C }) => {
      const F = '#f2efe4', F2 = '#e4dfd0', hd = { j: 3, v: [0, 1.0, 0.72] };
      S(0, 0.9, -0.42, 0.55, 0.5, 0.62, F); S(0, 0.95, 0.28, 0.52, 0.5, 0.6, F);
      S(0, 1.02, 0.86, 0.3, 0.3, 0.36, F2, hd); S(0, 1.1, 1.2, 0.27, 0.25, 0.3, F, hd); S(0, 1.02, 1.46, 0.14, 0.12, 0.17, F2, hd, 6, 5); S(0, 1.06, 1.62, 0.055, 0.045, 0.04, FDARK, hd, 5, 4);
      for (const s of [-1, 1]) { S(s * 0.12, 1.18, 1.43, 0.035, 0.035, 0.03, FDARK, hd, 4, 3); S(s * 0.18, 1.33, 1.1, 0.075, 0.075, 0.05, F2, hd, 5, 4); }
      C(0, 1.0, 0.74, 0.35, 0.37, 0.2, '#ffffff', { t: 1, rx: 1.33 }, 9, true);
      for (const [x, z, s] of [[0.3, 0.5, 1], [-0.3, 0.5, -1], [0.28, -0.6, -1], [-0.28, -0.6, 1]]) { const lg = { j: 1, v: [x, 0.66, z], s }; C(x, 0.33, z, 0.15, 0.14, 0.66, F, lg, 7, true); S(x, 0.06, z + 0.05, 0.16, 0.07, 0.21, F2, lg, 5, 3); }
      S(0, 1.02, -1.04, 0.1, 0.1, 0.08, F, null, 5, 4);
    }) },
    // le renard polaire (pelage : teinte 1, blanc l'hiver, brun à l'automne)
    fox: { k: 9, v: [1.5, 2.0], pause: [1.5, 6], leg: 0.95, blob: [0.3, 0.7], hgt: 0.6, geo: () => rigGeo(({ S, C, K }) => {
      const W = '#ffffff', hd = { j: 3, v: [0, 0.5, 0.28], t: 1 }, tl = { j: 4, v: [0, 0.44, -0.38] };
      S(0, 0.42, -0.04, 0.19, 0.19, 0.38, W, { t: 1 }, 8, 6);
      S(0, 0.57, 0.38, 0.14, 0.13, 0.14, W, hd, 7, 5); K(0, 0.54, 0.56, 0.075, 0.2, '#f0f0f0', Object.assign({ rx: Math.PI / 2 }, hd), 6); S(0, 0.545, 0.66, 0.025, 0.025, 0.025, FDARK, { j: 3, v: hd.v }, 4, 3);
      for (const s of [-1, 1]) { S(s * 0.065, 0.61, 0.5, 0.022, 0.022, 0.018, FDARK, { j: 3, v: hd.v }, 4, 3); K(s * 0.08, 0.72, 0.36, 0.05, 0.13, W, Object.assign({ rz: -s * 0.25 }, hd), 4); }
      for (const [x, z, s] of [[0.1, 0.24, 1], [-0.1, 0.24, -1], [0.1, -0.28, -1], [-0.1, -0.28, 1]]) C(x, 0.15, z, 0.045, 0.035, 0.3, '#e6e6e6', { j: 1, v: [x, 0.3, z], s, t: 1 }, 5, true);
      S(0, 0.4, -0.62, 0.11, 0.11, 0.27, W, Object.assign({ t: 1, rx: -0.3 }, tl), 7, 5); S(0, 0.33, -0.86, 0.065, 0.065, 0.08, '#f6f6f6', tl, 5, 4);
    }) },
    // le lièvre variable : blanc l'hiver, brun à l'automne, le bout des oreilles toujours noir
    hare: { k: 5.7, v: [1.0, 1.3], pause: [2, 7], leg: 1, blob: [0.2, 0.34], hgt: 0.4, geo: () => rigGeo(({ S, C }) => {
      const W = '#ffffff', hd = { j: 3, v: [0, 0.27, 0.1], t: 1 }, hv = { j: 3, v: hd.v };
      S(0, 0.2, -0.03, 0.13, 0.15, 0.2, W, { t: 1 }, 7, 5); S(0, 0.32, 0.15, 0.085, 0.09, 0.1, W, hd, 6, 5);
      for (const s of [-1, 1]) { S(s * 0.045, 0.47, 0.11, 0.025, 0.1, 0.04, W, Object.assign({ rx: -0.25, rz: -s * 0.18 }, hd), 5, 4); S(s * 0.063, 0.565, 0.085, 0.02, 0.028, 0.03, FDARK, Object.assign({ rx: -0.25, rz: -s * 0.18 }, hv), 4, 3); S(s * 0.05, 0.34, 0.22, 0.018, 0.018, 0.015, FDARK, hv, 4, 3);
        S(s * 0.085, 0.09, -0.07, 0.045, 0.07, 0.13, W, { j: 1, v: [s * 0.085, 0.14, -0.05], s: 1, t: 1 }, 5, 4); C(s * 0.045, 0.06, 0.11, 0.022, 0.018, 0.13, W, { j: 1, v: [s * 0.045, 0.12, 0.11], s: -1, t: 1 }, 4, true); }
      S(0, 0.22, -0.24, 0.045, 0.045, 0.04, '#f6f6f6', null, 4, 3);
    }) },
    // le renne : robe brune, encolure claire, bois
    deer: { k: 5.6, v: [0.6, 0.8], pause: [3, 9], leg: 0.6, blob: [0.42, 1.1], hgt: 1.2, geo: () => rigGeo(({ S, C, L }) => {
      const B = '#7a5f48', B2 = '#5a4535', Lc = '#e6dfd0', A = '#d6c7a6', dy = -0.1, hd = { j: 3, v: [0, 1.0 + dy, 0.42] }, Y = (y) => y + dy;
      S(0, Y(0.86), -0.05, 0.3, 0.3, 0.6, B); S(0, Y(0.76), 0.0, 0.25, 0.18, 0.5, Lc, null, 7, 4); S(0, Y(1.06), 0.48, 0.18, 0.27, 0.2, Lc, Object.assign({ rx: 0.6 }, hd), 7, 5);
      S(0, Y(1.3), 0.75, 0.125, 0.125, 0.23, B, Object.assign({ rx: 0.35 }, hd), 7, 5); S(0, Y(1.21), 0.95, 0.09, 0.085, 0.085, B2, hd, 5, 4); S(0, Y(1.22), 1.02, 0.035, 0.03, 0.025, FDARK, hd, 4, 3);
      for (const s of [-1, 1]) { S(s * 0.085, Y(1.36), 0.8, 0.025, 0.025, 0.02, FDARK, hd, 4, 3); S(s * 0.13, Y(1.42), 0.66, 0.06, 0.025, 0.035, B, Object.assign({ rz: s * 0.5 }, hd), 5, 3);
        const P = (x, y, z) => [s * x, Y(y), z]; L(P(0.06, 1.4, 0.68), P(0.2, 1.74, 0.6), 0.032, A, hd); L(P(0.2, 1.74, 0.6), P(0.3, 2.0, 0.42), 0.027, A, hd); L(P(0.3, 2.0, 0.42), P(0.25, 2.13, 0.24), 0.022, A, hd);
        L(P(0.2, 1.74, 0.6), P(0.15, 1.9, 0.78), 0.02, A, hd); L(P(0.29, 1.97, 0.45), P(0.42, 2.1, 0.52), 0.02, A, hd); L(P(0.09, 1.5, 0.67), P(0.06, 1.6, 0.86), 0.018, A, hd); }
      for (const [x, z, s] of [[0.17, 0.38, 1], [-0.17, 0.38, -1], [0.16, -0.43, -1], [-0.16, -0.43, 1]]) { const lg = { j: 1, v: [x, 0.58, z], s }; C(x, 0.31, z, 0.08, 0.06, 0.56, B2, lg, 6, true); C(x, 0.035, z, 0.065, 0.075, 0.07, FDARK, lg, 6); }
      S(0, Y(0.98), -0.64, 0.06, 0.08, 0.05, Lc, { j: 4, v: [0, Y(1.0), -0.6] }, 5, 4);
    }) },
    // le phoque : couché, il lève la tête, agite la queue, et parfois avance en ondulant
    seal: { k: 12, v: [0.28, 0.36], pause: [6, 15], leg: 0, blob: [0.45, 1.15], hgt: 0.5, geo: () => rigGeo(({ S }) => {
      const G = '#9aa3ad', G2 = '#ccd0d5', G3 = '#7d8690', hd = { j: 3, v: [0, 0.32, 0.5] }, tl = { j: 5, v: [0, 0.22, -0.78] };
      S(0, 0.3, -0.05, 0.36, 0.3, 0.78, G, null, 9, 7); S(0, 0.21, -0.02, 0.3, 0.17, 0.7, G2, null, 8, 5);
      S(0, 0.2, -0.8, 0.19, 0.14, 0.32, G, tl, 7, 5); for (const s of [-1, 1]) S(s * 0.11, 0.15, -1.12, 0.1, 0.035, 0.17, G3, Object.assign({ ry: s * 0.35 }, tl), 5, 3);
      S(0, 0.46, 0.68, 0.21, 0.2, 0.23, G, hd); S(0, 0.41, 0.86, 0.11, 0.085, 0.09, G2, hd, 6, 4); S(0, 0.44, 0.95, 0.03, 0.025, 0.02, FDARK, hd, 4, 3);
      for (const s of [-1, 1]) { S(s * 0.09, 0.51, 0.84, 0.04, 0.045, 0.03, FDARK, hd, 5, 4); S(s * 0.3, 0.1, 0.38, 0.07, 0.035, 0.17, G3, { j: 2, v: [s * 0.26, 0.18, 0.38], s, ry: s * 0.5 }, 5, 3); }
    }) },
    // le harfang perché : tout blanc, quelques mouchetures, yeux jaunes ; il tourne la tête presque en entier
    owl: { blob: null, geo: () => rigGeo(({ S, K }) => {
      const W = '#f6f5f0', hd = { j: 3, v: [0, 0.5, 0] };
      S(0, 0.31, 0, 0.19, 0.26, 0.18, W); S(0, 0.04, 0.08, 0.1, 0.035, 0.06, '#e8e6df', null, 5, 3);
      for (const s of [-1, 1]) { const wg = { j: 2, v: [s * 0.15, 0.48, 0], s }; S(s * 0.16, 0.32, -0.03, 0.06, 0.21, 0.14, '#ebe9e2', wg, 5, 4); for (let k = 0; k < 2; k++) S(s * 0.21, 0.27 + k * 0.1, -0.02 - k * 0.04, 0.012, 0.022, 0.03, '#4a4a4a', wg, 4, 2); }
      S(0, 0.6, 0.01, 0.16, 0.14, 0.15, W, hd);
      for (const s of [-1, 1]) { S(s * 0.065, 0.62, 0.13, 0.036, 0.036, 0.025, '#f2c21a', hd, 5, 4); S(s * 0.067, 0.62, 0.152, 0.017, 0.017, 0.01, FDARK, hd, 4, 3); }
      K(0, 0.57, 0.155, 0.022, 0.06, '#3a3a3a', Object.assign({ rx: 2.2 }, hd), 4);
    }) },
    // le harfang en vol : ailes déployées, qui battent puis planent
    owlfly: { blob: null, geo: () => rigGeo(({ S, K }) => {
      const W = '#f6f5f0', W2 = '#e3e1da';
      S(0, 0, 0, 0.17, 0.15, 0.32, W); S(0, 0.05, 0.3, 0.15, 0.13, 0.14, W, null, 7, 5); S(0, -0.01, -0.36, 0.11, 0.025, 0.15, W2, null, 6, 3);
      for (const s of [-1, 1]) { S(s * 0.06, 0.07, 0.42, 0.034, 0.034, 0.02, '#f2c21a', null, 4, 3); const wg = { j: 2, v: [s * 0.1, 0.03, 0], s }; S(s * 0.42, 0.03, 0, 0.36, 0.03, 0.16, W, wg, 8, 3); S(s * 0.74, 0.03, -0.04, 0.09, 0.022, 0.1, W2, wg, 5, 2);
        for (let k = 0; k < 3; k++) S(s * (0.3 + k * 0.15), 0.06, -0.05 + (k % 2) * 0.06, 0.035, 0.01, 0.025, '#4a4a4a', wg, 4, 2); }
      K(0, 0.0, 0.44, 0.02, 0.05, '#3a3a3a', { rx: 2.0 }, 4);
    }) }
  };
  const FKIND = Object.keys(FSP), FGEO = {};
  // la matière commune : le shader standard, avec les articulations et les deux teintes
  let faunaMatC = null;
  function faunaMat() {
    if (faunaMatC) return faunaMatC;
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aRig; attribute vec2 aMeta; attribute vec4 aPose; attribute vec4 aPose2; attribute vec3 aCol2;
mat3 fRX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 fRY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 fRZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
mat3 fRig() { float k = aRig.w;
  if (k < 0.5) return mat3(1.0);
  if (k < 1.5) return fRX(aPose.y * aMeta.x * sin(aPose.x) * 0.6);
  if (k < 2.5) return fRZ(aMeta.x * aPose2.x);
  if (k < 3.5) return fRY(aPose.z) * fRX(aPose.w);
  if (k < 4.5) return fRY(aPose2.y);
  return fRX(-aPose2.y); }`)
        .replace('#include <beginnormal_vertex>', 'mat3 fR = fRig();\nvec3 objectNormal = fR * normal;')
        .replace('#include <begin_vertex>', 'vec3 transformed = fR * (position - aRig.xyz) + aRig.xyz;')
        .replace('#include <color_vertex>', 'vColor = color * (aMeta.y < 0.5 ? vec3(1.0) : aMeta.y < 1.5 ? instanceColor : aCol2);');
    };
    m.customProgramCacheKey = () => 'faune';
    return (faunaMatC = m);
  }
  const blobGeo = new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2);
  const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,0.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();

  // ---------------------------------------------------------------- les trajets : des points reliés, des haltes où l'on se retourne
  const angD = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  // pts : [[x, z], ...] parcourus en boucle (o.loop) ou en aller-retour ; o.y(x, z) donne la hauteur du sol, o.v la vitesse, o.pause(i) les haltes
  function mkRoute(pts, o) {
    const seq = o.loop ? pts.concat([pts[0]]) : pts.concat(pts.slice(0, -1).reverse()), segs = []; let t = 0, d = 0;
    for (let i = 0; i < seq.length - 1; i++) {
      const A = seq[i], B = seq[i + 1], dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz); if (L < 0.05) continue;
      const n = Math.max(1, Math.ceil(L / 1.2)), ys = []; for (let k = 0; k <= n; k++) ys.push(o.y(A[0] + dx * k / n, A[1] + dz * k / n));
      const tw = t + L / o.v, tp = tw + Math.max(0.5, o.pause(i));
      segs.push({ x0: A[0], z0: A[1], dx: dx / L, dz: dz / L, L, yaw: Math.atan2(dx, dz), ys, n, t0: t, tw, tp, d0: d }); t = tp; d += L;
    }
    segs.forEach((s, i) => { s.next = segs[(i + 1) % segs.length].yaw; });
    return segs.length ? { segs, T: t } : null;
  }
  function routeAt(R, t, o) {
    let s = R.segs[0]; for (const q of R.segs) { s = q; if (t < q.tp) break; }
    if (t < s.tw) { const f = (t - s.t0) / (s.tw - s.t0), dd = f * s.L, u = f * s.n, k = Math.min(s.n - 1, Math.floor(u));
      o.x = s.x0 + s.dx * dd; o.z = s.z0 + s.dz * dd; o.y = lerp(s.ys[k], s.ys[k + 1], u - k); o.yaw = s.yaw; o.d = s.d0 + dd; o.amp = Math.min(1, (t - s.t0) / 0.35, (s.tw - t) / 0.35); }
    else { o.x = s.x0 + s.dx * s.L; o.z = s.z0 + s.dz * s.L; o.y = s.ys[s.n]; o.d = s.d0 + s.L; o.amp = 0; o.yaw = s.yaw + angD(s.yaw, s.next) * sm(Math.max(s.tw, s.tp - 0.9), s.tp, t); }
    return o;
  }
  // un hasard qui change par paliers, avec une transition douce (une tête qui se tourne, un corps qui pivote)
  const stepN = (t, per, seed, soft) => { const u = t / per, k = Math.floor(u); return lerp(h2(k, seed, 7), h2(k + 1, seed, 7), sm(1 - soft, 1, u - k)); };

  // ---------------------------------------------------------------- placer les bêtes d'une île
  const HAT_W = ['#c8352a', '#2f5fa8', '#e8b23a', '#3f8a5a', '#7a4a9a', '#e07a9a', '#2f8f8a', '#e0702a', '#ece7dc', '#b8322a', '#3f6a8a'];
  const HAT_A = ['#d94a3a', '#2f5fa8', '#e8b23a', '#f2ede2', '#3f8a5a', '#7a4a9a', '#e07a9a', '#2a2a36', '#d97a2a'];
  const COAT = { winter: { fox: '#f4f3ef', hare: '#f6f5f2', bear: '#f2efe4' }, autumn: { fox: '#8c6c52', hare: '#9a8066', bear: '#f2efe4' } };
  // le terrain libre : sur la terre, pas trop pentu, hors des maisons, des lieux, des arbres, des lacs, et de tous les emplacements
  // possibles des lanternes (pas seulement celles du jour : les bêtes sont aux mêmes places chaque jour, pour les films)
  function faunaStart(trees) {
    const cell = 6, G = new Map(), key = (i, j) => i * 4096 + j;
    for (const t of trees) { const k = key(Math.floor(t[0] / cell), Math.floor(t[1] / cell)); if (!G.has(k)) G.set(k, []); G.get(k).push(t); }
    const nearTree = (x, z, pad) => { const i = Math.floor(x / cell), j = Math.floor(z / cell); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { const L = G.get(key(a, b)); if (L) for (const t of L) if (Math.hypot(t[0] - x, t[1] - z) < t[2] + pad) return true; } return false; };
    const inFoot = (x, z, pad) => I.foot.some((f) => { const dx = x - f[0], dz = z - f[1], c = Math.cos(f[2]), s = Math.sin(f[2]); return Math.abs(dx * c - dz * s) < f[3] + pad && Math.abs(dx * s + dz * c) < f[4] + pad; });
    const free = (x, z, o) => {
      o = o || {}; const h = H(x, z), pad = o.pad || 0;
      if (h < (o.minH == null ? 0.9 : o.minH) || h > (o.maxH || 999) || slopeAt(x, z) > (o.slope || 0.55)) return false;
      if (inFoot(x, z, 0.75 + pad) || (!o.zonesOk && I.zones.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] - 2.3 + pad))) return false;
      if (I.cands.some((c) => Math.hypot(c.pos.x - x, c.pos.z - z) < 1.1 + pad) || (I.obst || []).some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + pad)) return false;
      if (!o.ice && (I.def.lakes || []).some((L) => Math.hypot(L[0] - x, L[1] - z) < L[2] + 1.6)) return false;
      if (o.test && !o.test(x, z)) return false;
      return !nearTree(x, z, 0.5 + pad);
    };
    return (I.fauna = { list: [], rnd: rng((I.def.seed || 1) * 131 + 7), free, nearTree });
  }
  const segFree = (A, B, ok) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.ceil(L / 0.6); for (let k = 1; k <= n; k++) if (!ok(lerp(A[0], B[0], k / n), lerp(A[1], B[1], k / n))) return false; return true; };
  function beast(kind, mode, o) { const F = I.fauna, a = Object.assign({ kind, mode, s: 1, seed: F.list.length * 7 + 3 + (I.def.seed || 0) * 1000, ph0: F.rnd() * 6.28 }, o); a.off = a.off == null ? F.rnd() * 400 : a.off; F.list.push(a); return a; }
  const between = (r, a) => a[0] + r() * (a[1] - a[0]);
  // une bête qui se promène autour d'un point : quelques étapes, aller-retour ou en boucle
  function wanderer(kind, cx, cz, r, n, o) {
    o = o || {}; const F = I.fauna, rr = F.rnd, ok = o.ok || ((x, z) => F.free(x, z, o)), pts = [];
    for (let tries = 0; tries < 70 && pts.length < n; tries++) {
      const a = rr() * 6.283, d = Math.sqrt(rr()) * r, x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d, prev = pts[pts.length - 1];
      if (!ok(x, z) || (prev && (Math.hypot(x - prev[0], z - prev[1]) < (o.minStep || 2.2) || !segFree(prev, [x, z], ok)))) continue;
      pts.push([x, z]);
    }
    if (pts.length < 2) { if (!pts.length) return null; return beast(kind, 'idle', Object.assign({}, o, { x: pts[0][0], y: (o.y || H)(pts[0][0], pts[0][1]), z: pts[0][1], yaw: rr() * 6.28, turn: 0.8, per: 5 + rr() * 4 })); }
    const loop = pts.length > 2 && segFree(pts[pts.length - 1], pts[0], ok);
    return route(kind, pts, Object.assign({ loop }, o));
  }
  function route(kind, pts, o) {
    const sp = FSP[kind], rr = I.fauna.rnd, R = mkRoute(pts, { loop: o.loop, y: o.y || H, v: o.v || between(rr, sp.v), pause: o.pause || (() => between(rr, sp.pause)) });
    return R ? beast(kind, 'walk', Object.assign({}, o, { R, y: 0, turn: 0.35, per: 4 + rr() * 3 })) : null;
  }
  function idler(kind, x, z, yaw, o) { return beast(kind, 'idle', Object.assign({ x, y: H(x, z), z, yaw, turn: 0.35, per: 4 + I.fauna.rnd() * 4 }, o)); }
  const pickFree = (cx, cz, r0, r1, ok, tries) => { const rr = I.fauna.rnd; for (let k = 0; k < (tries || 60); k++) { const a = rr() * 6.283, d = r0 + Math.sqrt(rr()) * (r1 - r0), x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d; if (ok(x, z)) return [x, z]; } return null; };
  const hatOf = (pal) => { const rr = I.fauna.rnd, a = pal[(rr() * pal.length) | 0]; return { colA: a, colB: rr() < 0.55 ? a : pal[(rr() * pal.length) | 0] }; };
  // des manchots qui bavardent en rond
  function chatGroup(cx, cz, n, pal, o) {
    const F = I.fauna, rr = F.rnd, a0 = rr() * 6.28;
    for (let k = 0; k < n; k++) { const a = a0 + k / n * 6.283 + (rr() - 0.5) * 0.5, d = 0.8 + rr() * 0.25, x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d; idler('penguin', x, z, Math.atan2(cx - x, cz - z), Object.assign({ turn: 0.22, talk: 1, s: 0.9 + rr() * 0.18 }, hatOf(pal), o)); }
  }
  // sur une ligne brisée (un chemin) : un tronçon parcouru en aller-retour, un peu décalé du milieu
  function alongPath(kind, Lp, len, o) {
    const rr = I.fauna.rnd, F = I.fauna, total = polyLen(Lp); if (total < 4) return null;
    for (let tries = 0; tries < 12; tries++) {
      const a0 = rr() * Math.max(0.1, total - len), a1 = Math.min(total, a0 + len), off = (rr() - 0.5) * 2 * (o.lat || 0.8), pts = [];
      for (let k = 0; k <= 4; k++) { const p = pathAt(Lp, lerp(a0, a1, k / 4)); pts.push([p[0] + p[3] * off, p[1] - p[2] * off]); }
      const ok = o.ok || ((x, z) => F.free(x, z, Object.assign({ zonesOk: false }, o)));
      if (pts.every((p) => ok(p[0], p[1])) && pts.every((p, i) => !i || segFree(pts[i - 1], p, ok))) return route(kind, [pts[0], pts[2], pts[4]], Object.assign({ pause: (i) => (i === 1 ? 0.6 + rr() * 2 : 0.5) }, o));
    }
    return null;
  }
  function pathAt(Lp, d) { for (let i = 0; i < Lp.length - 1; i++) { const A = Lp[i], B = Lp[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (d <= L || i === Lp.length - 2) { const t = Math.min(1, d / L); return [lerp(A[0], B[0], t), lerp(A[1], B[1], t), (B[0] - A[0]) / L, (B[1] - A[1]) / L]; } d -= L; } return [Lp[0][0], Lp[0][1], 1, 0]; }
  // le ponton : un manchot qui le parcourt, deux qui regardent le large, un phoque qui se chauffe au bout
  function pierFolk(pal, n) {
    const P = I.P; if (!P.pier) return; const [s0, e0] = P.pier, L = Math.hypot(e0[0] - s0[0], e0[1] - s0[1]), d = [(e0[0] - s0[0]) / L, (e0[1] - s0[1]) / L], nn = [d[1], -d[0]], rr = I.fauna.rnd, at2 = (a, b) => [e0[0] - d[0] * a + nn[0] * b, e0[1] - d[1] * a + nn[1] * b], yaw = Math.atan2(d[0], d[1]), y = () => 1.1;
    route('penguin', [at2(L - 1.5, 0.55), at2(2.5, 0.55)], Object.assign({ y, pause: () => 1 + rr() * 2.5 }, hatOf(pal)));
    const clear = (p) => !I.cands.some((c) => Math.hypot(c.pos.x - p[0], c.pos.z - p[1]) < 1.2) && !(I.obst || []).some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < q[2] + 0.5);
    const back = [0.9, 2.0, 3.1].find((b) => clear(at2(b, -0.62)) && clear(at2(b, 0.62)));
    if (n > 1 && back != null) for (const sd of [-1, 1]) { const p = at2(back, sd * 0.62); beast('penguin', 'idle', Object.assign({ x: p[0], y: 1.1, z: p[1], yaw: yaw + sd * 0.25, turn: 0.5, per: 5 + rr() * 3 }, hatOf(pal))); }
    if (n > 2) { const p = at2(5.5, -0.6); if (clear(p)) beast('seal', 'idle', { x: p[0], y: 1.09, z: p[1], yaw: yaw + Math.PI + 0.1, turn: 0.1, per: 9, s: 0.9 }); }
    if (n > 3) { const p = at2(L * 0.45, -0.75); beast('penguin', 'idle', Object.assign({ x: p[0], y: 1.1, z: p[1], yaw: yaw - Math.PI / 2, turn: 0.3, per: 6 }, hatOf(pal))); }
  }
  // le pont en arc : un manchot qui le traverse, à la hauteur du tablier
  function bridgeFolk(rise, pal) {
    const P = I.P; if (!P.bridge) return; const [a1, b1] = P.bridge, dx = b1[0] - a1[0], dz = b1[1] - a1[1], L2 = dx * dx + dz * dz, off = 0.45;
    const y = (x, z) => { const t = Math.min(1, Math.max(0, ((x - a1[0]) * dx + (z - a1[1]) * dz) / L2)); return 1.42 + Math.sin(Math.PI * t) * rise; }, L = Math.sqrt(L2), n = [dz / L * off, -dx / L * off];
    route('penguin', [[lerp(a1[0], b1[0], 0.04) + n[0], lerp(a1[1], b1[1], 0.04) + n[1]], [lerp(a1[0], b1[0], 0.5) + n[0], lerp(a1[1], b1[1], 0.5) + n[1]], [lerp(a1[0], b1[0], 0.96) + n[0], lerp(a1[1], b1[1], 0.96) + n[1]]], Object.assign({ y, pause: (i) => (i === 1 ? 1.5 : 0.8) }, hatOf(pal)));
  }
  // les bêtes sauvages : phoques sur la grève et les glaçons, harfangs, rennes, ours, renards, lièvres
  function wildFolk(o) {
    const F = I.fauna, rr = F.rnd, W = o.autumn ? COAT.autumn : COAT.winter;
    const pierNear = (x, z) => I.P.pier && polyDist([I.P.pier[0], I.P.pier[1]], x, z)[0] < 6;
    const shore = (x, z) => { const h = H(x, z); return h > 0.12 && h < 0.85 && slopeAt(x, z) < 0.45 && !pierNear(x, z) && F.free(x, z, { minH: 0.12, slope: 0.45 }); };
    for (let k = 0, tries = 0; k < (o.seals || 0) && tries < 4000; tries++) {
      const x = (rr() - 0.5) * 330, z = (rr() - 0.5) * 330; if (!shore(x, z)) continue;
      const gx = H(x + 1, z) - H(x - 1, z), gz = H(x, z + 1) - H(x, z - 1), yaw = Math.atan2(-gx, -gz) + (rr() - 0.5) * 0.8;
      if (k === 0 && o.seals > 2) { const x2 = x + Math.cos(yaw) * 4, z2 = z - Math.sin(yaw) * 4; if (shore(x2, z2)) { route('seal', [[x, z], [x2, z2]], { y: (a, b) => Math.max(0.1, H(a, b)) }); k++; continue; } }
      beast('seal', 'idle', { x, y: Math.max(0.1, H(x, z)), z, yaw, turn: 0.15, per: 8 + rr() * 5, s: 0.85 + rr() * 0.3 }); k++;
    }
    const floes = (o.floes || []).filter((f) => f[3] > 2.2); for (let k = 0; k < Math.min(o.floeSeals || 0, floes.length); k++) { const f = floes[(rr() * floes.length) | 0]; beast('seal', 'idle', { x: f[0], y: 0.17, z: f[2], yaw: rr() * 6.28, turn: 0.2, per: 9, s: 0.8 + rr() * 0.3, floe: true }); }
    const perches = (I.perches || []).slice(); for (let k = 0; k < (o.owls || 0) && perches.length; k++) { const p = perches.splice((rr() * perches.length) | 0, 1)[0]; beast('owl', 'idle', { x: p[0], y: p[1], z: p[2], yaw: p[3], turn: 0.15, per: 7, s: 0.95 + rr() * 0.15 }); }
    for (let k = 0, tries = 0; k < (o.flyers || 0) && tries < 40; tries++) { const c = pickFree(0, 0, 10, o.span || 90, (x, z) => H(x, z) > 2 && H(x, z) < o.top * 0.6, 80); if (!c) break; const rad = 16 + rr() * 22; let top = 0; for (let i = 0; i < 16; i++) top = Math.max(top, H(c[0] + Math.sin(i * 0.39) * rad, c[1] + Math.cos(i * 0.39) * rad)); if (top > o.top) continue; k++; beast('owlfly', 'fly', { cx: c[0], cz: c[1], rad, y0: Math.max(top, 0) + 19 + rr() * 8, w: (rr() < 0.5 ? -1 : 1) * (3.2 + rr()) / rad }); }
    const herd = (kind, n, r, f) => { f.maxH = o.top; const c = pickFree(0, 0, 15, o.span || 100, (x, z) => F.free(x, z, f) && !F.nearTree(x, z, 3.5), 300); if (!c) return; for (let k = 0; k < n; k++) wanderer(kind, c[0] + (rr() - 0.5) * 6, c[1] + (rr() - 0.5) * 6, r, 3, Object.assign({}, f, { colA: W[kind] || '#ffffff' })); };
    for (let k = 0; k < (o.deer || 0); k += 4) herd('deer', Math.min(4, o.deer - k), 6, { minH: 2.5, slope: 0.45, pad: 0.6 });
    for (let k = 0; k < (o.bears || 0); k++) herd('bear', 1, 12, { minH: 1.0, slope: 0.5, pad: 0.8 });
    for (let k = 0; k < (o.foxes || 0); k++) herd('fox', 1, 11, { minH: 1.5, slope: 0.6 });
    for (let k = 0; k < (o.hares || 0); k++) herd('hare', 1, 6, { minH: 1.5, slope: 0.6 });
  }
  // les îles d'hiver : chaque lieu reçoit ses habitants
  function populateWinter(def, trees, floes) {
    const F = faunaStart(trees), rr = F.rnd, pal = HAT_W, home = !!def.home;
    const scarfBear = () => ({ colA: pal[(rr() * pal.length) | 0] });
    for (const Hm of def.sites.filter((s) => s.t === 'hamlet')) {
      const rin = Hm.ring || 0, rout = Hm.r + 3, inRing = (x, z) => { const d = Math.hypot(x - Hm.x, z - Hm.z); return d >= rin - 1 && d <= rout; };
      for (let k = 0; k < Math.round(Hm.n * 1.6); k++) { const c = pickFree(Hm.x, Hm.z, rin, rout, (x, z) => F.free(x, z)); if (c) wanderer('penguin', c[0], c[1], 7, 3 + ((rr() * 2) | 0), Object.assign({ test: inRing }, hatOf(pal))); }
      for (let g = 0; g < Math.round(Hm.n / 3); g++) { const c = pickFree(Hm.x, Hm.z, rin, rout, (x, z) => F.free(x, z, { pad: 1.3 })); if (c) chatGroup(c[0], c[1], 2 + ((rr() * 2) | 0), pal); }
      if (Hm.n >= 7) { const c = pickFree(Hm.x, Hm.z, rin, rout, (x, z) => F.free(x, z, { pad: 0.8 })); if (c) wanderer('bear', c[0], c[1], 9, 3, Object.assign({ pad: 0.8, test: inRing }, scarfBear())); }
      const c = pickFree(Hm.x, Hm.z, rout + 2, rout + 14, (x, z) => F.free(x, z)); if (c) wanderer(rr() < 0.5 ? 'fox' : 'hare', c[0], c[1], 7, 3, { colA: COAT.winter.fox });
    }
    // la place du marché : on tourne autour du grand sapin, on fait la queue aux étals
    for (const Fp of def.plazas || []) {
      const st = def.sites.find((s) => s.t === 'stalls' && Math.hypot(s.x - Fp[0], s.z - Fp[1]) < 3), cx = Fp[0], cz = Fp[1];
      const ring = (x, z) => { const d = Math.hypot(x - cx, z - cz); return d > 12.4 && d < 14.9 && F.free(x, z, { zonesOk: true }); };
      for (let k = 0; k < 18; k++) { const a0 = rr() * 6.283, dir = rr() < 0.5 ? -1 : 1, pts = []; for (let i = 0; i < 3; i++) { const a = a0 + dir * i * (0.32 + rr() * 0.22), d = 12.9 + rr() * 1.6; pts.push([cx + Math.sin(a) * d, cz + Math.cos(a) * d]); }
        if (pts.every((p) => ring(p[0], p[1])) && segFree(pts[0], pts[1], ring) && segFree(pts[1], pts[2], ring)) route(k % 9 === 4 ? 'bear' : 'penguin', pts, k % 9 === 4 ? scarfBear() : hatOf(pal)); }
      if (st) { const ks = []; for (let k = 1; k < st.n; k++) ks.push(k); for (let q = 0; q < 3 && ks.length; q++) { const k = ks.splice((rr() * ks.length) | 0, 1)[0], a = k / st.n * Math.PI * 2 + 0.3, nq = 2 + ((rr() * 2) | 0);
        for (let i = 0; i < nq; i++) { const d = st.r - 2.0 - i * 1.05, x = st.x + Math.sin(a) * d + (rr() - 0.5) * 0.2, z = st.z + Math.cos(a) * d + (rr() - 0.5) * 0.2; idler('penguin', x, z, a + (rr() - 0.5) * 0.3, Object.assign({ turn: 0.18, per: 5 + rr() * 4, queue: i }, hatOf(pal))); } } }
      const outer = (x, z) => { const d = Math.hypot(x - cx, z - cz); return d > (st ? st.r + 1.6 : 4) && d < Fp[2] && F.free(x, z); };
      for (let k = 0; k < 8; k++) { const c = pickFree(cx, cz, st ? st.r + 2 : 4, Fp[2] - 1, outer); if (c) wanderer('penguin', c[0], c[1], 6, 3, Object.assign({ ok: outer }, hatOf(pal))); }
      for (let g = 0; g < 2; g++) { const c = pickFree(cx, cz, st ? st.r + 2.5 : 5, Fp[2] - 2, (x, z) => outer(x, z) && F.free(x, z, { pad: 1.3 })); if (c) chatGroup(c[0], c[1], 3, pal); }
    }
    // le traîneau : deux rennes attelés devant
    for (const s of def.sites.filter((q) => q.t === 'sled')) { const ry = s.ry || 0, at2 = (lx, lz) => [s.x + Math.cos(ry) * lx + Math.sin(ry) * lz, s.z - Math.sin(ry) * lx + Math.cos(ry) * lz], two = [at2(-0.62, 3.1), at2(0.62, 3.1)];
      if (two.every((p) => slopeAt(p[0], p[1]) < 0.35 && Math.abs(H(p[0], p[1]) - H(s.x, s.z)) < 0.8)) two.forEach((p, i) => idler('deer', p[0], p[1], ry + (i ? 0.06 : -0.06), { turn: 0.12, per: 6 + rr() * 3, graze: 0.4 })); }
    // le lac gelé : on patine en rond, tous dans le même sens ; au milieu, une toupie ; au trou de pêche, un pêcheur et un phoque
    for (const L of def.lakes || []) {
      const y = H(L[0], L[1]), hole = def.sites.find((s) => s.t === 'hole' && Math.hypot(s.x - L[0], s.z - L[1]) < L[2]), hd = hole ? Math.hypot(hole.x - L[0], hole.z - L[1]) : -9;
      for (let r = hd > 0 ? hd + 3.2 : 6; r < L[2] - 3; r += 1.05) { const v = 1.9 + rr() * 1.3, n = r > 17 ? 3 : r > 13 ? 2 : 1, th = rr() * 6.28; for (let q = 0; q < n; q++) beast('penguin', 'skate', Object.assign({ cx: L[0], cz: L[1], r, y, w: v / r, th: th + q * 6.283 / n, s: 0.92 + rr() * 0.15 }, hatOf(pal))); }
      const inner = hd > 0 ? Math.max(0, hd - 3.5) : 4;
      if (inner > 3) { beast('penguin', 'skate', Object.assign({ cx: L[0] - 2.5, cz: L[1] + 2.5, r: 0.01, y, w: 0, th: 0, spin: 2.6, s: 0.95 }, hatOf(pal))); beast('penguin', 'skate', Object.assign({ cx: L[0] + 0.6, cz: L[1] - 0.4, r: Math.min(2.2, inner - 0.6), y, w: 1.3 / Math.min(2.2, inner - 0.6), th: 1, s: 0.95 }, hatOf(pal))); }
      if (hole) { beast('penguin', 'idle', Object.assign({ x: hole.x + 1.45, y: y + 0.5, z: hole.z + 0.3, yaw: -Math.PI / 2, turn: 0.15, per: 7, fish: 1 }, hatOf(pal))); beast('seal', 'hole', { x: hole.x - 0.05, y, z: hole.z + 0.15, yaw: 0.6, s: 0.8 }); }
      for (let k = 0; k < 3; k++) { const c = pickFree(L[0], L[1], L[2] + 2, L[2] + 5, (x, z) => F.free(x, z)); if (c) wanderer('penguin', c[0], c[1], 5, 3, hatOf(pal)); }
    }
    // le grand escalier et les chapelles : des pèlerins qui montent, descendent, et font le tour
    for (const st of def.sites.filter((q) => q.t === 'stairs')) for (let k = 0; k < 5; k++) alongPath('penguin', st.pts, 8 + rr() * 12, Object.assign({ lat: 0.7, ok: (x, z) => polyDist(st.pts, x, z)[0] < 1.0 && !I.cands.some((c) => Math.hypot(c.pos.x - x, c.pos.z - z) < 1.1) && !I.obst.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2]) }, hatOf(pal)));
    for (const ch of def.sites.filter((q) => q.t === 'chapel')) for (let k = 0; k < 4; k++) { const c = pickFree(ch.x, ch.z, 10, 16, (x, z) => F.free(x, z)); if (c) wanderer('penguin', c[0], c[1], 6, 3, hatOf(pal)); }
    for (const Lp of I.paths) for (let k = 0; k < (home ? 3 : 4); k++) alongPath(k === 3 ? (rr() < 0.5 ? 'deer' : 'fox') : 'penguin', Lp, 10 + rr() * 14, Object.assign(k === 3 ? { colA: COAT.winter.fox } : hatOf(pal)));
    pierFolk(pal, home ? 2 : 4); bridgeFolk(2.4, pal);
    const top = (def.treeline || 50) - 6;   // les bêtes sauvages restent sous la limite des arbres (le sommet est aux films)
    wildFolk(home ? { seals: 2, owls: 1, hares: 1, foxes: 1, floes, floeSeals: 1, span: 40, top } : { seals: 4, floes, floeSeals: 3, owls: 3, flyers: 2, deer: def.forest > 1 ? 5 : 4, bears: 2, foxes: 2, hares: 3, top });
    faunaFinish();
  }
  // Momiji (l'automne) : des manchots en couleurs de kimono, et quelques bêtes en pelage d'été
  function populateMomiji(trees, spots) {
    const F = faunaStart(trees), rr = F.rnd, pal = HAT_A;
    const ringAround = (cx, cz, r0, r1, n) => { for (let k = 0, got = 0; got < n && k < n * 6; k++) { const a0 = rr() * 6.283, dir = rr() < 0.5 ? -1 : 1, pts = [], ok = (x, z) => { const d = Math.hypot(x - cx, z - cz); return d > r0 && d < r1 && F.free(x, z, { zonesOk: true }); }; for (let i = 0; i < 3; i++) { const a = a0 + dir * i * (0.3 + rr() * 0.25), d = lerp(r0 + 0.4, r1 - 0.4, rr()); pts.push([cx + Math.sin(a) * d, cz + Math.cos(a) * d]); }
      if (pts.every((p) => ok(p[0], p[1])) && segFree(pts[0], pts[1], ok) && segFree(pts[1], pts[2], ok) && route('penguin', pts, hatOf(pal))) got++; } };
    ringAround(spots.pag[0], spots.pag[1], 8.4, 12.8, 20); ringAround(spots.castle[0], spots.castle[1], 13, 17.2, 14);
    for (let k = 0; k < 8; k++) alongPath('penguin', spots.stair, 6 + rr() * 8, Object.assign({ lat: 0.45, ok: (x, z) => polyDist(spots.stair, x, z)[0] < 0.6 }, hatOf(pal)));
    for (let k = 0; k < 12; k++) alongPath('penguin', spots.paths[0], 8 + rr() * 10, hatOf(pal));
    for (let k = 0; k < 8; k++) alongPath('penguin', spots.paths[2], 10 + rr() * 14, hatOf(pal));
    for (let k = 0; k < 12; k++) { const c = pickFree(spots.village[0], spots.village[1], 3, 18, (x, z) => F.free(x, z)); if (c) wanderer('penguin', c[0], c[1], 6, 3, hatOf(pal)); }
    for (let g = 0; g < 3; g++) { const c = pickFree(spots.village[0], spots.village[1], 3, 18, (x, z) => F.free(x, z, { pad: 1.3 })); if (c) chatGroup(c[0], c[1], 2 + ((rr() * 2) | 0), pal); }
    pierFolk(pal, 4); bridgeFolk(2.6, pal);
    wildFolk({ autumn: true, seals: 3, foxes: 2, hares: 3, span: 110, top: 40 });
    faunaFinish();
  }
  // un maillage instancié par espèce présente, plus les ombres rondes
  function faunaFinish() {
    const F = I.fauna, list = F.list; F.meshes = []; I.P.people = list.length;
    for (const kind of FKIND) {
      const mine = list.filter((a) => a.kind === kind); if (!mine.length) continue;
      const base = FGEO[kind] || (FGEO[kind] = FSP[kind].geo()), g = new THREE.BufferGeometry(), n = mine.length;
      for (const k of Object.keys(base.attributes)) g.setAttribute(k, base.attributes[k]);
      const dyn = (k, sz) => g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * sz), sz).setUsage(THREE.DynamicDrawUsage));
      dyn('aPose', 4); dyn('aPose2', 4); g.setAttribute('aCol2', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3));
      const m = new THREE.InstancedMesh(g, faunaMat(), n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false;
      const c2 = g.attributes.aCol2, tc2 = new THREE.Color();
      mine.forEach((a, i) => { a.m = m; a.i = i; m.setColorAt(i, lin(a.colA || '#ffffff')); tc2.copy(lin(a.colB || a.colA || '#ffffff')); c2.setXYZ(i, tc2.r, tc2.g, tc2.b); });
      world.add(m); F.meshes.push(m);
    }
    const nb = list.length, bm = new THREE.InstancedMesh(blobGeo, new THREE.MeshBasicMaterial({ map: blobTex, color: lin('#1a2333'), transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), Math.max(1, nb));
    bm.instanceMatrix.setUsage(THREE.DynamicDrawUsage); bm.frustumCulled = false; bm.count = nb; world.add(bm); F.blob = bm;
    list.forEach((a, i) => { a.b = i; const sp = FSP[a.kind]; a.bs = sp.blob && a.mode !== 'fly' && !(a.kind === 'seal' && a.mode === 'hole') ? sp.blob : null;
      if (a.R) { let x = 0, z = 0, r = 0; for (const s of a.R.segs) { x += s.x0; z += s.z0; } x /= a.R.segs.length; z /= a.R.segs.length; for (const s of a.R.segs) r = Math.max(r, Math.hypot(s.x0 - x, s.z0 - z)); a.ax = x; a.az = z; a.ar = r + 1; }
      else if (a.mode === 'skate') { a.ax = a.cx; a.az = a.cz; a.ar = a.r + 1; } else if (a.mode === 'fly') { a.ax = a.cx; a.az = a.cz; a.ar = a.rad; } else { a.ax = a.x; a.az = a.z; a.ar = 1; } });
    animFauna(F, 0);
  }
  // pour un plan rapproché des films : on écarte les bêtes qui passeraient dans le champ
  function hideFauna(S, x, z, r) { const F = S.fauna; if (!F) return; for (const a of F.list) if (Math.hypot(a.ax - x, a.az - z) < r + a.ar) a.hidden = true; }

  // ---------------------------------------------------------------- chaque image : où est chaque bête, comment elle se tient
  function putM(e, i, x, y, z, yaw, pitch, roll, sx, sy, sz) {
    const cy = Math.cos(yaw), sy0 = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll), o = i * 16;
    e[o] = (cy * cr + sy0 * sp * sr) * sx; e[o + 1] = cp * sr * sx; e[o + 2] = (-sy0 * cr + cy * sp * sr) * sx; e[o + 3] = 0;
    e[o + 4] = (-cy * sr + sy0 * sp * cr) * sy; e[o + 5] = cp * cr * sy; e[o + 6] = (sy0 * sr + cy * sp * cr) * sy; e[o + 7] = 0;
    e[o + 8] = sy0 * cp * sz; e[o + 9] = -sp * sz; e[o + 10] = cy * cp * sz; e[o + 11] = 0; e[o + 12] = x; e[o + 13] = y; e[o + 14] = z; e[o + 15] = 1;
  }
  const FAT = { x: 0, y: 0, z: 0, yaw: 0, d: 0, amp: 0 }, look = (u, per, seed, amp) => amp * (stepN(u, per, seed, 0.3) * 2 - 1);
  function animFauna(F, t) {
    // l'ombre ronde glisse et s'allonge à l'opposé du soleil (ou de la lune), comme une ombre portée
    const B = F.blob.instanceMatrix.array, sp = sun.position, sdx = -sp.x / Math.max(1, sp.y), sdz = -sp.z / Math.max(1, sp.y), sl = Math.min(2.6, Math.hypot(sdx, sdz)), syaw = Math.atan2(sdx, sdz);
    F.blob.material.opacity = 0.22 + 0.3 * Math.min(1, sun.intensity / 1.4);
    for (const a of F.list) {
      const M = a.m.instanceMatrix.array, i = a.i, P = a.m.geometry.attributes.aPose.array, Q = a.m.geometry.attributes.aPose2.array, k = a.kind, u = t + a.off, sd = a.seed;
      if (a.hidden) { M.fill(0, i * 16, i * 16 + 16); B.fill(0, a.b * 16, a.b * 16 + 16); continue; }
      let x, y, z, yaw, pitch = 0, roll = 0, s = a.s, sx = s, sy = s, sz = s, ph = 0, amp = 0, hy = 0, hp = 0, flap = 0, tail = 0, gy;
      if (a.mode === 'skate') {
        // le patineur : un grand rond, penché vers l'intérieur, nageoires écartées, une poussée par seconde
        const th = a.th + a.w * u, f = u * 6.0 + a.ph0, r = a.r + 0.22 * Math.sin(th * 3 + a.ph0);
        x = a.cx + Math.sin(th) * r; z = a.cz + Math.cos(th) * r; y = gy = a.y;
        if (a.spin) { yaw = u * a.spin; roll = 0.05 * Math.sin(u * 2); flap = 1.15; ph = f; amp = 0.15; hp = -0.15; }
        else { yaw = Math.atan2(Math.cos(th), -Math.sin(th)) + 0.13 * Math.sin(f); roll = -(0.08 + 0.35 * a.w * a.w * r) + 0.07 * Math.sin(f); pitch = 0.12; flap = 0.8 + 0.15 * Math.sin(f + 1); ph = f; amp = 0.55; hy = -0.15 + look(u, 6, sd, 0.25); }
      } else if (a.mode === 'fly') {
        // le harfang en vol : il tourne lentement, bat des ailes par moments, plane le reste du temps
        const th = a.ph0 + a.w * u, burst = sm(0.25, 0.6, Math.sin(u * 0.45 + a.ph0));
        x = a.cx + Math.sin(th) * a.rad; z = a.cz + Math.cos(th) * a.rad; y = a.y0 + 1.6 * Math.sin(th * 2);
        yaw = Math.atan2(Math.cos(th), -Math.sin(th)) + (a.w < 0 ? Math.PI : 0); roll = -Math.sign(a.w) * 0.32; pitch = -0.04 + 0.08 * burst;
        flap = burst * 0.75 * Math.sin(u * 8.5 + a.ph0) + (1 - burst) * 0.07; y += burst * 0.12 * Math.sin(u * 8.5 + a.ph0 + 1.5);
      } else if (a.mode === 'hole') {
        // le phoque du trou de pêche : il sort la tête, regarde autour, replonge
        const c = (u % 15) / 15, up = sm(0.02, 0.1, c) * (1 - sm(0.62, 0.72, c));
        x = a.x; z = a.z; y = gy = a.y - 1.45 + 1.1 * up + 0.05 * Math.sin(u * 1.6); yaw = a.yaw + look(u, 4, sd, 0.6); pitch = -1.2; hp = 0.5; hy = look(u, 2.2, sd + 1, 0.5);
      } else {
        if (a.R) { routeAt(a.R, ((u % a.R.T) + a.R.T) % a.R.T, FAT); x = FAT.x; y = gy = FAT.y; z = FAT.z; yaw = FAT.yaw; amp = FAT.amp; ph = FAT.d * FSP[k].k + a.ph0; }
        else { x = a.x; y = gy = a.y; z = a.z; yaw = a.yaw; }
        const still = 1 - amp; yaw += a.turn * (stepN(u, a.per, sd, 0.3) * 2 - 1) * still;
        if (k === 'penguin') {
          roll = 0.14 * amp * Math.sin(ph) + 0.035 * still * Math.sin(u * 1.3 + a.ph0); pitch = 0.07 * amp; y += 0.03 * amp * Math.abs(Math.sin(ph)); yaw += 0.07 * amp * Math.sin(ph);
          hy = still * look(u, 2.8 + (sd % 3), sd + 1, a.queue != null ? 0.45 : 0.8) + amp * 0.1 * Math.sin(ph * 0.5); hp = still * (a.fish ? 0.35 : -0.08 + 0.18 * (stepN(u, 3.3, sd + 2, 0.4) - 0.5));
          const talk = a.talk ? sm(0.55, 0.85, stepN(u, 2.1, sd + 9, 0.25)) : 0; flap = 0.12 + 0.1 * amp + still * talk * (0.55 + 0.35 * Math.sin(u * 9 + a.ph0));
          if (a.queue != null) y += 0.02 * Math.abs(Math.sin(u * 2.2 + a.ph0)) * sm(0.7, 0.9, stepN(u, 3, sd + 4, 0.3));
        } else if (k === 'bear') {
          roll = 0.035 * amp * Math.sin(ph); y += 0.025 * amp * Math.abs(Math.sin(ph)); hy = amp * 0.14 * Math.sin(ph * 0.5) + still * look(u, 4.5, sd + 1, 0.55); hp = still * (0.1 + 0.4 * sm(0.5, 0.8, stepN(u, 4.2, sd + 5, 0.3))) + amp * 0.12;
        } else if (k === 'fox') {
          y += 0.03 * amp * Math.abs(Math.sin(ph)); pitch = 0.03 * amp * Math.sin(ph * 2); hy = still * look(u, 2.4, sd + 1, 0.9); hp = still * (0.05 + 0.35 * sm(0.6, 0.85, stepN(u, 3.7, sd + 5, 0.25))); tail = 0.35 * Math.sin(u * 2.3 + a.ph0) * still + 0.12 * amp * Math.sin(ph);
        } else if (k === 'hare') {
          const hop = Math.abs(Math.sin(ph)); y += 0.18 * amp * hop; pitch = -0.28 * amp * Math.cos(ph) * Math.sign(Math.sin(ph)); sy = s * (1 + 0.08 * amp * (hop - 0.5)); hy = still * look(u, 1.6, sd + 1, 0.8); hp = -0.1 * still;
        } else if (k === 'deer') {
          const graze = (a.graze == null ? 1 : a.graze) * (1 - sm(0.62, 0.8, stepN(u, 5.5, sd + 5, 0.25))); hp = still * 1.2 * graze + amp * 0.1 * Math.sin(ph); hy = still * (1 - graze) * look(u, 3, sd + 1, 0.7); pitch = still * graze * 0.06; tail = 0.4 * Math.sin(u * 7) * sm(0.85, 0.95, stepN(u, 2, sd + 3, 0.5));
        } else if (k === 'seal') {
          const lift = sm(0.45, 0.75, stepN(u, 4.6, sd + 5, 0.35)); hp = -0.55 * lift + 0.08 * Math.sin(u * 0.9 + a.ph0); hy = look(u, 3.4, sd + 1, 0.45) * (0.3 + 0.7 * lift); tail = 0.35 * Math.max(0, Math.sin(u * 1.1 + a.ph0)) * (1 - amp);
          pitch = -0.05 * lift + 0.08 * amp * Math.sin(ph); sz = s * (1 + 0.06 * amp * Math.sin(ph)); flap = 0.15 + 0.35 * amp * Math.sin(ph) + 0.25 * still * Math.max(0, Math.sin(u * 0.7 + a.ph0)); roll = 0.04 * Math.sin(u * 0.5 + a.ph0);
        } else if (k === 'owl') {
          hy = 1.45 * (stepN(u, 2.6, sd + 1, 0.12) * 2 - 1); hp = -0.12 + 0.24 * stepN(u, 3.1, sd + 2, 0.2); flap = 0.04 + 0.35 * sm(0.9, 0.97, stepN(u, 1.3, sd + 7, 0.5)) * Math.abs(Math.sin(u * 14)); sy = s * (1 + 0.02 * Math.sin(u * 1.7));
        }
        P[i * 4] = ph; P[i * 4 + 1] = amp * (FSP[k].leg || 0);
      }
      if (a.mode === 'skate') { P[i * 4] = ph; P[i * 4 + 1] = amp; }
      putM(M, i, x, y, z, yaw, pitch, roll, sx, sy, sz); P[i * 4 + 2] = hy; P[i * 4 + 3] = hp; Q[i * 4] = flap; Q[i * 4 + 1] = tail;
      if (a.bs) { const hh = FSP[k].hgt * s, w = Math.max(a.bs[0], a.bs[1] * 0.75) * s, off = sl * hh * 0.42; putM(B, a.b, x + Math.sin(syaw) * off, gy + 0.06, z + Math.cos(syaw) * off, syaw, 0, 0, w, 1, w + sl * hh * 0.42); } else B.fill(0, a.b * 16, a.b * 16 + 16);
    }
    for (const m of F.meshes) { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.aPose.needsUpdate = true; m.geometry.attributes.aPose2.needsUpdate = true; }
    F.blob.instanceMatrix.needsUpdate = true;
  }
