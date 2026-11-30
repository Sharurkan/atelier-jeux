// Habillage du pont en tronc : racines arrachées au début, souche cassée à la fin, rochers qui le
// soutiennent là où il est haut, champignons en console sur les flancs, lianes qui pendent dessous.
// Renvoie aussi les places des ptéranodons posés sur le tronc (dinos.js les fait s'envoler).
import { THREE } from '@kit/three.js';
import { mergeGeometries, paint } from './models.js';
import { prepareModels, HEIGHTS } from './vegetation.js';

export const TRUNKDECO = { fungi: 60, lianas: 140, perch: 5 };

export function decorateTrunk({ scene, track, trunkMesh, look, rng, heightAt, realGltf, from, to, thick = 6 }) {
  const N = track.N, n = (to - from + N) % N, W = track.wallAt + 1.6;
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpE = new THREE.Euler();
  const P = (i, lat, y) => new THREE.Vector3(track.cx[i] + track.nx[i] * lat, y, track.cz[i] + track.nz[i] * lat);
  const tan = (i) => {
    const j = (i + 1) % N;
    return new THREE.Vector3(track.cx[j] - track.cx[i], 0, track.cz[j] - track.cz[i]).normalize();
  };
  // point de la surface du tronc : lancer de rayon depuis le dehors vers l'axe (à l'échantillon i, angle a)
  const ray = new THREE.Raycaster(), hits = [];
  trunkMesh.geometry.computeBoundingBox();
  const surface = (i, a) => {
    const h = track.hill[i], yc = h - thick * 0.5;
    const dir = new THREE.Vector3(-track.nx[i] * Math.cos(a), -Math.sin(a), -track.nz[i] * Math.cos(a));
    const o = P(i, 0, yc).addScaledVector(dir, -30);
    ray.set(o, dir);
    ray.far = 30;
    hits.length = 0;
    ray.intersectObject(trunkMesh, false, hits);
    return hits.length ? { p: hits[0].point, n: dir.clone().negate() } : null;
  };
  const woodMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
  const parts = [];
  const tube = (pts, r0, r1, color, seg = 10) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const g = new THREE.TubeGeometry(curve, seg, 1, 7, false);
    const pa = g.attributes.position, c = new THREE.Vector3();
    for (let k = 0; k < pa.count; k++) {
      const u = Math.floor(k / 8) / seg, p = curve.getPoint(u);
      c.fromBufferAttribute(pa, k).sub(p).multiplyScalar(r0 + (r1 - r0) * u).add(p);
      pa.setXYZ(k, c.x, c.y, c.z);
    }
    parts.push(paint(g, color));
  };

  // ---------- racines arrachées au début : elles sortent des deux flancs du tronc, vers l'extérieur
  // (jamais sur la route : le début du tronc est dans la montée, juste à la sortie du T-rex couché)
  {
    for (let k = 0; k < 10; k++) {
      const side = k % 2 ? 1 : -1, i = (from + 2 + Math.floor(k / 2) * 5) % N, t = tan(i);
      const h = track.hill[i];
      const start = P(i, side * (W * 0.85), Math.max(0.3, h - thick * 0.45));
      const dir = new THREE.Vector3(track.nx[i] * side, 0.15 + rng.next() * 0.35, track.nz[i] * side).addScaledVector(t, (rng.next() - 0.7) * 0.8).normalize();
      const len = 5 + rng.next() * 5, pts = [start];
      for (let q = 1; q <= 3; q++) {
        dir.y -= 0.3;
        pts.push(pts[q - 1].clone().addScaledVector(dir, len / 3));
      }
      pts[3].y = Math.min(pts[3].y, heightAt(pts[3].x, pts[3].z) - 0.3);
      tube(pts, 0.9, 0.12, k % 3 ? look.deadWood : look.deadWood2);
    }
  }
  // ---------- souche cassée au bout de la fin (échardes de bois) ----------
  {
    const i = to, t = tan(i), h = track.hill[i];
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * Math.PI * 2, r = W * 0.75;
      const x = Math.cos(a) * r, y = Math.sin(a) * thick * 0.45;
      // (le tronc finit au ras du sol : une écharde sur la largeur de la route la traverserait)
      if (Math.abs(x) < track.wallAt + 0.5) continue;
      const p = P(i, x, h - thick * 0.5 + y).addScaledVector(t, 0.5);
      const g = new THREE.ConeGeometry(0.9 + rng.next() * 0.6, 2 + rng.next() * 3, 5);
      g.rotateX(Math.PI / 2).rotateY(Math.atan2(t.x, t.z)).translate(p.x + t.x * 1.2, p.y, p.z + t.z * 1.2);
      parts.push(paint(g, k % 3 ? look.deadWood2 : '#c9b08a'));
    }
  }
  // ---------- champignons en console sur les flancs (là où le tronc est haut) ----------
  {
    const shelf = new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.28, 1);
    for (let k = 0; k < TRUNKDECO.fungi; k++) {
      const i = (from + Math.floor(rng.next() * n)) % N;
      if (track.hill[i] < 2) continue;
      const side = rng.sign(), a = side > 0 ? rng.range(-0.5, 0.35) : Math.PI - rng.range(-0.5, 0.35);
      const hit = surface(i, a);
      if (!hit) continue;
      const cnt = 2 + Math.floor(rng.next() * 3);
      for (let q = 0; q < cnt; q++) {
        const r = 0.25 + rng.next() * 0.35;
        const g = shelf.clone().scale(r, r, r * 0.8);
        const p = hit.p.clone().addScaledVector(hit.n, r * 0.4).add(new THREE.Vector3(0, -q * r * 0.7, 0));
        p.x += (rng.next() - 0.5) * 0.6;
        p.z += (rng.next() - 0.5) * 0.6;
        g.translate(p.x, p.y, p.z);
        parts.push(paint(g, rng.next() < 0.5 ? '#c9a46e' : '#a97f4f'));
      }
    }
  }
  // ---------- lianes qui pendent sous le tronc ----------
  let lianaCount = 0;
  {
    for (let k = 0; k < TRUNKDECO.lianas; k++) {
      const i = (from + Math.floor(rng.next() * n)) % N, h = track.hill[i];
      if (h < 6) continue;
      const hit = surface(i, -Math.PI / 2 + (rng.next() - 0.5) * 1.6);
      if (!hit) continue;
      const top = hit.p.clone();
      const room = top.y - Math.max(0, heightAt(top.x, top.z)) - 2.8; // (jamais jusqu'au sol ni aux karts du dessous)
      if (room < 1) continue;
      const len = Math.min(room, 1.5 + rng.next() * 3.5);
      const bow = (rng.next() - 0.5) * 0.8;
      tube([top, top.clone().add(new THREE.Vector3(bow, -len * 0.5, bow * 0.5)), top.clone().add(new THREE.Vector3(bow * 0.4, -len, 0))], 0.16, 0.08, rng.next() < 0.5 ? '#4f7a2e' : '#6b8f3a', 6);
      lianaCount++;
      // touffe de feuilles au bout
      for (let q = 0; q < 3; q++) {
        const leaf = new THREE.PlaneGeometry(0.22, 0.5).rotateY(q * 2.1).rotateX(0.4).translate(top.x + bow * 0.4, top.y - len + q * 0.3, top.z);
        parts.push(paint(leaf, q % 2 ? '#5d8a33' : '#4a7a2a'));
      }
    }
  }
  scene.add(new THREE.Mesh(mergeGeometries(parts), woodMat));

  // ---------- rochers qui soutiennent le tronc (là où il est haut, hors de toute route) ----------
  const models = prepareModels(realGltf);
  {
    const spots = [];
    for (let k = 20; k < n - 20; k += 26) {
      const i = (from + k) % N, h = track.hill[i];
      if (h < 6) continue;
      const p = P(i, 0, 0);
      // (pas sur l'autre route qui passe dessous)
      let blocked = false;
      for (let j = 0; j < N; j += 3) {
        if (Math.abs(((j - i + N + N / 2) % N) - N / 2) < 40) continue;
        if (track.hill[j] > 1) continue;
        if (Math.hypot(track.cx[j] - p.x, track.cz[j] - p.z) < track.wallAt + 16) { blocked = true; break; }
      }
      if (blocked) continue;
      const g = heightAt(p.x, p.z), rh = h - thick * 0.75 - g;
      if (rh < 2) continue;
      spots.push({ x: p.x, z: p.z, h: rh, a: rng.next() * 6.283, w: W * 1.1 });
    }
    const md = models.Gros_Rocher;
    if (md && spots.length) {
      for (const { geo, mat } of md.pieces) {
        const m = new THREE.MeshLambertMaterial({ map: mat.map, normalMap: mat.normalMap, color: '#c9c0ae' });
        const im = new THREE.InstancedMesh(geo, m, spots.length);
        spots.forEach((p, k) => {
          tmpQ.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, p.a);
          const sx = p.w / Math.max(0.3, md.radius * 2);
          im.setMatrixAt(k, tmpM.compose(tmpV.set(p.x, heightAt(p.x, p.z) - 2.5, p.z), tmpQ, tmpS.set(sx, (p.h + 3) * 1.15, sx * 0.8)));
        });
        im.computeBoundingSphere();
        scene.add(im);
      }
    }
  }

  // ---------- places des ptéranodons posés (sur le dos du tronc, au bord) ----------
  const perch = [];
  for (let k = 0; k < TRUNKDECO.perch; k++) {
    const i = (from + Math.round(n * (0.35 + k * 0.06))) % N, h = track.hill[i];
    const s = k % 2 ? 1 : -1, lat = s * (track.half - 0.5);
    const p = P(i, lat, h);
    perch.push({ i, x: p.x, z: p.z, y: h + 0.1, ang: track.ang[i] + s * 1.2, nx: track.nx[i] * s, nz: track.nz[i] * s });
  }
  return { perch, lianaCount };
}
