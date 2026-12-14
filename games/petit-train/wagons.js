// Rames de marchandises garées sur les voies de service des triages (Mons, Saint-Ghislain, Tournai).
// Position fixe (même hasard à chaque partie), jamais sur une voie à quai ni sur un aiguillage.
import { THREE } from '@kit/three.js';
import { box, cyl, merge } from './decor.js';
import { hash2 } from './sol.js';

const PAS = 14.6; // m d'un wagon au suivant

const chassis = (c = '#3b3836') => [
  box(2.6, 0.28, 13.2, 0, 1.75, 0, c),
  ...[-4.6, 4.6].flatMap((z) => [box(2, 0.5, 2.6, 0, 1.25, z, '#2b2928'), ...[-0.9, 0.9].flatMap((d) => [-0.74, 0.74].map((x) => cyl(0.44, 0.44, 0.13, 0, 0, 0, '#4a4542', 10).rotateZ(Math.PI / 2).translate(x, 1.16, z + d)))]),
  ...[-6.85, 6.85].flatMap((z) => [-0.87, 0.87].map((x) => box(0.4, 0.4, 0.5, x, 1.78, z, '#5b5652'))),
];
const MODELES = [
  () => merge([...chassis(), box(2.8, 2.5, 13, 0, 3.15, 0, '#54332a'), box(2.86, 0.14, 13.06, 0, 4.38, 0, '#4a2a20'), box(2.5, 0.05, 12.6, 0, 4.42, 0, '#6b6259'), ...[-6, -4, -2, 0, 2, 4, 6].map((z) => box(2.94, 2.4, 0.14, 0, 3.15, z, '#472a22'))]), // tombereau
  () => merge([...chassis('#34373a'), cyl(1.36, 1.36, 12, 0, 0, 0, '#9ba1a5', 14).rotateX(Math.PI / 2).translate(0, 3.25, 0), cyl(1.4, 1.4, 1.1, 0, 0, 0, '#c4803a', 14).rotateX(Math.PI / 2).translate(0, 3.25, 0), cyl(0.4, 0.4, 0.4, 0, 4.75, 0, '#83898d'), box(0.7, 0.06, 11, 0, 4.7, 0, '#5e6367')]), // citerne
  () => merge([...chassis(), box(2.8, 2.7, 13, 0, 3.25, 0, '#7d7a74'), box(2.3, 0.35, 13, 0, 4.72, 0, '#5f5d59'), box(2.9, 2.5, 3.2, 0, 3.2, 1.6, '#6c6963'), ...[-5, -3, 5].map((z) => box(2.9, 2.6, 0.12, 0, 3.25, z, '#5f5d59'))]), // couvert
  () => merge([...chassis('#2f4a68'), box(2.44, 2.6, 6.06, 0, 3.22, -3.2, '#2f5f8f'), box(2.44, 2.6, 6.06, 0, 3.22, 3.2, '#a5482f'), ...[-5.4, -4.3, -3.2, -2.1, -1, 1, 2.1, 3.2, 4.3, 5.4].map((z) => box(2.5, 2.4, 0.3, 0, 3.22, z, z < 0 ? '#28527c' : '#8d3c27'))]), // conteneurs
];

export function createWagons({ scene, line, track, voies, opts }) {
  const V = line.arr.voies;
  const I = line.arr.voiesIdx;
  const L = {};
  const zones = line.stations.filter((s) => ['Mons', 'Saint-Ghislain', 'Tournai'].includes(s.name)).map((s) => s.u);
  const liste = [];
  const aQuai = (u, lat) => line.quais.some((q) => q.pts[0][0] < u + 60 && q.pts[q.pts.length - 1][0] > u - 60 && q.pts.some((p) => Math.abs(p[0] - u) < 30 && (Math.abs(p[1] - lat) < 3 || Math.abs(p[2] - lat) < 3)));
  for (let k = 0; k < I.length; k += 3) {
    if ((I[k + 2] & 7) !== 3) continue;
    const a = I[k];
    const n = I[k + 1];
    let s = 0;
    let suite = 0; // wagons restants de la rame
    let type = 0;
    let prochain = 30 + hash2(k, 3) * 120;
    for (let j = a + 1; j < a + n; j++) {
      const p = (j - 1) * 5;
      const l = Math.hypot(V[p + 5] - V[p], V[p + 6] - V[p + 1]);
      while (prochain < s + l) {
        const t = (prochain - s) / l;
        const x = V[p] + (V[p + 5] - V[p]) * t;
        const z = V[p + 1] + (V[p + 6] - V[p + 1]) * t;
        track.locate(x, z, L);
        if (suite <= 0) { // nouvelle rame, ou voie laissée vide
          suite = 4 + Math.floor(hash2(k, j) * 14);
          type = Math.floor(hash2(j, k + 7) * 4);
          if (hash2(j + 5, k) < 0.45) type = -1;
        }
        const libre = type >= 0 && Math.abs(L.lat) > 10 && zones.some((u) => Math.abs(u - L.u) < 1300)
          && [-9, 0, 9].every((d) => { const c = voies.coupe(L.u + d); return c.length >= 5 && c.filter((o) => Math.abs(o - L.lat) < 3.6).length <= 1; })
          && !aQuai(L.u, L.lat);
        if (libre) liste.push({ u: L.u, x, y: V[p + 2] + (V[p + 7] - V[p + 2]) * t, z, yaw: Math.atan2(-(V[p + 5] - V[p]), -(V[p + 6] - V[p + 1])), type });
        suite--;
        if (suite <= 0) prochain += 60 + hash2(j, k) * 200;
        prochain += PAS;
      }
      s += l;
    }
  }
  const MAX = opts.low ? 24 : 70;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.1 });
  const mailles = MODELES.map((f) => { const m = new THREE.InstancedMesh(f(), mat, MAX); m.frustumCulled = false; m.count = 0; m.castShadow = !opts.low; m.receiveShadow = true; m.userData.roulant = true; scene.add(m); return m; });
  const m4 = new THREE.Matrix4();
  const q4 = new THREE.Quaternion();
  const p3 = new THREE.Vector3();
  const UN = new THREE.Vector3(1, 1, 1);
  const UP = new THREE.Vector3(0, 1, 0);
  liste.sort((p, q) => p.u - q.u);
  function update(u) {
    for (const m of mailles) m.count = 0;
    for (const w of liste) {
      if (w.u < u - 60 || w.u > u + (opts.low ? 500 : 900)) continue;
      const m = mailles[w.type];
      if (m.count >= MAX) continue;
      m.setMatrixAt(m.count++, m4.compose(p3.set(w.x, w.y, w.z), q4.setFromAxisAngle(UP, w.yaw), UN));
    }
    for (const m of mailles) { m.instanceMatrix.needsUpdate = true; m.visible = m.count > 0; }
  }
  return { update, liste };
}
