// Pont en tronc d'arbre géant : « Mossy old tree log » (Julian Malik, CC-BY 4.0, voir assets/CREDITS.txt).
// Le tronc est couché le long de la portion haute de la route (le pont), plié pour suivre le virage,
// élargi pour porter toute la chaussée : on roule sur son dos, la route du dessous passe sous lui.
import { THREE } from '@kit/three.js';

export function placeTrunk({ scene, track, gltf, from, to, thick = 6 }) {
  const N = track.N, n = (to - from + N) % N;
  // géométrie du modèle dans le repère monde du fichier
  let mesh = null;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (o.isMesh && !mesh) mesh = o;
  });
  const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
  const pos = geo.attributes.position, cnt = pos.count;
  // axe principal (dans le plan horizontal) : analyse en composantes principales
  let mx = 0, mz = 0, my = 0;
  for (let k = 0; k < cnt; k++) {
    mx += pos.getX(k);
    mz += pos.getZ(k);
    my += pos.getY(k);
  }
  mx /= cnt;
  mz /= cnt;
  my /= cnt;
  let sxx = 0, szz = 0, sxz = 0;
  for (let k = 0; k < cnt; k++) {
    const dx = pos.getX(k) - mx, dz = pos.getZ(k) - mz;
    sxx += dx * dx;
    szz += dz * dz;
    sxz += dx * dz;
  }
  const th = 0.5 * Math.atan2(2 * sxz, sxx - szz);
  const ax = Math.cos(th), az = Math.sin(th); // axe du tronc
  const bx = -az, bz = ax; // travers
  let uMin = Infinity, uMax = -Infinity, vMin = Infinity, vMax = -Infinity, yMin = Infinity, yMax = -Infinity;
  const U = new Float32Array(cnt), V = new Float32Array(cnt), Y = new Float32Array(cnt);
  for (let k = 0; k < cnt; k++) {
    const dx = pos.getX(k) - mx, dz = pos.getZ(k) - mz;
    U[k] = dx * ax + dz * az;
    V[k] = dx * bx + dz * bz;
    Y[k] = pos.getY(k);
    uMin = Math.min(uMin, U[k]);
    uMax = Math.max(uMax, U[k]);
    vMin = Math.min(vMin, V[k]);
    vMax = Math.max(vMax, V[k]);
    yMin = Math.min(yMin, Y[k]);
    yMax = Math.max(yMax, Y[k]);
  }
  // le dessus (85 % de la hauteur) arrive juste sous la chaussée ; largeur = toute la route + un peu
  const W = track.wallAt + 1.6;
  const vMid = (vMin + vMax) / 2;
  const absV = Array.from(V, (x) => Math.abs(x - vMid)).sort((a, b) => a - b);
  const vHalfAll = absV[Math.floor(absV.length * 0.8)]; // (80 % des sommets : le corps du tronc)
  // largeur tranche par tranche : les bouts effilés du tronc sont élargis comme le milieu (route pleine largeur partout)
  const BINS = 24, binHalf = new Float32Array(BINS), binTop = new Float32Array(BINS).fill(-1e9), binList = Array.from({ length: BINS }, () => []);
  for (let k = 0; k < cnt; k++) {
    const b = Math.min(BINS - 1, Math.floor(((U[k] - uMin) / (uMax - uMin)) * BINS));
    binList[b].push(Math.abs(V[k] - vMid));
    binTop[b] = Math.max(binTop[b], Y[k]); // (dessus de chaque tranche : le tronc reste au ras de la route jusqu'au bout)
  }
  for (let b = 0; b < BINS; b++) {
    const l = binList[b].sort((x, y) => x - y);
    binHalf[b] = l.length ? Math.max(vHalfAll * 0.35, l[Math.floor(l.length * 0.85)]) : vHalfAll;
  }
  const yTop = yMax; // (tout le tronc sous la chaussée)
  const ky = thick / (yMax - yMin);
  const v = new THREE.Vector3();
  for (let k = 0; k < cnt; k++) {
    const t = (U[k] - uMin) / (uMax - uMin);
    const EXT = 0.06, f = (t * (1 + 2 * EXT) - EXT) * n, i0 = Math.floor(f), fr = f - i0;
    const outside = f < 0 ? -f / (EXT * n) : f > n ? (f - n) / (EXT * n) : 0;
    const ia = ((from + i0) % N + N) % N, ib = (ia + 1) % N;
    const x = track.cx[ia] + (track.cx[ib] - track.cx[ia]) * fr, z = track.cz[ia] + (track.cz[ib] - track.cz[ia]) * fr;
    const h = track.hill[ia] + (track.hill[ib] - track.hill[ia]) * fr;
    const vHalf = binHalf[Math.min(BINS - 1, Math.floor(t * BINS))];
    const lat = ((V[k] - vMid) / vHalf) * W;
    let y = h - 0.05 + (Y[k] - binTop[Math.min(BINS - 1, Math.floor(t * BINS))]) * ky - outside * 6; // (bouts enfoncés dans le sol)
    // dessus aplani sur la largeur de la route : on roule sur l'écorce
    if (!outside && y > h - 1.4 && Math.abs(lat) < track.half + 1) y = h - 0.05 - Math.max(0, h - 1.4 - y) * 0.2 + (y - h) * 0.04;
    v.set(x + track.nx[ia] * lat, y, z + track.nz[ia] * lat);
    pos.setXYZ(k, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  // (les tangentes du fichier ne correspondent plus au tronc plié : sans elles, le relief est calculé à l'écran)
  for (const a of ['tangent', 'uv1', 'uv2', 'uv3']) if (geo.attributes[a]) geo.deleteAttribute(a);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const m0 = mesh.material;
  const mat = new THREE.MeshLambertMaterial({ map: m0.map ?? null, normalMap: m0.normalMap ?? null, color: m0.map ? '#ffffff' : m0.color, side: THREE.DoubleSide });
  mat.color.multiplyScalar(1.7); // (la photo du tronc est très sombre)
  if (mat.map) mat.map.anisotropy = 8;
  const out = new THREE.Mesh(geo, mat);
  scene.add(out);
  return out;
}
