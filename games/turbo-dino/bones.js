// Ossements de dinosaures dans le désert du virage est : arches de côtes au-dessus de la route,
// crânes géants de T-rex et de tricératops, colonnes vertébrales à moitié enterrées, os épars.
// Tout en formes simples fusionnées, une couleur d'os : 4 draw calls pour tout le cimetière.
import { THREE } from '@kit/three.js';
import { paint, mergeGeometries } from './models.js';

export function createBones({ scene, track, look, rng, from, to, heightAt, isDesert, avoid = () => false }) {
  const N = track.N, span = (to - from + N) % N;
  const B = look.bone, D = look.boneDark;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3();
  const UP = THREE.Object3D.DEFAULT_UP;
  const P = (i, lat) => [track.cx[i] + track.nx[i] * lat, track.cz[i] + track.nz[i] * lat];

  // ---------- côtes géantes en arches au-dessus de la route (une cage thoracique) ----------
  if (!avoid(track.cx[(from + Math.round(span * 0.5)) % N], track.cz[(from + Math.round(span * 0.5)) % N])) {
    const parts = [];
    const w = track.wallAt + 2.5;
    const i0 = (from + Math.round(span * 0.5)) % N;
    for (let k = 0; k < 7; k++) {
      const i = (i0 + k * 4) % N;
      const r = w * (1 - Math.abs(k - 3) * 0.06);
      const rib = new THREE.TorusGeometry(r, 0.55 - Math.abs(k - 3) * 0.04, 6, 20, Math.PI);
      const yaw = Math.atan2(track.nx[i], track.nz[i]);
      rib.scale(1, 1.25, 1).rotateY(yaw - Math.PI / 2).translate(track.cx[i], track.hill[i] - 0.5, track.cz[i]);
      parts.push(paint(rib, B));
    }
    // colonne vertébrale au-dessus (le long du sommet des côtes)
    for (let k = -1; k <= 7; k++) {
      const i = (i0 + k * 4) % N;
      const v = new THREE.CylinderGeometry(0.9, 0.9, 1.6, 8).rotateZ(Math.PI / 2).rotateY(track.ang[i] + Math.PI / 2);
      v.translate(track.cx[i], track.hill[i] + w * 1.25 - 0.3, track.cz[i]);
      parts.push(paint(v, D));
    }
    scene.add(new THREE.Mesh(mergeGeometries(parts), mat));
  }

  // ---------- crâne de T-rex géant (posé au bord de la route, gueule ouverte) ----------
  const skull = (s) => mergeGeometries([
    paint(new THREE.SphereGeometry(1, 10, 8).scale(1.4, 1.1, 2.3).translate(0, 1.6, 0), B), // boîte crânienne + museau
    paint(new THREE.SphereGeometry(0.42, 8, 6).translate(0.95, 2.1, 0.5), D), // orbites
    paint(new THREE.SphereGeometry(0.42, 8, 6).translate(-0.95, 2.1, 0.5), D),
    paint(new THREE.SphereGeometry(0.3, 6, 4).translate(0.5, 1.6, 2.1), D), // narines
    paint(new THREE.SphereGeometry(0.3, 6, 4).translate(-0.5, 1.6, 2.1), D),
    paint(new THREE.BoxGeometry(2.0, 0.45, 3.6).rotateX(0.45).translate(0, 0.35, 0.9), B), // mâchoire ouverte
    ...Array.from({ length: 10 }, (_, k) => {
      const t = k / 9, x = (t - 0.5) * 1.9, z = 1.0 + Math.cos((t - 0.5) * 2.4) * 1.2;
      return paint(new THREE.ConeGeometry(0.13, 0.55, 4).rotateX(Math.PI).translate(x, 0.95, z), '#fffaf0');
    }),
  ]).scale(s, s, s);
  // ---------- crâne de tricératops (collerette + cornes) ----------
  const trice = (s) => mergeGeometries([
    paint(new THREE.SphereGeometry(1, 10, 8).scale(1.1, 1, 1.8).translate(0, 1.2, 0), B),
    paint(new THREE.CylinderGeometry(2.4, 2.4, 0.3, 14, 1, false, -Math.PI * 0.8, Math.PI * 1.6).rotateX(Math.PI / 2 - 0.35).translate(0, 2.2, -1.0), B),
    paint(new THREE.ConeGeometry(0.22, 2.2, 6).rotateX(-1.1).translate(0.6, 2.4, 0.8), '#fffaf0'),
    paint(new THREE.ConeGeometry(0.22, 2.2, 6).rotateX(-1.1).translate(-0.6, 2.4, 0.8), '#fffaf0'),
    paint(new THREE.ConeGeometry(0.18, 0.9, 6).rotateX(-0.6).translate(0, 1.6, 1.9), '#fffaf0'),
    paint(new THREE.SphereGeometry(0.3, 6, 4).translate(0.55, 1.7, 0.4), D),
    paint(new THREE.SphereGeometry(0.3, 6, 4).translate(-0.55, 1.7, 0.4), D),
  ]).scale(s, s, s);
  {
    const parts = [];
    const put = (geo, i, lat, sink = 0.4) => {
      const [x, z] = P(i, lat);
      const g = geo.rotateY(Math.atan2(track.cx[i] - x, track.cz[i] - z) + rng.range(-0.4, 0.4)); // il regarde la route
      if (avoid(x, z)) return;
      g.translate(x, heightAt(x, z) - sink, z);
      parts.push(g);
    };
    put(skull(2.4), (from + Math.round(span * 0.12)) % N, track.wallAt + 9);
    put(trice(2.0), (from + Math.round(span * 0.62)) % N, -(track.wallAt + 8));
    put(skull(1.6), (from + Math.round(span * 0.85)) % N, track.wallAt + 12, 0.9);
    scene.add(new THREE.Mesh(mergeGeometries(parts), mat));
  }

  // ---------- colonnes vertébrales à moitié enterrées (sinueuses) ----------
  {
    const parts = [];
    for (let c = 0; c < 4; c++) {
      const i = (from + Math.round(span * (0.15 + c * 0.22))) % N;
      const side = c % 2 ? 1 : -1;
      const [bx, bz] = P(i, side * (track.wallAt + 16 + rng.range(0, 14)));
      const a0 = rng.range(0, Math.PI * 2);
      for (let k = 0; k < 14; k++) {
        const a = a0 + Math.sin(k * 0.45) * 0.5, d = k * 1.5;
        const x = bx + Math.cos(a) * d, z = bz + Math.sin(a) * d, s = 1 - k / 18;
        if (avoid(x, z)) continue;
        const y = heightAt(x, z);
        parts.push(paint(new THREE.CylinderGeometry(0.55 * s, 0.55 * s, 1.0, 7).rotateZ(Math.PI / 2).rotateY(-a).translate(x, y + 0.1, z), B));
        parts.push(paint(new THREE.ConeGeometry(0.22 * s, 1.1 * s, 5).translate(x, y + 0.9 * s, z), B)); // épine dorsale
        if (k < 8 && k % 2 === 0) {
          // côtes qui sortent du sable
          for (const sd of [1, -1]) {
            const rib = new THREE.TorusGeometry(1.8 * s, 0.13, 4, 8, Math.PI * 0.55).rotateY(-a + Math.PI / 2).rotateZ(sd * 0.3);
            parts.push(paint(rib.translate(x + Math.sin(a) * sd * 0.6, y - 0.3, z - Math.cos(a) * sd * 0.6), B));
          }
        }
      }
    }
    scene.add(new THREE.Mesh(mergeGeometries(parts), mat));
  }

  // ---------- os épars (fémurs) : 1 InstancedMesh ----------
  {
    const femur = mergeGeometries([
      paint(new THREE.CylinderGeometry(0.22, 0.22, 3.2, 6).rotateZ(Math.PI / 2), B),
      paint(new THREE.SphereGeometry(0.42, 6, 5).translate(1.7, 0, 0.18), B),
      paint(new THREE.SphereGeometry(0.42, 6, 5).translate(1.7, 0, -0.18), B),
      paint(new THREE.SphereGeometry(0.42, 6, 5).translate(-1.7, 0, 0.18), B),
      paint(new THREE.SphereGeometry(0.42, 6, 5).translate(-1.7, 0, -0.18), B),
    ]);
    const spots = [];
    for (let guard = 0; spots.length < 45 && guard < 4000; guard++) {
      const i = (from + Math.floor(rng.range(0, span))) % N;
      const lat = rng.sign() * rng.range(track.wallAt + 3, track.wallAt + 40);
      const [x, z] = P(i, lat);
      if (isDesert(x, z) && !avoid(x, z)) spots.push([x, z]);
    }
    const m = new THREE.InstancedMesh(femur, mat, spots.length);
    spots.forEach(([x, z], k) => {
      tmpQ.setFromAxisAngle(UP, rng.range(0, 6.28));
      const s = rng.range(0.7, 1.6);
      m.setMatrixAt(k, tmpM.compose(tmpV.set(x, heightAt(x, z) + 0.15, z), tmpQ, tmpS.setScalar(s)));
    });
    m.computeBoundingSphere();
    scene.add(m);
  }
}
