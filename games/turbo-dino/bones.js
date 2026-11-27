// Fossiles du désert : vrais squelettes (T-rex « Tyrannosaurus Rex skeleton », Rigsters, CC-BY ;
// tricératops « Animated triceratops skeleton », Zacxophone, CC0 ; voir assets/CREDITS.txt),
// allégés dans Blender, couchés et à moitié enterrés dans le sable. Une InstancedMesh par modèle.
import { THREE } from '@kit/three.js';

export const FOSSILS = {
  trex: { count: 3, scale: [2.2, 2.8], lat: [10, 40] }, // squelette de 8,2 m (x2,2 à 2,8)
  trice: { count: 5, scale: [1.6, 2.2], lat: [6, 38] }, // squelette de 5,9 m
  sink: 0.3, // part de la hauteur sous le sable
};

export function createBones({ scene, track, look, rng, from, to, heightAt, isDesert, avoid = () => false, trexGltf, triceGltf }) {
  const N = track.N, span = (to - from + N) % N;
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpE = new THREE.Euler();

  /** Géométrie du modèle (une pièce), éventuellement couchée sur le flanc, posée sur y = 0. */
  const prepare = (gltf, roll) => {
    let src = null;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => {
      if (o.isMesh && !src) src = o;
    });
    const g = src.geometry.clone().applyMatrix4(src.matrixWorld);
    if (roll) g.rotateZ(roll);
    g.computeBoundingBox();
    const b = g.boundingBox;
    g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
    g.computeBoundingBox();
    const m = new THREE.MeshLambertMaterial({ map: src.material.map ?? null, color: look.fossil, side: THREE.DoubleSide });
    m.color.multiplyScalar(2.2); // (les textures d'os sont très sombres)
    return { geo: g, mat: m, h: g.boundingBox.max.y };
  };
  const models = {
    trex: prepare(trexGltf, Math.PI / 2 * 0.92), // couché sur le flanc
    trice: prepare(triceGltf, 0), // (déjà tombé : dernière image de son animation)
  };

  const placed = [];
  for (const key of ['trex', 'trice']) {
    const F = FOSSILS[key], md = models[key], list = [];
    for (let guard = 0; list.length < F.count && guard < 600; guard++) {
      const i = (from + Math.floor(rng.next() * span)) % N;
      const lat = (rng.next() < 0.5 ? -1 : 1) * (track.wallAt + F.lat[0] + rng.next() * (F.lat[1] - F.lat[0]));
      const x = track.cx[i] + track.nx[i] * lat, z = track.cz[i] + track.nz[i] * lat;
      if (!isDesert(x, z) || avoid(x, z)) continue;
      if (track.clearance(x, z) - track.wallAt < F.lat[0] - 2) continue;
      if (placed.some((p) => Math.hypot(p[0] - x, p[1] - z) < 26)) continue;
      const s = F.scale[0] + rng.next() * (F.scale[1] - F.scale[0]), a = rng.next() * 6.283;
      // tout le squelette (de la tête au bout de la queue) doit rester loin de la route et dans le désert
      const bb = md.geo.boundingBox, ca = Math.cos(a), sa = Math.sin(a);
      let ok = true;
      for (let q = 0; q <= 8 && ok; q++) {
        const lz = (bb.min.z + (bb.max.z - bb.min.z) * (q / 8)) * s;
        for (const lx of [bb.min.x * s, 0, bb.max.x * s]) {
          const px = x + lx * ca + lz * sa, pz = z - lx * sa + lz * ca;
          if (track.clearance(px, pz) - track.wallAt < 4 || avoid(px, pz) || !isDesert(px, pz)) { ok = false; break; }
        }
      }
      if (!ok) continue;
      placed.push([x, z]);
      list.push({ x, z, s, a, tilt: (rng.next() - 0.5) * 0.15 });
    }
    if (!list.length) continue;
    const im = new THREE.InstancedMesh(md.geo, md.mat, list.length);
    list.forEach((p, k) => {
      tmpQ.setFromEuler(tmpE.set(p.tilt, p.a, 0, 'YXZ'));
      im.setMatrixAt(k, tmpM.compose(tmpV.set(p.x, heightAt(p.x, p.z) - md.h * p.s * FOSSILS.sink, p.z), tmpQ, tmpS.setScalar(p.s)));
    });
    im.computeBoundingSphere();
    scene.add(im);
  }
}
