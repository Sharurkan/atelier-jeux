// Animaux de mer réalistes et animés (modèles externes, voir assets/CREDITS.txt) : ils nagent, plongent et sautent près de la route.
import { THREE } from '@kit/three.js';
import { creerBete } from './faune.js';

// [espèce, taille, nombre, écart mini à la route, hauteur du saut, distance parcourue, durée d'un cycle]
const BANCS = {
  plage: [['baleine', 13, 7, 9, 6.5, 30, 9], ['tortue', 2.6, 14, 3, 0, 0, 0]],
  banquise: [['orque', 7.5, 12, 7, 4.6, 20, 6.5], ['baleine', 13, 3, 11, 6, 30, 10]],
};

// Gerbe d'eau : gouttes lancées à l'entrée et à la sortie de l'eau (âge en secondes)
function gerbe(groupe, taille) {
  const n = 70, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([(i * 0.618034) % 1, (i * 0.754878) % 1, (i * 0.56984) % 1], i * 3);
  const age = { value: 9 };
  const o = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3)), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { age, T: { value: taille } },
    vertexShader: `uniform float age, T; varying float al; void main(){ float an = position.x * 6.283, v = .35 + position.y; vec3 p = vec3(cos(an) * v * age * .42 * T, (v * 6.5 * age - 5.5 * age * age) * sqrt(T) * .75, sin(an) * v * age * .42 * T);
      vec4 mv = modelViewMatrix * vec4(p, 1.); al = smoothstep(1.5, .3, age) * step(-.3, p.y); gl_PointSize = min(60., (.12 + .3 * position.z) * T * .3 * (1. + age) * projectionMatrix[1][1] * 500. / max(1., -mv.z)); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'varying float al; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(.95, .98, 1.), al * .75 * smoothstep(.5, .25, d)); }',
  }));
  o.frustumCulled = false;
  o.visible = false;
  groupe.add(o);
  return { o, age };
}

export function creerMer({ groupe, piste, ySol, libre, rng, theme }) {
  const L = [], v = new THREE.Vector3(), av = new THREE.Vector3(), evt = { plouf: null }, places = [];
  for (const [cle, taille, n, ecart, saut, course, duree] of BANCS[theme]) for (let i = 0; i < n; i++) {
    const s = 30 + ((i + rng.range(0.2, 0.8)) / n) * (piste.ligne - 20);
    for (let essai = 0; essai < 14; essai++) {
      const cote = essai % 2 ? 1 : -1, cap = -piste.cap(s) + rng.range(-0.35, 0.35);
      piste.pos(s, cote * (piste.largeur(s) / 2 + ecart + rng.range(0, 5) + essai), 0, v);
      const dx = -Math.sin(cap), dz = -Math.cos(cap);
      let ok = true;
      for (let d = -course; d <= course && ok; d += 4) { ok = libre(v.x + dx * d, v.z + dz * d, ecart * 0.7); if (!course) break; }
      if (!ok) continue;
      const b = creerBete(cle, taille * rng.range(0.85, 1.15));
      b.racine.rotation.order = 'YXZ';
      b.jouer(cle === 'orque' ? 'Swim' : '');
      b.mixer.update(rng.range(0, 2));
      groupe.add(b.racine);
      L.push(Object.assign(b, { cle, taille, s, x: v.x, z: v.z, dx, dz, cap: cap + Math.PI, course,
        // le saut monte à la hauteur de la route, pour passer sous les yeux du joueur
        saut: saut && Math.max(saut, Math.min(13, piste.y(s) - ySol - 0.5)), duree, ph: rng.range(0, 1), eau: saut ? gerbe(groupe, taille) : null, haut: false, t0: -9, t1: -99 }));
      // rien dans l'eau là où elle nage
      for (let d = -course * 0.65; d <= course * 0.65; d += 5) { places.push([v.x + dx * d, v.z + dz * d, saut ? taille * 0.35 : 3.8]); if (!course) break; }
      break;
    }
  }
  let avant = 0;
  return {
    evt, places, betes: L,
    dessine(t, camera, joueur) {
      const dt = Math.min(0.1, Math.max(0, t - avant));
      avant = t;
      camera.getWorldDirection(av);
      for (const b of L) {
        const devant = (b.x - camera.position.x) * av.x + (b.z - camera.position.z) * av.z, loin = Math.hypot(b.x - camera.position.x, b.z - camera.position.z);
        const voit = loin < 150 && devant > -24;
        b.racine.visible = voit;
        if (b.eau) b.eau.o.visible = voit && b.eau.age.value < 1.5;
        if (!voit) continue;
        b.mixer.update(dt);
        const r = b.racine;
        if (!b.saut) {
          // tortue : nage en rond, la carapace affleure
          const a = t * 0.22 + b.ph * 6.28;
          r.position.set(b.x + Math.sin(a) * 2.6, ySol - 0.12 + Math.sin(t * 1.3 + b.ph * 9) * 0.1, b.z + Math.cos(a) * 2.6);
          r.rotation.y = a + Math.PI / 2;
          continue;
        }
        // elle saute quand la boule approche (juste devant elle), puis recommence tant qu'elle est en vue ; f va de 0 (sous l'eau) à 1 (replongée)
        const reste = b.s - joueur;
        if (t < b.t1 || (t - b.t1 > b.duree && reste > 16 && reste < 44 + b.ph * 26)) b.t1 = t;
        const f = (t - b.t1) / (b.duree * 0.42), d = (Math.min(1, f) - 0.5) * b.course;
        const fond = -b.taille * 0.26, y = f < 1 ? fond + (b.saut - fond) * 4 * f * (1 - f) : fond - 4 * Math.min(1, (f - 1) * 2);
        r.position.set(b.x + b.dx * d, ySol + y, b.z + b.dz * d);
        r.rotation.set(f < 1 ? -Math.atan2((b.saut - fond) * 4 * (1 - 2 * f), b.course) : 0, b.cap, f < 1 ? 0.5 * Math.sin(f * Math.PI) : 0);
        const haut = f < 1 && y > -b.taille * 0.12;
        if (haut !== b.haut) {
          b.haut = haut; b.t0 = t;
          b.eau.o.position.set(r.position.x, ySol + 0.1, r.position.z);
          if (loin < 70) evt.plouf?.(loin);
        }
        b.eau.age.value = t < b.t0 ? 9 : t - b.t0;
      }
    },
    jeter() { groupe.traverse((o) => o.isSkinnedMesh && o.skeleton.dispose()); },
  };
}
