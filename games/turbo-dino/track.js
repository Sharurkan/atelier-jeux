// Circuit : ligne centrale échantillonnée + géométrie (route, bordures, murs, tremplins, flèches).
// Tout le statique tient en quelques meshes à couleurs de sommets (1 draw call chacun).
import { THREE } from '@kit/three.js';

/**
 * def : { points: [[x,z]...], samples, width, wall, ramps: [{at, len, h}], pads: [{at, side}] }
 * Convention : lateral > 0 = côté gauche (sens de la course).
 */
export function buildTrack(def, colors) {
  const pts = def.points.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
  const N = def.samples;
  const raw = curve.getSpacedPoints(N);
  const length = curve.getLength();
  const step = length / N;

  const cx = new Float32Array(N), cz = new Float32Array(N);
  const nx = new Float32Array(N), nz = new Float32Array(N);
  const ang = new Float32Array(N); // cap de la piste (0 = +Z)
  const curv = new Float32Array(N); // courbure signée (rad/m)
  for (let i = 0; i < N; i++) {
    cx[i] = raw[i].x;
    cz[i] = raw[i].z;
  }
  for (let i = 0; i < N; i++) {
    const a = (i + 1) % N, b = (i - 1 + N) % N;
    const dx = cx[a] - cx[b], dz = cz[a] - cz[b];
    const l = Math.hypot(dx, dz);
    const tx = dx / l, tz = dz / l;
    nx[i] = tz;
    nz[i] = -tx;
    ang[i] = Math.atan2(tx, tz);
  }
  for (let i = 0; i < N; i++) {
    const a = ang[(i + 3) % N], b = ang[(i - 3 + N) % N];
    curv[i] = Math.atan2(Math.sin(a - b), Math.cos(a - b)) / (6 * step);
  }

  const half = def.width / 2;
  const wallAt = half + def.wall; // distance du centre aux murs

  // ---------- Hauteur : tremplins ----------
  const height = new Float32Array(N);
  const isRamp = new Uint8Array(N);
  for (const r of def.ramps) {
    const i0 = Math.round(r.at * N);
    const n = Math.round(r.len / step);
    for (let k = 0; k <= n; k++) {
      const i = (i0 + k) % N;
      height[i] = (k / n) * r.h;
      isRamp[i] = 1;
    }
  }
  /** Hauteur du sol à l'échantillon i (+ fraction f vers le suivant). */
  function groundAt(i, f) {
    const j = (i + 1) % N;
    // au bord haut d'un tremplin, pas d'interpolation vers 0 : c'est une falaise
    if (height[i] > 0 && height[j] === 0) return height[i];
    return height[i] + (height[j] - height[i]) * f;
  }

  // ---------- Flèches turbo ----------
  const pads = def.pads.map((p) => ({ i: Math.round(p.at * N), lat: p.side * half * 0.45, len: Math.round(6 / step), half: 2.6 }));

  // ---------- Localisation ----------
  // Cherche l'échantillon le plus proche autour du précédent (pas de recherche globale).
  const loc = { i: 0, lateral: 0, f: 0 };
  function locate(x, z, hint) {
    let best = hint, bestD = Infinity;
    const from = hint < 0 ? 0 : hint - 12, to = hint < 0 ? N : hint + 20;
    for (let k = from; k < to; k++) {
      const i = ((k % N) + N) % N;
      const dx = x - cx[i], dz = z - cz[i];
      const d = dx * dx + dz * dz;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    const dx = x - cx[best], dz = z - cz[best];
    loc.i = best;
    loc.lateral = dx * nx[best] + dz * nz[best];
    // avance le long de la tangente t = (-nz, nx)
    const along = -dx * nz[best] + dz * nx[best];
    loc.f = Math.max(0, Math.min(0.999, along / step));
    return loc;
  }

  // Écart minimal entre deux portions non voisines de la piste (contrôle du tracé).
  let minGap = Infinity;
  for (let i = 0; i < N; i += 4)
    for (let j = 0; j < N; j += 4) {
      const d = Math.abs(i - j);
      if (Math.min(d, N - d) * step < 60) continue;
      minGap = Math.min(minGap, Math.hypot(cx[i] - cx[j], cz[i] - cz[j]));
    }

  // ---------- Géométrie ----------
  const group = new THREE.Group();
  const col = new THREE.Color();

  // Route + bordures + damier : une seule géométrie non indexée, couleurs de sommets.
  {
    const pos = [], cols = [];
    const quad = (i, j, oA, oB, y, c) => {
      const ya = y + height[i], yb = y + (height[j] === 0 && height[i] > 0 ? height[i] : height[j]);
      const p = (n, o, yy) => [cx[n] + nx[n] * o, yy, cz[n] + nz[n] * o];
      const a = p(i, oA, ya), b = p(i, oB, ya), c2 = p(j, oA, yb), d = p(j, oB, yb);
      // oA > oB : a à gauche. Triangles orientés vers le haut.
      pos.push(...a, ...b, ...c2, ...b, ...d, ...c2);
      col.set(c);
      for (let k = 0; k < 6; k++) cols.push(col.r, col.g, col.b);
    };
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const start = i < 3;
      // route : 4 bandes pour le damier de la ligne d'arrivée
      for (let b = 0; b < 8; b++) {
        const oA = half - (b * 2 * half) / 8, oB = half - ((b + 1) * 2 * half) / 8;
        let c = colors.road;
        if (start) c = (b + i) % 2 ? colors.line : colors.lineDark;
        else if (b === 3 && (i >> 2) % 3 === 0) c = colors.roadMark; // pointillés au centre
        quad(i, j, oA, oB, 0.02, c);
      }
      const k = (i >> 1) % 2 ? colors.kerbA : colors.kerbB;
      quad(i, j, wallAt, half, 0.03, k);
      quad(i, j, -half, -wallAt, 0.03, k);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    group.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })));
  }

  // Murs bas arrondis (boudins), alternance de deux couleurs.
  {
    const pos = [], cols = [];
    const prof = [];
    for (let k = 0; k <= 6; k++) {
      const a = (k / 6) * Math.PI;
      prof.push([0.4 - Math.cos(a) * 0.4, Math.sin(a) * 0.7]);
    }
    for (const side of [1, -1]) {
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        col.set(Math.floor(i / 6) % 2 ? colors.wallA : colors.wallB);
        for (let k = 0; k < prof.length - 1; k++) {
          const P = (n, q) => {
            const o = side * (wallAt + prof[q][0]);
            return [cx[n] + nx[n] * o, prof[q][1], cz[n] + nz[n] * o];
          };
          const a = P(i, k), b = P(i, k + 1), c = P(j, k), d = P(j, k + 1);
          if (side > 0) pos.push(...a, ...c, ...b, ...b, ...c, ...d);
          else pos.push(...a, ...b, ...c, ...b, ...d, ...c);
          for (let m = 0; m < 6; m++) cols.push(col.r, col.g, col.b);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    group.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  }

  // Faces avant des tremplins (le dessus est dans la route) : flanc vertical au bout.
  {
    const pos = [], cols = [];
    col.set(colors.ramp);
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      if (!(height[i] > 0 && height[j] === 0)) {
        // côtés du tremplin
        if (height[i] > 0 || height[j] > 0) {
          for (const side of [1, -1]) {
            const o = side * half;
            const hi = height[i], hj = height[j] === 0 ? hi : height[j];
            const a = [cx[i] + nx[i] * o, 0, cz[i] + nz[i] * o], b = [cx[i] + nx[i] * o, hi, cz[i] + nz[i] * o];
            const c = [cx[j] + nx[j] * o, 0, cz[j] + nz[j] * o], d = [cx[j] + nx[j] * o, hj, cz[j] + nz[j] * o];
            pos.push(...a, ...b, ...c, ...b, ...d, ...c);
            for (let m = 0; m < 6; m++) cols.push(col.r, col.g, col.b);
          }
        }
        continue;
      }
      const h = height[i];
      const a = [cx[i] + nx[i] * half, 0, cz[i] + nz[i] * half], b = [cx[i] - nx[i] * half, 0, cz[i] - nz[i] * half];
      const c = [a[0], h, a[2]], d = [b[0], h, b[2]];
      pos.push(...a, ...b, ...c, ...b, ...d, ...c);
      for (let m = 0; m < 6; m++) cols.push(col.r, col.g, col.b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    group.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  }

  // Flèches turbo (chevrons) : matériau basique, couleur animée par le jeu.
  const padMat = new THREE.MeshBasicMaterial({ color: colors.pad });
  {
    const pos = [];
    for (const p of pads) {
      for (let c = 0; c < 3; c++) {
        const i = (p.i + Math.round((c * p.len) / 3)) % N;
        const j = (i + Math.max(1, Math.round(p.len / 6))) % N;
        const tip = (i + Math.round(p.len / 4)) % N;
        const P = (n, o) => [cx[n] + nx[n] * (p.lat + o), 0.05 + height[n], cz[n] + nz[n] * (p.lat + o)];
        // chevron : deux branches
        const L0 = P(i, p.half), L1 = P(j, p.half), T0 = P(tip, 0), T1 = P((tip + j - i + N) % N, 0);
        const R0 = P(i, -p.half), R1 = P(j, -p.half);
        pos.push(...L0, ...T0, ...L1, ...L1, ...T0, ...T1);
        pos.push(...R0, ...R1, ...T0, ...R1, ...T1, ...T0);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const m = new THREE.Mesh(g, padMat);
    group.add(m);
  }

  /** Distance d'un point (x, z) à la piste (pour placer le décor hors de la route). */
  function distToTrack(x, z) {
    let best = Infinity;
    for (let i = 0; i < N; i += 3) {
      const d = (x - cx[i]) ** 2 + (z - cz[i]) ** 2;
      if (d < best) best = d;
    }
    return Math.sqrt(best);
  }

  return { N, step, length, cx, cz, nx, nz, ang, curv, half, wallAt, height, isRamp, groundAt, pads, padMat, locate, distToTrack, minGap, group };
}
