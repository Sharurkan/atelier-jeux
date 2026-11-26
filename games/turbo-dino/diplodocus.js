// Diplodocus couché le long de la route : on monte sur son museau par une butte de terre, puis on roule
// sur sa tête, son cou, son dos et on redescend par la queue.
// Le modèle (repris de Super Kart Famille, sauropode CC-BY 4.0, couché dans Blender) est plié
// le long de la ligne centrale, élargi en travers, puis on relève la hauteur de son dos
// échantillon par échantillon : c'est elle que suit le kart.
import { THREE } from '@kit/three.js';

export function placeDiplodocus({ scene, track, gltf, widen = 1.9, dirt = '#a8865c' }) {
  if (track.diploStart < 0) return null;
  let mesh = null;
  gltf.scene.traverse((o) => {
    if (o.isMesh && !mesh) mesh = o;
  });
  gltf.scene.updateMatrixWorld(true);
  const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
  geo.computeBoundingBox();
  const b = geo.boundingBox;
  // modèle couché le long de X (tête vers -X), ventre sur y = 0, dos centré sur z = 0
  const N = track.N, step = track.step, i0 = track.diploStart, n = track.diploLen;
  const L = n * step;
  const E = L / (b.max.x - b.min.x); // mètres par unité du modèle
  const pos = geo.attributes.position;
  const S = new Float32Array(pos.count), Lt = new Float32Array(pos.count), Y = new Float32Array(pos.count);
  const v = new THREE.Vector3();
  for (let k = 0; k < pos.count; k++) {
    S[k] = (pos.getX(k) - b.min.x) * E; // la tête (-X) arrive en premier : on monte par le museau
    Lt[k] = pos.getZ(k) * E * widen;
    Y[k] = (pos.getY(k) - b.min.y) * E;
    // pliage le long de la ligne centrale (interpolée entre deux échantillons)
    const f = S[k] / step, a = Math.floor(f), t = f - a;
    const ia = (i0 + Math.max(0, Math.min(n, a))) % N, ic = (ia + 1) % N;
    const x = track.cx[ia] + (track.cx[ic] - track.cx[ia]) * t, z = track.cz[ia] + (track.cz[ic] - track.cz[ia]) * t;
    const nx = track.nx[ia] + (track.nx[ic] - track.nx[ia]) * t, nz = track.nz[ia] + (track.nz[ic] - track.nz[ia]) * t;
    pos.setXYZ(k, x + nx * Lt[k], Y[k], z + nz * Lt[k]);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  // (le pliage peut retourner le sens des triangles : on les affiche des deux côtés)
  const m0 = mesh.material;
  const dino = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({
    map: m0.map, normalMap: m0.normalMap, shininess: 12, specular: 0x1c1a18, side: THREE.DoubleSide,
  }));
  scene.add(dino);

  // hauteur du dos : le plus haut sommet proche de la ligne centrale, par échantillon
  const h = new Float32Array(n + 1);
  for (let k = 0; k < pos.count; k++) {
    if (Math.abs(Lt[k]) > 1.6) continue;
    const s = Math.round(S[k] / step);
    if (s >= 0 && s <= n && Y[k] > h[s]) h[s] = Y[k];
  }
  // trous comblés, lissage, petite marge
  for (let s = 1; s <= n; s++) if (h[s] === 0) h[s] = h[s - 1];
  const sm = new Float32Array(n + 1);
  for (let s = 0; s <= n; s++) {
    let sum = 0, c = 0;
    for (let d = -2; d <= 2; d++) {
      const q = s + d;
      if (q >= 0 && q <= n) {
        sum += h[q];
        c++;
      }
    }
    sm[s] = sum / c + 0.08;
  }
  // au bout de la queue : on rejoint le sol en douceur (côté tête, c'est la butte de terre)
  for (let s = 0; s <= 6; s++) sm[n - s] *= s / 6;
  track.setDiploHeights(sm);

  // butte de terre devant le museau, de la largeur de la voie
  {
    const pos2 = [], m = track.moundLen, w = track.limitAt(i0) + 1.2;
    const P = (i, l, y) => [track.cx[i] + track.nx[i] * l, y, track.cz[i] + track.nz[i] * l];
    for (let k = 0; k <= m; k++) {
      const i = (i0 - k + N) % N, j = (i0 - k - 1 + N) % N;
      const hi = track.hill[i], hj = track.hill[j];
      const q = (a, b2, c, e) => pos2.push(...a, ...b2, ...c, ...b2, ...e, ...c);
      q(P(i, w, hi), P(i, -w, hi), P(j, w, hj), P(j, -w, hj)); // dessus
      for (const s of [1, -1]) q(P(i, s * w, hi), P(i, s * (w + hi * 1.3), 0), P(j, s * w, hj), P(j, s * (w + hj * 1.3), 0)); // flancs
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos2, 3));
    g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: dirt, side: THREE.DoubleSide })));
  }
  return { mesh: dino, heights: sm };
}
