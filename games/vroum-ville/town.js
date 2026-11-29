// La ville : carte (routes, maisons, rails, champ, terrain de cross, lac), décor 3D et requêtes
// (collisions, hauteur des tremplins, type de sol, graphe des routes pour le voleur et les anneaux).
import { THREE } from '@kit/three.js';

export const WORLD = 280; // carré de -140 à 140 (m)
export const HALF = WORLD / 2;
export const ROADS = [-60, -20, 20, 60]; // axes des rues (x et z)
export const RW = 9; // largeur de la chaussée
const SW = 2; // trottoir
const ROAD_END = 64.5;
const EXT = [
  { x: -20, z0: -ROAD_END, z1: -120 }, // vers la ferme (nord)
  { z: 20, x0: ROAD_END, x1: 96 }, // vers le cross (est)
];
export const RAIL_R = 86;
const RAIL_RC = 18;
const FIELD = { x0: -64, x1: -26, z0: -128, z1: -98, cell: 2.5 };
const CROSS = { x0: 94, x1: 136, z0: -22, z1: 46 };
const LAKE = { x: -112, z: 112, r: 18 };
const RAMP = { len: 9, width: 5.5, h: 2.4 };

const BLOCK_C = [-40, 0, 40];
const SPECIAL = { '-1,-1': 'caserne', '1,-1': 'police', '1,1': 'entrepot', '-1,1': 'garage', '0,0': 'parc' };

// ---------- Rails : rectangle arrondi, échantillonné ----------
const RAIL_DS = 0.5;
function buildRail() {
  const R = RAIL_R, rc = RAIL_RC, e = R - rc;
  const pts = [];
  const seg = (x0, z0, x1, z1) => {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / RAIL_DS);
    for (let i = 0; i < n; i++) pts.push(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n);
  };
  const arc = (cx, cz, a0) => {
    const n = Math.round(((Math.PI / 2) * rc) / RAIL_DS);
    for (let i = 0; i < n; i++) {
      const a = a0 + ((Math.PI / 2) * i) / n;
      pts.push(cx + Math.cos(a) * rc, cz + Math.sin(a) * rc);
    }
  };
  seg(-e, -R, e, -R);
  arc(e, -e, -Math.PI / 2);
  seg(R, -e, R, e);
  arc(e, e, 0);
  seg(e, R, -e, R);
  arc(-e, e, Math.PI / 2);
  seg(-R, e, -R, -e);
  arc(-e, -e, Math.PI);
  const n = pts.length / 2;
  const xs = new Float32Array(n), zs = new Float32Array(n), cum = new Float32Array(n + 1);
  for (let i = 0; i < n; i++) {
    xs[i] = pts[i * 2];
    zs[i] = pts[i * 2 + 1];
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    cum[i + 1] = cum[i] + Math.hypot(xs[j] - xs[i], zs[j] - zs[i]);
  }
  const length = cum[n];
  // Position + direction à l'abscisse s (out = {x, z, dx, dz}). Pas d'allocation.
  function sample(s, out) {
    s = ((s % length) + length) % length;
    let lo = 0, hi = n;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= s) lo = mid;
      else hi = mid;
    }
    const j = (lo + 1) % n;
    const t = (s - cum[lo]) / (cum[lo + 1] - cum[lo]);
    const dx = xs[j] - xs[lo], dz = zs[j] - zs[lo];
    const d = Math.hypot(dx, dz) || 1;
    out.x = xs[lo] + dx * t;
    out.z = zs[lo] + dz * t;
    out.dx = dx / d;
    out.dz = dz / d;
    return out;
  }
  function nearestS(x, z) {
    let best = 0, bd = Infinity;
    for (let i = 0; i < n; i++) {
      const d = (xs[i] - x) ** 2 + (zs[i] - z) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return cum[best];
  }
  return { xs, zs, n, length, sample, nearestS };
}

export function buildTown(scene, LOOK, rng) {
  const C = LOOK.c;
  const boxes = []; // collisions AABB {x0,x1,z0,z1}
  const circles = []; // collisions cercles {x,z,r}
  const houses = []; // {x,z,w,d,h}
  const rail = buildRail();

  // ---------- Disposition ----------
  const buildings = []; // {x,z,w,d,h,color,roof,kind}
  for (let bx = -1; bx <= 1; bx++) {
    for (let bz = -1; bz <= 1; bz++) {
      const cx = BLOCK_C[bx + 1], cz = BLOCK_C[bz + 1];
      const kind = SPECIAL[`${bx},${bz}`];
      if (kind === 'parc') continue;
      if (kind === 'caserne') buildings.push({ x: cx, z: cz - 3, w: 22, d: 16, h: 7, color: C.red, roof: 'flat', kind });
      else if (kind === 'police') buildings.push({ x: cx, z: cz - 3, w: 22, d: 16, h: 6.5, color: C.blue, roof: 'flat', kind });
      else if (kind === 'entrepot') buildings.push({ x: cx, z: cz - 4, w: 24, d: 15, h: 8, color: C.grey, roof: 'flat', kind });
      else if (kind === 'garage') buildings.push({ x: cx, z: cz - 3, w: 20, d: 15, h: 6, color: C.orange, roof: 'flat', kind });
      else {
        for (const ox of [-7, 7]) {
          for (const oz of [-7, 7]) {
            const w = rng.range(8.5, 10.5), d = rng.range(8.5, 10.5);
            buildings.push({ x: cx + ox, z: cz + oz, w, d, h: rng.range(4, 7.5), color: rng.pick(C.houses), roof: rng.pick(C.roofs), kind: 'maison' });
          }
        }
      }
    }
  }
  // Maisons du tour de ville (entre les rues et les rails)
  for (const c of [-40, 40]) {
    for (const [x, z] of [[c, -74], [c, 74], [-74, c], [74, c]]) {
      if (x === -40 && z === -74) continue; // passage vers la ferme dégagé
      const w = rng.range(9, 11), d = rng.range(9, 11);
      buildings.push({ x, z, w, d, h: rng.range(4, 6.5), color: rng.pick(C.houses), roof: rng.pick(C.roofs), kind: 'maison' });
    }
  }
  buildings.push({ x: -78, z: -112, w: 12, d: 14, h: 7, color: C.red, roof: C.roofs[0], kind: 'grange' });

  for (const b of buildings) {
    boxes.push({ x0: b.x - b.w / 2, x1: b.x + b.w / 2, z0: b.z - b.d / 2, z1: b.z + b.d / 2 });
    if (b.kind === 'maison') houses.push(b);
  }
  // Fontaine du parc
  circles.push({ x: 0, z: 0, r: 3.8 });

  // Gares (côté intérieur des rails)
  const stations = [];
  for (const [x, z, nx, nz, name] of [
    [0, -RAIL_R, 0, 1, 'Gare du Nord'],
    [RAIL_R, 0, -1, 0, 'Gare de l\'Est'],
    [0, RAIL_R, 0, -1, 'Gare du Sud'],
    [-RAIL_R, 0, 1, 0, 'Gare de l\'Ouest'],
  ]) {
    const px = x + nx * 4, pz = z + nz * 4;
    const along = nz !== 0; // quai le long de x
    const w = along ? 18 : 3, d = along ? 3 : 18;
    boxes.push({ x0: px - w / 2, x1: px + w / 2, z0: pz - d / 2, z1: pz + d / 2 });
    stations.push({ x, z, px, pz, w, d, name, s: rail.nearestS(x, z) });
  }

  // Tremplins {x,z,a (direction), ...}
  const ramps = [
    { x: 106, z: -8, a: 0 },
    { x: 124, z: 6, a: Math.PI },
    { x: 106, z: 26, a: 0 },
    { x: 124, z: 38, a: Math.PI },
    { x: 112, z: 16, a: Math.PI / 2 },
    { x: -4, z: 60, a: Math.PI / 2 }, // rue du sud, pour s'amuser
  ];
  for (const r of ramps) {
    r.dx = Math.sin(r.a);
    r.dz = Math.cos(r.a);
  }

  // Champ de blé : cellules
  const fieldCells = [];
  for (let x = FIELD.x0 + FIELD.cell / 2; x < FIELD.x1; x += FIELD.cell) {
    for (let z = FIELD.z0 + FIELD.cell / 2; z < FIELD.z1; z += FIELD.cell) fieldCells.push({ x, z, cut: false });
  }

  // Arbres
  const trees = [];
  const free = (x, z, m) => {
    if (Math.abs(x) < 70 && Math.abs(z) < 70) return false;
    if (Math.abs(Math.abs(x) - RAIL_R) < 6 && Math.abs(z) < RAIL_R + 6) return false;
    if (Math.abs(Math.abs(z) - RAIL_R) < 6 && Math.abs(x) < RAIL_R + 6) return false;
    if (x > FIELD.x0 - 6 && x < FIELD.x1 + 6 && z > FIELD.z0 - 6 && z < FIELD.z1 + 6) return false;
    if (x > CROSS.x0 - 4 && x < CROSS.x1 + 4 && z > CROSS.z0 - 4 && z < CROSS.z1 + 4) return false;
    if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 4) return false;
    if (Math.abs(x + 20) < 8 && z < -60) return false;
    if (Math.abs(z - 20) < 8 && x > 60) return false;
    for (const b of boxes) if (x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m) return false;
    return true;
  };
  for (let i = 0; i < 400 && trees.length < 170; i++) {
    const x = rng.range(-HALF + 4, HALF - 4), z = rng.range(-HALF + 4, HALF - 4);
    if (free(x, z, 3)) trees.push({ x, z, k: rng.range(0.8, 1.4) });
  }
  // Parc : couronne d'arbres
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    if (Math.abs(Math.sin(a)) > 0.92 || Math.abs(Math.cos(a)) > 0.92) continue; // allées libres
    trees.push({ x: Math.cos(a) * 11, z: Math.sin(a) * 11, k: rng.range(0.8, 1.1) });
  }
  for (const t of trees) circles.push({ x: t.x, z: t.z, r: 0.7 * t.k });

  // Bords du lac (on ne roule pas dans l'eau)
  circles.push({ x: LAKE.x, z: LAKE.z, r: LAKE.r - 1 });

  // ---------- Graphe des routes ----------
  const nodes = [];
  const nodeAt = (x, z) => {
    let n = nodes.find((m) => m.x === x && m.z === z);
    if (!n) nodes.push((n = { x, z, links: [], id: nodes.length }));
    return n;
  };
  for (const x of ROADS) for (const z of ROADS) nodeAt(x, z);
  const link = (a, b) => {
    a.links.push(b);
    b.links.push(a);
  };
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 3; j++) {
      link(nodeAt(ROADS[i], ROADS[j]), nodeAt(ROADS[i], ROADS[j + 1]));
      link(nodeAt(ROADS[j], ROADS[i]), nodeAt(ROADS[j + 1], ROADS[i]));
    }
  }
  link(nodeAt(-20, -60), nodeAt(-20, -116));
  link(nodeAt(60, 20), nodeAt(94, 20));

  // Emplacements de poubelles : sur les trottoirs, le long des pâtés de maisons
  const binSpots = [];
  for (const r of ROADS) {
    for (const c of BLOCK_C) {
      for (const side of [-1, 1]) {
        const off = r + side * (RW / 2 + 1);
        binSpots.push({ x: off, z: c + rng.range(-6, 6) }, { x: c + rng.range(-6, 6), z: off });
      }
    }
  }

  // ---------- Sol : une texture dessinée une fois ----------
  const TEX = 2048;
  const ppm = TEX / WORLD;
  const cv = document.createElement('canvas');
  cv.width = cv.height = TEX;
  const g = cv.getContext('2d');
  const P = (v) => (v + HALF) * ppm;
  const rect = (x0, z0, x1, z1, col) => {
    g.fillStyle = col;
    g.fillRect(P(Math.min(x0, x1)), P(Math.min(z0, z1)), Math.abs(x1 - x0) * ppm, Math.abs(z1 - z0) * ppm);
  };
  g.fillStyle = C.grass;
  g.fillRect(0, 0, TEX, TEX);
  // touffes d'herbe
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = i % 2 ? C.grass2 : C.grassLight;
    g.globalAlpha = 0.35;
    const s = rng.range(2, 7);
    g.fillRect(rng.range(0, TEX), rng.range(0, TEX), s, s);
  }
  g.globalAlpha = 1;
  // Parc : allées
  g.fillStyle = C.path;
  g.beginPath();
  g.arc(P(0), P(0), 7.5 * ppm, 0, Math.PI * 2);
  g.fill();
  rect(-1.8, -15.5, 1.8, 15.5, C.path);
  rect(-15.5, -1.8, 15.5, 1.8, C.path);
  // Champ
  rect(FIELD.x0, FIELD.z0, FIELD.x1, FIELD.z1, C.soil);
  g.strokeStyle = C.soilDark;
  g.lineWidth = 3;
  for (let z = FIELD.z0 + 1; z < FIELD.z1; z += 1.25) {
    g.beginPath();
    g.moveTo(P(FIELD.x0), P(z));
    g.lineTo(P(FIELD.x1), P(z));
    g.stroke();
  }
  // Terrain de cross
  g.fillStyle = C.dirt;
  g.beginPath();
  g.roundRect(P(CROSS.x0), P(CROSS.z0), (CROSS.x1 - CROSS.x0) * ppm, (CROSS.z1 - CROSS.z0) * ppm, 10 * ppm);
  g.fill();
  for (let i = 0; i < 600; i++) {
    g.fillStyle = i % 2 ? C.dirtDark : C.soil;
    g.globalAlpha = 0.4;
    const s = rng.range(3, 10);
    g.fillRect(P(rng.range(CROSS.x0 + 2, CROSS.x1 - 2)), P(rng.range(CROSS.z0 + 2, CROSS.z1 - 2)), s, s);
  }
  g.globalAlpha = 1;
  // Lac
  g.fillStyle = C.sand;
  g.beginPath();
  g.arc(P(LAKE.x), P(LAKE.z), (LAKE.r + 2.5) * ppm, 0, Math.PI * 2);
  g.fill();
  // Ballast des rails
  g.strokeStyle = C.gravel;
  g.lineWidth = 4.2 * ppm;
  g.beginPath();
  for (let i = 0; i <= rail.n; i++) {
    const k = i % rail.n;
    if (i === 0) g.moveTo(P(rail.xs[k]), P(rail.zs[k]));
    else g.lineTo(P(rail.xs[k]), P(rail.zs[k]));
  }
  g.closePath();
  g.stroke();
  // Trottoirs puis chaussées
  const roadRects = [];
  for (const r of ROADS) {
    roadRects.push([r - RW / 2, -ROAD_END, r + RW / 2, ROAD_END], [-ROAD_END, r - RW / 2, ROAD_END, r + RW / 2]);
  }
  roadRects.push([-20 - RW / 2, EXT[0].z1, -20 + RW / 2, -ROAD_END], [ROAD_END, 20 - RW / 2, EXT[1].x1, 20 + RW / 2]);
  for (const [x0, z0, x1, z1] of roadRects) rect(x0 - SW, z0 - SW, x1 + SW, z1 + SW, C.sidewalk);
  for (const [x0, z0, x1, z1] of roadRects) rect(x0, z0, x1, z1, C.road);
  // Lignes pointillées au milieu
  g.fillStyle = C.line;
  const dash = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const ux = (x1 - x0) / len, uz = (z1 - z0) / len;
    for (let t = 0; t < len; t += 5) {
      const ax = x0 + ux * t, az = z0 + uz * t;
      if (ROADS.some((r) => Math.abs((ux ? ax : az) - r) < RW / 2 + 1)) continue; // pas dans les carrefours
      const w = ux ? 2.6 : 0.3, h = ux ? 0.3 : 2.6;
      g.fillRect(P(ax) - (w * ppm) / 2 + (ux ? (w * ppm) / 2 : 0), P(az) - (h * ppm) / 2 + (uz ? (h * ppm) / 2 : 0), w * ppm, h * ppm);
    }
  };
  for (const r of ROADS) {
    dash(-ROAD_END, r, ROAD_END, r);
    dash(r, -ROAD_END, r, ROAD_END);
  }
  dash(-20, -ROAD_END, -20, EXT[0].z1);
  dash(ROAD_END, 20, EXT[1].x1, 20);
  // Passages piétons
  g.fillStyle = C.line;
  for (const x of ROADS) {
    for (const z of ROADS) {
      for (const [sx, sz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        const cx = x + sx * (RW / 2 + 1.6), cz = z + sz * (RW / 2 + 1.6);
        for (let k = -3; k <= 3; k++) {
          if (sx === 0) g.fillRect(P(cx + k * 1.2) - 0.3 * ppm, P(cz) - 1.2 * ppm, 0.6 * ppm, 2.4 * ppm);
          else g.fillRect(P(cx) - 1.2 * ppm, P(cz + k * 1.2) - 0.3 * ppm, 2.4 * ppm, 0.6 * ppm);
        }
      }
    }
  }
  // Zone de chargement de l'entrepôt
  const depot = { x: 40, z: 50 };
  g.strokeStyle = C.yellow;
  g.lineWidth = 0.5 * ppm;
  g.strokeRect(P(depot.x - 5), P(depot.z - 3), 10 * ppm, 6 * ppm);
  for (let k = -4; k < 5; k += 1.5) {
    g.beginPath();
    g.moveTo(P(depot.x + k), P(depot.z - 3));
    g.lineTo(P(depot.x + k + 1.5), P(depot.z + 3));
    g.stroke();
  }
  // Ombres douces au pied des bâtiments
  g.fillStyle = 'rgba(0,0,0,0.18)';
  for (const b of buildings) g.fillRect(P(b.x - b.w / 2 - 0.6), P(b.z - b.d / 2 - 0.6), (b.w + 1.2) * ppm, (b.d + 1.2) * ppm);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(WORLD, WORLD), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  // Herbe au-delà du monde (horizon)
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), new THREE.MeshStandardMaterial({ color: C.grass, roughness: 1 }));
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = -0.05;
  scene.add(outer);

  // ---------- Bâtiments (instanciés) ----------
  const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, ...extra });
  const winTex = makeWindowTexture(C);
  const bodyGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const bodies = new THREE.InstancedMesh(bodyGeo, mat('#ffffff', { map: winTex }), buildings.length);
  const roofGeo = prismGeometry();
  const pitched = buildings.filter((b) => b.roof !== 'flat');
  const roofs = new THREE.InstancedMesh(roofGeo, mat('#ffffff'), pitched.length);
  const flatGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const flats = buildings.filter((b) => b.roof === 'flat');
  const flatRoofs = new THREE.InstancedMesh(flatGeo, mat(C.roofFlat), flats.length);
  {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
    buildings.forEach((b, i) => {
      m.compose(p.set(b.x, 0, b.z), q.identity(), s.set(b.w, b.h, b.d));
      bodies.setMatrixAt(i, m);
      bodies.setColorAt(i, col.set(b.color));
    });
    pitched.forEach((b, i) => {
      const along = b.w > b.d;
      q.setFromAxisAngle(UP, along ? 0 : Math.PI / 2);
      m.compose(p.set(b.x, b.h, b.z), q, s.set((along ? b.w : b.d) + 0.8, b.h * 0.45, (along ? b.d : b.w) + 0.8));
      roofs.setMatrixAt(i, m);
      roofs.setColorAt(i, col.set(b.roof));
    });
    flats.forEach((b, i) => {
      m.compose(p.set(b.x, b.h, b.z), q.identity(), s.set(b.w + 0.6, 0.6, b.d + 0.6));
      flatRoofs.setMatrixAt(i, m);
    });
  }
  for (const im of [bodies, roofs, flatRoofs]) {
    im.castShadow = true;
    im.receiveShadow = true;
    im.computeBoundingSphere();
    scene.add(im);
  }
  // Enseignes des bâtiments spéciaux
  for (const b of buildings) {
    const label = { caserne: 'POMPIERS', police: 'POLICE', entrepot: 'ENTREPÔT', garage: 'GARAGE', grange: 'FERME' }[b.kind];
    if (!label) continue;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(b.w * 0.7, 2.2), new THREE.MeshBasicMaterial({ map: makeSignTexture(label, C), toneMapped: false }));
    sign.position.set(b.x, b.h - 1.6, b.z + b.d / 2 + 0.05);
    scene.add(sign);
    if (b.kind === 'caserne' || b.kind === 'garage') {
      for (const ox of [-5, 5]) {
        const door = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.2), mat(C.doorDark));
        door.position.set(b.x + ox, 2.1, b.z + b.d / 2 + 0.04);
        scene.add(door);
      }
    }
  }

  // ---------- Fontaine ----------
  {
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.8, 0.8, 20), mat(C.stone));
    basin.position.y = 0.4;
    const water = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.1, 20), mat(C.water, { roughness: 0.2 }));
    water.position.y = 0.75;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 2.4, 10), mat(C.stone));
    pillar.position.y = 1.2;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.5, 0.4, 14), mat(C.stone));
    top.position.y = 2.3;
    for (const o of [basin, water, pillar, top]) {
      o.castShadow = true;
      scene.add(o);
    }
  }

  // ---------- Arbres ----------
  {
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.3, 1.6, 6).translate(0, 0.8, 0);
    const leafGeo = new THREE.IcosahedronGeometry(1.6, 0).translate(0, 2.9, 0);
    const trunks = new THREE.InstancedMesh(trunkGeo, mat(C.trunk), trees.length);
    const leaves = new THREE.InstancedMesh(leafGeo, mat('#ffffff'), trees.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
    trees.forEach((t, i) => {
      q.setFromAxisAngle(UP, rng.range(0, 6.28));
      m.compose(p.set(t.x, 0, t.z), q, s.set(t.k, t.k, t.k));
      trunks.setMatrixAt(i, m);
      leaves.setMatrixAt(i, m);
      leaves.setColorAt(i, col.set(rng.pick(C.leaves)));
    });
    for (const im of [trunks, leaves]) {
      im.castShadow = true;
      im.computeBoundingSphere();
      scene.add(im);
    }
  }

  // ---------- Lac ----------
  {
    const water = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r, 40), mat(C.water, { roughness: 0.15, metalness: 0.1 }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(LAKE.x, 0.05, LAKE.z);
    scene.add(water);
  }

  // ---------- Rails, traverses, quais ----------
  {
    const pts = [];
    for (let i = 0; i < rail.n; i += 4) pts.push(new THREE.Vector3(rail.xs[i], 0, rail.zs[i]));
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const railMat = mat(C.rail, { metalness: 0.6, roughness: 0.4 });
    for (const off of [-0.75, 0.75]) {
      const off3 = pts.map((p, i) => {
        const t = curve.getTangentAt(i / pts.length);
        return new THREE.Vector3(p.x - t.z * off, 0.28, p.z + t.x * off);
      });
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(off3, true), 700, 0.09, 4, true), railMat);
      scene.add(tube);
    }
    const count = Math.floor(rail.length / 1.2);
    const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 0.18, 0.4), mat(C.trunk), count);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1), o = {};
    for (let i = 0; i < count; i++) {
      rail.sample(i * 1.2, o);
      q.setFromAxisAngle(UP, Math.atan2(o.dx, o.dz));
      m.compose(p.set(o.x, 0.09, o.z), q, s);
      sleepers.setMatrixAt(i, m);
    }
    sleepers.receiveShadow = true;
    sleepers.computeBoundingSphere();
    scene.add(sleepers);
    for (const st of stations) {
      const plat = new THREE.Mesh(new THREE.BoxGeometry(st.w, 0.6, st.d).translate(0, 0.3, 0), mat(C.stone));
      plat.position.set(st.px, 0, st.pz);
      plat.receiveShadow = true;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(st.w * 0.7, 0.3, st.d * 0.9 + (st.w > st.d ? 0 : 0)), mat(C.red));
      if (st.w > st.d) roof.scale.set(1, 1, 1.4);
      else roof.scale.set(1.4 / 0.7, 1, 0.7 / 0.9);
      roof.position.set(st.px, 3.4, st.pz);
      roof.castShadow = true;
      scene.add(plat, roof);
      for (const k of [-0.3, 0.3]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.8, 6).translate(0, 1.9, 0), mat(C.rail));
        post.position.set(st.px + (st.w > st.d ? k * st.w : 0), 0, st.pz + (st.w > st.d ? 0 : k * st.d));
        scene.add(post);
      }
      // panneau lisible des deux côtés (deux faces dos à dos)
      const signMat = new THREE.MeshBasicMaterial({ map: makeSignTexture(st.name, C), toneMapped: false });
      for (const flip of [0, Math.PI]) {
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.1), signMat);
        sign.position.set(st.px, 4.3, st.pz);
        sign.rotation.y = (st.w > st.d ? 0 : Math.PI / 2) + flip;
        scene.add(sign);
      }
    }
  }

  // ---------- Tremplins ----------
  {
    const rampGeo = wedgeGeometry(RAMP.width, RAMP.h, RAMP.len);
    const rampMat = mat(C.ramp);
    for (const r of ramps) {
      const mesh = new THREE.Mesh(rampGeo, rampMat);
      mesh.position.set(r.x, 0, r.z);
      mesh.rotation.y = r.a;
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
    }
  }

  // ---------- Blé (instancié, une touffe par cellule) ----------
  const wheatGeo = new THREE.BoxGeometry(2.45, 1.3, 2.45).translate(0, 0.65, 0);
  const wheat = new THREE.InstancedMesh(wheatGeo, mat(C.wheat), fieldCells.length);
  const wm = new THREE.Matrix4(), wq = new THREE.Quaternion(), wp = new THREE.Vector3(), ws = new THREE.Vector3();
  function setWheat(i, k) {
    const c = fieldCells[i];
    wq.identity();
    wm.compose(wp.set(c.x, 0, c.z), wq, ws.set(1, k * (0.85 + ((i * 37) % 10) * 0.03), 1));
    wheat.setMatrixAt(i, wm);
  }
  fieldCells.forEach((c, i) => {
    setWheat(i, 1);
    wheat.setColorAt(i, new THREE.Color(rng.pick([C.wheat, C.wheat, C.yellow])));
  });
  wheat.castShadow = true;
  wheat.computeBoundingSphere();
  scene.add(wheat);

  // ---------- Lampadaires (instanciés) ----------
  {
    const spots = [];
    for (const r of ROADS) {
      for (let t = -50; t <= 50; t += 20) {
        if (ROADS.some((q) => Math.abs(q - t) < 8)) continue;
        spots.push([r + RW / 2 + 1.2, t, -1], [t, r - RW / 2 - 1.2, 1]);
      }
    }
    const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.14, 4.6, 6).translate(0, 2.3, 0), mat(C.black), spots.length);
    const heads = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.5, 0.25, 1.2).translate(0, 4.6, 0.45),
      new THREE.MeshStandardMaterial({ color: C.light, emissive: C.light, emissiveIntensity: 0.35 }),
      spots.length,
    );
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    spots.forEach(([x, z, side], i) => {
      // la tête pointe vers la chaussée
      q.setFromAxisAngle(UP, side < 0 ? -Math.PI / 2 : 0);
      m.compose(p.set(x, 0, z), q, s);
      poles.setMatrixAt(i, m);
      heads.setMatrixAt(i, m);
      circles.push({ x, z, r: 0.25 });
    });
    poles.castShadow = true;
    for (const im of [poles, heads]) {
      im.computeBoundingSphere();
      scene.add(im);
    }
  }

  // ---------- Nuages ----------
  {
    const puffs = [];
    for (let k = 0; k < 14; k++) {
      const cx = rng.range(-220, 220), cz = rng.range(-220, 220), cy = rng.range(48, 70);
      for (let j = 0; j < 5; j++) puffs.push([cx + rng.range(-9, 9), cy + rng.range(-1.5, 2), cz + rng.range(-5, 5), rng.range(4, 8)]);
    }
    const clouds = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat('#ffffff', { roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.55 }), puffs.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
    puffs.forEach(([x, y, z, r], i) => {
      m.compose(p.set(x, y, z), q, s.set(r, r * 0.7, r));
      clouds.setMatrixAt(i, m);
    });
    clouds.computeBoundingSphere();
    scene.add(clouds);
  }

  // ---------- Requêtes ----------
  const inRect = (x, z, r) => x > r[0] && x < r[2] && z > r[1] && z < r[3];
  function surfaceAt(x, z) {
    for (let i = 0; i < roadRects.length; i++) if (inRect(x, z, roadRects[i])) return 'road';
    if (x > CROSS.x0 && x < CROSS.x1 && z > CROSS.z0 && z < CROSS.z1) return 'dirt';
    if (x > FIELD.x0 && x < FIELD.x1 && z > FIELD.z0 && z < FIELD.z1) return 'field';
    return 'grass';
  }
  // Hauteur du sol (tremplins seulement)
  function heightAt(x, z) {
    let h = 0;
    for (let i = 0; i < ramps.length; i++) {
      const r = ramps[i];
      const lx = x - r.x, lz = z - r.z;
      const u = lx * r.dx + lz * r.dz; // le long de la pente (0 au pied... len au sommet)
      const v = lx * r.dz - lz * r.dx;
      if (u > 0 && u < RAMP.len && Math.abs(v) < RAMP.width / 2) h = Math.max(h, (u / RAMP.len) * RAMP.h);
    }
    return h;
  }
  // Repousse un cercle (pos {x,z}, rayon) hors des obstacles. Renvoie la normale du choc (ou null).
  const hit = { nx: 0, nz: 0, depth: 0 };
  function collide(pos, r, y = 0) {
    let any = null;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      const cx = Math.max(b.x0, Math.min(pos.x, b.x1));
      const cz = Math.max(b.z0, Math.min(pos.z, b.z1));
      let dx = pos.x - cx, dz = pos.z - cz;
      let d = Math.hypot(dx, dz);
      if (d >= r) continue;
      if (d < 1e-4) {
        // centre dans la boîte : sortir par le côté le plus proche
        const opts = [pos.x - b.x0, b.x1 - pos.x, pos.z - b.z0, b.z1 - pos.z];
        const k = opts.indexOf(Math.min(...opts));
        dx = k === 0 ? -1 : k === 1 ? 1 : 0;
        dz = k === 2 ? -1 : k === 3 ? 1 : 0;
        d = 0;
        pos.x += dx * (opts[k] + r);
        pos.z += dz * (opts[k] + r);
      } else {
        pos.x = cx + (dx / d) * r;
        pos.z = cz + (dz / d) * r;
        dx /= d;
        dz /= d;
      }
      hit.nx = dx;
      hit.nz = dz;
      hit.depth = r - d;
      any = hit;
    }
    for (let i = 0; i < circles.length; i++) {
      const c = circles[i];
      if (y > 2 && c.r < 2) continue; // on saute par-dessus les petits obstacles
      const dx = pos.x - c.x, dz = pos.z - c.z;
      const d = Math.hypot(dx, dz);
      const min = c.r + r;
      if (d >= min || d < 1e-4) continue;
      pos.x = c.x + (dx / d) * min;
      pos.z = c.z + (dz / d) * min;
      hit.nx = dx / d;
      hit.nz = dz / d;
      hit.depth = min - d;
      any = hit;
    }
    const lim = HALF - 3;
    if (Math.abs(pos.x) > lim || Math.abs(pos.z) > lim) {
      hit.nx = Math.abs(pos.x) > lim ? -Math.sign(pos.x) : 0;
      hit.nz = Math.abs(pos.z) > lim ? -Math.sign(pos.z) : 0;
      pos.x = Math.max(-lim, Math.min(lim, pos.x));
      pos.z = Math.max(-lim, Math.min(lim, pos.z));
      any = hit;
    }
    return any;
  }
  function blocked(x, z, r) {
    for (const b of boxes) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return true;
    for (const c of circles) if (Math.hypot(x - c.x, z - c.z) < c.r + r) return true;
    return false;
  }
  function nearestNode(x, z) {
    let best = nodes[0], bd = Infinity;
    for (const n of nodes) {
      const d = (n.x - x) ** 2 + (n.z - z) ** 2;
      if (d < bd) {
        bd = d;
        best = n;
      }
    }
    return best;
  }

  return {
    rail, stations, ramps, RAMP, houses, buildings, binSpots, depot, nodes, fieldCells, wheat, setWheat,
    surfaceAt, heightAt, collide, blocked, nearestNode, FIELD, CROSS, LAKE, roadRects,
    spawn: { x: -40, z: 50, a: 0 }, // devant le garage
  };
}

const UP = new THREE.Vector3(0, 1, 0);

// Prisme triangulaire (toit à deux pans), base 1x1 posée sur y=0, faîte en y=1, le long de x.
function prismGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-0.5, 0);
  s.lineTo(0.5, 0);
  s.lineTo(0, 1);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5);
  g.rotateY(Math.PI / 2);
  return g;
}

// Coin de tremplin : largeur w, hauteur h, longueur len, monte le long de +z (pied en z=0).
function wedgeGeometry(w, h, len) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(len, 0);
  s.lineTo(len, h);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
  g.rotateY(-Math.PI / 2);
  g.translate(w / 2, 0, 0);
  g.computeVertexNormals();
  return g;
}

function makeWindowTexture(C) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = C.window;
  for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) g.fillRect(14 + x * 64, 16 + y * 60, 36, 30);
  g.fillStyle = 'rgba(255,255,255,0.5)';
  for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) g.fillRect(18 + x * 64, 20 + y * 60, 8, 22);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 1);
  return t;
}

function makeSignTexture(text, C) {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 96;
  const g = cv.getContext('2d');
  g.fillStyle = C.signBg;
  g.beginPath();
  g.roundRect(4, 4, 504, 88, 18);
  g.fill();
  g.fillStyle = C.signFg;
  g.font = 'bold 60px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 52);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
