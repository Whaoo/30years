/* Sous la banquise — le studio : un animal seul dans l'eau, image fixe (?studio=baleine). */
(function () {
  'use strict';
  const T = window.THREE, AB = window.AB, Q = AB.Q;
  if (!Q.get('studio')) return;
  const E = AB.engine(document.getElementById('c')), scene = E.scene, cam = E.camera;
  const num = (k, d) => (Q.get(k) || d).split(',').map(Number);
  const sun = new T.DirectionalLight(0xfff6e4, 3.4); sun.position.copy(AB.SUN).multiplyScalar(-100); scene.add(sun);
  scene.add(new T.HemisphereLight(0x9fd8ff, 0x052436, 1.25));
  const W = AB.buildWater(E, { studio: true, radius: 260, holes: [{ x: -4, z: 2, r: 30 }], shafts: 70 });
  const name = Q.get('studio'), A = AB.faune[name]({});
  const wr = num('w', '0.5,0.1,-0.12'), wp = num('wp', '0,-10.5,0');
  A.position.set(wp[0], wp[1], wp[2]); A.rotation.set(wr[2], wr[0], wr[1], 'YZX'); scene.add(A);
  const c = num('cam', '11,-14.5,-13,0.3,-10.4,0'); cam.fov = +(Q.get('fov') || 46);
  cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]);
  E.exposure = +(Q.get('exp') || 1.0); scene.fog.color.g = +(Q.get('caus') || 1);
  const fit = () => E.resize(innerWidth, innerHeight, 1); fit();
  window.__frame = (t, ph) => {
    AB.U.uTime.value = t; scene.fog.density = t; if (A.ab.uni) A.ab.uni.value.x = ph === undefined ? t * 1.1 : ph;
    for (let i = 0; i < 4; i++) W.update(1, cam.position);
    E.render();
  };
  window.__frame(+(Q.get('t') || 3), Q.get('ph') ? +Q.get('ph') : undefined);
  window.__ready = true; window.__AB = { E, W, A };
})();
