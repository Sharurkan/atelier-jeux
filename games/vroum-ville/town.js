// La ville : carte (rues, quartiers, nationale, rails, champ, cross, lac, rivière), décor 3D et requêtes
// (collisions, hauteur des tremplins, type de sol, graphe des routes pour le voleur et les anneaux).
import { THREE } from '@kit/three.js';
import { isTouch } from '@kit/index.js';

export const WORLD = 624; // carré de -312 à 312 (m)
export const HALF = WORLD / 2;
export const RW = 15; // largeur d'une rue en ville (large : les petits conducteurs débordent)
const SW = 3; // trottoir. Pâté de maisons = 48 - RW - 2 SW = 27 m : si on élargit encore, écarter aussi les rues
const WIDTH = { town: RW, country: 13, nat: 20 }; // ville, route de campagne, nationale
const FIELD = { x0: -74, x1: -36, z0: -151, z1: -121, cell: 2.5 };
const CROSS = { x0: 117, x1: 159, z0: -20, z1: 48 };
const LAKE = { x: -134, z: 134, r: 18 };
const RIVER = [[-134, 146], [-125, 180], [-136, 218], [-132, 254], [-139, 311.4]]; // sort du lac vers le sud
const RIVER_W = 11;
const RAMP = { len: 9, width: 5.5, h: 2.4 };
const ROUND_R = 13; // rond-point : rayon de la chaussée
const ISLAND_R = 4.5; // terre-plein central (assez petit pour attraper un anneau posé au centre)

// Axes des routes. {x, a, b} = rue nord-sud en x, de z=a à z=b. {z, a, b} = rue est-ouest.
const LINES = [
  // ville (une rue tous les 48 m) : centre (-72..72), quartier ouest (-168..-72), sud (72..168), nord (-120..-72)
  { x: -168, a: -72, b: 72, k: 'town' },
  { x: -120, a: -72, b: 72, k: 'town' },
  { x: -72, a: -72, b: 168, k: 'town' },
  { x: -24, a: -72, b: 168, k: 'town' },
  { x: 24, a: -120, b: 168, k: 'town' },
  { x: 72, a: -120, b: 168, k: 'town' },
  { z: -120, a: -24, b: 72, k: 'town' },
  { z: -72, a: -168, b: 72, k: 'town' },
  { z: -24, a: -168, b: 72, k: 'town' },
  { z: 24, a: -168, b: 72, k: 'town' },
  { z: 72, a: -168, b: 72, k: 'town' },
  { z: 120, a: -72, b: 72, k: 'town' },
  { z: 168, a: -72, b: 72, k: 'town' },
  // campagne
  { x: -24, a: -228, b: -72, k: 'country' }, // vers la ferme et la nationale
  { z: 24, a: 72, b: 114, k: 'country' }, // vers le cross
  { z: 120, a: 72, b: 228, k: 'country' },
  { x: 228, a: -228, b: 120, k: 'country' },
  { x: -276, a: -228, b: -24, k: 'country' },
  { z: -24, a: -276, b: -168, k: 'country' },
  // la nationale : la grande ligne droite (près de 600 m)
  { z: -228, a: -292, b: 292, k: 'nat' },
];
const ROUNDABOUTS = [[-24, 120], [-120, 24], [228, 120]];

// Quartiers : contenu de chaque pâté (centre du pâté -> type)
const BLOCKS = {
  // centre (les bâtiments spéciaux sont les points de départ des véhicules, voir HOMES dans main.js)
  '-48,-48': 'caserne', '48,-48': 'police', '48,48': 'entrepot', '-48,48': 'garage', '0,0': 'parc',
  '0,-48': 'mairie', '-48,0': 'commerces', '48,0': 'immeubles', '0,48': 'maisons',
  // ouest : immeubles, commerces, supermarché, stade
  '-96,-48': 'immeubles', '-144,-48': 'maisons', '-96,0': 'commerces', '-144,0': 'immeubles',
  '-96,48': 'supermarche', '-144,48': 'stade',
  // sud : école et maisons. nord : lotissement
  '-48,144': 'ecole', '0,144': 'maisons', '48,144': 'square',
  '0,-96': 'maisons', '48,-96': 'maisons',
};

// Rails : polygone aux coins arrondis {x, z, rayon}. Sort de la ville par l'est, fait le tour par la campagne.
const RAIL_PTS = [
  [-102, 96, 22], [156, 96, 30], [198, 24, 30], [198, -132, 35], [132, -180, 30],
  [-240, -180, 35], [-240, 204, 35], [-180, 252, 30], [-102, 252, 25],
];
// Gares : nom, point sur la voie (sur une ligne droite), côté du quai. L'index 2 (Centrale) sert de départ au train.
const STATIONS = [
  ['Gare de l\'Est', 198, -54, -1, 0],
  ['Gare de la Ferme', -72, -180, 0, 1],
  ['Gare Centrale', 0, 96, 0, -1],
  ['Gare de l\'Ouest', -240, 72, 1, 0],
  ['Gare des Prés', -102, 192, 1, 0],
];

// ---------- Rails : échantillonnés tous les 0,5 m ----------
const RAIL_DS = 0.5;
function buildRail(corners) {
  const m = corners.length;
  const arcs = [];
  for (let i = 0; i < m; i++) {
    const [px, pz] = corners[(i - 1 + m) % m], [cx, cz, r] = corners[i], [nx, nz] = corners[(i + 1) % m];
    let ux = cx - px, uz = cz - pz;
    const l1 = Math.hypot(ux, uz);
    ux /= l1;
    uz /= l1;
    let vx = nx - cx, vz = nz - cz;
    const l2 = Math.hypot(vx, vz);
    vx /= l2;
    vz /= l2;
    const th = Math.acos(Math.max(-1, Math.min(1, ux * vx + uz * vz)));
    const s = Math.sign(ux * vz - uz * vx);
    const t = r * Math.tan(th / 2);
    const ax = cx - ux * t, az = cz - uz * t;
    const ox = ax - uz * r * s, oz = az + ux * r * s;
    arcs.push({ ax, az, bx: cx + vx * t, bz: cz + vz * t, ox, oz, r, a0: Math.atan2(az - oz, ax - ox), sweep: th * s });
  }
  const pts = [];
  for (let i = 0; i < m; i++) {
    const p = arcs[(i - 1 + m) % m], a = arcs[i];
    const n = Math.round(Math.hypot(a.ax - p.bx, a.az - p.bz) / RAIL_DS);
    for (let k = 0; k < n; k++) pts.push(p.bx + ((a.ax - p.bx) * k) / n, p.bz + ((a.az - p.bz) * k) / n);
    const na = Math.max(2, Math.round((Math.abs(a.sweep) * a.r) / RAIL_DS));
    for (let k = 0; k < na; k++) {
      const ang = a.a0 + (a.sweep * k) / na;
      pts.push(a.ox + Math.cos(ang) * a.r, a.oz + Math.sin(ang) * a.r);
    }
  }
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
  const AWN = [C.red, C.blue, C.yellow, C.green, C.orange];
  const CAR_COLS = [C.red, C.blue, C.yellow, C.green, C.orange, C.white, C.purple, C.grey];
  const FACADES = [C.white, C.stone, ...C.houses];

  // ---------- Collisions (boîtes et cercles, rangés dans une grille) ----------
  const boxes = []; // {x0,x1,z0,z1,h}  h : hauteur (on saute par-dessus ce qui est bas)
  const circles = []; // {x,z,r,h}
  const solid = (x0, z0, x1, z1, h = 20) => boxes.push({ x0, z0, x1, z1, h });
  const solidC = (x, z, r, h = 20) => circles.push({ x, z, r, h });

  // Occupation du sol (cases de 2 m) : où l'on peut encore planter des arbres
  const OC = 2, ON = WORLD / OC;
  const occ = new Uint8Array(ON * ON);
  const oi = (v) => Math.max(0, Math.min(ON - 1, Math.floor((v + HALF) / OC)));
  const occRect = (x0, z0, x1, z1) => {
    for (let z = oi(Math.min(z0, z1)); z <= oi(Math.max(z0, z1)); z++) for (let x = oi(Math.min(x0, x1)); x <= oi(Math.max(x0, x1)); x++) occ[z * ON + x] = 1;
  };
  const occCircle = (cx, cz, r) => {
    for (let z = oi(cz - r); z <= oi(cz + r); z++) {
      for (let x = oi(cx - r); x <= oi(cx + r); x++) {
        if (Math.hypot(x * OC - HALF + 1 - cx, z * OC - HALF + 1 - cz) < r + 1) occ[z * ON + x] = 1;
      }
    }
  };
  const occFree = (x, z) => !occ[oi(z) * ON + oi(x)];

  // ---------- Décor : objets simples instanciés (une couleur par instance) ----------
  const propBoxes = [], propCyls = [];
  // centre (x, y, z), taille, couleur, rotations (lacet, tangage, roulis)
  const pbox = (x, y, z, w, h, d, col, ry = 0, rx = 0, rz = 0) => propBoxes.push([x, y, z, w, h, d, col, ry, rx, rz]);
  const pcyl = (x, y, z, r, h, col, ry = 0, rx = 0, rz = 0) => propCyls.push([x, y, z, r * 2, h, r * 2, col, ry, rx, rz]);
  const rot = (x, z, lx, lz, a, out) => {
    out[0] = x + lx * Math.cos(a) + lz * Math.sin(a);
    out[1] = z - lx * Math.sin(a) + lz * Math.cos(a);
    return out;
  };
  const tmp2 = [0, 0];
  const signs = []; // panneaux texte (un seul atlas)
  const addSign = (text, x, y, z, yaw, w, h = 1.2, double = false) => signs.push({ text, x, y, z, yaw, w, h, double });
  const groundOps = []; // dessins au sol avant les routes
  const markOps = []; // marquages après les routes
  const lots = []; // parkings et aires goudronnées [x0,z0,x1,z1]
  const trees = [];
  const tree = (x, z, k) => {
    trees.push({ x, z, k });
    occCircle(x, z, 2);
  };

  // ---------- Routes, graphe ----------
  const roadRects = [];
  const roadKind = [];
  for (const L of LINES) {
    const h = WIDTH[L.k] / 2;
    L.w = WIDTH[L.k];
    if (L.x !== undefined) roadRects.push([L.x - h, L.a - h, L.x + h, L.b + h]);
    else roadRects.push([L.a - h, L.z - h, L.b + h, L.z + h]);
    roadKind.push(L.k);
  }
  const nodes = [];
  const nodeAt = (x, z) => {
    let n = nodes.find((m) => Math.abs(m.x - x) < 0.01 && Math.abs(m.z - z) < 0.01);
    if (!n) nodes.push((n = { x, z, links: [], id: nodes.length, round: ROUNDABOUTS.some(([rx, rz]) => rx === x && rz === z) }));
    return n;
  };
  const onLine = LINES.map(() => new Set());
  LINES.forEach((v, i) => {
    if (v.x === undefined) return;
    LINES.forEach((h, j) => {
      if (h.z === undefined) return;
      if (v.x >= h.a && v.x <= h.b && h.z >= v.a && h.z <= v.b) {
        const n = nodeAt(v.x, h.z);
        onLine[i].add(n);
        onLine[j].add(n);
      }
    });
  });
  LINES.forEach((L, i) => {
    if (L.x !== undefined) onLine[i].add(nodeAt(L.x, L.a)).add(nodeAt(L.x, L.b));
    else onLine[i].add(nodeAt(L.a, L.z)).add(nodeAt(L.b, L.z));
  });
  const edges = []; // {a, b, k, w}
  LINES.forEach((L, i) => {
    const list = [...onLine[i]].sort((p, q) => (L.x !== undefined ? p.z - q.z : p.x - q.x));
    for (let k = 0; k + 1 < list.length; k++) {
      const a = list[k], b = list[k + 1];
      if (a.links.includes(b)) continue;
      a.links.push(b);
      b.links.push(a);
      edges.push({ a, b, k: L.k, w: L.w });
    }
  });
  // marge libre autour d'un carrefour (pour lampadaires, poubelles, pointillés)
  const clr = (n) => (n.round ? ROUND_R + 3 : RW / 2 + 4.5);
  // rien ne pousse à moins de 7 m d'une chaussée : la vue reste dégagée
  for (const r of roadRects) occRect(r[0] - 7, r[1] - 7, r[2] + 7, r[3] + 7);
  for (const [x, z] of ROUNDABOUTS) occCircle(x, z, ROUND_R + 7);

  // ---------- Rails, passages à niveau, gares ----------
  const rail = buildRail(RAIL_PTS);
  for (let i = 0; i < rail.n; i += 4) occCircle(rail.xs[i], rail.zs[i], 4);
  const roadIndexAt = (x, z) => {
    for (let i = 0; i < roadRects.length; i++) {
      const r = roadRects[i];
      if (x > r[0] && x < r[2] && z > r[1] && z < r[3]) return i;
    }
    return -1;
  };
  const crossings = []; // {x, z, ri}
  {
    let start = -1;
    for (let i = 0; i <= rail.n; i++) {
      const k = i % rail.n;
      const ri = i < rail.n ? roadIndexAt(rail.xs[k], rail.zs[k]) : -1;
      if (ri >= 0 && start < 0) start = i;
      if (ri < 0 && start >= 0) {
        const mid = ((start + i - 1) >> 1) % rail.n;
        crossings.push({ x: rail.xs[mid], z: rail.zs[mid], ri: roadIndexAt(rail.xs[mid], rail.zs[mid]) });
        start = -1;
      }
    }
  }
  const nearCrossing = (x, z, d) => crossings.some((c) => Math.abs(c.x - x) < d && Math.abs(c.z - z) < d);

  const stations = [];
  for (const [name, x, z, nx, nz] of STATIONS) {
    const px = x + nx * 4, pz = z + nz * 4;
    const along = nz !== 0; // quai le long de x
    const w = along ? 22 : 3, d = along ? 3 : 22;
    solid(px - w / 2, pz - d / 2, px + w / 2, pz + d / 2, 0.6);
    occRect(px - w / 2 - 2, pz - d / 2 - 2, px + w / 2 + 2, pz + d / 2 + 2);
    stations.push({ x, z, px, pz, w, d, name, s: rail.nearestS(x, z), nx, nz });
  }

  // ---------- Bâtiments ----------
  const buildings = []; // {x,z,w,d,h,color,roof,kind}
  const houses = []; // ceux qui peuvent brûler ou recevoir un colis
  const nearRound = (x, z, w, d, m) =>
    ROUNDABOUTS.some(([rx, rz]) => Math.hypot(Math.max(Math.abs(rx - x) - w / 2, 0), Math.max(Math.abs(rz - z) - d / 2, 0)) < m);
  function B(b) {
    if (nearRound(b.x, b.z, b.w, b.d, ROUND_R + 2)) return null;
    buildings.push(b);
    solid(b.x - b.w / 2, b.z - b.d / 2, b.x + b.w / 2, b.z + b.d / 2);
    occRect(b.x - b.w / 2 - 2, b.z - b.d / 2 - 2, b.x + b.w / 2 + 2, b.z + b.d / 2 + 2);
    if (b.kind === 'maison' || b.kind === 'immeuble' || b.kind === 'commerce') houses.push(b);
    return b;
  }
  const floors = (n) => n * 3.2 + 0.4; // hauteur alignée sur les rangées de fenêtres
  // porte sur une façade (face : direction de la façade, en lacet)
  const door = (b, face, w = 1.6, h = 2.4, col = C.doorDark, off = 0) => {
    const fx = Math.round(Math.sin(face)), fz = Math.round(Math.cos(face));
    const half = fx ? b.w / 2 : b.d / 2;
    pbox(b.x + fx * (half + 0.05) + (fz ? off : 0), h / 2, b.z + fz * (half + 0.05) + (fx ? off : 0), w, h, 0.1, col, face);
  };
  const frontSign = (b, text, face = 0, w = b.w * 0.7, y = b.h - 1.6) => {
    const fx = Math.round(Math.sin(face)), fz = Math.round(Math.cos(face));
    const half = fx ? b.w / 2 : b.d / 2;
    addSign(text, b.x + fx * (half + 0.08), y, b.z + fz * (half + 0.08), face, w, 2.2);
  };
  const hedge = (x0, z0, x1, z1) => {
    if (Math.hypot(x1 - x0, z1 - z0) < 1.5) return;
    for (const [rx, rz] of ROUNDABOUTS) if (Math.hypot(x0 - rx, z0 - rz) < ROUND_R + 3 || Math.hypot(x1 - rx, z1 - rz) < ROUND_R + 3) return;
    const w = Math.abs(x1 - x0) || 0.8, d = Math.abs(z1 - z0) || 0.8;
    pbox((x0 + x1) / 2, 0.5, (z0 + z1) / 2, w, 1, d, C.greenDark);
    solid(Math.min(x0, x1) - (x0 === x1 ? 0.4 : 0), Math.min(z0, z1) - (z0 === z1 ? 0.4 : 0), Math.max(x0, x1) + (x0 === x1 ? 0.4 : 0), Math.max(z0, z1) + (z0 === z1 ? 0.4 : 0), 1);
  };
  const bench = (x, z, yaw) => {
    pbox(x, 0.45, z, 1.8, 0.12, 0.5, C.trunk, yaw);
    rot(x, z, 0, -0.24, yaw, tmp2);
    pbox(tmp2[0], 0.78, tmp2[1], 1.8, 0.45, 0.1, C.trunk, yaw);
    for (const lx of [-0.75, 0.75]) {
      rot(x, z, lx, 0, yaw, tmp2);
      pbox(tmp2[0], 0.2, tmp2[1], 0.12, 0.4, 0.5, C.black, yaw);
    }
    solidC(x, z, 0.8, 1);
  };
  const car = (x, z, yaw, col) => {
    pbox(x, 0.62, z, 1.8, 0.75, 4, col, yaw);
    rot(x, z, 0, -0.2, yaw, tmp2);
    pbox(tmp2[0], 1.28, tmp2[1], 1.6, 0.58, 2.1, C.glass, yaw);
    for (const [lx, lz] of [[-0.86, 1.3], [0.86, 1.3], [-0.86, -1.3], [0.86, -1.3]]) {
      rot(x, z, lx, lz, yaw, tmp2);
      pcyl(tmp2[0], 0.34, tmp2[1], 0.34, 0.3, C.tire, yaw, 0, Math.PI / 2);
    }
    const along = Math.abs(Math.sin(yaw)) > 0.5;
    const hw = along ? 2.05 : 0.95, hd = along ? 0.95 : 2.05;
    solid(x - hw, z - hd, x + hw, z + hd, 1.6);
  };
  const flagpole = (x, z) => {
    pcyl(x, 3.5, z, 0.08, 7, C.white);
    const cols = [C.blue, C.white, C.red];
    for (let i = 0; i < 3; i++) pbox(x + 0.35 + i * 0.6, 6.3, z, 0.6, 1.1, 0.05, cols[i]);
    solidC(x, z, 0.2, 7);
  };
  const lamps = []; // [x, z, yaw] : la tête pointe vers la chaussée

  // --- Types de pâtés ---
  function maisons(cx, cz) {
    for (const ox of [-7, 7]) {
      for (const oz of [-7, 7]) {
        const w = rng.range(8.5, 10), d = rng.range(8.5, 10);
        B({ x: cx + ox, z: cz + oz, w, d, h: floors(rng.chance(0.6) ? 2 : 1), color: rng.pick(C.houses), roof: rng.pick(C.roofs), kind: 'maison' });
      }
    }
    // haies sur le pourtour, ouvertes au milieu de chaque côté (allées)
    const e = 13;
    for (const s of [-1, 1]) {
      hedge(cx - 12.6, cz + s * e, cx - 3, cz + s * e);
      hedge(cx + 3, cz + s * e, cx + 12.6, cz + s * e);
      hedge(cx + s * e, cz - 12.6, cx + s * e, cz - 3);
      hedge(cx + s * e, cz + 3, cx + s * e, cz + 12.6);
    }
    tree(cx, cz, 0.7);
  }
  function immeubles(cx, cz) {
    for (const ox of [-7, 7]) {
      for (const oz of [-7, 7]) {
        const w = rng.range(10, 11.5), d = rng.range(10, 11.5);
        const b = B({ x: cx + ox, z: cz + oz, w, d, h: floors(rng.int(3, 6)), color: rng.pick(FACADES), roof: 'flat', kind: 'immeuble' });
        if (!b) continue;
        pbox(b.x + rng.range(-2, 2), b.h + 1.1, b.z + rng.range(-2, 2), 2.2, 1, 1.6, C.grey); // clim sur le toit
        door(b, oz < 0 ? Math.PI : 0, 2, 2.4, C.glass);
      }
    }
    groundOps.push(() => rectG(cx - 2.5, cz - 13, cx + 2.5, cz + 13, C.path));
  }
  function shop(x, z, w, d, face) {
    const b = B({ x, z, w, d, h: floors(rng.chance(0.5) ? 2 : 1), color: rng.pick(C.houses), roof: 'flat', kind: 'commerce' });
    if (!b) return;
    const fx = Math.round(Math.sin(face)), fz = Math.round(Math.cos(face));
    const half = fx ? w / 2 : d / 2, len = (fx ? d : w) - 1.2;
    pbox(x + fx * (half + 0.85), 3.0, z + fz * (half + 0.85), len, 0.12, 1.8, rng.pick(AWN), face, 0.35); // auvent
    door(b, face, 1.6, 2.3, C.glass);
  }
  function commerces(cx, cz) {
    for (const ox of [-9, 0, 9]) {
      shop(cx + ox, cz - 9, 8.4, 8, Math.PI);
      shop(cx + ox, cz + 9, 8.4, 8, 0);
    }
    shop(cx - 9, cz, 8, 7.6, -Math.PI / 2);
    shop(cx + 9, cz, 8, 7.6, Math.PI / 2);
    tree(cx, cz, 0.75);
  }
  function parc(cx, cz) {
    groundOps.push(() => {
      circleG(cx, cz, 7.5, C.path);
      rectG(cx - 1.8, cz - 15.5, cx + 1.8, cz + 15.5, C.path);
      rectG(cx - 15.5, cz - 1.8, cx + 15.5, cz + 1.8, C.path);
    });
    // fontaine
    pcyl(cx, 0.4, cz, 3.7, 0.8, C.stone);
    pcyl(cx, 0.78, cz, 3.2, 0.1, C.water);
    pcyl(cx, 1.2, cz, 0.5, 2.4, C.stone);
    pcyl(cx, 2.3, cz, 0.9, 0.4, C.stone);
    solidC(cx, cz, 3.8);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4; // un par coin, allées libres
      tree(cx + Math.cos(a) * 11, cz + Math.sin(a) * 11, rng.range(0.8, 1.1));
    }
    for (const [bx, bz, a] of [[4.5, 9, Math.PI / 2], [-4.5, -9, -Math.PI / 2], [9, -4.5, 0], [-9, 4.5, Math.PI]]) bench(cx + bx, cz + bz, a);
  }
  function square(cx, cz) {
    groundOps.push(() => {
      rectG(cx - 1.5, cz - 13, cx + 1.5, cz + 13, C.path);
      rectG(cx - 13, cz - 1.5, cx + 13, cz + 1.5, C.path);
      circleG(cx + 7, cz + 7, 3.2, C.sand); // bac à sable
    });
    // toboggan
    pbox(cx - 7, 1.1, cz + 5.5, 0.9, 2.2, 0.9, C.red);
    pbox(cx - 7, 1.1, cz + 7.4, 0.8, 0.1, 3.6, C.yellow, 0, -0.6);
    solidC(cx - 7, cz + 6.5, 1.6, 2.2);
    for (const [tx, tz] of [[-8, -8], [8, -8], [-11, 9]]) tree(cx + tx, cz + tz, rng.range(0.8, 1.15));
    for (const [bx, bz, a] of [[3, -5, Math.PI / 2], [-3, 5, -Math.PI / 2], [5, 3, 0], [-5, -3, Math.PI]]) bench(cx + bx, cz + bz, a);
    for (const s of [-1, 1]) {
      hedge(cx - 12.6, cz + s * 13, cx - 3, cz + s * 13);
      hedge(cx + 3, cz + s * 13, cx + 12.6, cz + s * 13);
    }
  }
  function mairie(cx, cz) {
    const b = B({ x: cx, z: cz - 5, w: 22, d: 12, h: floors(3), color: C.white, roof: C.roofs[2], kind: 'mairie' });
    frontSign(b, 'MAIRIE', 0, 12, b.h - 1.8);
    door(b, 0, 2.6, 3, C.doorDark);
    groundOps.push(() => rectG(cx - 13, cz + 1.5, cx + 13, cz + 13.5, C.path));
    flagpole(cx - 0.9, cz + 8);
    bench(cx - 7, cz + 9, Math.PI);
    bench(cx + 7, cz + 9, Math.PI);
    tree(cx - 11, cz + 11, 0.8);
    tree(cx + 11, cz + 11, 0.8);
  }
  function ecole(cx, cz) {
    const b = B({ x: cx, z: cz - 6, w: 24, d: 10, h: floors(2), color: C.houses[5], roof: C.roofs[0], kind: 'ecole' });
    B({ x: cx - 8, z: cz + 5, w: 8, d: 12, h: floors(1), color: C.houses[5], roof: 'flat', kind: 'ecole' });
    frontSign(b, 'ÉCOLE', Math.PI, 10, 4.6);
    door(b, Math.PI, 2.4, 2.6, C.doorDark);
    // cour : marelle et panier de basket
    groundOps.push(() => {
      rectG(cx - 2, cz + 1, cx + 13, cz + 13, C.path);
      g.strokeStyle = C.white;
      g.lineWidth = 0.12 * ppm;
      for (let k = 0; k < 5; k++) g.strokeRect(P(cx + 2), P(cz + 3 + k * 1.2), 1.2 * ppm, 1.2 * ppm);
    });
    pcyl(cx + 12, 1.5, cz + 7, 0.1, 3, C.grey);
    pbox(cx + 11.85, 3.1, cz + 7, 0.1, 1, 1.5, C.white);
    solidC(cx + 12, cz + 7, 0.25, 3);
    flagpole(cx + 4, cz + 12);
    tree(cx - 12, cz + 12, 0.8);
  }
  function supermarche(cx, cz) {
    const b = B({ x: cx + 2, z: cz - 6, w: 22, d: 13, h: floors(2), color: C.white, roof: 'flat', kind: 'magasin' });
    pbox(b.x, 5.6, b.z + b.d / 2 + 0.07, b.w, 1.2, 0.12, C.red);
    frontSign(b, 'SUPERMARCHÉ', 0, 12, 4.2);
    door(b, 0, 4, 2.6, C.glass);
    lots.push([cx - 13, cz + 1.5, cx + 13, cz + 13.5]);
    for (let x = cx - 11; x <= cx + 11.1; x += 2.8) {
      markOps.push(() => rectG(x - 1.4 - 0.06, cz + 7, x - 1.4 + 0.06, cz + 12, C.line));
      if (rng.chance(0.65)) car(x, cz + 9.6, 0, rng.pick(CAR_COLS));
    }
  }
  function stade(cx, cz) {
    groundOps.push(() => {
      rectG(cx - 12, cz - 6.5, cx + 12, cz + 11, C.grass2);
      g.strokeStyle = C.white;
      g.lineWidth = 0.15 * ppm;
      g.strokeRect(P(cx - 11), P(cz - 5.5), 22 * ppm, 15.5 * ppm);
      g.beginPath();
      g.moveTo(P(cx), P(cz - 5.5));
      g.lineTo(P(cx), P(cz + 10));
      g.stroke();
      g.beginPath();
      g.arc(P(cx), P(cz + 2.25), 2.5 * ppm, 0, Math.PI * 2);
      g.stroke();
    });
    for (const s of [-1, 1]) {
      // buts
      for (const dz of [-2.4, 2.4]) {
        pcyl(cx + s * 11, 1, cz + 2.25 + dz, 0.08, 2, C.white);
        solidC(cx + s * 11, cz + 2.25 + dz, 0.2, 2);
      }
      pbox(cx + s * 11, 2, cz + 2.25, 0.12, 0.12, 4.9, C.white);
    }
    // tribune
    const cols = [C.blue, C.white, C.blue];
    for (let i = 0; i < 3; i++) pbox(cx, 0.4 + i * 0.4, cz - 9 - i * 1.3, 16, 0.8 + i * 0.8, 1.3, cols[i]);
    solid(cx - 8, cz - 13.6, cx + 8, cz - 8.3, 2.4);
    signs.push({ text: 'STADE', x: cx, y: 3.3, z: cz - 12.1, yaw: 0, w: 6, h: 1.2, double: true });
  }
  function caserne(cx, cz) {
    const b = B({ x: cx, z: cz - 3, w: 22, d: 16, h: 7, color: C.red, roof: 'flat', kind: 'caserne' });
    frontSign(b, 'POMPIERS');
    door(b, 0, 6, 4.2, C.doorDark, -5);
    door(b, 0, 6, 4.2, C.doorDark, 5);
  }
  function police(cx, cz) {
    const b = B({ x: cx, z: cz - 3, w: 22, d: 16, h: 6.5, color: C.blue, roof: 'flat', kind: 'police' });
    frontSign(b, 'POLICE');
    door(b, 0, 2.4, 2.6, C.glass);
  }
  function entrepot(cx, cz) {
    const b = B({ x: cx, z: cz - 4, w: 24, d: 15, h: 8, color: C.grey, roof: 'flat', kind: 'entrepot' });
    frontSign(b, 'ENTREPÔT');
    door(b, 0, 7, 5, C.doorDark);
  }
  function garage(cx, cz) {
    const b = B({ x: cx, z: cz - 3, w: 20, d: 15, h: 6, color: C.orange, roof: 'flat', kind: 'garage' });
    frontSign(b, 'GARAGE');
    door(b, 0, 6, 4.2, C.doorDark, -5);
    door(b, 0, 6, 4.2, C.doorDark, 5);
  }
  const GEN = { maisons, immeubles, commerces, parc, square, mairie, ecole, supermarche, stade, caserne, police, entrepot, garage };
  for (const [key, kind] of Object.entries(BLOCKS)) {
    const [cx, cz] = key.split(',').map(Number);
    occRect(cx - 16, cz - 16, cx + 16, cz + 16); // pas d'arbres au hasard dans les pâtés
    GEN[kind](cx, cz);
  }

  // --- Gare Centrale : bâtiment, second quai, parkings, clôtures le long des voies ---
  {
    const b = B({ x: 0, z: 105.5, w: 16, d: 7, h: floors(2), color: C.houses[1], roof: C.roofs[1], kind: 'gare' });
    frontSign(b, 'GARE', 0, 6, 4.6);
    door(b, 0, 2.4, 2.6, C.glass);
    pbox(0, 0.3, 100, 22, 0.6, 3, C.stone);
    solid(-11, 98.5, 11, 101.5, 0.6);
    bench(-6, 100.4, 0);
    bench(6, 100.4, 0);
    for (const [x0, x1] of [[-65, -31], [31, 65]]) {
      lots.push([x0, 102.2, x1, 109.5]);
      for (let x = x0 + 5; x <= x1 - 5; x += 2.8) {
        markOps.push(() => rectG(x - 1.46, 103, x - 1.34, 107.8, C.line));
        if (rng.chance(0.6)) car(x, 105.6, rng.chance(0.5) ? 0 : Math.PI, rng.pick(CAR_COLS));
      }
    }
    occRect(-72, 82, 120, 110);
    // clôtures (on traverse les voies aux passages à niveau)
    const gaps = [[-83, -61], [-35, -13], [-12, 12], [13, 35], [61, 83]];
    for (const fz of [90, 102]) {
      let x = -61;
      for (const [g0, g1] of [...gaps.slice(1), [120, 120]]) {
        if (g0 - x > 2) fence(x, fz, g0, fz);
        x = Math.max(x, g1);
      }
    }
  }
  function fence(x0, z0, x1, z1) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const yaw = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    for (const y of [0.5, 0.95]) pbox(cx, y, cz, len, 0.12, 0.08, C.white, yaw);
    const n = Math.max(1, Math.round(len / 2.5));
    for (let i = 0; i <= n; i++) pbox(x0 + ((x1 - x0) * i) / n, 0.55, z0 + ((z1 - z0) * i) / n, 0.14, 1.1, 0.14, C.white, yaw);
    solid(Math.min(x0, x1) - 0.15, Math.min(z0, z1) - 0.15, Math.max(x0, x1) + 0.15, Math.max(z0, z1) + 0.15, 1.2);
  }

  // --- Quais et abris des gares ---
  for (const st of stations) {
    const along = st.w > st.d;
    pbox(st.px, 0.3, st.pz, st.w, 0.6, st.d, C.stone);
    // abri un peu en retrait du bord des voies
    const bx = st.px + st.nx * 0.4, bz = st.pz + st.nz * 0.4;
    pbox(bx, 3.4, bz, along ? st.w * 0.6 : st.d + 1.2, 0.3, along ? st.d + 1.2 : st.d * 0.6, C.red);
    for (const k of [-0.25, 0.25]) pcyl(bx + (along ? k * st.w : 0), 2, bz + (along ? 0 : k * st.d), 0.12, 2.8, C.rail);
    addSign(st.name, bx, 4.3, bz, along ? 0 : Math.PI / 2, 6.5, 1.1, true);
    bench(bx + (along ? 4 : 0), bz + (along ? 0 : 4), along ? (st.nz > 0 ? Math.PI : 0) : st.nx > 0 ? -Math.PI / 2 : Math.PI / 2);
  }

  // --- Campagne : ferme, maisons isolées, éoliennes, station-service ---
  B({ x: -88, z: -135, w: 12, d: 14, h: 7, color: C.red, roof: C.roofs[0], kind: 'grange' });
  frontSign(buildings[buildings.length - 1], 'FERME', 0, 8.4, 5.4);
  B({ x: -107, z: -133, w: 10, d: 9, h: floors(2), color: C.houses[0], roof: C.roofs[3], kind: 'maison' });
  pcyl(-98, 5, -147, 2.6, 10, C.grey);
  pcyl(-98, 10.4, -147, 2.7, 0.8, C.red);
  solidC(-98, -147, 2.7);
  occRect(-114, -149, -80, -123);
  B({ x: -2, z: 191, w: 10, d: 9, h: floors(2), color: C.houses[2], roof: C.roofs[0], kind: 'maison' });
  B({ x: 8, z: 208, w: 12, d: 8, h: 5.5, color: C.red, roof: C.roofs[1], kind: 'hangar' });
  pcyl(14, 4.5, 190, 2.2, 9, C.grey);
  solidC(14, 190, 2.3);
  for (const [x, z, a] of [[213, -168, 0], [213, -114, 0], [243, -72, 1], [243, 66, 1], [213, 74, 0], [-211, -39, 2], [-182, -39, 2]]) {
    const b = B({ x, z, w: rng.range(8.5, 10), d: rng.range(8.5, 10), h: floors(rng.chance(0.5) ? 2 : 1), color: rng.pick(C.houses), roof: rng.pick(C.roofs), kind: 'maison' });
    if (b) door(b, a === 0 ? Math.PI / 2 : a === 1 ? -Math.PI / 2 : Math.PI, 1.4, 2.3);
  }
  for (const [x, z] of [[270, -120], [276, -54], [270, 12]]) {
    pcyl(x, 11, z, 0.55, 22, C.white);
    pbox(x + 0.4, 22.4, z, 2.6, 1.2, 1.2, C.white);
    for (let i = 0; i < 3; i++) {
      const phi = (i / 3) * Math.PI * 2 + x;
      pbox(x - 1.1, 22.4 + Math.cos(phi) * 4.6, z - Math.sin(phi) * 4.6, 0.15, 9, 0.6, C.white, Math.PI / 2, 0, -phi);
    }
    solidC(x, z, 0.8);
    occCircle(x, z, 3);
  }
  {
    // station-service au bord de la nationale
    const sx = 120, sz = -211;
    lots.push([sx - 14, -218, sx + 14, sz + 6]);
    pbox(sx, 4.9, sz, 16, 0.5, 8, C.white);
    pbox(sx, 4.4, sz - 4.05, 16, 0.5, 0.1, C.red);
    for (const [ox, oz] of [[-7, -3], [7, -3], [-7, 3], [7, 3]]) {
      pcyl(sx + ox, 2.3, sz + oz, 0.2, 4.6, C.grey);
      solidC(sx + ox, sz + oz, 0.3);
    }
    for (const ox of [-3.5, 3.5]) {
      pbox(sx + ox, 0.8, sz, 0.8, 1.6, 0.6, C.red);
      solidC(sx + ox, sz, 0.6, 1.6);
    }
    addSign('STATION', sx, 5.6, sz - 4.15, Math.PI, 6, 1.1);
    const b = B({ x: sx, z: sz + 11, w: 12, d: 5, h: floors(1), color: C.white, roof: 'flat', kind: 'boutique' });
    door(b, Math.PI, 2, 2.4, C.glass);
    occRect(sx - 16, -220, sx + 16, sz + 15);
  }
  // panneaux d'entrée de ville et de la nationale
  const roadSign = (text, x, z, yaw, w = 7) => {
    rot(x, z, -w / 2 + 0.5, 0, yaw, tmp2);
    pcyl(tmp2[0], 1.5, tmp2[1], 0.08, 3, C.grey);
    solidC(tmp2[0], tmp2[1], 0.15, 3);
    rot(x, z, w / 2 - 0.5, 0, yaw, tmp2);
    pcyl(tmp2[0], 1.5, tmp2[1], 0.08, 3, C.grey);
    solidC(tmp2[0], tmp2[1], 0.15, 3);
    addSign(text, x, 3, z, yaw, w, 1.3, true);
  };
  roadSign('VROUM VILLE', -13, -156, 0);
  roadSign('VROUM VILLE', 132, 131.5, Math.PI / 2);
  roadSign('VROUM VILLE', -228, -35.5, Math.PI / 2);
  roadSign('LIGNE DROITE', -286, -213, Math.PI / 2, 7.5);
  roadSign('LIGNE DROITE', 282, -243, Math.PI / 2, 7.5);
  // balises blanches le long de la nationale
  for (let x = -284; x <= 284; x += 24) for (const s of [-1, 1]) if (roadIndexAt(x, -228 + s * 12.5) < 0) pbox(x, 0.5, -228 + s * 11.6, 0.2, 1, 0.2, C.white);

  // Ballots de paille dans le pré du sud
  for (const [x, z] of [[36, 228], [50, 246], [66, 223], [43, 269], [72, 257], [-36, 240], [-54, 266]]) {
    pcyl(x, 0.75, z, 0.75, 1.4, C.wheat, rng.range(0, 3), 0, Math.PI / 2);
    solidC(x, z, 0.9, 1.5);
  }

  // ---------- Champs de décor (rangs de cultures) ----------
  const crops = [
    { x0: -228, z0: -156, x1: -182, z1: -86, a: C.grassLight, b: C.grass2 },
    { x0: 90, z0: -142, x1: 168, z1: -74, a: C.wheat, b: C.yellow },
    { x0: -72, z0: 182, x1: -14, z1: 290, a: C.soil, b: C.soilDark },
    { x0: 26, z0: 182, x1: 90, z1: 290, a: C.grassLight, b: C.grass },
    { x0: 120, z0: 146, x1: 216, z1: 290, a: C.wheat, b: C.grassLight },
  ];
  for (const f of crops) occRect(f.x0, f.z0, f.x1, f.z1);

  // ---------- Tremplins ----------
  const ramps = [
    { x: 129, z: -6, a: 0 },
    { x: 147, z: 8, a: Math.PI },
    { x: 129, z: 28, a: 0 },
    { x: 147, z: 40, a: Math.PI },
    { x: 135, z: 18, a: Math.PI / 2 },
    { x: -4, z: 72, a: Math.PI / 2 }, // rue du sud, pour s'amuser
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
  occRect(FIELD.x0 - 5, FIELD.z0 - 5, FIELD.x1 + 5, FIELD.z1 + 5);
  occRect(CROSS.x0 - 4, CROSS.z0 - 4, CROSS.x1 + 4, CROSS.z1 + 4);
  occCircle(LAKE.x, LAKE.z, LAKE.r + 4);
  for (const l of lots) occRect(l[0] - 1, l[1] - 1, l[2] + 1, l[3] + 1);

  // Rivière : bords solides (on ne roule pas dans l'eau)
  const riverPts = [];
  for (let i = 0; i + 1 < RIVER.length; i++) {
    const [x0, z0] = RIVER[i], [x1, z1] = RIVER[i + 1];
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 3);
    for (let k = 0; k < n; k++) riverPts.push([x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n]);
  }
  riverPts.push(RIVER[RIVER.length - 1]);
  for (const [x, z] of riverPts) {
    solidC(x, z, RIVER_W / 2 - 0.5);
    occCircle(x, z, RIVER_W / 2 + 4);
  }
  const riverXAt = (z) => {
    for (let i = 0; i + 1 < RIVER.length; i++) {
      const [x0, z0] = RIVER[i], [x1, z1] = RIVER[i + 1];
      if (z >= z0 && z <= z1) return x0 + ((x1 - x0) * (z - z0)) / (z1 - z0);
    }
    return RIVER[0][0];
  };
  circles.push({ x: LAKE.x, z: LAKE.z, r: LAKE.r - 1, h: 20 });

  // ---------- Rues : lampadaires, poubelles, panneaux stop ----------
  const binSpots = [];
  const stops = []; // [x, z, yaw]
  for (const e of edges) {
    const dx = Math.sign(e.b.x - e.a.x), dz = Math.sign(e.b.z - e.a.z);
    const L = Math.abs(e.b.x - e.a.x) + Math.abs(e.b.z - e.a.z);
    const nx = dz, nz = -dx; // normale à la rue
    if (e.k === 'town') {
      const off = RW / 2 + 1.2;
      for (let t = 12; t < L; t += 24) {
        if (t < clr(e.a) || t > L - clr(e.b)) continue;
        const side = (t / 24) % 2 < 1 ? 1 : -1;
        const x = e.a.x + dx * t + nx * off * side, z = e.a.z + dz * t + nz * off * side;
        if (nearCrossing(x, z, RW / 2 + 4)) continue;
        lamps.push([x, z, Math.atan2(-nx * side, -nz * side)]);
      }
      for (let t = 18; t < L - 12; t += 8) {
        if (t < clr(e.a) + 4 || t > L - clr(e.b) - 4 || Math.abs((t % 24) - 12) < 3) continue;
        for (const s of [-1, 1]) {
          const tt = t + rng.range(-1.5, 1.5);
          const x = e.a.x + dx * tt + nx * (RW / 2 + 1) * s, z = e.a.z + dz * tt + nz * (RW / 2 + 1) * s;
          if (nearCrossing(x, z, RW / 2 + 4)) continue;
          binSpots.push({ x, z });
        }
      }
    }
    // stop à l'entrée des carrefours, côté droit (sur les rues nord-sud et les routes de campagne)
    for (const [n, sgn] of [[e.a, 1], [e.b, -1]]) {
      if (n.round || n.links.length < 3 || L < 30) continue;
      if (e.k === 'nat' || (e.k === 'town' && dx !== 0)) continue;
      if (e.k === 'town' && !rng.chance(0.5)) continue;
      const ax = dx * sgn, az = dz * sgn; // du carrefour vers la rue
      const hx = -ax, hz = -az; // sens de la voiture qui arrive
      const w = e.w / 2;
      const crossW = edges.some((q) => q.k === 'nat' && (q.a === n || q.b === n)) ? WIDTH.nat / 2 + 0.5 : RW / 2 + 0.5;
      const x = n.x + ax * (crossW + 2.6) + -hz * (w + 1.2), z = n.z + az * (crossW + 2.6) + hx * (w + 1.2);
      stops.push([x, z, Math.atan2(ax, az)]);
    }
  }
  // poteaux de stop
  for (const [x, z, yaw] of stops) {
    pcyl(x, 1.1, z, 0.06, 2.2, C.grey);
    rot(x, z, 0, 0.05, yaw, tmp2);
    pcyl(tmp2[0], 2.3, tmp2[1], 0.42, 0.05, C.red, yaw, Math.PI / 2);
    rot(x, z, 0, 0.08, yaw, tmp2);
    pbox(tmp2[0], 2.3, tmp2[1], 0.5, 0.12, 0.02, C.white, yaw);
    solidC(x, z, 0.15, 2.2);
  }

  // ---------- Passages à niveau : barrières levées, croix de Saint-André ----------
  for (const c of crossings) {
    const r = roadRects[c.ri];
    const vertical = r[2] - r[0] < r[3] - r[1]; // la route va le long de z
    const ax = vertical ? 0 : 1, az = vertical ? 1 : 0; // axe de la route
    const half = (vertical ? r[2] - r[0] : r[3] - r[1]) / 2 + 0.9;
    for (const s of [-1, 1]) {
      // côté droit de chaque voie d'arrivée
      const px = c.x + az * half * s + ax * 5 * s, pz = c.z + ax * half * -s + az * 5 * s;
      pbox(px, 0.6, pz, 0.4, 1.2, 0.4, C.white);
      const armYaw = vertical ? 0 : Math.PI / 2;
      for (let k = 0; k < 4; k++) pbox(px, 1.6 + k * 1.1, pz, 0.16, 1.1, 0.16, k % 2 ? C.white : C.red, armYaw, 0, 0.12 * s);
      // croix de Saint-André
      const qx = px + ax * 1.2 * s, qz = pz + az * 1.2 * s;
      pcyl(qx, 1.4, qz, 0.07, 2.8, C.grey);
      const yaw = Math.atan2(ax * s, az * s);
      rot(qx, qz, 0, 0.1, yaw, tmp2);
      for (const a of [0.7, -0.7]) pbox(tmp2[0], 2.7, tmp2[1], 1.5, 0.22, 0.04, C.red, yaw, 0, a);
      pbox(tmp2[0], 2.1, tmp2[1], 0.3, 0.3, 0.1, C.black, yaw);
      solidC(px, pz, 0.35, 1.2);
      solidC(qx, qz, 0.12, 2.8);
    }
  }

  // ---------- Arbres ----------
  // bosquets : densité qui varie doucement (bois et haies naturelles en campagne)
  const dens = (x, z) => 0.5 + 0.5 * Math.sin(x * 0.031 + 1.3) * Math.cos(z * 0.027 - 0.4) + 0.25 * Math.sin((x + z) * 0.07);
  for (let i = 0; i < 9000 && trees.length < 230; i++) {
    const x = rng.range(-HALF + 4, HALF - 4), z = rng.range(-HALF + 4, HALF - 4);
    if (!occFree(x, z) || rng.next() > dens(x, z)) continue;
    tree(x, z, rng.range(0.8, 1.45));
  }
  // haies d'arbres en bordure des champs
  for (const f of crops) {
    for (let x = f.x0; x <= f.x1; x += 14) {
      if (rng.chance(0.4) && occFree(x, f.z0 - 2.5)) tree(x, f.z0 - 2.5, rng.range(0.8, 1.2));
      if (rng.chance(0.4) && occFree(x, f.z1 + 2.5)) tree(x, f.z1 + 2.5, rng.range(0.8, 1.2));
    }
  }
  for (const t of trees) circles.push({ x: t.x, z: t.z, r: 0.7 * t.k, h: 5 });
  for (const [x, z] of ROUNDABOUTS) solidC(x, z, ISLAND_R);
  for (const [x, z] of lamps) circles.push({ x, z, r: 0.25, h: 4.6 });

  // ---------- Sol : une texture dessinée une fois ----------
  const TEX = isTouch ? 2048 : 4096;
  const ppm = TEX / WORLD;
  const cv = document.createElement('canvas');
  cv.width = cv.height = TEX;
  const g = cv.getContext('2d');
  const P = (v) => (v + HALF) * ppm;
  function rectG(x0, z0, x1, z1, col) {
    g.fillStyle = col;
    g.fillRect(P(Math.min(x0, x1)), P(Math.min(z0, z1)), Math.abs(x1 - x0) * ppm, Math.abs(z1 - z0) * ppm);
  }
  function circleG(x, z, r, col) {
    g.fillStyle = col;
    g.beginPath();
    g.arc(P(x), P(z), r * ppm, 0, Math.PI * 2);
    g.fill();
  }
  const railPath = new Path2D();
  for (let i = 0; i <= rail.n; i++) {
    const k = i % rail.n;
    if (i === 0) railPath.moveTo(P(rail.xs[k]), P(rail.zs[k]));
    else railPath.lineTo(P(rail.xs[k]), P(rail.zs[k]));
  }
  railPath.closePath();
  const riverPath = new Path2D();
  RIVER.forEach(([x, z], i) => (i ? riverPath.lineTo(P(x), P(z)) : riverPath.moveTo(P(x), P(z))));

  g.fillStyle = C.grass;
  g.fillRect(0, 0, TEX, TEX);
  const tuftK = ppm / 7.3;
  g.globalAlpha = 0.35;
  for (let i = 0; i < 30000; i++) {
    g.fillStyle = i % 2 ? C.grass2 : C.grassLight;
    const s = rng.range(2, 7) * tuftK;
    g.fillRect(rng.range(0, TEX), rng.range(0, TEX), s, s);
  }
  g.globalAlpha = 1;
  // champs de décor : rangs
  for (const f of crops) {
    rectG(f.x0, f.z0, f.x1, f.z1, f.a);
    g.fillStyle = f.b;
    for (let z = f.z0 + 0.6; z < f.z1; z += 2) g.fillRect(P(f.x0), P(z), (f.x1 - f.x0) * ppm, 0.9 * ppm);
  }
  for (const op of groundOps) op();
  // Champ de blé
  rectG(FIELD.x0, FIELD.z0, FIELD.x1, FIELD.z1, C.soil);
  g.fillStyle = C.soilDark;
  for (let z = FIELD.z0 + 1; z < FIELD.z1; z += 1.25) g.fillRect(P(FIELD.x0), P(z) - 0.2 * ppm, (FIELD.x1 - FIELD.x0) * ppm, 0.4 * ppm);
  // Terrain de cross
  g.fillStyle = C.dirt;
  g.beginPath();
  g.roundRect(P(CROSS.x0), P(CROSS.z0), (CROSS.x1 - CROSS.x0) * ppm, (CROSS.z1 - CROSS.z0) * ppm, 10 * ppm);
  g.fill();
  g.globalAlpha = 0.4;
  for (let i = 0; i < 600; i++) {
    g.fillStyle = i % 2 ? C.dirtDark : C.soil;
    const s = rng.range(3, 10) * tuftK;
    g.fillRect(P(rng.range(CROSS.x0 + 2, CROSS.x1 - 2)), P(rng.range(CROSS.z0 + 2, CROSS.z1 - 2)), s, s);
  }
  g.globalAlpha = 1;
  // Lac et rivière (berges de sable)
  circleG(LAKE.x, LAKE.z, LAKE.r + 2.5, C.sand);
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = C.sand;
  g.lineWidth = (RIVER_W + 4) * ppm;
  g.stroke(riverPath);
  g.strokeStyle = C.water;
  g.lineWidth = RIVER_W * ppm;
  g.stroke(riverPath);
  g.lineCap = 'butt';
  // Ballast des rails
  g.strokeStyle = C.gravel;
  g.lineWidth = 4.2 * ppm;
  g.stroke(railPath);
  // Trottoirs puis chaussées
  roadRects.forEach(([x0, z0, x1, z1], i) => {
    if (roadKind[i] === 'town') rectG(x0 - SW, z0 - SW, x1 + SW, z1 + SW, C.sidewalk);
    else rectG(x0 - 0.8, z0 - 0.8, x1 + 0.8, z1 + 0.8, C.gravel); // accotements
  });
  for (const [x, z] of ROUNDABOUTS) circleG(x, z, ROUND_R + (x === 228 ? 0.8 : SW), x === 228 ? C.gravel : C.sidewalk);
  for (const [x0, z0, x1, z1] of roadRects) rectG(x0, z0, x1, z1, C.road);
  for (const [x, z] of ROUNDABOUTS) circleG(x, z, ROUND_R, C.road);
  for (const [x0, z0, x1, z1] of lots) rectG(x0, z0, x1, z1, C.road);
  // Rails noyés dans la chaussée aux passages à niveau
  g.save();
  g.beginPath();
  for (const [x0, z0, x1, z1] of roadRects) g.rect(P(x0), P(z0), (x1 - x0) * ppm, (z1 - z0) * ppm);
  g.clip();
  g.strokeStyle = C.stone;
  g.lineWidth = 3.4 * ppm;
  g.stroke(railPath);
  g.strokeStyle = C.black;
  g.lineWidth = 1.75 * ppm;
  g.stroke(railPath);
  g.strokeStyle = C.stone;
  g.lineWidth = 1.35 * ppm;
  g.stroke(railPath);
  g.restore();
  // Marquages
  const line = (x0, z0, x1, z1, w, col) => rectG(Math.min(x0, x1) - (x0 === x1 ? w / 2 : 0), Math.min(z0, z1) - (z0 === z1 ? w / 2 : 0), Math.max(x0, x1) + (x0 === x1 ? w / 2 : 0), Math.max(z0, z1) + (z0 === z1 ? w / 2 : 0), col);
  for (const e of edges) {
    const dx = Math.sign(e.b.x - e.a.x), dz = Math.sign(e.b.z - e.a.z);
    const L = Math.abs(e.b.x - e.a.x) + Math.abs(e.b.z - e.a.z);
    const nx = dz, nz = -dx;
    const t0 = clr(e.a) - 1, t1 = L - clr(e.b) + 1;
    if (t1 <= t0) continue;
    const at = (t, o) => [e.a.x + dx * t + nx * o, e.a.z + dz * t + nz * o];
    const dashes = (o, len, step, w) => {
      for (let t = t0; t + len <= t1; t += step) {
        const [ax, az] = at(t, o), [bx, bz] = at(t + len, o);
        if (nearCrossing((ax + bx) / 2, (az + bz) / 2, 6)) continue;
        line(ax, az, bx, bz, w, C.line);
      }
    };
    const solidLine = (o, w) => {
      const [ax, az] = at(t0, o), [bx, bz] = at(t1, o);
      line(ax, az, bx, bz, w, C.line);
    };
    if (e.k === 'town') dashes(0, 3, 6, 0.36);
    else if (e.k === 'country') {
      dashes(0, 3, 7, 0.25);
      solidLine(e.w / 2 - 0.45, 0.2);
      solidLine(-e.w / 2 + 0.45, 0.2);
    } else {
      solidLine(0.22, 0.15);
      solidLine(-0.22, 0.15);
      dashes(5, 3, 10, 0.18);
      dashes(-5, 3, 10, 0.18);
      solidLine(e.w / 2 - 0.5, 0.22);
      solidLine(-e.w / 2 + 0.5, 0.22);
    }
  }
  // Passages piétons aux carrefours de la ville
  for (const n of nodes) {
    for (const m of n.links) {
      const e = edges.find((q) => (q.a === n && q.b === m) || (q.b === n && q.a === m));
      if (e.k !== 'town') continue;
      const dx = Math.sign(m.x - n.x), dz = Math.sign(m.z - n.z);
      const d = n.round ? ROUND_R + 1.8 : RW / 2 + 1.6;
      const cx = n.x + dx * d, cz = n.z + dz * d;
      const half = Math.floor((RW / 2 - 0.9) / 1.2);
      for (let k = -half; k <= half; k++) {
        if (dx === 0) rectG(cx + k * 1.2 - 0.3, cz - 1.2, cx + k * 1.2 + 0.3, cz + 1.2, C.line);
        else rectG(cx - 1.2, cz + k * 1.2 - 0.3, cx + 1.2, cz + k * 1.2 + 0.3, C.line);
      }
    }
  }
  // Lignes d'arrêt aux passages à niveau
  for (const c of crossings) {
    const r = roadRects[c.ri];
    const vertical = r[2] - r[0] < r[3] - r[1];
    for (const s of [-1, 1]) {
      if (vertical) rectG(r[0] + 0.3, c.z + s * 4.2 - 0.2, r[2] - 0.3, c.z + s * 4.2 + 0.2, C.line);
      else rectG(c.x + s * 4.2 - 0.2, r[1] + 0.3, c.x + s * 4.2 + 0.2, r[3] - 0.3, C.line);
    }
  }
  // Ronds-points : terre-plein fleuri
  for (const [x, z] of ROUNDABOUTS) {
    circleG(x, z, ISLAND_R + 0.4, C.stone);
    circleG(x, z, ISLAND_R, C.grassLight);
  }
  for (const op of markOps) op();
  // Zone de chargement de l'entrepôt
  const depot = { x: 48, z: 58 };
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
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshStandardMaterial({ color: C.grass, roughness: 1 }));
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = -0.05;
  scene.add(outer);

  // ---------- Bâtiments (instanciés) ----------
  const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, ...extra });
  const winTex = makeWindowTexture(C);
  const bodyGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const bodies = new THREE.InstancedMesh(bodyGeo, windowMaterial(winTex), buildings.length);
  const pitched = buildings.filter((b) => b.roof !== 'flat');
  const roofs = new THREE.InstancedMesh(prismGeometry(), mat('#ffffff'), pitched.length);
  const flats = buildings.filter((b) => b.roof === 'flat');
  const flatRoofs = new THREE.InstancedMesh(bodyGeo, mat(C.roofFlat), flats.length);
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
      m.compose(p.set(b.x, b.h, b.z), q, s.set((along ? b.w : b.d) + 0.8, Math.min(b.h, 7) * 0.45, (along ? b.d : b.w) + 0.8));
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

  // ---------- Panneaux texte (un atlas, un seul maillage) ----------
  scene.add(makeSigns(signs, C));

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

  // ---------- Eau : lac + rivière (un seul maillage) ----------
  {
    const pos = [];
    const seg = 40;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      pos.push(LAKE.x, 0, LAKE.z, LAKE.x + Math.cos(a1) * LAKE.r, 0, LAKE.z + Math.sin(a1) * LAKE.r, LAKE.x + Math.cos(a0) * LAKE.r, 0, LAKE.z + Math.sin(a0) * LAKE.r);
    }
    const hw = RIVER_W / 2;
    for (let i = 0; i + 1 < riverPts.length; i++) {
      const [x0, z0] = riverPts[i], [x1, z1] = riverPts[i + 1];
      const l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l * hw, nz = (x1 - x0) / l * hw;
      const ext = 0.6 / l; // léger chevauchement entre tronçons
      const ax = x0 - (x1 - x0) * ext, az = z0 - (z1 - z0) * ext, bx = x1 + (x1 - x0) * ext, bz = z1 + (z1 - z0) * ext;
      pos.push(ax + nx, 0, az + nz, bx + nx, 0, bz + nz, ax - nx, 0, az - nz);
      pos.push(ax - nx, 0, az - nz, bx + nx, 0, bz + nz, bx - nx, 0, bz - nz);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((v, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const water = new THREE.Mesh(geo, mat(C.water, { roughness: 0.15, metalness: 0.1, side: THREE.DoubleSide, flatShading: false }));
    water.position.y = 0.05;
    scene.add(water);
  }

  // ---------- Pont du train sur la rivière ----------
  {
    const bz = 252, bx = riverXAt(bz), span = RIVER_W + 9;
    pbox(bx, -0.12, bz, span, 0.5, 5, C.stone);
    for (const s of [-1, 1]) {
      pbox(bx, 2.6, bz + s * 2.4, span, 0.35, 0.3, C.red); // poutre haute
      pbox(bx, 0.4, bz + s * 2.4, span, 0.4, 0.3, C.red);
      for (let k = 0; k <= 6; k++) {
        const x = bx - span / 2 + (span * k) / 6;
        pbox(x, 1.5, bz + s * 2.4, 0.25, 2.3, 0.25, C.red);
        if (k < 6) pbox(x + span / 12, 1.5, bz + s * 2.4, 0.18, 3.6, 0.18, C.red, 0, 0, (k % 2 ? 1 : -1) * 0.95);
      }
      pbox(bx + s * (span / 2 + 1), -0.1, bz, 2, 0.6, 6, C.stone); // culées
    }
  }

  // ---------- Rails, traverses ----------
  {
    const count = Math.floor(rail.length / 1.2);
    const keep = [];
    const o = {}, o2 = {};
    for (let i = 0; i < count; i++) {
      rail.sample(i * 1.2, o);
      if (roadIndexAt(o.x, o.z) < 0) keep.push(i);
    }
    const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 0.18, 0.4), mat(C.trunk), keep.length);
    const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat(C.rail, { metalness: 0.6, roughness: 0.4 }), count * 2);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    keep.forEach((i, j) => {
      rail.sample(i * 1.2, o);
      q.setFromAxisAngle(UP, Math.atan2(o.dx, o.dz));
      m.compose(p.set(o.x, 0.09, o.z), q, s.set(1, 1, 1));
      sleepers.setMatrixAt(j, m);
    });
    for (let i = 0; i < count; i++) {
      rail.sample(i * 1.2, o);
      rail.sample((i + 1) * 1.2, o2);
      const len = Math.hypot(o2.x - o.x, o2.z - o.z) + 0.04;
      q.setFromAxisAngle(UP, Math.atan2(o2.x - o.x, o2.z - o.z));
      for (const k of [0, 1]) {
        const off = k ? 0.75 : -0.75;
        const nx = -o.dz * off, nz = o.dx * off, nx2 = -o2.dz * off, nz2 = o2.dx * off;
        m.compose(p.set((o.x + nx + o2.x + nx2) / 2, 0.26, (o.z + nz + o2.z + nz2) / 2), q, s.set(0.14, 0.16, len));
        bars.setMatrixAt(i * 2 + k, m);
      }
    }
    sleepers.receiveShadow = true;
    for (const im of [sleepers, bars]) {
      im.computeBoundingSphere();
      scene.add(im);
    }
  }

  // ---------- Tremplins (instanciés) ----------
  {
    const im = new THREE.InstancedMesh(wedgeGeometry(RAMP.width, RAMP.h, RAMP.len), mat(C.ramp), ramps.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    ramps.forEach((r, i) => {
      q.setFromAxisAngle(UP, r.a);
      m.compose(p.set(r.x, 0, r.z), q, s);
      im.setMatrixAt(i, m);
    });
    im.castShadow = im.receiveShadow = true;
    im.computeBoundingSphere();
    scene.add(im);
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
  {
    const col = new THREE.Color();
    fieldCells.forEach((c, i) => {
      setWheat(i, 1);
      wheat.setColorAt(i, col.set(rng.pick([C.wheat, C.wheat, C.yellow])));
    });
  }
  wheat.castShadow = true;
  wheat.computeBoundingSphere();
  scene.add(wheat);

  // ---------- Lampadaires (instanciés) ----------
  {
    const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.14, 4.6, 6).translate(0, 2.3, 0), mat(C.black), lamps.length);
    const heads = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.5, 0.25, 1.2).translate(0, 4.6, 0.45),
      new THREE.MeshStandardMaterial({ color: C.light, emissive: C.light, emissiveIntensity: 0.35 }),
      lamps.length,
    );
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    lamps.forEach(([x, z, yaw], i) => {
      q.setFromAxisAngle(UP, yaw);
      m.compose(p.set(x, 0, z), q, s);
      poles.setMatrixAt(i, m);
      heads.setMatrixAt(i, m);
    });
    poles.castShadow = true;
    for (const im of [poles, heads]) {
      im.computeBoundingSphere();
      scene.add(im);
    }
  }

  // ---------- Petit décor : boîtes et cylindres (deux maillages pour tout) ----------
  scene.add(instancedProps(new THREE.BoxGeometry(1, 1, 1), propBoxes, mat('#ffffff')));
  scene.add(instancedProps(new THREE.CylinderGeometry(0.5, 0.5, 1, 8), propCyls, mat('#ffffff')));

  // ---------- Nuages ----------
  {
    const puffs = [];
    for (let k = 0; k < 26; k++) {
      const cx = rng.range(-380, 380), cz = rng.range(-380, 380), cy = rng.range(48, 72);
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

  // ---------- Grille des collisions ----------
  const GC = 16, GN = Math.ceil(WORLD / GC);
  const gi = (v) => Math.max(0, Math.min(GN - 1, Math.floor((v + HALF) / GC)));
  const gBoxes = Array.from({ length: GN * GN }, () => []);
  const gCircles = Array.from({ length: GN * GN }, () => []);
  for (const b of boxes) for (let z = gi(b.z0); z <= gi(b.z1); z++) for (let x = gi(b.x0); x <= gi(b.x1); x++) gBoxes[z * GN + x].push(b);
  for (const c of circles) for (let z = gi(c.z - c.r); z <= gi(c.z + c.r); z++) for (let x = gi(c.x - c.r); x <= gi(c.x + c.r); x++) gCircles[z * GN + x].push(c);

  // ---------- Requêtes ----------
  const inRect = (x, z, r) => x > r[0] && x < r[2] && z > r[1] && z < r[3];
  function surfaceAt(x, z) {
    for (let i = 0; i < roadRects.length; i++) if (inRect(x, z, roadRects[i])) return 'road';
    for (let i = 0; i < lots.length; i++) if (inRect(x, z, lots[i])) return 'road';
    for (let i = 0; i < ROUNDABOUTS.length; i++) {
      const d = Math.hypot(x - ROUNDABOUTS[i][0], z - ROUNDABOUTS[i][1]);
      if (d < ROUND_R && d > ISLAND_R) return 'road';
    }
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
  function pushBox(pos, r, b) {
    const cx = Math.max(b.x0, Math.min(pos.x, b.x1));
    const cz = Math.max(b.z0, Math.min(pos.z, b.z1));
    let dx = pos.x - cx, dz = pos.z - cz;
    let d = Math.hypot(dx, dz);
    if (d >= r) return false;
    if (d < 1e-4) {
      // centre dans la boîte : sortir par le côté le plus proche
      const l = pos.x - b.x0, rr = b.x1 - pos.x, t = pos.z - b.z0, bo = b.z1 - pos.z;
      const mn = Math.min(l, rr, t, bo);
      dx = mn === l ? -1 : mn === rr ? 1 : 0;
      dz = dx ? 0 : mn === t ? -1 : 1;
      d = 0;
      pos.x += dx * (mn + r);
      pos.z += dz * (mn + r);
    } else {
      pos.x = cx + (dx / d) * r;
      pos.z = cz + (dz / d) * r;
      dx /= d;
      dz /= d;
    }
    hit.nx = dx;
    hit.nz = dz;
    hit.depth = r - d;
    return true;
  }
  function collide(pos, r, y = 0) {
    let any = null;
    const x0 = gi(pos.x - r), x1 = gi(pos.x + r), z0 = gi(pos.z - r), z1 = gi(pos.z + r);
    for (let gz = z0; gz <= z1; gz++) {
      for (let gx = x0; gx <= x1; gx++) {
        const bl = gBoxes[gz * GN + gx];
        for (let i = 0; i < bl.length; i++) {
          const b = bl[i];
          if (y > b.h) continue; // on passe par-dessus
          if (pushBox(pos, r, b)) any = hit;
        }
        const cl = gCircles[gz * GN + gx];
        for (let i = 0; i < cl.length; i++) {
          const c = cl[i];
          if ((y > 2 && c.r < 2) || y > c.h) continue; // on saute par-dessus les petits obstacles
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
      }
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
  // Un obstacle haut à cet endroit ? (sert à la caméra : on ignore ce qui est bas)
  function blocked(x, z, r) {
    const x0 = gi(x - r), x1 = gi(x + r), z0 = gi(z - r), z1 = gi(z + r);
    for (let gz = z0; gz <= z1; gz++) {
      for (let gx = x0; gx <= x1; gx++) {
        const bl = gBoxes[gz * GN + gx];
        for (let i = 0; i < bl.length; i++) {
          const b = bl[i];
          if (b.h > 2.5 && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return true;
        }
        const cl = gCircles[gz * GN + gx];
        for (let i = 0; i < cl.length; i++) {
          const c = cl[i];
          if (c.h > 2.5 && Math.hypot(x - c.x, z - c.z) < c.r + r) return true;
        }
      }
    }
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
    rail, stations, ramps, RAMP, houses, buildings, binSpots, depot, nodes, edges, fieldCells, wheat, setWheat,
    surfaceAt, heightAt, collide, blocked, nearestNode, FIELD, CROSS, LAKE, RIVER, RIVER_W, roadRects, roadKind, lots,
    roundabouts: ROUNDABOUTS.map(([x, z]) => ({ x, z, r: ROUND_R, island: ISLAND_R })), crossings,
    spawn: { x: -48, z: 58, a: 0 }, // devant le garage
  };
}

const UP = new THREE.Vector3(0, 1, 0);

// Boîtes / cylindres instanciés avec couleur par instance. list : [x,y,z, sx,sy,sz, couleur, lacet, tangage, roulis]
function instancedProps(geo, list, material) {
  const im = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler(0, 0, 0, 'YXZ'), col = new THREE.Color();
  list.forEach((o, i) => {
    e.set(o[8], o[7], o[9], 'YXZ');
    q.setFromEuler(e);
    m.compose(p.set(o[0], o[1], o[2]), q, s.set(o[3], o[4], o[5]));
    im.setMatrixAt(i, m);
    im.setColorAt(i, col.set(o[6]));
  });
  im.count = list.length;
  im.castShadow = im.receiveShadow = true;
  im.computeBoundingSphere();
  return im;
}

// Façades : les fenêtres gardent leur taille quelle que soit la taille du bâtiment (un étage = 3,2 m).
function windowMaterial(map) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', map, flatShading: true, roughness: 0.85 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
#if defined( USE_INSTANCING ) && defined( USE_MAP )
  vec3 iSc = vec3( length( instanceMatrix[0].xyz ), length( instanceMatrix[1].xyz ), length( instanceMatrix[2].xyz ) );
  vec2 iRep = abs( normal.x ) > 0.5 ? iSc.zy : ( abs( normal.z ) > 0.5 ? iSc.xy : vec2( 0.0 ) );
  vMapUv = uv * iRep / 6.4;
#endif`,
    );
  };
  return m;
}

// Tous les panneaux dans une seule texture et un seul maillage.
function makeSigns(signs, C) {
  const RH = 96, n = Math.max(1, signs.length);
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = RH * n;
  const g = cv.getContext('2d');
  signs.forEach((s, i) => {
    const y = i * RH;
    g.fillStyle = C.signBg;
    g.beginPath();
    g.roundRect(4, y + 4, 504, RH - 8, 18);
    g.fill();
    g.fillStyle = C.signFg;
    // le panneau n'a pas les proportions de la ligne de l'atlas : on étire le texte pour compenser
    const k = 512 / RH / (s.w / s.h);
    let fs = 60;
    g.font = `bold ${fs}px system-ui, sans-serif`;
    const tw = g.measureText(s.text).width * k;
    if (tw > 470) fs = Math.floor((fs * 470) / tw);
    g.font = `bold ${fs}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.save();
    g.translate(256, y + RH / 2 + 4);
    g.scale(k, 1);
    g.fillText(s.text, 0, 0);
    g.restore();
  });
  const pos = [], uv = [], idx = [];
  const quad = (s, i, yaw) => {
    const c = Math.cos(yaw), sn = Math.sin(yaw);
    const v0 = 1 - (i + 1) / n, v1 = 1 - i / n;
    const base = pos.length / 3;
    for (const [lx, ly, u, v] of [[-s.w / 2, -s.h / 2, 0, v0], [s.w / 2, -s.h / 2, 1, v0], [s.w / 2, s.h / 2, 1, v1], [-s.w / 2, s.h / 2, 0, v1]]) {
      pos.push(s.x + lx * c, s.y + ly, s.z - lx * sn);
      uv.push(u, v);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  signs.forEach((s, i) => {
    quad(s, i, s.yaw);
    if (s.double) quad(s, i, s.yaw + Math.PI);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
}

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
  return t;
}
