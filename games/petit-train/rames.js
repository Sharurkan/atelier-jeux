// Trains de voyageurs à quai dans les grandes gares, sur les voies que ni nous ni le train croisé n'empruntons.
import { THREE } from '@kit/three.js';

const CAR_L = 26.4;
export function createRames({ scene, line, track, gares, modeles, low }) {
  const F = {};
  const liste = [];
  line.stations.forEach((st, si) => {
    const R = gares.reseau[si];
    if (!R || R.quais.length < 3 || !R.axe) return;
    let k = 0;
    R.quais.forEach(({ q }, i) => [-1, 1].forEach((b) => {
      if (!q.bords[b < 0 ? 0 : 1]) return;
      const lat = (u) => { const e = gares.bords(q, Math.max(q.pts[0][0], Math.min(q.pts[q.pts.length - 1][0], u))); return b < 0 ? e[0] - 1.66 : e[1] + 1.66; };
      const n = 3 + ((si + i) % 2);
      const u0 = Math.max(q.pts[0][0] + 5, Math.min(q.pts[q.pts.length - 1][0] - 6 - n * CAR_L, R.axe.u - 46 + ((i * 37) % 60)));
      if (u0 + n * CAR_L > q.pts[q.pts.length - 1][0] - 2) return;
      // voie libre : pas la nôtre, pas celle du train croisé, et bien une voie
      for (let u = u0; u <= u0 + n * CAR_L; u += 8) { const l = lat(u); if (Math.abs(l) < 6 || Math.abs(l - track.lat2(u)) < 3.2 || !track.voies(u).some((v) => Math.abs(v - l) < 0.9)) return; }
      if (liste.some((r) => r.gare === si && Math.abs(r.lat(u0) - lat(u0)) < 3)) return;
      if (k++ % 2) return; // une voie sur deux reste vide
      liste.push({ gare: si, quai: i, bord: b, u: u0, n, lat });
    }));
  });
  const MAX = 10;
  const [motrices, voitures] = ['motrice', 'voiture'].map((nom) => {
    const m = new THREE.InstancedMesh(modeles.train.geo[nom], modeles.train.mat, MAX);
    m.frustumCulled = false; m.castShadow = !low; m.receiveShadow = true; m.count = 0; m.visible = false;
    m.userData.roulant = true;
    scene.add(m);
    return m;
  });
  const m4 = new THREE.Matrix4(); const q4 = new THREE.Quaternion(); const p3 = new THREE.Vector3(); const UN = new THREE.Vector3(1, 1, 1); const UP = new THREE.Vector3(0, 1, 0);
  let vue = -2;
  function update(gare) { // gare active de la foule
    if (gare === vue) return;
    vue = gare;
    motrices.count = voitures.count = 0;
    for (const r of liste) {
      if (r.gare !== gare) continue;
      for (let i = 0; i < r.n; i++) {
        const u = r.u + (i + 0.5) * CAR_L;
        track.frame(u, F);
        const l = r.lat(u);
        const cap = F.yaw - Math.atan((r.lat(u + 9) - r.lat(u - 9)) / 18);
        m4.compose(p3.set(F.x + F.rx * l, 0, F.z + F.rz * l), q4.setFromAxisAngle(UP, cap + (i === 0 ? Math.PI : 0)), UN);
        const m = i === 0 || i === r.n - 1 ? motrices : voitures;
        if (m.count < MAX) m.setMatrixAt(m.count++, m4);
      }
    }
    for (const m of [motrices, voitures]) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }
  }
  return { liste, update };
}
