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
  const BINS = 24, binHalf = new Float32Array(BINS), binList = Array.from({ length: BINS }, () => []), binYs = Array.from({ length: BINS }, () => []);
  for (let k = 0; k < cnt; k++) {
    const b = Math.min(BINS - 1, Math.floor(((U[k] - uMin) / (uMax - uMin)) * BINS));
    binList[b].push(V[k]);
    binYs[b].push(Y[k]);
  }
  // le tronc du fichier est un peu courbé : chaque tranche a son propre milieu (sinon il déborde
  // d'un côté et la route passe dans le vide de l'autre)
  const binMid = new Float32Array(BINS).fill(vMid), binYMid = new Float32Array(BINS), binYHalf = new Float32Array(BINS);
  for (let b = 0; b < BINS; b++) {
    // (idem en hauteur : milieu et demi-épaisseur de chaque tranche, le tronc ondule aussi verticalement)
    const l = binYs[b].sort((x, y) => x - y);
    if (!l.length) { binYMid[b] = (yMin + yMax) / 2; binYHalf[b] = (yMax - yMin) / 2; continue; }
    const lo = l[Math.floor(l.length * 0.05)], hi = l[Math.floor(l.length * 0.95)];
    binYMid[b] = (lo + hi) / 2;
    binYHalf[b] = Math.max((yMax - yMin) * 0.15, (hi - lo) / 2);
  }
  for (let b = 0; b < BINS; b++) {
    const l = binList[b].sort((x, y) => x - y);
    if (!l.length) { binHalf[b] = vHalfAll; continue; }
    const lo = l[Math.floor(l.length * 0.08)], hi = l[Math.floor(l.length * 0.92)];
    binMid[b] = (lo + hi) / 2;
    binHalf[b] = Math.max(vHalfAll * 0.35, (hi - lo) / 2);
  }
  // valeur d'une tranche, interpolée entre les centres de tranches (pas de marches)
  const lerpBin = (arr, t) => {
    const x = Math.min(BINS - 1, Math.max(0, t * BINS - 0.5)), b0 = Math.floor(x), b1 = Math.min(BINS - 1, b0 + 1);
    return arr[b0] + (arr[b1] - arr[b0]) * (x - b0);
  };
  const v = new THREE.Vector3();
  const uvs = new Float32Array(cnt * 2), mossy = new Float32Array(cnt);
  for (let k = 0; k < cnt; k++) {
    const t = (U[k] - uMin) / (uMax - uMin);
    // bouts du modèle enfoncés dans le sol (avant/après le pont) ; celui de départ, cassé et irrégulier,
    // plus longuement : la partie pleine du tronc commence dès le pied de la montée
    const E0 = 0.14, E1 = 0.06, f = (t * (1 + E0 + E1) - E0) * n, i0 = Math.floor(f), fr = f - i0;
    const outside = f < 0 ? -f / (E0 * n) : f > n ? (f - n) / (E1 * n) : 0;
    const ia = ((from + i0) % N + N) % N, ib = (ia + 1) % N;
    const x = track.cx[ia] + (track.cx[ib] - track.cx[ia]) * fr, z = track.cz[ia] + (track.cz[ib] - track.cz[ia]) * fr;
    const h = track.hill[ia] + (track.hill[ib] - track.hill[ia]) * fr;
    const lat = ((V[k] - lerpBin(binMid, t)) / lerpBin(binHalf, t)) * W;
    // section ramenée à une ellipse de demi-axes W (travers) et thick/2 (hauteur), dessus au ras de la route
    const dy = (Y[k] - lerpBin(binYMid, t)) / lerpBin(binYHalf, t);
    let y = h - 0.05 - thick * 0.5 + dy * thick * 0.5 - outside * 6; // (bouts enfoncés dans le sol)
    // dessus aplani sur la largeur de la route : on roule sur l'écorce
    // (toute la moitié haute de la section, sur la largeur de la route : pas de creux sous un bord)
    if (!outside && dy > 0 && Math.abs(lat) < track.wallAt + 0.3) y = h - 0.05 - (1 - Math.min(1, dy)) * 0.25;
    v.set(x + track.nx[ia] * lat, y, z + track.nz[ia] * lat);
    pos.setXYZ(k, v.x, v.y, v.z);
    const yc = h - thick * 0.5, a = Math.atan2((y - yc) / (thick * 0.5), lat / W); // angle autour du tronc
    uvs[k * 2] = ((from + f) * track.step) / 5;
    uvs[k * 2 + 1] = (a * (W + thick) * 0.5) / 5;
    mossy[k] = Math.max(0, Math.sin(a)) * (0.5 + 0.5 * Math.sin(f * 0.21 + a * 3)); // (mousse sur le haut des flancs)
  }
  pos.needsUpdate = true;
  // (les tangentes du fichier ne correspondent plus au tronc plié : sans elles, le relief est calculé à l'écran)
  for (const a of ['tangent', 'uv1', 'uv2', 'uv3']) if (geo.attributes[a]) geo.deleteAttribute(a);
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  // couleur : écorce, mousse verte par endroits sur les flancs
  {
    const col = new Float32Array(cnt * 3), c = new THREE.Color(), moss = new THREE.Color('#7f9a4a');
    for (let k = 0; k < cnt; k++) {
      c.setRGB(1, 1, 1).lerp(moss, Math.min(0.75, Math.max(0, mossy[k] - 0.35) * 2));
      col.set([c.r, c.g, c.b], k * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const m0 = mesh.material;
  // écorce générée (répétée, nette de près) ; un peu d'émissif pour que le dessous ne soit jamais noir
  const bark = barkTexture();
  const mat = new THREE.MeshLambertMaterial({ map: bark, vertexColors: true, side: THREE.DoubleSide, emissive: '#5a4634', emissiveMap: bark, emissiveIntensity: 0.6 });
mat.color.multiplyScalar(1.15);
  const out = new THREE.Mesh(geo, mat);
  scene.add(out);
  return out;
}

/** Écorce de vieil arbre : sillons verticaux sombres, plaques, lichen. Répétable (bords raccordés). */
function barkTexture() {
  const W = 512, H = 512, cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = '#4e4033';
  g.fillRect(0, 0, W, H);
  let seed = 3;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const wrap = (fn) => { for (const dx of [0, -W, W]) for (const dy of [0, -H, H]) fn(dx, dy); };
  // fines fibres de bois le long du tronc (u = longueur), tons gris-brun variés
  for (let k = 0; k < 2600; k++) {
    const x = rnd() * W, y = rnd() * H, len = 20 + rnd() * 90, w = 1 + rnd() * 3.5;
    const l = 55 + rnd() * 75, gr = rnd() * 14;
    g.strokeStyle = `rgba(${l + 18 + gr},${l + 8 + gr},${l - 6},${0.25 + rnd() * 0.45})`;
    g.lineWidth = w;
    const bend = (rnd() - 0.5) * 6;
    wrap((dx, dy) => {
      g.beginPath();
      g.moveTo(x + dx, y + dy);
      g.quadraticCurveTo(x + dx + len / 2, y + dy + bend, x + dx + len, y + dy + bend * 0.3);
      g.stroke();
    });
  }
  // fentes profondes de l'écorce
  for (let k = 0; k < 140; k++) {
    const x = rnd() * W, y = rnd() * H, len = 30 + rnd() * 140;
    g.strokeStyle = `rgba(18,12,8,${0.5 + rnd() * 0.4})`;
    g.lineWidth = 1.5 + rnd() * 3;
    wrap((dx, dy) => {
      g.beginPath();
      g.moveTo(x + dx, y + dy);
      let yy = y + dy;
      for (let xx = x + dx; xx < x + dx + len; xx += 10) { yy += (rnd() - 0.5) * 4; g.lineTo(xx, yy); }
      g.stroke();
    });
  }
  // lichen et mousse en petites taches
  for (let k = 0; k < 220; k++) {
    const r = rnd();
    g.fillStyle = r < 0.4 ? 'rgba(150,160,110,0.35)' : r < 0.7 ? 'rgba(95,115,60,0.35)' : 'rgba(190,185,160,0.25)';
    const x = rnd() * W, y = rnd() * H, s = 1 + rnd() * 5;
    wrap((dx, dy) => { g.beginPath(); g.ellipse(x + dx, y + dy, s * 1.6, s, 0, 0, Math.PI * 2); g.fill(); });
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
